"use client";

import React, { useState } from "react";
import { useCollege } from "@/context/CollegeContext";
import { UserRole } from "@/types/college";
import {
  AlertCircle,
  CheckCircle2,
  Database,
  Eye,
  EyeOff,
  GraduationCap,
  Loader2,
  Lock,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  UserCheck,
  UserPlus,
} from "lucide-react";

export function LoginPage() {
  const {
    login,
    signUp,
    theme,
    toggleTheme,
    supabaseConfigured,
    supabaseConfigError,
  } = useCollege();

  const [authTab, setAuthTab] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [rollOrEmpId, setRollOrEmpId] = useState("");
  const [role, setRole] = useState<UserRole>("student");
  const [semester, setSemester] = useState(1);

  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);

    if (!email.trim() || !password) {
      setError("Please enter both your email address and password.");
      return;
    }

    setSubmitting(true);
    try {
      if (authTab === "signin") {
        const res = await login(email, password);
        if (!res.ok) {
          setError(res.error ?? "Authentication failed.");
        }
      } else {
        if (!fullName.trim()) {
          setError("Please enter your full name.");
          setSubmitting(false);
          return;
        }
        const res = await signUp({
          fullName,
          email,
          password,
          role,
          rollOrEmpId: rollOrEmpId.trim() || undefined,
          semester: role === "student" ? semester : undefined,
        });
        if (!res.ok) {
          setError(res.error ?? "Registration failed.");
        } else if (res.message) {
          setInfoMessage(res.message);
        }
      }
    } catch (err) {
      console.error("[LoginPage.handleSubmit]", err);
      setError(
        err instanceof Error
          ? err.message
          : "Unexpected error while authenticating."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 flex flex-col">
      {/* Top bar */}
      <header className="flex items-center justify-between px-6 py-4 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/80 dark:bg-slate-900/80 backdrop-blur">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div>
            <span className="text-sm font-bold tracking-tight">
              Horizon CampusOS
            </span>
            <span className="ml-2 hidden rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 sm:inline-block">
              Supabase + Gemini 2.5 Flash
            </span>
          </div>
        </div>
        <button
          onClick={toggleTheme}
          className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
          aria-label="Toggle theme"
        >
          {theme === "light" ? (
            <>
              <Moon className="h-3.5 w-3.5" />
              Dark
            </>
          ) : (
            <>
              <Sun className="h-3.5 w-3.5" />
              Light
            </>
          )}
        </button>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-5xl grid gap-8 lg:grid-cols-12 items-start">
          {/* Left Hero Info */}
          <div className="lg:col-span-6 space-y-6 pt-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 dark:border-indigo-900 dark:bg-indigo-950/70 dark:text-indigo-300">
              <Sparkles className="h-3.5 w-3.5" />
              PostgreSQL RLS + Server-Side Gemini AI Routing
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white leading-tight">
              Unified College Management with{" "}
              <span className="text-indigo-600 dark:text-indigo-400">
                Anonymous AI Complaint Routing
              </span>
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
              Backed by Supabase Auth, Row Level Security (RLS), and{" "}
              <code className="font-mono text-xs bg-slate-200/70 dark:bg-slate-800 px-1.5 py-0.5 rounded">
                gemini-2.5-flash
              </code>{" "}
              grievance triage. Every user signs in securely and routes strictly
              to their role dashboard.
            </p>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400">
                  <ShieldCheck className="h-4 w-4" />
                  <span className="text-xs font-semibold uppercase tracking-wider">
                    DB-Level Anonymity
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">
                  Authorities query{" "}
                  <code className="font-mono text-indigo-600 dark:text-indigo-300">
                    anonymous_complaints_view
                  </code>{" "}
                  which omits <code className="font-mono">student_id</code>.
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
                  <UserCheck className="h-4 w-4" />
                  <span className="text-xs font-semibold uppercase tracking-wider">
                    Auto-Escalation Engine
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">
                  Gemini classifies category & severity server-side and escalates
                  repeat complaints Caretaker → Warden or HOD → Dean.
                </p>
              </div>
            </div>

            {!supabaseConfigured && (
              <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200 space-y-1.5">
                <div className="flex items-center gap-2 font-bold">
                  <Database className="h-4 w-4 text-amber-600" />
                  Supabase Environment Configuration Check
                </div>
                <p>{supabaseConfigError}</p>
                <p>
                  Ensure <code className="font-mono">.env.local</code> sits in
                  the project root with{" "}
                  <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code>,{" "}
                  <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>{" "}
                  (or{" "}
                  <code className="font-mono">
                    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
                  </code>
                  ), and <code className="font-mono">GEMINI_API_KEY</code>, then
                  restart <code className="font-mono">npm run dev</code>.
                </p>
              </div>
            )}
          </div>

          {/* Right Auth Card */}
          <div className="lg:col-span-6 space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xl shadow-slate-200/50 dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    {authTab === "signin"
                      ? "Sign in with Supabase"
                      : "Create Campus Account"}
                  </h2>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {authTab === "signin"
                      ? "Enter your institutional email and password."
                      : "Register a new account (auto-creates your PostgreSQL profile)."}
                  </p>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  {authTab === "signin" ? (
                    <Lock className="h-5 w-5" />
                  ) : (
                    <UserPlus className="h-5 w-5" />
                  )}
                </div>
              </div>

              <div className="mb-5 grid grid-cols-2 rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-800 dark:bg-slate-950">
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab("signin");
                    setError(null);
                  }}
                  className={`rounded-lg py-1.5 text-xs font-semibold transition-colors ${
                    authTab === "signin"
                      ? "bg-white text-indigo-600 shadow-xs dark:bg-slate-800 dark:text-indigo-300"
                      : "text-slate-600 dark:text-slate-400"
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab("signup");
                    setError(null);
                  }}
                  className={`rounded-lg py-1.5 text-xs font-semibold transition-colors ${
                    authTab === "signup"
                      ? "bg-white text-indigo-600 shadow-xs dark:bg-slate-800 dark:text-indigo-300"
                      : "text-slate-600 dark:text-slate-400"
                  }`}
                >
                  Sign Up
                </button>
              </div>

              {error && (
                <div className="mb-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-200">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {infoMessage && (
                <div className="mb-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{infoMessage}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                {authTab === "signup" && (
                  <>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                          Full Name
                        </label>
                        <input
                          type="text"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="e.g. Aarav Mehta"
                          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                          Account Role
                        </label>
                        <select
                          value={role}
                          onChange={(e) => setRole(e.target.value as UserRole)}
                          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                        >
                          <option value="student">Student</option>
                          <option value="faculty">Faculty</option>
                          <option value="hod">HOD</option>
                          <option value="dean">Dean</option>
                          <option value="warden">Warden</option>
                          <option value="caretaker">Caretaker</option>
                          <option value="sports">Sports Teacher</option>
                          <option value="admin">Admin</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                          Roll No / Employee ID
                        </label>
                        <input
                          type="text"
                          value={rollOrEmpId}
                          onChange={(e) => setRollOrEmpId(e.target.value)}
                          placeholder="e.g. CSE26-001"
                          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                        />
                      </div>
                      {role === "student" && (
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                            Semester
                          </label>
                          <input
                            type="number"
                            min={1}
                            max={8}
                            value={semester}
                            onChange={(e) =>
                              setSemester(Number(e.target.value))
                            }
                            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                          />
                        </div>
                      )}
                    </div>
                  </>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Institutional Email
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@college.edu"
                    autoComplete="email"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:focus:bg-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      autoComplete={
                        authTab === "signin"
                          ? "current-password"
                          : "new-password"
                      }
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:focus:bg-slate-900"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 transition-colors"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {submitting
                    ? authTab === "signin"
                      ? "Signing In..."
                      : "Creating Account..."
                    : authTab === "signin"
                    ? "Sign In to Dashboard"
                    : "Create Account"}
                </button>
              </form>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
