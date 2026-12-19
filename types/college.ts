export type UserRole =
  | "admin"
  | "dean"
  | "hod"
  | "warden"
  | "caretaker"
  | "sports"
  | "faculty"
  | "student";

export interface UserAccount {
  id: string;
  username: string;
  password: string;
  role: UserRole;
  fullName: string;
  email: string;
  employeeOrRollId: string;
  department: string;
  semester?: number;
  hostelBlock?: string;
  hostelRoom?: string;
  designation?: string;
  phone?: string;
  isDefaultPassword: boolean;
  profileCompleted: boolean;
  avatarInitials: string;
}

export interface Department {
  id: string;
  code: string;
  name: string;
  hodName: string;
  totalStudents: number;
  totalFaculty: number;
  avgAttendance: number;
  avgCgpa: number;
}

export interface DirectoryPerson {
  id: string;
  type: "student" | "faculty";
  name: string;
  code: string;
  email: string;
  phone: string;
  department: string;
  semester?: number;
  subject?: string;
  designation?: string;
  hostelResident?: boolean;
  hostelBlock?: string;
  hostelRoom?: string;
  cgpa?: number;
  attendancePct?: number;
  status: "Active" | "On Leave" | "Graduated";
}

export type AttendanceStatus = "Present" | "Absent" | "Late";

export interface AttendanceRecord {
  id: string;
  date: string;
  subjectCode: string;
  subjectName: string;
  department: string;
  semester: number;
  studentId: string;
  studentName: string;
  rollNo: string;
  status: AttendanceStatus;
  markedBy: string;
}

export type WeekDay = "Mon" | "Tue" | "Wed" | "Thu" | "Fri" | "Sat";

export interface TimetableSlot {
  id: string;
  day: WeekDay;
  timeSlot: string;
  subjectCode: string;
  subjectName: string;
  facultyName: string;
  room: string;
  department: string;
  semester: number;
  color: "indigo" | "emerald" | "amber" | "rose" | "sky" | "violet";
}

export interface AssignmentSubmission {
  id: string;
  studentId: string;
  studentName: string;
  rollNo: string;
  submittedAt: string;
  notes: string;
  fileName: string;
  marks?: number;
  feedback?: string;
  status: "Submitted" | "Graded";
}

export interface Assignment {
  id: string;
  title: string;
  subjectCode: string;
  subjectName: string;
  department: string;
  semester: number;
  facultyName: string;
  dueDate: string;
  maxMarks: number;
  description: string;
  materialTitle?: string;
  submissions: AssignmentSubmission[];
}

export interface ExamSchedule {
  id: string;
  examName: string;
  subjectCode: string;
  subjectName: string;
  department: string;
  semester: number;
  date: string;
  time: string;
  room: string;
}

export interface ExamResult {
  id: string;
  examName: string;
  semester: number;
  department: string;
  subjectCode: string;
  subjectName: string;
  studentId: string;
  studentName: string;
  rollNo: string;
  marksObtained: number;
  maxMarks: number;
  credits: number;
  grade: string;
  gradePoints: number;
}

export type NoticeCategory =
  | "Academic"
  | "Hostel"
  | "Sports"
  | "Exam"
  | "General";

export interface Notice {
  id: string;
  title: string;
  content: string;
  category: NoticeCategory;
  audience: ("all" | UserRole)[];
  isPinned: boolean;
  isUrgent: boolean;
  authorName: string;
  authorRole: UserRole;
  createdAt: string;
}

export interface FeeInvoice {
  id: string;
  invoiceNo: string;
  studentId: string;
  studentName: string;
  rollNo: string;
  department: string;
  semester: number;
  title: string;
  amount: number;
  dueDate: string;
  status: "Paid" | "Pending" | "Overdue";
  paidAt?: string;
  paymentMethod?: string;
  transactionId?: string;
}

export type ComplaintCategory =
  | "Academic/Faculty"
  | "Hostel"
  | "Sports"
  | "Infrastructure/Admin";

export type ComplaintSeverity = "Low" | "Medium" | "High" | "Urgent";

export type ComplaintStatus =
  | "Pending"
  | "In Progress"
  | "Resolved"
  | "Escalated";

export interface ComplaintMessage {
  id: string;
  senderRole: UserRole | "student_anonymous";
  senderLabel: string;
  message: string;
  timestamp: string;
  isMaintenanceNote?: boolean;
}

export interface EscalationEvent {
  id: string;
  timestamp: string;
  action: string;
  fromAuthority?: UserRole;
  toAuthority: UserRole;
  reason: string;
  byLabel: string;
}

export interface Complaint {
  id: string;
  trackingId: string;
  /** Stored only for student ownership & privacy scoping; NEVER rendered in authority views. */
  studentUserId: string;
  title: string;
  description: string;
  category: ComplaintCategory;
  severity: ComplaintSeverity;
  aiAnalyzed: boolean;
  aiConfidence?: number;
  aiKeywords?: string[];
  assignedTo: UserRole;
  initialAuthority: UserRole;
  status: ComplaintStatus;
  isEscalated: boolean;
  repeatCount: number;
  createdAt: string;
  updatedAt: string;
  messages: ComplaintMessage[];
  escalationHistory: EscalationEvent[];
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  targetRoles: UserRole[];
  targetUserId?: string;
  readBy: string[];
  createdAt: string;
  type: "complaint" | "escalation" | "notice" | "academic" | "fee";
}

export interface HostelBlockInfo {
  id: string;
  name: string;
  totalRooms: number;
  occupiedRooms: number;
  totalCapacity: number;
  currentResidents: number;
  waterStatus: "Normal" | "Maintenance";
  wifiStatus: "Online" | "Degraded";
}

export interface SportsEquipment {
  id: string;
  name: string;
  facility: string;
  available: number;
  total: number;
  condition: "Good" | "Needs Repair" | "Maintenance";
}

export type AppMode = "demo" | "fresh";

export interface SubjectInfo {
  id: string;
  code: string;
  name: string;
  department: string;
  semester: number;
  credits: number;
  facultyName: string;
}

export type ActiveModule =
  | "dashboard"
  | "complaints"
  | "directory"
  | "attendance"
  | "timetable"
  | "assignments"
  | "exams"
  | "notices"
  | "fees"
  | "users"
  | "settings";
