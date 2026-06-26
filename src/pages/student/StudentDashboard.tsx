/**
 * EduCore — Student Dashboard
 */

import { useState, useEffect } from "react";
import { BookOpen, ClipboardList, BarChart3, DollarSign } from "lucide-react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import PageHeader from "@/components/shared/PageHeader";
import StatCard from "@/components/shared/StatCard";
import { useAuth } from "@/contexts/AuthContext";
import {
  attendanceService,
  resultService,
  feeService,
  timetableService,
} from "@/lib/firebaseService";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AttendanceBadge, GradeBadge, FeeBadge } from "@/components/shared/StatusBadge";
import type { AttendanceRecord, Result, FeeRecord, TimetableEntry, Student } from "@/lib/types";

export default function StudentDashboard() {
  const { userProfile } = useAuth();
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [results, setResults] = useState<Result[]>([]);
  const [fees, setFees] = useState<FeeRecord[]>([]);
  const [timetable, setTimetable] = useState<TimetableEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userProfile) return;
    const load = async () => {
      try {
        const [att, res, fee] = await Promise.all([
          attendanceService.getByStudent(userProfile.uid),
          resultService.getByStudent(userProfile.uid),
          feeService.getByStudent(userProfile.uid),
        ]);
        setAttendance(att);
        setResults(res);
        setFees(fee);
        // Load timetable based on student's grade/section
        const studentProfile = userProfile as unknown as Student;
        if (studentProfile.grade && studentProfile.section) {
          const tt = await timetableService.getByGradeSection(
            studentProfile.grade,
            studentProfile.section
          );
          setTimetable(tt);
        }
      } catch {
        // silent
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [userProfile]);

  const presentCount = attendance.filter(a => a.status === "present").length;
  const attendancePct = attendance.length
    ? Math.round((presentCount / attendance.length) * 100)
    : 0;
  const avgScore = results.length
    ? Math.round(results.reduce((s, r) => s + r.percentage, 0) / results.length)
    : 0;
  const pendingFees = fees.filter(f => f.status !== "paid").length;

  const today = new Date().toLocaleDateString("en-US", { weekday: "long" });
  const todayClasses = timetable
    .filter(e => e.day === today)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  return (
    <DashboardLayout title="My Dashboard">
      <PageHeader
        title="My Dashboard"
        subtitle={`Welcome back, ${userProfile?.name || "Student"}. Here's your academic overview.`}
        breadcrumb={["Student", "Dashboard"]}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard title="Attendance Rate" value={loading ? "—" : `${attendancePct}%`} icon={ClipboardList} accent="green" />
        <StatCard title="Average Score" value={loading ? "—" : `${avgScore}%`} icon={BarChart3} accent="blue" />
        <StatCard title="Total Results" value={loading ? "—" : results.length} icon={BookOpen} accent="amber" />
        <StatCard title="Pending Fees" value={loading ? "—" : pendingFees} icon={DollarSign} accent="red" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Today's classes */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-display">Today's Classes ({today})</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-2">{[1,2,3].map(i => <div key={i} className="h-12 bg-muted animate-pulse rounded" />)}</div>
            ) : todayClasses.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6">No classes scheduled for today.</p>
            ) : (
              <div className="space-y-2">
                {todayClasses.map(entry => (
                  <div key={entry.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/30 border border-border/50">
                    <div>
                      <p className="text-sm font-medium">{entry.courseName}</p>
                      <p className="text-xs text-muted-foreground">{entry.teacherName} · {entry.room || "—"}</p>
                    </div>
                    <span className="font-mono text-xs text-muted-foreground">{entry.startTime}–{entry.endTime}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent results */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-display">Recent Results</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-2">{[1,2,3].map(i => <div key={i} className="h-10 bg-muted animate-pulse rounded" />)}</div>
            ) : results.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6">No results available yet.</p>
            ) : (
              <div className="space-y-2">
                {results.slice(0, 6).map(r => (
                  <div key={r.id} className="flex items-center justify-between py-2 border-b border-border/50 last:border-0">
                    <div>
                      <p className="text-sm font-medium">{r.examName}</p>
                      <p className="text-xs text-muted-foreground">{r.courseName}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs">{r.marksObtained}/{r.totalMarks}</span>
                      <GradeBadge grade={r.grade} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
