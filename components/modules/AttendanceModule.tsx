"use client";

import React, { useMemo, useState } from "react";
import { useCollege } from "@/context/CollegeContext";
import { AttendanceStatus } from "@/types/college";
import { Badge } from "@/components/ui/Badge";
import { AlertTriangle, Calculator, CheckCircle2, ClipboardCheck } from "lucide-react";

export function AttendanceModule() {
  const { currentUser, directory, attendance, subjects, markAttendanceBatch } =
    useCollege();

  const canMark =
    currentUser?.role === "faculty" ||
    currentUser?.role === "hod" ||
    currentUser?.role === "admin";

  const [selectedSubjectCode, setSelectedSubjectCode] = useState(
    subjects[0]?.code ?? ""
  );
  const [date, setDate] = useState("2026-12-18");
  const [draftStatuses, setDraftStatuses] = useState<
    Record<string, AttendanceStatus>
  >({});

  // 75% Shortage Calculator inputs
  const [calcAttended, setCalcAttended] = useState(8);
  const [calcTotal, setCalcTotal] = useState(11);

  const selectedSubject =
    subjects.find((s) => s.code === selectedSubjectCode) ?? subjects[0] ?? null;

  const cohortStudents = useMemo(
    () =>
      selectedSubject
        ? directory.filter(
            (d) =>
              d.type === "student" &&
              d.department === selectedSubject.department &&
              (d.semester ?? selectedSubject.semester) ===
                selectedSubject.semester
          )
        : [],
    [directory, selectedSubject]
  );

  // Subject-wise percentage breakdown
  const subjectBreakdown = useMemo(() => {
    const isStudent = currentUser?.role === "student";
    const relevant = isStudent
      ? attendance.filter(
          (a) =>
            a.rollNo === currentUser.employeeOrRollId ||
            a.studentName === currentUser.fullName
        )
      : attendance;

    const grouped: Record<
      string,
      { code: string; name: string; attended: number; total: number }
    > = {};

    for (const rec of relevant) {
      if (!grouped[rec.subjectCode]) {
        grouped[rec.subjectCode] = {
          code: rec.subjectCode,
          name: rec.subjectName,
          attended: 0,
          total: 0,
        };
      }
      grouped[rec.subjectCode].total += 1;
      if (rec.status !== "Absent") {
        grouped[rec.subjectCode].attended += 1;
      }
    }

    return Object.values(grouped).map((g) => ({
      ...g,
      pct: g.total > 0 ? Math.round((g.attended / g.total) * 100) : 0,
    }));
  }, [attendance, currentUser]);

  const handleSaveBatch = () => {
    if (!selectedSubject || cohortStudents.length === 0) return;
    const entries = cohortStudents.map((stu) => ({
      studentId: stu.id,
      studentName: stu.name,
      rollNo: stu.code,
      status: draftStatuses[stu.id] ?? "Present",
    }));
    markAttendanceBatch({
      date,
      subjectCode: selectedSubject.code,
      subjectName: selectedSubject.name,
      department: selectedSubject.department,
      semester: selectedSubject.semester,
      entries,
    });
  };

  // Shortage calculator math: (attended + x) / (total + x) >= 0.75 => x >= 3*total - 4*attended
  const currentCalcPct =
    calcTotal > 0 ? Math.round((calcAttended / calcTotal) * 100) : 0;
  const neededFor75 = Math.max(0, 3 * calcTotal - 4 * calcAttended);
  const canBunk =
    currentCalcPct >= 75
      ? Math.max(0, Math.floor((4 * calcAttended - 3 * calcTotal) / 3))
      : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">
          Attendance Manager & 75% Shortage Calculator
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Subject-wise attendance tracking, shortage alerts, and daily register.
        </p>
      </div>

      {/* Subject-wise Breakdown */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {subjectBreakdown.map((sub) => {
          const shortage = sub.pct < 75;
          return (
            <div
              key={sub.code}
              className={`rounded-2xl border p-4 ${
                shortage
                  ? "border-rose-300 bg-rose-50/60 dark:border-rose-900 dark:bg-rose-950/30"
                  : "border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400">
                  {sub.code}
                </span>
                <Badge variant={shortage ? "rose" : "emerald"}>
                  {sub.pct}%
                </Badge>
              </div>
              <p className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-white">
                {sub.name}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {sub.attended} / {sub.total} classes attended
              </p>
              <div className="mt-3 h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    shortage ? "bg-rose-600" : "bg-emerald-600"
                  }`}
                  style={{ width: `${sub.pct}%` }}
                />
              </div>
              {shortage && (
                <p className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Need {Math.max(0, 3 * sub.total - 4 * sub.attended)} straight
                  classes for 75%
                </p>
              )}
            </div>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Mark Attendance Register (Faculty/HOD/Admin) */}
        {canMark ? (
          <div className="lg:col-span-8 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <ClipboardCheck className="h-4 w-4 text-indigo-600" />
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Mark Daily Class Attendance
                </h2>
              </div>
              <div className="flex flex-wrap gap-2">
                <select
                  value={selectedSubject?.code ?? ""}
                  onChange={(e) => setSelectedSubjectCode(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-950"
                >
                  {subjects.length === 0 ? (
                    <option value="">No subjects configured</option>
                  ) : (
                    subjects.map((s) => (
                      <option key={s.id} value={s.code}>
                        {s.code} — {s.name}
                      </option>
                    ))
                  )}
                </select>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800">
              {cohortStudents.length === 0 ? (
                <p className="p-6 text-center text-xs text-slate-400">
                  No students enrolled in{" "}
                  {selectedSubject
                    ? `${selectedSubject.department} Sem ${selectedSubject.semester}`
                    : "a configured subject"}{" "}
                  yet.
                </p>
              ) : (
                cohortStudents.map((stu) => {
                const status = draftStatuses[stu.id] ?? "Present";
                return (
                  <div
                    key={stu.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {stu.name}
                      </p>
                      <p className="font-mono text-[11px] text-slate-500">
                        {stu.code}
                      </p>
                    </div>
                    <div className="flex gap-1.5">
                      {(["Present", "Absent", "Late"] as AttendanceStatus[]).map(
                        (st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() =>
                              setDraftStatuses((p) => ({ ...p, [stu.id]: st }))
                            }
                            className={`rounded-lg px-3 py-1 text-[11px] font-semibold border transition-colors ${
                              status === st
                                ? st === "Present"
                                  ? "border-emerald-600 bg-emerald-600 text-white"
                                  : st === "Absent"
                                  ? "border-rose-600 bg-rose-600 text-white"
                                  : "border-amber-500 bg-amber-500 text-white"
                                : "border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300"
                            }`}
                          >
                            {st}
                          </button>
                        )
                      )}
                    </div>
                  </div>
                );
              })
              )}
            </div>

            <div className="flex justify-end">
              <button
                onClick={handleSaveBatch}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                <CheckCircle2 className="h-4 w-4" />
                Save Attendance Register
              </button>
            </div>
          </div>
        ) : (
          <div className="lg:col-span-8 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 space-y-3">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Recent Attendance Log
            </h2>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {attendance
                .filter(
                  (a) =>
                    a.rollNo === currentUser?.employeeOrRollId ||
                    a.studentName === currentUser?.fullName
                )
                .map((rec) => (
                  <div
                    key={rec.id}
                    className="flex items-center justify-between py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {rec.subjectCode} — {rec.subjectName}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {rec.date} • Marked by {rec.markedBy}
                      </p>
                    </div>
                    <Badge
                      variant={
                        rec.status === "Present"
                          ? "emerald"
                          : rec.status === "Late"
                          ? "amber"
                          : "rose"
                      }
                    >
                      {rec.status}
                    </Badge>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* 75% Shortage Calculator */}
        <div className="lg:col-span-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 space-y-4">
          <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400">
            <Calculator className="h-4 w-4" />
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              75% Shortage Calculator
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">
                Classes Attended
              </label>
              <input
                type="number"
                min={0}
                value={calcAttended}
                onChange={(e) => setCalcAttended(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">
                Total Conducted
              </label>
              <input
                type="number"
                min={1}
                value={calcTotal}
                onChange={(e) =>
                  setCalcTotal(Math.max(1, Number(e.target.value)))
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          </div>

          <div
            className={`rounded-xl p-4 text-xs ${
              currentCalcPct < 75
                ? "bg-rose-50 text-rose-900 dark:bg-rose-950/50 dark:text-rose-200"
                : "bg-emerald-50 text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200"
            }`}
          >
            <p className="text-lg font-bold">{currentCalcPct}% Current</p>
            {currentCalcPct < 75 ? (
              <p className="mt-1">
                Attend <strong>{neededFor75}</strong> consecutive classes
                without missing any to reach <strong>75%</strong>.
              </p>
            ) : (
              <p className="mt-1">
                You are above 75%. You can afford to miss{" "}
                <strong>{canBunk}</strong> upcoming class
                {canBunk === 1 ? "" : "es"} safely.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
