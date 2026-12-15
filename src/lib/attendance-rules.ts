/**
 * Pure attendance date/range/summary helpers (no DB, no request).
 * All date keys are India (IST) "YYYY-MM-DD" strings; month keys are "YYYY-MM".
 */

export type AttendanceStatus = "present" | "half_day" | "leave";

export type AttendanceRowLite = {
  id: string;
  userId: string;
  day: string;
  checkInAt: string;
  checkOutAt: string | null;
  status: string;
  note: string;
};

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const MONTH_RE = /^\d{4}-\d{2}$/;

export function isValidDayKey(v: string | null | undefined): v is string {
  return typeof v === "string" && DAY_RE.test(v);
}

export function isValidMonthKey(v: string | null | undefined): v is string {
  return typeof v === "string" && MONTH_RE.test(v);
}

function parseUtcDay(dayKey: string): Date {
  const [y, m, d] = dayKey.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function toUtcDayKey(d: Date): string {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function shiftDay(dayKey: string, deltaDays: number): string {
  const d = parseUtcDay(dayKey);
  d.setUTCDate(d.getUTCDate() + deltaDays);
  return toUtcDayKey(d);
}

export function shiftMonth(monthKey: string, deltaMonths: number): string {
  const [y, m] = monthKey.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + deltaMonths, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

/** Returns Mon..Sun (7 days) containing `dayKey`. */
export function weekDaysAround(dayKey: string): {
  start: string;
  end: string;
  days: { key: string; shortDay: string; dateNum: number }[];
} {
  const d = parseUtcDay(dayKey);
  const dow = d.getUTCDay(); // 0=Sun..6=Sat
  const diffToMon = dow === 0 ? -6 : 1 - dow;
  const monday = new Date(d.getTime());
  monday.setUTCDate(d.getUTCDate() + diffToMon);

  const labels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const days = labels.map((shortDay, idx) => {
    const cur = new Date(monday.getTime());
    cur.setUTCDate(monday.getUTCDate() + idx);
    return { key: toUtcDayKey(cur), shortDay, dateNum: cur.getUTCDate() };
  });
  return { start: days[0].key, end: days[6].key, days };
}

/** Returns all days in `monthKey` ("YYYY-MM"). */
export function monthRange(monthKey: string): {
  start: string;
  end: string;
  totalDays: number;
  label: string;
  days: string[];
} {
  const [y, m] = monthKey.split("-").map(Number);
  const totalDays = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const days: string[] = [];
  for (let day = 1; day <= totalDays; day++) {
    days.push(`${y}-${String(m).padStart(2, "0")}-${String(day).padStart(2, "0")}`);
  }
  const label = new Intl.DateTimeFormat("en-IN", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(y, m - 1, 1)));
  return { start: days[0], end: days[days.length - 1], totalDays, label, days };
}

export function workedMinutes(checkInAt: string | Date, checkOutAt: string | Date | null): number | null {
  if (!checkOutAt) return null;
  const start = new Date(checkInAt).getTime();
  const end = new Date(checkOutAt).getTime();
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) return 0;
  return Math.round((end - start) / 60_000);
}

export function formatDuration(totalMinutes: number): string {
  const mins = Math.max(0, Math.round(totalMinutes));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function formatISTTime(iso: string | Date | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  }).format(d);
}

export function summarizeUserRange(
  days: readonly string[],
  records: readonly AttendanceRowLite[],
  todayKey: string,
): {
  presentDays: number;
  halfDays: number;
  leaveDays: number;
  absentDays: number;
  totalMinutes: number;
} {
  const byDay = new Map(records.map((r) => [r.day, r]));
  let presentDays = 0;
  let halfDays = 0;
  let leaveDays = 0;
  let absentDays = 0;
  let totalMinutes = 0;

  for (const day of days) {
    const rec = byDay.get(day);
    if (rec) {
      if (rec.status === "leave") leaveDays++;
      else if (rec.status === "half_day") halfDays++;
      else presentDays++;
      const mins = workedMinutes(rec.checkInAt, rec.checkOutAt);
      if (mins !== null) totalMinutes += mins;
    } else if (day <= todayKey) {
      absentDays++;
    }
  }
  return { presentDays, halfDays, leaveDays, absentDays, totalMinutes };
}
