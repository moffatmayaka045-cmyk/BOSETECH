/**
 * EduCore — Teacher Results Page
 * Enter and manage student marks for exams
 */

import { useState, useEffect } from "react";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import DashboardLayout from "@/components/layout/DashboardLayout";
import PageHeader from "@/components/shared/PageHeader";
import { GradeBadge } from "@/components/shared/StatusBadge";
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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/contexts/AuthContext";
import {
  examService,
  courseService,
  studentService,
  resultService,
  calculateLetterGrade,
  calculatePercentage,
} from "@/lib/firebaseService";
import type { Exam, Course, Student, Result, LetterGrade } from "@/lib/types";

interface ResultRow {
  studentId: string;
  studentName: string;
  marksObtained: number | "";
  percentage: number;
  grade: LetterGrade;
  remarks: string;
}

export default function TeacherResults() {
  const { userProfile } = useAuth();
  const [exams, setExams] = useState<Exam[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedExamId, setSelectedExamId] = useState("");
  const [rows, setRows] = useState<ResultRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [existingResults, setExistingResults] = useState<Result[]>([]);

  useEffect(() => {
    if (!userProfile) return;
    Promise.all([
      examService.getByTeacher(userProfile.uid),
      courseService.getByTeacher(userProfile.uid),
    ]).then(([e, c]) => {
      setExams(e);
      setCourses(c);
    });
  }, [userProfile]);

  const loadStudents = async (examId: string) => {
    setLoading(true);
    try {
      const exam = exams.find((e) => e.id === examId);
      if (!exam) return;

      const [students, existing] = await Promise.all([
        studentService.getByGradeSection(exam.grade, exam.section),
        resultService.getByExam(examId),
      ]);
      setExistingResults(existing);

      setRows(
        students.map((s) => {
          const ex = existing.find((r) => r.studentId === s.id);
          return {
            studentId: s.id,
            studentName: s.name,
            marksObtained: ex ? ex.marksObtained : "",
            percentage: ex ? ex.percentage : 0,
            grade: ex ? ex.grade : "F",
            remarks: ex ? ex.remarks || "" : "",
          };
        })
      );
    } catch {
      toast.error("Failed to load students");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedExamId) loadStudents(selectedExamId);
  }, [selectedExamId]);

  const updateMarks = (studentId: string, value: string) => {
    const exam = exams.find((e) => e.id === selectedExamId);
    if (!exam) return;
    const marks = value === "" ? "" : parseFloat(value);
    const pct =
      marks !== "" ? calculatePercentage(marks as number, exam.totalMarks) : 0;
    const grade =
      marks !== "" ? calculateLetterGrade(pct) : ("F" as LetterGrade);
    setRows((prev) =>
      prev.map((r) =>
        r.studentId === studentId
          ? { ...r, marksObtained: marks, percentage: pct, grade }
          : r
      )
    );
  };

  const updateRemarks = (studentId: string, remarks: string) => {
    setRows((prev) =>
      prev.map((r) => (r.studentId === studentId ? { ...r, remarks } : r))
    );
  };

  const handleSave = async () => {
    const exam = exams.find((e) => e.id === selectedExamId);
    if (!exam || rows.length === 0) return;
    setSaving(true);
    try {
      const results = rows
        .filter((r) => r.marksObtained !== "")
        .map((r) => ({
          examId: selectedExamId,
          examName: exam.name,
          studentId: r.studentId,
          studentName: r.studentName,
          courseId: exam.courseId,
          courseName: exam.courseName,
          marksObtained: r.marksObtained as number,
          totalMarks: exam.totalMarks,
          percentage: r.percentage,
          grade: r.grade,
          remarks: r.remarks,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        }));
      await resultService.saveResults(results);
      toast.success(`Results saved for ${results.length} students`);
    } catch {
      toast.error("Failed to save results");
    } finally {
      setSaving(false);
    }
  };

  const exam = exams.find((e) => e.id === selectedExamId);
  const filledCount = rows.filter((r) => r.marksObtained !== "").length;

  return (
    <DashboardLayout title="Results">
      <PageHeader
        title="Enter Exam Results"
        subtitle="Record marks for your students' exams."
        breadcrumb={["Teacher", "Results"]}
      />

      <Card className="mb-6">
        <CardContent className="pt-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Select Exam *</Label>
              <Select onValueChange={setSelectedExamId}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose an exam" />
                </SelectTrigger>
                <SelectContent>
                  {exams.map((e) => (
                    <SelectItem key={e.id} value={e.id}>
                      {e.name} — {e.courseName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {exam && (
              <div className="flex items-end gap-4 text-sm text-muted-foreground">
                <span>Total Marks: <strong className="text-foreground">{exam.totalMarks}</strong></span>
                <span>Passing: <strong className="text-foreground">{exam.passingMarks}</strong></span>
                <span>Date: <strong className="text-foreground">{exam.examDate ? new Date(exam.examDate).toLocaleDateString() : "—"}</strong></span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {rows.length > 0 && (
        <>
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm text-muted-foreground">
              {filledCount} of {rows.length} marks entered
            </p>
            <Button onClick={handleSave} disabled={saving || filledCount === 0}>
              {saving ? (
                <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Saving…</>
              ) : (
                <><Save className="w-4 h-4 mr-2" />Save Results</>
              )}
            </Button>
          </div>

          <Card>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border bg-muted/30">
                      <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">#</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">Student</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">Marks Obtained</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">Percentage</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">Grade</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">Remarks</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row, idx) => (
                      <tr key={row.studentId} className="border-b border-border/50 hover:bg-muted/10">
                        <td className="px-4 py-3 text-muted-foreground text-xs">{idx + 1}</td>
                        <td className="px-4 py-3 font-medium">{row.studentName}</td>
                        <td className="px-4 py-3">
                          <Input
                            type="number"
                            min="0"
                            max={exam?.totalMarks}
                            value={row.marksObtained}
                            onChange={(e) => updateMarks(row.studentId, e.target.value)}
                            placeholder="0"
                            className="w-24 h-7 text-sm font-mono"
                          />
                        </td>
                        <td className="px-4 py-3">
                          <span className="font-mono text-sm">
                            {row.marksObtained !== "" ? `${row.percentage}%` : "—"}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          {row.marksObtained !== "" ? (
                            <GradeBadge grade={row.grade} />
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <Input
                            value={row.remarks}
                            onChange={(e) => updateRemarks(row.studentId, e.target.value)}
                            placeholder="Optional…"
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
        </>
      )}

      {loading && (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </div>
      )}
    </DashboardLayout>
  );
}
