import { index, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { user } from "./auth";

/**
 * Daily attendance (Punch In / Punch Out) for any signed-in user.
 * One row per user per India day (`day` = "YYYY-MM-DD" in IST).
 */
export const attendance = pgTable(
  "attendance",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    /** India date key: "YYYY-MM-DD" */
    day: text("day").notNull(),
    checkInAt: timestamp("check_in_at", { withTimezone: true }).defaultNow().notNull(),
    checkOutAt: timestamp("check_out_at", { withTimezone: true }),
    /** "present" | "half_day" | "leave" */
    status: text("status").default("present").notNull(),
    note: text("note").default("").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("attendance_user_day_idx").on(t.userId, t.day),
    index("attendance_day_idx").on(t.day),
  ],
);
