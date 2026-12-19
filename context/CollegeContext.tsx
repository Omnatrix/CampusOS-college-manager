"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import {
  ActiveModule,
  AppMode,
  AppNotification,
  Assignment,
  AttendanceRecord,
  AttendanceStatus,
  Complaint,
  ComplaintCategory,
  ComplaintMessage,
  ComplaintSeverity,
  ComplaintStatus,
  Department,
  DirectoryPerson,
  ExamResult,
  ExamSchedule,
  FeeInvoice,
  HostelBlockInfo,
  Notice,
  SportsEquipment,
  SubjectInfo,
  TimetableSlot,
  UserAccount,
  UserRole,
} from "@/types/college";
import {
  DEFAULT_COLLEGE_NAME,
  DEFAULT_HOSTEL_BLOCKS,
  DEFAULT_SPORTS_EQUIPMENT,
} from "@/data/mockData";
import {
  findSimilarRepeatComplaint,
  getEscalatedAuthority,
  getInitialAuthorityForCategory,
  getRoleDisplayName,
} from "@/lib/aiComplaintRouter";
import type { User } from "@supabase/supabase-js";
import {
  createClient,
  getSupabaseConfigError,
  isSupabaseConfigured,
} from "@/lib/supabase/client";

export interface ToastItem {
  id: string;
  message: string;
  type: "success" | "error" | "info" | "warning";
}

