/**
 * EduCore — Status Badge Components
 * Consistent colored badges for grades, attendance, fees, roles
 */

import { cn } from "@/lib/utils";
import type {
  AttendanceStatus,
  FeeStatus,
  LetterGrade,
  UserRole,
} from "@/lib/types";

// ─── ATTENDANCE STATUS BADGE ─────────────────────────────────────────────────

export function AttendanceBadge({ status }: { status: AttendanceStatus }) {
  const classes = {
    present: "status-present",
    absent: "status-absent",
    late: "status-late",
    excused: "status-excused",
  };
  const labels = {
    present: "Present",
    absent: "Absent",
    late: "Late",
    excused: "Excused",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center px-2 py-0.5 rounded text-xs font-medium",
        classes[status]
      )}
    >
      {labels[status]}
    </span>
  );
}

// ─── GRADE BADGE ─────────────────────────────────────────────────────────────

export function GradeBadge({ grade }: { grade: LetterGrade }) {
  const classes: Record<LetterGrade, string> = {
    "A+": "grade-aplus",
    A: "grade-a",
    "B+": "grade-b",
    B: "grade-b",
    "C+": "grade-c",
    C: "grade-c",
    D: "grade-d",
    F: "grade-f",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center px-2 py-0.5 rounded text-xs font-bold font-mono",
        classes[grade]
      )}
    >
      {grade}
    </span>
  );
}

// ─── FEE STATUS BADGE ────────────────────────────────────────────────────────

export function FeeBadge({ status }: { status: FeeStatus }) {
  const classes = {
    paid: "fee-paid",
    partial: "fee-partial",
    unpaid: "fee-unpaid",
    overdue: "fee-overdue",
  };
  const labels = {
    paid: "Paid",
    partial: "Partial",
    unpaid: "Unpaid",
    overdue: "Overdue",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center px-2 py-0.5 rounded text-xs font-medium",
        classes[status]
      )}
    >
      {labels[status]}
    </span>
  );
}

// ─── ROLE BADGE ──────────────────────────────────────────────────────────────

export function RoleBadge({ role }: { role: UserRole }) {
  const classes: Record<UserRole, string> = {
    admin: "role-admin",
    teacher: "role-teacher",
    student: "role-student",
    parent: "role-parent",
  };
  const labels: Record<UserRole, string> = {
    admin: "Admin",
    teacher: "Teacher",
    student: "Student",
    parent: "Parent",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center px-2 py-0.5 rounded border text-xs font-medium",
        classes[role]
      )}
    >
      {labels[role]}
    </span>
  );
}

// ─── ACTIVE / INACTIVE BADGE ─────────────────────────────────────────────────

export function ActiveBadge({ active }: { active: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium",
        active
          ? "bg-emerald-100 text-emerald-700"
          : "bg-gray-100 text-gray-500"
      )}
    >
      <span
        className={cn(
          "w-1.5 h-1.5 rounded-full",
          active ? "bg-emerald-500" : "bg-gray-400"
        )}
      />
      {active ? "Active" : "Inactive"}
    </span>
  );
}
