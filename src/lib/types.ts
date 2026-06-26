/**
 * EduCore — Type Definitions
 * All core domain models for the School Management System
 */

// ─── USER ROLES ──────────────────────────────────────────────────────────────

export type UserRole = "admin" | "teacher" | "student" | "parent";

// ─── BASE PERSON ─────────────────────────────────────────────────────────────

export interface Person {
  id: string;
  name: string;
  age?: number;
  address?: string;
  phone?: string;
  createdAt: string;
  updatedAt: string;
}

// ─── USER (extends Person) ────────────────────────────────────────────────────

export interface User extends Person {
  uid: string; // Firebase Auth UID
  email: string;
  role: UserRole;
  profilePhoto?: string;
  isActive: boolean;
}

// ─── STUDENT (extends User) ───────────────────────────────────────────────────

export interface Student extends User {
  role: "student";
  studentId: string; // e.g. STU-2024-001
  grade: string; // e.g. "Grade 10"
  section: string; // e.g. "A"
  parentId?: string; // Reference to parent user
  enrolledCourses: string[]; // Array of course IDs
  admissionDate: string;
  dateOfBirth?: string;
  gender?: "male" | "female" | "other";
  feeStatus?: "paid" | "partial" | "unpaid";
}

// ─── TEACHER (extends User) ───────────────────────────────────────────────────

export interface Teacher extends User {
  role: "teacher";
  teacherId: string; // e.g. TCH-2024-001
  subjects: string[]; // Array of subject names
  assignedCourses: string[]; // Array of course IDs
  qualification?: string;
  joinDate: string;
  department?: string;
}

// ─── ADMIN (extends User) ─────────────────────────────────────────────────────

export interface Admin extends User {
  role: "admin";
  adminId: string;
  department?: string;
}

// ─── PARENT (extends User) ────────────────────────────────────────────────────

export interface Parent extends User {
  role: "parent";
  parentId: string;
  childIds: string[]; // Array of student IDs
  occupation?: string;
  relationship?: "father" | "mother" | "guardian";
}

// ─── COURSE ───────────────────────────────────────────────────────────────────

