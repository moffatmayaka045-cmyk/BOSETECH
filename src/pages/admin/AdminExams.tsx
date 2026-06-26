/**
 * EduCore — Admin Exams & Results Overview
 */

import { useState, useEffect } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import PageHeader from "@/components/shared/PageHeader";
import DataTable, { type Column } from "@/components/shared/DataTable";
import { GradeBadge } from "@/components/shared/StatusBadge";
import StatCard from "@/components/shared/StatCard";
import { BarChart3, BookMarked, TrendingUp, Award } from "lucide-react";
import { examService, resultService } from "@/lib/firebaseService";
import type { Exam, Result } from "@/lib/types";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function AdminExams() {
  const [exams, setExams] = useState<Exam[]>([]);
  const [results, setResults] = useState<Result[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [e, r] = await Promise.all([examService.getAll(), resultService.getByStudent("all").catch(() => [])]);
        setExams(e);
        // Load all results via a broader query
        const { collection, getDocs, query, orderBy } = await import("firebase/firestore");
        const { db } = await import("@/lib/firebase");
        const { COLLECTIONS } = await import("@/lib/firebaseService");
        const snap = await getDocs(query(collection(db, COLLECTIONS.RESULTS), orderBy("createdAt", "desc")));
        setResults(snap.docs.map(d => ({ id: d.id, ...d.data() }) as Result));
      } catch {
        toast.error("Failed to load exams");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const avgPercentage = results.length
    ? Math.round(results.reduce((s, r) => s + r.percentage, 0) / results.length)
    : 0;

  const examColumns: Column<Exam>[] = [
    {
      key: "examId",
      header: "Exam ID",
      render: (e) => <span className="font-mono text-xs text-muted-foreground">{e.examId}</span>,
    },
    {
      key: "name",
      header: "Exam Name",
      sortable: true,
      render: (e) => (
        <div>
          <p className="font-medium">{e.name}</p>
          <p className="text-xs text-muted-foreground capitalize">{e.type}</p>
        </div>
      ),
    },
    {
      key: "courseName",
      header: "Course",
      sortable: true,
      render: (e) => <span className="text-sm">{e.courseName}</span>,
    },
    {
      key: "grade",
      header: "Grade / Section",
      render: (e) => <span className="text-sm">{e.grade} — {e.section}</span>,
    },
    {
      key: "totalMarks",
      header: "Total Marks",
      render: (e) => <span className="font-mono text-sm">{e.totalMarks}</span>,
    },
    {
      key: "examDate",
      header: "Date",
      sortable: true,
      render: (e) => <span className="text-sm text-muted-foreground">{e.examDate ? new Date(e.examDate).toLocaleDateString() : "—"}</span>,
    },
    {
      key: "isPublished",
      header: "Published",
      render: (e) => (
        <span className={`text-xs px-2 py-0.5 rounded font-medium ${e.isPublished ? "bg-emerald-100 text-emerald-700" : "bg-gray-100 text-gray-500"}`}>
          {e.isPublished ? "Yes" : "No"}
        </span>
      ),
    },
  ];

  const resultColumns: Column<Result>[] = [
    {
      key: "studentName",
      header: "Student",
      sortable: true,
      render: (r) => <span className="font-medium text-sm">{r.studentName}</span>,
    },
    {
      key: "examName",
      header: "Exam",
      sortable: true,
      render: (r) => <span className="text-sm">{r.examName}</span>,
    },
    {
      key: "courseName",
      header: "Course",
      render: (r) => <span className="text-sm">{r.courseName}</span>,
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
      render: (r) => <span className="font-mono text-sm">{r.percentage}%</span>,
    },
    {
      key: "grade",
      header: "Grade",
      render: (r) => <GradeBadge grade={r.grade} />,
    },
  ];

  return (
    <DashboardLayout title="Exams & Results">
      <PageHeader
        title="Exams & Results"
        subtitle="Overview of all exams and student results across the school."
        breadcrumb={["Admin", "Exams & Results"]}
      />

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-6">
        <StatCard title="Total Exams" value={exams.length} icon={BookMarked} accent="blue" />
        <StatCard title="Total Results" value={results.length} icon={BarChart3} accent="green" />
        <StatCard title="Average Score" value={`${avgPercentage}%`} icon={TrendingUp} accent="amber" />
        <StatCard title="Published Exams" value={exams.filter(e => e.isPublished).length} icon={Award} accent="purple" />
      </div>

      <Tabs defaultValue="exams">
        <TabsList className="mb-4">
          <TabsTrigger value="exams">Exams ({exams.length})</TabsTrigger>
          <TabsTrigger value="results">Results ({results.length})</TabsTrigger>
        </TabsList>
        <TabsContent value="exams">
          <DataTable
            data={exams}
            columns={examColumns}
            searchKeys={["name", "courseName", "grade"]}
            searchPlaceholder="Search exams…"
            emptyMessage="No exams found"
            emptySubtitle="Teachers create exams from their dashboard."
            loading={loading}
            rowKey={(e) => e.id}
          />
        </TabsContent>
        <TabsContent value="results">
          <DataTable
            data={results}
            columns={resultColumns}
            searchKeys={["studentName", "examName", "courseName"]}
            searchPlaceholder="Search results…"
            emptyMessage="No results found"
            loading={loading}
            rowKey={(r) => r.id}
          />
        </TabsContent>
      </Tabs>
    </DashboardLayout>
  );
}
