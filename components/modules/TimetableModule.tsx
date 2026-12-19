"use client";

import React, { useMemo, useState } from "react";
import { useCollege } from "@/context/CollegeContext";
import { TimetableSlot, WeekDay } from "@/types/college";
import { Modal } from "@/components/ui/Modal";
import { CalendarDays, Plus, Trash2 } from "lucide-react";

const DAYS: WeekDay[] = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const COLOR_MAP: Record<TimetableSlot["color"], string> = {
  indigo:
    "border-indigo-200 bg-indigo-50/70 text-indigo-950 dark:border-indigo-800 dark:bg-indigo-950/50 dark:text-indigo-100",
  emerald:
    "border-emerald-200 bg-emerald-50/70 text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-100",
  amber:
    "border-amber-200 bg-amber-50/70 text-amber-950 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-100",
  rose:
    "border-rose-200 bg-rose-50/70 text-rose-950 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-100",
  sky:
    "border-sky-200 bg-sky-50/70 text-sky-950 dark:border-sky-800 dark:bg-sky-950/50 dark:text-sky-100",
  violet:
    "border-violet-200 bg-violet-50/70 text-violet-950 dark:border-violet-800 dark:bg-violet-950/50 dark:text-violet-100",
};

export function TimetableModule() {
  const {
    currentUser,
    departments,
    timetable,
    addTimetableSlot,
    deleteTimetableSlot,
  } = useCollege();

  const [dept, setDept] = useState(departments[0]?.code ?? "CSE");
  const [semester, setSemester] = useState(5);
  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState<Omit<TimetableSlot, "id">>({
    day: "Mon",
    timeSlot: "11:30 - 12:30",
    subjectCode: "CS505",
    subjectName: "Machine Learning",
    facultyName: "Prof. Anirudh Kulkarni",
    room: "LH-205",
    department: "CSE",
    semester: 5,
    color: "indigo",
  });

  const canManage =
    currentUser?.role === "admin" ||
    currentUser?.role === "hod" ||
    currentUser?.role === "faculty";

  const filteredSlots = useMemo(
    () =>
      timetable.filter(
        (s) => s.department === dept && s.semester === semester
      ),
    [timetable, dept, semester]
  );

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.subjectCode.trim() || !form.subjectName.trim()) return;
    addTimetableSlot({ ...form, department: dept, semester });
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <CalendarDays className="h-5 w-5 text-indigo-600" />
            Weekly Timetable
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Color-coded academic schedule filterable by department and semester.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={dept}
            onChange={(e) => setDept(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold dark:border-slate-800 dark:bg-slate-900"
          >
            {(departments.length > 0
              ? departments
              : [{ code: "CSE", name: "CSE" }]
            ).map((d) => (
              <option key={d.code} value={d.code}>
                {d.code} Department
              </option>
            ))}
          </select>
          <select
            value={semester}
            onChange={(e) => setSemester(Number(e.target.value))}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold dark:border-slate-800 dark:bg-slate-900"
          >
            {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
              <option key={sem} value={sem}>
                Semester {sem}
              </option>
            ))}
          </select>
          {canManage && (
            <button
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              Add Class Slot
            </button>
          )}
        </div>
      </div>

      {/* 6-Day Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {DAYS.map((day) => {
          const slots = filteredSlots
            .filter((s) => s.day === day)
            .sort((a, b) => a.timeSlot.localeCompare(b.timeSlot));

          return (
            <div
              key={day}
              className="rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900 space-y-3"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-2 dark:border-slate-800">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                  {day}
                </span>
                <span className="text-[10px] font-medium text-slate-400">
                  {slots.length} slot{slots.length === 1 ? "" : "s"}
                </span>
              </div>

              {slots.length === 0 ? (
                <p className="py-6 text-center text-[11px] text-slate-400">
                  No scheduled classes
                </p>
              ) : (
                <div className="space-y-2.5">
                  {slots.map((slot) => (
                    <div
                      key={slot.id}
                      className={`rounded-xl border p-3 text-xs ${
                        COLOR_MAP[slot.color]
                      }`}
                    >
                      <div className="flex items-start justify-between gap-1">
                        <span className="font-mono text-[10px] font-bold opacity-80">
                          {slot.timeSlot}
                        </span>
                        {canManage && (
                          <button
                            onClick={() => deleteTimetableSlot(slot.id)}
                            className="opacity-50 hover:opacity-100"
                            aria-label="Remove slot"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                      <p className="mt-1 font-bold leading-snug">
                        {slot.subjectCode}
                      </p>
                      <p className="text-[11px] opacity-90 line-clamp-2">
                        {slot.subjectName}
                      </p>
                      <p className="mt-1.5 text-[10px] opacity-75">
                        {slot.room} • {slot.facultyName}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add Timetable Slot"
      >
        <form onSubmit={handleAdd} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Day</label>
              <select
                value={form.day}
                onChange={(e) =>
                  setForm((p) => ({ ...p, day: e.target.value as WeekDay }))
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
              >
                {DAYS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Time Slot</label>
              <input
                value={form.timeSlot}
                onChange={(e) =>
                  setForm((p) => ({ ...p, timeSlot: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">
                Subject Code
              </label>
              <input
                required
                value={form.subjectCode}
                onChange={(e) =>
                  setForm((p) => ({ ...p, subjectCode: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Room</label>
              <input
                required
                value={form.room}
                onChange={(e) =>
                  setForm((p) => ({ ...p, room: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">
              Subject Name
            </label>
            <input
              required
              value={form.subjectName}
              onChange={(e) =>
                setForm((p) => ({ ...p, subjectName: e.target.value }))
              }
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Faculty</label>
              <input
                required
                value={form.facultyName}
                onChange={(e) =>
                  setForm((p) => ({ ...p, facultyName: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Color</label>
              <select
                value={form.color}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    color: e.target.value as TimetableSlot["color"],
                  }))
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
              >
                <option value="indigo">Indigo</option>
                <option value="emerald">Emerald</option>
                <option value="amber">Amber</option>
                <option value="sky">Sky</option>
                <option value="violet">Violet</option>
                <option value="rose">Rose</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold dark:border-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              Add Slot
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
