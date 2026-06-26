/**
 * EduCore — Firebase Service Layer
 * All Firestore CRUD operations for the School Management System
 */

import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  Timestamp,
  writeBatch,
  serverTimestamp,
} from "firebase/firestore";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updatePassword,
  sendPasswordResetEmail,
} from "firebase/auth";
import { db, auth, secondaryAuth } from "./firebase";
import type {
  Student,
  Teacher,
  Admin,
  Parent,
  Course,
  AttendanceRecord,
  Exam,
  Result,
  FeeRecord,
  TimetableEntry,
  User,
  UserRole,
  Classroom,
} from "./types";

const randomPassword = () =>
  Math.random().toString(36).slice(-8) +
  "@" +
  Math.random().toString(36).slice(-4);

const createSystemUser = async (email: string, password: string) => {
  const cred = await createUserWithEmailAndPassword(secondaryAuth, email, password);
  return cred.user.uid;
};

// ─── COLLECTION NAMES ────────────────────────────────────────────────────────

export const COLLECTIONS = {
  USERS: "users",
  STUDENTS: "students",
  TEACHERS: "teachers",
  ADMINS: "admins",
  PARENTS: "parents",
  COURSES: "courses",
  CLASSROOMS: "classrooms",
  ATTENDANCE: "attendance",
  EXAMS: "exams",
  RESULTS: "results",
  FEES: "fees",
  PAYMENTS: "payments",
  TIMETABLE: "timetable",
  NOTIFICATIONS: "notifications",
} as const;

// ─── HELPERS ─────────────────────────────────────────────────────────────────

const now = () => new Date().toISOString();

// ─── AUTH SERVICES ───────────────────────────────────────────────────────────

export const authService = {
  async login(email: string, password: string) {
    return signInWithEmailAndPassword(auth, email, password);
  },

  async logout() {
    return signOut(auth);
  },

  async resetPassword(email: string) {
    return sendPasswordResetEmail(auth, email);
  },

  async changePassword(newPassword: string) {
    if (!auth.currentUser) throw new Error("Not authenticated");
    return updatePassword(auth.currentUser, newPassword);
  },

  async getUserProfile(uid: string): Promise<User | null> {
    const docRef = doc(db, COLLECTIONS.USERS, uid);
    const snap = await getDoc(docRef);
    if (!snap.exists()) return null;
    return snap.data() as User;
  },
};

// ─── STUDENT SERVICES ────────────────────────────────────────────────────────

export type ParentCreateInput = Omit<Parent, "id" | "uid" | "createdAt" | "updatedAt"> & {
  password?: string;
};

export const studentService = {
  async create(
    data: Omit<Student, "id" | "uid" | "createdAt" | "updatedAt">,
    password: string,
    parent?: ParentCreateInput
  ): Promise<Student> {
    let parentId: string | undefined;

    if (parent) {
      const parentPassword = parent.password || randomPassword();
      parentId = await createSystemUser(parent.email, parentPassword);
      const parentRecord: Parent = {
        ...parent,
        id: parentId,
        uid: parentId,
        role: "parent",
        createdAt: now(),
        updatedAt: now(),
      };
      await setDoc(doc(db, COLLECTIONS.USERS, parentId), parentRecord);
      await setDoc(doc(db, COLLECTIONS.PARENTS, parentId), parentRecord);
    }

    const cred = await createSystemUser(data.email, password);
    const uid = cred;
    const student: Student = {
      ...data,
      id: uid,
      uid,
      parentId: parentId ?? data.parentId,
      createdAt: now(),
      updatedAt: now(),
    };
    await setDoc(doc(db, COLLECTIONS.USERS, uid), student);
    await setDoc(doc(db, COLLECTIONS.STUDENTS, uid), student);
    return student;
  },

  async getAll(): Promise<Student[]> {
    const snap = await getDocs(
      query(
        collection(db, COLLECTIONS.STUDENTS),
        orderBy("createdAt", "desc")
      )
    );
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Student);
  },

  async getById(id: string): Promise<Student | null> {
    const snap = await getDoc(doc(db, COLLECTIONS.STUDENTS, id));
    if (!snap.exists()) return null;
    return { id: snap.id, ...snap.data() } as Student;
  },

  async getByGradeSection(
    grade: string,
    section: string
  ): Promise<Student[]> {
    const snap = await getDocs(
      query(
        collection(db, COLLECTIONS.STUDENTS),
        where("grade", "==", grade),
        where("section", "==", section)
      )
    );
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Student);
  },

  async update(id: string, data: Partial<Student>): Promise<void> {
    await updateDoc(doc(db, COLLECTIONS.STUDENTS, id), {
      ...data,
      updatedAt: now(),
    });
    await updateDoc(doc(db, COLLECTIONS.USERS, id), {
      ...data,
      updatedAt: now(),
    });
  },

  async delete(id: string): Promise<void> {
    await deleteDoc(doc(db, COLLECTIONS.STUDENTS, id));
    await deleteDoc(doc(db, COLLECTIONS.USERS, id));
  },
};

