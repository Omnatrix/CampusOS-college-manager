"use client";

import React, { useMemo, useState } from "react";
import { useCollege } from "@/context/CollegeContext";
import {
  AIAnalysisResult,
  analyzeComplaintWithAI,
  findSimilarRepeatComplaint,
  getEscalatedAuthority,
  getInitialAuthorityForCategory,
  getRoleDisplayName,
} from "@/lib/aiComplaintRouter";
import {
  Complaint,
  ComplaintCategory,
  ComplaintSeverity,
  ComplaintStatus,
} from "@/types/college";
import {
  Badge,
  ComplaintStatusBadge,
  SeverityBadge,
} from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { Modal } from "@/components/ui/Modal";
import {
  AlertTriangle,
  ArrowUpRight,
  Bot,
  CheckCircle2,
  Clock,
  EyeOff,
  Flame,
  History,
  Lock,
  MessageSquare,
  Send,
  Shield,
  Sparkles,
  Wrench,
} from "lucide-react";

const SAMPLE_PROMPTS = [
  "Water cooler on 2nd floor Block-B hostel is broken again and leaking near electrical switches.",
  "DBMS lectures are rushing too fast and notes aren't shared on the portal before exams.",
  "Football ground north goal net is torn and gym bench padding needs urgent replacement.",
];

