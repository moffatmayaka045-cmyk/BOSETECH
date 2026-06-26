/**
 * EduCore — Parent Child Progress Page
 * Detailed view of each child's academic performance
 */

import { useState, useEffect } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import PageHeader from "@/components/shared/PageHeader";
import { useAuth } from "@/contexts/AuthContext";
import {
  studentService,
  attendanceService,
  resultService,
} from "@/lib/firebaseService";
import type { Student, AttendanceRecord, Result, Parent } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { GradeBadge, AttendanceBadge } from "@/components/shared/StatusBadge";
import { Progress } from "@/components/ui/progress";

interface ChildData {
  student: Student;
  attendance: AttendanceRecord[];
  results: Result[];
}

export default function ParentChildProgress() {
  const { userProfile } = useAuth();
  const [childrenData, setChildrenData] = useState<ChildData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userProfile) return;
    const parent = userProfile as unknown as Parent;
    const load = async () => {
      if (!parent.childIds?.length) { setLoading(false); return; }
      const data: ChildData[] = [];
      for (const childId of parent.childIds) {
        const [student, att, res] = await Promise.all([
          studentService.getById(childId),
          attendanceService.getByStudent(childId),
          resultService.getByStudent(childId),
        ]);
        if (student) data.push({ student, attendance: att, results: res });
      }
      setChildrenData(data);
      setLoading(false);
    };
    load();
  }, [userProfile]);

  if (loading) {
    return (
      <DashboardLayout title="Child Progress">
        <div className="space-y-4">
          {[1,2].map(i => <div key={i} className="h-64 bg-muted animate-pulse rounded-lg" />)}
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Child Progress">
      <PageHeader
        title="Children's Progress"
        subtitle="Detailed academic performance for each of your children."
        breadcrumb={["Parent", "Child Progress"]}
      />

      {childrenData.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            No children linked. Contact admin to link your children.
          </CardContent>
        </Card>
      ) : (
        <Tabs defaultValue={childrenData[0]?.student.id}>
          <TabsList className="mb-4">
            {childrenData.map(({ student }) => (
              <TabsTrigger key={student.id} value={student.id}>{student.name}</TabsTrigger>
            ))}
          </TabsList>

          {childrenData.map(({ student, attendance, results }) => {
            const present = attendance.filter(a => a.status === "present").length;
            const attRate = attendance.length ? Math.round(present / attendance.length * 100) : 0;
            const avgScore = results.length
              ? Math.round(results.reduce((s, r) => s + r.percentage, 0) / results.length)
              : 0;

            return (
              <TabsContent key={student.id} value={student.id}>
                {/* Student Info */}
                <Card className="mb-4">
                  <CardContent className="pt-4">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      <div><p className="text-xs text-muted-foreground">Student ID</p><p className="font-mono font-medium">{student.studentId}</p></div>
                      <div><p className="text-xs text-muted-foreground">Grade / Section</p><p className="font-medium">{student.grade} — {student.section}</p></div>
                      <div><p className="text-xs text-muted-foreground">Attendance Rate</p><p className="font-medium">{attRate}%</p></div>
                      <div><p className="text-xs text-muted-foreground">Average Score</p><p className="font-medium">{avgScore}%</p></div>
                    </div>
                  </CardContent>
                </Card>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Attendance */}
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm font-display">Attendance Records</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="mb-3">
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-muted-foreground">Attendance Rate</span>
                          <span className="font-medium">{attRate}%</span>
                        </div>
                        <Progress value={attRate} className="h-2" />
                      </div>
                      {attendance.length === 0 ? (
                        <p className="text-xs text-muted-foreground">No records yet</p>
                      ) : (
                        <div className="space-y-1.5 max-h-48 overflow-y-auto">
                          {attendance.slice(0, 20).map(r => (
                            <div key={r.id} className="flex items-center justify-between text-xs py-1 border-b border-border/40 last:border-0">
                              <span>{r.date ? new Date(r.date).toLocaleDateString() : "—"} · {r.courseName}</span>
                              <AttendanceBadge status={r.status} />
                            </div>
                          ))}
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* Results */}
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm font-display">Exam Results</CardTitle>
                    </CardHeader>
                    <CardContent>
                      {results.length === 0 ? (
                        <p className="text-xs text-muted-foreground">No results yet</p>
                      ) : (
                        <div className="space-y-2 max-h-56 overflow-y-auto">
                          {results.map(r => (
                            <div key={r.id} className="p-2.5 rounded-md bg-muted/30 border border-border/50">
                              <div className="flex items-center justify-between mb-1">
                                <p className="text-xs font-medium">{r.examName}</p>
                                <GradeBadge grade={r.grade} />
                              </div>
                              <p className="text-xs text-muted-foreground">{r.courseName}</p>
                              <div className="flex items-center gap-2 mt-1.5">
                                <Progress value={r.percentage} className="h-1.5 flex-1" />
                                <span className="font-mono text-xs">{r.percentage}%</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>
            );
          })}
        </Tabs>
      )}
    </DashboardLayout>
  );
}
