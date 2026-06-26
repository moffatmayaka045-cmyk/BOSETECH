/**
 * EduCore — Admin Students Page
 * Full CRUD for student management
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
import { RoleBadge, FeeBadge } from "@/components/shared/StatusBadge";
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
import { studentService } from "@/lib/firebaseService";
import type { Student } from "@/lib/types";

const studentSchema = z.object({
  name: z.string().min(2, "Name is required"),
  email: z.string().email("Valid email required"),
  password: z.string().min(6, "Min 6 characters").optional().or(z.literal("")),
  phone: z.string().optional(),
  address: z.string().optional(),
  grade: z.string().min(1, "Grade is required"),
  section: z.string().min(1, "Section is required"),
  studentId: z.string().min(1, "Student ID is required"),
  dateOfBirth: z.string().optional(),
  gender: z.enum(["male", "female", "other"]).optional(),
  admissionDate: z.string().min(1, "Admission date is required"),
  parentName: z.string().min(2, "Parent or guardian name is required"),
  parentEmail: z.string().email("Valid parent email required"),
  parentPhone: z.string().min(6, "Parent phone is required"),
  parentRelationship: z.enum(["father", "mother", "guardian"]),
  parentAddress: z.string().optional(),
});

type StudentForm = z.infer<typeof studentSchema>;

const GRADES = [
  "Grade 1", "Grade 2", "Grade 3", "Grade 4", "Grade 5",
  "Grade 6", "Grade 7", "Grade 8", "Grade 9", "Grade 10",
  "Grade 11", "Grade 12",
];
const SECTIONS = ["A", "B", "C", "D", "E"];

export default function AdminStudents() {
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Student | null>(null);
  const [saving, setSaving] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<StudentForm>({ resolver: zodResolver(studentSchema) });

  const loadStudents = async () => {
    setLoading(true);
    try {
      const data = await studentService.getAll();
      setStudents(data);
    } catch {
      toast.error("Failed to load students");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStudents();
  }, []);

  const openCreate = () => {
    setEditingStudent(null);
    reset({
      name: "",
      email: "",
      password: "",
      phone: "",
      address: "",
      grade: "",
      section: "",
      studentId: `STU-${Date.now()}`,
      dateOfBirth: "",
      gender: undefined,
      admissionDate: new Date().toISOString().split("T")[0],
      parentName: "",
      parentEmail: "",
      parentPhone: "",
      parentRelationship: "guardian",
      parentAddress: "",
    });
    setSheetOpen(true);
  };

  const openEdit = (student: Student) => {
    setEditingStudent(student);
    reset({
      name: student.name,
      email: student.email,
      phone: student.phone || "",
      address: student.address || "",
      grade: student.grade,
      section: student.section,
      studentId: student.studentId,
      dateOfBirth: student.dateOfBirth || "",
      gender: student.gender,
      admissionDate: student.admissionDate,
      password: "",
    });
    setSheetOpen(true);
  };

  const onSubmit = async (data: StudentForm) => {
    setSaving(true);
    try {
      if (editingStudent) {
        await studentService.update(editingStudent.id, {
          name: data.name,
          phone: data.phone,
          address: data.address,
          grade: data.grade,
          section: data.section,
          studentId: data.studentId,
          dateOfBirth: data.dateOfBirth,
          gender: data.gender,
          admissionDate: data.admissionDate,
        });
        toast.success("Student updated successfully");
      } else {
        if (!data.password) {
          toast.error("Password is required for new students");
          return;
        }
        await studentService.create(
          {
            name: data.name,
            email: data.email,
            phone: data.phone,
            address: data.address,
            grade: data.grade,
            section: data.section,
            studentId: data.studentId,
            dateOfBirth: data.dateOfBirth,
            gender: data.gender,
            admissionDate: data.admissionDate,
            role: "student",
            isActive: true,
            enrolledCourses: [],
            feeStatus: "unpaid",
          },
          data.password,
          {
            name: data.parentName,
            email: data.parentEmail,
            phone: data.parentPhone,
            address: data.parentAddress,
            parentId: `PAR-${Date.now()}`,
            occupation: "",
            relationship: data.parentRelationship,
            childIds: [],
            role: "parent",
            isActive: true,
          }
        );
        toast.success("Student and parent created successfully");
      }
      setSheetOpen(false);
      loadStudents();
    } catch (err: any) {
      toast.error(err?.message || "Failed to save student");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await studentService.delete(deleteTarget.id);
      toast.success("Student deleted");
      setDeleteTarget(null);
      loadStudents();
    } catch {
      toast.error("Failed to delete student");
    }
  };

  const columns: Column<Student>[] = [
    {
      key: "studentId",
      header: "Student ID",
      sortable: true,
      render: (s) => (
        <span className="font-mono text-xs text-muted-foreground">
          {s.studentId}
        </span>
      ),
    },
    {
      key: "name",
      header: "Name",
      sortable: true,
      render: (s) => (
        <div>
          <p className="font-medium text-foreground">{s.name}</p>
          <p className="text-xs text-muted-foreground">{s.email}</p>
        </div>
      ),
    },
    {
      key: "grade",
      header: "Grade / Section",
      sortable: true,
      render: (s) => (
        <span className="text-sm">
          {s.grade} — {s.section}
        </span>
      ),
    },
    {
      key: "admissionDate",
      header: "Admitted",
      sortable: true,
      render: (s) => (
        <span className="text-sm text-muted-foreground">
          {s.admissionDate
            ? new Date(s.admissionDate).toLocaleDateString()
            : "—"}
        </span>
      ),
    },
    {
      key: "feeStatus",
      header: "Fee Status",
      render: (s) =>
        s.feeStatus ? <FeeBadge status={s.feeStatus} /> : <span>—</span>,
    },
  ];

  return (
    <DashboardLayout title="Students">
      <PageHeader
        title="Student Management"
        subtitle="Enroll, manage, and track all students in the system."
        breadcrumb={["Admin", "Students"]}
        actions={
          <Button onClick={openCreate} size="sm">
            <Plus className="w-4 h-4 mr-1.5" />
            Add Student
          </Button>
        }
      />

      <DataTable
        data={students}
        columns={columns}
        searchKeys={["name", "email", "studentId", "grade"]}
        searchPlaceholder="Search students…"
        emptyMessage="No students found"
        emptySubtitle="Click 'Add Student' to enroll the first student."
        loading={loading}
        rowKey={(s) => s.id}
        actions={(s) => (
          <div className="flex items-center justify-end gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={() => openEdit(s)}
            >
              <Pencil className="w-3.5 h-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-destructive hover:text-destructive"
              onClick={() => setDeleteTarget(s)}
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
              {editingStudent ? "Edit Student" : "Add New Student"}
            </SheetTitle>
            <SheetDescription>
              {editingStudent
                ? "Update student information below."
                : "Fill in the details to enroll a new student."}
            </SheetDescription>
          </SheetHeader>

          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2 space-y-1.5">
                <Label>Full Name *</Label>
                <Input {...register("name")} placeholder="John Doe" />
                {errors.name && (
                  <p className="text-xs text-destructive">{errors.name.message}</p>
                )}
              </div>

              <div className="col-span-2 space-y-1.5">
                <Label>Email Address *</Label>
                <Input
                  {...register("email")}
                  type="email"
                  placeholder="student@school.edu"
                  disabled={!!editingStudent}
                />
                {errors.email && (
                  <p className="text-xs text-destructive">{errors.email.message}</p>
                )}
              </div>

              {!editingStudent && (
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
                <Label>Student ID *</Label>
                <Input {...register("studentId")} placeholder="STU-2024-001" />
                {errors.studentId && (
                  <p className="text-xs text-destructive">
                    {errors.studentId.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label>Phone</Label>
                <Input {...register("phone")} placeholder="+1 234 567 8900" />
              </div>

              <div className="space-y-1.5">
                <Label>Grade *</Label>
                <Select
                  onValueChange={(v) => setValue("grade", v)}
                  defaultValue={editingStudent?.grade}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select grade" />
                  </SelectTrigger>
                  <SelectContent>
                    {GRADES.map((g) => (
                      <SelectItem key={g} value={g}>
                        {g}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.grade && (
                  <p className="text-xs text-destructive">{errors.grade.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label>Section *</Label>
                <Select
                  onValueChange={(v) => setValue("section", v)}
                  defaultValue={editingStudent?.section}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select section" />
                  </SelectTrigger>
                  <SelectContent>
                    {SECTIONS.map((s) => (
                      <SelectItem key={s} value={s}>
                        Section {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.section && (
                  <p className="text-xs text-destructive">
                    {errors.section.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label>Date of Birth</Label>
                <Input {...register("dateOfBirth")} type="date" />
              </div>

              <div className="space-y-1.5">
                <Label>Gender</Label>
                <Select
                  onValueChange={(v) =>
                    setValue("gender", v as "male" | "female" | "other")
                  }
                  defaultValue={editingStudent?.gender}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select gender" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="male">Male</SelectItem>
                    <SelectItem value="female">Female</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="col-span-2 space-y-1.5">
                <Label>Admission Date *</Label>
                <Input {...register("admissionDate")} type="date" />
                {errors.admissionDate && (
                  <p className="text-xs text-destructive">
                    {errors.admissionDate.message}
                  </p>
                )}
              </div>

              <div className="col-span-2 space-y-1.5">
                <Label>Address</Label>
                <Input {...register("address")} placeholder="123 Main Street, City" />
              </div>

              {!editingStudent && (
                <div className="col-span-2 pt-6 border-t border-border">
                  <h3 className="text-sm font-semibold">Parent / Guardian Information</h3>
                  <div className="grid grid-cols-1 gap-4 mt-4">
                    <div className="space-y-1.5">
                      <Label>Parent / Guardian Name *</Label>
                      <Input {...register("parentName")} placeholder="Mrs. Jane Doe" />
                      {errors.parentName && (
                        <p className="text-xs text-destructive">{errors.parentName.message}</p>
                      )}
                    </div>
                    <div className="space-y-1.5">
                      <Label>Parent / Guardian Email *</Label>
                      <Input
                        {...register("parentEmail")}
                        type="email"
                        placeholder="parent@family.com"
                      />
                      {errors.parentEmail && (
                        <p className="text-xs text-destructive">{errors.parentEmail.message}</p>
                      )}
                    </div>
                    <div className="space-y-1.5">
                      <Label>Parent / Guardian Phone *</Label>
                      <Input {...register("parentPhone")} placeholder="+1 234 567 8900" />
                      {errors.parentPhone && (
                        <p className="text-xs text-destructive">{errors.parentPhone.message}</p>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <Label>Relationship *</Label>
                        <Select
                          onValueChange={(v) => setValue("parentRelationship", v as "father" | "mother" | "guardian")}
                          defaultValue="guardian"
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select relationship" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="father">Father</SelectItem>
                            <SelectItem value="mother">Mother</SelectItem>
                            <SelectItem value="guardian">Guardian</SelectItem>
                          </SelectContent>
                        </Select>
                        {errors.parentRelationship && (
                          <p className="text-xs text-destructive">{errors.parentRelationship.message}</p>
                        )}
                      </div>
                      <div className="space-y-1.5">
                        <Label>Parent / Guardian Address</Label>
                        <Input {...register("parentAddress")} placeholder="123 Parent Street" />
                      </div>
                    </div>
                  </div>
                </div>
              )}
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
                ) : editingStudent ? (
                  "Update Student"
                ) : (
                  "Create Student"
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
            <AlertDialogTitle>Delete Student</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete{" "}
              <strong>{deleteTarget?.name}</strong>? This action cannot be
              undone and will remove all associated data.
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
