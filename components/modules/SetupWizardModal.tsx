"use client";

import React, { useRef, useState } from "react";
import {
  SetupWizardAuthorityInput,
  SetupWizardPersonInput,
  useCollege,
} from "@/context/CollegeContext";
import { Modal } from "@/components/ui/Modal";
import { Badge } from "@/components/ui/Badge";
import { UserRole } from "@/types/college";
import {
  BookOpen,
  Building2,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  FileSpreadsheet,
  Plus,
  Rocket,
  ShieldCheck,
  Trash2,
  Upload,
  Users,
} from "lucide-react";

const SAMPLE_CSV = `type,name,code,email,department,semester,username,password
faculty,Dr. Meera Kulkarni,FAC-01,meera.k@college.edu,CSE,,meera.fac,fac123
faculty,Prof. Rakesh Verma,FAC-02,rakesh.v@college.edu,ECE,,rakesh.fac,fac123
student,Aryan Deshmukh,CS26-001,aryan.d@college.edu,CSE,1,aryan.stu,stu123
student,Neha Iyer,CS26-002,neha.i@college.edu,CSE,1,neha.stu,stu123
student,Karan Malhotra,EC26-001,karan.m@college.edu,ECE,1,karan.stu,stu123`;

export function SetupWizardModal() {
  const {
    currentUser,
    setupWizardOpen,
    setSetupWizardOpen,
    completeSetupWizard,
    showToast,
  } = useCollege();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  // Step 1: College Name & Departments
  const [collegeName, setCollegeName] = useState("Summit Institute of Technology");
  const [departments, setDepartments] = useState<
    { code: string; name: string; hodName: string }[]
  >([
    { code: "CSE", name: "Computer Science & Engineering", hodName: "Dr. HOD CSE" },
    { code: "ECE", name: "Electronics & Communication", hodName: "Dr. HOD ECE" },
  ]);
  const [newDept, setNewDept] = useState({ code: "", name: "", hodName: "" });

  // Step 2: Authority Logins
  const [authorities, setAuthorities] = useState<SetupWizardAuthorityInput[]>([
    {
      role: "dean",
      fullName: "Dean of Academics",
      username: "dean",
      password: "dean123",
      email: "dean@college.edu",
      employeeId: "DEAN-001",
      department: "Academic Affairs",
    },
    {
      role: "hod",
      fullName: "Head of Department (CSE)",
      username: "hod",
      password: "hod123",
      email: "hod.cse@college.edu",
      employeeId: "HOD-001",
      department: "CSE",
    },
    {
      role: "warden",
      fullName: "Chief Hostel Warden",
      username: "warden",
      password: "warden123",
      email: "warden@college.edu",
      employeeId: "WRD-001",
      department: "Hostel Affairs",
    },
    {
      role: "caretaker",
      fullName: "Hostel Caretaker",
      username: "caretaker",
      password: "caretaker123",
      email: "caretaker@college.edu",
      employeeId: "CTK-001",
      department: "Hostel Maintenance",
    },
    {
      role: "sports",
      fullName: "Sports Teacher",
      username: "sports",
      password: "sports123",
      email: "sports@college.edu",
      employeeId: "SPT-001",
      department: "Physical Education",
    },
  ]);

  // Step 3: Faculty & Students
  const [people, setPeople] = useState<SetupWizardPersonInput[]>([]);
  const [personForm, setPersonForm] = useState<SetupWizardPersonInput>({
    type: "student",
    name: "",
    code: "",
    email: "",
    phone: "",
    department: "CSE",
    semester: 1,
    subject: "",
    designation: "Assistant Professor",
    username: "",
    password: "welcome123",
  });
  const [csvPasteOpen, setCsvPasteOpen] = useState(false);
  const [csvText, setCsvText] = useState(SAMPLE_CSV);

  // Step 4: Subjects & Assigned Teachers
  const [subjects, setSubjects] = useState<
    {
      code: string;
      name: string;
      department: string;
      semester: number;
      credits: number;
      facultyName: string;
    }[]
  >([]);
  const [subForm, setSubForm] = useState({
    code: "",
    name: "",
    department: "CSE",
    semester: 1,
    credits: 4,
    facultyName: "",
  });

  if (currentUser?.role !== "admin" || !setupWizardOpen) return null;

  const handleAddDept = () => {
    if (!newDept.code.trim() || !newDept.name.trim()) return;
    setDepartments((prev) => [
      ...prev,
      {
        code: newDept.code.trim().toUpperCase(),
        name: newDept.name.trim(),
        hodName: newDept.hodName.trim() || "TBD",
      },
    ]);
    setNewDept({ code: "", name: "", hodName: "" });
  };

  const updateAuthorityField = (
    role: UserRole,
    field: keyof SetupWizardAuthorityInput,
    val: string
  ) => {
    setAuthorities((prev) =>
      prev.map((a) => (a.role === role ? { ...a, [field]: val } : a))
    );
  };

  const handleAddPerson = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !personForm.name.trim() ||
      !personForm.code.trim() ||
      !personForm.username.trim()
    ) {
      showToast("Name, ID/Roll No, and Username are required.", "error");
      return;
    }
    setPeople((prev) => [
      ...prev,
      {
        ...personForm,
        email:
          personForm.email.trim() ||
          `${personForm.username.trim().toLowerCase()}@college.edu`,
      },
    ]);
    setPersonForm((p) => ({
      ...p,
      name: "",
      code: "",
      email: "",
      username: "",
    }));
  };

  const parseCsvRows = (raw: string) => {
    const lines = raw
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return;

    const startIdx = lines[0].toLowerCase().startsWith("type,") ? 1 : 0;
    const imported: SetupWizardPersonInput[] = [];

    for (let i = startIdx; i < lines.length; i++) {
      const cols = lines[i].split(",").map((c) => c.trim());
      if (cols.length < 4) continue;
      const rawType = cols[0].toLowerCase() === "faculty" ? "faculty" : "student";
      const name = cols[1] || `User ${i}`;
      const code = cols[2] || `ID-${100 + i}`;
      const email = cols[3] || `${code.toLowerCase()}@college.edu`;
      const dept = (cols[4] || departments[0]?.code || "CSE").toUpperCase();
      const sem = cols[5] ? Number(cols[5]) || 1 : 1;
      const username =
        cols[6] || name.toLowerCase().replace(/[^a-z0-9]/g, ".").slice(0, 16);
      const password = cols[7] || "welcome123";

      imported.push({
        type: rawType,
        name,
        code,
        email,
        phone: "",
        department: dept,
        semester: rawType === "student" ? sem : undefined,
        designation: rawType === "faculty" ? "Faculty" : undefined,
        username,
        password,
      });
    }

    if (imported.length === 0) {
      showToast("No valid rows found in CSV.", "error");
      return;
    }

    setPeople((prev) => [...prev, ...imported]);
    setCsvPasteOpen(false);
    showToast(`Imported ${imported.length} faculty/student accounts from CSV.`, "success");
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        parseCsvRows(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const handleDownloadSampleCsv = () => {
    const blob = new Blob([SAMPLE_CSV], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "college_roster_template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const facultyOptions = [
    ...people.filter((p) => p.type === "faculty").map((p) => p.name),
    ...authorities
      .filter((a) => a.role === "hod")
      .map((a) => a.fullName),
  ];

  const handleAddSubject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subForm.code.trim() || !subForm.name.trim()) return;
    setSubjects((prev) => [
      ...prev,
      {
        ...subForm,
        code: subForm.code.trim().toUpperCase(),
        facultyName:
          subForm.facultyName.trim() || facultyOptions[0] || "Assigned Faculty",
      },
    ]);
    setSubForm((p) => ({ ...p, code: "", name: "" }));
  };

  const handleFinish = () => {
    if (!collegeName.trim() || departments.length === 0) {
      showToast("Please provide a College Name and at least 1 Department.", "error");
      setStep(1);
      return;
    }
    completeSetupWizard({
      collegeName,
      departments,
      authorities,
      people,
      subjects,
    });
  };

  const stepsMeta = [
    { num: 1 as const, label: "College & Depts", icon: Building2 },
    { num: 2 as const, label: "Authority Logins", icon: ShieldCheck },
    { num: 3 as const, label: "Faculty & Students", icon: Users },
    { num: 4 as const, label: "Subjects & Teachers", icon: BookOpen },
  ];

  return (
    <Modal
      open={setupWizardOpen}
      onClose={() => setSetupWizardOpen(false)}
      title="Fresh Setup Mode — 4-Step College Onboarding Wizard"
      subtitle="Configure your institution from a clean slate. Every created account will prompt for a personal password on first login."
      maxWidth="max-w-4xl"
    >
      <div className="space-y-6">
        {/* Stepper Header */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {stepsMeta.map((s) => {
            const Icon = s.icon;
            const active = step === s.num;
            const completed = step > s.num;
            return (
              <button
                key={s.num}
                type="button"
                onClick={() => setStep(s.num)}
                className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-xs transition-colors ${
                  active
                    ? "border-indigo-600 bg-indigo-50 text-indigo-800 dark:border-indigo-500 dark:bg-indigo-950/60 dark:text-indigo-200"
                    : completed
                    ? "border-emerald-200 bg-emerald-50/70 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300"
                    : "border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-950"
                }`}
              >
                <div
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[11px] font-bold ${
                    active
                      ? "bg-indigo-600 text-white"
                      : completed
                      ? "bg-emerald-600 text-white"
                      : "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  }`}
                >
                  {completed ? <Check className="h-3.5 w-3.5" /> : s.num}
                </div>
                <div className="min-w-0">
                  <p className="truncate font-semibold">{s.label}</p>
                  <Icon className="hidden" />
                </div>
              </button>
            );
          })}
        </div>

        {/* STEP 1: College Name & Departments */}
        {step === 1 && (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold mb-1.5">
                Institution / College Name
              </label>
              <input
                value={collegeName}
                onChange={(e) => setCollegeName(e.target.value)}
                placeholder="e.g., Summit Institute of Technology"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>

            <div className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Academic Departments ({departments.length})
                </h4>
              </div>

              <div className="space-y-2">
                {departments.map((d, idx) => (
                  <div
                    key={`${d.code}-${idx}`}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs dark:bg-slate-950"
                  >
                    <div>
                      <Badge variant="indigo">{d.code}</Badge>{" "}
                      <span className="ml-2 font-semibold">{d.name}</span>
                      <span className="ml-2 text-slate-500">
                        (HOD: {d.hodName})
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setDepartments((prev) =>
                          prev.filter((_, i) => i !== idx)
                        )
                      }
                      className="text-rose-500 hover:text-rose-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="grid gap-2 sm:grid-cols-4 pt-2">
                <input
                  placeholder="Code (e.g. MECH)"
                  value={newDept.code}
                  onChange={(e) =>
                    setNewDept((p) => ({ ...p, code: e.target.value }))
                  }
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                />
                <input
                  placeholder="Department Name"
                  value={newDept.name}
                  onChange={(e) =>
                    setNewDept((p) => ({ ...p, name: e.target.value }))
                  }
                  className="sm:col-span-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                />
                <button
                  type="button"
                  onClick={handleAddDept}
                  className="inline-flex items-center justify-center gap-1 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Dept
                </button>
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: Create Authority Logins */}
        {step === 2 && (
          <div className="space-y-3">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Assign initial login credentials for Dean, HOD, Warden, Caretaker,
              and Sports Teacher. Each authority will be prompted to set a
              personal password when they first sign in.
            </p>
            <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
              {authorities.map((auth) => (
                <div
                  key={auth.role}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/60 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <Badge variant="indigo">{auth.role.toUpperCase()}</Badge>
                    <span className="text-[11px] text-slate-500">
                      ID: {auth.employeeId}
                    </span>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-4">
                    <input
                      placeholder="Full Name"
                      value={auth.fullName}
                      onChange={(e) =>
                        updateAuthorityField(
                          auth.role,
                          "fullName",
                          e.target.value
                        )
                      }
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                    />
                    <input
                      placeholder="Username"
                      value={auth.username}
                      onChange={(e) =>
                        updateAuthorityField(
                          auth.role,
                          "username",
                          e.target.value
                        )
                      }
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-mono dark:border-slate-700 dark:bg-slate-900"
                    />
                    <input
                      placeholder="Initial Password"
                      value={auth.password}
                      onChange={(e) =>
                        updateAuthorityField(
                          auth.role,
                          "password",
                          e.target.value
                        )
                      }
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-mono dark:border-slate-700 dark:bg-slate-900"
                    />
                    <input
                      placeholder="Email"
                      value={auth.email}
                      onChange={(e) =>
                        updateAuthorityField(auth.role, "email", e.target.value)
                      }
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* STEP 3: Add Faculty & Students (Manual + CSV Import) */}
        {step === 3 && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-200 bg-indigo-50/70 p-3 dark:border-indigo-900 dark:bg-indigo-950/40">
              <div className="flex items-center gap-2 text-xs">
                <FileSpreadsheet className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                <span>
                  Bulk-import Faculty & Students with login credentials via CSV.
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.txt"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={handleDownloadSampleCsv}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  <Download className="h-3.5 w-3.5" />
                  Template CSV
                </button>
                <button
                  type="button"
                  onClick={() => setCsvPasteOpen((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-lg border border-indigo-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-50 dark:border-indigo-800 dark:bg-slate-900 dark:text-indigo-300"
                >
                  Paste CSV Data
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-indigo-700"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Import CSV File
                </button>
              </div>
            </div>

            {csvPasteOpen && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950 space-y-2">
                <textarea
                  rows={5}
                  value={csvText}
                  onChange={(e) => setCsvText(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white p-2 font-mono text-[11px] dark:border-slate-700 dark:bg-slate-900"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setCsvPasteOpen(false)}
                    className="rounded-lg border border-slate-200 px-3 py-1 text-xs dark:border-slate-700"
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    onClick={() => parseCsvRows(csvText)}
                    className="rounded-lg bg-indigo-600 px-3 py-1 text-xs font-semibold text-white"
                  >
                    Parse & Add Rows
                  </button>
                </div>
              </div>
            )}

            {/* Manual Add Form */}
            <form
              onSubmit={handleAddPerson}
              className="rounded-xl border border-slate-200 p-3.5 dark:border-slate-800 space-y-2.5"
            >
              <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Add Individual Faculty / Student
              </p>
              <div className="grid gap-2 sm:grid-cols-4">
                <select
                  value={personForm.type}
                  onChange={(e) =>
                    setPersonForm((p) => ({
                      ...p,
                      type: e.target.value as "student" | "faculty",
                    }))
                  }
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                >
                  <option value="student">Student</option>
                  <option value="faculty">Faculty</option>
                </select>
                <input
                  placeholder="Full Name"
                  value={personForm.name}
                  onChange={(e) =>
                    setPersonForm((p) => ({ ...p, name: e.target.value }))
                  }
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                />
                <input
                  placeholder="Roll No / Emp ID"
                  value={personForm.code}
                  onChange={(e) =>
                    setPersonForm((p) => ({ ...p, code: e.target.value }))
                  }
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                />
                <select
                  value={personForm.department}
                  onChange={(e) =>
                    setPersonForm((p) => ({ ...p, department: e.target.value }))
                  }
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                >
                  {departments.map((d) => (
                    <option key={d.code} value={d.code}>
                      {d.code}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid gap-2 sm:grid-cols-4">
                <input
                  placeholder="Email"
                  value={personForm.email}
                  onChange={(e) =>
                    setPersonForm((p) => ({ ...p, email: e.target.value }))
                  }
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                />
                <input
                  placeholder="Login Username"
                  value={personForm.username}
                  onChange={(e) =>
                    setPersonForm((p) => ({ ...p, username: e.target.value }))
                  }
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-mono dark:border-slate-700 dark:bg-slate-950"
                />
                <input
                  placeholder="Temp Password"
                  value={personForm.password}
                  onChange={(e) =>
                    setPersonForm((p) => ({ ...p, password: e.target.value }))
                  }
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-mono dark:border-slate-700 dark:bg-slate-950"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add User
                </button>
              </div>
            </form>

            {/* Staged People List */}
            <div className="max-h-44 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100 dark:border-slate-800 dark:divide-slate-800">
              {people.length === 0 ? (
                <p className="p-4 text-center text-xs text-slate-400">
                  No faculty or students added yet. Use the form above or click{" "}
                  <strong>Import CSV File</strong> /{" "}
                  <strong>Paste CSV Data</strong>.
                </p>
              ) : (
                people.map((p, idx) => (
                  <div
                    key={`${p.code}-${idx}`}
                    className="flex items-center justify-between px-3 py-2 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <Badge
                        variant={p.type === "faculty" ? "sky" : "indigo"}
                      >
                        {p.type}
                      </Badge>
                      <span className="font-semibold">{p.name}</span>
                      <span className="font-mono text-[11px] text-slate-500">
                        ({p.code} • @{p.username} / {p.password})
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setPeople((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="text-rose-500 hover:text-rose-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* STEP 4: Create Subjects & Assign Teachers */}
        {step === 4 && (
          <div className="space-y-4">
            <form
              onSubmit={handleAddSubject}
              className="rounded-xl border border-slate-200 p-3.5 dark:border-slate-800 space-y-2.5"
            >
              <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Create Course Subject & Assign Teacher
              </p>
              <div className="grid gap-2 sm:grid-cols-3">
                <input
                  placeholder="Code (e.g. CS101)"
                  value={subForm.code}
                  onChange={(e) =>
                    setSubForm((p) => ({ ...p, code: e.target.value }))
                  }
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                />
                <input
                  placeholder="Subject Name (e.g. Data Structures)"
                  value={subForm.name}
                  onChange={(e) =>
                    setSubForm((p) => ({ ...p, name: e.target.value }))
                  }
                  className="sm:col-span-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <div className="grid gap-2 sm:grid-cols-4">
                <select
                  value={subForm.department}
                  onChange={(e) =>
                    setSubForm((p) => ({ ...p, department: e.target.value }))
                  }
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                >
                  {departments.map((d) => (
                    <option key={d.code} value={d.code}>
                      {d.code}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={1}
                  max={8}
                  value={subForm.semester}
                  onChange={(e) =>
                    setSubForm((p) => ({
                      ...p,
                      semester: Number(e.target.value),
                    }))
                  }
                  placeholder="Sem"
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                />
                <input
                  list="wizard-faculty-options"
                  placeholder="Assigned Teacher"
                  value={subForm.facultyName}
                  onChange={(e) =>
                    setSubForm((p) => ({ ...p, facultyName: e.target.value }))
                  }
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                />
                <datalist id="wizard-faculty-options">
                  {facultyOptions.map((f) => (
                    <option key={f} value={f} />
                  ))}
                </datalist>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Subject
                </button>
              </div>
            </form>

            <div className="max-h-44 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100 dark:border-slate-800 dark:divide-slate-800">
              {subjects.length === 0 ? (
                <p className="p-4 text-center text-xs text-slate-400">
                  No subjects added yet. Add at least one subject above (or
                  finish and add subjects later).
                </p>
              ) : (
                subjects.map((s, idx) => (
                  <div
                    key={`${s.code}-${idx}`}
                    className="flex items-center justify-between px-3 py-2 text-xs"
                  >
                    <div>
                      <Badge variant="indigo">{s.code}</Badge>{" "}
                      <span className="ml-2 font-semibold">{s.name}</span>
                      <span className="ml-2 text-slate-500">
                        ({s.department} Sem {s.semester} • {s.facultyName})
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setSubjects((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="text-rose-500 hover:text-rose-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="rounded-xl bg-emerald-50 p-3 text-xs text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
              <strong>Ready to Launch:</strong> {departments.length}{" "}
              department(s),{" "}
              {authorities.filter((a) => a.username.trim()).length} authority
              logins, {people.length} faculty & student accounts, and{" "}
              {subjects.length} subjects will be provisioned.
            </div>
          </div>
        )}

        {/* Footer Controls */}
        <div className="flex items-center justify-between border-t border-slate-200 pt-4 dark:border-slate-800">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => setStep((s) => Math.max(1, s - 1) as 1 | 2 | 3 | 4)}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300"
          >
            <ChevronLeft className="h-4 w-4" />
            Previous
          </button>

          <div className="flex items-center gap-2">
            {step < 4 ? (
              <button
                type="button"
                onClick={() =>
                  setStep((s) => Math.min(4, s + 1) as 1 | 2 | 3 | 4)
                }
                className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                Next Step
                <ChevronRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleFinish}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                <Rocket className="h-4 w-4" />
                Complete Setup & Launch
              </button>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
}
