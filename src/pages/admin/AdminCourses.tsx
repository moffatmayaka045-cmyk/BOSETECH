/**
 * EduCore — Admin Courses Page
 * Full CRUD for course management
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
import { Textarea } from "@/components/ui/textarea";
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
import { courseService, teacherService } from "@/lib/firebaseService";
import type { Course, Teacher } from "@/lib/types";

const GRADES = [
  "Grade 1","Grade 2","Grade 3","Grade 4","Grade 5",
  "Grade 6","Grade 7","Grade 8","Grade 9","Grade 10",
  "Grade 11","Grade 12",
];
const SECTIONS = ["A","B","C","D","E"];

const courseSchema = z.object({
  courseId: z.string().min(1, "Course ID required"),
  name: z.string().min(2, "Name required"),
  subject: z.string().min(1, "Subject required"),
  description: z.string().optional(),
  grade: z.string().min(1, "Grade required"),
  section: z.string().min(1, "Section required"),
  teacherId: z.string().min(1, "Teacher required"),
});

type CourseForm = z.infer<typeof courseSchema>;

export default function AdminCourses() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [loading, setLoading] = useState(true);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Course | null>(null);
  const [saving, setSaving] = useState(false);

  const { register, handleSubmit, reset, setValue, formState: { errors } } =
    useForm<CourseForm>({ resolver: zodResolver(courseSchema) });

  const load = async () => {
    setLoading(true);
    try {
      const [c, t] = await Promise.all([
        courseService.getAll(),
        teacherService.getAll(),
      ]);
      setCourses(c);
      setTeachers(t);
    } catch {
      toast.error("Failed to load courses");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const openCreate = () => {
    setEditingCourse(null);
    reset({ courseId: `CRS-${Date.now()}`, name: "", subject: "", description: "", grade: "", section: "", teacherId: "" });
    setSheetOpen(true);
  };

  const openEdit = (course: Course) => {
    setEditingCourse(course);
    reset({
      courseId: course.courseId,
      name: course.name,
      subject: course.subject,
      description: course.description || "",
      grade: course.grade,
      section: course.section,
      teacherId: course.teacherId,
    });
    setSheetOpen(true);
  };

  const onSubmit = async (data: CourseForm) => {
    setSaving(true);
    const teacher = teachers.find((t) => t.id === data.teacherId);
    try {
      if (editingCourse) {
        await courseService.update(editingCourse.id, {
          ...data,
          teacherName: teacher?.name || "",
        });
        toast.success("Course updated");
      } else {
        await courseService.create({
          ...data,
          teacherName: teacher?.name || "",
          enrolledStudents: [],
          isActive: true,
        });
        toast.success("Course created");
      }
      setSheetOpen(false);
      load();
    } catch (err: any) {
      toast.error(err?.message || "Failed to save course");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await courseService.delete(deleteTarget.id);
      toast.success("Course deleted");
      setDeleteTarget(null);
      load();
    } catch {
      toast.error("Failed to delete course");
    }
  };

  const columns: Column<Course>[] = [
    {
      key: "courseId",
      header: "Course ID",
      sortable: true,
      render: (c) => <span className="font-mono text-xs text-muted-foreground">{c.courseId}</span>,
    },
    {
      key: "name",
      header: "Course Name",
      sortable: true,
      render: (c) => (
        <div>
          <p className="font-medium">{c.name}</p>
          <p className="text-xs text-muted-foreground">{c.subject}</p>
        </div>
      ),
    },
    {
      key: "grade",
      header: "Grade / Section",
      sortable: true,
      render: (c) => <span className="text-sm">{c.grade} — {c.section}</span>,
    },
    {
      key: "teacherName",
      header: "Teacher",
      sortable: true,
      render: (c) => <span className="text-sm">{c.teacherName || "—"}</span>,
    },
    {
      key: "enrolledStudents",
      header: "Students",
      render: (c) => (
        <span className="font-mono text-sm">{c.enrolledStudents?.length ?? 0}</span>
      ),
    },
    {
      key: "isActive",
      header: "Status",
      render: (c) => <ActiveBadge active={c.isActive} />,
    },
  ];

  return (
    <DashboardLayout title="Courses">
      <PageHeader
        title="Course Management"
        subtitle="Create and manage courses, assign teachers, and track enrollment."
        breadcrumb={["Admin", "Courses"]}
        actions={
          <Button onClick={openCreate} size="sm">
            <Plus className="w-4 h-4 mr-1.5" /> Add Course
          </Button>
        }
      />

      <DataTable
        data={courses}
        columns={columns}
        searchKeys={["name", "subject", "courseId", "teacherName"]}
        searchPlaceholder="Search courses…"
        emptyMessage="No courses found"
        loading={loading}
        rowKey={(c) => c.id}
        actions={(c) => (
          <div className="flex items-center justify-end gap-1">
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(c)}>
              <Pencil className="w-3.5 h-3.5" />
            </Button>
            <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => setDeleteTarget(c)}>
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          </div>
        )}
      />

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
          <SheetHeader>
            <SheetTitle className="font-display">{editingCourse ? "Edit Course" : "Add New Course"}</SheetTitle>
            <SheetDescription>
              {editingCourse ? "Update course details." : "Create a new course and assign a teacher."}
            </SheetDescription>
          </SheetHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Course ID *</Label>
                <Input {...register("courseId")} placeholder="CRS-MATH-101" />
                {errors.courseId && <p className="text-xs text-destructive">{errors.courseId.message}</p>}
              </div>
              <div className="space-y-1.5">
                <Label>Subject *</Label>
                <Input {...register("subject")} placeholder="Mathematics" />
                {errors.subject && <p className="text-xs text-destructive">{errors.subject.message}</p>}
              </div>
              <div className="col-span-2 space-y-1.5">
                <Label>Course Name *</Label>
                <Input {...register("name")} placeholder="Advanced Mathematics" />
                {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
              </div>
              <div className="col-span-2 space-y-1.5">
                <Label>Description</Label>
                <Textarea {...register("description")} placeholder="Course description…" rows={3} />
              </div>
              <div className="space-y-1.5">
                <Label>Grade *</Label>
                <Select onValueChange={(v) => setValue("grade", v)} defaultValue={editingCourse?.grade}>
                  <SelectTrigger><SelectValue placeholder="Select grade" /></SelectTrigger>
                  <SelectContent>{GRADES.map((g) => <SelectItem key={g} value={g}>{g}</SelectItem>)}</SelectContent>
                </Select>
                {errors.grade && <p className="text-xs text-destructive">{errors.grade.message}</p>}
              </div>
              <div className="space-y-1.5">
                <Label>Section *</Label>
                <Select onValueChange={(v) => setValue("section", v)} defaultValue={editingCourse?.section}>
                  <SelectTrigger><SelectValue placeholder="Select section" /></SelectTrigger>
                  <SelectContent>{SECTIONS.map((s) => <SelectItem key={s} value={s}>Section {s}</SelectItem>)}</SelectContent>
                </Select>
                {errors.section && <p className="text-xs text-destructive">{errors.section.message}</p>}
              </div>
              <div className="col-span-2 space-y-1.5">
                <Label>Assigned Teacher *</Label>
                <Select onValueChange={(v) => setValue("teacherId", v)} defaultValue={editingCourse?.teacherId}>
                  <SelectTrigger><SelectValue placeholder="Select teacher" /></SelectTrigger>
                  <SelectContent>
                    {teachers.map((t) => (
                      <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.teacherId && <p className="text-xs text-destructive">{errors.teacherId.message}</p>}
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-4 border-t border-border">
              <Button type="button" variant="outline" onClick={() => setSheetOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={saving}>
                {saving ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Saving…</> : editingCourse ? "Update Course" : "Create Course"}
              </Button>
            </div>
          </form>
        </SheetContent>
      </Sheet>

      <AlertDialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Course</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete <strong>{deleteTarget?.name}</strong>? This cannot be undone.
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
