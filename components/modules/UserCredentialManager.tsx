"use client";

import React, { useState } from "react";
import { useCollege } from "@/context/CollegeContext";
import { UserAccount, UserRole } from "@/types/college";
import { Badge, RoleBadge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { KeyRound, Plus, RotateCcw, Trash2, UserCog } from "lucide-react";

const ALL_ROLES: UserRole[] = [
  "admin",
  "dean",
  "hod",
  "warden",
  "caretaker",
  "sports",
  "faculty",
  "student",
];

export function UserCredentialManager() {
  const {
    users,
    currentUser,
    adminUpsertUser,
    adminResetUserPassword,
    adminDeleteUser,
  } = useCollege();

  const [modalOpen, setModalOpen] = useState(false);
  const [resetTarget, setResetTarget] = useState<UserAccount | null>(null);
  const [newTempPass, setNewTempPass] = useState("welcome123");

  const [form, setForm] = useState({
    id: "",
    username: "",
    password: "welcome123",
    role: "student" as UserRole,
    fullName: "",
    email: "",
    employeeOrRollId: "",
    department: "CSE",
    semester: 5,
    isDefaultPassword: true,
    profileCompleted: false,
  });

  if (currentUser?.role !== "admin") return null;

  const openCreate = () => {
    setForm({
      id: "",
      username: "",
      password: "welcome123",
      role: "student",
      fullName: "",
      email: "",
      employeeOrRollId: "",
      department: "CSE",
      semester: 5,
      isDefaultPassword: true,
      profileCompleted: false,
    });
    setModalOpen(true);
  };

  const openEdit = (u: UserAccount) => {
    setForm({
      id: u.id,
      username: u.username,
      password: u.password,
      role: u.role,
      fullName: u.fullName,
      email: u.email,
      employeeOrRollId: u.employeeOrRollId,
      department: u.department,
      semester: u.semester ?? 5,
      isDefaultPassword: u.isDefaultPassword,
      profileCompleted: u.profileCompleted,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.email.trim() || !form.fullName.trim()) return;
    await adminUpsertUser({
      ...form,
      username: form.email.trim(),
      id: form.id || undefined,
    });
    setModalOpen(false);
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget || !newTempPass.trim()) return;
    await adminResetUserPassword(resetTarget.id, newTempPass.trim());
    setResetTarget(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <UserCog className="h-5 w-5 text-indigo-600" />
            User & Credential Manager
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Create individual logins or reset passwords for students, faculty,
            and campus authorities.
          </p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Create Login Account
        </button>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-950">
            <tr>
              <th className="px-4 py-3">User</th>
              <th className="px-4 py-3">Username</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Department / ID</th>
              <th className="px-4 py-3">Security Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="px-4 py-3">
                  <p className="font-semibold text-slate-900 dark:text-white">
                    {u.fullName}
                  </p>
                  <p className="text-[11px] text-slate-500">{u.email}</p>
                </td>
                <td className="px-4 py-3 font-mono text-indigo-600 dark:text-indigo-400">
                  {u.username}
                </td>
                <td className="px-4 py-3">
                  <RoleBadge role={u.role} />
                </td>
                <td className="px-4 py-3">
                  {u.department} •{" "}
                  <span className="font-mono text-[11px]">
                    {u.employeeOrRollId}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <Badge variant={u.isDefaultPassword ? "amber" : "emerald"}>
                    {u.isDefaultPassword ? "Default Password" : "Personal Lock"}
                  </Badge>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      onClick={() => openEdit(u)}
                      className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold hover:bg-slate-50 dark:border-slate-700"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => {
                        setResetTarget(u);
                        setNewTempPass(`${u.role}123`);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-800 hover:bg-amber-100 dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-300"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Reset Pass
                    </button>
                    <button
                      onClick={() => adminDeleteUser(u.id)}
                      className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                      aria-label="Delete user"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Create/Edit User Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={form.id ? "Edit User Credentials" : "Create Individual Account"}
      >
        <form onSubmit={handleSave} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Full Name</label>
              <input
                required
                value={form.fullName}
                onChange={(e) =>
                  setForm((p) => ({ ...p, fullName: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Role</label>
              <select
                value={form.role}
                onChange={(e) =>
                  setForm((p) => ({ ...p, role: e.target.value as UserRole }))
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
              >
                {ALL_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r.toUpperCase()}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">
                Department
              </label>
              <input
                value={form.department}
                onChange={(e) =>
                  setForm((p) => ({ ...p, department: e.target.value }))
                }
                placeholder="e.g. CSE"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Password</label>
              <input
                required
                value={form.password}
                onChange={(e) =>
                  setForm((p) => ({ ...p, password: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Email</label>
              <input
                required
                type="email"
                value={form.email}
                onChange={(e) =>
                  setForm((p) => ({ ...p, email: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">
                Roll / Employee ID
              </label>
              <input
                required
                value={form.employeeOrRollId}
                onChange={(e) =>
                  setForm((p) => ({ ...p, employeeOrRollId: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
              />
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
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white"
            >
              Save Account
            </button>
          </div>
        </form>
      </Modal>

      {/* Reset Password Modal */}
      <Modal
        open={Boolean(resetTarget)}
        onClose={() => setResetTarget(null)}
        title={`Reset Password — ${resetTarget?.fullName ?? ""}`}
      >
        <form onSubmit={handleReset} className="space-y-3">
          <div>
            <label className="block text-xs font-medium mb-1">
              Temporary Reset Password
            </label>
            <input
              required
              value={newTempPass}
              onChange={(e) => setNewTempPass(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setResetTarget(null)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold dark:border-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white"
            >
              <KeyRound className="h-3.5 w-3.5" />
              Confirm Reset
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
