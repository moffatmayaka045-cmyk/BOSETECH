/**
 * EduCore — Parent Dashboard
 * Overview of all children's progress
 */

import { useState, useEffect } from "react";
import { Users, BarChart3, DollarSign, ClipboardList } from "lucide-react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import PageHeader from "@/components/shared/PageHeader";
import StatCard from "@/components/shared/StatCard";
import { useAuth } from "@/contexts/AuthContext";
import {
  studentService,
  attendanceService,
  resultService,
  feeService,
} from "@/lib/firebaseService";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { GradeBadge, FeeBadge, AttendanceBadge } from "@/components/shared/StatusBadge";
import type { Student, AttendanceRecord, Result, FeeRecord, Parent } from "@/lib/types";

interface ChildData {
  student: Student;
  attendance: AttendanceRecord[];
  results: Result[];
  fees: FeeRecord[];
}

export default function ParentDashboard() {
  const { userProfile } = useAuth();
  const [childrenData, setChildrenData] = useState<ChildData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userProfile) return;
    const parent = userProfile as unknown as Parent;
    const load = async () => {
      try {
        if (!parent.childIds || parent.childIds.length === 0) {
          setLoading(false);
          return;
        }
        const data: ChildData[] = [];
        for (const childId of parent.childIds) {
          const [student, att, res, fee] = await Promise.all([
            studentService.getById(childId),
            attendanceService.getByStudent(childId),
            resultService.getByStudent(childId),
            feeService.getByStudent(childId),
          ]);
          if (student) {
            data.push({ student, attendance: att, results: res, fees: fee });
          }
        }
        setChildrenData(data);
      } catch {
        // silent
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [userProfile]);

  const totalPendingFees = childrenData.reduce(
    (s, c) => s + c.fees.filter(f => f.status !== "paid").length,
    0
  );

  return (
    <DashboardLayout title="Parent Dashboard">
      <PageHeader
        title="Parent Dashboard"
        subtitle={`Welcome, ${userProfile?.name || "Parent"}. Monitor your children's academic progress.`}
        breadcrumb={["Parent", "Dashboard"]}
      />

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-6">
        <StatCard title="Children" value={childrenData.length} icon={Users} accent="blue" />
        <StatCard
          title="Avg Attendance"
          value={loading ? "—" : (() => {
            const allAtt = childrenData.flatMap(c => c.attendance);
            if (!allAtt.length) return "0%";
            const pct = Math.round(allAtt.filter(a => a.status === "present").length / allAtt.length * 100);
            return `${pct}%`;
          })()}
          icon={ClipboardList}
          accent="green"
        />
        <StatCard
          title="Avg Score"
          value={loading ? "—" : (() => {
            const allRes = childrenData.flatMap(c => c.results);
            if (!allRes.length) return "0%";
            return `${Math.round(allRes.reduce((s, r) => s + r.percentage, 0) / allRes.length)}%`;
          })()}
          icon={BarChart3}
          accent="amber"
        />
        <StatCard title="Pending Fees" value={loading ? "—" : totalPendingFees} icon={DollarSign} accent="red" />
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1,2].map(i => <div key={i} className="h-48 bg-muted animate-pulse rounded-lg" />)}
        </div>
      ) : childrenData.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Users className="w-10 h-10 mx-auto mb-3 text-muted-foreground opacity-30" />
            <p className="text-sm text-muted-foreground">No children linked to your account.</p>
            <p className="text-xs text-muted-foreground mt-1">Contact the school admin to link your children.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {childrenData.map(({ student, attendance, results, fees }) => {
            const attRate = attendance.length
              ? Math.round(attendance.filter(a => a.status === "present").length / attendance.length * 100)
              : 0;
            const avgScore = results.length
              ? Math.round(results.reduce((s, r) => s + r.percentage, 0) / results.length)
              : 0;
            const pendingFees = fees.filter(f => f.status !== "paid");

            return (
              <Card key={student.id}>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-base font-display">{student.name}</CardTitle>
                      <p className="text-xs text-muted-foreground mt-0.5">{student.grade} — Section {student.section} · ID: {student.studentId}</p>
                    </div>
                    <div className="flex items-center gap-3 text-sm">
                      <div className="text-center">
                        <p className="font-mono font-bold text-lg">{attRate}%</p>
                        <p className="text-xs text-muted-foreground">Attendance</p>
                      </div>
                      <div className="text-center">
                        <p className="font-mono font-bold text-lg">{avgScore}%</p>
                        <p className="text-xs text-muted-foreground">Avg Score</p>
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Recent Results */}
                    <div>
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Recent Results</p>
                      {results.length === 0 ? (
                        <p className="text-xs text-muted-foreground">No results yet</p>
                      ) : (
                        <div className="space-y-1.5">
                          {results.slice(0, 4).map(r => (
                            <div key={r.id} className="flex items-center justify-between text-sm">
                              <span className="truncate text-xs">{r.examName} — {r.courseName}</span>
                              <div className="flex items-center gap-1.5 ml-2 shrink-0">
                                <span className="font-mono text-xs">{r.percentage}%</span>
                                <GradeBadge grade={r.grade} />
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Pending Fees */}
                    <div>
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Pending Fees</p>
                      {pendingFees.length === 0 ? (
                        <p className="text-xs text-emerald-600 font-medium">All fees are paid ✓</p>
                      ) : (
                        <div className="space-y-1.5">
                          {pendingFees.slice(0, 4).map(f => (
                            <div key={f.id} className="flex items-center justify-between text-sm">
                              <span className="text-xs capitalize">{f.feeType} — {f.term}</span>
                              <div className="flex items-center gap-1.5 ml-2 shrink-0">
                                <span className="font-mono text-xs">${f.amount - f.paidAmount}</span>
                                <FeeBadge status={f.status} />
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </DashboardLayout>
  );
}
