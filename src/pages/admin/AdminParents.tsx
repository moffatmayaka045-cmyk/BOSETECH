/**
 * EduCore — Admin Parents Page
 * Full CRUD for parent/guardian management
 */

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Pencil, Trash2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import DashboardLayout from "@/components/layout/DashboardLayout";
import PageHeader from "@/components/shared/PageHeader";
import DataTable, { type Column } from "@/components/shared/DataTable";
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
import { parentService, studentService } from "@/lib/firebaseService";
import type { Parent, Student } from "@/lib/types";

const parentSchema = z.object({
  name: z.string().min(2, "Name required"),
  email: z.string().email("Valid email required"),
  password: z.string().min(6, "Min 6 characters").optional().or(z.literal("")),
  phone: z.string().optional(),
  address: z.string().optional(),
  parentId: z.string().min(1, "Parent ID required"),
  occupation: z.string().optional(),
  relationship: z.enum(["father","mother","guardian"]).optional(),
  childIds: z.string().optional(),
});

type ParentForm = z.infer<typeof parentSchema>;

export default function AdminParents() {
  const [parents, setParents] = useState<Parent[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingParent, setEditingParent] = useState<Parent | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Parent | null>(null);
  const [saving, setSaving] = useState(false);

  const { register, handleSubmit, reset, setValue, formState: { errors } } =
    useForm<ParentForm>({ resolver: zodResolver(parentSchema) });

  const load = async () => {
    setLoading(true);
    try {
      const [p, s] = await Promise.all([parentService.getAll(), studentService.getAll()]);
      setParents(p);
      setStudents(s);
    } catch {
      toast.error("Failed to load parents");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);


  const openEdit = (parent: Parent) => {
    setEditingParent(parent);
    reset({
      name: parent.name,
      email: parent.email,
      phone: parent.phone || "",
      address: parent.address || "",
      parentId: parent.parentId,
      occupation: parent.occupation || "",
      relationship: parent.relationship,
      childIds: parent.childIds?.join(", ") || "",
      password: "",
    });
    setSheetOpen(true);
  };

  const onSubmit = async (data: ParentForm) => {
    if (!editingParent) {
      toast.error("Parent records are created automatically when a student is added.");
      return;
    }

    setSaving(true);
    const childIds = data.childIds
      ? data.childIds.split(",").map(s => s.trim()).filter(Boolean)
      : [];
    try {
      await parentService.update(editingParent.id, {
        name: data.name,
        phone: data.phone,
        address: data.address,
        parentId: data.parentId,
        occupation: data.occupation,
        relationship: data.relationship,
        childIds,
      });
      toast.success("Parent updated");
      setSheetOpen(false);
      load();
    } catch (err: any) {
      toast.error(err?.message || "Failed to save parent");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await parentService.delete(deleteTarget.id);
      toast.success("Parent deleted");
      setDeleteTarget(null);
      load();
    } catch {
      toast.error("Failed to delete parent");
    }
  };

  const columns: Column<Parent>[] = [
    {
      key: "parentId",
      header: "Parent ID",
      render: (p) => <span className="font-mono text-xs text-muted-foreground">{p.parentId}</span>,
    },
    {
      key: "name",
      header: "Name",
      sortable: true,
      render: (p) => (
        <div>
          <p className="font-medium">{p.name}</p>
          <p className="text-xs text-muted-foreground">{p.email}</p>
        </div>
      ),
    },
    {
      key: "relationship",
      header: "Relationship",
      render: (p) => <span className="text-sm capitalize">{p.relationship || "—"}</span>,
    },
    {
      key: "childIds",
      header: "Children",
      render: (p) => <span className="font-mono text-sm">{p.childIds?.length ?? 0}</span>,
    },
    {
      key: "phone",
      header: "Phone",
      render: (p) => <span className="text-sm text-muted-foreground">{p.phone || "—"}</span>,
    },
  ];

  return (
    <DashboardLayout title="Parents">
      <PageHeader
        title="Parent Management"
        subtitle="Parent accounts are created automatically when adding students."
        breadcrumb={["Admin", "Parents"]}
      />

      <DataTable
        data={parents}
        columns={columns}
        searchKeys={["name", "email", "parentId"]}
        searchPlaceholder="Search parents…"
        emptyMessage="No parents found"
        loading={loading}
        rowKey={(p) => p.id}
        actions={(p) => (
          <div className="flex items-center justify-end gap-1">
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(p)}>
              <Pencil className="w-3.5 h-3.5" />
            </Button>
            <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => setDeleteTarget(p)}>
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          </div>
        )}
      />

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
          <SheetHeader>
            <SheetTitle className="font-display">Edit Parent</SheetTitle>
            <SheetDescription>Update details for an existing parent account.</SheetDescription>
          </SheetHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2 space-y-1.5">
                <Label>Full Name *</Label>
                <Input {...register("name")} placeholder="Mr. John Smith" />
                {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
              </div>
              <div className="col-span-2 space-y-1.5">
                <Label>Email *</Label>
                <Input {...register("email")} type="email" disabled={!!editingParent} placeholder="parent@email.com" />
                {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
              </div>
              {!editingParent && (
                <div className="col-span-2 space-y-1.5">
                  <Label>Password *</Label>
                  <Input {...register("password")} type="password" placeholder="Min 6 characters" />
                </div>
              )}
              <div className="space-y-1.5">
                <Label>Parent ID *</Label>
                <Input {...register("parentId")} placeholder="PAR-2024-001" />
              </div>
              <div className="space-y-1.5">
                <Label>Phone</Label>
                <Input {...register("phone")} placeholder="+1 234 567 8900" />
              </div>
              <div className="space-y-1.5">
                <Label>Relationship</Label>
                <Select onValueChange={(v) => setValue("relationship", v as any)} defaultValue={editingParent?.relationship}>
                  <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="father">Father</SelectItem>
                    <SelectItem value="mother">Mother</SelectItem>
                    <SelectItem value="guardian">Guardian</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Occupation</Label>
                <Input {...register("occupation")} placeholder="Engineer" />
              </div>
              <div className="col-span-2 space-y-1.5">
                <Label>Child IDs (comma-separated)</Label>
                <Input {...register("childIds")} placeholder="Student IDs…" />
                <p className="text-xs text-muted-foreground">Enter the Firebase UIDs of linked students.</p>
              </div>
              <div className="col-span-2 space-y-1.5">
                <Label>Address</Label>
                <Input {...register("address")} placeholder="123 Main Street" />
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-4 border-t border-border">
              <Button type="button" variant="outline" onClick={() => setSheetOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={saving}>
                {saving ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Saving…</> : editingParent ? "Update Parent" : "Create Account"}
              </Button>
            </div>
          </form>
        </SheetContent>
      </Sheet>

      <AlertDialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Parent</AlertDialogTitle>
            <AlertDialogDescription>
              Delete parent account for <strong>{deleteTarget?.name}</strong>?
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
