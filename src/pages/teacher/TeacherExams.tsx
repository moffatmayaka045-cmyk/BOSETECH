/**
 * EduCore — Teacher Exams Page
 * Create and manage exams for teacher's courses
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
import { examService, courseService } from "@/lib/firebaseService";
import { useAuth } from "@/contexts/AuthContext";
import type { Exam, Course, ExamType } from "@/lib/types";

const EXAM_TYPES: ExamType[] = ["quiz","midterm","final","assignment","project","test"];

const examSchema = z.object({
  examId: z.string().min(1, "Exam ID required"),
  name: z.string().min(2, "Name required"),
  type: z.string().min(1, "Type required"),
  courseId: z.string().min(1, "Course required"),
  totalMarks: z.coerce.number().positive("Must be positive"),
  passingMarks: z.coerce.number().min(0),
  examDate: z.string().min(1, "Date required"),
  description: z.string().optional(),
  isPublished: z.boolean().default(false),
});

type ExamForm = z.infer<typeof examSchema>;

export default function TeacherExams() {
  const { userProfile } = useAuth();
  const [exams, setExams] = useState<Exam[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingExam, setEditingExam] = useState<Exam | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Exam | null>(null);
  const [saving, setSaving] = useState(false);

  const { register, handleSubmit, reset, setValue, formState: { errors } } =
    useForm<ExamForm>({ resolver: zodResolver(examSchema) as any });

  const load = async () => {
    if (!userProfile) return;
    setLoading(true);
    try {
      const [e, c] = await Promise.all([
        examService.getByTeacher(userProfile.uid),
        courseService.getByTeacher(userProfile.uid),
      ]);
      setExams(e);
      setCourses(c);
    } catch {
      toast.error("Failed to load exams");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [userProfile]);

  const openCreate = () => {
    setEditingExam(null);
    reset({
      examId: `EXM-${Date.now()}`,
      name: "",
      type: "test",
      courseId: "",
      totalMarks: 100,
      passingMarks: 40,
      examDate: "",
      description: "",
      isPublished: false,
    });
    setSheetOpen(true);
  };

  const openEdit = (exam: Exam) => {
    setEditingExam(exam);
    reset({
      examId: exam.examId,
      name: exam.name,
      type: exam.type,
      courseId: exam.courseId,
      totalMarks: exam.totalMarks,
      passingMarks: exam.passingMarks,
      examDate: exam.examDate,
      description: exam.description || "",
      isPublished: exam.isPublished,
    });
    setSheetOpen(true);
  };

  const onSubmit = async (data: ExamForm) => {
    setSaving(true);
    const course = courses.find(c => c.id === data.courseId);
    try {
      const payload = {
        ...data,
        type: data.type as ExamType,
        courseName: course?.name || "",
        grade: course?.grade || "",
        section: course?.section || "",
        teacherId: userProfile?.uid || "",
      };
      if (editingExam) {
        await examService.update(editingExam.id, payload);
        toast.success("Exam updated");
      } else {
        await examService.create(payload);
        toast.success("Exam created");
      }
      setSheetOpen(false);
      load();
    } catch (err: any) {
      toast.error(err?.message || "Failed to save exam");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await examService.delete(deleteTarget.id);
      toast.success("Exam deleted");
      setDeleteTarget(null);
      load();
    } catch {
      toast.error("Failed to delete exam");
    }
  };

  const columns: Column<Exam>[] = [
    {
      key: "examId",
      header: "Exam ID",
      render: (e) => <span className="font-mono text-xs text-muted-foreground">{e.examId}</span>,
    },
    {
      key: "name",
      header: "Exam Name",
      sortable: true,
      render: (e) => (
        <div>
          <p className="font-medium">{e.name}</p>
          <p className="text-xs text-muted-foreground capitalize">{e.type}</p>
        </div>
      ),
    },
    {
      key: "courseName",
      header: "Course",
      sortable: true,
      render: (e) => <span className="text-sm">{e.courseName}</span>,
    },
    {
      key: "totalMarks",
      header: "Marks",
      render: (e) => (
        <span className="font-mono text-sm">{e.totalMarks} (pass: {e.passingMarks})</span>
      ),
    },
    {
      key: "examDate",
      header: "Date",
      sortable: true,
      render: (e) => <span className="text-sm text-muted-foreground">{e.examDate ? new Date(e.examDate).toLocaleDateString() : "—"}</span>,
    },
    {
      key: "isPublished",
      header: "Published",
      render: (e) => (
        <span className={`text-xs px-2 py-0.5 rounded font-medium ${e.isPublished ? "bg-emerald-100 text-emerald-700" : "bg-gray-100 text-gray-500"}`}>
          {e.isPublished ? "Published" : "Draft"}
        </span>
      ),
    },
  ];

  return (
    <DashboardLayout title="Exams">
      <PageHeader
        title="Exam Management"
        subtitle="Create and manage exams for your courses."
        breadcrumb={["Teacher", "Exams"]}
        actions={
          <Button onClick={openCreate} size="sm">
            <Plus className="w-4 h-4 mr-1.5" /> Create Exam
          </Button>
        }
      />

      <DataTable
        data={exams}
        columns={columns}
        searchKeys={["name", "courseName", "examId"]}
        searchPlaceholder="Search exams…"
        emptyMessage="No exams created yet"
        loading={loading}
        rowKey={(e) => e.id}
        actions={(e) => (
          <div className="flex items-center justify-end gap-1">
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(e)}>
              <Pencil className="w-3.5 h-3.5" />
            </Button>
            <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => setDeleteTarget(e)}>
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          </div>
        )}
      />

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
          <SheetHeader>
            <SheetTitle className="font-display">{editingExam ? "Edit Exam" : "Create Exam"}</SheetTitle>
            <SheetDescription>
              {editingExam ? "Update exam details." : "Create a new exam for your students."}
            </SheetDescription>
          </SheetHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Exam ID *</Label>
                <Input {...register("examId")} placeholder="EXM-001" />
              </div>
              <div className="space-y-1.5">
                <Label>Type *</Label>
                <Select onValueChange={(v) => setValue("type", v)} defaultValue={editingExam?.type || "test"}>
                  <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                  <SelectContent>{EXAM_TYPES.map(t => <SelectItem key={t} value={t} className="capitalize">{t}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="col-span-2 space-y-1.5">
                <Label>Exam Name *</Label>
                <Input {...register("name")} placeholder="Mid-Term Mathematics" />
                {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
              </div>
              <div className="col-span-2 space-y-1.5">
                <Label>Course *</Label>
                <Select onValueChange={(v) => setValue("courseId", v)} defaultValue={editingExam?.courseId}>
                  <SelectTrigger><SelectValue placeholder="Select course" /></SelectTrigger>
                  <SelectContent>
                    {courses.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                  </SelectContent>
                </Select>
                {errors.courseId && <p className="text-xs text-destructive">{errors.courseId.message}</p>}
              </div>
              <div className="space-y-1.5">
                <Label>Total Marks *</Label>
                <Input {...register("totalMarks")} type="number" min="1" />
                {errors.totalMarks && <p className="text-xs text-destructive">{errors.totalMarks.message}</p>}
              </div>
              <div className="space-y-1.5">
                <Label>Passing Marks *</Label>
                <Input {...register("passingMarks")} type="number" min="0" />
              </div>
              <div className="col-span-2 space-y-1.5">
                <Label>Exam Date *</Label>
                <Input {...register("examDate")} type="date" />
                {errors.examDate && <p className="text-xs text-destructive">{errors.examDate.message}</p>}
              </div>
              <div className="col-span-2 space-y-1.5">
                <Label>Description</Label>
                <Textarea {...register("description")} placeholder="Exam instructions or notes…" rows={3} />
              </div>
              <div className="col-span-2 flex items-center gap-2">
                <input type="checkbox" id="isPublished" {...register("isPublished")} className="rounded" />
                <Label htmlFor="isPublished" className="cursor-pointer">Publish results to students</Label>
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-4 border-t border-border">
              <Button type="button" variant="outline" onClick={() => setSheetOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={saving}>
                {saving ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Saving…</> : editingExam ? "Update Exam" : "Create Exam"}
              </Button>
            </div>
          </form>
        </SheetContent>
      </Sheet>

      <AlertDialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Exam</AlertDialogTitle>
            <AlertDialogDescription>
              Delete exam <strong>{deleteTarget?.name}</strong>? This cannot be undone.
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
