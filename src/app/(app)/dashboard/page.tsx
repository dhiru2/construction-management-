import { and, eq } from "drizzle-orm";
import Link from "next/link";
import { EmptyState } from "@/components/app/empty-state";
import { UiText } from "@/components/app/lang-provider";
import { db } from "@/db";
import { attendance } from "@/db/schema";
import { toISTDateKey } from "@/lib/datetime";
import { homeSections, type HomeSection } from "@/lib/home-rules";
import { isAdmin } from "@/lib/roles";
import { requireUser } from "@/lib/session";
import { TodayPunchCard } from "../attendance/attendance-view";
import {
  SimpleAccountsHome,
  SimpleAdminHome,
  SimpleLogisticsHome,
  SimpleRetailerHome,
  SimpleSalesHome,
} from "./simple-home-sections";

export default async function DashboardPage() {
  const { user } = await requireUser();
  const sections = homeSections(user.role);
  const admin = isAdmin(user.role);
  const todayKey = toISTDateKey(new Date());

  // Only non-admin users punch in/out on Home (shown compactly at the bottom).
  const myTodayRow = admin
    ? undefined
    : (
        await db
          .select()
          .from(attendance)
          .where(and(eq(attendance.userId, user.id), eq(attendance.day, todayKey)))
          .limit(1)
          .catch(() => [])
      )[0];

  const myToday = myTodayRow
    ? {
        id: myTodayRow.id,
        userId: myTodayRow.userId,
        day: myTodayRow.day,
        checkInAt: myTodayRow.checkInAt.toISOString(),
        checkOutAt: myTodayRow.checkOutAt ? myTodayRow.checkOutAt.toISOString() : null,
        status: myTodayRow.status,
        note: myTodayRow.note,
      }
    : null;

  if (sections.length === 0) return <EmptyState title="Nothing here yet" />;

  const renderSection = (s: HomeSection) => {
    switch (s) {
      case "admin":
        return <SimpleAdminHome />;
      case "sales":
        return <SimpleSalesHome userId={user.id} />;
      case "accounts":
        return <SimpleAccountsHome />;
      case "logistics":
        return <SimpleLogisticsHome />;
      case "retailer":
        return <SimpleRetailerHome userId={user.id} />;
      case "cash":
        return null;
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {sections.map((s) => (
        <div key={s}>{renderSection(s)}</div>
      ))}

      {/* Slim compact Attendance Punch bar at the bottom for non-admin users only */}
      {!admin && (
        <div className="mt-1 flex flex-col gap-1">
          <TodayPunchCard todayKey={todayKey} myToday={myToday} compact />
          <div className="flex justify-end px-1">
            <Link href="/attendance" className="text-[11px] font-bold text-[#164BB8] hover:underline">
              <UiText en="My Attendance History →" hi="Meri Haziri History →" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