export function ComplaintPortal({
  defaultTab,
  scopeTitle,
  filterPredicate,
}: {
  defaultTab?: "submit" | "list";
  scopeTitle?: string;
  filterPredicate?: (c: Complaint) => boolean;
}) {
  const {
    currentUser,
    complaints,
    globalSearch,
    submitComplaint,
    escalateComplaint,
    updateComplaintStatus,
    addComplaintReply,
    showToast,
  } = useCollege();

  const isStudent = currentUser?.role === "student";
  const [activeTab, setActiveTab] = useState<"submit" | "list">(
    defaultTab ?? (isStudent ? "submit" : "list")
  );

  // Submission Form State (Student)
  const [mode, setMode] = useState<"ai" | "manual">("ai");
  const [description, setDescription] = useState("");
  const [title, setTitle] = useState("");
  const [category, setCategory] =
    useState<ComplaintCategory>("Academic/Faculty");
  const [severity, setSeverity] = useState<ComplaintSeverity>("Medium");
  const [aiPreview, setAiPreview] = useState<AIAnalysisResult | null>(null);
  const [aiSummaryText, setAiSummaryText] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // List & Detail State
  const [statusFilter, setStatusFilter] = useState<"ALL" | ComplaintStatus>(
    "ALL"
  );
  const [selectedComplaintId, setSelectedComplaintId] = useState<string | null>(
    null
  );
  const [replyText, setReplyText] = useState("");
  const [isMaintenanceNote, setIsMaintenanceNote] = useState(false);

  // Escalate Modal
  const [escalateModalId, setEscalateModalId] = useState<string | null>(null);
  const [escalateReason, setEscalateReason] = useState("");

  const similarMatch = useMemo(() => {
    if (!description.trim() || description.trim().length < 12) return null;
    const activeCat =
      mode === "ai" && aiPreview ? aiPreview.category : category;
    return findSimilarRepeatComplaint(
      `${title} ${description}`,
      activeCat,
      complaints
    );
  }, [description, title, mode, aiPreview, category, complaints]);

  const visibleComplaints = useMemo(() => {
    if (!currentUser) return [];
    const q = globalSearch.trim().toLowerCase();

    return complaints.filter((c) => {
      if (filterPredicate && !filterPredicate(c)) return false;

      if (!filterPredicate) {
        if (currentUser.role === "student") {
          if (c.studentUserId !== currentUser.id) return false;
        } else if (currentUser.role === "dean") {
          if (c.assignedTo !== "dean" && !c.isEscalated) return false;
        } else if (currentUser.role !== "admin") {
          if (c.assignedTo !== currentUser.role) return false;
        }
      }

      if (statusFilter !== "ALL" && c.status !== statusFilter) return false;

      if (q) {
        const hay = `${c.trackingId} ${c.title} ${c.description} ${c.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [complaints, currentUser, filterPredicate, statusFilter, globalSearch]);

  const selectedComplaint = useMemo(
    () =>
      visibleComplaints.find((c) => c.id === selectedComplaintId) ??
      visibleComplaints[0] ??
      null,
    [visibleComplaints, selectedComplaintId]
  );

  if (!currentUser) return null;

  const handleRunAI = async () => {
    setFormError(null);
    if (description.trim().length < 10) {
      setFormError(
        "Please describe your issue in at least 10 characters so AI can classify it accurately."
      );
      return;
    }

    setIsAnalyzing(true);
    try {
      const res = await fetch("/api/analyze-complaint", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim() || undefined,
          description: description.trim(),
        }),
      });

      if (res.ok) {
        const data = (await res.json()) as {
          category: ComplaintCategory;
          severity: ComplaintSeverity;
          assignedRole: "hod" | "caretaker" | "sports" | "admin";
          escalationRole: "dean" | "warden" | "admin";
          summary: string;
          source?: "gemini" | "fallback";
          warning?: string;
        };

        const isGemini = data.source !== "fallback";
        if (data.warning) {
          showToast(data.warning, "warning");
        }

        const mapped: AIAnalysisResult = {
          category: data.category,
          severity: data.severity,
          targetAuthority: data.assignedRole,
          targetAuthorityLabel: getRoleDisplayName(data.assignedRole),
          suggestedTitle: data.summary,
          confidence: isGemini ? 96 : 84,
          matchedKeywords: [isGemini ? "gemini-2.5-flash" : "keyword-fallback"],
          reasoning: `${
            isGemini ? "Gemini 2.5 Flash" : "Smart Classifier Fallback"
          }: ${data.summary} → Assigned to ${getRoleDisplayName(
            data.assignedRole
          )} (Escalates to ${getRoleDisplayName(data.escalationRole)}).`,
        };

        setAiPreview(mapped);
        setAiSummaryText(data.summary);
        setCategory(data.category);
        setSeverity(data.severity);
        if (!title.trim()) {
          setTitle(data.summary);
        }
        return;
      }

      // Graceful fallback if GEMINI_API_KEY is not configured yet
      const errData = (await res.json().catch(() => ({}))) as {
        error?: string;
      };
      showToast(
        errData.error
          ? `${errData.error} Using local classifier fallback.`
          : "Using local classifier fallback.",
        "warning"
      );
      const fallback = analyzeComplaintWithAI(description);
      setAiPreview(fallback);
      setAiSummaryText(fallback.suggestedTitle);
      setCategory(fallback.category);
      setSeverity(fallback.severity);
      if (!title.trim()) {
        setTitle(fallback.suggestedTitle);
      }
    } catch {
      const fallback = analyzeComplaintWithAI(description);
      setAiPreview(fallback);
      setAiSummaryText(fallback.suggestedTitle);
      setCategory(fallback.category);
      setSeverity(fallback.severity);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSubmitComplaint = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (description.trim().length < 10) {
      setFormError("Please write a detailed description (at least 10 chars).");
      return;
    }

    const analysis =
      mode === "ai"
        ? aiPreview ?? analyzeComplaintWithAI(description)
        : null;

    const finalCategory = analysis ? analysis.category : category;
    const finalSeverity = analysis ? analysis.severity : severity;
    const finalTitle =
      title.trim() ||
      analysis?.suggestedTitle ||
      description.trim().slice(0, 56);

    const { complaint } = await submitComplaint({
      title: finalTitle,
      description: description.trim(),
      category: finalCategory,
      severity: finalSeverity,
      aiAnalyzed: mode === "ai",
      aiSummary: aiSummaryText ?? analysis?.suggestedTitle,
      aiConfidence: analysis?.confidence,
      aiKeywords: analysis?.matchedKeywords,
    });

    if (!complaint) return;

    setDescription("");
    setTitle("");
    setAiPreview(null);
    setAiSummaryText(null);
    setActiveTab("list");
    setSelectedComplaintId(complaint.id);
  };

  const handleReplySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedComplaint || !replyText.trim()) return;
    addComplaintReply(selectedComplaint.id, replyText, isMaintenanceNote);
    setReplyText("");
    setIsMaintenanceNote(false);
  };

  const handleConfirmEscalate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!escalateModalId) return;
    escalateComplaint(
      escalateModalId,
      escalateReason || "Issue occurred again without permanent resolution."
    );
    setEscalateModalId(null);
    setEscalateReason("");
  };

  const previewTargetAuthority =
    mode === "ai" && aiPreview
      ? aiPreview.targetAuthority
      : getInitialAuthorityForCategory(category);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
              {scopeTitle ??
                (isStudent
                  ? "Anonymous AI Complaint & Grievance Portal"
                  : `${getRoleDisplayName(currentUser.role)} • Grievance Inbox`)}
            </h1>
            <Badge variant="indigo">
              <Lock className="h-3 w-3" />
              Identity Protected
            </Badge>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {isStudent
              ? "Your name, roll number, and email are strictly masked from authorities. Track progress via your Anonymous Token."
              : "Student identities are strictly hidden. Only Anonymous Student tokens and encrypted thread replies are visible."}
          </p>
        </div>

        {isStudent && (
          <div className="flex rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-950 shrink-0">
            <button
              onClick={() => setActiveTab("submit")}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                activeTab === "submit"
                  ? "bg-white text-indigo-600 shadow-xs dark:bg-slate-800 dark:text-indigo-300"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-400"
              }`}
            >
              File New Complaint
            </button>
            <button
              onClick={() => setActiveTab("list")}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                activeTab === "list"
                  ? "bg-white text-indigo-600 shadow-xs dark:bg-slate-800 dark:text-indigo-300"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-400"
              }`}
            >
              My Complaints ({visibleComplaints.length})
            </button>
          </div>
        )}
      </div>

      {/* STUDENT SUBMISSION VIEW */}
      {isStudent && activeTab === "submit" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
            {/* Mode Switcher: AI Smart Analysis vs Manual */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Submit Anonymous Grievance
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Choose AI Smart Routing or Manual Category selection.
                </p>
              </div>
              <div className="flex rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-950">
                <button
                  type="button"
                  onClick={() => setMode("ai")}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    mode === "ai"
                      ? "bg-indigo-600 text-white"
                      : "text-slate-600 dark:text-slate-400"
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  AI Smart Analysis
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode("manual");
                    setAiPreview(null);
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    mode === "manual"
                      ? "bg-indigo-600 text-white"
                      : "text-slate-600 dark:text-slate-400"
                  }`}
                >
                  Manual Option
                </button>
              </div>
            </div>

            <form onSubmit={handleSubmitComplaint} className="mt-5 space-y-4">
              {/* Sample prompt helpers */}
              <div>
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Try an example:
                </span>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {SAMPLE_PROMPTS.map((sample, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setDescription(sample);
                        setTitle("");
                        setAiPreview(null);
                      }}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] text-slate-600 hover:border-indigo-300 hover:bg-indigo-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300 dark:hover:border-indigo-700"
                    >
                      {sample.slice(0, 42)}...
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Describe Your Complaint
                </label>
                <textarea
                  rows={4}
                  value={description}
                  onChange={(e) => {
                    setDescription(e.target.value);
                    if (aiPreview) setAiPreview(null);
                  }}
                  placeholder="Write freely, e.g. 'Water cooler on 2nd floor hostel is broken again' or 'DBMS lectures are rushing too fast and notes aren't shared'..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>

              {mode === "ai" && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-200 bg-indigo-50/70 p-3.5 dark:border-indigo-900 dark:bg-indigo-950/40">
                  <div className="flex items-center gap-2.5">
                    <Bot className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                    <div>
                      <p className="text-xs font-semibold text-indigo-950 dark:text-indigo-200">
                        AI Grievance Classifier & Authority Router
                      </p>
                      <p className="text-[11px] text-indigo-700 dark:text-indigo-300">
                        Detects category, severity & routing authority before submission.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={isAnalyzing}
                    onClick={handleRunAI}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 shadow-xs"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    {isAnalyzing ? "Analyzing with Gemini..." : "Analyze with AI"}
                  </button>
                </div>
              )}

              {/* AI Analysis Result Preview Card */}
              {mode === "ai" && aiPreview && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 space-y-2.5 dark:border-emerald-900 dark:bg-emerald-950/30">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                      <CheckCircle2 className="h-4 w-4" />
                      AI Routing Preview ({aiPreview.confidence}% confidence)
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="indigo">{aiPreview.category}</Badge>
                      <SeverityBadge severity={aiPreview.severity} />
                      <Badge variant="emerald">
                        Routed to: {aiPreview.targetAuthorityLabel}
                      </Badge>
                    </div>
                  </div>
                  <p className="text-xs text-slate-700 dark:text-slate-300">
                    {aiPreview.reasoning}
                  </p>
                  {aiPreview.matchedKeywords.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <span className="text-[10px] font-semibold uppercase text-slate-500">
                        Signals:
                      </span>
                      {aiPreview.matchedKeywords.map((kw) => (
                        <span
                          key={kw}
                          className="rounded bg-white px-2 py-0.5 text-[10px] font-mono text-slate-700 border border-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-700"
                        >
                          {kw}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Manual Controls or Editable Summary Title */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div className={mode === "ai" ? "sm:col-span-2" : ""}>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Short Title (Optional — auto-filled if blank)
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Concise summary of the complaint"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>

                {mode === "manual" && (
                  <>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Category
                      </label>
                      <select
                        value={category}
                        onChange={(e) =>
                          setCategory(e.target.value as ComplaintCategory)
                        }
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                      >
                        <option value="Academic/Faculty">
                          Academic/Faculty (→ HOD)
                        </option>
                        <option value="Hostel">Hostel (→ Caretaker)</option>
                        <option value="Sports">Sports (→ Sports Teacher)</option>
                        <option value="Infrastructure/Admin">
                          Infrastructure/Admin (→ Admin)
                        </option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Severity Level
                      </label>
                      <select
                        value={severity}
                        onChange={(e) =>
                          setSeverity(e.target.value as ComplaintSeverity)
                        }
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                      >
                        <option value="Low">Low</option>
                        <option value="Medium">Medium</option>
                        <option value="High">High</option>
                        <option value="Urgent">Urgent</option>
                      </select>
                    </div>
                  </>
                )}
              </div>

              {/* Repeat-Issue Auto-Escalation Warning */}
              {similarMatch && (
                <div className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200">
                  <Flame className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                  <div>
                    <p className="font-bold">
                      Repeat Issue Detected (Matches {similarMatch.trackingId})
                    </p>
                    <p className="mt-0.5">
                      Submitting this will automatically escalate past{" "}
                      <strong>{getRoleDisplayName(previewTargetAuthority)}</strong>{" "}
                      directly to{" "}
                      <strong>
                        {getRoleDisplayName(
                          getEscalatedAuthority(
                            mode === "ai" && aiPreview
                              ? aiPreview.category
                              : category,
                            previewTargetAuthority
                          )
                        )}
                      </strong>{" "}
                      with an <code className="font-mono">ESCALATED</code> badge.
                    </p>
                  </div>
                </div>
              )}

              {formError && (
                <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                  {formError}
                </p>
              )}

              {/* Destination Preview + Submit */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
                  <EyeOff className="h-4 w-4 text-emerald-600" />
                  <span>
                    Sent anonymously to:{" "}
                    <strong className="text-slate-900 dark:text-white">
                      {similarMatch
                        ? getRoleDisplayName(
                            getEscalatedAuthority(
                              mode === "ai" && aiPreview
                                ? aiPreview.category
                                : category,
                              previewTargetAuthority
                            )
                          )
                        : getRoleDisplayName(previewTargetAuthority)}
                    </strong>
                  </span>
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700 shadow-sm"
                >
                  <Send className="h-3.5 w-3.5" />
                  Submit Anonymous Complaint
                </button>
              </div>
            </form>
          </div>

          {/* Privacy & Escalation Chain Info Card */}
          <div className="lg:col-span-4 space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 space-y-3">
              <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400">
                <Shield className="h-4 w-4" />
                <h3 className="text-xs font-bold uppercase tracking-wider">
                  Privacy Guarantees
                </h3>
              </div>
              <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-400">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                  Authorities only see{" "}
                  <strong className="text-slate-800 dark:text-slate-200">
                    Anonymous Student • Token: CMP-2026-XXX
                  </strong>
                  .
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                  Other students and unrelated staff cannot read your complaint
                  or replies.
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                  Two-way anonymous reply thread lets authorities resolve your
                  issue safely.
                </li>
              </ul>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 space-y-3">
              <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
                <ArrowUpRight className="h-4 w-4" />
                <h3 className="text-xs font-bold uppercase tracking-wider">
                  Automatic Escalation Chain
                </h3>
              </div>
              <div className="space-y-2.5 text-xs">
                <div className="rounded-xl bg-slate-50 p-2.5 dark:bg-slate-950">
                  <p className="font-semibold text-slate-800 dark:text-slate-200">
                    Academic / Faculty
                  </p>
                  <p className="text-slate-500 dark:text-slate-400">
                    1st: HOD → Repeat: Dean
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-2.5 dark:bg-slate-950">
                  <p className="font-semibold text-slate-800 dark:text-slate-200">
                    Hostel & Mess
                  </p>
                  <p className="text-slate-500 dark:text-slate-400">
                    1st: Caretaker → Repeat: Warden
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-2.5 dark:bg-slate-950">
                  <p className="font-semibold text-slate-800 dark:text-slate-200">
                    Sports & Grounds
                  </p>
                  <p className="text-slate-500 dark:text-slate-400">
                    1st: Sports Teacher → Repeat: Dean / Admin
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* COMPLAINT INBOX / MY COMPLAINTS VIEW */}
      {(!isStudent || activeTab === "list") && (
        <div className="space-y-4">
          {/* Filters */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {(
                ["ALL", "Pending", "In Progress", "Escalated", "Resolved"] as const
              ).map((st) => (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold border transition-colors ${
                    statusFilter === st
                      ? "border-indigo-600 bg-indigo-600 text-white"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
                  }`}
                >
                  {st === "ALL" ? "All Tickets" : st}
                </button>
              ))}
            </div>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Showing {visibleComplaints.length} complaint
              {visibleComplaints.length === 1 ? "" : "s"}
            </span>
          </div>

          {visibleComplaints.length === 0 ? (
            <EmptyState
              icon={MessageSquare}
              title="No complaints match this filter"
              description={
                isStudent
                  ? "You have no complaints matching the current filter. File an anonymous complaint anytime."
                  : "All assigned anonymous grievances have been cleared or none match your filter."
              }
              action={
                isStudent ? (
                  <button
                    onClick={() => setActiveTab("submit")}
                    className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                  >
                    File a Complaint
                  </button>
                ) : undefined
              }
            />
          ) : (
            <div className="grid gap-5 lg:grid-cols-12">
              {/* Ticket List */}
              <div className="lg:col-span-5 space-y-3">
                {visibleComplaints.map((c) => {
                  const selected = selectedComplaint?.id === c.id;
                  return (
                    <button
                      key={c.id}
                      onClick={() => setSelectedComplaintId(c.id)}
                      className={`w-full text-left rounded-2xl border p-4 transition-all ${
                        selected
                          ? "border-indigo-500 bg-indigo-50/40 ring-2 ring-indigo-500/20 dark:border-indigo-500 dark:bg-indigo-950/30"
                          : "border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-bold text-indigo-600 dark:text-indigo-400">
                          {isStudent
                            ? c.trackingId
                            : `Anonymous Student • Token: ${c.trackingId}`}
                        </span>
                        <ComplaintStatusBadge status={c.status} />
                      </div>
                      <h3 className="mt-2 text-sm font-semibold text-slate-900 dark:text-white line-clamp-1">
                        {c.title}
                      </h3>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                        {c.description}
                      </p>
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <Badge variant="neutral">{c.category}</Badge>
                          <SeverityBadge severity={c.severity} />
                        </div>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                          Handler:{" "}
                          <strong className="text-slate-700 dark:text-slate-200">
                            {getRoleDisplayName(c.assignedTo)}
                          </strong>
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Ticket Detail & Thread */}
              {selectedComplaint && (
                <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-xs font-bold text-slate-800 dark:bg-slate-800 dark:text-slate-200">
                          <EyeOff className="h-3.5 w-3.5 text-emerald-600" />
                          Anonymous Student • Token:{" "}
                          {selectedComplaint.trackingId}
                        </span>
                        <ComplaintStatusBadge status={selectedComplaint.status} />
                        <SeverityBadge severity={selectedComplaint.severity} />
                        {selectedComplaint.aiAnalyzed && (
                          <Badge variant="violet">
                            <Sparkles className="h-3 w-3" />
                            AI Routed
                          </Badge>
                        )}
                      </div>
                      <h2 className="mt-2.5 text-base font-bold text-slate-900 dark:text-white">
                        {selectedComplaint.title}
                      </h2>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        Category: <strong>{selectedComplaint.category}</strong>{" "}
                        • Assigned to:{" "}
                        <strong>
                          {getRoleDisplayName(selectedComplaint.assignedTo)}
                        </strong>{" "}
                        • Filed: {selectedComplaint.createdAt}
                      </p>
                    </div>

                    {/* Action Controls */}
                    <div className="flex flex-wrap items-center gap-2">
                      {!isStudent && (
                        <select
                          value={selectedComplaint.status}
                          onChange={(e) =>
                            updateComplaintStatus(
                              selectedComplaint.id,
                              e.target.value as ComplaintStatus
                            )
                          }
                          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                          aria-label="Update complaint status"
                        >
                          <option value="Pending">Pending</option>
                          <option value="In Progress">In Progress</option>
                          <option value="Escalated">Escalated</option>
                          <option value="Resolved">Resolved</option>
                        </select>
                      )}

                      {/* Escalation trigger */}
                      {selectedComplaint.status !== "Resolved" &&
                        selectedComplaint.assignedTo !== "dean" && (
                          <button
                            type="button"
                            onClick={() => {
                              setEscalateModalId(selectedComplaint.id);
                              setEscalateReason("");
                            }}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300"
                          >
                            <AlertTriangle className="h-3.5 w-3.5" />
                            {isStudent
                              ? "This issue happened again / Escalate"
                              : `Escalate to ${getRoleDisplayName(
                                  getEscalatedAuthority(
                                    selectedComplaint.category,
                                    selectedComplaint.assignedTo
                                  )
                                )}`}
                          </button>
                        )}
                    </div>
                  </div>

                  {/* Description */}
                  <div className="rounded-xl bg-slate-50 p-4 text-xs sm:text-sm text-slate-700 leading-relaxed dark:bg-slate-950 dark:text-slate-300">
                    {selectedComplaint.description}
                  </div>

                  {/* Escalation History Log */}
                  <div>
                    <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2.5">
                      <History className="h-3.5 w-3.5" />
                      Routing & Escalation Timeline
                    </h4>
                    <div className="space-y-2 border-l-2 border-slate-200 pl-3.5 dark:border-slate-800">
                      {selectedComplaint.escalationHistory.map((ev) => (
                        <div key={ev.id} className="text-xs">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-slate-900 dark:text-white">
                              {ev.action}
                            </span>
                            <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                              <Clock className="h-3 w-3" />
                              {ev.timestamp}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-600 dark:text-slate-400">
                            {ev.reason} ({ev.byLabel})
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Secure Messages Thread */}
                  <div>
                    <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2.5">
                      <MessageSquare className="h-3.5 w-3.5" />
                      Private Resolution Thread (
                      {selectedComplaint.messages.length})
                    </h4>

                    <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                      {selectedComplaint.messages.length === 0 ? (
                        <p className="text-xs text-slate-400 italic">
                          No messages in this thread yet.
                        </p>
                      ) : (
                        selectedComplaint.messages.map((msg) => {
                          const fromStudent =
                            msg.senderRole === "student_anonymous";
                          return (
                            <div
                              key={msg.id}
                              className={`rounded-xl p-3 text-xs ${
                                fromStudent
                                  ? "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-100"
                                  : "border border-indigo-200 bg-indigo-50/60 text-slate-900 dark:border-indigo-900 dark:bg-indigo-950/40 dark:text-slate-100"
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2 mb-1">
                                <span className="font-semibold flex items-center gap-1.5">
                                  {msg.isMaintenanceNote && (
                                    <Wrench className="h-3 w-3 text-emerald-600" />
                                  )}
                                  {msg.senderLabel}
                                </span>
                                <span className="text-[10px] text-slate-400">
                                  {msg.timestamp}
                                </span>
                              </div>
                              <p className="leading-relaxed">{msg.message}</p>
                            </div>
                          );
                        })
                      )}
                    </div>

                    <form onSubmit={handleReplySubmit} className="mt-3 space-y-2">
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={replyText}
                          onChange={(e) => setReplyText(e.target.value)}
                          placeholder={
                            isStudent
                              ? "Reply anonymously to the assigned authority..."
                              : "Post an official response or status update..."
                          }
                          className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                        />
                        <button
                          type="submit"
                          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                        >
                          <Send className="h-3.5 w-3.5" />
                          Send
                        </button>
                      </div>
                      {(currentUser.role === "caretaker" ||
                        currentUser.role === "warden") && (
                        <label className="inline-flex items-center gap-2 text-[11px] text-slate-600 dark:text-slate-400">
                          <input
                            type="checkbox"
                            checked={isMaintenanceNote}
                            onChange={(e) =>
                              setIsMaintenanceNote(e.target.checked)
                            }
                            className="rounded border-slate-300"
                          />
                          Tag as Hostel Maintenance Log Note
                        </label>
                      )}
                    </form>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Escalation Confirmation Modal */}
      <Modal
        open={Boolean(escalateModalId)}
        onClose={() => setEscalateModalId(null)}
        title="Escalate Grievance to Higher Authority"
        subtitle="Escalated tickets receive an ESCALATED priority badge and notify senior leadership immediately."
      >
        <form onSubmit={handleConfirmEscalate} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Reason for Escalation
            </label>
            <textarea
              rows={3}
              value={escalateReason}
              onChange={(e) => setEscalateReason(e.target.value)}
              placeholder="e.g., Issue happened again after temporary fix / requires Dean approval..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEscalateModalId(null)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
            >
              Confirm Escalation
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
