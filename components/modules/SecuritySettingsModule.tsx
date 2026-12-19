"use client";

import React, { useState } from "react";
import { useCollege } from "@/context/CollegeContext";
import { Badge, RoleBadge } from "@/components/ui/Badge";
import { KeyRound, RotateCcw, ShieldCheck, Sparkles, Wand2 } from "lucide-react";

export function SecuritySettingsModule() {
  const {
    currentUser,
    appMode,
    collegeName,
    completeSecuritySetup,
    switchToDemoMode,
    switchToFreshSetupMode,
    setSetupWizardOpen,
    resetDemoData,
  } = useCollege();

  const [fullName, setFullName] = useState(currentUser?.fullName ?? "");
  const [email, setEmail] = useState(currentUser?.email ?? "");
  const [employeeOrRollId, setEmployeeOrRollId] = useState(
    currentUser?.employeeOrRollId ?? ""
  );
  const [phone, setPhone] = useState(currentUser?.phone ?? "");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  if (!currentUser) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!fullName.trim() || !email.trim() || !employeeOrRollId.trim()) {
      setError("Full Name, Email, and ID are required.");
      return;
    }
    if (newPassword.length < 6) {
      setError("New personal password must be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    completeSecuritySetup({
      fullName,
      email,
      employeeOrRollId,
      newPassword,
      phone,
    });
    setNewPassword("");
    setConfirmPassword("");
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-indigo-600" />
          Profile & Personal Security Lock
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Personalize your account identity and replace default demo passwords
          with your private credentials.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600 text-sm font-bold text-white">
              {currentUser.avatarInitials}
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                {currentUser.fullName}
              </p>
              <div className="mt-0.5 flex items-center gap-2">
                <RoleBadge role={currentUser.role} />
                <Badge
                  variant={currentUser.isDefaultPassword ? "amber" : "emerald"}
                >
                  {currentUser.isDefaultPassword
                    ? "Using Default Password"
                    : "Personally Locked"}
                </Badge>
              </div>
            </div>
          </div>
          <span className="font-mono text-xs text-slate-500">
            Username: @{currentUser.username}
          </span>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold mb-1">
                Full Name
              </label>
              <input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Roll Number / Employee ID
              </label>
              <input
                value={employeeOrRollId}
                onChange={(e) => setEmployeeOrRollId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold mb-1">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Phone</label>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold mb-1">
                New Personal Password
              </label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Min 6 characters"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Confirm New Password
              </label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat password"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <KeyRound className="h-3.5 w-3.5" />
              Update Profile & Lock Password
            </button>
          </div>
        </form>
      </div>

      {/* Admin Workspace Mode Toggle: Demo Mode vs Fresh Setup Mode */}
      {currentUser.role === "admin" && (
        <div className="rounded-2xl border border-indigo-200 bg-white p-6 dark:border-indigo-900/70 dark:bg-slate-900 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Workspace Mode — Clean Start / Demo Toggle
                </h2>
                <Badge variant={appMode === "demo" ? "indigo" : "emerald"}>
                  {appMode === "demo" ? "Demo Mode Active" : "Fresh Setup Mode"}
                </Badge>
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Active Institution: <strong>{collegeName}</strong>. Switch
                between pre-filled sample data and an empty production setup
                wizard.
              </p>
            </div>
            {appMode === "fresh" && (
              <button
                type="button"
                onClick={() => setSetupWizardOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                <Wand2 className="h-3.5 w-3.5" />
                Open 4-Step Setup Wizard
              </button>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={switchToDemoMode}
              className={`rounded-xl border p-4 text-left transition-all ${
                appMode === "demo"
                  ? "border-indigo-600 bg-indigo-50/70 ring-2 ring-indigo-500/20 dark:border-indigo-500 dark:bg-indigo-950/40"
                  : "border-slate-200 bg-slate-50 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-950"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
                  <Sparkles className="h-4 w-4 text-indigo-600" />
                  1. Demo Mode (Pre-Filled)
                </span>
                {appMode === "demo" && <Badge variant="indigo">Current</Badge>}
              </div>
              <p className="mt-1.5 text-[11px] text-slate-600 dark:text-slate-400">
                Loads 2 departments, 12 students, 6 faculty, attendance logs,
                timetable, fees, and 6 sample complaints (including escalated
                tickets).
              </p>
            </button>

            <button
              type="button"
              onClick={switchToFreshSetupMode}
              className={`rounded-xl border p-4 text-left transition-all ${
                appMode === "fresh"
                  ? "border-emerald-600 bg-emerald-50/70 ring-2 ring-emerald-500/20 dark:border-emerald-500 dark:bg-emerald-950/40"
                  : "border-slate-200 bg-slate-50 hover:border-rose-300 dark:border-slate-800 dark:bg-slate-950"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
                  <Wand2 className="h-4 w-4 text-emerald-600" />
                  2. Fresh Setup Mode (Clean Start)
                </span>
                {appMode === "fresh" && (
                  <Badge variant="emerald">Current</Badge>
                )}
              </div>
              <p className="mt-1.5 text-[11px] text-slate-600 dark:text-slate-400">
                Clears all mock data (keeps only Admin login) and launches the
                4-step Setup Wizard for College, Authorities, CSV Roster &
                Subjects.
              </p>
            </button>
          </div>
        </div>
      )}

      {/* Supabase Sync & Reset */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Sync Live Supabase Workspace
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Re-fetch profiles, departments, subjects, attendance, fees, and
            anonymous complaints directly from PostgreSQL.
          </p>
        </div>
        <button
          onClick={resetDemoData}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Refresh Supabase Data
        </button>
      </div>
    </div>
  );
}
