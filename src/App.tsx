import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import ErrorBoundary from "@/components/ErrorBoundary";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { AuthProvider } from "@/contexts/AuthContext";
import ProtectedRoute from "@/components/ProtectedRoute";

import Login from "@/pages/Login";
import NotFound from "@/pages/NotFound";
import DashboardRedirect from "@/pages/DashboardRedirect";

import AdminDashboard from "@/pages/admin/AdminDashboard";
import AdminStudents from "@/pages/admin/AdminStudents";
import AdminTeachers from "@/pages/admin/AdminTeachers";
import AdminCourses from "@/pages/admin/AdminCourses";
import AdminFees from "@/pages/admin/AdminFees";
import AdminTimetable from "@/pages/admin/AdminTimetable";
import AdminAttendance from "@/pages/admin/AdminAttendance";
import AdminExams from "@/pages/admin/AdminExams";
import AdminParents from "@/pages/admin/AdminParents";
import AdminReports from "@/pages/admin/AdminReports";
import AdminUsers from "@/pages/admin/AdminUsers";

import TeacherDashboard from "@/pages/teacher/TeacherDashboard";
import TeacherAttendance from "@/pages/teacher/TeacherAttendance";
import TeacherExams from "@/pages/teacher/TeacherExams";
import TeacherResults from "@/pages/teacher/TeacherResults";
import TeacherTimetable from "@/pages/teacher/TeacherTimetable";

import StudentDashboard from "@/pages/student/StudentDashboard";
import StudentTimetable from "@/pages/student/StudentTimetable";
import StudentAttendance from "@/pages/student/StudentAttendance";
import StudentMarks from "@/pages/student/StudentMarks";
import StudentFees from "@/pages/student/StudentFees";

import ParentDashboard from "@/pages/parent/ParentDashboard";
import ParentChildProgress from "@/pages/parent/ParentChildProgress";
import ParentFees from "@/pages/parent/ParentFees";
import Profile from "@/pages/Profile";

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <AuthProvider>
          <TooltipProvider>
            <Toaster richColors position="top-right" />
            <BrowserRouter>
              <Routes>
                {/* Public */}
                <Route path="/" element={<Login />} />
                <Route path="/login" element={<Login />} />
                <Route path="/dashboard" element={<DashboardRedirect />} />

                {/* Admin */}
                <Route path="/admin" element={<ProtectedRoute allowedRoles={["admin"]}><AdminDashboard /></ProtectedRoute>} />
                <Route path="/admin/students" element={<ProtectedRoute allowedRoles={["admin"]}><AdminStudents /></ProtectedRoute>} />
                <Route path="/admin/teachers" element={<ProtectedRoute allowedRoles={["admin"]}><AdminTeachers /></ProtectedRoute>} />
                <Route path="/admin/courses" element={<ProtectedRoute allowedRoles={["admin"]}><AdminCourses /></ProtectedRoute>} />
                <Route path="/admin/fees" element={<ProtectedRoute allowedRoles={["admin"]}><AdminFees /></ProtectedRoute>} />
                <Route path="/admin/timetable" element={<ProtectedRoute allowedRoles={["admin"]}><AdminTimetable /></ProtectedRoute>} />
                <Route path="/admin/attendance" element={<ProtectedRoute allowedRoles={["admin"]}><AdminAttendance /></ProtectedRoute>} />
                <Route path="/admin/exams" element={<ProtectedRoute allowedRoles={["admin"]}><AdminExams /></ProtectedRoute>} />
                <Route path="/admin/parents" element={<ProtectedRoute allowedRoles={["admin"]}><AdminParents /></ProtectedRoute>} />
                <Route path="/admin/users" element={<ProtectedRoute allowedRoles={["admin"]}><AdminUsers /></ProtectedRoute>} />
                <Route path="/admin/reports" element={<ProtectedRoute allowedRoles={["admin"]}><AdminReports /></ProtectedRoute>} />

                {/* Teacher */}
                <Route path="/teacher" element={<ProtectedRoute allowedRoles={["teacher"]}><TeacherDashboard /></ProtectedRoute>} />
                <Route path="/teacher/attendance" element={<ProtectedRoute allowedRoles={["teacher"]}><TeacherAttendance /></ProtectedRoute>} />
                <Route path="/teacher/exams" element={<ProtectedRoute allowedRoles={["teacher"]}><TeacherExams /></ProtectedRoute>} />
                <Route path="/teacher/results" element={<ProtectedRoute allowedRoles={["teacher"]}><TeacherResults /></ProtectedRoute>} />
                <Route path="/teacher/timetable" element={<ProtectedRoute allowedRoles={["teacher"]}><TeacherTimetable /></ProtectedRoute>} />

                {/* Student */}
                <Route path="/student" element={<ProtectedRoute allowedRoles={["student"]}><StudentDashboard /></ProtectedRoute>} />
                <Route path="/student/timetable" element={<ProtectedRoute allowedRoles={["student"]}><StudentTimetable /></ProtectedRoute>} />
                <Route path="/student/attendance" element={<ProtectedRoute allowedRoles={["student"]}><StudentAttendance /></ProtectedRoute>} />
                <Route path="/student/marks" element={<ProtectedRoute allowedRoles={["student"]}><StudentMarks /></ProtectedRoute>} />
                <Route path="/student/fees" element={<ProtectedRoute allowedRoles={["student"]}><StudentFees /></ProtectedRoute>} />

                {/* Parent */}
                <Route path="/parent" element={<ProtectedRoute allowedRoles={["parent"]}><ParentDashboard /></ProtectedRoute>} />
                <Route path="/parent/progress" element={<ProtectedRoute allowedRoles={["parent"]}><ParentChildProgress /></ProtectedRoute>} />
                <Route path="/parent/fees" element={<ProtectedRoute allowedRoles={["parent"]}><ParentFees /></ProtectedRoute>} />

                <Route path="/profile" element={<ProtectedRoute allowedRoles={["admin","teacher","student","parent"]}><Profile /></ProtectedRoute>} />

                <Route path="*" element={<NotFound />} />
              </Routes>
            </BrowserRouter>
          </TooltipProvider>
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
