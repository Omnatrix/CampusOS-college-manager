"use client";

import React, { useState } from "react";
import { useCollege } from "@/context/CollegeContext";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { BookOpen, CheckCircle2, FileUp, Paperclip, Plus } from "lucide-react";

export function AssignmentsModule() {
  const {
    currentUser,
    assignments,
    createAssignment,
    submitAssignment,
    gradeSubmission,
  } = useCollege();

  const isStaff =
    currentUser?.role === "faculty" ||
    currentUser?.role === "hod" ||
    currentUser?.role === "admin";

  const [createOpen, setCreateOpen] = useState(false);
  const [submitTargetId, setSubmitTargetId] = useState<string | null>(null);
  const [gradeTarget, setGradeTarget] = useState<{
    asgId: string;
    subId: string;
    studentName: string;
    maxMarks: number;
  } | null>(null);

  const [newAsg, setNewAsg] = useState({
    title: "",
    subjectCode: "CS501",
    subjectName: "Database Management Systems",
    department: "CSE",
    semester: 5,
    dueDate: "2026-12-29",
    maxMarks: 25,
    description: "",
    materialTitle: "Lecture_Handout.pdf",
  });

  const [subNotes, setSubNotes] = useState("");
  const [subFile, setSubFile] = useState("My_Assignment_Submission.pdf");
  const [gradeMarks, setGradeMarks] = useState(22);
  const [gradeFeedback, setGradeFeedback] = useState("");

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAsg.title.trim()) return;
    createAssignment({
      ...newAsg,
      facultyName: currentUser?.fullName ?? "Faculty",
    });
    setCreateOpen(false);
    setNewAsg((p) => ({ ...p, title: "", description: "" }));
  };

  const handleSubmitWork = (e: React.FormEvent) => {
    e.preventDefault();
    if (!submitTargetId) return;
    submitAssignment(submitTargetId, {
      notes: subNotes || "Submitted via student portal.",
      fileName: subFile || "submission.pdf",
    });
    setSubmitTargetId(null);
    setSubNotes("");
  };

  const handleGrade = (e: React.FormEvent) => {
    e.preventDefault();
    if (!gradeTarget) return;
    gradeSubmission(
      gradeTarget.asgId,
      gradeTarget.subId,
      gradeMarks,
      gradeFeedback || "Well structured."
    );
    setGradeTarget(null);
    setGradeFeedback("");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-indigo-600" />
            Assignments & Course Materials
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Download lecture handouts, upload assignment submissions, and grade
            coursework.
          </p>
        </div>
        {isStaff && (
          <button
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Publish Assignment
          </button>
        )}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {assignments.map((asg) => {
          const mySub = asg.submissions.find(
            (s) => s.rollNo === currentUser?.employeeOrRollId
          );
          return (
            <div
              key={asg.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge variant="indigo">{asg.subjectCode}</Badge>
                    <span className="text-[11px] text-slate-500">
                      {asg.department} Sem {asg.semester}
                    </span>
                  </div>
                  <h3 className="mt-2 text-sm font-bold text-slate-900 dark:text-white">
                    {asg.title}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    {asg.facultyName} • Due {asg.dueDate} • Max {asg.maxMarks}{" "}
                    marks
                  </p>
                </div>
                {mySub && (
                  <Badge
                    variant={mySub.status === "Graded" ? "emerald" : "sky"}
                  >
                    {mySub.status === "Graded"
                      ? `${mySub.marks}/${asg.maxMarks}`
                      : "Submitted"}
                  </Badge>
                )}
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-400">
                {asg.description}
              </p>

              {asg.materialTitle && (
                <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-[11px] font-medium text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
                  <Paperclip className="h-3.5 w-3.5 text-indigo-600" />
                  Material: {asg.materialTitle}
                </div>
              )}

              {currentUser?.role === "student" && (
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  {mySub ? (
                    <div className="text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                      <CheckCircle2 className="h-4 w-4" />
                      <span>
                        Uploaded <strong>{mySub.fileName}</strong>
                        {mySub.feedback ? ` • "${mySub.feedback}"` : ""}
                      </span>
                    </div>
                  ) : (
                    <span className="text-xs text-amber-600 font-medium">
                      Pending submission
                    </span>
                  )}
                  <button
                    onClick={() => setSubmitTargetId(asg.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                  >
                    <FileUp className="h-3.5 w-3.5" />
                    {mySub ? "Resubmit" : "Submit Work"}
                  </button>
                </div>
              )}

              {isStaff && (
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                  <p className="text-[11px] font-bold uppercase text-slate-500">
                    Student Submissions ({asg.submissions.length})
                  </p>
                  {asg.submissions.length === 0 ? (
                    <p className="text-xs text-slate-400">
                      No submissions received yet.
                    </p>
                  ) : (
                    asg.submissions.map((sub) => (
                      <div
                        key={sub.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 p-2.5 text-xs dark:bg-slate-950"
                      >
                        <div>
                          <p className="font-semibold text-slate-900 dark:text-white">
                            {sub.studentName} ({sub.rollNo})
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {sub.fileName} • {sub.submittedAt}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          {sub.status === "Graded" ? (
                            <Badge variant="emerald">
                              {sub.marks}/{asg.maxMarks}
                            </Badge>
                          ) : (
                            <button
                              onClick={() => {
                                setGradeTarget({
                                  asgId: asg.id,
                                  subId: sub.id,
                                  studentName: sub.studentName,
                                  maxMarks: asg.maxMarks,
                                });
                                setGradeMarks(Math.round(asg.maxMarks * 0.85));
                              }}
                              className="rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-indigo-700"
                            >
                              Grade
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Create Assignment Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Publish New Assignment"
      >
        <form onSubmit={handleCreate} className="space-y-3">
          <div>
            <label className="block text-xs font-medium mb-1">Title</label>
            <input
              required
              value={newAsg.title}
              onChange={(e) =>
                setNewAsg((p) => ({ ...p, title: e.target.value }))
              }
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">
                Subject Code
              </label>
              <input
                value={newAsg.subjectCode}
                onChange={(e) =>
                  setNewAsg((p) => ({ ...p, subjectCode: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Due Date</label>
              <input
                type="date"
                value={newAsg.dueDate}
                onChange={(e) =>
                  setNewAsg((p) => ({ ...p, dueDate: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">
              Instructions
            </label>
            <textarea
              rows={3}
              value={newAsg.description}
              onChange={(e) =>
                setNewAsg((p) => ({ ...p, description: e.target.value }))
              }
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold dark:border-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white"
            >
              Publish
            </button>
          </div>
        </form>
      </Modal>

      {/* Student Submit Modal */}
      <Modal
        open={Boolean(submitTargetId)}
        onClose={() => setSubmitTargetId(null)}
        title="Submit Assignment"
      >
        <form onSubmit={handleSubmitWork} className="space-y-3">
          <div>
            <label className="block text-xs font-medium mb-1">
              Attachment Filename
            </label>
            <input
              required
              value={subFile}
              onChange={(e) => setSubFile(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">
              Submission Notes
            </label>
            <textarea
              rows={3}
              value={subNotes}
              onChange={(e) => setSubNotes(e.target.value)}
              placeholder="Summary of implementation or GitHub link..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setSubmitTargetId(null)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold dark:border-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white"
            >
              Submit Assignment
            </button>
          </div>
        </form>
      </Modal>

      {/* Grade Modal */}
      <Modal
        open={Boolean(gradeTarget)}
        onClose={() => setGradeTarget(null)}
        title={`Grade ${gradeTarget?.studentName ?? ""}`}
      >
        <form onSubmit={handleGrade} className="space-y-3">
          <div>
            <label className="block text-xs font-medium mb-1">
              Marks (out of {gradeTarget?.maxMarks})
            </label>
            <input
              type="number"
              min={0}
              max={gradeTarget?.maxMarks ?? 100}
              value={gradeMarks}
              onChange={(e) => setGradeMarks(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Feedback</label>
            <textarea
              rows={2}
              value={gradeFeedback}
              onChange={(e) => setGradeFeedback(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setGradeTarget(null)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold dark:border-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white"
            >
              Save Grade
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
