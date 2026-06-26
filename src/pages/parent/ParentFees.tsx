/**
 * EduCore — Parent Fees Page
 * View all children's fee records
 */

import { useState, useEffect } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import PageHeader from "@/components/shared/PageHeader";
import DataTable, { type Column } from "@/components/shared/DataTable";
import { FeeBadge } from "@/components/shared/StatusBadge";
import StatCard from "@/components/shared/StatCard";
import { useAuth } from "@/contexts/AuthContext";
import { studentService, feeService } from "@/lib/firebaseService";
import type { FeeRecord, Parent } from "@/lib/types";
import { DollarSign, CheckCircle2, AlertCircle, Clock } from "lucide-react";

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(amount);

export default function ParentFees() {
  const { userProfile } = useAuth();
  const [fees, setFees] = useState<FeeRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userProfile) return;
    const parent = userProfile as unknown as Parent;
    const load = async () => {
      if (!parent.childIds?.length) { setLoading(false); return; }
      const allFees: FeeRecord[] = [];
      for (const childId of parent.childIds) {
        const f = await feeService.getByStudent(childId);
        allFees.push(...f);
      }
      setFees(allFees);
      setLoading(false);
    };
    load();
  }, [userProfile]);

  const totalDue = fees.reduce((s, f) => s + f.amount, 0);
  const totalPaid = fees.reduce((s, f) => s + f.paidAmount, 0);
  const totalPending = totalDue - totalPaid;
  const overdue = fees.filter(f => f.status === "overdue").length;

  const columns: Column<FeeRecord>[] = [
    {
      key: "studentName",
      header: "Child",
      sortable: true,
      render: (f) => <span className="font-medium text-sm">{f.studentName}</span>,
    },
    {
      key: "feeType",
      header: "Fee Type",
      sortable: true,
      render: (f) => <span className="capitalize text-sm">{f.feeType}</span>,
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
      key: "status",
      header: "Status",
      render: (f) => <FeeBadge status={f.status} />,
    },
    {
      key: "academicYear",
      header: "Year / Term",
      render: (f) => <span className="text-xs text-muted-foreground">{f.academicYear} / {f.term}</span>,
    },
  ];

  return (
    <DashboardLayout title="Fees">
      <PageHeader
        title="Fee Records"
        subtitle="View all fee records for your children."
        breadcrumb={["Parent", "Fees"]}
      />

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-6">
        <StatCard title="Total Fees" value={formatCurrency(totalDue)} icon={DollarSign} accent="blue" />
        <StatCard title="Amount Paid" value={formatCurrency(totalPaid)} icon={CheckCircle2} accent="green" />
        <StatCard title="Outstanding" value={formatCurrency(totalPending)} icon={AlertCircle} accent="red" />
        <StatCard title="Overdue Records" value={overdue} icon={Clock} accent="amber" />
      </div>

      <DataTable
        data={fees}
        columns={columns}
        searchKeys={["studentName", "feeType", "academicYear"]}
        searchPlaceholder="Search fee records…"
        emptyMessage="No fee records found"
        emptySubtitle="Fee records will appear here once created by the admin."
        loading={loading}
        rowKey={(f) => f.id}
      />
    </DashboardLayout>
  );
}
