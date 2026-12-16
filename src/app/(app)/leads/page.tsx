import { desc, eq } from "drizzle-orm";
import { PageHeader } from "@/components/app/page-header";
import { db } from "@/db";
import { leads, user as userTable } from "@/db/schema";
import { backFromMore } from "@/lib/nav-rules";
import { isAdmin } from "@/lib/roles";
import { requireRole } from "@/lib/session";
import type { LeadCardRow } from "./actions";
import { LeadsView } from "./leads-view";

export default async function LeadsPage() {
  const { user } = await requireRole("admin", "sales", "accounts", "logistics");
  const admin = isAdmin(user.role);

  const query = db
    .select({
      id: leads.id,
      userId: leads.userId,
      userName: userTable.name,
      userRole: userTable.role,
      day: leads.day,
      leadType: leads.leadType,
      name: leads.name,
      contactName: leads.contactName,
      phone: leads.phone,
      note: leads.note,
      photoDataUrl: leads.photoDataUrl,
      latitude: leads.latitude,
      longitude: leads.longitude,
      address: leads.address,
      createdAt: leads.createdAt,
    })
    .from(leads)
    .innerJoin(userTable, eq(leads.userId, userTable.id));

  const rows = admin
    ? await query.orderBy(desc(leads.createdAt)).limit(200)
    : await query.where(eq(leads.userId, user.id)).orderBy(desc(leads.createdAt)).limit(200);

  const initialLeads: LeadCardRow[] = rows.map((r) => ({
    id: r.id,
    userId: r.userId,
    userName: r.userName,
    userRole: r.userRole,
    day: r.day,
    leadType: r.leadType === "plant" ? "plant" : "individual",
    name: r.name,
    contactName: r.contactName,
    phone: r.phone,
    note: r.note,
    photoDataUrl: r.photoDataUrl,
    latitude: r.latitude,
    longitude: r.longitude,
    address: r.address,
    createdAt: r.createdAt.toISOString(),
  }));

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Leads" back={backFromMore(user.role, "/leads")} />
      <LeadsView isAdmin={admin} currentUserId={user.id} initialLeads={initialLeads} />
    </div>
  );
}
