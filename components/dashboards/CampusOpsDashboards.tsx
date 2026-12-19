"use client";

import React, { useState } from "react";
import { useCollege } from "@/context/CollegeContext";
import { KpiCard } from "@/components/dashboards/LeadershipDashboards";
import {
  Badge,
  ComplaintStatusBadge,
  SeverityBadge,
} from "@/components/ui/Badge";
import {
  AlertTriangle,
  BedDouble,
  CheckCircle2,
  Dumbbell,
  EyeOff,
  Flame,
  Megaphone,
  Trophy,
  Wifi,
  Wrench,
} from "lucide-react";

export function WardenDashboard() {
  const {
    hostelBlocks,
    complaints,
    notices,
    createNotice,
    updateComplaintStatus,
    addComplaintReply,
    setActiveModule,
  } = useCollege();

  const [annTitle, setAnnTitle] = useState("");
  const [annBody, setAnnBody] = useState("");

  const escalatedHostel = complaints.filter(
    (c) => c.category === "Hostel" && (c.assignedTo === "warden" || c.isEscalated)
  );
  const hostelNotices = notices.filter((n) => n.category === "Hostel");
  const totalCap = hostelBlocks.reduce((a, b) => a + b.totalCapacity, 0);
  const totalOcc = hostelBlocks.reduce((a, b) => a + b.currentResidents, 0);
  const occupancyPct = totalCap > 0 ? Math.round((totalOcc / totalCap) * 100) : 0;

  const handlePublishHostelNotice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim() || !annBody.trim()) return;
    createNotice({
      title: annTitle.trim(),
      content: annBody.trim(),
      category: "Hostel",
      audience: ["student", "warden", "caretaker", "admin"],
      isPinned: true,
      isUrgent: false,
    });
    setAnnTitle("");
    setAnnBody("");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            Chief Hostel Warden Dashboard
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Hostel occupancy summary, escalated Caretaker grievances, and
            residence announcements.
          </p>
        </div>
        <button
          onClick={() => setActiveModule("complaints")}
          className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
        >
          Open Warden Inbox
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <KpiCard
          title="Hostel Occupancy"
          value={`${occupancyPct}%`}
          sub={`${totalOcc} / ${totalCap} beds occupied`}
          icon={BedDouble}
          tone="indigo"
        />
        <KpiCard
          title="Escalated Hostel Tickets"
          value={String(
            escalatedHostel.filter((c) => c.status !== "Resolved").length
          )}
          sub="Escalated from Caretaker"
          icon={Flame}
          tone="rose"
        />
        <KpiCard
          title="Hostel Announcements"
          value={String(hostelNotices.length)}
          sub="Active residence bulletins"
          icon={Megaphone}
          tone="amber"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Escalated Hostel Complaints Inbox */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Escalated Hostel Complaints (from Caretaker)
            </h2>
            <Badge variant="rose">{escalatedHostel.length} Ticket(s)</Badge>
          </div>

          {escalatedHostel.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-400">
              No escalated hostel complaints assigned to Warden right now.
            </p>
          ) : (
            escalatedHostel.map((c) => (
            <div
              key={c.id}
              className="rounded-xl border border-rose-200/80 bg-rose-50/40 p-4 dark:border-rose-900/60 dark:bg-rose-950/20 space-y-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-indigo-700 dark:text-indigo-300">
                  <EyeOff className="h-3.5 w-3.5 text-emerald-600" />
                  Anonymous Student • Token: {c.trackingId}
                </span>
                <div className="flex items-center gap-1.5">
                  <SeverityBadge severity={c.severity} />
                  <ComplaintStatusBadge status={c.status} />
                </div>
              </div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                {c.title}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {c.description}
              </p>
              {c.status !== "Resolved" && (
                <div className="flex flex-wrap gap-2 pt-2">
                  <button
                    onClick={() => {
                      addComplaintReply(
                        c.id,
                        "Warden inspected wing and authorized priority vendor repair."
                      );
                      updateComplaintStatus(c.id, "In Progress");
                    }}
                    className="rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                  >
                    Approve Priority Action
                  </button>
                  <button
                    onClick={() => updateComplaintStatus(c.id, "Resolved")}
                    className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    Mark Resolved
                  </button>
                </div>
              )}
            </div>
            ))
          )}

          {/* Block Occupancy Cards */}
          <div className="grid gap-3 sm:grid-cols-3 pt-2">
            {hostelBlocks.map((b) => (
              <div
                key={b.id}
                className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-950"
              >
                <p className="font-bold text-slate-900 dark:text-white">
                  {b.name}
                </p>
                <p className="mt-1 text-slate-500">
                  Rooms: {b.occupiedRooms}/{b.totalRooms}
                </p>
                <div className="mt-2 flex flex-wrap gap-1">
                  <Badge
                    variant={b.waterStatus === "Normal" ? "emerald" : "amber"}
                  >
                    Water: {b.waterStatus}
                  </Badge>
                  <Badge variant={b.wifiStatus === "Online" ? "sky" : "rose"}>
                    Wi-Fi: {b.wifiStatus}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Hostel Announcement Publisher */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 space-y-4">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Publish Hostel Announcement
          </h2>
          <form onSubmit={handlePublishHostelNotice} className="space-y-3">
            <input
              type="text"
              value={annTitle}
              onChange={(e) => setAnnTitle(e.target.value)}
              placeholder="Announcement title (e.g. Water Tank Cleaning)"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
            <textarea
              rows={3}
              value={annBody}
              onChange={(e) => setAnnBody(e.target.value)}
              placeholder="Details for hostel residents & caretaker..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-indigo-600 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              Broadcast Hostel Notice
            </button>
          </form>

          <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <p className="text-xs font-semibold text-slate-500">
              Recent Hostel Notices
            </p>
            {hostelNotices.map((n) => (
              <div
                key={n.id}
                className="rounded-xl bg-slate-50 p-3 text-xs dark:bg-slate-950"
              >
                <p className="font-semibold text-slate-900 dark:text-white">
                  {n.title}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">{n.content}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function CaretakerDashboard() {
  const {
    complaints,
    hostelBlocks,
    updateComplaintStatus,
    addComplaintReply,
    updateHostelBlockStatus,
    setActiveModule,
  } = useCollege();

  const [notes, setNotes] = useState<Record<string, string>>({});
  const myTickets = complaints.filter((c) => c.assignedTo === "caretaker");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            Hostel Caretaker — Daily Maintenance & Tickets
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Quick-view anonymous hostel maintenance tickets, log repair notes,
            and update block utilities.
          </p>
        </div>
        <button
          onClick={() => setActiveModule("complaints")}
          className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
        >
          Full Ticket Inbox
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <KpiCard
          title="Open Caretaker Tickets"
          value={String(myTickets.filter((c) => c.status !== "Resolved").length)}
          sub="Assigned to Caretaker"
          icon={Wrench}
          tone="amber"
        />
        <KpiCard
          title="Water Maintenance"
          value={String(
            hostelBlocks.filter((b) => b.waterStatus === "Maintenance").length
          )}
          sub="Hostel block(s) flagged"
          icon={AlertTriangle}
          tone="rose"
        />
        <KpiCard
          title="Wi-Fi Status"
          value={`${
            hostelBlocks.filter((b) => b.wifiStatus === "Online").length
          }/${hostelBlocks.length}`}
          sub="Blocks online"
          icon={Wifi}
          tone="sky"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 space-y-4">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Active Hostel Maintenance Tickets (Anonymous)
          </h2>
          {myTickets.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">
              All Caretaker maintenance tickets have been cleared!
            </p>
          ) : (
            myTickets.map((c) => (
              <div
                key={c.id}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400">
                    <EyeOff className="h-3.5 w-3.5 text-emerald-600" />
                    Anonymous Student • Token: {c.trackingId}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <SeverityBadge severity={c.severity} />
                    <ComplaintStatusBadge status={c.status} />
                  </div>
                </div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  {c.title}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {c.description}
                </p>

                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={notes[c.id] ?? ""}
                    onChange={(e) =>
                      setNotes((p) => ({ ...p, [c.id]: e.target.value }))
                    }
                    placeholder="Log maintenance note (e.g. Electrician dispatched)..."
                    className="flex-1 min-w-[180px] rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                  <button
                    onClick={() => {
                      if (!notes[c.id]?.trim()) return;
                      addComplaintReply(c.id, notes[c.id], true);
                      setNotes((p) => ({ ...p, [c.id]: "" }));
                    }}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                  >
                    Log Note
                  </button>
                  <button
                    onClick={() => updateComplaintStatus(c.id, "In Progress")}
                    className="rounded-xl bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-700"
                  >
                    In Progress
                  </button>
                  <button
                    onClick={() => updateComplaintStatus(c.id, "Resolved")}
                    className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    Resolved
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Block Utility Quick Controls */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 space-y-3">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Block Utility Status Controls
          </h2>
          {hostelBlocks.map((b) => (
            <div
              key={b.id}
              className="rounded-xl border border-slate-100 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950 space-y-2.5"
            >
              <p className="text-xs font-bold text-slate-900 dark:text-white">
                {b.name}
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() =>
                    updateHostelBlockStatus(b.id, {
                      waterStatus:
                        b.waterStatus === "Normal" ? "Maintenance" : "Normal",
                    })
                  }
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold border ${
                    b.waterStatus === "Normal"
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300"
                      : "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-300"
                  }`}
                >
                  Water: {b.waterStatus} (Toggle)
                </button>
                <button
                  onClick={() =>
                    updateHostelBlockStatus(b.id, {
                      wifiStatus:
                        b.wifiStatus === "Online" ? "Degraded" : "Online",
                    })
                  }
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold border ${
                    b.wifiStatus === "Online"
                      ? "border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-900 dark:bg-sky-950/60 dark:text-sky-300"
                      : "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300"
                  }`}
                >
                  Wi-Fi: {b.wifiStatus} (Toggle)
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function SportsDashboard() {
  const {
    sportsEquipment,
    complaints,
    notices,
    updateSportsEquipment,
    updateComplaintStatus,
    addComplaintReply,
    createNotice,
    setActiveModule,
  } = useCollege();

  const [matchTitle, setMatchTitle] = useState("");
  const [matchBody, setMatchBody] = useState("");
  const sportsTickets = complaints.filter(
    (c) => c.category === "Sports" && c.assignedTo === "sports"
  );
  const sportsNotices = notices.filter((n) => n.category === "Sports");

  const handlePostMatchNotice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!matchTitle.trim() || !matchBody.trim()) return;
    createNotice({
      title: matchTitle.trim(),
      content: matchBody.trim(),
      category: "Sports",
      audience: ["student", "sports", "dean"],
      isPinned: false,
      isUrgent: false,
    });
    setMatchTitle("");
    setMatchBody("");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            Sports Teacher — Grounds, Equipment & Grievances
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Facility readiness, anonymous sports complaints inbox, and match /
            practice notices.
          </p>
        </div>
        <button
          onClick={() => setActiveModule("complaints")}
          className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
        >
          Open Sports Inbox
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <KpiCard
          title="Sports Facilities"
          value={String(sportsEquipment.length)}
          sub={`${
            sportsEquipment.filter((e) => e.condition === "Good").length
          } in good condition`}
          icon={Dumbbell}
          tone="emerald"
        />
        <KpiCard
          title="Open Sports Tickets"
          value={String(
            sportsTickets.filter((c) => c.status !== "Resolved").length
          )}
          sub="Anonymous equipment/ground reports"
          icon={AlertTriangle}
          tone="amber"
        />
        <KpiCard
          title="Match / Trial Notices"
          value={String(sportsNotices.length)}
          sub="Active athletics bulletins"
          icon={Trophy}
          tone="indigo"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Sports Complaints Inbox */}
        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 space-y-3">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Sports Complaints Inbox (Anonymous)
            </h2>
            {sportsTickets.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">
                No sports-related complaints pending right now.
              </p>
            ) : (
              sportsTickets.map((c) => (
              <div
                key={c.id}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400">
                    <EyeOff className="h-3.5 w-3.5 text-emerald-600" />
                    Anonymous Student • Token: {c.trackingId}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <SeverityBadge severity={c.severity} />
                    <ComplaintStatusBadge status={c.status} />
                  </div>
                </div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  {c.title}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {c.description}
                </p>
                {c.status !== "Resolved" && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      onClick={() =>
                        updateComplaintStatus(c.id, "In Progress")
                      }
                      className="rounded-xl bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-700"
                    >
                      Mark In Progress
                    </button>
                    <button
                      onClick={() => {
                        addComplaintReply(
                          c.id,
                          "Equipment replaced and court verified ready for evening practice."
                        );
                        updateComplaintStatus(c.id, "Resolved");
                      }}
                      className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Mark Resolved
                    </button>
                  </div>
                )}
              </div>
              ))
            )}
          </div>

          {/* Equipment & Ground Status */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 space-y-3">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Equipment & Ground Inventory Status
            </h2>
            <div className="space-y-2">
              {sportsEquipment.map((eq) => (
                <div
                  key={eq.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-950"
                >
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">
                      {eq.name}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {eq.facility} • Available: {eq.available}/{eq.total}
                    </p>
                  </div>
                  <button
                    onClick={() =>
                      updateSportsEquipment(eq.id, {
                        condition:
                          eq.condition === "Good" ? "Needs Repair" : "Good",
                      })
                    }
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold dark:border-slate-700 dark:bg-slate-900"
                  >
                    <Badge
                      variant={eq.condition === "Good" ? "emerald" : "amber"}
                    >
                      {eq.condition}
                    </Badge>
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Match / Practice Notice */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 space-y-4">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Post Match / Practice Notice
          </h2>
          <form onSubmit={handlePostMatchNotice} className="space-y-3">
            <input
              type="text"
              value={matchTitle}
              onChange={(e) => setMatchTitle(e.target.value)}
              placeholder="Notice title (e.g. Cricket Net Practice 5 PM)"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
            <textarea
              rows={3}
              value={matchBody}
              onChange={(e) => setMatchBody(e.target.value)}
              placeholder="Schedule, venue, and registration instructions..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-indigo-600 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              Publish Sports Notice
            </button>
          </form>

          <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            {sportsNotices.map((n) => (
              <div
                key={n.id}
                className="rounded-xl bg-slate-50 p-3 text-xs dark:bg-slate-950"
              >
                <p className="font-semibold text-slate-900 dark:text-white">
                  {n.title}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">{n.content}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
