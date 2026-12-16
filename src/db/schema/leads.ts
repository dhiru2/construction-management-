import { doublePrecision, index, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { user } from "./auth";

/**
 * Field visit / sales leads logged by staff (and viewed by Admin for everyone,
 * or by each staff member for their own leads).
 * Photos are captured live via camera (no gallery upload) with GPS + address.
 */
export const leads = pgTable(
  "leads",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    /** India date key: "YYYY-MM-DD" */
    day: text("day").notNull(),
    /** "plant" | "individual" */
    leadType: text("lead_type").notNull(),
    /** Plant or individual name */
    name: text("name").notNull(),
    /** Optional contact person name (especially for a plant) */
    contactName: text("contact_name").default("").notNull(),
    phone: text("phone").notNull(),
    /** Where the staff went today / visit notes */
    note: text("note").default("").notNull(),
    /** Compressed JPEG data URL captured from live camera */
    photoDataUrl: text("photo_data_url").notNull(),
    latitude: doublePrecision("latitude"),
    longitude: doublePrecision("longitude"),
    address: text("address").default("").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("leads_user_created_idx").on(t.userId, t.createdAt),
    index("leads_day_idx").on(t.day),
  ],
);
