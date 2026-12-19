"use client";

import React from "react";
import {
  ComplaintSeverity,
  ComplaintStatus,
  UserRole,
} from "@/types/college";

type BadgeVariant =
  | "neutral"
  | "indigo"
  | "emerald"
  | "amber"
  | "rose"
  | "sky"
  | "violet";

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  neutral:
    "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
  indigo:
    "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800",
  emerald:
    "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800",
  amber:
    "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800",
  rose:
    "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800",
  sky:
    "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800",
  violet:
    "bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-800",
};

export function Badge({
  children,
  variant = "neutral",
  className = "",
}: {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${VARIANT_CLASSES[variant]} ${className}`}
    >
      {children}
    </span>
  );
}

export function ComplaintStatusBadge({ status }: { status: ComplaintStatus }) {
  const variantMap: Record<ComplaintStatus, BadgeVariant> = {
    Pending: "amber",
    "In Progress": "sky",
    Resolved: "emerald",
    Escalated: "rose",
  };
  return (
    <Badge variant={variantMap[status]} className="font-semibold">
      {status === "Escalated" ? "ESCALATED" : status}
    </Badge>
  );
}

export function SeverityBadge({ severity }: { severity: ComplaintSeverity }) {
  const variantMap: Record<ComplaintSeverity, BadgeVariant> = {
    Low: "neutral",
    Medium: "sky",
    High: "amber",
    Urgent: "rose",
  };
  return <Badge variant={variantMap[severity]}>{severity}</Badge>;
}

export function RoleBadge({ role }: { role: UserRole }) {
  const config: Record<UserRole, { label: string; variant: BadgeVariant }> = {
    admin: { label: "Admin", variant: "violet" },
    dean: { label: "Dean", variant: "indigo" },
    hod: { label: "HOD", variant: "sky" },
    warden: { label: "Warden", variant: "amber" },
    caretaker: { label: "Caretaker", variant: "emerald" },
    sports: { label: "Sports Teacher", variant: "emerald" },
    faculty: { label: "Faculty", variant: "indigo" },
    student: { label: "Student", variant: "neutral" },
  };
  const { label, variant } = config[role];
  return <Badge variant={variant}>{label}</Badge>;
}
