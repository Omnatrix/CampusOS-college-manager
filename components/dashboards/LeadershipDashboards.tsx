"use client";

import React, { useState } from "react";
import { useCollege } from "@/context/CollegeContext";
import {
  Badge,
  ComplaintStatusBadge,
  SeverityBadge,
} from "@/components/ui/Badge";
import { getRoleDisplayName } from "@/lib/aiComplaintRouter";
import {
  AlertTriangle,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  CreditCard,
  EyeOff,
  Flame,
  GraduationCap,
  ShieldAlert,
  TrendingUp,
  UserCog,
  Users,
  Wand2,
} from "lucide-react";

export function AdminDashboard() {
  const {
    appMode,
    collegeName,
    directory,
    attendance,
    fees,
    complaints,
    notices,
    departments,
    setActiveModule,
    setSetupWizardOpen,
  } = useCollege();

  const students = directory.filter((d) => d.type === "student");
  const faculty = directory.filter((d) => d.type === "faculty");
  const presentCount = attendance.filter((a) => a.status !== "Absent").length;
  const avgAttendance =
    attendance.length > 0
      ? Math.round((presentCount / attendance.length) * 100)
      : appMode === "fresh"
      ? 0
      : 84;
  const pendingFeesTotal = fees
    .filter((f) => f.status !== "Paid")
    .reduce((acc, f) => acc + f.amount, 0);
  const escalatedCount = complaints.filter(
    (c) => c.isEscalated && c.status !== "Resolved"
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">
              System Administration Overview
            </h1>
            <Badge variant={appMode === "demo" ? "indigo" : "emerald"}>
              {appMode === "demo" ? "Demo Mode" : "Fresh Setup Mode"}
            </Badge>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {collegeName} — Campus KPIs, credential governance, fee status, and
            mode controls.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setActiveModule("settings")}
            className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-300"
          >
            <Wand2 className="h-3.5 w-3.5" />
            Clean Start / Mode Toggle
          </button>
          {appMode === "fresh" && (
            <button
              onClick={() => setSetupWizardOpen(true)}
              className="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              Setup Wizard
            </button>
          )}
          <button
            onClick={() => setActiveModule("users")}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            <UserCog className="h-3.5 w-3.5" />
            User & Credential Manager
          </button>
          <button
            onClick={() => setActiveModule("notices")}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
          >
            Post Global Notice
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          title="Total Students"
          value={String(students.length)}
          sub="Registered in Supabase profiles"
          icon={GraduationCap}
          tone="indigo"
        />
        <KpiCard
          title="Total Faculty"
          value={String(faculty.length)}
          sub={`${departments.length} academic department${
            departments.length === 1 ? "" : "s"
          }`}
          icon={Users}
          tone="sky"
        />
        <KpiCard
          title="Avg Attendance"
          value={`${avgAttendance}%`}
          sub="Threshold target: 75%"
          icon={TrendingUp}
          tone="emerald"
        />
        <KpiCard
          title="Pending Fees"
          value={`₹${pendingFeesTotal.toLocaleString("en-IN")}`}
          sub={`${fees.filter((f) => f.status === "Overdue").length} overdue invoice(s)`}
          icon={CreditCard}
          tone="amber"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Enrollment & Dept Chart */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Department Enrollment & Academic Health
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Active student intake vs attendance average across departments
              </p>
            </div>
            <Badge variant="indigo">AY 2026-27</Badge>
          </div>

          <div className="space-y-4">
            {departments.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">
                No departments configured yet. Launch the Setup Wizard to add
                departments.
              </p>
            ) : (
              departments.map((dept) => {
                const stuPct = Math.min(
                  100,
                  Math.round((dept.totalStudents / 60) * 100)
                );
                return (
                  <div
                    key={dept.id}
                    className="rounded-xl border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="text-xs font-bold text-slate-900 dark:text-white">
                          {dept.name} ({dept.code})
                        </span>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          HOD: {dept.hodName} • {dept.totalFaculty} Faculty
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="emerald">
                          {dept.avgAttendance}% Att.
                        </Badge>
                        <Badge variant="indigo">
                          {dept.totalStudents} Students
                        </Badge>
                      </div>
                    </div>
                    <div className="mt-3">
                      <div className="flex justify-between text-[11px] text-slate-500 mb-1">
                        <span>Department Roster</span>
                        <span className="font-semibold text-slate-700 dark:text-slate-300">
                          {dept.totalStudents} enrolled
                        </span>
                      </div>
                      <div className="h-2.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-indigo-600"
                          style={{ width: `${stuPct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Escalations & Fee Snapshot */}
        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-rose-600" />
                Campus Escalation Monitor
              </h2>
              <Badge variant="rose">{escalatedCount} Active</Badge>
            </div>
            <div className="space-y-2.5">
              {complaints.slice(0, 3).map((c) => (
                <div
                  key={c.id}
                  className="rounded-xl border border-slate-100 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-bold text-indigo-600 dark:text-indigo-400">
                      Anonymous • {c.trackingId}
                    </span>
                    <ComplaintStatusBadge status={c.status} />
                  </div>
                  <p className="mt-1 text-xs font-medium text-slate-800 dark:text-slate-200 line-clamp-1">
                    {c.title}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    Assigned: {getRoleDisplayName(c.assignedTo)}
                  </p>
                </div>
              ))}
            </div>
            <button
              onClick={() => setActiveModule("complaints")}
              className="mt-3 w-full rounded-xl border border-slate-200 py-2 text-xs font-semibold text-indigo-600 hover:bg-indigo-50 dark:border-slate-800 dark:text-indigo-400 dark:hover:bg-indigo-950/30"
            >
              Open Grievance Portal
            </button>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Recent Global Notices
              </h2>
              <button
                onClick={() => setActiveModule("notices")}
                className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
              >
                Manage ({notices.length})
              </button>
            </div>
            <div className="space-y-2">
              {notices.slice(0, 2).map((n) => (
                <div
                  key={n.id}
                  className="rounded-xl bg-slate-50 p-2.5 text-xs dark:bg-slate-950"
                >
                  <p className="font-semibold text-slate-800 dark:text-slate-200 line-clamp-1">
                    {n.title}
                  </p>
                  <p className="text-[11px] text-slate-500">{n.createdAt}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function DeanDashboard() {
  const {
    complaints,
    departments,
    updateComplaintStatus,
    addComplaintReply,
    setActiveModule,
  } = useCollege();

  const [resolutionNote, setResolutionNote] = useState<Record<string, string>>(
    {}
  );

  const deanTickets = complaints.filter(
    (c) => c.assignedTo === "dean" || c.isEscalated
  );
  const openEscalated = deanTickets.filter((c) => c.status !== "Resolved");

  const handleFinalResolve = (id: string) => {
    const note = resolutionNote[id]?.trim();
    if (note) {
      addComplaintReply(id, note);
    }
    updateComplaintStatus(id, "Resolved");
    setResolutionNote((prev) => ({ ...prev, [id]: "" }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            Dean of Academics — Executive Governance
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Escalated academic & campus grievances, repeat-issue alerts, and
            department summaries.
          </p>
        </div>
        <button
          onClick={() => setActiveModule("complaints")}
          className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
        >
          Open Full Grievance Inbox
        </button>
      </div>

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-3">
        <KpiCard
          title="Escalated Tickets"
          value={String(openEscalated.length)}
          sub="Requiring Dean intervention"
          icon={Flame}
          tone="rose"
        />
        <KpiCard
          title="Repeat-Issue Alerts"
          value={String(complaints.filter((c) => c.repeatCount > 1).length)}
          sub="Flagged by similarity engine"
          icon={AlertTriangle}
          tone="amber"
        />
        <KpiCard
          title="Departments"
          value={String(departments.length)}
          sub="Avg CGPA 8.22 across campus"
          icon={Building2}
          tone="indigo"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Escalated Complaints Inbox */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Escalated & Repeat Grievances (Anonymous)
            </h2>
            <Badge variant="rose">{deanTickets.length} Total</Badge>
          </div>

          <div className="space-y-3">
            {deanTickets.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">
                No escalated complaints assigned to Dean right now.
              </p>
            ) : (
              deanTickets.map((c) => (
              <div
                key={c.id}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-indigo-700 dark:text-indigo-300">
                    <EyeOff className="h-3.5 w-3.5 text-emerald-600" />
                    Anonymous Student • Token: {c.trackingId}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <SeverityBadge severity={c.severity} />
                    <ComplaintStatusBadge status={c.status} />
                  </div>
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    {c.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                    {c.description}
                  </p>
                  <p className="mt-1.5 text-[11px] text-amber-700 dark:text-amber-400 font-medium">
                    Escalated from {getRoleDisplayName(c.initialAuthority)} •{" "}
                    {c.repeatCount} occurrences
                  </p>
                </div>

                {c.status !== "Resolved" && (
                  <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                    <input
                      type="text"
                      value={resolutionNote[c.id] ?? ""}
                      onChange={(e) =>
                        setResolutionNote((prev) => ({
                          ...prev,
                          [c.id]: e.target.value,
                        }))
                      }
                      placeholder="Issue final Dean directive / resolution note..."
                      className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                    <button
                      onClick={() => handleFinalResolve(c.id)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Issue Final Resolution
                    </button>
                  </div>
                )}
              </div>
              ))
            )}
          </div>
        </div>

        {/* Department Summaries */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 space-y-3">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Department-Level Performance
            </h2>
            {departments.length === 0 ? (
              <p className="py-4 text-center text-xs text-slate-400">
                No departments registered in Supabase yet.
              </p>
            ) : (
              departments.map((d) => (
              <div
                key={d.id}
                className="rounded-xl border border-slate-100 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900 dark:text-white">
                    {d.name}
                  </span>
                  <Badge variant="indigo">{d.code}</Badge>
                </div>
                <p className="mt-1 text-[11px] text-slate-500">
                  HOD: {d.hodName}
                </p>
                <div className="mt-2.5 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-lg bg-white p-2 dark:bg-slate-900">
                    <p className="text-xs font-bold">{d.totalStudents}</p>
                    <p className="text-[10px] text-slate-500">Students</p>
                  </div>
                  <div className="rounded-lg bg-white p-2 dark:bg-slate-900">
                    <p className="text-xs font-bold text-emerald-600">
                      {d.avgAttendance}%
                    </p>
                    <p className="text-[10px] text-slate-500">Attendance</p>
                  </div>
                  <div className="rounded-lg bg-white p-2 dark:bg-slate-900">
                    <p className="text-xs font-bold text-indigo-600">
                      {d.totalFaculty}
                    </p>
                    <p className="text-[10px] text-slate-500">Faculty</p>
                  </div>
                </div>
              </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function HodDashboard() {
  const {
    complaints,
    directory,
    timetable,
    escalateComplaint,
    addComplaintReply,
    updateComplaintStatus,
    setActiveModule,
  } = useCollege();

  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  const academicComplaints = complaints.filter(
    (c) => c.category === "Academic/Faculty" && c.assignedTo === "hod"
  );
  const cseStudents = directory.filter(
    (d) => d.type === "student" && d.department === "CSE"
  );
  const cseFaculty = directory.filter(
    (d) => d.type === "faculty" && d.department === "CSE"
  );
  const cseSlots = timetable.filter((t) => t.department === "CSE").slice(0, 5);

  const avgAtt =
    cseStudents.length > 0
      ? Math.round(
          cseStudents.reduce((a, s) => a + (s.attendancePct ?? 80), 0) /
            cseStudents.length
        )
      : 82;
  const avgCgpa =
    cseStudents.length > 0
      ? (
          cseStudents.reduce((a, s) => a + (s.cgpa ?? 8.2), 0) /
          cseStudents.length
        ).toFixed(2)
      : "8.31";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            HOD Dashboard — Computer Science & Engineering
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Department attendance & grade metrics, anonymous academic complaints,
            and faculty schedules.
          </p>
        </div>
        <button
          onClick={() => setActiveModule("complaints")}
          className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
        >
          Open Academic Inbox
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <KpiCard
          title="CSE Attendance"
          value={`${avgAtt}%`}
          sub={`${cseStudents.filter((s) => (s.attendancePct ?? 80) < 75).length} below 75%`}
          icon={TrendingUp}
          tone="emerald"
        />
        <KpiCard
          title="Dept Avg CGPA"
          value={avgCgpa}
          sub="Semester 3 & 5 cohort"
          icon={GraduationCap}
          tone="indigo"
        />
        <KpiCard
          title="Active Faculty"
          value={String(cseFaculty.length)}
          sub="CSE teaching staff"
          icon={Users}
          tone="sky"
        />
        <KpiCard
          title="HOD Inbox"
          value={String(academicComplaints.length)}
          sub="Anonymous academic tickets"
          icon={AlertTriangle}
          tone="amber"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Academic Complaints Inbox */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Academic & Faculty Complaints (Anonymous)
            </h2>
            <Badge variant="sky">{academicComplaints.length} Assigned</Badge>
          </div>

          {academicComplaints.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">
              No pending academic complaints assigned to HOD right now.
            </p>
          ) : (
            <div className="space-y-3">
              {academicComplaints.map((c) => (
                <div
                  key={c.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400">
                      <EyeOff className="h-3.5 w-3.5 text-emerald-600" />
                      Anonymous Student • Token: {c.trackingId}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <SeverityBadge severity={c.severity} />
                      <ComplaintStatusBadge status={c.status} />
                    </div>
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                      {c.title}
                    </h3>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                      {c.description}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <input
                      type="text"
                      value={replyDrafts[c.id] ?? ""}
                      onChange={(e) =>
                        setReplyDrafts((p) => ({ ...p, [c.id]: e.target.value }))
                      }
                      placeholder="Reply anonymously to student..."
                      className="flex-1 min-w-[180px] rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                    <button
                      onClick={() => {
                        if (!replyDrafts[c.id]?.trim()) return;
                        addComplaintReply(c.id, replyDrafts[c.id]);
                        setReplyDrafts((p) => ({ ...p, [c.id]: "" }));
                      }}
                      className="rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                    >
                      Respond
                    </button>
                    {c.status !== "Resolved" && (
                      <>
                        <button
                          onClick={() => updateComplaintStatus(c.id, "Resolved")}
                          className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                        >
                          Resolve
                        </button>
                        <button
                          onClick={() =>
                            escalateComplaint(
                              c.id,
                              "Escalated by HOD to Dean for academic policy decision."
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300"
                        >
                          <ArrowUpRight className="h-3.5 w-3.5" />
                          Escalate to Dean
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Faculty Schedule Overview */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              CSE Faculty Schedule Snapshot
            </h2>
            <button
              onClick={() => setActiveModule("timetable")}
              className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
            >
              Full Timetable
            </button>
          </div>
          <div className="space-y-2.5">
            {cseSlots.map((slot) => (
              <div
                key={slot.id}
                className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-950"
              >
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">
                    {slot.subjectCode} — {slot.subjectName}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {slot.facultyName} • {slot.room}
                  </p>
                </div>
                <Badge variant="indigo">
                  {slot.day} {slot.timeSlot.split(" - ")[0]}
                </Badge>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function KpiCard({
  title,
  value,
  sub,
  icon: Icon,
  tone,
}: {
  title: string;
  value: string;
  sub: string;
  icon: React.ComponentType<{ className?: string }>;
  tone: "indigo" | "emerald" | "amber" | "rose" | "sky";
}) {
  const toneClasses = {
    indigo: "bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400",
    emerald: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400",
    amber: "bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400",
    rose: "bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400",
    sky: "bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400",
  }[tone];

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
          {title}
        </span>
        <div
          className={`flex h-8 w-8 items-center justify-center rounded-xl ${toneClasses}`}
        >
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
        {value}
      </p>
      <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
        {sub}
      </p>
    </div>
  );
}