// ─── TEACHER SERVICES ────────────────────────────────────────────────────────

export const teacherService = {
  async create(
    data: Omit<Teacher, "id" | "uid" | "createdAt" | "updatedAt">,
    password: string
  ): Promise<Teacher> {
    const uid = await createSystemUser(data.email, password);
    const teacher: Teacher = {
      ...data,
      id: uid,
      uid,
      createdAt: now(),
      updatedAt: now(),
    };
    await setDoc(doc(db, COLLECTIONS.USERS, uid), teacher);
    await setDoc(doc(db, COLLECTIONS.TEACHERS, uid), teacher);
    return teacher;
  },

  async getAll(): Promise<Teacher[]> {
    const snap = await getDocs(
      query(
        collection(db, COLLECTIONS.TEACHERS),
        orderBy("createdAt", "desc")
      )
    );
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Teacher);
  },

  async getById(id: string): Promise<Teacher | null> {
    const snap = await getDoc(doc(db, COLLECTIONS.TEACHERS, id));
    if (!snap.exists()) return null;
    return { id: snap.id, ...snap.data() } as Teacher;
  },

  async update(id: string, data: Partial<Teacher>): Promise<void> {
    await updateDoc(doc(db, COLLECTIONS.TEACHERS, id), {
      ...data,
      updatedAt: now(),
    });
    await updateDoc(doc(db, COLLECTIONS.USERS, id), {
      ...data,
      updatedAt: now(),
    });
  },

  async delete(id: string): Promise<void> {
    await deleteDoc(doc(db, COLLECTIONS.TEACHERS, id));
    await deleteDoc(doc(db, COLLECTIONS.USERS, id));
  },
};

// ─── PARENT SERVICES ─────────────────────────────────────────────────────────

export const parentService = {
  async create(
    data: Omit<Parent, "id" | "uid" | "createdAt" | "updatedAt">,
    password: string
  ): Promise<Parent> {
    const uid = await createSystemUser(data.email, password);
    const parent: Parent = {
      ...data,
      id: uid,
      uid,
      createdAt: now(),
      updatedAt: now(),
    };
    await setDoc(doc(db, COLLECTIONS.USERS, uid), parent);
    await setDoc(doc(db, COLLECTIONS.PARENTS, uid), parent);
    return parent;
  },

  async getAll(): Promise<Parent[]> {
    const snap = await getDocs(collection(db, COLLECTIONS.PARENTS));
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Parent);
  },

  async getById(id: string): Promise<Parent | null> {
    const snap = await getDoc(doc(db, COLLECTIONS.PARENTS, id));
    if (!snap.exists()) return null;
    return { id: snap.id, ...snap.data() } as Parent;
  },

  async update(id: string, data: Partial<Parent>): Promise<void> {
    await updateDoc(doc(db, COLLECTIONS.PARENTS, id), {
      ...data,
      updatedAt: now(),
    });
    await updateDoc(doc(db, COLLECTIONS.USERS, id), {
      ...data,
      updatedAt: now(),
    });
  },

  async delete(id: string): Promise<void> {
    await deleteDoc(doc(db, COLLECTIONS.PARENTS, id));
    await deleteDoc(doc(db, COLLECTIONS.USERS, id));
  },
};

