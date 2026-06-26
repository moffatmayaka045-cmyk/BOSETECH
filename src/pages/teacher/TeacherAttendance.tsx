/**
 * EduCore — Teacher Attendance Page
 * Record attendance for a class on a given date
 */

import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Loader2, CheckCircle2, XCircle, Clock, FileCheck } from "lucide-react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import PageHeader from "@/components/shared/PageHeader";
import { AttendanceBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/contexts/AuthContext";
import {
  courseService,
  studentService,
  attendanceService,
} from "@/lib/firebaseService";
import type { Course, Student, AttendanceStatus } from "@/lib/types";

interface AttendanceRow {
  studentId: string;
  studentName: string;
  status: AttendanceStatus;
  remarks: string;
}

export default function TeacherAttendance() {
  const { userProfile } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [rows, setRows] = useState<AttendanceRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [existingRecords, setExistingRecords] = useState<string[]>([]);

  useEffect(() => {
    if (!userProfile) return;
    courseService.getByTeacher(userProfile.uid).then(setCourses);
  }, [userProfile]);

  const loadStudents = async () => {
    if (!selectedCourseId || !date) return;
    setLoading(true);
    try {
      const course = courses.find((c) => c.id === selectedCourseId);
      if (!course) return;

      // Check if attendance already recorded for this date
      const existing = await attendanceService.getByDate(selectedCourseId, date);
      setExistingRecords(existing.map((r) => r.studentId));

      // Load enrolled students
      const allStudents = await studentService.getByGradeSection(
        course.grade,
        course.section
      );

      if (existing.length > 0) {
        // Pre-fill with existing records
        setRows(
          existing.map((r) => ({
            studentId: r.studentId,
            studentName: r.studentName,
            status: r.status,
            remarks: r.remarks || "",
          }))
        );
      } else {
        setRows(
          allStudents.map((s) => ({
            studentId: s.id,
            studentName: s.name,
            status: "present" as AttendanceStatus,
            remarks: "",
          }))
        );
      }
    } catch {
      toast.error("Failed to load students");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedCourseId && date) loadStudents();
  }, [selectedCourseId, date]);

  const setStatus = (studentId: string, status: AttendanceStatus) => {
    setRows((prev) =>
      prev.map((r) => (r.studentId === studentId ? { ...r, status } : r))
    );
  };

  const setRemarks = (studentId: string, remarks: string) => {
    setRows((prev) =>
      prev.map((r) => (r.studentId === studentId ? { ...r, remarks } : r))
    );
  };

  const markAll = (status: AttendanceStatus) => {
    setRows((prev) => prev.map((r) => ({ ...r, status })));
  };

  const handleSave = async () => {
    if (!selectedCourseId || !date || rows.length === 0) {
      toast.error("Please select a course and date first");
      return;
    }
    setSaving(true);
    const course = courses.find((c) => c.id === selectedCourseId);
    try {
      const records = rows.map((r) => ({
        studentId: r.studentId,
        studentName: r.studentName,
        courseId: selectedCourseId,
        courseName: course?.name || "",
        teacherId: userProfile?.uid || "",
        date,
        status: r.status,
        remarks: r.remarks,
        createdAt: new Date().toISOString(),
      }));
      await attendanceService.saveSession(records);
      toast.success(`Attendance saved for ${rows.length} students`);
    } catch {
      toast.error("Failed to save attendance");
    } finally {
      setSaving(false);
    }
  };

  const presentCount = rows.filter((r) => r.status === "present").length;
  const absentCount = rows.filter((r) => r.status === "absent").length;
  const lateCount = rows.filter((r) => r.status === "late").length;

  return (
    <DashboardLayout title="Attendance">
      <PageHeader
        title="Record Attendance"
        subtitle="Mark student attendance for your classes."
        breadcrumb={["Teacher", "Attendance"]}
      />

      {/* Controls */}
      <Card className="mb-6">
        <CardContent className="pt-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label>Select Course *</Label>
              <Select onValueChange={setSelectedCourseId}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose a course" />
                </SelectTrigger>
                <SelectContent>
                  {courses.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name} ({c.grade} {c.section})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Date *</Label>
              <Input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
            <div className="flex items-end">
              <Button
                variant="outline"
                onClick={loadStudents}
                disabled={!selectedCourseId || loading}
                className="w-full"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  "Load Students"
                )}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Attendance sheet */}
      {rows.length > 0 && (
        <>
          {/* Summary + bulk actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-4 text-sm">
              <span className="flex items-center gap-1.5 text-emerald-600">
                <CheckCircle2 className="w-4 h-4" />
                {presentCount} Present
              </span>
              <span className="flex items-center gap-1.5 text-red-500">
                <XCircle className="w-4 h-4" />
                {absentCount} Absent
              </span>
              <span className="flex items-center gap-1.5 text-amber-600">
                <Clock className="w-4 h-4" />
                {lateCount} Late
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Mark all:</span>
              <Button
                size="sm"
                variant="outline"
                className="h-7 text-xs"
                onClick={() => markAll("present")}
              >
                Present
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="h-7 text-xs"
                onClick={() => markAll("absent")}
              >
                Absent
              </Button>
            </div>
          </div>

          <Card>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border bg-muted/30">
                      <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                        #
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                        Student Name
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                        Status
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                        Remarks
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row, idx) => (
                      <tr
                        key={row.studentId}
                        className="border-b border-border/50 hover:bg-muted/10"
                      >
                        <td className="px-4 py-3 text-muted-foreground text-xs">
                          {idx + 1}
                        </td>
                        <td className="px-4 py-3 font-medium">{row.studentName}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5">
                            {(
                              [
                                "present",
                                "absent",
                                "late",
                                "excused",
                              ] as AttendanceStatus[]
                            ).map((s) => (
                              <button
                                key={s}
                                onClick={() => setStatus(row.studentId, s)}
                                className={`px-2.5 py-1 rounded text-xs font-medium transition-all duration-100 ${
                                  row.status === s
                                    ? s === "present"
                                      ? "bg-emerald-500 text-white"
                                      : s === "absent"
                                      ? "bg-red-500 text-white"
                                      : s === "late"
                                      ? "bg-amber-500 text-white"
                                      : "bg-blue-500 text-white"
                                    : "bg-muted text-muted-foreground hover:bg-muted/70"
                                }`}
                              >
                                {s.charAt(0).toUpperCase() + s.slice(1)}
                              </button>
                            ))}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <Input
                            value={row.remarks}
                            onChange={(e) =>
                              setRemarks(row.studentId, e.target.value)
                            }
                            placeholder="Optional remarks…"
                            className="h-7 text-xs"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-end mt-4">
            <Button onClick={handleSave} disabled={saving}>
              {saving ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Saving…
                </>
              ) : (
                <>
                  <FileCheck className="w-4 h-4 mr-2" />
                  Save Attendance
                </>
              )}
            </Button>
          </div>
        </>
      )}

      {!loading && rows.length === 0 && selectedCourseId && (
        <div className="text-center py-12 text-muted-foreground">
          <ClipboardList className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p className="text-sm">No students found for this class.</p>
          <p className="text-xs mt-1">
            Students must be enrolled in the same grade and section as this
            course.
          </p>
        </div>
      )}
    </DashboardLayout>
  );
}

function ClipboardList({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <rect width="8" height="4" x="8" y="2" rx="1" ry="1" />
      <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
      <path d="M12 11h4" />
      <path d="M12 16h4" />
      <path d="M8 11h.01" />
      <path d="M8 16h.01" />
    </svg>
  );
}
