import type { ReactNode } from "react";
import Link from "next/link";
import { MoreHorizontal } from "lucide-react";
import { AppShell, AppTitle } from "@/components/app/app-shell";
import { FloatingCta } from "@/components/app/floating-cta";
import { LangProvider, LangToggle } from "@/components/app/lang-provider";
import { NotificationBell } from "@/components/app/notification-bell";
import { RefreshButton } from "@/components/app/refresh-button";
import { navFor } from "@/lib/nav-rules";
import { can } from "@/lib/permissions";
import { hasRole, isAdmin } from "@/lib/roles";
import { requireUser } from "@/lib/session";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const { user } = await requireUser();
  const baseNav = navFor(user.role);
  const canSeeLeads = isAdmin(user.role) || hasRole(user.role, "sales");
  // Give Admin Attendance + Admin/Sales Leads right before More
  const extraTabs = [
    ...(isAdmin(user.role) ? [{ href: "/attendance", label: "Attendance", icon: "attendance" as const }] : []),
    ...(canSeeLeads ? [{ href: "/leads", label: "Leads", icon: "leads" as const }] : []),
  ];
  const nav = extraTabs.length
    ? [
        ...baseNav.filter((item) => item.href !== "/more"),
        ...extraTabs,
        ...baseNav.filter((item) => item.href === "/more"),
      ]
    : baseNav;
  const canOrder = can(user.role, "placeOrder");
  const canPayment = can(user.role, "recordReceipt");
  const canPurchase = can(user.role, "recordPurchase");

  return (
    <LangProvider>
      <AppShell
        headerLeft={<AppTitle user={user} />}
        headerRight={
          <div className="flex items-center gap-1.5">
            <LangToggle />
            <RefreshButton />
            <NotificationBell />
            {nav.length === 0 && (
              <Link
                href="/more"
                aria-label="More"
                className="inline-flex size-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <MoreHorizontal className="size-5" />
              </Link>
            )}
          </div>
        }
        nav={nav}
        floatingCta={<FloatingCta canOrder={canOrder} canPayment={canPayment} canPurchase={canPurchase} />}
      >
        {children}
      </AppShell>
    </LangProvider>
  );
}
