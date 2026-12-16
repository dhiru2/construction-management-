"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { leads } from "@/db/schema";
import { toISTDateKey } from "@/lib/datetime";
import { requireRole } from "@/lib/session";

export type LeadCardRow = {
  id: string;
  userId: string;
  userName: string;
  userRole: string | null;
  day: string;
  leadType: "plant" | "individual";
  name: string;
  contactName: string;
  phone: string;
  note: string;
  photoDataUrl: string;
  latitude: number | null;
  longitude: number | null;
  address: string;
  createdAt: string;
};

export type CreateLeadInput = {
  leadType: "plant" | "individual";
  name: string;
  contactName?: string;
  phone: string;
  note?: string;
  photoDataUrl: string;
  latitude?: number | null;
  longitude?: number | null;
  address?: string;
};

export type CreateLeadResult = { ok: true; lead: LeadCardRow } | { ok: false; error: string };

export async function createLead(input: CreateLeadInput): Promise<CreateLeadResult> {
  const { user } = await requireRole("admin", "sales", "accounts", "logistics");

  const leadType = input.leadType === "plant" ? "plant" : input.leadType === "individual" ? "individual" : null;
  if (!leadType) {
    return { ok: false, error: "Select Plant or Individual." };
  }

  const name = input.name.trim().slice(0, 120);
  if (name.length < 2) {
    return { ok: false, error: leadType === "plant" ? "Enter the plant name." : "Enter the person's name." };
  }

  const contactName = (input.contactName ?? "").trim().slice(0, 100);
  const rawPhone = input.phone.trim().slice(0, 24);
  const digits = rawPhone.replace(/\D/g, "");
  if (digits.length < 10) {
    return { ok: false, error: "Enter a valid 10-digit phone number." };
  }

  const note = (input.note ?? "").trim().slice(0, 500);
  const photoDataUrl = input.photoDataUrl.trim();
  const isValidCameraImage =
    (photoDataUrl.startsWith("data:image/jpeg;base64,") || photoDataUrl.startsWith("data:image/webp;base64,")) &&
    photoDataUrl.length <= 600_000;
  if (!isValidCameraImage) {
    return { ok: false, error: "Take a live photo with the camera." };
  }

  const lat = typeof input.latitude === "number" && Number.isFinite(input.latitude) ? input.latitude : null;
  const lng = typeof input.longitude === "number" && Number.isFinite(input.longitude) ? input.longitude : null;
  const address = (input.address ?? "").trim().slice(0, 300);
  const now = new Date();
  const day = toISTDateKey(now);

  const [inserted] = await db
    .insert(leads)
    .values({
      userId: user.id,
      day,
      leadType,
      name,
      contactName,
      phone: rawPhone,
      note,
      photoDataUrl,
      latitude: lat,
      longitude: lng,
      address,
      createdAt: now,
    })
    .returning();

  revalidatePath("/leads");

  return {
    ok: true,
    lead: {
      id: inserted.id,
      userId: inserted.userId,
      userName: user.name,
      userRole: user.role ?? null,
      day: inserted.day,
      leadType: inserted.leadType === "plant" ? "plant" : "individual",
      name: inserted.name,
      contactName: inserted.contactName,
      phone: inserted.phone,
      note: inserted.note,
      photoDataUrl: inserted.photoDataUrl,
      latitude: inserted.latitude,
      longitude: inserted.longitude,
      address: inserted.address,
      createdAt: inserted.createdAt.toISOString(),
    },
  };
}
