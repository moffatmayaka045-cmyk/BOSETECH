/**
 * EduCore — Admin Reports Page
 * Generate report cards and attendance reports
 */

import { useState, useEffect } from "react";
import { Loader2, Download, FileText, BarChart3, ClipboardList } from "lucide-react";
import { toast } from "sonner";
import DashboardLayout from "@/components/layout/DashboardLayout";
import PageHeader from "@/components/shared/PageHeader";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { GradeBadge, AttendanceBadge } from "@/components/shared/StatusBadge";
import { Progress } from "@/components/ui/progress";
import {
  studentService,
  resultService,
  attendanceService,
  courseService,
} from "@/lib/firebaseService";
import type { Student, Result, AttendanceRecord, Course } from "@/lib/types";

const GRADES = [
  "Grade 1","Grade 2","Grade 3","Grade 4","Grade 5",
  "Grade 6","Grade 7","Grade 8","Grade 9","Grade 10",
  "Grade 11","Grade 12",
];
const SECTIONS = ["A","B","C","D","E"];

interface ReportCardData {
  student: Student;
  results: Result[];
  attendance: AttendanceRecord[];
  avgScore: number;
  attRate: number;
}

export default function AdminReports() {
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedGrade, setSelectedGrade] = useState("");
  const [selectedSection, setSelectedSection] = useState("");
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [reportData, setReportData] = useState<ReportCardData | null>(null);
  const [classReport, setClassReport] = useState<ReportCardData[]>([]);
  const [generating, setGenerating] = useState(false);
  const [academicYear, setAcademicYear] = useState("2024-2025");
  const [term, setTerm] = useState("Term 1");

  useEffect(() => {
    studentService.getAll().then(setStudents);
  }, []);

  const filteredStudents = students.filter(
    s => (!selectedGrade || s.grade === selectedGrade) &&
         (!selectedSection || s.section === selectedSection)
  );

  const generateStudentReport = async () => {
    if (!selectedStudentId) { toast.error("Select a student"); return; }
    setGenerating(true);
    try {
      const student = students.find(s => s.id === selectedStudentId);
      if (!student) return;
      const [results, attendance] = await Promise.all([
        resultService.getByStudent(selectedStudentId),
        attendanceService.getByStudent(selectedStudentId),
      ]);
      const avgScore = results.length
        ? Math.round(results.reduce((s, r) => s + r.percentage, 0) / results.length)
        : 0;
      const attRate = attendance.length
        ? Math.round(attendance.filter(a => a.status === "present").length / attendance.length * 100)
        : 0;
      setReportData({ student, results, attendance, avgScore, attRate });
    } catch {
      toast.error("Failed to generate report");
    } finally {
      setGenerating(false);
    }
  };

  const generateClassReport = async () => {
    if (!selectedGrade || !selectedSection) { toast.error("Select grade and section"); return; }
    setGenerating(true);
    try {
      const classStudents = filteredStudents;
      const data: ReportCardData[] = [];
      for (const student of classStudents) {
        const [results, attendance] = await Promise.all([
          resultService.getByStudent(student.id),
          attendanceService.getByStudent(student.id),
        ]);
        const avgScore = results.length
          ? Math.round(results.reduce((s, r) => s + r.percentage, 0) / results.length)
          : 0;
        const attRate = attendance.length
          ? Math.round(attendance.filter(a => a.status === "present").length / attendance.length * 100)
          : 0;
        data.push({ student, results, attendance, avgScore, attRate });
      }
      setClassReport(data);
      toast.success(`Report generated for ${data.length} students`);
    } catch {
      toast.error("Failed to generate class report");
    } finally {
      setGenerating(false);
    }
  };

  const printReport = () => {
    window.print();
  };

  const downloadJson = (payload: object, filename: string) => {
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  };

  const downloadReport = () => {
    if (!reportData) return;
    downloadJson(
      {
        student: reportData.student,
        results: reportData.results,
        attendance: reportData.attendance,
        summary: {
          avgScore: reportData.avgScore,
          attendanceRate: reportData.attRate,
        },
      },
      `${reportData.student.studentId}-report.json`
    );
  };

  const downloadClassReport = () => {
    downloadJson(
      {
        grade: selectedGrade,
        section: selectedSection,
        academicYear,
        term,
        students: classReport,
      },
      `${selectedGrade}-${selectedSection}-class-report.json`
    );
  };

  const getOverallGrade = (avg: number): string => {
    if (avg >= 90) return "A+";
    if (avg >= 80) return "A";
    if (avg >= 70) return "B";
    if (avg >= 60) return "C";
    if (avg >= 50) return "D";
    return "F";
  };

  return (
    <DashboardLayout title="Reports">
      <PageHeader
        title="Reports & Report Cards"
        subtitle="Generate individual and class-wide academic reports."
        breadcrumb={["Admin", "Reports"]}
      />

      <Tabs defaultValue="individual">
        <TabsList className="mb-6">
          <TabsTrigger value="individual">
            <FileText className="w-4 h-4 mr-1.5" />
            Individual Report Card
          </TabsTrigger>
          <TabsTrigger value="class">
            <BarChart3 className="w-4 h-4 mr-1.5" />
            Class Report
          </TabsTrigger>
        </TabsList>

        {/* Individual Report Card */}
        <TabsContent value="individual">
          <Card className="mb-6">
            <CardContent className="pt-5">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div className="space-y-1.5">
                  <Label>Grade</Label>
                  <Select onValueChange={setSelectedGrade}>
                    <SelectTrigger><SelectValue placeholder="Filter by grade" /></SelectTrigger>
                    <SelectContent>{GRADES.map(g => <SelectItem key={g} value={g}>{g}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Section</Label>
                  <Select onValueChange={setSelectedSection}>
                    <SelectTrigger><SelectValue placeholder="Filter by section" /></SelectTrigger>
                    <SelectContent>{SECTIONS.map(s => <SelectItem key={s} value={s}>Section {s}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Student *</Label>
                  <Select onValueChange={setSelectedStudentId}>
                    <SelectTrigger><SelectValue placeholder="Select student" /></SelectTrigger>
                    <SelectContent>
                      {filteredStudents.map(s => (
                        <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-end">
                  <Button onClick={generateStudentReport} disabled={generating} className="w-full">
                    {generating ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Generating…</> : "Generate Report"}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {reportData && (
            <div className="print:block">
              <div className="flex flex-wrap justify-end gap-3 mb-4 print:hidden">
                <Button variant="outline" onClick={printReport}>
                  <Download className="w-4 h-4 mr-2" />
                  Print / Save as PDF
                </Button>
                <Button variant="outline" onClick={downloadReport}>
                  <ClipboardList className="w-4 h-4 mr-2" />
                  Download JSON
                </Button>
              </div>

              {/* Report Card */}
              <Card className="max-w-3xl mx-auto">
                <CardContent className="p-8">
                  {/* Header */}
                  <div className="text-center border-b border-border pb-6 mb-6">
                    <h1 className="text-2xl font-display font-bold text-primary">EduCore School</h1>
                    <p className="text-muted-foreground text-sm mt-1">Official Academic Report Card</p>
                    <p className="text-sm font-medium mt-2">{academicYear} · {term}</p>
                  </div>

                  {/* Student Info */}
                  <div className="grid grid-cols-2 gap-6 mb-6 p-4 bg-muted/30 rounded-lg">
                    <div className="space-y-1">
                      <div className="flex gap-2 text-sm"><span className="text-muted-foreground w-28">Student Name:</span><span className="font-medium">{reportData.student.name}</span></div>
                      <div className="flex gap-2 text-sm"><span className="text-muted-foreground w-28">Student ID:</span><span className="font-mono">{reportData.student.studentId}</span></div>
                      <div className="flex gap-2 text-sm"><span className="text-muted-foreground w-28">Grade:</span><span className="font-medium">{reportData.student.grade}</span></div>
                    </div>
                    <div className="space-y-1">
                      <div className="flex gap-2 text-sm"><span className="text-muted-foreground w-28">Section:</span><span className="font-medium">{reportData.student.section}</span></div>
                      <div className="flex gap-2 text-sm"><span className="text-muted-foreground w-28">Avg Score:</span><span className="font-mono font-bold">{reportData.avgScore}%</span></div>
                      <div className="flex gap-2 text-sm"><span className="text-muted-foreground w-28">Attendance:</span><span className="font-mono font-bold">{reportData.attRate}%</span></div>
                    </div>
                  </div>

                  {/* Results Table */}
                  <h3 className="font-semibold text-sm mb-3">Academic Results</h3>
                  {reportData.results.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No results recorded.</p>
                  ) : (
                    <table className="w-full text-sm mb-6 border border-border rounded-lg overflow-hidden">
                      <thead>
                        <tr className="bg-muted/50">
                          <th className="px-3 py-2 text-left text-xs font-semibold text-muted-foreground">Exam</th>
                          <th className="px-3 py-2 text-left text-xs font-semibold text-muted-foreground">Course</th>
                          <th className="px-3 py-2 text-right text-xs font-semibold text-muted-foreground">Marks</th>
                          <th className="px-3 py-2 text-right text-xs font-semibold text-muted-foreground">%</th>
                          <th className="px-3 py-2 text-center text-xs font-semibold text-muted-foreground">Grade</th>
                        </tr>
                      </thead>
                      <tbody>
                        {reportData.results.map(r => (
                          <tr key={r.id} className="border-t border-border">
                            <td className="px-3 py-2">{r.examName}</td>
                            <td className="px-3 py-2 text-muted-foreground">{r.courseName}</td>
                            <td className="px-3 py-2 text-right font-mono">{r.marksObtained}/{r.totalMarks}</td>
                            <td className="px-3 py-2 text-right font-mono">{r.percentage}%</td>
                            <td className="px-3 py-2 text-center"><GradeBadge grade={r.grade} /></td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr className="border-t border-border bg-muted/30">
                          <td colSpan={3} className="px-3 py-2 text-right text-xs font-semibold">Overall Average</td>
                          <td className="px-3 py-2 text-right font-mono font-bold">{reportData.avgScore}%</td>
                          <td className="px-3 py-2 text-center">
                            <span className="text-xs font-bold px-2 py-0.5 bg-primary text-primary-foreground rounded">
                              {getOverallGrade(reportData.avgScore)}
                            </span>
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  )}

                  {/* Attendance Summary */}
                  <h3 className="font-semibold text-sm mb-3">Attendance Summary</h3>
                  <div className="grid grid-cols-4 gap-3 text-center mb-6">
                    {[
                      { label: "Total", value: reportData.attendance.length, color: "text-foreground" },
                      { label: "Present", value: reportData.attendance.filter(a => a.status === "present").length, color: "text-emerald-600" },
                      { label: "Absent", value: reportData.attendance.filter(a => a.status === "absent").length, color: "text-red-500" },
                      { label: "Late", value: reportData.attendance.filter(a => a.status === "late").length, color: "text-amber-600" },
                    ].map(item => (
                      <div key={item.label} className="p-3 rounded-lg bg-muted/30 border border-border/50">
                        <p className={`text-xl font-bold font-mono ${item.color}`}>{item.value}</p>
                        <p className="text-xs text-muted-foreground">{item.label}</p>
                      </div>
                    ))}
                  </div>

                  {/* Footer */}
                  <div className="border-t border-border pt-4 text-center text-xs text-muted-foreground">
                    <p>Generated on {new Date().toLocaleDateString()} · EduCore School Management System</p>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </TabsContent>

        {/* Class Report */}
        <TabsContent value="class">
          <Card className="mb-6">
            <CardContent className="pt-5">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div className="space-y-1.5">
                  <Label>Grade *</Label>
                  <Select onValueChange={setSelectedGrade}>
                    <SelectTrigger><SelectValue placeholder="Select grade" /></SelectTrigger>
                    <SelectContent>{GRADES.map(g => <SelectItem key={g} value={g}>{g}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Section *</Label>
                  <Select onValueChange={setSelectedSection}>
                    <SelectTrigger><SelectValue placeholder="Select section" /></SelectTrigger>
                    <SelectContent>{SECTIONS.map(s => <SelectItem key={s} value={s}>Section {s}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Academic Year</Label>
                  <Input value={academicYear} onChange={e => setAcademicYear(e.target.value)} placeholder="2024-2025" />
                </div>
                <div className="flex items-end">
                  <Button onClick={generateClassReport} disabled={generating} className="w-full">
                    {generating ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Generating…</> : "Generate Class Report"}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {classReport.length > 0 && (
            <>
              <div className="flex flex-wrap justify-end gap-3 mb-4">
                <Button variant="outline" onClick={printReport}>
                  <Download className="w-4 h-4 mr-2" />
                  Print / Save as PDF
                </Button>
                <Button variant="outline" onClick={downloadClassReport}>
                  <ClipboardList className="w-4 h-4 mr-2" />
                  Download JSON
                </Button>
              </div>
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base font-display">
                    Class Report — {selectedGrade} Section {selectedSection} · {academicYear}
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-border bg-muted/30">
                          <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">#</th>
                          <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">Student</th>
                          <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">Student ID</th>
                          <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">Exams</th>
                          <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">Avg Score</th>
                          <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">Attendance</th>
                          <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">Grade</th>
                        </tr>
                      </thead>
                      <tbody>
                        {classReport
                          .sort((a, b) => b.avgScore - a.avgScore)
                          .map((row, idx) => (
                          <tr key={row.student.id} className="border-b border-border/50 hover:bg-muted/10">
                            <td className="px-4 py-3 text-muted-foreground text-xs">{idx + 1}</td>
                            <td className="px-4 py-3 font-medium">{row.student.name}</td>
                            <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{row.student.studentId}</td>
                            <td className="px-4 py-3 font-mono text-sm">{row.results.length}</td>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-2">
                                <Progress value={row.avgScore} className="h-1.5 w-16" />
                                <span className="font-mono text-xs">{row.avgScore}%</span>
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-2">
                                <Progress value={row.attRate} className="h-1.5 w-16" />
                                <span className="font-mono text-xs">{row.attRate}%</span>
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <span className="text-xs font-bold px-2 py-0.5 bg-primary/10 text-primary rounded">
                                {getOverallGrade(row.avgScore)}
                              </span>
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
        </TabsContent>
      </Tabs>
    </DashboardLayout>
  );
}
