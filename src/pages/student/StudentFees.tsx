/**
 * EduCore — Student Fees Page
 * Students view their fee records and payment status
 */

import { useState, useEffect } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import PageHeader from "@/components/shared/PageHeader";
import DataTable, { type Column } from "@/components/shared/DataTable";
import { FeeBadge } from "@/components/shared/StatusBadge";
import StatCard from "@/components/shared/StatCard";
import { useAuth } from "@/contexts/AuthContext";
import { feeService, paymentService } from "@/lib/firebaseService";
import type { FeeRecord } from "@/lib/types";
import { DollarSign, CheckCircle2, AlertCircle, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(amount);

export default function StudentFees() {
  const { userProfile } = useAuth();
  const [fees, setFees] = useState<FeeRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userProfile) return;
    feeService.getByStudent(userProfile.uid)
      .then(setFees)
      .finally(() => setLoading(false));
  }, [userProfile]);

  const totalDue = fees.reduce((s, f) => s + f.amount, 0);
  const totalPaid = fees.reduce((s, f) => s + f.paidAmount, 0);
  const totalPending = totalDue - totalPaid;
  const overdue = fees.filter(f => f.status === "overdue").length;

  const handlePay = async (f: FeeRecord) => {
    if (!userProfile) return;
    try {
      const payment = await paymentService.createPayment({
        studentId: userProfile.uid,
        studentName: userProfile.name,
        amount: f.amount,
        feeId: f.id,
        status: "pending",
      });

      // For demo/demo mode mark completed immediately. In prod integrate
      // with a payment gateway and webhooks before marking completed.
      await paymentService.markCompleted(payment.id, { transactionId: `sim-${Date.now()}` });

      // update fee record as paid
      await feeService.update(f.id, {
        paidAmount: f.amount,
        paidDate: new Date().toISOString().split("T")[0],
        status: "paid",
        receiptNumber: payment.id,
      });

      toast.success("Payment recorded");
      // refresh list
      const updated = await feeService.getByStudent(userProfile.uid);
      setFees(updated);
    } catch (err: any) {
      toast.error(err?.message || "Payment failed");
    }
  };

  const columns: Column<FeeRecord>[] = [
    {
      key: "feeType",
      header: "Fee Type",
      sortable: true,
      render: (f) => <span className="capitalize font-medium text-sm">{f.feeType}</span>,
    },
    {
      key: "amount",
      header: "Amount",
      sortable: true,
      render: (f) => <span className="font-mono text-sm">{formatCurrency(f.amount)}</span>,
    },
    {
      key: "paidAmount",
      header: "Paid",
      render: (f) => <span className="font-mono text-sm">{formatCurrency(f.paidAmount)}</span>,
    },
    {
      key: "dueDate",
      header: "Due Date",
      sortable: true,
      render: (f) => <span className="text-sm text-muted-foreground">{f.dueDate ? new Date(f.dueDate).toLocaleDateString() : "—"}</span>,
    },
    {
      key: "paidDate",
      header: "Paid Date",
      render: (f) => <span className="text-sm text-muted-foreground">{f.paidDate ? new Date(f.paidDate).toLocaleDateString() : "—"}</span>,
    },
    {
      key: "status",
      header: "Status",
      render: (f) => <FeeBadge status={f.status} />,
    },
    {
      key: "academicYear",
      header: "Year / Term",
      render: (f) => <span className="text-xs text-muted-foreground">{f.academicYear} / {f.term}</span>,
    },
    {
      key: "actions",
      header: "",
      render: (f) => (
        <div className="flex items-center justify-end gap-2">
          <Button size="sm" onClick={() => handlePay(f)} disabled={f.status === "paid"}>Pay</Button>
        </div>
      ),
    },
  ];

  return (
    <DashboardLayout title="My Fees">
      <PageHeader
        title="My Fee Records"
        subtitle="View your fee payments and outstanding balances."
        breadcrumb={["Student", "Fees"]}
      />

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-6">
        <StatCard title="Total Fees" value={formatCurrency(totalDue)} icon={DollarSign} accent="blue" />
        <StatCard title="Amount Paid" value={formatCurrency(totalPaid)} icon={CheckCircle2} accent="green" />
        <StatCard title="Outstanding" value={formatCurrency(totalPending)} icon={AlertCircle} accent="red" />
        <StatCard title="Overdue" value={overdue} icon={Clock} accent="amber" />
      </div>

      <DataTable
        data={fees}
        columns={columns}
        searchKeys={["feeType", "academicYear", "term"]}
        searchPlaceholder="Search fee records…"
        emptyMessage="No fee records found"
        emptySubtitle="Your fee records will appear here once created by the admin."
        loading={loading}
        rowKey={(f) => f.id}
      />
    </DashboardLayout>
  );
}
