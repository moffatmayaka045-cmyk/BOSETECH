/**
 * EduCore — Student Attendance Page
 * Students view their own attendance records
 */

import { useState, useEffect } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import PageHeader from "@/components/shared/PageHeader";
import DataTable, { type Column } from "@/components/shared/DataTable";
import { AttendanceBadge } from "@/components/shared/StatusBadge";
import StatCard from "@/components/shared/StatCard";
import { useAuth } from "@/contexts/AuthContext";
import { attendanceService } from "@/lib/firebaseService";
import type { AttendanceRecord } from "@/lib/types";
import { CheckCircle2, XCircle, Clock, BarChart3 } from "lucide-react";

export default function StudentAttendance() {
  const { userProfile } = useAuth();
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userProfile) return;
    attendanceService.getByStudent(userProfile.uid)
      .then(setRecords)
      .finally(() => setLoading(false));
  }, [userProfile]);

  const present = records.filter(r => r.status === "present").length;
  const absent = records.filter(r => r.status === "absent").length;
  const late = records.filter(r => r.status === "late").length;
  const rate = records.length ? Math.round((present / records.length) * 100) : 0;

  const columns: Column<AttendanceRecord>[] = [
    {
      key: "date",
      header: "Date",
      sortable: true,
      render: (r) => <span className="text-sm">{r.date ? new Date(r.date).toLocaleDateString() : "—"}</span>,
    },
    {
      key: "courseName",
      header: "Course",
      sortable: true,
      render: (r) => <span className="font-medium text-sm">{r.courseName}</span>,
    },
    {
      key: "status",
      header: "Status",
      render: (r) => <AttendanceBadge status={r.status} />,
    },
    {
      key: "remarks",
      header: "Remarks",
      render: (r) => <span className="text-xs text-muted-foreground">{r.remarks || "—"}</span>,
    },
  ];

  return (
    <DashboardLayout title="My Attendance">
      <PageHeader
        title="My Attendance"
        subtitle="Track your attendance across all courses."
        breadcrumb={["Student", "Attendance"]}
      />

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-6">
        <StatCard title="Attendance Rate" value={`${rate}%`} icon={BarChart3} accent="blue" />
        <StatCard title="Present" value={present} icon={CheckCircle2} accent="green" />
        <StatCard title="Absent" value={absent} icon={XCircle} accent="red" />
        <StatCard title="Late" value={late} icon={Clock} accent="amber" />
      </div>

      <DataTable
        data={records}
        columns={columns}
        searchKeys={["courseName", "date"]}
        searchPlaceholder="Search attendance…"
        emptyMessage="No attendance records found"
        emptySubtitle="Your attendance will appear here once teachers record it."
        loading={loading}
        rowKey={(r) => r.id}
      />
    </DashboardLayout>
  );
}
