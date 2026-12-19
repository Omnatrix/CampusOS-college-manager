"use client";

import React, { useMemo, useState } from "react";
import { useCollege } from "@/context/CollegeContext";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { Calendar, FileText, Plus, Printer } from "lucide-react";

export function ExamsModule() {
  const {
    currentUser,
    collegeName,
    directory,
    examSchedules,
    examResults,
    saveExamResult,
    addExamSchedule,
  } = useCollege();

  const canEnterMarks =
    currentUser?.role === "faculty" ||
    currentUser?.role === "hod" ||
    currentUser?.role === "admin";

  const students = useMemo(
    () => directory.filter((d) => d.type === "student"),
    [directory]
  );

  const [selectedStudentRoll, setSelectedStudentRoll] = useState(
    currentUser?.role === "student"
      ? currentUser.employeeOrRollId
      : "CSE24-001"
  );
  const [marksModalOpen, setMarksModalOpen] = useState(false);
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);

  const [marksForm, setMarksForm] = useState({
    studentId: "stu-1",
    subjectCode: "CS501",
    subjectName: "Database Management Systems",
    marksObtained: 88,
    maxMarks: 100,
    credits: 4,
  });

  const [schedForm, setSchedForm] = useState({
    examName: "End-Semester Theory",
    subjectCode: "CS504",
    subjectName: "Distributed Systems",
    department: "CSE",
    semester: 5,
    date: "2027-01-13",
    time: "10:00 AM - 01:00 PM",
    room: "Exam Hall A",
  });

  const reportResults = useMemo(() => {
    const roll =
      currentUser?.role === "student"
        ? currentUser.employeeOrRollId
        : selectedStudentRoll;
    return examResults.filter((r) => r.rollNo === roll);
  }, [examResults, currentUser, selectedStudentRoll]);

  const totalCredits = reportResults.reduce((a, r) => a + r.credits, 0);
  const weighted = reportResults.reduce(
    (a, r) => a + r.gradePoints * r.credits,
    0
  );
  const sgpa = totalCredits > 0 ? (weighted / totalCredits).toFixed(2) : "0.00";
  const reportStudent = students.find(
    (s) =>
      s.code ===
      (currentUser?.role === "student"
        ? currentUser.employeeOrRollId
        : selectedStudentRoll)
  );

  const handleSaveMarks = (e: React.FormEvent) => {
    e.preventDefault();
    const stu = students.find((s) => s.id === marksForm.studentId);
    if (!stu) return;
    saveExamResult({
      examName: "Mid-Semester Assessment",
      semester: stu.semester ?? 5,
      department: stu.department,
      subjectCode: marksForm.subjectCode,
      subjectName: marksForm.subjectName,
      studentId: stu.id,
      studentName: stu.name,
      rollNo: stu.code,
      marksObtained: marksForm.marksObtained,
      maxMarks: marksForm.maxMarks,
      credits: marksForm.credits,
    });
    setMarksModalOpen(false);
  };

  const handleAddSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    addExamSchedule(schedForm);
    setScheduleModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <FileText className="h-5 w-5 text-indigo-600" />
            Exams & GPA Report Card
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Examination timetable, faculty marks entry, and printable GPA/CGPA
            transcript.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {canEnterMarks && (
            <>
              <button
                onClick={() => setScheduleModalOpen(true)}
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
              >
                + Schedule Exam
              </button>
              <button
                onClick={() => setMarksModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                <Plus className="h-3.5 w-3.5" />
                Enter / Update Marks
              </button>
            </>
          )}
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
          >
            <Printer className="h-3.5 w-3.5" />
            Print / Save PDF
          </button>
        </div>
      </div>

      {/* Report Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              {collegeName} • Official Academic Transcript
            </p>
            <h2 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
              {reportStudent?.name ?? currentUser?.fullName} (
              {reportStudent?.code ?? selectedStudentRoll})
            </h2>
            <p className="text-xs text-slate-500">
              Department: {reportStudent?.department ?? "CSE"} • Semester{" "}
              {reportStudent?.semester ?? 5}
            </p>
          </div>

          <div className="flex items-center gap-3">
            {currentUser?.role !== "student" && (
              <select
                value={selectedStudentRoll}
                onChange={(e) => setSelectedStudentRoll(e.target.value)}
                className="no-print rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-950"
              >
                {students.map((s) => (
                  <option key={s.id} value={s.code}>
                    {s.name} ({s.code})
                  </option>
                ))}
              </select>
            )}
            <div className="rounded-xl bg-indigo-50 px-4 py-2 text-center dark:bg-indigo-950/60">
              <p className="text-[10px] font-semibold uppercase text-indigo-600 dark:text-indigo-300">
                Computed SGPA
              </p>
              <p className="text-xl font-bold text-indigo-700 dark:text-indigo-200">
                {sgpa}
              </p>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 text-[11px] uppercase text-slate-500 dark:border-slate-800">
              <tr>
                <th className="py-2.5 pr-4">Code</th>
                <th className="py-2.5 pr-4">Subject</th>
                <th className="py-2.5 pr-4">Credits</th>
                <th className="py-2.5 pr-4">Marks</th>
                <th className="py-2.5 pr-4">Grade</th>
                <th className="py-2.5">Grade Points</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {reportResults.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-slate-400">
                    No evaluated marks found for this student yet.
                  </td>
                </tr>
              ) : (
                reportResults.map((r) => (
                  <tr key={r.id}>
                    <td className="py-3 pr-4 font-mono font-semibold">
                      {r.subjectCode}
                    </td>
                    <td className="py-3 pr-4 font-medium">{r.subjectName}</td>
                    <td className="py-3 pr-4">{r.credits}</td>
                    <td className="py-3 pr-4">
                      {r.marksObtained} / {r.maxMarks}
                    </td>
                    <td className="py-3 pr-4">
                      <Badge
                        variant={
                          r.grade === "F"
                            ? "rose"
                            : r.grade === "O" || r.grade === "A"
                            ? "emerald"
                            : "indigo"
                        }
                      >
                        {r.grade}
                      </Badge>
                    </td>
                    <td className="py-3 font-semibold">{r.gradePoints}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Upcoming Exam Schedule */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 space-y-3 no-print">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Calendar className="h-4 w-4 text-indigo-600" />
          Upcoming Examination Schedule
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {examSchedules.map((ex) => (
            <div
              key={ex.id}
              className="rounded-xl border border-slate-100 bg-slate-50 p-3.5 text-xs dark:border-slate-800 dark:bg-slate-950"
            >
              <div className="flex items-center justify-between">
                <Badge variant="indigo">{ex.subjectCode}</Badge>
                <span className="text-[11px] font-medium text-slate-500">
                  {ex.department} Sem {ex.semester}
                </span>
              </div>
              <p className="mt-2 font-bold text-slate-900 dark:text-white">
                {ex.subjectName}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                {ex.date} • {ex.time}
              </p>
              <p className="text-[11px] text-slate-500">{ex.room}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Marks Entry Modal */}
      <Modal
        open={marksModalOpen}
        onClose={() => setMarksModalOpen(false)}
        title="Enter / Update Exam Marks"
      >
        <form onSubmit={handleSaveMarks} className="space-y-3">
          <div>
            <label className="block text-xs font-medium mb-1">Student</label>
            <select
              value={marksForm.studentId}
              onChange={(e) =>
                setMarksForm((p) => ({ ...p, studentId: e.target.value }))
              }
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
            >
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.code})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">
                Subject Code
              </label>
              <input
                value={marksForm.subjectCode}
                onChange={(e) =>
                  setMarksForm((p) => ({ ...p, subjectCode: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">
                Subject Name
              </label>
              <input
                value={marksForm.subjectName}
                onChange={(e) =>
                  setMarksForm((p) => ({ ...p, subjectName: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Marks</label>
              <input
                type="number"
                min={0}
                max={marksForm.maxMarks}
                value={marksForm.marksObtained}
                onChange={(e) =>
                  setMarksForm((p) => ({
                    ...p,
                    marksObtained: Number(e.target.value),
                  }))
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Max Marks</label>
              <input
                type="number"
                min={1}
                value={marksForm.maxMarks}
                onChange={(e) =>
                  setMarksForm((p) => ({
                    ...p,
                    maxMarks: Number(e.target.value),
                  }))
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Credits</label>
              <input
                type="number"
                min={1}
                max={6}
                value={marksForm.credits}
                onChange={(e) =>
                  setMarksForm((p) => ({
                    ...p,
                    credits: Number(e.target.value),
                  }))
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setMarksModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold dark:border-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white"
            >
              Save Marks
            </button>
          </div>
        </form>
      </Modal>

      {/* Add Schedule Modal */}
      <Modal
        open={scheduleModalOpen}
        onClose={() => setScheduleModalOpen(false)}
        title="Schedule Examination"
      >
        <form onSubmit={handleAddSchedule} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <input
              placeholder="Subject Code"
              value={schedForm.subjectCode}
              onChange={(e) =>
                setSchedForm((p) => ({ ...p, subjectCode: e.target.value }))
              }
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
            />
            <input
              placeholder="Subject Name"
              value={schedForm.subjectName}
              onChange={(e) =>
                setSchedForm((p) => ({ ...p, subjectName: e.target.value }))
              }
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <input
              type="date"
              value={schedForm.date}
              onChange={(e) =>
                setSchedForm((p) => ({ ...p, date: e.target.value }))
              }
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
            />
            <input
              value={schedForm.time}
              onChange={(e) =>
                setSchedForm((p) => ({ ...p, time: e.target.value }))
              }
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
            />
            <input
              value={schedForm.room}
              onChange={(e) =>
                setSchedForm((p) => ({ ...p, room: e.target.value }))
              }
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setScheduleModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold dark:border-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white"
            >
              Add Schedule
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
