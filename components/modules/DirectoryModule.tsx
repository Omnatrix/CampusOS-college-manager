"use client";

import React, { useMemo, useState } from "react";
import { useCollege } from "@/context/CollegeContext";
import { DirectoryPerson } from "@/types/college";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { Modal } from "@/components/ui/Modal";
import {
  Building2,
  Edit3,
  GraduationCap,
  Mail,
  Phone,
  Plus,
  Search,
  Trash2,
  Users,
  X,
} from "lucide-react";

export function DirectoryModule() {
  const {
    currentUser,
    departments,
    directory,
    globalSearch,
    addDirectoryPerson,
    updateDirectoryPerson,
    deleteDirectoryPerson,
  } = useCollege();

  const [typeFilter, setTypeFilter] = useState<"all" | "student" | "faculty">(
    "all"
  );
  const [deptFilter, setDeptFilter] = useState<string>("ALL");
  const [localSearch, setLocalSearch] = useState("");
  const [drawerPerson, setDrawerPerson] = useState<DirectoryPerson | null>(
    null
  );
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<DirectoryPerson | null>(null);

  const [formState, setFormState] = useState<Omit<DirectoryPerson, "id">>({
    type: "student",
    name: "",
    code: "",
    email: "",
    phone: "",
    department: "CSE",
    semester: 5,
    subject: "",
    designation: "",
    hostelResident: false,
    hostelBlock: "",
    hostelRoom: "",
    cgpa: 8.0,
    attendancePct: 85,
    status: "Active",
  });

  const canEdit =
    currentUser?.role === "admin" ||
    currentUser?.role === "dean" ||
    currentUser?.role === "hod";

  const filtered = useMemo(() => {
    const q = `${globalSearch} ${localSearch}`.trim().toLowerCase();
    return directory.filter((p) => {
      if (typeFilter !== "all" && p.type !== typeFilter) return false;
      if (deptFilter !== "ALL" && p.department !== deptFilter) return false;
      if (q) {
        const hay = `${p.name} ${p.code} ${p.email} ${p.department} ${
          p.subject ?? ""
        }`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [directory, typeFilter, deptFilter, globalSearch, localSearch]);

  const openCreate = () => {
    setEditing(null);
    setFormState({
      type: "student",
      name: "",
      code: "",
      email: "",
      phone: "",
      department: "CSE",
      semester: 5,
      subject: "",
      designation: "",
      hostelResident: false,
      hostelBlock: "",
      hostelRoom: "",
      cgpa: 8.0,
      attendancePct: 85,
      status: "Active",
    });
    setFormOpen(true);
  };

  const openEdit = (p: DirectoryPerson) => {
    setEditing(p);
    setFormState({ ...p });
    setFormOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formState.name.trim() || !formState.code.trim() || !formState.email.trim())
      return;
    if (editing) {
      updateDirectoryPerson({ ...formState, id: editing.id });
    } else {
      addDirectoryPerson(formState);
    }
    setFormOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            Students & Faculty Directory
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Search profiles, inspect department rosters, and manage academic records.
          </p>
        </div>
        {canEdit && (
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Add Person
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder="Filter by name, roll no, ID, or subject..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
        </div>

        <div className="flex rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-950">
          {(["all", "student", "faculty"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTypeFilter(t)}
              className={`rounded-lg px-3 py-1 text-xs font-semibold capitalize ${
                typeFilter === t
                  ? "bg-white text-indigo-600 shadow-xs dark:bg-slate-800 dark:text-indigo-300"
                  : "text-slate-600 dark:text-slate-400"
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <select
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium dark:border-slate-700 dark:bg-slate-950 dark:text-white"
        >
          <option value="ALL">All Departments</option>
          {departments.map((d) => (
            <option key={d.id} value={d.code}>
              {d.code}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No matching records found"
          description="Try clearing your search or switching department filters."
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3">Name & ID</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">Details</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map((person) => (
                <tr
                  key={person.id}
                  onClick={() => setDrawerPerson(person)}
                  className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40"
                >
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900 dark:text-white">
                      {person.name}
                    </p>
                    <p className="font-mono text-[11px] text-slate-500">
                      {person.code}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <Badge
                      variant={person.type === "student" ? "indigo" : "sky"}
                    >
                      {person.type === "student" ? "Student" : "Faculty"}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 font-medium">
                    {person.department}
                    {person.semester ? ` • Sem ${person.semester}` : ""}
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                    {person.type === "student"
                      ? `CGPA: ${person.cgpa ?? "-"} • Att: ${
                          person.attendancePct ?? "-"
                        }%`
                      : `${person.designation ?? "Faculty"} (${
                          person.subject ?? "-"
                        })`}
                  </td>
                  <td className="px-4 py-3">
                    <Badge
                      variant={
                        person.status === "Active" ? "emerald" : "amber"
                      }
                    >
                      {person.status}
                    </Badge>
                  </td>
                  <td
                    className="px-4 py-3 text-right"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="inline-flex items-center gap-1">
                      <button
                        onClick={() => setDrawerPerson(person)}
                        className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-medium hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
                      >
                        View
                      </button>
                      {canEdit && (
                        <>
                          <button
                            onClick={() => openEdit(person)}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                            aria-label="Edit person"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => deleteDirectoryPerson(person.id)}
                            className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                            aria-label="Delete person"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Slide-over Detail Drawer */}
      {drawerPerson && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 h-full overflow-y-auto p-6 shadow-2xl border-l border-slate-200 dark:border-slate-800 space-y-5">
            <div className="flex items-start justify-between">
              <div>
                <Badge
                  variant={drawerPerson.type === "student" ? "indigo" : "sky"}
                >
                  {drawerPerson.type === "student"
                    ? "Student Profile"
                    : "Faculty Profile"}
                </Badge>
                <h2 className="mt-2 text-lg font-bold text-slate-900 dark:text-white">
                  {drawerPerson.name}
                </h2>
                <p className="font-mono text-xs text-slate-500">
                  {drawerPerson.code}
                </p>
              </div>
              <button
                onClick={() => setDrawerPerson(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs dark:border-slate-800 dark:bg-slate-950">
              <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                <Mail className="h-4 w-4 text-indigo-600" />
                <span>{drawerPerson.email}</span>
              </div>
              <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                <Phone className="h-4 w-4 text-indigo-600" />
                <span>{drawerPerson.phone}</span>
              </div>
              <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                <Building2 className="h-4 w-4 text-indigo-600" />
                <span>
                  Department: {drawerPerson.department}
                  {drawerPerson.semester
                    ? ` • Semester ${drawerPerson.semester}`
                    : ""}
                </span>
              </div>
              {drawerPerson.type === "student" && (
                <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                  <GraduationCap className="h-4 w-4 text-indigo-600" />
                  <span>
                    CGPA: {drawerPerson.cgpa ?? "-"} • Attendance:{" "}
                    {drawerPerson.attendancePct ?? "-"}%
                  </span>
                </div>
              )}
            </div>

            {drawerPerson.hostelResident && (
              <div className="rounded-2xl border border-slate-200 p-4 text-xs dark:border-slate-800">
                <p className="font-bold text-slate-900 dark:text-white">
                  Hostel Residence
                </p>
                <p className="mt-1 text-slate-600 dark:text-slate-400">
                  {drawerPerson.hostelBlock} • Room {drawerPerson.hostelRoom}
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? "Edit Directory Record" : "Add Student / Faculty"}
      >
        <form onSubmit={handleSave} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium mb-1">Role Type</label>
              <select
                value={formState.type}
                onChange={(e) =>
                  setFormState((p) => ({
                    ...p,
                    type: e.target.value as "student" | "faculty",
                  }))
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
              >
                <option value="student">Student</option>
                <option value="faculty">Faculty</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Department</label>
              <select
                value={formState.department}
                onChange={(e) =>
                  setFormState((p) => ({ ...p, department: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
              >
                <option value="CSE">CSE</option>
                <option value="ECE">ECE</option>
              </select>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium mb-1">Full Name</label>
              <input
                required
                value={formState.name}
                onChange={(e) =>
                  setFormState((p) => ({ ...p, name: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">
                Roll No / Employee ID
              </label>
              <input
                required
                value={formState.code}
                onChange={(e) =>
                  setFormState((p) => ({ ...p, code: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium mb-1">Email</label>
              <input
                required
                type="email"
                value={formState.email}
                onChange={(e) =>
                  setFormState((p) => ({ ...p, email: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Phone</label>
              <input
                value={formState.phone}
                onChange={(e) =>
                  setFormState((p) => ({ ...p, phone: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          </div>
          {formState.type === "student" ? (
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-medium mb-1">Semester</label>
                <input
                  type="number"
                  min={1}
                  max={8}
                  value={formState.semester ?? 5}
                  onChange={(e) =>
                    setFormState((p) => ({
                      ...p,
                      semester: Number(e.target.value),
                    }))
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">CGPA</label>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  max={10}
                  value={formState.cgpa ?? 8.0}
                  onChange={(e) =>
                    setFormState((p) => ({
                      ...p,
                      cgpa: Number(e.target.value),
                    }))
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">
                  Attendance %
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={formState.attendancePct ?? 85}
                  onChange={(e) =>
                    setFormState((p) => ({
                      ...p,
                      attendancePct: Number(e.target.value),
                    }))
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium mb-1">
                  Designation
                </label>
                <input
                  value={formState.designation ?? ""}
                  onChange={(e) =>
                    setFormState((p) => ({ ...p, designation: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Subject</label>
                <input
                  value={formState.subject ?? ""}
                  onChange={(e) =>
                    setFormState((p) => ({ ...p, subject: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold dark:border-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              Save Record
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
