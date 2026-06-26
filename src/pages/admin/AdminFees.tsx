/**
 * EduCore — Admin Fee Management Page
 * Create, track, and manage student fee records
 */

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Pencil, Trash2, Loader2, DollarSign } from "lucide-react";
import { toast } from "sonner";
import DashboardLayout from "@/components/layout/DashboardLayout";
import PageHeader from "@/components/shared/PageHeader";
import DataTable, { type Column } from "@/components/shared/DataTable";
import { FeeBadge } from "@/components/shared/StatusBadge";
import StatCard from "@/components/shared/StatCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { feeService, studentService } from "@/lib/firebaseService";
import type { FeeRecord, Student, FeeType, FeeStatus, PaymentMethod } from "@/lib/types";

const feeSchema = z.object({
  studentId: z.string().min(1, "Student required"),
  feeType: z.string().min(1, "Fee type required"),
  amount: z.coerce.number().positive("Amount must be positive"),
  paidAmount: z.coerce.number().min(0),
  dueDate: z.string().min(1, "Due date required"),
  paidDate: z.string().optional(),
  status: z.string().min(1, "Status required"),
  paymentMethod: z.string().optional(),
  receiptNumber: z.string().optional(),
  academicYear: z.string().min(1, "Academic year required"),
  term: z.string().min(1, "Term required"),
  remarks: z.string().optional(),
});

type FeeForm = z.infer<typeof feeSchema>;

const FEE_TYPES: FeeType[] = ["tuition","transport","library","sports","lab","exam","other"];
const FEE_STATUSES: FeeStatus[] = ["paid","partial","unpaid","overdue"];
const PAYMENT_METHODS: PaymentMethod[] = ["cash","bank_transfer","card","mobile_money","cheque"];

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(amount);

