import { and, asc, eq, gte, isNull, lte, or } from "drizzle-orm";
import { PageHeader } from "@/components/app/page-header";
import { db } from "@/db";
import { attendance, user as userTable } from "@/db/schema";
import {
  isValidDayKey,
  isValidMonthKey,
  monthRange,
  weekDaysAround,
  type AttendanceRowLite,
} from "@/lib/attendance-rules";
import { toISTDateKey } from "@/lib/datetime";
import { isAdmin } from "@/lib/roles";
import { requireUser } from "@/lib/session";
import { AttendanceView } from "./attendance-view";

export default async function AttendancePage({
  searchParams,
}: {
  searchParams?: Promise<{ mode?: string; day?: string; month?: string }>;
}) {
  const { user } = await requireUser();
  const admin = isAdmin(user.role);
  const sp = searchParams ? await searchParams : {};

  const todayKey = toISTDateKey(new Date());
  const mode = sp?.mode === "week" || sp?.mode === "month" ? sp.mode : "day";
  const selectedDay = isValidDayKey(sp?.day) ? sp.day : todayKey;
  const selectedMonth = isValidMonthKey(sp?.month) ? sp.month : todayKey.slice(0, 7);

  let startDay = selectedDay;
  let endDay = selectedDay;
  if (mode === "week") {
    const w = weekDaysAround(selectedDay);
    startDay = w.start;
    endDay = w.end;
  } else if (mode === "month") {
    const m = monthRange(selectedMonth);
    startDay = m.start;
    endDay = m.end;
  }

  const [myTodayRow, rawUsersList, rangeRows] = await Promise.all([
    admin
      ? Promise.resolve([])
      : db
          .select()
          .from(attendance)
          .where(and(eq(attendance.userId, user.id), eq(attendance.day, todayKey)))
          .limit(1),
    admin
      ? db
          .select({
            id: userTable.id,
            name: userTable.name,
            email: userTable.email,
            role: userTable.role,
            phone: userTable.phone,
          })
          .from(userTable)
          .where(and(or(isNull(userTable.banned), eq(userTable.banned, false)), isNull(userTable.deletedAt)))
          .orderBy(asc(userTable.name))
      : Promise.resolve([
          {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role ?? null,
            phone: null,
          },
        ]),
    admin
      ? db
          .select()
          .from(attendance)
          .where(and(gte(attendance.day, startDay), lte(attendance.day, endDay)))
      : db
          .select()
          .from(attendance)
          .where(and(eq(attendance.userId, user.id), gte(attendance.day, startDay), lte(attendance.day, endDay))),
  ]);

  // Admin view tracks all non-admin staff/users (admin doesn't punch in for themselves)
  const usersList = admin ? rawUsersList.filter((u) => !isAdmin(u.role)) : rawUsersList;

  const toLite = (r: typeof attendance.$inferSelect): AttendanceRowLite => ({
    id: r.id,
    userId: r.userId,
    day: r.day,
    checkInAt: r.checkInAt.toISOString(),
    checkOutAt: r.checkOutAt ? r.checkOutAt.toISOString() : null,
    status: r.status,
    note: r.note,
  });

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title={admin ? "Staff Attendance" : "My Attendance"} back={admin ? undefined : "/dashboard"} />
      <AttendanceView
        isAdmin={admin}
        todayKey={todayKey}
        initialMode={mode}
        initialDay={selectedDay}
        initialMonth={selectedMonth}
        myToday={myTodayRow[0] ? toLite(myTodayRow[0]) : null}
        users={usersList}
        records={rangeRows.map(toLite)}
      />
    </div>
  );
}
