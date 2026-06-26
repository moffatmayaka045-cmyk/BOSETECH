# EduCore — School Management System

A React + Firebase school management system with role-based access for Admins, Teachers, Students, and Parents.

## Stack

- **React 19** + **TypeScript** + **Vite**
- **Firebase** (Auth, Firestore, Storage)
- **Tailwind CSS v4** + **shadcn/ui**
- **react-router-dom v7**
- **react-hook-form** + **Zod**
- **Recharts**, **framer-motion**, **jsPDF**

## Getting Started

```bash
npm install       # or: pnpm install
npm run dev       # starts dev server on http://localhost:3000
npm run build     # production build → dist/
```

## Project Structure

```
src/
├── components/
│   ├── ui/          # shadcn/ui primitives
│   ├── layout/      # DashboardLayout (sidebar + header)
│   └── shared/      # StatCard, DataTable, PageHeader, StatusBadge
├── contexts/        # AuthContext, ThemeContext
├── hooks/           # useMobile, useComposition, usePersistFn
├── lib/
│   ├── firebase.ts        # Firebase app init
│   ├── firebaseService.ts # All Firestore CRUD operations
│   ├── types.ts           # TypeScript types
│   └── utils.ts           # cn() helper
└── pages/
    ├── admin/       # Dashboard, Students, Teachers, Parents, Courses,
    │                  Timetable, Attendance, Exams, Fees, Reports
    ├── teacher/     # Dashboard, Attendance, Exams, Results, Timetable
    ├── student/     # Dashboard, Timetable, Attendance, Marks, Fees
    └── parent/      # Dashboard, ChildProgress, Fees
```

## Roles

| Role    | Access                                         |
|---------|------------------------------------------------|
| Admin   | Full system management                         |
| Teacher | Attendance, exams, results, timetable          |
| Student | View timetable, attendance, marks, fees        |
| Parent  | View children's progress and fee records       |

## Firebase Setup

Firebase is pre-configured in `src/lib/firebase.ts`. Ensure the following Firestore collections exist:

`users`, `students`, `teachers`, `admins`, `parents`, `courses`, `classrooms`, `attendance`, `exams`, `results`, `fees`, `timetable`

Enable **Email/Password** authentication in the Firebase console.