export default function AdminFees() {
  const [fees, setFees] = useState<FeeRecord[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingFee, setEditingFee] = useState<FeeRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<FeeRecord | null>(null);
  const [saving, setSaving] = useState(false);

  const { register, handleSubmit, reset, setValue, formState: { errors } } =
    useForm<FeeForm>({ resolver: zodResolver(feeSchema) as any });

  const load = async () => {
    setLoading(true);
    try {
      const [f, s] = await Promise.all([feeService.getAll(), studentService.getAll()]);
      setFees(f);
      setStudents(s);
    } catch {
      toast.error("Failed to load fee records");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const totalCollected = fees.filter(f => f.status === "paid").reduce((s, f) => s + f.amount, 0);
  const totalPending = fees.filter(f => f.status !== "paid").reduce((s, f) => s + (f.amount - f.paidAmount), 0);
  const totalOverdue = fees.filter(f => f.status === "overdue").length;

  const openCreate = () => {
    setEditingFee(null);
    reset({
      studentId: "",
      feeType: "tuition",
      amount: 0,
      paidAmount: 0,
      dueDate: "",
      paidDate: "",
      status: "unpaid",
      paymentMethod: "",
      receiptNumber: "",
      academicYear: "2024-2025",
      term: "Term 1",
      remarks: "",
    });
    setSheetOpen(true);
  };

  const openEdit = (fee: FeeRecord) => {
    setEditingFee(fee);
    reset({
      studentId: fee.studentId,
      feeType: fee.feeType,
      amount: fee.amount,
      paidAmount: fee.paidAmount,
      dueDate: fee.dueDate,
      paidDate: fee.paidDate || "",
      status: fee.status,
      paymentMethod: fee.paymentMethod || "",
      receiptNumber: fee.receiptNumber || "",
      academicYear: fee.academicYear,
      term: fee.term,
      remarks: fee.remarks || "",
    });
    setSheetOpen(true);
  };

  const onSubmit = async (data: FeeForm) => {
    setSaving(true);
    const student = students.find(s => s.id === data.studentId);
    try {
      const payload = {
        ...data,
        studentName: student?.name || "",
        grade: student?.grade || "",
        section: student?.section || "",
        feeType: data.feeType as FeeType,
        status: data.status as FeeStatus,
        paymentMethod: data.paymentMethod as PaymentMethod | undefined,
      };
      if (editingFee) {
        await feeService.update(editingFee.id, payload);
        toast.success("Fee record updated");
      } else {
        await feeService.create(payload);
        toast.success("Fee record created");
      }
      setSheetOpen(false);
      load();
    } catch (err: any) {
      toast.error(err?.message || "Failed to save fee record");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await feeService.delete(deleteTarget.id);
      toast.success("Fee record deleted");
      setDeleteTarget(null);
      load();
    } catch {
      toast.error("Failed to delete fee record");
    }
  };

  const columns: Column<FeeRecord>[] = [
    {
      key: "studentName",
      header: "Student",
      sortable: true,
      render: (f) => (
        <div>
          <p className="font-medium">{f.studentName}</p>
          <p className="text-xs text-muted-foreground">{f.grade} — {f.section}</p>
        </div>
      ),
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
    <DashboardLayout title="Fee Management">
      <PageHeader
        title="Fee Management"
        subtitle="Track student fees, payments, and outstanding balances."
        breadcrumb={["Admin", "Fees"]}
        actions={
          <Button onClick={openCreate} size="sm">
            <Plus className="w-4 h-4 mr-1.5" /> Add Fee Record
          </Button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <StatCard title="Total Collected" value={formatCurrency(totalCollected)} icon={DollarSign} accent="green" />
        <StatCard title="Outstanding Balance" value={formatCurrency(totalPending)} icon={DollarSign} accent="red" />
        <StatCard title="Overdue Records" value={totalOverdue} icon={DollarSign} accent="amber" />
      </div>

      <DataTable
        data={fees}
        columns={columns}
        searchKeys={["studentName", "feeType", "academicYear"]}
        searchPlaceholder="Search fee records…"
        emptyMessage="No fee records found"
        loading={loading}
        rowKey={(f) => f.id}
        actions={(f) => (
          <div className="flex items-center justify-end gap-1">
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(f)}>
              <Pencil className="w-3.5 h-3.5" />
            </Button>
            <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => setDeleteTarget(f)}>
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          </div>
        )}
      />

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
          <SheetHeader>
            <SheetTitle className="font-display">{editingFee ? "Edit Fee Record" : "Add Fee Record"}</SheetTitle>
            <SheetDescription>
              {editingFee ? "Update the fee record details." : "Create a new fee record for a student."}
            </SheetDescription>
          </SheetHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2 space-y-1.5">
                <Label>Student *</Label>
                <Select onValueChange={(v) => setValue("studentId", v)} defaultValue={editingFee?.studentId} disabled={!!editingFee}>
                  <SelectTrigger><SelectValue placeholder="Select student" /></SelectTrigger>
                  <SelectContent>
                    {students.map((s) => (
                      <SelectItem key={s.id} value={s.id}>{s.name} ({s.grade} {s.section})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.studentId && <p className="text-xs text-destructive">{errors.studentId.message}</p>}
              </div>
              <div className="space-y-1.5">
                <Label>Fee Type *</Label>
                <Select onValueChange={(v) => setValue("feeType", v)} defaultValue={editingFee?.feeType || "tuition"}>
                  <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                  <SelectContent>{FEE_TYPES.map((t) => <SelectItem key={t} value={t} className="capitalize">{t}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Status *</Label>
                <Select onValueChange={(v) => setValue("status", v)} defaultValue={editingFee?.status || "unpaid"}>
                  <SelectTrigger><SelectValue placeholder="Select status" /></SelectTrigger>
                  <SelectContent>{FEE_STATUSES.map((s) => <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Total Amount *</Label>
                <Input {...register("amount")} type="number" min="0" step="0.01" placeholder="0.00" />
                {errors.amount && <p className="text-xs text-destructive">{errors.amount.message}</p>}
              </div>
              <div className="space-y-1.5">
                <Label>Paid Amount</Label>
                <Input {...register("paidAmount")} type="number" min="0" step="0.01" placeholder="0.00" />
              </div>
              <div className="space-y-1.5">
                <Label>Due Date *</Label>
                <Input {...register("dueDate")} type="date" />
                {errors.dueDate && <p className="text-xs text-destructive">{errors.dueDate.message}</p>}
              </div>
              <div className="space-y-1.5">
                <Label>Paid Date</Label>
                <Input {...register("paidDate")} type="date" />
              </div>
              <div className="space-y-1.5">
                <Label>Payment Method</Label>
                <Select onValueChange={(v) => setValue("paymentMethod", v)} defaultValue={editingFee?.paymentMethod}>
                  <SelectTrigger><SelectValue placeholder="Select method" /></SelectTrigger>
                  <SelectContent>{PAYMENT_METHODS.map((m) => <SelectItem key={m} value={m} className="capitalize">{m.replace("_", " ")}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Receipt Number</Label>
                <Input {...register("receiptNumber")} placeholder="RCP-001" />
              </div>
              <div className="space-y-1.5">
                <Label>Academic Year *</Label>
                <Input {...register("academicYear")} placeholder="2024-2025" />
                {errors.academicYear && <p className="text-xs text-destructive">{errors.academicYear.message}</p>}
              </div>
              <div className="space-y-1.5">
                <Label>Term *</Label>
                <Input {...register("term")} placeholder="Term 1" />
                {errors.term && <p className="text-xs text-destructive">{errors.term.message}</p>}
              </div>
              <div className="col-span-2 space-y-1.5">
                <Label>Remarks</Label>
                <Input {...register("remarks")} placeholder="Optional notes…" />
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-4 border-t border-border">
              <Button type="button" variant="outline" onClick={() => setSheetOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={saving}>
                {saving ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Saving…</> : editingFee ? "Update Record" : "Create Record"}
              </Button>
            </div>
          </form>
        </SheetContent>
      </Sheet>

      <AlertDialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Fee Record</AlertDialogTitle>
            <AlertDialogDescription>
              Delete fee record for <strong>{deleteTarget?.studentName}</strong>? This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </DashboardLayout>
  );
}
