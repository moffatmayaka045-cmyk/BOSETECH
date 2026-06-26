/**
 * EduCore — Teacher Dashboard
 */

import { useState, useEffect } from "react";
import { BookOpen, Users, ClipboardList, BarChart3 } from "lucide-react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import PageHeader from "@/components/shared/PageHeader";
import StatCard from "@/components/shared/StatCard";
import { useAuth } from "@/contexts/AuthContext";
import { courseService, examService, attendanceService } from "@/lib/firebaseService";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AttendanceBadge } from "@/components/shared/StatusBadge";
import type { Course, Exam, AttendanceRecord } from "@/lib/types";

export default function TeacherDashboard() {
  const { userProfile } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [recentAttendance, setRecentAttendance] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userProfile) return;
    const load = async () => {
      try {
        const [c, e] = await Promise.all([
          courseService.getByTeacher(userProfile.uid),
          examService.getByTeacher(userProfile.uid),
        ]);
        setCourses(c);
        setExams(e);
        if (c.length > 0) {
          const att = await attendanceService.getByCourse(c[0].id);
          setRecentAttendance(att.slice(0, 10));
        }
      } catch {
        // silent
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [userProfile]);

  const totalStudents = courses.reduce((s, c) => s + (c.enrolledStudents?.length ?? 0), 0);

  return (
    <DashboardLayout title="Teacher Dashboard">
      <PageHeader
        title="Teacher Dashboard"
        subtitle={`Welcome back, ${userProfile?.name || "Teacher"}. Here's your teaching overview.`}
        breadcrumb={["Teacher", "Dashboard"]}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard title="My Courses" value={loading ? "—" : courses.length} icon={BookOpen} accent="blue" />
        <StatCard title="Total Students" value={loading ? "—" : totalStudents} icon={Users} accent="green" />
        <StatCard title="Exams Created" value={loading ? "—" : exams.length} icon={BarChart3} accent="amber" />
        <StatCard title="Attendance Sessions" value={loading ? "—" : recentAttendance.length} icon={ClipboardList} accent="purple" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-display">My Courses</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-2">
                {[1,2,3].map(i => <div key={i} className="h-12 bg-muted animate-pulse rounded" />)}
              </div>
            ) : courses.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6">No courses assigned yet.</p>
            ) : (
              <div className="space-y-2">
                {courses.map(course => (
                  <div key={course.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/30 border border-border/50">
                    <div>
                      <p className="text-sm font-medium">{course.name}</p>
                      <p className="text-xs text-muted-foreground">{course.grade} — {course.section} · {course.subject}</p>
                    </div>
                    <span className="text-xs font-mono bg-blue-50 text-blue-700 px-2 py-1 rounded">
                      {course.enrolledStudents?.length ?? 0} students
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-display">Recent Attendance</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-2">
                {[1,2,3].map(i => <div key={i} className="h-10 bg-muted animate-pulse rounded" />)}
              </div>
            ) : recentAttendance.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6">No attendance recorded yet.</p>
            ) : (
              <div className="space-y-2">
                {recentAttendance.map(record => (
                  <div key={record.id} className="flex items-center justify-between py-2 border-b border-border/50 last:border-0">
                    <div>
                      <p className="text-sm font-medium">{record.studentName}</p>
                      <p className="text-xs text-muted-foreground">{record.date} · {record.courseName}</p>
                    </div>
                    <AttendanceBadge status={record.status} />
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
