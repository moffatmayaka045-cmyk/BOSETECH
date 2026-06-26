/**
 * EduCore — Teacher Timetable Page
 * View teacher's personal timetable
 */

import { useState, useEffect } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import PageHeader from "@/components/shared/PageHeader";
import { useAuth } from "@/contexts/AuthContext";
import { timetableService } from "@/lib/firebaseService";
import type { TimetableEntry } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Clock, MapPin } from "lucide-react";

const DAYS = ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];

export default function TeacherTimetable() {
  const { userProfile } = useAuth();
  const [entries, setEntries] = useState<TimetableEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userProfile) return;
    timetableService.getByTeacher(userProfile.uid)
      .then(setEntries)
      .finally(() => setLoading(false));
  }, [userProfile]);

  const byDay = DAYS.reduce<Record<string, TimetableEntry[]>>((acc, day) => {
    acc[day] = entries.filter(e => e.day === day).sort((a, b) => a.startTime.localeCompare(b.startTime));
    return acc;
  }, {});

  const today = new Date().toLocaleDateString("en-US", { weekday: "long" });

  return (
    <DashboardLayout title="My Timetable">
      <PageHeader
        title="My Timetable"
        subtitle="Your weekly class schedule."
        breadcrumb={["Teacher", "Timetable"]}
      />

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {DAYS.map(d => (
            <div key={d} className="h-40 bg-muted animate-pulse rounded-lg" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {DAYS.map(day => (
            <Card key={day} className={day === today ? "ring-2 ring-primary/30" : ""}>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  {day}
                  {day === today && (
                    <span className="text-xs font-medium px-1.5 py-0.5 bg-primary text-primary-foreground rounded">Today</span>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {byDay[day].length === 0 ? (
                  <p className="text-xs text-muted-foreground">No classes scheduled</p>
                ) : (
                  <div className="space-y-2">
                    {byDay[day].map(entry => (
                      <div key={entry.id} className="p-2.5 rounded-md bg-muted/40 border border-border/50">
                        <p className="text-sm font-medium">{entry.courseName}</p>
                        <p className="text-xs text-muted-foreground">{entry.subject}</p>
                        <div className="flex items-center gap-3 mt-1.5 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {entry.startTime} – {entry.endTime}
                          </span>
                          {entry.room && (
                            <span className="flex items-center gap-1">
                              <MapPin className="w-3 h-3" />
                              {entry.room}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">{entry.grade} — {entry.section}</p>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
