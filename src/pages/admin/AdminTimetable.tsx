/**
 * EduCore — Admin Timetable Page
 * Manage school timetable entries
 */

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Pencil, Trash2, Loader2, Calendar } from "lucide-react";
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
import { timetableService, courseService, teacherService } from "@/lib/firebaseService";
import type { TimetableEntry, Course, Teacher } from "@/lib/types";

const DAYS = ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
const GRADES = ["Grade 1","Grade 2","Grade 3","Grade 4","Grade 5","Grade 6","Grade 7","Grade 8","Grade 9","Grade 10","Grade 11","Grade 12"];
const SECTIONS = ["A","B","C","D","E"];

const ttSchema = z.object({
  grade: z.string().min(1, "Grade required"),
  section: z.string().min(1, "Section required"),
  day: z.string().min(1, "Day required"),
  startTime: z.string().min(1, "Start time required"),
  endTime: z.string().min(1, "End time required"),
  courseId: z.string().min(1, "Course required"),
  room: z.string().optional(),
});

type TTForm = z.infer<typeof ttSchema>;

export default function AdminTimetable() {
  const [entries, setEntries] = useState<TimetableEntry[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<TimetableEntry | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TimetableEntry | null>(null);
  const [saving, setSaving] = useState(false);

  const { register, handleSubmit, reset, setValue, formState: { errors } } =
    useForm<TTForm>({ resolver: zodResolver(ttSchema) });

  const load = async () => {
    setLoading(true);
    try {
      const [e, c] = await Promise.all([timetableService.getAll(), courseService.getAll()]);
      setEntries(e);
      setCourses(c);
    } catch {
      toast.error("Failed to load timetable");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const openCreate = () => {
    setEditingEntry(null);
    reset({ grade: "", section: "", day: "", startTime: "", endTime: "", courseId: "", room: "" });
    setSheetOpen(true);
  };

  const openEdit = (entry: TimetableEntry) => {
    setEditingEntry(entry);
    reset({
      grade: entry.grade,
      section: entry.section,
      day: entry.day,
      startTime: entry.startTime,
      endTime: entry.endTime,
      courseId: entry.courseId,
      room: entry.room || "",
    });
    setSheetOpen(true);
  };

  const onSubmit = async (data: TTForm) => {
    setSaving(true);
    const course = courses.find(c => c.id === data.courseId);
    try {
      const payload = {
        ...data,
        courseName: course?.name || "",
        subject: course?.subject || "",
        teacherId: course?.teacherId || "",
        teacherName: course?.teacherName || "",
      };
      if (editingEntry) {
        await timetableService.update(editingEntry.id, payload);
        toast.success("Timetable entry updated");
      } else {
        await timetableService.create(payload);
        toast.success("Timetable entry created");
      }
      setSheetOpen(false);
      load();
    } catch (err: any) {
      toast.error(err?.message || "Failed to save entry");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await timetableService.delete(deleteTarget.id);
      toast.success("Entry deleted");
      setDeleteTarget(null);
      load();
    } catch {
      toast.error("Failed to delete entry");
    }
  };

  const columns: Column<TimetableEntry>[] = [
    {
      key: "grade",
      header: "Class",
      sortable: true,
      render: (e) => <span className="text-sm">{e.grade} — {e.section}</span>,
    },
    {
      key: "day",
      header: "Day",
      sortable: true,
      render: (e) => <span className="text-sm font-medium">{e.day}</span>,
    },
    {
      key: "startTime",
      header: "Time",
      render: (e) => (
        <span className="font-mono text-sm">{e.startTime} – {e.endTime}</span>
      ),
    },
    {
      key: "courseName",
      header: "Course / Subject",
      sortable: true,
      render: (e) => (
        <div>
          <p className="font-medium text-sm">{e.courseName}</p>
          <p className="text-xs text-muted-foreground">{e.subject}</p>
        </div>
      ),
    },
    {
      key: "teacherName",
      header: "Teacher",
      sortable: true,
      render: (e) => <span className="text-sm">{e.teacherName || "—"}</span>,
    },
    {
      key: "room",
      header: "Room",
      render: (e) => <span className="text-sm text-muted-foreground">{e.room || "—"}</span>,
    },
  ];

  return (
    <DashboardLayout title="Timetable">
      <PageHeader
        title="Timetable Management"
        subtitle="Schedule classes, assign rooms, and manage the school timetable."
        breadcrumb={["Admin", "Timetable"]}
        actions={
          <Button onClick={openCreate} size="sm">
            <Plus className="w-4 h-4 mr-1.5" /> Add Entry
          </Button>
        }
      />

      <DataTable
        data={entries}
        columns={columns}
        searchKeys={["grade", "day", "courseName", "teacherName"]}
        searchPlaceholder="Search timetable…"
        emptyMessage="No timetable entries found"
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
            <SheetTitle className="font-display">{editingEntry ? "Edit Timetable Entry" : "Add Timetable Entry"}</SheetTitle>
            <SheetDescription>Schedule a class period in the timetable.</SheetDescription>
          </SheetHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Grade *</Label>
                <Select onValueChange={(v) => setValue("grade", v)} defaultValue={editingEntry?.grade}>
                  <SelectTrigger><SelectValue placeholder="Select grade" /></SelectTrigger>
                  <SelectContent>{GRADES.map(g => <SelectItem key={g} value={g}>{g}</SelectItem>)}</SelectContent>
                </Select>
                {errors.grade && <p className="text-xs text-destructive">{errors.grade.message}</p>}
              </div>
              <div className="space-y-1.5">
                <Label>Section *</Label>
                <Select onValueChange={(v) => setValue("section", v)} defaultValue={editingEntry?.section}>
                  <SelectTrigger><SelectValue placeholder="Select section" /></SelectTrigger>
                  <SelectContent>{SECTIONS.map(s => <SelectItem key={s} value={s}>Section {s}</SelectItem>)}</SelectContent>
                </Select>
                {errors.section && <p className="text-xs text-destructive">{errors.section.message}</p>}
              </div>
              <div className="col-span-2 space-y-1.5">
                <Label>Day *</Label>
                <Select onValueChange={(v) => setValue("day", v)} defaultValue={editingEntry?.day}>
                  <SelectTrigger><SelectValue placeholder="Select day" /></SelectTrigger>
                  <SelectContent>{DAYS.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
                </Select>
                {errors.day && <p className="text-xs text-destructive">{errors.day.message}</p>}
              </div>
              <div className="space-y-1.5">
                <Label>Start Time *</Label>
                <Input {...register("startTime")} type="time" />
                {errors.startTime && <p className="text-xs text-destructive">{errors.startTime.message}</p>}
              </div>
              <div className="space-y-1.5">
                <Label>End Time *</Label>
                <Input {...register("endTime")} type="time" />
                {errors.endTime && <p className="text-xs text-destructive">{errors.endTime.message}</p>}
              </div>
              <div className="col-span-2 space-y-1.5">
                <Label>Course *</Label>
                <Select onValueChange={(v) => setValue("courseId", v)} defaultValue={editingEntry?.courseId}>
                  <SelectTrigger><SelectValue placeholder="Select course" /></SelectTrigger>
                  <SelectContent>
                    {courses.map(c => (
                      <SelectItem key={c.id} value={c.id}>{c.name} ({c.grade} {c.section})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.courseId && <p className="text-xs text-destructive">{errors.courseId.message}</p>}
              </div>
              <div className="col-span-2 space-y-1.5">
                <Label>Room / Location</Label>
                <Input {...register("room")} placeholder="Room 101" />
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-4 border-t border-border">
              <Button type="button" variant="outline" onClick={() => setSheetOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={saving}>
                {saving ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Saving…</> : editingEntry ? "Update Entry" : "Add Entry"}
              </Button>
            </div>
          </form>
        </SheetContent>
      </Sheet>

      <AlertDialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Timetable Entry</AlertDialogTitle>
            <AlertDialogDescription>
              Delete this timetable entry for <strong>{deleteTarget?.courseName}</strong>?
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
