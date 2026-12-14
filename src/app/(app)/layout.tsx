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
import { requireUser } from "@/lib/session";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const { user } = await requireUser();
  const nav = navFor(user.role);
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
