/**
 * EduCore — Admin Teachers Page
 * Full CRUD for teacher management
 */

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Pencil, Trash2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import DashboardLayout from "@/components/layout/DashboardLayout";
import PageHeader from "@/components/shared/PageHeader";
import DataTable, { type Column } from "@/components/shared/DataTable";
import { ActiveBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { teacherService } from "@/lib/firebaseService";
import type { Teacher } from "@/lib/types";

const teacherSchema = z.object({
  name: z.string().min(2, "Name is required"),
  email: z.string().email("Valid email required"),
  password: z.string().min(6, "Min 6 characters").optional().or(z.literal("")),
  phone: z.string().optional(),
  address: z.string().optional(),
  teacherId: z.string().min(1, "Teacher ID is required"),
  qualification: z.string().optional(),
  department: z.string().optional(),
  subjects: z.string().min(1, "At least one subject required"),
  joinDate: z.string().min(1, "Join date is required"),
});

type TeacherForm = z.infer<typeof teacherSchema>;

export default function AdminTeachers() {
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [loading, setLoading] = useState(true);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState<Teacher | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Teacher | null>(null);
  const [saving, setSaving] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<TeacherForm>({ resolver: zodResolver(teacherSchema) });

  const loadTeachers = async () => {
    setLoading(true);
    try {
      const data = await teacherService.getAll();
      setTeachers(data);
    } catch {
      toast.error("Failed to load teachers");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTeachers();
  }, []);

  const openCreate = () => {
    setEditingTeacher(null);
    reset({
      name: "",
      email: "",
      password: "",
      phone: "",
      address: "",
      teacherId: `TCH-${Date.now()}`,
      qualification: "",
      department: "",
      subjects: "",
      joinDate: new Date().toISOString().split("T")[0],
    });
    setSheetOpen(true);
  };

  const openEdit = (teacher: Teacher) => {
    setEditingTeacher(teacher);
    reset({
      name: teacher.name,
      email: teacher.email,
      phone: teacher.phone || "",
      address: teacher.address || "",
      teacherId: teacher.teacherId,
      qualification: teacher.qualification || "",
      department: teacher.department || "",
      subjects: teacher.subjects.join(", "),
      joinDate: teacher.joinDate,
      password: "",
    });
    setSheetOpen(true);
  };

  const onSubmit = async (data: TeacherForm) => {
    setSaving(true);
    const subjects = data.subjects
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    try {
      if (editingTeacher) {
        await teacherService.update(editingTeacher.id, {
          name: data.name,
          phone: data.phone,
          address: data.address,
          teacherId: data.teacherId,
          qualification: data.qualification,
          department: data.department,
          subjects,
          joinDate: data.joinDate,
        });
        toast.success("Teacher updated successfully");
      } else {
        if (!data.password) {
          toast.error("Password is required for new teachers");
          return;
        }
        await teacherService.create(
          {
            name: data.name,
            email: data.email,
            phone: data.phone,
            address: data.address,
            teacherId: data.teacherId,
            qualification: data.qualification,
            department: data.department,
            subjects,
            assignedCourses: [],
            joinDate: data.joinDate,
            role: "teacher",
            isActive: true,
          },
          data.password
        );
        toast.success("Teacher created successfully");
      }
      setSheetOpen(false);
      loadTeachers();
    } catch (err: any) {
      toast.error(err?.message || "Failed to save teacher");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await teacherService.delete(deleteTarget.id);
      toast.success("Teacher deleted");
      setDeleteTarget(null);
      loadTeachers();
    } catch {
      toast.error("Failed to delete teacher");
    }
  };

  const columns: Column<Teacher>[] = [
    {
      key: "teacherId",
      header: "Teacher ID",
      sortable: true,
      render: (t) => (
        <span className="font-mono text-xs text-muted-foreground">
          {t.teacherId}
        </span>
      ),
    },
    {
      key: "name",
      header: "Name",
      sortable: true,
      render: (t) => (
        <div>
          <p className="font-medium text-foreground">{t.name}</p>
          <p className="text-xs text-muted-foreground">{t.email}</p>
        </div>
      ),
    },
    {
      key: "department",
      header: "Department",
      sortable: true,
      render: (t) => (
        <span className="text-sm">{t.department || "—"}</span>
      ),
    },
    {
      key: "subjects",
      header: "Subjects",
      render: (t) => (
        <div className="flex flex-wrap gap-1">
          {t.subjects.slice(0, 3).map((s) => (
            <span
              key={s}
              className="text-xs bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded"
            >
              {s}
            </span>
          ))}
          {t.subjects.length > 3 && (
            <span className="text-xs text-muted-foreground">
              +{t.subjects.length - 3} more
            </span>
          )}
        </div>
      ),
    },
    {
      key: "joinDate",
      header: "Joined",
      sortable: true,
      render: (t) => (
        <span className="text-sm text-muted-foreground">
          {t.joinDate ? new Date(t.joinDate).toLocaleDateString() : "—"}
        </span>
      ),
    },
    {
      key: "isActive",
      header: "Status",
      render: (t) => <ActiveBadge active={t.isActive} />,
    },
  ];

  return (
    <DashboardLayout title="Teachers">
      <PageHeader
        title="Teacher Management"
        subtitle="Manage teaching staff, subjects, and assignments."
        breadcrumb={["Admin", "Teachers"]}
        actions={
          <Button onClick={openCreate} size="sm">
            <Plus className="w-4 h-4 mr-1.5" />
            Add Teacher
          </Button>
        }
      />

      <DataTable
        data={teachers}
        columns={columns}
        searchKeys={["name", "email", "teacherId", "department"]}
        searchPlaceholder="Search teachers…"
        emptyMessage="No teachers found"
        emptySubtitle="Click 'Add Teacher' to add the first faculty member."
        loading={loading}
        rowKey={(t) => t.id}
        actions={(t) => (
          <div className="flex items-center justify-end gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={() => openEdit(t)}
            >
              <Pencil className="w-3.5 h-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-destructive hover:text-destructive"
              onClick={() => setDeleteTarget(t)}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          </div>
        )}
      />

      {/* Create / Edit Sheet */}
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
          <SheetHeader>
            <SheetTitle className="font-display">
              {editingTeacher ? "Edit Teacher" : "Add New Teacher"}
            </SheetTitle>
            <SheetDescription>
              {editingTeacher
                ? "Update teacher information below."
                : "Fill in the details to add a new teacher."}
            </SheetDescription>
          </SheetHeader>

          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2 space-y-1.5">
                <Label>Full Name *</Label>
                <Input {...register("name")} placeholder="Dr. Jane Smith" />
                {errors.name && (
                  <p className="text-xs text-destructive">{errors.name.message}</p>
                )}
              </div>

              <div className="col-span-2 space-y-1.5">
                <Label>Email Address *</Label>
                <Input
                  {...register("email")}
                  type="email"
                  placeholder="teacher@school.edu"
                  disabled={!!editingTeacher}
                />
                {errors.email && (
                  <p className="text-xs text-destructive">{errors.email.message}</p>
                )}
              </div>

              {!editingTeacher && (
                <div className="col-span-2 space-y-1.5">
                  <Label>Password *</Label>
                  <Input
                    {...register("password")}
                    type="password"
                    placeholder="Min 6 characters"
                  />
                  {errors.password && (
                    <p className="text-xs text-destructive">
                      {errors.password.message}
                    </p>
                  )}
                </div>
              )}

              <div className="space-y-1.5">
                <Label>Teacher ID *</Label>
                <Input {...register("teacherId")} placeholder="TCH-2024-001" />
                {errors.teacherId && (
                  <p className="text-xs text-destructive">
                    {errors.teacherId.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label>Phone</Label>
                <Input {...register("phone")} placeholder="+1 234 567 8900" />
              </div>

              <div className="space-y-1.5">
                <Label>Department</Label>
                <Input {...register("department")} placeholder="Mathematics" />
              </div>

              <div className="space-y-1.5">
                <Label>Qualification</Label>
                <Input {...register("qualification")} placeholder="M.Sc. Mathematics" />
              </div>

              <div className="col-span-2 space-y-1.5">
                <Label>Subjects * (comma-separated)</Label>
                <Input
                  {...register("subjects")}
                  placeholder="Mathematics, Calculus, Statistics"
                />
                {errors.subjects && (
                  <p className="text-xs text-destructive">
                    {errors.subjects.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label>Join Date *</Label>
                <Input {...register("joinDate")} type="date" />
                {errors.joinDate && (
                  <p className="text-xs text-destructive">
                    {errors.joinDate.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label>Address</Label>
                <Input {...register("address")} placeholder="123 Main Street" />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-border">
              <Button
                type="button"
                variant="outline"
                onClick={() => setSheetOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Saving…
                  </>
                ) : editingTeacher ? (
                  "Update Teacher"
                ) : (
                  "Create Teacher"
                )}
              </Button>
            </div>
          </form>
        </SheetContent>
      </Sheet>

      {/* Delete Confirmation */}
      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={() => setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Teacher</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete{" "}
              <strong>{deleteTarget?.name}</strong>? This action cannot be
              undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </DashboardLayout>
  );
}
