/**
 * EduCore — Student Marks Page
 * Students view their exam results and grades
 */

import { useState, useEffect } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import PageHeader from "@/components/shared/PageHeader";
import DataTable, { type Column } from "@/components/shared/DataTable";
import { GradeBadge } from "@/components/shared/StatusBadge";
import StatCard from "@/components/shared/StatCard";
import { useAuth } from "@/contexts/AuthContext";
import { resultService } from "@/lib/firebaseService";
import type { Result } from "@/lib/types";
import { BarChart3, TrendingUp, Award, BookMarked } from "lucide-react";
import { Progress } from "@/components/ui/progress";

export default function StudentMarks() {
  const { userProfile } = useAuth();
  const [results, setResults] = useState<Result[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userProfile) return;
    resultService.getByStudent(userProfile.uid)
      .then(setResults)
      .finally(() => setLoading(false));
  }, [userProfile]);

  const avgPct = results.length
    ? Math.round(results.reduce((s, r) => s + r.percentage, 0) / results.length)
    : 0;
  const highest = results.length ? Math.max(...results.map(r => r.percentage)) : 0;
  const passed = results.filter(r => r.percentage >= 40).length;

  const columns: Column<Result>[] = [
    {
      key: "examName",
      header: "Exam",
      sortable: true,
      render: (r) => (
        <div>
          <p className="font-medium text-sm">{r.examName}</p>
          <p className="text-xs text-muted-foreground capitalize">{r.courseName}</p>
        </div>
      ),
    },
    {
      key: "marksObtained",
      header: "Marks",
      render: (r) => <span className="font-mono text-sm">{r.marksObtained} / {r.totalMarks}</span>,
    },
    {
      key: "percentage",
      header: "Percentage",
      sortable: true,
      render: (r) => (
        <div className="flex items-center gap-2 min-w-[120px]">
          <Progress value={r.percentage} className="h-1.5 flex-1" />
          <span className="font-mono text-xs w-10 text-right">{r.percentage}%</span>
        </div>
      ),
    },
    {
      key: "grade",
      header: "Grade",
      render: (r) => <GradeBadge grade={r.grade} />,
    },
    {
      key: "remarks",
      header: "Remarks",
      render: (r) => <span className="text-xs text-muted-foreground">{r.remarks || "—"}</span>,
    },
  ];

  return (
    <DashboardLayout title="My Marks">
      <PageHeader
        title="My Marks & Results"
        subtitle="View your exam results and academic performance."
        breadcrumb={["Student", "Marks"]}
      />

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-6">
        <StatCard title="Total Exams" value={results.length} icon={BookMarked} accent="blue" />
        <StatCard title="Average Score" value={`${avgPct}%`} icon={BarChart3} accent="green" />
        <StatCard title="Highest Score" value={`${highest}%`} icon={TrendingUp} accent="amber" />
        <StatCard title="Passed" value={passed} icon={Award} accent="purple" />
      </div>

      <DataTable
        data={results}
        columns={columns}
        searchKeys={["examName", "courseName"]}
        searchPlaceholder="Search results…"
        emptyMessage="No results available"
        emptySubtitle="Your exam results will appear here once published by teachers."
        loading={loading}
        rowKey={(r) => r.id}
      />
    </DashboardLayout>
  );
}
