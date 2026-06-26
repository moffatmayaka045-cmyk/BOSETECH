/**
 * EduCore — Admin Attendance Overview Page
 * View all attendance records across all courses
 */

import { useState, useEffect } from "react";
import { collection, getDocs, query, orderBy } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { COLLECTIONS } from "@/lib/firebaseService";
import DashboardLayout from "@/components/layout/DashboardLayout";
import PageHeader from "@/components/shared/PageHeader";
import DataTable, { type Column } from "@/components/shared/DataTable";
import { AttendanceBadge } from "@/components/shared/StatusBadge";
import StatCard from "@/components/shared/StatCard";
import { ClipboardList, UserCheck, UserX, Clock } from "lucide-react";
import type { AttendanceRecord } from "@/lib/types";

export default function AdminAttendance() {
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const snap = await getDocs(
          query(collection(db, COLLECTIONS.ATTENDANCE), orderBy("date", "desc"))
        );
        setRecords(snap.docs.map(d => ({ id: d.id, ...d.data() }) as AttendanceRecord));
      } catch {
        // silent
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const present = records.filter(r => r.status === "present").length;
  const absent = records.filter(r => r.status === "absent").length;
  const late = records.filter(r => r.status === "late").length;

  const columns: Column<AttendanceRecord>[] = [
    {
      key: "date",
      header: "Date",
      sortable: true,
      render: (r) => <span className="text-sm">{r.date ? new Date(r.date).toLocaleDateString() : "—"}</span>,
    },
    {
      key: "studentName",
      header: "Student",
      sortable: true,
      render: (r) => <span className="font-medium text-sm">{r.studentName}</span>,
    },
    {
      key: "courseName",
      header: "Course",
      sortable: true,
      render: (r) => <span className="text-sm">{r.courseName}</span>,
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
    <DashboardLayout title="Attendance">
      <PageHeader
        title="Attendance Overview"
        subtitle="View all attendance records across all courses and classes."
        breadcrumb={["Admin", "Attendance"]}
      />

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-6">
        <StatCard title="Total Records" value={records.length} icon={ClipboardList} accent="blue" />
        <StatCard title="Present" value={present} icon={UserCheck} accent="green" />
        <StatCard title="Absent" value={absent} icon={UserX} accent="red" />
        <StatCard title="Late" value={late} icon={Clock} accent="amber" />
      </div>

      <DataTable
        data={records}
        columns={columns}
        searchKeys={["studentName", "courseName", "date"]}
        searchPlaceholder="Search attendance records…"
        emptyMessage="No attendance records found"
        emptySubtitle="Teachers record attendance from their dashboard."
        loading={loading}
        rowKey={(r) => r.id}
      />
    </DashboardLayout>
  );
}
