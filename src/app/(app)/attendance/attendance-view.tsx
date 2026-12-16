"use client";

import { Calendar, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, Clock, LogIn, LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useOptimistic, useState, useTransition } from "react";
import { useUiLang } from "@/components/app/lang-provider";
import { Input } from "@/components/ui/input";
import {
  formatDuration,
  formatISTTime,
  monthRange,
  shiftDay,
  shiftMonth,
  summarizeUserRange,
  weekDaysAround,
  workedMinutes,
  type AttendanceRowLite,
} from "@/lib/attendance-rules";
import { cn } from "@/lib/utils";
import { punchIn, punchOut } from "./actions";

export type AttendanceUser = {
  id: string;
  name: string;
  email: string;
  role: string | null;
  phone: string | null;
};

type ViewMode = "day" | "week" | "month";

const ROLE_BADGE: Record<string, string> = {
  admin: "Owner",
  sales: "Sales",
  logistics: "Logistics",
  accounts: "Munim",
  retailer: "Retailer",
};

function shortRole(role: string | null): string {
  if (!role) return "Staff";
  const first = role.split(",")[0]?.trim() ?? "";
  return ROLE_BADGE[first] ?? first;
}

function formatDayLabel(dayKey: string, includeYear = false): string {
  const dt = new Date(`${dayKey}T12:00:00+05:30`);
  if (Number.isNaN(dt.getTime())) return dayKey;
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    ...(includeYear ? { year: "numeric" } : {}),
    timeZone: "Asia/Kolkata",
  }).format(dt);
}

/** Compact 1-tap Punch In / Punch Out card usable on both Dashboard and /attendance */
export function TodayPunchCard({
  todayKey,
  myToday,
  compact = false,
}: {
  todayKey: string;
  myToday: AttendanceRowLite | null;
  compact?: boolean;
}) {
  const router = useRouter();
  const { t } = useUiLang();
  const [note, setNote] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [optimisticToday, setOptimisticToday] = useOptimistic<AttendanceRowLite | null, AttendanceRowLite | null>(
    myToday,
    (_curr, next) => next,
  );

  const mins = optimisticToday ? workedMinutes(optimisticToday.checkInAt, optimisticToday.checkOutAt) : null;
  const isIn = Boolean(optimisticToday && !optimisticToday.checkOutAt);
  const isDone = Boolean(optimisticToday && optimisticToday.checkOutAt);

  function handlePunchIn() {
    setErr(null);
    start(async () => {
      setOptimisticToday({
        id: "optimistic",
        userId: "",
        day: todayKey,
        checkInAt: new Date().toISOString(),
        checkOutAt: null,
        status: "present",
        note: note.trim(),
      });
      const res = await punchIn(note);
      if (!res.ok) setErr(res.error);
      else setNote("");
      router.refresh();
    });
  }

  function handlePunchOut() {
    setErr(null);
    start(async () => {
      if (optimisticToday) {
        setOptimisticToday({
          ...optimisticToday,
          checkOutAt: new Date().toISOString(),
        });
      }
      const res = await punchOut(note);
      if (!res.ok) setErr(res.error);
      else setNote("");
      router.refresh();
    });
  }

  return (
    <div
      className={cn(
        "rounded-2xl shadow-[0_1px_3px_rgba(15,23,42,0.06)]",
        compact ? "bg-white px-3.5 py-2.5" : "bg-[#164BB8] p-4 text-white shadow-[0_8px_24px_-6px_rgba(22,75,184,0.45)]",
      )}
    >
      <div className="flex items-center justify-between gap-2.5">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span
              className={cn(
                "text-[10px] font-bold uppercase tracking-wider",
                compact ? "text-slate-400" : "text-blue-100",
              )}
            >
              {t("Attendance", "Haziri")} · {todayKey}
            </span>
          </div>

          {!optimisticToday ? (
            <p className={cn("mt-0.5 font-extrabold", compact ? "text-xs text-[#0F172A]" : "text-sm text-white")}>
              {t("Not punched in", "Haziri baki hai")}
            </p>
          ) : isIn ? (
            <p className={cn("mt-0.5 font-extrabold", compact ? "text-xs text-[#047857]" : "text-sm text-[#D1FAE5]")}>
              {t("In:", "Aaye:")} {formatISTTime(optimisticToday.checkInAt)}
            </p>
          ) : (
            <p className={cn("mt-0.5 font-extrabold", compact ? "text-xs text-[#0F172A]" : "text-sm text-white")}>
              {formatISTTime(optimisticToday.checkInAt)} → {formatISTTime(optimisticToday.checkOutAt)}
              {mins !== null && (
                <span className={cn("ml-1 text-[11px] font-bold", compact ? "text-[#047857]" : "text-[#D1FAE5]")}>
                  ({formatDuration(mins)})
                </span>
              )}
            </p>
          )}
        </div>

        <div className="shrink-0">
          {!optimisticToday ? (
            <button
              type="button"
              disabled={pending}
              onClick={handlePunchIn}
              className={cn(
                "inline-flex items-center gap-1 rounded-full bg-[#D1FAE5] font-extrabold text-[#065F46] transition-transform active:scale-95 disabled:opacity-60",
                compact ? "h-8 px-3 text-[11px]" : "h-10 px-4 text-xs",
              )}
            >
              <LogIn className={compact ? "size-3.5" : "size-4"} />
              {pending ? "..." : t("Punch In", "Haziri")}
            </button>
          ) : isIn ? (
            <button
              type="button"
              disabled={pending}
              onClick={handlePunchOut}
              className={cn(
                "inline-flex items-center gap-1 rounded-full font-extrabold transition-transform active:scale-95 disabled:opacity-60",
                compact ? "h-8 bg-[#FEE2E2] px-3 text-[11px] text-[#DC2626]" : "h-10 bg-white px-4 text-xs text-[#164BB8]",
              )}
            >
              <LogOut className={compact ? "size-3.5" : "size-4"} />
              {pending ? "..." : t("Punch Out", "Chhutti")}
            </button>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#D1FAE5] px-2.5 py-1 text-[11px] font-bold text-[#065F46]">
              <CheckCircle2 className="size-3" />
              {t("Done", "Poora")}
            </span>
          )}
        </div>
      </div>

      {!compact && !isDone && (
        <div className="mt-3">
          <Input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={t("Optional note (site / godown / work)...", "Note (optional - site / godam)...")}
            className="h-10 rounded-xl border-0 bg-white/15 text-xs text-white placeholder:text-blue-100/80 focus-visible:ring-white/40"
          />
        </div>
      )}

      {err && <p className={cn("mt-2 text-xs font-semibold", compact ? "text-[#DC2626]" : "text-red-200")}>{err}</p>}
    </div>
  );
}

