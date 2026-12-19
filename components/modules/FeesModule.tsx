"use client";

import React, { useMemo, useState } from "react";
import { useCollege } from "@/context/CollegeContext";
import { FeeInvoice } from "@/types/college";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { CheckCircle2, CreditCard, Plus, Printer, Receipt } from "lucide-react";

export function FeesModule() {
  const { currentUser, directory, fees, createFeeInvoice, payFeeInvoice } =
    useCollege();

  const isAdmin = currentUser?.role === "admin";
  const isStudent = currentUser?.role === "student";

  const [statusFilter, setStatusFilter] = useState<
    "ALL" | "Paid" | "Pending" | "Overdue"
  >("ALL");
  const [receiptInvoice, setReceiptInvoice] = useState<FeeInvoice | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const students = directory.filter((d) => d.type === "student");
  const [newInv, setNewInv] = useState({
    studentId: "stu-1",
    title: "Examination & Library Annual Fee",
    amount: 4500,
    dueDate: "2027-01-05",
  });

  const visibleFees = useMemo(() => {
    return fees.filter((f) => {
      if (isStudent && f.rollNo !== currentUser?.employeeOrRollId) return false;
      if (statusFilter !== "ALL" && f.status !== statusFilter) return false;
      return true;
    });
  }, [fees, isStudent, currentUser, statusFilter]);

  const paidSum = visibleFees
    .filter((f) => f.status === "Paid")
    .reduce((a, f) => a + f.amount, 0);
  const pendingSum = visibleFees
    .filter((f) => f.status !== "Paid")
    .reduce((a, f) => a + f.amount, 0);

  const handleCreateInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    const stu = students.find((s) => s.id === newInv.studentId);
    if (!stu) return;
    createFeeInvoice({
      studentId: stu.id,
      studentName: stu.name,
      rollNo: stu.code,
      department: stu.department,
      semester: stu.semester ?? 5,
      title: newInv.title,
      amount: newInv.amount,
      dueDate: newInv.dueDate,
      status: "Pending",
    });
    setCreateOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <CreditCard className="h-5 w-5 text-indigo-600" />
            Fee Management & Receipts
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Track paid, pending, and overdue invoices with instant printable
            receipts.
          </p>
        </div>
        {isAdmin && (
          <button
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Generate Invoice
          </button>
        )}
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-3 no-print">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500">Total Collected / Paid</p>
          <p className="mt-1 text-2xl font-bold text-emerald-600">
            ₹{paidSum.toLocaleString("en-IN")}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500">Outstanding Dues</p>
          <p className="mt-1 text-2xl font-bold text-amber-600">
            ₹{pendingSum.toLocaleString("en-IN")}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500">Overdue Invoices</p>
          <p className="mt-1 text-2xl font-bold text-rose-600">
            {visibleFees.filter((f) => f.status === "Overdue").length}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-1.5 no-print">
        {(["ALL", "Paid", "Pending", "Overdue"] as const).map((st) => (
          <button
            key={st}
            onClick={() => setStatusFilter(st)}
            className={`rounded-xl border px-3 py-1.5 text-xs font-semibold ${
              statusFilter === st
                ? "border-indigo-600 bg-indigo-600 text-white"
                : "border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
            }`}
          >
            {st === "ALL" ? "All Invoices" : st}
          </button>
        ))}
      </div>

      {/* Invoices Table */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 no-print">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-950">
            <tr>
              <th className="px-4 py-3">Invoice</th>
              <th className="px-4 py-3">Student</th>
              <th className="px-4 py-3">Description</th>
              <th className="px-4 py-3">Amount</th>
              <th className="px-4 py-3">Due Date</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {visibleFees.map((inv) => (
              <tr key={inv.id}>
                <td className="px-4 py-3 font-mono font-semibold text-indigo-600 dark:text-indigo-400">
                  {inv.invoiceNo}
                </td>
                <td className="px-4 py-3">
                  <p className="font-semibold text-slate-900 dark:text-white">
                    {inv.studentName}
                  </p>
                  <p className="text-[11px] text-slate-500">{inv.rollNo}</p>
                </td>
                <td className="px-4 py-3">{inv.title}</td>
                <td className="px-4 py-3 font-bold">
                  ₹{inv.amount.toLocaleString("en-IN")}
                </td>
                <td className="px-4 py-3 text-slate-500">{inv.dueDate}</td>
                <td className="px-4 py-3">
                  <Badge
                    variant={
                      inv.status === "Paid"
                        ? "emerald"
                        : inv.status === "Pending"
                        ? "amber"
                        : "rose"
                    }
                  >
                    {inv.status}
                  </Badge>
                </td>
                <td className="px-4 py-3 text-right">
                  {inv.status === "Paid" ? (
                    <button
                      onClick={() => setReceiptInvoice(inv)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold hover:bg-slate-50 dark:border-slate-700"
                    >
                      <Receipt className="h-3.5 w-3.5 text-emerald-600" />
                      Receipt
                    </button>
                  ) : (
                    <button
                      onClick={() => payFeeInvoice(inv.id, "UPI / Online")}
                      className="rounded-lg bg-indigo-600 px-3 py-1 text-[11px] font-semibold text-white hover:bg-indigo-700"
                    >
                      Pay Now
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Printable Receipt Modal */}
      <Modal
        open={Boolean(receiptInvoice)}
        onClose={() => setReceiptInvoice(null)}
        title="Official Fee Payment Receipt"
      >
        {receiptInvoice && (
          <div className="space-y-4">
            <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800 space-y-2 text-xs">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2 dark:border-slate-800">
                <span className="font-bold text-slate-900 dark:text-white">
                  Horizon Institute of Technology
                </span>
                <span className="inline-flex items-center gap-1 text-emerald-600 font-semibold">
                  <CheckCircle2 className="h-4 w-4" />
                  PAID
                </span>
              </div>
              <p>
                <strong>Invoice No:</strong> {receiptInvoice.invoiceNo}
              </p>
              <p>
                <strong>Transaction ID:</strong>{" "}
                {receiptInvoice.transactionId ?? "TXN-VERIFIED"}
              </p>
              <p>
                <strong>Student:</strong> {receiptInvoice.studentName} (
                {receiptInvoice.rollNo})
              </p>
              <p>
                <strong>Fee Head:</strong> {receiptInvoice.title}
              </p>
              <p>
                <strong>Amount Paid:</strong> ₹
                {receiptInvoice.amount.toLocaleString("en-IN")}
              </p>
              <p>
                <strong>Paid Date:</strong> {receiptInvoice.paidAt} (
                {receiptInvoice.paymentMethod})
              </p>
            </div>
            <div className="flex justify-end gap-2 no-print">
              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                <Printer className="h-3.5 w-3.5" />
                Print Receipt
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Generate Invoice Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Generate Student Fee Invoice"
      >
        <form onSubmit={handleCreateInvoice} className="space-y-3">
          <div>
            <label className="block text-xs font-medium mb-1">Student</label>
            <select
              value={newInv.studentId}
              onChange={(e) =>
                setNewInv((p) => ({ ...p, studentId: e.target.value }))
              }
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
            >
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.code})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Title</label>
            <input
              required
              value={newInv.title}
              onChange={(e) =>
                setNewInv((p) => ({ ...p, title: e.target.value }))
              }
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Amount (₹)</label>
              <input
                type="number"
                min={100}
                value={newInv.amount}
                onChange={(e) =>
                  setNewInv((p) => ({ ...p, amount: Number(e.target.value) }))
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Due Date</label>
              <input
                type="date"
                value={newInv.dueDate}
                onChange={(e) =>
                  setNewInv((p) => ({ ...p, dueDate: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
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
              Create Invoice
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