// ─── COURSE SERVICES ─────────────────────────────────────────────────────────

export const courseService = {
  async create(
    data: Omit<Course, "id" | "createdAt" | "updatedAt">
  ): Promise<Course> {
    const ref = await addDoc(collection(db, COLLECTIONS.COURSES), {
      ...data,
      createdAt: now(),
      updatedAt: now(),
    });
    return { id: ref.id, ...data, createdAt: now(), updatedAt: now() };
  },

  async getAll(): Promise<Course[]> {
    const snap = await getDocs(
      query(collection(db, COLLECTIONS.COURSES), orderBy("createdAt", "desc"))
    );
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Course);
  },

  async getById(id: string): Promise<Course | null> {
    const snap = await getDoc(doc(db, COLLECTIONS.COURSES, id));
    if (!snap.exists()) return null;
    return { id: snap.id, ...snap.data() } as Course;
  },

  async getByTeacher(teacherId: string): Promise<Course[]> {
    const snap = await getDocs(
      query(
        collection(db, COLLECTIONS.COURSES),
        where("teacherId", "==", teacherId)
      )
    );
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Course);
  },

  async update(id: string, data: Partial<Course>): Promise<void> {
    await updateDoc(doc(db, COLLECTIONS.COURSES, id), {
      ...data,
      updatedAt: now(),
    });
  },

  async delete(id: string): Promise<void> {
    await deleteDoc(doc(db, COLLECTIONS.COURSES, id));
  },
};

// ─── ATTENDANCE SERVICES ─────────────────────────────────────────────────────

export const attendanceService = {
  async saveSession(records: Omit<AttendanceRecord, "id">[]): Promise<void> {
    const batch = writeBatch(db);
    records.forEach((record) => {
      const ref = doc(collection(db, COLLECTIONS.ATTENDANCE));
      batch.set(ref, { ...record, id: ref.id });
    });
    await batch.commit();
  },

  async getByCourse(courseId: string): Promise<AttendanceRecord[]> {
    const snap = await getDocs(
      query(
        collection(db, COLLECTIONS.ATTENDANCE),
        where("courseId", "==", courseId),
        orderBy("date", "desc")
      )
    );
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as AttendanceRecord);
  },

  async getByStudent(studentId: string): Promise<AttendanceRecord[]> {
    const snap = await getDocs(
      query(
        collection(db, COLLECTIONS.ATTENDANCE),
        where("studentId", "==", studentId),
        orderBy("date", "desc")
      )
    );
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as AttendanceRecord);
  },

  async getByDate(
    courseId: string,
    date: string
  ): Promise<AttendanceRecord[]> {
    const snap = await getDocs(
      query(
        collection(db, COLLECTIONS.ATTENDANCE),
        where("courseId", "==", courseId),
        where("date", "==", date)
      )
    );
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as AttendanceRecord);
  },

  async update(id: string, data: Partial<AttendanceRecord>): Promise<void> {
    await updateDoc(doc(db, COLLECTIONS.ATTENDANCE, id), data);
  },
};

// ─── EXAM SERVICES ───────────────────────────────────────────────────────────

