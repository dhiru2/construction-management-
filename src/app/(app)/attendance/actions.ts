"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { attendance } from "@/db/schema";
import { toISTDateKey } from "@/lib/datetime";
import { requireUser } from "@/lib/session";

export type AttendanceActionResult = { ok: true } | { ok: false; error: string };

/** Any signed-in user punches in for today (IST). Idempotent if already punched in. */
export async function punchIn(note = ""): Promise<AttendanceActionResult> {
  const { user } = await requireUser();
  const today = toISTDateKey(new Date());
  const cleanNote = note.trim().slice(0, 160);

  const [existing] = await db
    .select({ id: attendance.id })
    .from(attendance)
    .where(and(eq(attendance.userId, user.id), eq(attendance.day, today)))
    .limit(1);

  if (existing) {
    return { ok: false, error: "You have already punched in today." };
  }

  const now = new Date();
  await db.insert(attendance).values({
    userId: user.id,
    day: today,
    checkInAt: now,
    status: "present",
    note: cleanNote,
    createdAt: now,
    updatedAt: now,
  });

  revalidatePath("/attendance");
  revalidatePath("/dashboard");
  return { ok: true };
}

/** Any signed-in user punches out for today (IST). */
export async function punchOut(note = ""): Promise<AttendanceActionResult> {
  const { user } = await requireUser();
  const today = toISTDateKey(new Date());
  const cleanNote = note.trim().slice(0, 160);

  const [existing] = await db
    .select({ id: attendance.id, checkOutAt: attendance.checkOutAt, note: attendance.note })
    .from(attendance)
    .where(and(eq(attendance.userId, user.id), eq(attendance.day, today)))
    .limit(1);

  if (!existing) {
    return { ok: false, error: "Please punch in first." };
  }
  if (existing.checkOutAt) {
    return { ok: false, error: "You have already punched out today." };
  }

  const now = new Date();
  await db
    .update(attendance)
    .set({
      checkOutAt: now,
      note: cleanNote || existing.note,
      updatedAt: now,
    })
    .where(eq(attendance.id, existing.id));

  revalidatePath("/attendance");
  revalidatePath("/dashboard");
  return { ok: true };
}