export function AttendanceView({
  isAdmin,
  todayKey,
  initialMode,
  initialDay,
  initialMonth,
  myToday,
  users,
  records,
}: {
  isAdmin: boolean;
  todayKey: string;
  initialMode: ViewMode;
  initialDay: string;
  initialMonth: string;
  myToday: AttendanceRowLite | null;
  users: AttendanceUser[];
  records: AttendanceRowLite[];
}) {
  const router = useRouter();
  const { t } = useUiLang();
  const [expandedUser, setExpandedUser] = useState<string | null>(null);
  const [dayFilter, setDayFilter] = useState<"all" | "present" | "absent">("all");

  const mode = initialMode;
  const week = weekDaysAround(initialDay);
  const month = monthRange(initialMonth);

  function go(next: { mode?: ViewMode; day?: string; month?: string }) {
    const m = next.mode ?? mode;
    const d = next.day ?? initialDay;
    const mo = next.month ?? initialMonth;
    const params = new URLSearchParams();
    params.set("mode", m);
    if (m === "month") params.set("month", mo);
    else params.set("day", d);
    router.push(`/attendance?${params.toString()}`);
  }

  // Group records by userId
  const byUser = new Map<string, AttendanceRowLite[]>();
  for (const r of records) {
    const arr = byUser.get(r.userId);
    if (arr) arr.push(r);
    else byUser.set(r.userId, [r]);
  }

  // Day-wise summary counts
  const dayRecByUser = new Map<string, AttendanceRowLite>();
  for (const r of records) {
    if (r.day === initialDay) dayRecByUser.set(r.userId, r);
  }
  const presentTodayCount = users.filter((u) => dayRecByUser.has(u.id)).length;
  const absentTodayCount = Math.max(0, users.length - presentTodayCount);

  return (
    <div className="flex flex-col gap-4">
      {/* 1. Today's Punch In / Punch Out Card for non-admin staff only */}
      {!isAdmin && <TodayPunchCard todayKey={todayKey} myToday={myToday} />}

      {/* 2. Mode Switcher: Day | Week | Month */}
      <div className="grid grid-cols-3 gap-1.5 rounded-full bg-slate-200/70 p-1">
        {(
          [
            { id: "day", en: "Day", hi: "Din" },
            { id: "week", en: "Week", hi: "Hafta" },
            { id: "month", en: "Month", hi: "Mahina" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => go({ mode: tab.id })}
            className={cn(
              "rounded-full py-2 text-xs font-bold transition-all",
              mode === tab.id ? "bg-[#164BB8] text-white shadow-xs" : "text-slate-600 hover:text-slate-900",
            )}
          >
            {t(tab.en, tab.hi)}
          </button>
        ))}
      </div>

      {/* 3. Date / Week / Month Navigator */}
      <div className="flex items-center justify-between gap-2 rounded-2xl bg-white px-3 py-2.5 shadow-[0_1px_3px_rgba(15,23,42,0.06)]">
        <button
          type="button"
          onClick={() => {
            if (mode === "day") go({ day: shiftDay(initialDay, -1) });
            else if (mode === "week") go({ day: shiftDay(initialDay, -7) });
            else go({ month: shiftMonth(initialMonth, -1) });
          }}
          className="inline-flex size-9 items-center justify-center rounded-full bg-slate-100 text-slate-700 active:scale-95"
          aria-label="Previous"
        >
          <ChevronLeft className="size-4" />
        </button>

        <div className="flex items-center gap-1.5 text-center">
          <Calendar className="size-4 text-[#164BB8]" />
          <span className="text-sm font-extrabold text-[#0F172A] tabular">
            {mode === "day" &&
              (initialDay === todayKey
                ? `${formatDayLabel(initialDay, true)} (${t("Today", "Aaj")})`
                : formatDayLabel(initialDay, true))}
            {mode === "week" && `${formatDayLabel(week.start)} → ${formatDayLabel(week.end)}`}
            {mode === "month" && month.label}
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            if (mode === "day") go({ day: shiftDay(initialDay, 1) });
            else if (mode === "week") go({ day: shiftDay(initialDay, 7) });
            else go({ month: shiftMonth(initialMonth, 1) });
          }}
          className="inline-flex size-9 items-center justify-center rounded-full bg-slate-100 text-slate-700 active:scale-95"
          aria-label="Next"
        >
          <ChevronRight className="size-4" />
        </button>
      </div>

      {/* 4. Admin Day Summary Strip (clickable filters) */}
      {isAdmin && mode === "day" && (
        <div className="grid grid-cols-3 gap-2.5 text-center">
          <button
            type="button"
            onClick={() => setDayFilter((f) => (f === "present" ? "all" : "present"))}
            className={cn(
              "rounded-2xl bg-white p-3 shadow-[0_1px_3px_rgba(15,23,42,0.06)] transition-all active:scale-95",
              dayFilter === "present" && "ring-2 ring-[#047857] bg-[#ECFDF5]",
            )}
          >
            <p className="text-[11px] font-bold text-slate-400">{t("Present", "Hazir")}</p>
            <p className="mt-0.5 text-xl font-black text-[#047857] tabular">{presentTodayCount}</p>
          </button>
          <button
            type="button"
            onClick={() => setDayFilter((f) => (f === "absent" ? "all" : "absent"))}
            className={cn(
              "rounded-2xl bg-white p-3 shadow-[0_1px_3px_rgba(15,23,42,0.06)] transition-all active:scale-95",
              dayFilter === "absent" && "ring-2 ring-[#DC2626] bg-[#FEF2F2]",
            )}
          >
            <p className="text-[11px] font-bold text-slate-400">{t("Absent", "Gair Hazir")}</p>
            <p className="mt-0.5 text-xl font-black text-[#DC2626] tabular">{absentTodayCount}</p>
          </button>
          <button
            type="button"
            onClick={() => setDayFilter("all")}
            className={cn(
              "rounded-2xl bg-white p-3 shadow-[0_1px_3px_rgba(15,23,42,0.06)] transition-all active:scale-95",
              dayFilter === "all" && "ring-2 ring-[#164BB8]/40",
            )}
          >
            <p className="text-[11px] font-bold text-slate-400">{t("Total Staff", "Kul Staff")}</p>
            <p className="mt-0.5 text-xl font-black text-[#0F172A] tabular">{users.length}</p>
          </button>
        </div>
      )}

      {/* 5A. DAY-WISE VIEW */}
      {mode === "day" && (
        <div className="flex flex-col gap-2.5">
          {users
            .filter((u) => {
              if (!isAdmin || dayFilter === "all") return true;
              const isPresent = dayRecByUser.has(u.id);
              return dayFilter === "present" ? isPresent : !isPresent;
            })
            .map((u) => {
            const rec = dayRecByUser.get(u.id);
            const mins = rec ? workedMinutes(rec.checkInAt, rec.checkOutAt) : null;
            return (
              <div
                key={u.id}
                className="flex items-center justify-between gap-3 rounded-2xl bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.06)]"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        "size-2.5 shrink-0 rounded-full",
                        rec ? "bg-[#047857]" : initialDay <= todayKey ? "bg-[#DC2626]" : "bg-slate-300",
                      )}
                    />
                    <p className="truncate text-[15px] font-extrabold text-[#0F172A]">{u.name}</p>
                    <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                      {shortRole(u.role)}
                    </span>
                  </div>
                  {rec ? (
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1 font-semibold text-[#047857]">
                        <Clock className="size-3" />
                        {formatISTTime(rec.checkInAt)}
                      </span>
                      <span>→</span>
                      <span className="font-semibold text-slate-700">
                        {rec.checkOutAt ? formatISTTime(rec.checkOutAt) : t("Working", "Kaam pe")}
                      </span>
                      {mins !== null && (
                        <span className="rounded-full bg-[#EEF2FF] px-2 py-0.5 text-[10px] font-bold text-[#164BB8] tabular">
                          {formatDuration(mins)}
                        </span>
                      )}
                    </div>
                  ) : (
                    <p className="mt-1 text-xs text-slate-400">
                      {initialDay <= todayKey ? t("No punch recorded", "Haziri nahi lagi") : t("Upcoming", "Aane wala din")}
                    </p>
                  )}
                  {rec?.note && <p className="mt-1 text-xs italic text-slate-500">&ldquo;{rec.note}&rdquo;</p>}
                </div>

                <span
                  className={cn(
                    "shrink-0 rounded-full px-3 py-1 text-xs font-bold",
                    rec
                      ? "bg-[#D1FAE5] text-[#065F46]"
                      : initialDay <= todayKey
                        ? "bg-[#FEE2E2] text-[#DC2626]"
                        : "bg-slate-100 text-slate-500",
                  )}
                >
                  {rec ? t("Present", "Hazir") : initialDay <= todayKey ? t("Absent", "Absent") : "—"}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* 5B. WEEK-WISE VIEW */}
      {mode === "week" && (
        <div className="flex flex-col gap-3">
          {users.map((u) => {
            const uRecs = byUser.get(u.id) ?? [];
            const recByDay = new Map(uRecs.map((r) => [r.day, r]));
            const summary = summarizeUserRange(
              week.days.map((d) => d.key),
              uRecs,
              todayKey,
            );
            return (
              <div
                key={u.id}
                className="flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.06)]"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <p className="truncate text-[15px] font-extrabold text-[#0F172A]">{u.name}</p>
                    <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                      {shortRole(u.role)}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <span className="rounded-full bg-[#D1FAE5] px-2.5 py-0.5 text-xs font-bold text-[#065F46] tabular">
                      {summary.presentDays}/7 P
                    </span>
                    {summary.totalMinutes > 0 && (
                      <span className="rounded-full bg-[#EEF2FF] px-2 py-0.5 text-[11px] font-bold text-[#164BB8] tabular">
                        {formatDuration(summary.totalMinutes)}
                      </span>
                    )}
                  </div>
                </div>

                {/* 7-Day Mon-Sun Grid */}
                <div className="grid grid-cols-7 gap-1.5 text-center">
                  {week.days.map((d) => {
                    const rec = recByDay.get(d.key);
                    const isFuture = d.key > todayKey;
                    return (
                      <button
                        key={d.key}
                        type="button"
                        onClick={() => go({ mode: "day", day: d.key })}
                        className={cn(
                          "flex flex-col items-center rounded-xl py-1.5 text-[10px] font-bold transition-transform active:scale-95",
                          rec
                            ? "bg-[#D1FAE5] text-[#065F46]"
                            : isFuture
                              ? "bg-slate-50 text-slate-400"
                              : "bg-[#FEE2E2] text-[#DC2626]",
                        )}
                      >
                        <span className="opacity-75">{d.shortDay}</span>
                        <span className="mt-0.5 text-xs font-black tabular">{d.dateNum}</span>
                        <span className="mt-0.5 text-[9px]">{rec ? "P" : isFuture ? "·" : "A"}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 5C. MONTH-WISE VIEW */}
      {mode === "month" && (
        <div className="flex flex-col gap-3">
          {users.map((u) => {
            const uRecs = (byUser.get(u.id) ?? []).sort((a, b) => b.day.localeCompare(a.day));
            const summary = summarizeUserRange(month.days, uRecs, todayKey);
            const open = expandedUser === u.id;
            return (
              <div
                key={u.id}
                className="overflow-hidden rounded-2xl bg-white shadow-[0_1px_3px_rgba(15,23,42,0.06)]"
              >
                <button
                  type="button"
                  onClick={() => setExpandedUser(open ? null : u.id)}
                  className="flex w-full items-center justify-between gap-3 p-4 text-left"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-[15px] font-extrabold text-[#0F172A]">{u.name}</p>
                      <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                        {shortRole(u.role)}
                      </span>
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs font-bold tabular">
                      <span className="rounded-full bg-[#D1FAE5] px-2.5 py-0.5 text-[#065F46]">
                        {summary.presentDays} {t("Present", "Hazir")}
                      </span>
                      <span className="rounded-full bg-[#FEE2E2] px-2.5 py-0.5 text-[#DC2626]">
                        {summary.absentDays} {t("Absent", "Absent")}
                      </span>
                      {summary.totalMinutes > 0 && (
                        <span className="rounded-full bg-[#EEF2FF] px-2.5 py-0.5 text-[#164BB8]">
                          {formatDuration(summary.totalMinutes)}
                        </span>
                      )}
                    </div>
                  </div>
                  <ChevronDown
                    className={cn("size-4 shrink-0 text-slate-400 transition-transform", open && "rotate-180")}
                  />
                </button>

                {open && (
                  <div className="border-t border-slate-100 bg-[#F7F8FA] px-4 py-3">
                    {uRecs.length === 0 ? (
                      <p className="text-center text-xs text-slate-400">
                        {t("No attendance records this month", "Is mahine koi haziri nahi hai")}
                      </p>
                    ) : (
                      <ul className="flex flex-col gap-1.5">
                        {uRecs.map((r) => {
                          const mins = workedMinutes(r.checkInAt, r.checkOutAt);
                          return (
                            <li
                              key={r.id}
                              className="flex items-center justify-between rounded-xl bg-white px-3 py-2 text-xs"
                            >
                              <div>
                                <span className="font-bold text-[#0F172A] tabular">{r.day}</span>
                                {r.note && <span className="ml-2 text-slate-400">· {r.note}</span>}
                              </div>
                              <div className="flex items-center gap-2 font-semibold tabular">
                                <span className="text-[#047857]">{formatISTTime(r.checkInAt)}</span>
                                <span className="text-slate-300">→</span>
                                <span className="text-slate-700">
                                  {r.checkOutAt ? formatISTTime(r.checkOutAt) : t("In", "Chalu")}
                                </span>
                                {mins !== null && (
                                  <span className="text-[11px] font-bold text-[#164BB8]">{formatDuration(mins)}</span>
                                )}
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
