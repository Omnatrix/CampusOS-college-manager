"use client";

import React from "react";
import { useCollege } from "@/context/CollegeContext";
import { KpiCard } from "@/components/dashboards/LeadershipDashboards";
import { Badge, ComplaintStatusBadge } from "@/components/ui/Badge";
import { getRoleDisplayName } from "@/lib/aiComplaintRouter";
import {
  AlertTriangle,
  BookOpen,
  CalendarDays,
  CheckSquare,
  ClipboardCheck,
  FileText,
  GraduationCap,
  MessageSquareWarning,
  Plus,
} from "lucide-react";

export function FacultyDashboard() {
  const {
    currentUser,
    timetable,
    assignments,
    examSchedules,
    setActiveModule,
  } = useCollege();

  const myClasses = timetable.filter(
    (t) =>
      t.facultyName
        .toLowerCase()
        .includes((currentUser?.fullName ?? "").split(" ").pop()?.toLowerCase() ?? "") ||
      t.department === currentUser?.department
  );
  const pendingGrading = assignments.reduce(
    (acc, a) =>
      acc + a.submissions.filter((s) => s.status === "Submitted").length,
    0
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            Faculty Workspace — {currentUser?.fullName}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Today&apos;s lecture schedule, quick attendance marking, pending
            submissions, and exam marks entry.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setActiveModule("attendance")}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            <ClipboardCheck className="h-3.5 w-3.5" />
            Mark Attendance
          </button>
          <button
            onClick={() => setActiveModule("exams")}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
          >
            Enter Exam Marks
          </button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <KpiCard
          title="Weekly Classes"
          value={String(myClasses.length)}
          sub="CSE Department schedule"
          icon={CalendarDays}
          tone="indigo"
        />
        <KpiCard
          title="To Grade"
          value={String(pendingGrading)}
          sub="Unreviewed submissions"
          icon={CheckSquare}
          tone="amber"
        />
        <KpiCard
          title="Active Assignments"
          value={String(assignments.length)}
          sub="Across semesters"
          icon={BookOpen}
          tone="emerald"
        />
        <KpiCard
          title="Upcoming Exams"
          value={String(examSchedules.length)}
          sub="End-semester schedule"
          icon={FileText}
          tone="sky"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Scheduled Lectures & Labs
            </h2>
            <button
              onClick={() => setActiveModule("attendance")}
              className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
            >
              Quick Attendance →
            </button>
          </div>
          {myClasses.slice(0, 5).map((slot) => (
            <div
              key={slot.id}
              className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-950"
            >
              <div>
                <p className="font-semibold text-slate-900 dark:text-white">
                  {slot.subjectCode} • {slot.subjectName}
                </p>
                <p className="text-[11px] text-slate-500">
                  {slot.room} • Sem {slot.semester}
                </p>
              </div>
              <Badge variant="indigo">
                {slot.day} {slot.timeSlot}
              </Badge>
            </div>
          ))}
        </div>

        <div className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Assignments & Grading Queue
            </h2>
            <button
              onClick={() => setActiveModule("assignments")}
              className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
            >
              Grade Now →
            </button>
          </div>
          {assignments.map((asg) => {
            const ungraded = asg.submissions.filter(
              (s) => s.status === "Submitted"
            ).length;
            return (
              <div
                key={asg.id}
                className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-950"
              >
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">
                    {asg.title}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {asg.subjectCode} • Due {asg.dueDate}
                  </p>
                </div>
                <Badge variant={ungraded > 0 ? "amber" : "emerald"}>
                  {ungraded > 0
                    ? `${ungraded} Pending`
                    : `${asg.submissions.length} Graded`}
                </Badge>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function StudentDashboard() {
  const {
    currentUser,
    attendance,
    timetable,
    assignments,
    examResults,
    complaints,
    setActiveModule,
  } = useCollege();

  if (!currentUser) return null;

  // Compute student's live attendance from attendance records
  const myAttendance = attendance.filter(
    (a) =>
      a.rollNo === currentUser.employeeOrRollId ||
      a.studentName === currentUser.fullName
  );
  const attendedCount = myAttendance.filter(
    (a) => a.status !== "Absent"
  ).length;
  const attPct =
    myAttendance.length > 0
      ? Math.round((attendedCount / myAttendance.length) * 100)
      : 100;
  const isShortage = myAttendance.length > 0 && attPct < 75;

  // Compute GPA
  const myResults = examResults.filter(
    (r) =>
      r.rollNo === currentUser.employeeOrRollId ||
      r.studentName === currentUser.fullName
  );
  const totalCredits = myResults.reduce((a, r) => a + r.credits, 0);
  const weightedPts = myResults.reduce(
    (a, r) => a + r.gradePoints * r.credits,
    0
  );
  const gpa =
    totalCredits > 0 ? (weightedPts / totalCredits).toFixed(2) : "N/A";

  const nextClass =
    timetable.find(
      (t) =>
        t.department === currentUser.department &&
        t.semester === (currentUser.semester ?? 5)
    ) ?? timetable[0];

  const myAssignments = assignments.filter(
    (a) =>
      a.department === currentUser.department &&
      a.semester === (currentUser.semester ?? 5)
  );

  const myComplaints = complaints.filter(
    (c) => c.studentUserId === currentUser.id
  );

  // SVG Ring math
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (attPct / 100) * circumference;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            Welcome back, {currentUser.fullName}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {currentUser.employeeOrRollId} • {currentUser.department} Semester{" "}
            {currentUser.semester ?? 5}
          </p>
        </div>
        <button
          onClick={() => setActiveModule("complaints")}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          File a Complaint (Anonymous AI)
        </button>
      </div>

      {/* Top Row: Attendance Ring, Next Class, GPA, Assignments */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {/* Attendance Ring Card */}
        <div
          className={`rounded-2xl border p-4 ${
            isShortage
              ? "border-rose-300 bg-rose-50/70 dark:border-rose-900 dark:bg-rose-950/30"
              : "border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
          }`}
        >
          <div className="flex items-center gap-4">
            <div className="relative h-22 w-22 shrink-0 flex items-center justify-center">
              <svg className="h-22 w-22 -rotate-90" viewBox="0 0 96 96">
                <circle
                  cx="48"
                  cy="48"
                  r={radius}
                  strokeWidth="8"
                  fill="none"
                  className="stroke-slate-200 dark:stroke-slate-800"
                />
                <circle
                  cx="48"
                  cy="48"
                  r={radius}
                  strokeWidth="8"
                  fill="none"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className={
                    isShortage ? "stroke-rose-600" : "stroke-emerald-600"
                  }
                />
              </svg>
              <span
                className={`absolute text-base font-bold ${
                  isShortage
                    ? "text-rose-700 dark:text-rose-300"
                    : "text-slate-900 dark:text-white"
                }`}
              >
                {attPct}%
              </span>
            </div>
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-white">
                Attendance Ring
              </p>
              <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                {attendedCount}/{myAttendance.length} classes attended
              </p>
              {myAttendance.length === 0 ? (
                <Badge variant="neutral" className="mt-1.5">
                  No classes logged
                </Badge>
              ) : isShortage ? (
                <p className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-bold text-rose-700 dark:text-rose-300">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Below 75% Alert!
                </p>
              ) : (
                <Badge variant="emerald" className="mt-1.5">
                  Safe (&ge;75%)
                </Badge>
              )}
            </div>
          </div>
        </div>

        {/* Next Class Card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Next Scheduled Class
            </span>
            <CalendarDays className="h-4 w-4 text-indigo-600" />
          </div>
          {nextClass ? (
            <div className="mt-2">
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                {nextClass.subjectCode} — {nextClass.subjectName}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {nextClass.day} • {nextClass.timeSlot} • {nextClass.room}
              </p>
            </div>
          ) : (
            <p className="mt-2 text-xs text-slate-400">
              No classes scheduled yet.
            </p>
          )}
          <button
            onClick={() => setActiveModule("timetable")}
            className="mt-3 text-left text-[11px] font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
          >
            View Weekly Timetable →
          </button>
        </div>

        {/* GPA Summary */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Current SGPA / GPA
            </span>
            <GraduationCap className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2">
            <p className="text-2xl font-bold text-slate-900 dark:text-white">
              {gpa} <span className="text-xs font-normal text-slate-400">/ 10</span>
            </p>
            <p className="text-xs text-slate-500">
              {myResults.length} evaluated subjects
            </p>
          </div>
          <button
            onClick={() => setActiveModule("exams")}
            className="mt-3 text-left text-[11px] font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
          >
            Open Report Card →
          </button>
        </div>

        {/* Upcoming Assignments */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Course Assignments
            </span>
            <BookOpen className="h-4 w-4 text-amber-600" />
          </div>
          <div className="mt-2">
            <p className="text-2xl font-bold text-slate-900 dark:text-white">
              {myAssignments.length}
            </p>
            <p className="text-xs text-slate-500">
              Active tasks in Sem {currentUser.semester ?? 5}
            </p>
          </div>
          <button
            onClick={() => setActiveModule("assignments")}
            className="mt-3 text-left text-[11px] font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
          >
            Submit / View Marks →
          </button>
        </div>
      </div>

      {/* My Complaints Tracker + Upcoming Assignments List */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MessageSquareWarning className="h-4 w-4 text-indigo-600" />
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                My Anonymous Complaints Tracker
              </h2>
            </div>
            <button
              onClick={() => setActiveModule("complaints")}
              className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
            >
              Manage All ({myComplaints.length})
            </button>
          </div>

          <div className="space-y-3">
            {myComplaints.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">
                You haven&apos;t submitted any complaints yet.
              </p>
            ) : (
              myComplaints.map((c) => {
                const lastReply = c.messages[c.messages.length - 1];
                return (
                  <div
                    key={c.id}
                    onClick={() => setActiveModule("complaints")}
                    className="cursor-pointer rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 hover:border-indigo-400 dark:border-slate-800 dark:bg-slate-950/60 transition-colors"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400">
                        Token: {c.trackingId}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <Badge variant="neutral">
                          Authority: {getRoleDisplayName(c.assignedTo)}
                        </Badge>
                        <ComplaintStatusBadge status={c.status} />
                      </div>
                    </div>
                    <p className="mt-1.5 text-xs font-semibold text-slate-900 dark:text-white">
                      {c.title}
                    </p>
                    {lastReply && (
                      <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
                        Latest ({lastReply.senderLabel}): {lastReply.message}
                      </p>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 space-y-3">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Upcoming Assignment Deadlines
          </h2>
          {myAssignments.map((a) => {
            const submitted = a.submissions.some(
              (s) => s.rollNo === currentUser.employeeOrRollId
            );
            return (
              <div
                key={a.id}
                className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-950"
              >
                <div className="min-w-0 pr-2">
                  <p className="truncate font-semibold text-slate-900 dark:text-white">
                    {a.title}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {a.subjectCode} • Due {a.dueDate}
                  </p>
                </div>
                <Badge variant={submitted ? "emerald" : "amber"}>
                  {submitted ? "Submitted" : "Pending"}
                </Badge>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
