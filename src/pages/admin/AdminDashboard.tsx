/**
 * EduCore — Admin Dashboard
 * Overview stats, recent activity, quick actions
 */

import { useState, useEffect } from "react";
import {
  GraduationCap,
  Users,
  BookOpen,
  DollarSign,
  UserCheck,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { collection, getDocs, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { COLLECTIONS } from "@/lib/firebaseService";
import DashboardLayout from "@/components/layout/DashboardLayout";
import StatCard from "@/components/shared/StatCard";
import PageHeader from "@/components/shared/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface Stats {
  totalStudents: number;
  totalTeachers: number;
  totalCourses: number;
  totalParents: number;
  feePaid: number;
  feeUnpaid: number;
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<Stats>({
    totalStudents: 0,
    totalTeachers: 0,
    totalCourses: 0,
    totalParents: 0,
    feePaid: 0,
    feeUnpaid: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [students, teachers, courses, parents, fees] = await Promise.all([
          getDocs(collection(db, COLLECTIONS.STUDENTS)),
          getDocs(collection(db, COLLECTIONS.TEACHERS)),
          getDocs(collection(db, COLLECTIONS.COURSES)),
          getDocs(collection(db, COLLECTIONS.PARENTS)),
          getDocs(collection(db, COLLECTIONS.FEES)),
        ]);

        let feePaid = 0;
        let feeUnpaid = 0;
        fees.docs.forEach((d) => {
          const data = d.data();
          if (data.status === "paid") feePaid += data.amount || 0;
          else feeUnpaid += (data.amount || 0) - (data.paidAmount || 0);
        });

        setStats({
          totalStudents: students.size,
          totalTeachers: teachers.size,
          totalCourses: courses.size,
          totalParents: parents.size,
          feePaid,
          feeUnpaid,
        });
      } catch (err) {
        console.error("Failed to load stats:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(amount);

  return (
    <DashboardLayout title="Admin Dashboard">
      <PageHeader
        title="Dashboard Overview"
        subtitle="Welcome back. Here's what's happening at your school today."
        breadcrumb={["Admin", "Dashboard"]}
      />

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 mb-6">
        <StatCard
          title="Total Students"
          value={loading ? "—" : stats.totalStudents}
          subtitle="Enrolled students"
          icon={GraduationCap}
          accent="blue"
        />
        <StatCard
          title="Total Teachers"
          value={loading ? "—" : stats.totalTeachers}
          subtitle="Active faculty"
          icon={Users}
          accent="green"
        />
        <StatCard
          title="Active Courses"
          value={loading ? "—" : stats.totalCourses}
          subtitle="This semester"
          icon={BookOpen}
          accent="amber"
        />
        <StatCard
          title="Parents Registered"
          value={loading ? "—" : stats.totalParents}
          subtitle="Guardian accounts"
          icon={UserCheck}
          accent="purple"
        />
        <StatCard
          title="Fees Collected"
          value={loading ? "—" : formatCurrency(stats.feePaid)}
          subtitle="Total received"
          icon={DollarSign}
          accent="green"
        />
        <StatCard
          title="Fees Outstanding"
          value={loading ? "—" : formatCurrency(stats.feeUnpaid)}
          subtitle="Pending collection"
          icon={AlertCircle}
          accent="red"
        />
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-display">
              Quick Actions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-3">
              {[
                {
                  label: "Add Student",
                  href: "/admin/students",
                  color: "bg-blue-50 text-blue-700 hover:bg-blue-100",
                  icon: GraduationCap,
                },
                {
                  label: "Add Teacher",
                  href: "/admin/teachers",
                  color: "bg-emerald-50 text-emerald-700 hover:bg-emerald-100",
                  icon: Users,
                },
                {
                  label: "Create Course",
                  href: "/admin/courses",
                  color: "bg-amber-50 text-amber-700 hover:bg-amber-100",
                  icon: BookOpen,
                },
                {
                  label: "Manage Fees",
                  href: "/admin/fees",
                  color: "bg-purple-50 text-purple-700 hover:bg-purple-100",
                  icon: DollarSign,
                },
              ].map((action) => {
                const Icon = action.icon;
                return (
                  <a
                    key={action.href}
                    href={action.href}
                    className={`flex items-center gap-3 p-3 rounded-lg transition-colors duration-150 ${action.color}`}
                  >
                    <Icon className="w-4 h-4 flex-shrink-0" />
                    <span className="text-sm font-medium">{action.label}</span>
                  </a>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-display">
              System Overview
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {[
                {
                  label: "Student Enrollment",
                  value: stats.totalStudents,
                  icon: GraduationCap,
                  color: "text-blue-600",
                },
                {
                  label: "Teaching Staff",
                  value: stats.totalTeachers,
                  icon: Users,
                  color: "text-emerald-600",
                },
                {
                  label: "Courses Running",
                  value: stats.totalCourses,
                  icon: BookOpen,
                  color: "text-amber-600",
                },
                {
                  label: "Parent Accounts",
                  value: stats.totalParents,
                  icon: UserCheck,
                  color: "text-purple-600",
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.label}
                    className="flex items-center justify-between py-1.5 border-b border-border/50 last:border-0"
                  >
                    <div className="flex items-center gap-2.5">
                      <Icon className={`w-4 h-4 ${item.color}`} />
                      <span className="text-sm text-foreground">
                        {item.label}
                      </span>
                    </div>
                    <span className="text-sm font-semibold font-mono text-foreground">
                      {loading ? "—" : item.value}
                    </span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