export const examService = {
  async create(data: Omit<Exam, "id" | "createdAt" | "updatedAt">): Promise<Exam> {
    const ref = await addDoc(collection(db, COLLECTIONS.EXAMS), {
      ...data,
      createdAt: now(),
      updatedAt: now(),
    });
    return { id: ref.id, ...data, createdAt: now(), updatedAt: now() };
  },

  async getAll(): Promise<Exam[]> {
    const snap = await getDocs(
      query(collection(db, COLLECTIONS.EXAMS), orderBy("examDate", "desc"))
    );
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Exam);
  },

  async getByCourse(courseId: string): Promise<Exam[]> {
    const snap = await getDocs(
      query(
        collection(db, COLLECTIONS.EXAMS),
        where("courseId", "==", courseId)
      )
    );
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Exam);
  },

  async getByTeacher(teacherId: string): Promise<Exam[]> {
    const snap = await getDocs(
      query(
        collection(db, COLLECTIONS.EXAMS),
        where("teacherId", "==", teacherId)
      )
    );
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Exam);
  },

  async update(id: string, data: Partial<Exam>): Promise<void> {
    await updateDoc(doc(db, COLLECTIONS.EXAMS, id), {
      ...data,
      updatedAt: now(),
    });
  },

  async delete(id: string): Promise<void> {
    await deleteDoc(doc(db, COLLECTIONS.EXAMS, id));
  },
};

// ─── RESULT SERVICES ─────────────────────────────────────────────────────────

export const resultService = {
  async saveResults(results: Omit<Result, "id">[]): Promise<void> {
    const batch = writeBatch(db);
    results.forEach((result) => {
      const ref = doc(collection(db, COLLECTIONS.RESULTS));
      batch.set(ref, { ...result, id: ref.id });
    });
    await batch.commit();
  },

  async getByExam(examId: string): Promise<Result[]> {
    const snap = await getDocs(
      query(
        collection(db, COLLECTIONS.RESULTS),
        where("examId", "==", examId)
      )
    );
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Result);
  },

  async getByStudent(studentId: string): Promise<Result[]> {
    const snap = await getDocs(
      query(
        collection(db, COLLECTIONS.RESULTS),
        where("studentId", "==", studentId),
        orderBy("createdAt", "desc")
      )
    );
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Result);
  },

  async getByCourse(courseId: string): Promise<Result[]> {
    const snap = await getDocs(
      query(
        collection(db, COLLECTIONS.RESULTS),
        where("courseId", "==", courseId)
      )
    );
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Result);
  },

  async update(id: string, data: Partial<Result>): Promise<void> {
    await updateDoc(doc(db, COLLECTIONS.RESULTS, id), {
      ...data,
      updatedAt: now(),
    });
  },
};

// ─── FEE SERVICES ────────────────────────────────────────────────────────────

export const feeService = {
  async create(
    data: Omit<FeeRecord, "id" | "createdAt" | "updatedAt">
  ): Promise<FeeRecord> {
    const ref = await addDoc(collection(db, COLLECTIONS.FEES), {
      ...data,
      createdAt: now(),
      updatedAt: now(),
    });
    return { id: ref.id, ...data, createdAt: now(), updatedAt: now() };
  },

  async getAll(): Promise<FeeRecord[]> {
    const snap = await getDocs(
      query(collection(db, COLLECTIONS.FEES), orderBy("createdAt", "desc"))
    );
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as FeeRecord);
  },

  async getByStudent(studentId: string): Promise<FeeRecord[]> {
    const snap = await getDocs(
      query(
        collection(db, COLLECTIONS.FEES),
        where("studentId", "==", studentId),
        orderBy("createdAt", "desc")
      )
    );
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as FeeRecord);
  },

  async update(id: string, data: Partial<FeeRecord>): Promise<void> {
    await updateDoc(doc(db, COLLECTIONS.FEES, id), {
      ...data,
      updatedAt: now(),
    });
  },

  async delete(id: string): Promise<void> {
    await deleteDoc(doc(db, COLLECTIONS.FEES, id));
  },
};

// ─── PAYMENT SERVICES ───────────────────────────────────────────────────────

// Payments are recorded in Firestore. For production, integrate a payment
// provider (Stripe, Paystack, etc.) and verify webhooks before marking
// transactions completed. The helpers below provide a simple on-site flow
// to create and mark payments.

