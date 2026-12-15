import { describe, expect, it } from "vitest";
import {
  formatDuration,
  monthRange,
  shiftDay,
  shiftMonth,
  summarizeUserRange,
  weekDaysAround,
  workedMinutes,
} from "./attendance-rules";

describe("attendance-rules", () => {
  it("computes Mon-Sun week around a mid-week or Sunday date", () => {
    const w = weekDaysAround("2026-12-15"); // Tuesday
    expect(w.start).toBe("2026-12-14");
    expect(w.end).toBe("2026-12-20");
    expect(w.days).toHaveLength(7);

    const sun = weekDaysAround("2026-12-20"); // Sunday
    expect(sun.start).toBe("2026-12-14");
    expect(sun.end).toBe("2026-12-20");
  });

  it("computes monthRange and shifts months/days cleanly", () => {
    const m = monthRange("2026-02");
    expect(m.start).toBe("2026-02-01");
    expect(m.end).toBe("2026-02-28");
    expect(m.totalDays).toBe(28);

    expect(shiftDay("2026-12-31", 1)).toBe("2027-01-01");
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
  });

  it("calculates worked minutes and formats duration", () => {
    expect(workedMinutes("2026-12-15T04:00:00.000Z", "2026-12-15T12:15:00.000Z")).toBe(495);
    expect(workedMinutes("2026-12-15T04:00:00.000Z", null)).toBeNull();
    expect(formatDuration(495)).toBe("8h 15m");
    expect(formatDuration(60)).toBe("1h");
    expect(formatDuration(35)).toBe("35m");
  });

  it("summarizes present/absent/hours without marking future days absent", () => {
    const days = ["2026-12-14", "2026-12-15", "2026-12-16"];
    const summary = summarizeUserRange(
      days,
      [
        {
          id: "1",
          userId: "u1",
          day: "2026-12-14",
          checkInAt: "2026-12-14T04:00:00.000Z",
          checkOutAt: "2026-12-14T12:00:00.000Z",
          status: "present",
          note: "",
        },
      ],
      "2026-12-15",
    );
    expect(summary).toEqual({
      presentDays: 1,
      halfDays: 0,
      leaveDays: 0,
      absentDays: 1, // Dec 15 absent, Dec 16 is future so not counted absent
      totalMinutes: 480,
    });
  });
});