export interface Course {
  id: string;
  courseId: string; // e.g. CRS-MATH-101
  name: string;
  description?: string;
  subject: string;
  grade: string;
  section: string;
  teacherId: string;
  teacherName: string;
  enrolledStudents: string[]; // Array of student IDs
  schedule?: CourseSchedule[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CourseSchedule {
  day: "Monday" | "Tuesday" | "Wednesday" | "Thursday" | "Friday" | "Saturday";
  startTime: string; // "08:00"
  endTime: string; // "09:00"
  room?: string;
}

// ─── CLASSROOM ────────────────────────────────────────────────────────────────

export interface Classroom {
  id: string;
  grade: string;
  section: string;
  classTeacherId?: string;
  enrolledStudents: string[];
  capacity: number;
  room?: string;
  createdAt: string;
}

// ─── ATTENDANCE ───────────────────────────────────────────────────────────────

export type AttendanceStatus = "present" | "absent" | "late" | "excused";

export interface AttendanceRecord {
  id: string;
  studentId: string;
  studentName: string;
  courseId: string;
  courseName: string;
  teacherId: string;
  date: string; // ISO date string "2024-01-15"
  status: AttendanceStatus;
  remarks?: string;
  createdAt: string;
}

export interface AttendanceSession {
  id: string;
  courseId: string;
  courseName: string;
  teacherId: string;
  date: string;
  records: AttendanceRecord[];
  createdAt: string;
}

// ─── EXAM ─────────────────────────────────────────────────────────────────────

export type ExamType =
  | "quiz"
  | "midterm"
  | "final"
  | "assignment"
  | "project"
  | "test";

export interface Exam {
  id: string;
  examId: string;
  name: string;
  type: ExamType;
  courseId: string;
  courseName: string;
  grade: string;
  section: string;
  teacherId: string;
  totalMarks: number;
  passingMarks: number;
  examDate: string;
  description?: string;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
}

// ─── RESULT ───────────────────────────────────────────────────────────────────

export interface Result {
  id: string;
  examId: string;
  examName: string;
  studentId: string;
  studentName: string;
  courseId: string;
  courseName: string;
  marksObtained: number;
  totalMarks: number;
  percentage: number;
  grade: LetterGrade;
  remarks?: string;
  createdAt: string;
  updatedAt: string;
}

export type LetterGrade = "A+" | "A" | "B+" | "B" | "C+" | "C" | "D" | "F";

// ─── FEE ──────────────────────────────────────────────────────────────────────

export type FeeType =
  | "tuition"
  | "transport"
  | "library"
  | "sports"
  | "lab"
  | "exam"
  | "other";
export type FeeStatus = "paid" | "partial" | "unpaid" | "overdue";
export type PaymentMethod =
  | "cash"
  | "bank_transfer"
  | "card"
  | "mobile_money"
  | "cheque";

export interface FeeRecord {
  id: string;
  studentId: string;
  studentName: string;
  grade: string;
  section: string;
  feeType: FeeType;
  amount: number;
  paidAmount: number;
  dueDate: string;
  paidDate?: string;
  status: FeeStatus;
  paymentMethod?: PaymentMethod;
  receiptNumber?: string;
  remarks?: string;
  academicYear: string;
  term: string;
  createdAt: string;
  updatedAt: string;
}

// ─── TIMETABLE ────────────────────────────────────────────────────────────────

export interface TimetableEntry {
  id: string;
  grade: string;
  section: string;
  day: string;
  startTime: string;
  endTime: string;
  courseId: string;
  courseName: string;
  subject: string;
  teacherId: string;
  teacherName: string;
  room?: string;
  createdAt: string;
}

// ─── NOTIFICATION ─────────────────────────────────────────────────────────────

export type NotificationType =
  | "info"
  | "warning"
  | "success"
  | "attendance"
  | "fee"
  | "result";

export interface Notification {
  id: string;
  recipientId: string;
  recipientRole: UserRole;
  title: string;
  message: string;
  type: NotificationType;
  isRead: boolean;
  createdAt: string;
}

// ─── REPORT CARD ──────────────────────────────────────────────────────────────

export interface ReportCard {
  studentId: string;
  studentName: string;
  studentPhoto?: string;
  grade: string;
  section: string;
  academicYear: string;
  term: string;
  results: Result[];
  attendance: {
    totalDays: number;
    presentDays: number;
    percentage: number;
  };
  totalMarks: number;
  obtainedMarks: number;
  percentage: number;
  overallGrade: LetterGrade;
  rank?: number;
  teacherRemarks?: string;
  principalRemarks?: string;
  generatedAt: string;
}

// ─── ACADEMIC YEAR / TERM ─────────────────────────────────────────────────────

export interface AcademicYear {
  id: string;
  year: string; // "2024-2025"
  startDate: string;
  endDate: string;
  terms: Term[];
  isCurrent: boolean;
}

export interface Term {
  id: string;
  name: string; // "Term 1", "Semester 1"
  startDate: string;
  endDate: string;
  isCurrent: boolean;
}

// ─── DASHBOARD STATS ─────────────────────────────────────────────────────────

export interface DashboardStats {
  totalStudents: number;
  totalTeachers: number;
  totalCourses: number;
  totalParents: number;
  presentToday: number;
  absentToday: number;
  feeCollected: number;
  feePending: number;
}

// ─── PAYMENT / TRANSACTION ──────────────────────────────────────────────────

export type PaymentStatus = "pending" | "completed" | "failed";

export interface PaymentRecord {
  id: string;
  studentId: string;
  studentName: string;
  amount: number;
  feeId?: string; // optional link to a FeeRecord
  status: PaymentStatus;
  method?: PaymentMethod;
  transactionId?: string;
  receiptUrl?: string;
  createdAt: string;
  updatedAt: string;
}