function nowTimestamp(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

function formatIsoTimestamp(iso?: string | null): string {
  if (!iso) return nowTimestamp();
  return iso.replace("T", " ").slice(0, 16);
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0 || !parts[0]) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export interface SubmitComplaintInput {
  title: string;
  description: string;
  category: ComplaintCategory;
  severity: ComplaintSeverity;
  aiAnalyzed: boolean;
  aiSummary?: string;
  aiConfidence?: number;
  aiKeywords?: string[];
  forceAutoEscalateIfSimilar?: boolean;
}

export interface SetupWizardAuthorityInput {
  role: UserRole;
  fullName: string;
  username: string;
  password: string;
  email: string;
  employeeId: string;
  department: string;
}

export interface SetupWizardPersonInput {
  type: "student" | "faculty";
  name: string;
  code: string;
  email: string;
  phone: string;
  department: string;
  semester?: number;
  subject?: string;
  designation?: string;
  username: string;
  password: string;
}

export interface SetupWizardPayload {
  collegeName: string;
  departments: Omit<
    Department,
    "id" | "totalStudents" | "totalFaculty" | "avgAttendance" | "avgCgpa"
  >[];
  authorities: SetupWizardAuthorityInput[];
  people: SetupWizardPersonInput[];
  subjects: Omit<SubjectInfo, "id">[];
}

interface DbProfileRow {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  department_id: string | null;
  roll_or_emp_id: string | null;
  semester: number | null;
  must_change_password: boolean;
  created_at: string;
}

interface DbDepartmentRow {
  id: string;
  name: string;
  code: string;
  created_at: string;
}

interface DbSubjectRow {
  id: string;
  name: string;
  code: string;
  department_id: string | null;
  semester: number;
  faculty_id: string | null;
}

interface DbTimetableRow {
  id: string;
  subject_id: string;
  faculty_id: string | null;
  department_id: string;
  semester: number;
  day_of_week: "Mon" | "Tue" | "Wed" | "Thu" | "Fri" | "Sat";
  start_time: string;
  end_time: string;
  room: string;
  slot_type: string;
}

interface DbAttendanceRow {
  id: string;
  student_id: string;
  subject_id: string;
  date: string;
  status: AttendanceStatus;
  marked_by: string | null;
}

interface DbAssignmentRow {
  id: string;
  title: string;
  description: string;
  subject_id: string;
  due_date: string;
  created_by: string | null;
}

interface DbNoticeRow {
  id: string;
  title: string;
  content: string;
  category: string;
  target_audience: UserRole[];
  is_pinned: boolean;
  created_by: string | null;
  created_at: string;
}

interface DbFeeRow {
  id: string;
  student_id: string;
  title: string;
  amount: number;
  status: "Paid" | "Pending" | "Overdue";
  due_date: string;
  paid_at: string | null;
}

interface DbComplaintRow {
  id: string;
  tracking_token: string;
  student_id?: string;
  title: string;
  description: string;
  category: ComplaintCategory;
  severity: ComplaintSeverity;
  assigned_role: UserRole;
  escalation_level: number;
  status: ComplaintStatus;
  is_repeat_of: string | null;
  ai_summary: string | null;
  created_at: string;
  updated_at: string;
}

interface DbComplaintMessageRow {
  id: string;
  complaint_id: string;
  sender_role: string;
  message: string;
  created_at: string;
}

interface CollegeContextValue {
  isHydrated: boolean;
  supabaseConfigured: boolean;
  supabaseConfigError: string | null;
  authLoading: boolean;
  appMode: AppMode;
  collegeName: string;
  setupCompleted: boolean;
  setupWizardOpen: boolean;
  setSetupWizardOpen: (open: boolean) => void;
  switchToDemoMode: () => void;
  switchToFreshSetupMode: () => void;
  completeSetupWizard: (payload: SetupWizardPayload) => Promise<void>;
  theme: "light" | "dark";
  toggleTheme: () => void;
  activeModule: ActiveModule;
  setActiveModule: (mod: ActiveModule) => void;
  globalSearch: string;
  setGlobalSearch: (q: string) => void;
  toasts: ToastItem[];
  showToast: (message: string, type?: ToastItem["type"]) => void;
  dismissToast: (id: string) => void;

  // Auth & Users
  users: UserAccount[];
  currentUser: UserAccount | null;
  showOnboardingPrompt: boolean;
  dismissOnboardingPrompt: () => void;
  login: (
    email: string,
    password: string
  ) => Promise<{ ok: boolean; error?: string }>;
  signUp: (payload: {
    fullName: string;
    email: string;
    password: string;
    role?: UserRole;
    rollOrEmpId?: string;
    semester?: number;
  }) => Promise<{ ok: boolean; error?: string; message?: string }>;
  logout: () => Promise<void>;
  refreshWorkspace: () => Promise<{ ok: boolean; error?: string }>;
  completeSecuritySetup: (payload: {
    fullName: string;
    email: string;
    employeeOrRollId: string;
    newPassword: string;
    phone?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  adminUpsertUser: (
    user: Omit<UserAccount, "id" | "avatarInitials"> & { id?: string }
  ) => Promise<void>;
  adminResetUserPassword: (userId: string, tempPassword: string) => Promise<void>;
  adminDeleteUser: (userId: string) => Promise<void>;

  // Data collections
  departments: Department[];
  subjects: SubjectInfo[];
  directory: DirectoryPerson[];
  attendance: AttendanceRecord[];
  timetable: TimetableSlot[];
  assignments: Assignment[];
  examSchedules: ExamSchedule[];
  examResults: ExamResult[];
  notices: Notice[];
  fees: FeeInvoice[];
  complaints: Complaint[];
  notifications: AppNotification[];
  hostelBlocks: HostelBlockInfo[];
  sportsEquipment: SportsEquipment[];

  addSubject: (subject: Omit<SubjectInfo, "id">) => Promise<void>;
  deleteSubject: (id: string) => Promise<void>;

  // Complaint Portal Actions
  submitComplaint: (input: SubmitComplaintInput) => Promise<{
    complaint: Complaint | null;
    escalatedFromExisting: Complaint | null;
  }>;
  escalateComplaint: (complaintId: string, reason: string) => Promise<void>;
  updateComplaintStatus: (
    complaintId: string,
    status: ComplaintStatus
  ) => Promise<void>;
  addComplaintReply: (
    complaintId: string,
    message: string,
    isMaintenanceNote?: boolean
  ) => Promise<void>;

  // Core Module Actions
  addDirectoryPerson: (person: Omit<DirectoryPerson, "id">) => Promise<void>;
  updateDirectoryPerson: (person: DirectoryPerson) => Promise<void>;
  deleteDirectoryPerson: (id: string) => Promise<void>;

  markAttendanceBatch: (params: {
    date: string;
    subjectCode: string;
    subjectName: string;
    department: string;
    semester: number;
    entries: {
      studentId: string;
      studentName: string;
      rollNo: string;
      status: AttendanceStatus;
    }[];
  }) => Promise<void>;

  addTimetableSlot: (slot: Omit<TimetableSlot, "id">) => Promise<void>;
  deleteTimetableSlot: (id: string) => Promise<void>;

  createAssignment: (asg: Omit<Assignment, "id" | "submissions">) => Promise<void>;
  submitAssignment: (
    assignmentId: string,
    payload: { notes: string; fileName: string }
  ) => void;
  gradeSubmission: (
    assignmentId: string,
    submissionId: string,
    marks: number,
    feedback: string
  ) => void;

  saveExamResult: (
    result: Omit<ExamResult, "id" | "grade" | "gradePoints">
  ) => void;
  addExamSchedule: (schedule: Omit<ExamSchedule, "id">) => void;

  createNotice: (
    notice: Omit<Notice, "id" | "createdAt" | "authorName" | "authorRole">
  ) => Promise<void>;
  togglePinNotice: (id: string) => Promise<void>;
  deleteNotice: (id: string) => Promise<void>;

  createFeeInvoice: (invoice: Omit<FeeInvoice, "id" | "invoiceNo">) => Promise<void>;
  payFeeInvoice: (id: string, method: string) => Promise<void>;

  updateHostelBlockStatus: (
    blockId: string,
    updates: Partial<Pick<HostelBlockInfo, "waterStatus" | "wifiStatus">>
  ) => void;
  updateSportsEquipment: (
    eqId: string,
    updates: Partial<Pick<SportsEquipment, "available" | "condition">>
  ) => void;

  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  resetDemoData: () => void;
}

const CollegeContext = createContext<CollegeContextValue | null>(null);

function computeGrade(marks: number, maxMarks: number): {
  grade: string;
  gradePoints: number;
} {
  const pct = maxMarks > 0 ? (marks / maxMarks) * 100 : 0;
  if (pct >= 90) return { grade: "O", gradePoints: 10 };
  if (pct >= 80) return { grade: "A", gradePoints: 9 };
  if (pct >= 70) return { grade: "B+", gradePoints: 8 };
  if (pct >= 60) return { grade: "B", gradePoints: 7 };
  if (pct >= 50) return { grade: "C", gradePoints: 6 };
  if (pct >= 40) return { grade: "P", gradePoints: 5 };
  return { grade: "F", gradePoints: 0 };
}

const noopSubscribe = () => () => {};

const SLOT_COLORS: TimetableSlot["color"][] = [
  "indigo",
  "emerald",
  "amber",
  "sky",
  "violet",
  "rose",
];

export function CollegeProvider({ children }: { children: React.ReactNode }) {
  const supabaseConfigError = getSupabaseConfigError();
  const supabaseConfigured = supabaseConfigError === null;
  const isHydrated = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false
  );

  const [authLoading, setAuthLoading] = useState(supabaseConfigured);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [appMode, setAppMode] = useState<AppMode>("fresh");
  const [collegeName, setCollegeName] = useState(DEFAULT_COLLEGE_NAME);
  const [setupCompleted, setSetupCompleted] = useState(true);
  const [setupWizardOpen, setSetupWizardOpen] = useState(false);

  const [activeModule, setActiveModule] = useState<ActiveModule>("dashboard");
  const [globalSearch, setGlobalSearch] = useState("");
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [showOnboardingPrompt, setShowOnboardingPrompt] = useState(false);

  // Supabase-backed state
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [subjects, setSubjects] = useState<SubjectInfo[]>([]);
  const [directory, setDirectory] = useState<DirectoryPerson[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [timetable, setTimetable] = useState<TimetableSlot[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [examSchedules, setExamSchedules] = useState<ExamSchedule[]>([]);
  const [examResults, setExamResults] = useState<ExamResult[]>([]);
  const [notices, setNotices] = useState<Notice[]>([]);
  const [fees, setFees] = useState<FeeInvoice[]>([]);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [hostelBlocks, setHostelBlocks] = useState<HostelBlockInfo[]>(
    DEFAULT_HOSTEL_BLOCKS
  );
  const [sportsEquipment, setSportsEquipment] = useState<SportsEquipment[]>(
    DEFAULT_SPORTS_EQUIPMENT
  );

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === "light" ? "dark" : "light"));
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, type: ToastItem["type"] = "info") => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { id, message, type }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const loadWorkspace = useCallback(
    async (
      explicitUser?: User | null
    ): Promise<{ ok: boolean; error?: string }> => {
      const configErr = getSupabaseConfigError();
      if (configErr) {
        setAuthLoading(false);
        return { ok: false, error: configErr };
      }

      try {
        const supabase = createClient();
        let user = explicitUser ?? null;

        if (!user) {
          const {
            data: { session },
          } = await supabase.auth.getSession();
          if (session?.user) {
            const {
              data: { user: fetchedUser },
              error: getUserErr,
            } = await supabase.auth.getUser();
            if (getUserErr && getUserErr.name !== "AuthSessionMissingError") {
              console.error("[CollegeContext.getUser]", getUserErr);
            }
            user = fetchedUser ?? session.user;
          }
        }

        if (!user) {
          setCurrentUser(null);
          setAuthLoading(false);
          return { ok: false, error: "Not authenticated." };
        }

        const { data: initialProfileData, error: profileErr } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", user.id)
          .maybeSingle();

        let myProfileData = initialProfileData;

        if (profileErr) {
          console.error("[CollegeContext.loadProfile]", profileErr);
        }

        // Graceful fallback if auth.users row existed before schema trigger or trigger skipped
        if (!myProfileData) {
          const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
          const metaRole =
            typeof meta.role === "string" &&
            [
              "admin",
              "dean",
              "hod",
              "warden",
              "caretaker",
              "sports",
              "faculty",
              "student",
            ].includes(meta.role)
              ? (meta.role as UserRole)
              : "student";

          const fallbackFullName =
            typeof meta.full_name === "string" && meta.full_name.trim()
              ? meta.full_name.trim()
              : (user.email ?? "Campus User").split("@")[0];

          const { data: createdProfile, error: upsertErr } = await supabase
            .from("profiles")
            .upsert(
              {
                id: user.id,
                full_name: fallbackFullName,
                email: user.email ?? "",
                role: metaRole,
                roll_or_emp_id:
                  typeof meta.roll_or_emp_id === "string"
                    ? meta.roll_or_emp_id
                    : null,
                semester:
                  typeof meta.semester === "string" && Number(meta.semester)
                    ? Number(meta.semester)
                    : null,
                must_change_password:
                  typeof meta.must_change_password === "boolean"
                    ? meta.must_change_password
                    : false,
              },
              { onConflict: "id" }
            )
            .select("*")
            .single();

          if (upsertErr || !createdProfile) {
            console.error("[CollegeContext.createFallbackProfile]", upsertErr);
            setCurrentUser(null);
            setAuthLoading(false);
            return {
              ok: false,
              error:
                upsertErr?.message ??
                "Authenticated in Supabase, but your profile row in public.profiles could not be loaded. Check that supabase/schema.sql has been executed.",
            };
          }
          myProfileData = createdProfile;
        }

        const myProfile = myProfileData as DbProfileRow;

    // Fetch core tables in parallel under RLS
    const [
      deptRes,
      profilesRes,
      subjectsRes,
      timetableRes,
      attendanceRes,
      assignmentsRes,
      noticesRes,
      feesRes,
      complaintsRes,
      messagesRes,
    ] = await Promise.all([
      supabase.from("departments").select("*").order("code"),
      supabase.from("profiles").select("*").order("full_name"),
      supabase.from("subjects").select("*").order("code"),
      supabase.from("timetable").select("*"),
      supabase.from("attendance").select("*").order("date", { ascending: false }),
      supabase.from("assignments").select("*").order("due_date"),
      supabase.from("notices").select("*").order("created_at", { ascending: false }),
      supabase.from("fees").select("*").order("due_date"),
      myProfile.role === "student"
        ? supabase
            .from("complaints")
            .select("*")
            .eq("student_id", user.id)
            .order("created_at", { ascending: false })
        : supabase
            .from("anonymous_complaints_view")
            .select("*")
            .order("created_at", { ascending: false }),
      supabase
        .from("complaint_messages")
        .select("*")
        .order("created_at", { ascending: true }),
    ]);

    const deptRows = (deptRes.data ?? []) as DbDepartmentRow[];
    const deptById = new Map(deptRows.map((d) => [d.id, d]));

    const profileRows = (profilesRes.data ?? [myProfile]) as DbProfileRow[];
    const profileById = new Map(profileRows.map((p) => [p.id, p]));

    const mappedUser = (p: DbProfileRow): UserAccount => {
      const dept = p.department_id ? deptById.get(p.department_id) : null;
      return {
        id: p.id,
        username: p.email,
        password: "",
        role: p.role,
        fullName: p.full_name || p.email,
        email: p.email,
        employeeOrRollId: p.roll_or_emp_id ?? p.id.slice(0, 8).toUpperCase(),
        department: dept?.code ?? "General",
        semester: p.semester ?? undefined,
        isDefaultPassword: p.must_change_password,
        profileCompleted: !p.must_change_password,
        avatarInitials: getInitials(p.full_name || p.email),
      };
    };

    const currentMapped = mappedUser(myProfile);
    setCurrentUser(currentMapped);
    setShowOnboardingPrompt(myProfile.must_change_password);
    setUsers(profileRows.map(mappedUser));

    const mappedDepts: Department[] = deptRows.map((d) => {
      const deptProfiles = profileRows.filter((p) => p.department_id === d.id);
      const hod = deptProfiles.find((p) => p.role === "hod");
      return {
        id: d.id,
        code: d.code,
        name: d.name,
        hodName: hod?.full_name ?? "Department HOD",
        totalStudents: deptProfiles.filter((p) => p.role === "student").length,
        totalFaculty: deptProfiles.filter((p) => p.role === "faculty").length,
        avgAttendance: 0,
        avgCgpa: 0,
      };
    });
    setDepartments(mappedDepts);

    const subjectRows = (subjectsRes.data ?? []) as DbSubjectRow[];
    const subjectById = new Map(subjectRows.map((s) => [s.id, s]));

    setSubjects(
      subjectRows.map((s) => ({
        id: s.id,
        code: s.code,
        name: s.name,
        department:
          (s.department_id ? deptById.get(s.department_id)?.code : null) ??
          "General",
        semester: s.semester,
        credits: 4,
        facultyName:
          (s.faculty_id ? profileById.get(s.faculty_id)?.full_name : null) ??
          "Assigned Faculty",
      }))
    );

    const attRows = (attendanceRes.data ?? []) as DbAttendanceRow[];

    setDirectory(
      profileRows
        .filter((p) => p.role === "student" || p.role === "faculty" || p.role === "hod")
        .map((p) => {
          const deptCode =
            (p.department_id ? deptById.get(p.department_id)?.code : null) ??
            "General";
          const stuAtt = attRows.filter((a) => a.student_id === p.id);
          const present = stuAtt.filter((a) => a.status !== "Absent").length;
          const pct =
            stuAtt.length > 0 ? Math.round((present / stuAtt.length) * 100) : 100;

          return {
            id: p.id,
            type: p.role === "student" ? "student" : "faculty",
            name: p.full_name || p.email,
            code: p.roll_or_emp_id ?? p.id.slice(0, 8).toUpperCase(),
            email: p.email,
            phone: "",
            department: deptCode,
            semester: p.semester ?? undefined,
            designation:
              p.role === "hod"
                ? "Professor & HOD"
                : p.role === "faculty"
                ? "Faculty"
                : undefined,
            attendancePct: p.role === "student" ? pct : undefined,
            status: "Active",
          };
        })
    );

    setAttendance(
      attRows.map((a) => {
        const stu = profileById.get(a.student_id);
        const sub = subjectById.get(a.subject_id);
        const marker = a.marked_by ? profileById.get(a.marked_by) : null;
        return {
          id: a.id,
          date: a.date,
          subjectCode: sub?.code ?? "SUB",
          subjectName: sub?.name ?? "Subject",
          department:
            (sub?.department_id
              ? deptById.get(sub.department_id)?.code
              : null) ?? "General",
          semester: sub?.semester ?? 1,
          studentId: a.student_id,
          studentName: stu?.full_name ?? "Student",
          rollNo: stu?.roll_or_emp_id ?? a.student_id.slice(0, 8),
          status: a.status,
          markedBy: marker?.full_name ?? "Faculty",
        };
      })
    );

    const ttRows = (timetableRes.data ?? []) as DbTimetableRow[];
    setTimetable(
      ttRows.map((t, idx) => {
        const sub = subjectById.get(t.subject_id);
        const fac = t.faculty_id ? profileById.get(t.faculty_id) : null;
        return {
          id: t.id,
          day: t.day_of_week,
          timeSlot: `${t.start_time} - ${t.end_time}`,
          subjectCode: sub?.code ?? "SUB",
          subjectName: sub?.name ?? "Course",
          facultyName: fac?.full_name ?? "Faculty",
          room: t.room,
          department: deptById.get(t.department_id)?.code ?? "General",
          semester: t.semester,
          color: SLOT_COLORS[idx % SLOT_COLORS.length],
        };
      })
    );

    const asgRows = (assignmentsRes.data ?? []) as DbAssignmentRow[];
    setAssignments(
      asgRows.map((a) => {
        const sub = subjectById.get(a.subject_id);
        const creator = a.created_by ? profileById.get(a.created_by) : null;
        return {
          id: a.id,
          title: a.title,
          subjectCode: sub?.code ?? "SUB",
          subjectName: sub?.name ?? "Course",
          department:
            (sub?.department_id
              ? deptById.get(sub.department_id)?.code
              : null) ?? "General",
          semester: sub?.semester ?? 1,
          facultyName: creator?.full_name ?? "Faculty",
          dueDate: a.due_date,
          maxMarks: 25,
          description: a.description,
          submissions: [],
        };
      })
    );

    const noticeRows = (noticesRes.data ?? []) as DbNoticeRow[];
    setNotices(
      noticeRows.map((n) => {
        const author = n.created_by ? profileById.get(n.created_by) : null;
        return {
          id: n.id,
          title: n.title,
          content: n.content,
          category: (n.category as Notice["category"]) || "General",
          audience: n.target_audience ?? ["student", "faculty"],
          isPinned: n.is_pinned,
          isUrgent: false,
          authorName: author?.full_name ?? "Campus Administration",
          authorRole: author?.role ?? "admin",
          createdAt: formatIsoTimestamp(n.created_at),
        };
      })
    );

    const feeRows = (feesRes.data ?? []) as DbFeeRow[];
    setFees(
      feeRows.map((f, idx) => {
        const stu = profileById.get(f.student_id);
        return {
          id: f.id,
          invoiceNo: `INV-${String(idx + 1).padStart(4, "0")}`,
          studentId: f.student_id,
          studentName: stu?.full_name ?? "Student",
          rollNo: stu?.roll_or_emp_id ?? f.student_id.slice(0, 8),
          department:
            (stu?.department_id
              ? deptById.get(stu.department_id)?.code
              : null) ?? "General",
          semester: stu?.semester ?? 1,
          title: f.title,
          amount: Number(f.amount),
          dueDate: f.due_date,
          status: f.status,
          paidAt: f.paid_at ? formatIsoTimestamp(f.paid_at) : undefined,
        };
      })
    );

    const msgRows = (messagesRes.data ?? []) as DbComplaintMessageRow[];
    const cmpRows = (complaintsRes.data ?? []) as DbComplaintRow[];
    setComplaints(
      cmpRows.map((c) => {
        const msgs: ComplaintMessage[] = msgRows
          .filter((m) => m.complaint_id === c.id)
          .map((m) => ({
            id: m.id,
            senderRole:
              m.sender_role === "student" || m.sender_role === "student_anonymous"
                ? "student_anonymous"
                : (m.sender_role as UserRole),
            senderLabel:
              m.sender_role === "student" || m.sender_role === "student_anonymous"
                ? "Anonymous Student"
                : getRoleDisplayName(m.sender_role as UserRole),
            message: m.message,
            timestamp: formatIsoTimestamp(m.created_at),
          }));

        return {
          id: c.id,
          trackingId: c.tracking_token,
          studentUserId: c.student_id ?? "",
          title: c.title,
          description: c.description,
          category: c.category,
          severity: c.severity,
          aiAnalyzed: Boolean(c.ai_summary),
          assignedTo: c.assigned_role,
          initialAuthority: getInitialAuthorityForCategory(c.category),
          status: c.status,
          isEscalated: c.escalation_level > 0 || c.status === "Escalated",
          repeatCount: c.escalation_level + 1,
          createdAt: formatIsoTimestamp(c.created_at),
          updatedAt: formatIsoTimestamp(c.updated_at),
          messages: msgs,
          escalationHistory: [
            {
              id: `esc-init-${c.id}`,
              timestamp: formatIsoTimestamp(c.created_at),
              action: c.ai_summary ? "Gemini AI Triaged" : "Filed in Portal",
              toAuthority: getInitialAuthorityForCategory(c.category),
              reason: c.ai_summary ?? `Routed under ${c.category}.`,
              byLabel: c.ai_summary ? "Gemini 2.5 Flash" : "Student Portal",
            },
            ...(c.escalation_level > 0
              ? [
                  {
                    id: `esc-up-${c.id}`,
                    timestamp: formatIsoTimestamp(c.updated_at),
                    action: `Escalation Level ${c.escalation_level}`,
                    fromAuthority: getInitialAuthorityForCategory(c.category),
                    toAuthority: c.assigned_role,
                    reason: "Escalated for higher-authority resolution.",
                    byLabel: "Escalation Engine",
                  },
                ]
              : []),
          ],
        };
      })
    );

        setSetupCompleted(deptRows.length > 0);
        setAuthLoading(false);
        return { ok: true };
      } catch (err) {
        console.error("[CollegeContext.loadWorkspace]", err);
        setAuthLoading(false);
        return {
          ok: false,
          error:
            err instanceof Error
              ? err.message
              : "Unexpected error loading workspace data from Supabase.",
        };
      }
    },
    []
  );

  useEffect(() => {
    if (!supabaseConfigured) {
      queueMicrotask(() => setAuthLoading(false));
      return;
    }
    const supabase = createClient();

    queueMicrotask(() => {
      void loadWorkspace();
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT" || !session?.user) {
        setCurrentUser(null);
        setShowOnboardingPrompt(false);
        setAuthLoading(false);
        return;
      }
      if (
        event === "SIGNED_IN" ||
        event === "TOKEN_REFRESHED" ||
        event === "USER_UPDATED"
      ) {
        queueMicrotask(() => {
          void loadWorkspace(session.user);
        });
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [supabaseConfigured, loadWorkspace]);

  const login = useCallback(
    async (email: string, password: string) => {
      const configErr = getSupabaseConfigError();
      if (configErr) {
        return { ok: false, error: configErr };
      }
      try {
        const supabase = createClient();
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) {
          console.error("[Auth.signInWithPassword]", error);
          const msg = error.message.toLowerCase();
          if (msg.includes("email not confirmed")) {
            return {
              ok: false,
              error:
                "Email not confirmed yet. Check your inbox or confirm the user in Supabase Dashboard → Authentication → Users.",
            };
          }
          if (msg.includes("invalid login credentials")) {
            return {
              ok: false,
              error: "Invalid email or password. Please verify your credentials.",
            };
          }
          return { ok: false, error: error.message };
        }

        const loaded = await loadWorkspace(data.user);
        if (!loaded.ok) {
          return {
            ok: false,
            error:
              loaded.error ??
              "Signed in, but failed to load your profile from public.profiles.",
          };
        }

        setActiveModule("dashboard");
        setGlobalSearch("");
        showToast("Signed in successfully.", "success");
        return { ok: true };
      } catch (err) {
        console.error("[Auth.login]", err);
        return {
          ok: false,
          error:
            err instanceof Error
              ? err.message
              : "Network error while signing in to Supabase.",
        };
      }
    },
    [loadWorkspace, showToast]
  );

  const signUp = useCallback(
    async (payload: {
      fullName: string;
      email: string;
      password: string;
      role?: UserRole;
      rollOrEmpId?: string;
      semester?: number;
    }) => {
      const configErr = getSupabaseConfigError();
      if (configErr) {
        return { ok: false, error: configErr };
      }
      if (payload.password.length < 6) {
        return {
          ok: false,
          error: "Password must be at least 6 characters long.",
        };
      }
      try {
        const supabase = createClient();
        const { data, error } = await supabase.auth.signUp({
          email: payload.email.trim(),
          password: payload.password,
          options: {
            data: {
              full_name: payload.fullName.trim(),
              role: payload.role ?? "student",
              roll_or_emp_id: payload.rollOrEmpId ?? null,
              semester: payload.semester ? String(payload.semester) : null,
              must_change_password: false,
            },
          },
        });
        if (error) {
          console.error("[Auth.signUp]", error);
          return { ok: false, error: error.message };
        }
        if (
          data.user &&
          Array.isArray(data.user.identities) &&
          data.user.identities.length === 0
        ) {
          return {
            ok: false,
            error:
              "An account with this email already exists. Please switch to Sign In.",
          };
        }
        if (data.session && data.user) {
          const loaded = await loadWorkspace(data.user);
          if (!loaded.ok) {
            return {
              ok: false,
              error:
                loaded.error ??
                "Account created, but profile initialization failed.",
            };
          }
          setActiveModule("dashboard");
          showToast("Account created and signed in!", "success");
          return { ok: true };
        }
        return {
          ok: true,
          message:
            "Account created! Check your email for a confirmation link before signing in (or disable 'Confirm email' in Supabase Auth → Providers → Email for instant login).",
        };
      } catch (err) {
        console.error("[Auth.signUp]", err);
        return {
          ok: false,
          error:
            err instanceof Error
              ? err.message
              : "Network error while creating account.",
        };
      }
    },
    [loadWorkspace, showToast]
  );

  const logout = useCallback(async () => {
    try {
      if (isSupabaseConfigured()) {
        const supabase = createClient();
        const { error } = await supabase.auth.signOut();
        if (error) console.error("[Auth.signOut]", error);
      }
    } catch (err) {
      console.error("[Auth.logout]", err);
    } finally {
      setCurrentUser(null);
      setUsers([]);
      setComplaints([]);
      setShowOnboardingPrompt(false);
      setActiveModule("dashboard");
      setGlobalSearch("");
      showToast("Signed out securely.", "info");
    }
  }, [showToast]);

  const completeSecuritySetup = useCallback(
    async (payload: {
      fullName: string;
      email: string;
      employeeOrRollId: string;
      newPassword: string;
      phone?: string;
    }): Promise<{ ok: boolean; error?: string }> => {
      if (!currentUser || !isSupabaseConfigured()) {
        return { ok: false, error: "Not authenticated." };
      }
      try {
        const supabase = createClient();

        const { error: authErr } = await supabase.auth.updateUser({
          password: payload.newPassword,
        });
        if (authErr) {
          console.error("[Auth.updateUser]", authErr);
          showToast(authErr.message, "error");
          return { ok: false, error: authErr.message };
        }

        const { error: profErr } = await supabase
          .from("profiles")
          .update({
            full_name: payload.fullName.trim(),
            email: payload.email.trim(),
            roll_or_emp_id: payload.employeeOrRollId.trim(),
            must_change_password: false,
          })
          .eq("id", currentUser.id);

        if (profErr) {
          console.error("[Profiles.update]", profErr);
          showToast(profErr.message, "error");
          return { ok: false, error: profErr.message };
        }

        setShowOnboardingPrompt(false);
        await loadWorkspace();
        showToast("Personal profile & password locked in Supabase.", "success");
        return { ok: true };
      } catch (err) {
        console.error("[completeSecuritySetup]", err);
        const msg =
          err instanceof Error ? err.message : "Failed to update security setup.";
        showToast(msg, "error");
        return { ok: false, error: msg };
      }
    },
    [currentUser, loadWorkspace, showToast]
  );

  const dismissOnboardingPrompt = useCallback(() => {
    setShowOnboardingPrompt(false);
  }, []);

  const adminUpsertUser = useCallback(
    async (user: Omit<UserAccount, "id" | "avatarInitials"> & { id?: string }) => {
      if (!isSupabaseConfigured()) return;
      const supabase = createClient();

      const deptMatch = departments.find(
        (d) => d.code.toLowerCase() === user.department.toLowerCase()
      );

      if (user.id) {
        const { error } = await supabase
          .from("profiles")
          .update({
            full_name: user.fullName,
            email: user.email,
            role: user.role,
            department_id: deptMatch?.id ?? null,
            roll_or_emp_id: user.employeeOrRollId,
            semester: user.semester ?? null,
            must_change_password: user.isDefaultPassword,
          })
          .eq("id", user.id);

        if (error) {
          showToast(error.message, "error");
          return;
        }
        await loadWorkspace();
        showToast(`Updated profile for ${user.fullName}.`, "success");
        return;
      }

      // New user via server Admin API
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: user.email,
          password: user.password,
          fullName: user.fullName,
          role: user.role,
          departmentId: deptMatch?.id ?? null,
          rollOrEmpId: user.employeeOrRollId,
          semester: user.semester ?? null,
          mustChangePassword: true,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        showToast(json.error ?? "Failed to provision user.", "error");
        return;
      }
      await loadWorkspace();
      showToast(`Created Supabase Auth account for ${user.fullName}.`, "success");
    },
    [departments, loadWorkspace, showToast]
  );

  const adminResetUserPassword = useCallback(
    async (userId: string) => {
      if (!isSupabaseConfigured()) return;
      const supabase = createClient();
      const { error } = await supabase
        .from("profiles")
        .update({ must_change_password: true })
        .eq("id", userId);
      if (error) {
        showToast(error.message, "error");
        return;
      }
      await loadWorkspace();
      showToast(
        "Flagged user to update password on next sign-in (use Supabase Auth dashboard for password reset emails).",
        "warning"
      );
    },
    [loadWorkspace, showToast]
  );

  const adminDeleteUser = useCallback(
    async (userId: string) => {
      if (userId === currentUser?.id) {
        showToast("Cannot remove the currently logged-in admin.", "error");
        return;
      }
      const supabase = createClient();
      const { error } = await supabase.from("profiles").delete().eq("id", userId);
      if (error) {
        showToast(error.message, "error");
        return;
      }
      await loadWorkspace();
      showToast("User profile deleted.", "info");
    },
    [currentUser, loadWorkspace, showToast]
  );

  const submitComplaint = useCallback(
    async (input: SubmitComplaintInput) => {
      if (!currentUser || !isSupabaseConfigured()) {
        return { complaint: null, escalatedFromExisting: null };
      }

      const supabase = createClient();
      const trackingToken = `CMP-2026-${Math.floor(100 + Math.random() * 900)}`;

      const similar =
        input.forceAutoEscalateIfSimilar !== false
          ? findSimilarRepeatComplaint(
              `${input.title} ${input.description}`,
              input.category,
              complaints
            )
          : null;

      const initialAuthority = getInitialAuthorityForCategory(input.category);
      const escalatedAuthority = similar
        ? getEscalatedAuthority(input.category, initialAuthority)
        : initialAuthority;

      const isEscalated = Boolean(
        similar && escalatedAuthority !== initialAuthority
      );

      const { data: inserted, error } = await supabase
        .from("complaints")
        .insert({
          tracking_token: trackingToken,
          student_id: currentUser.id,
          title: input.title.trim(),
          description: input.description.trim(),
          category: input.category,
          severity: isEscalated && input.severity === "Low" ? "High" : input.severity,
          assigned_role: escalatedAuthority,
          escalation_level: isEscalated ? 1 : 0,
          status: isEscalated ? "Escalated" : "Pending",
          is_repeat_of: similar?.id ?? null,
          ai_summary: input.aiSummary ?? null,
        })
        .select("*")
        .single();

      if (error || !inserted) {
        showToast(error?.message ?? "Failed to submit complaint.", "error");
        return { complaint: null, escalatedFromExisting: null };
      }

      await supabase.from("complaint_messages").insert({
        complaint_id: inserted.id,
        sender_role: "student",
        message: input.description.trim(),
      });

      await loadWorkspace();

      if (isEscalated) {
        showToast(
          `Repeat issue detected (matches ${similar?.trackingId})! Auto-escalated to ${getRoleDisplayName(
            escalatedAuthority
          )}. Token: ${trackingToken}`,
          "warning"
        );
      } else {
        showToast(
          `Anonymous complaint filed (${trackingToken}) and routed to ${getRoleDisplayName(
            escalatedAuthority
          )}.`,
          "success"
        );
      }

      const mapped: Complaint = {
        id: inserted.id,
        trackingId: trackingToken,
        studentUserId: currentUser.id,
        title: input.title.trim(),
        description: input.description.trim(),
        category: input.category,
        severity: input.severity,
        aiAnalyzed: input.aiAnalyzed,
        assignedTo: escalatedAuthority,
        initialAuthority,
        status: isEscalated ? "Escalated" : "Pending",
        isEscalated,
        repeatCount: isEscalated ? 2 : 1,
        createdAt: nowTimestamp(),
        updatedAt: nowTimestamp(),
        messages: [],
        escalationHistory: [],
      };

      return { complaint: mapped, escalatedFromExisting: similar };
    },
    [currentUser, complaints, loadWorkspace, showToast]
  );

  const escalateComplaint = useCallback(
    async (complaintId: string, reason: string) => {
      const target = complaints.find((c) => c.id === complaintId);
      if (!target || !isSupabaseConfigured()) return;

      const nextAuthority = getEscalatedAuthority(
        target.category,
        target.assignedTo
      );
      const supabase = createClient();

      const { error } = await supabase
        .from("complaints")
        .update({
          assigned_role: nextAuthority,
          escalation_level: target.repeatCount,
          status: "Escalated",
          severity:
            target.severity === "Low" || target.severity === "Medium"
              ? "High"
              : target.severity,
        })
        .eq("id", complaintId);

      if (error) {
        showToast(error.message, "error");
        return;
      }

      await supabase.from("complaint_messages").insert({
        complaint_id: complaintId,
        sender_role: currentUser?.role ?? "student",
        message: `[ESCALATED to ${getRoleDisplayName(nextAuthority)}] ${
          reason.trim() || "Issue repeated / requires higher review."
        }`,
      });

      await loadWorkspace();
      showToast(
        `${target.trackingId} escalated to ${getRoleDisplayName(nextAuthority)}.`,
        "warning"
      );
    },
    [complaints, currentUser, loadWorkspace, showToast]
  );

  const updateComplaintStatus = useCallback(
    async (complaintId: string, status: ComplaintStatus) => {
      if (!isSupabaseConfigured()) return;
      const supabase = createClient();
      const { error } = await supabase
        .from("complaints")
        .update({ status })
        .eq("id", complaintId);
      if (error) {
        showToast(error.message, "error");
        return;
      }
      await loadWorkspace();
      showToast(`Complaint marked as ${status}.`, "success");
    },
    [loadWorkspace, showToast]
  );

  const addComplaintReply = useCallback(
    async (complaintId: string, message: string, isMaintenanceNote = false) => {
      if (!message.trim() || !currentUser || !isSupabaseConfigured()) return;
      const supabase = createClient();
      const prefix = isMaintenanceNote ? "[Maintenance Log] " : "";
      const { error } = await supabase.from("complaint_messages").insert({
        complaint_id: complaintId,
        sender_role: currentUser.role,
        message: `${prefix}${message.trim()}`,
      });
      if (error) {
        showToast(error.message, "error");
        return;
      }
      await loadWorkspace();
      showToast("Reply posted to secure thread.", "success");
    },
    [currentUser, loadWorkspace, showToast]
  );

  const addSubject = useCallback(
    async (subject: Omit<SubjectInfo, "id">) => {
      if (!isSupabaseConfigured()) return;
      const supabase = createClient();
      const dept = departments.find((d) => d.code === subject.department);
      const fac = users.find((u) => u.fullName === subject.facultyName);
      const { error } = await supabase.from("subjects").insert({
        code: subject.code.trim().toUpperCase(),
        name: subject.name.trim(),
        department_id: dept?.id ?? null,
        semester: subject.semester,
        faculty_id: fac?.id ?? null,
      });
      if (error) {
        showToast(error.message, "error");
        return;
      }
      await loadWorkspace();
      showToast(`Added subject ${subject.code}.`, "success");
    },
    [departments, users, loadWorkspace, showToast]
  );

  const deleteSubject = useCallback(
    async (id: string) => {
      if (!isSupabaseConfigured()) return;
      const supabase = createClient();
      const { error } = await supabase.from("subjects").delete().eq("id", id);
      if (error) {
        showToast(error.message, "error");
        return;
      }
      await loadWorkspace();
      showToast("Subject removed.", "info");
    },
    [loadWorkspace, showToast]
  );

  const addDirectoryPerson = useCallback(
    async (person: Omit<DirectoryPerson, "id">) => {
      await adminUpsertUser({
        username: person.email,
        password: "welcome123",
        role: person.type === "faculty" ? "faculty" : "student",
        fullName: person.name,
        email: person.email,
        employeeOrRollId: person.code,
        department: person.department,
        semester: person.semester,
        isDefaultPassword: true,
        profileCompleted: false,
      });
    },
    [adminUpsertUser]
  );

  const updateDirectoryPerson = useCallback(
    async (person: DirectoryPerson) => {
      if (!isSupabaseConfigured()) return;
      const supabase = createClient();
      const dept = departments.find((d) => d.code === person.department);
      const { error } = await supabase
        .from("profiles")
        .update({
          full_name: person.name,
          email: person.email,
          roll_or_emp_id: person.code,
          department_id: dept?.id ?? null,
          semester: person.semester ?? null,
        })
        .eq("id", person.id);
      if (error) {
        showToast(error.message, "error");
        return;
      }
      await loadWorkspace();
      showToast(`Updated ${person.name}.`, "success");
    },
    [departments, loadWorkspace, showToast]
  );

  const deleteDirectoryPerson = useCallback(
    async (id: string) => {
      await adminDeleteUser(id);
    },
    [adminDeleteUser]
  );

  const markAttendanceBatch = useCallback(
    async (params: {
      date: string;
      subjectCode: string;
      subjectName: string;
      department: string;
      semester: number;
      entries: {
        studentId: string;
        studentName: string;
        rollNo: string;
        status: AttendanceStatus;
      }[];
    }) => {
      if (!currentUser || !isSupabaseConfigured()) return;
      const sub = subjects.find((s) => s.code === params.subjectCode);
      if (!sub) {
        showToast("Create the subject in Supabase first.", "error");
        return;
      }
      const supabase = createClient();
      const rows = params.entries.map((e) => ({
        student_id: e.studentId,
        subject_id: sub.id,
        date: params.date,
        status: e.status,
        marked_by: currentUser.id,
      }));
      const { error } = await supabase
        .from("attendance")
        .upsert(rows, { onConflict: "student_id,subject_id,date" });
      if (error) {
        showToast(error.message, "error");
        return;
      }
      await loadWorkspace();
      showToast(`Saved attendance for ${params.subjectCode}.`, "success");
    },
    [currentUser, subjects, loadWorkspace, showToast]
  );

  const addTimetableSlot = useCallback(
    async (slot: Omit<TimetableSlot, "id">) => {
      if (!isSupabaseConfigured()) return;
      const sub = subjects.find((s) => s.code === slot.subjectCode) ?? subjects[0];
      const dept =
        departments.find((d) => d.code === slot.department) ?? departments[0];
      if (!sub || !dept) {
        showToast("Please create a department and subject first.", "error");
        return;
      }
      const [start_time, end_time] = slot.timeSlot.split("-").map((s) => s.trim());
      const supabase = createClient();
      const { error } = await supabase.from("timetable").insert({
        subject_id: sub.id,
        department_id: dept.id,
        semester: slot.semester,
        day_of_week: slot.day,
        start_time: start_time || "09:00",
        end_time: end_time || "10:00",
        room: slot.room,
        slot_type: "Lecture",
      });
      if (error) {
        showToast(error.message, "error");
        return;
      }
      await loadWorkspace();
      showToast(`Added ${slot.subjectCode} to ${slot.day}.`, "success");
    },
    [subjects, departments, loadWorkspace, showToast]
  );

  const deleteTimetableSlot = useCallback(
    async (id: string) => {
      if (!isSupabaseConfigured()) return;
      const supabase = createClient();
      const { error } = await supabase.from("timetable").delete().eq("id", id);
      if (error) {
        showToast(error.message, "error");
        return;
      }
      await loadWorkspace();
      showToast("Timetable slot removed.", "info");
    },
    [loadWorkspace, showToast]
  );

  const createAssignment = useCallback(
    async (asg: Omit<Assignment, "id" | "submissions">) => {
      if (!currentUser || !isSupabaseConfigured()) return;
      const sub = subjects.find((s) => s.code === asg.subjectCode) ?? subjects[0];
      if (!sub) {
        showToast("Please create a subject first.", "error");
        return;
      }
      const supabase = createClient();
      const { error } = await supabase.from("assignments").insert({
        title: asg.title,
        description: asg.description,
        subject_id: sub.id,
        due_date: asg.dueDate,
        created_by: currentUser.id,
      });
      if (error) {
        showToast(error.message, "error");
        return;
      }
      await loadWorkspace();
      showToast(`Published assignment: ${asg.title}`, "success");
    },
    [currentUser, subjects, loadWorkspace, showToast]
  );

  const submitAssignment = useCallback(
    (assignmentId: string, payload: { notes: string; fileName: string }) => {
      if (!currentUser) return;
      setAssignments((prev) =>
        prev.map((a) =>
          a.id === assignmentId
            ? {
                ...a,
                submissions: [
                  ...a.submissions.filter((s) => s.studentId !== currentUser.id),
                  {
                    id: `sub-${Date.now()}`,
                    studentId: currentUser.id,
                    studentName: currentUser.fullName,
                    rollNo: currentUser.employeeOrRollId,
                    submittedAt: nowTimestamp(),
                    notes: payload.notes,
                    fileName: payload.fileName || "submission.pdf",
                    status: "Submitted",
                  },
                ],
              }
            : a
        )
      );
      showToast("Submission recorded.", "success");
    },
    [currentUser, showToast]
  );

  const gradeSubmission = useCallback(
    (
      assignmentId: string,
      submissionId: string,
      marks: number,
      feedback: string
    ) => {
      setAssignments((prev) =>
        prev.map((a) =>
          a.id === assignmentId
            ? {
                ...a,
                submissions: a.submissions.map((s) =>
                  s.id === submissionId
                    ? { ...s, marks, feedback, status: "Graded" }
                    : s
                ),
              }
            : a
        )
      );
      showToast("Submission graded.", "success");
    },
    [showToast]
  );

  const saveExamResult = useCallback(
    (result: Omit<ExamResult, "id" | "grade" | "gradePoints">) => {
      const { grade, gradePoints } = computeGrade(
        result.marksObtained,
        result.maxMarks
      );
      setExamResults((prev) => [
        { ...result, id: `res-${Date.now()}`, grade, gradePoints },
        ...prev,
      ]);
      showToast(`Saved ${result.subjectCode} marks.`, "success");
    },
    [showToast]
  );

  const addExamSchedule = useCallback(
    (schedule: Omit<ExamSchedule, "id">) => {
      setExamSchedules((prev) => [
        ...prev,
        { ...schedule, id: `ex-${Date.now()}` },
      ]);
      showToast(`Scheduled ${schedule.subjectCode} exam.`, "success");
    },
    [showToast]
  );

  const createNotice = useCallback(
    async (
      notice: Omit<Notice, "id" | "createdAt" | "authorName" | "authorRole">
    ) => {
      if (!currentUser || !isSupabaseConfigured()) return;
      const supabase = createClient();
      const audience: UserRole[] = notice.audience.includes("all")
        ? ["admin", "dean", "hod", "warden", "caretaker", "sports", "faculty", "student"]
        : (notice.audience.filter((a) => a !== "all") as UserRole[]);
      const { error } = await supabase.from("notices").insert({
        title: notice.title,
        content: notice.content,
        category: notice.category,
        target_audience: audience,
        is_pinned: notice.isPinned,
        created_by: currentUser.id,
      });
      if (error) {
        showToast(error.message, "error");
        return;
      }
      await loadWorkspace();
      showToast("Notice published to Supabase.", "success");
    },
    [currentUser, loadWorkspace, showToast]
  );

  const togglePinNotice = useCallback(
    async (id: string) => {
      const target = notices.find((n) => n.id === id);
      if (!target || !isSupabaseConfigured()) return;
      const supabase = createClient();
      await supabase
        .from("notices")
        .update({ is_pinned: !target.isPinned })
        .eq("id", id);
      await loadWorkspace();
    },
    [notices, loadWorkspace]
  );

  const deleteNotice = useCallback(
    async (id: string) => {
      if (!isSupabaseConfigured()) return;
      const supabase = createClient();
      const { error } = await supabase.from("notices").delete().eq("id", id);
      if (error) {
        showToast(error.message, "error");
        return;
      }
      await loadWorkspace();
      showToast("Notice deleted.", "info");
    },
    [loadWorkspace, showToast]
  );

  const createFeeInvoice = useCallback(
    async (invoice: Omit<FeeInvoice, "id" | "invoiceNo">) => {
      if (!isSupabaseConfigured()) return;
      const supabase = createClient();
      const { error } = await supabase.from("fees").insert({
        student_id: invoice.studentId,
        title: invoice.title,
        amount: invoice.amount,
        status: invoice.status,
        due_date: invoice.dueDate,
      });
      if (error) {
        showToast(error.message, "error");
        return;
      }
      await loadWorkspace();
      showToast("Fee invoice created in Supabase.", "success");
    },
    [loadWorkspace, showToast]
  );

  const payFeeInvoice = useCallback(
    async (id: string) => {
      if (!isSupabaseConfigured()) return;
      const supabase = createClient();
      const { error } = await supabase
        .from("fees")
        .update({ status: "Paid", paid_at: new Date().toISOString() })
        .eq("id", id);
      if (error) {
        showToast(error.message, "error");
        return;
      }
      await loadWorkspace();
      showToast("Fee payment recorded in Supabase.", "success");
    },
    [loadWorkspace, showToast]
  );

  const completeSetupWizard = useCallback(
    async (payload: SetupWizardPayload) => {
      if (!isSupabaseConfigured()) return;
      const supabase = createClient();
      setCollegeName(payload.collegeName.trim() || DEFAULT_COLLEGE_NAME);

      for (const d of payload.departments) {
        await supabase
          .from("departments")
          .upsert(
            { name: d.name.trim(), code: d.code.trim().toUpperCase() },
            { onConflict: "code" }
          );
      }

      const { data: deptRows } = await supabase.from("departments").select("*");
      const deptMap = new Map(
        ((deptRows ?? []) as DbDepartmentRow[]).map((d) => [d.code, d.id])
      );

      for (const auth of payload.authorities) {
        if (!auth.email.trim() || !auth.password.trim()) continue;
        await fetch("/api/admin/users", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: auth.email.trim(),
            password: auth.password,
            fullName: auth.fullName.trim(),
            role: auth.role,
            departmentId: deptMap.get(auth.department.toUpperCase()) ?? null,
            rollOrEmpId: auth.employeeId,
            mustChangePassword: true,
          }),
        });
      }

      for (const p of payload.people) {
        if (!p.email.trim() || !p.password.trim()) continue;
        await fetch("/api/admin/users", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: p.email.trim(),
            password: p.password,
            fullName: p.name.trim(),
            role: p.type === "faculty" ? "faculty" : "student",
            departmentId: deptMap.get(p.department.toUpperCase()) ?? null,
            rollOrEmpId: p.code,
            semester: p.semester ?? null,
            mustChangePassword: true,
          }),
        });
      }

      for (const s of payload.subjects) {
        await supabase.from("subjects").upsert(
          {
            code: s.code.trim().toUpperCase(),
            name: s.name.trim(),
            department_id: deptMap.get(s.department.toUpperCase()) ?? null,
            semester: s.semester,
          },
          { onConflict: "code" }
        );
      }

      setSetupCompleted(true);
      setSetupWizardOpen(false);
      await loadWorkspace();
      showToast("Setup wizard saved to Supabase PostgreSQL.", "success");
    },
    [loadWorkspace, showToast]
  );

  const switchToDemoMode = useCallback(() => {
    setAppMode("demo");
    showToast("Run supabase/schema.sql or seed via Admin Setup Wizard.", "info");
  }, [showToast]);

  const switchToFreshSetupMode = useCallback(() => {
    setAppMode("fresh");
    setSetupWizardOpen(true);
  }, []);

  const updateHostelBlockStatus = useCallback(
    (
      blockId: string,
      updates: Partial<Pick<HostelBlockInfo, "waterStatus" | "wifiStatus">>
    ) => {
      setHostelBlocks((prev) =>
        prev.map((b) => (b.id === blockId ? { ...b, ...updates } : b))
      );
      showToast("Hostel utility status updated.", "success");
    },
    [showToast]
  );

  const updateSportsEquipment = useCallback(
    (
      eqId: string,
      updates: Partial<Pick<SportsEquipment, "available" | "condition">>
    ) => {
      setSportsEquipment((prev) =>
        prev.map((e) => (e.id === eqId ? { ...e, ...updates } : e))
      );
      showToast("Sports facility status updated.", "success");
    },
    [showToast]
  );

  const markNotificationRead = useCallback(
    (id: string) => {
      if (!currentUser) return;
      setNotifications((prev) =>
        prev.map((n) =>
          n.id === id && !n.readBy.includes(currentUser.id)
            ? { ...n, readBy: [...n.readBy, currentUser.id] }
            : n
        )
      );
    },
    [currentUser]
  );

  const markAllNotificationsRead = useCallback(() => {
    if (!currentUser) return;
    setNotifications((prev) =>
      prev.map((n) =>
        n.readBy.includes(currentUser.id)
          ? n
          : { ...n, readBy: [...n.readBy, currentUser.id] }
      )
    );
  }, [currentUser]);

  const resetDemoData = useCallback(() => {
    queueMicrotask(() => {
      void loadWorkspace();
    });
    showToast("Refreshed data from Supabase PostgreSQL.", "info");
  }, [loadWorkspace, showToast]);

  const value: CollegeContextValue = useMemo(
    () => ({
      isHydrated,
      supabaseConfigured,
      supabaseConfigError,
      authLoading,
      appMode,
      collegeName,
      setupCompleted,
      setupWizardOpen,
      setSetupWizardOpen,
      switchToDemoMode,
      switchToFreshSetupMode,
      completeSetupWizard,
      theme,
      toggleTheme,
      activeModule,
      setActiveModule,
      globalSearch,
      setGlobalSearch,
      toasts,
      showToast,
      dismissToast,
      users,
      currentUser,
      showOnboardingPrompt,
      dismissOnboardingPrompt,
      login,
      signUp,
      logout,
      refreshWorkspace: loadWorkspace,
      completeSecuritySetup,
      adminUpsertUser,
      adminResetUserPassword,
      adminDeleteUser,
      departments,
      subjects,
      directory,
      attendance,
      timetable,
      assignments,
      examSchedules,
      examResults,
      notices,
      fees,
      complaints,
      notifications,
      hostelBlocks,
      sportsEquipment,
      addSubject,
      deleteSubject,
      submitComplaint,
      escalateComplaint,
      updateComplaintStatus,
      addComplaintReply,
      addDirectoryPerson,
      updateDirectoryPerson,
      deleteDirectoryPerson,
      markAttendanceBatch,
      addTimetableSlot,
      deleteTimetableSlot,
      createAssignment,
      submitAssignment,
      gradeSubmission,
      saveExamResult,
      addExamSchedule,
      createNotice,
      togglePinNotice,
      deleteNotice,
      createFeeInvoice,
      payFeeInvoice,
      updateHostelBlockStatus,
      updateSportsEquipment,
      markNotificationRead,
      markAllNotificationsRead,
      resetDemoData,
    }),
    [
      isHydrated,
      supabaseConfigured,
      supabaseConfigError,
      authLoading,
      appMode,
      collegeName,
      setupCompleted,
      setupWizardOpen,
      switchToDemoMode,
      switchToFreshSetupMode,
      completeSetupWizard,
      theme,
      toggleTheme,
      activeModule,
      globalSearch,
      toasts,
      showToast,
      dismissToast,
      users,
      currentUser,
      showOnboardingPrompt,
      dismissOnboardingPrompt,
      login,
      signUp,
      logout,
      loadWorkspace,
      completeSecuritySetup,
      adminUpsertUser,
      adminResetUserPassword,
      adminDeleteUser,
      departments,
      subjects,
      directory,
      attendance,
      timetable,
      assignments,
      examSchedules,
      examResults,
      notices,
      fees,
      complaints,
      notifications,
      hostelBlocks,
      sportsEquipment,
      addSubject,
      deleteSubject,
      submitComplaint,
      escalateComplaint,
      updateComplaintStatus,
      addComplaintReply,
      addDirectoryPerson,
      updateDirectoryPerson,
      deleteDirectoryPerson,
      markAttendanceBatch,
      addTimetableSlot,
      deleteTimetableSlot,
      createAssignment,
      submitAssignment,
      gradeSubmission,
      saveExamResult,
      addExamSchedule,
      createNotice,
      togglePinNotice,
      deleteNotice,
      createFeeInvoice,
      payFeeInvoice,
      updateHostelBlockStatus,
      updateSportsEquipment,
      markNotificationRead,
      markAllNotificationsRead,
      resetDemoData,
    ]
  );

  return (
    <CollegeContext.Provider value={value}>{children}</CollegeContext.Provider>
  );
}

export function useCollege() {
  const ctx = useContext(CollegeContext);
  if (!ctx) {
    throw new Error("useCollege must be used inside CollegeProvider");
  }
  return ctx;
}