export const paymentService = {
  async createPayment(data: Omit<import("./types").PaymentRecord, "id" | "createdAt" | "updatedAt">) {
    const ref = await addDoc(collection(db, COLLECTIONS.PAYMENTS), {
      ...data,
      status: data.status || "pending",
      createdAt: now(),
      updatedAt: now(),
    });
    return { id: ref.id, ...data, createdAt: now(), updatedAt: now() } as import("./types").PaymentRecord;
  },

  async getByStudent(studentId: string): Promise<import("./types").PaymentRecord[]> {
    const snap = await getDocs(
      query(
        collection(db, COLLECTIONS.PAYMENTS),
        where("studentId", "==", studentId),
        orderBy("createdAt", "desc")
      )
    );
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as import("./types").PaymentRecord);
  },

  async markCompleted(id: string, opts: { transactionId?: string; receiptUrl?: string } = {}) {
    await updateDoc(doc(db, COLLECTIONS.PAYMENTS, id), {
      status: "completed",
      transactionId: opts.transactionId,
      receiptUrl: opts.receiptUrl,
      updatedAt: now(),
    });
  },

  async markFailed(id: string) {
    await updateDoc(doc(db, COLLECTIONS.PAYMENTS, id), {
      status: "failed",
      updatedAt: now(),
    });
  },

  async getAll(): Promise<import("./types").PaymentRecord[]> {
    const snap = await getDocs(query(collection(db, COLLECTIONS.PAYMENTS), orderBy("createdAt", "desc")));
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as import("./types").PaymentRecord);
  },
};

// ─── USER HELPERS ───────────────────────────────────────────────────────────

export const userService = {
  async updateProfile(uid: string, data: Partial<import("./types").User>): Promise<void> {
    await updateDoc(doc(db, COLLECTIONS.USERS, uid), {
      ...data,
      updatedAt: now(),
    });
  },

  async getById(uid: string): Promise<import("./types").User | null> {
    const snap = await getDoc(doc(db, COLLECTIONS.USERS, uid));
    if (!snap.exists()) return null;
    return { id: snap.id, ...snap.data() } as import("./types").User;
  },
};

// ─── TIMETABLE SERVICES ──────────────────────────────────────────────────────

export const timetableService = {
  async create(
    data: Omit<TimetableEntry, "id" | "createdAt">
  ): Promise<TimetableEntry> {
    const ref = await addDoc(collection(db, COLLECTIONS.TIMETABLE), {
      ...data,
      createdAt: now(),
    });
    return { id: ref.id, ...data, createdAt: now() };
  },

  async getByGradeSection(
    grade: string,
    section: string
  ): Promise<TimetableEntry[]> {
    const snap = await getDocs(
      query(
        collection(db, COLLECTIONS.TIMETABLE),
        where("grade", "==", grade),
        where("section", "==", section)
      )
    );
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as TimetableEntry);
  },

  async getByTeacher(teacherId: string): Promise<TimetableEntry[]> {
    const snap = await getDocs(
      query(
        collection(db, COLLECTIONS.TIMETABLE),
        where("teacherId", "==", teacherId)
      )
    );
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as TimetableEntry);
  },

  async getAll(): Promise<TimetableEntry[]> {
    const snap = await getDocs(collection(db, COLLECTIONS.TIMETABLE));
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as TimetableEntry);
  },

  async update(id: string, data: Partial<TimetableEntry>): Promise<void> {
    await updateDoc(doc(db, COLLECTIONS.TIMETABLE, id), data);
  },

  async delete(id: string): Promise<void> {
    await deleteDoc(doc(db, COLLECTIONS.TIMETABLE, id));
  },
};

// ─── GRADE CALCULATION ───────────────────────────────────────────────────────

export function calculateLetterGrade(
  percentage: number
): import("./types").LetterGrade {
  if (percentage >= 95) return "A+";
  if (percentage >= 85) return "A";
  if (percentage >= 80) return "B+";
  if (percentage >= 70) return "B";
  if (percentage >= 65) return "C+";
  if (percentage >= 55) return "C";
  if (percentage >= 45) return "D";
  return "F";
}

export function calculatePercentage(
  obtained: number,
  total: number
): number {
  if (total === 0) return 0;
  return Math.round((obtained / total) * 100 * 100) / 100;
}
