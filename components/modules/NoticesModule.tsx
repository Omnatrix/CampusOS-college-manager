"use client";

import React, { useMemo, useState } from "react";
import { useCollege } from "@/context/CollegeContext";
import { NoticeCategory } from "@/types/college";
import { Badge, RoleBadge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { EmptyState } from "@/components/ui/EmptyState";
import { Megaphone, Pin, Plus, Trash2 } from "lucide-react";

export function NoticesModule() {
  const {
    currentUser,
    notices,
    globalSearch,
    createNotice,
    togglePinNotice,
    deleteNotice,
  } = useCollege();

  const [catFilter, setCatFilter] = useState<"ALL" | NoticeCategory>("ALL");
  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState({
    title: "",
    content: "",
    category: "Academic" as NoticeCategory,
    audienceAll: true,
    isPinned: false,
    isUrgent: false,
  });

  const canPublish = currentUser?.role !== "student";

  const visibleNotices = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return [...notices]
      .filter((n) => {
        if (catFilter !== "ALL" && n.category !== catFilter) return false;
        if (
          currentUser &&
          currentUser.role !== "admin" &&
          !n.audience.includes("all") &&
          !n.audience.includes(currentUser.role)
        ) {
          return false;
        }
        if (q) {
          const hay = `${n.title} ${n.content} ${n.category}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => Number(b.isPinned) - Number(a.isPinned));
  }, [notices, catFilter, currentUser, globalSearch]);

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.content.trim()) return;
    createNotice({
      title: form.title.trim(),
      content: form.content.trim(),
      category: form.category,
      audience: form.audienceAll
        ? ["all"]
        : ["student", "faculty", currentUser?.role ?? "admin"],
      isPinned: form.isPinned,
      isUrgent: form.isUrgent,
    });
    setModalOpen(false);
    setForm({
      title: "",
      content: "",
      category: "Academic",
      audienceAll: true,
      isPinned: false,
      isUrgent: false,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Megaphone className="h-5 w-5 text-indigo-600" />
            Campus Notice Board
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Official bulletins, urgent alerts, and role-targeted announcements.
          </p>
        </div>
        {canPublish && (
          <button
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Post Notice
          </button>
        )}
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap gap-1.5">
        {(["ALL", "Academic", "Exam", "Hostel", "Sports", "General"] as const).map(
          (cat) => (
            <button
              key={cat}
              onClick={() => setCatFilter(cat)}
              className={`rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                catFilter === cat
                  ? "border-indigo-600 bg-indigo-600 text-white"
                  : "border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
              }`}
            >
              {cat === "ALL" ? "All Notices" : cat}
            </button>
          )
        )}
      </div>

      {visibleNotices.length === 0 ? (
        <EmptyState
          icon={Megaphone}
          title="No notices found"
          description="No announcements match the selected category or search query."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {visibleNotices.map((n) => (
            <div
              key={n.id}
              className={`rounded-2xl border p-5 space-y-3 ${
                n.isUrgent
                  ? "border-rose-200 bg-rose-50/40 dark:border-rose-900/70 dark:bg-rose-950/20"
                  : "border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge variant="indigo">{n.category}</Badge>
                  {n.isPinned && (
                    <Badge variant="amber">
                      <Pin className="h-3 w-3" />
                      Pinned
                    </Badge>
                  )}
                  {n.isUrgent && <Badge variant="rose">Urgent</Badge>}
                </div>

                {canPublish && (
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => togglePinNotice(n.id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                      title="Toggle Pin"
                    >
                      <Pin className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => deleteNotice(n.id)}
                      className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                      title="Delete Notice"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>

              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {n.title}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {n.content}
              </p>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500">
                <div className="flex items-center gap-2">
                  <span>{n.authorName}</span>
                  <RoleBadge role={n.authorRole} />
                </div>
                <span>{n.createdAt}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Post Campus Notice"
      >
        <form onSubmit={handlePublish} className="space-y-3">
          <div>
            <label className="block text-xs font-medium mb-1">Title</label>
            <input
              required
              value={form.title}
              onChange={(e) =>
                setForm((p) => ({ ...p, title: e.target.value }))
              }
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Category</label>
            <select
              value={form.category}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  category: e.target.value as NoticeCategory,
                }))
              }
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="Academic">Academic</option>
              <option value="Exam">Exam</option>
              <option value="Hostel">Hostel</option>
              <option value="Sports">Sports</option>
              <option value="General">General</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Details</label>
            <textarea
              required
              rows={4}
              value={form.content}
              onChange={(e) =>
                setForm((p) => ({ ...p, content: e.target.value }))
              }
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <div className="flex flex-wrap gap-4 text-xs">
            <label className="inline-flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={form.isPinned}
                onChange={(e) =>
                  setForm((p) => ({ ...p, isPinned: e.target.checked }))
                }
              />
              Pin to top
            </label>
            <label className="inline-flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={form.isUrgent}
                onChange={(e) =>
                  setForm((p) => ({ ...p, isUrgent: e.target.checked }))
                }
              />
              Mark as Urgent
            </label>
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
              Publish Notice
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
