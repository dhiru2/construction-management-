import { asc, desc, eq, isNull } from "drizzle-orm";
import { PageHeader } from "@/components/app/page-header";
import { db } from "@/db";
import { leads, user as userTable } from "@/db/schema";
import { backFromMore } from "@/lib/nav-rules";
import { hasRole, isAdmin } from "@/lib/roles";
import { requireRole } from "@/lib/session";
import type { LeadCardRow } from "./actions";
import { LeadsView } from "./leads-view";

export type SalespersonOption = {
  id: string;
  name: string;
};

export default async function LeadsPage() {
  const { user } = await requireRole("admin", "sales");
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

  const [rows, allActiveUsers] = await Promise.all([
    admin
      ? query.orderBy(desc(leads.createdAt)).limit(300)
      : query.where(eq(leads.userId, user.id)).orderBy(desc(leads.createdAt)).limit(200),
    admin
      ? db
          .select({ id: userTable.id, name: userTable.name, role: userTable.role })
          .from(userTable)
          .where(isNull(userTable.deletedAt))
          .orderBy(asc(userTable.name))
      : Promise.resolve([]),
  ]);

  const salespeople: SalespersonOption[] = allActiveUsers
    .filter((u) => hasRole(u.role, "sales"))
    .map((u) => ({ id: u.id, name: u.name }));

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
      <LeadsView isAdmin={admin} salespeople={salespeople} initialLeads={initialLeads} />
    </div>
  );
}
