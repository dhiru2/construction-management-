import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";
import { BottomNav, type NavItem } from "./bottom-nav";
import { OfflineNotice } from "./offline-notice";
import { parseRoles } from "@/lib/roles";

const ROLE_DISPLAY: Record<string, string> = {
  admin: "Owner",
  sales: "Salesman",
  logistics: "Logistics",
  accounts: "Munim",
  retailer: "Retailer",
};

/**
 * The frame every signed-in screen sits in: a calm header, one scrolling column
 * (max 448px, centred on bigger screens) and the bottom tabs.
 */
export function AppTitle({ user }: { user?: { name: string; role?: string | null } } = {}) {
  if (!user) {
    return <span className="truncate text-lg font-extrabold tracking-tight">Sonevalley</span>;
  }
  const roles = parseRoles(user.role);
  const roleLabel =
    roles.length > 0
      ? roles.map((r) => ROLE_DISPLAY[r] ?? (r.charAt(0).toUpperCase() + r.slice(1))).join(" · ")
      : "";
  return (
    <Link href="/account" className="flex min-w-0 items-center gap-1.5 group">
      <span className="truncate text-[15px] font-bold tracking-tight text-slate-900">{user.name}</span>
      <ChevronRight className="size-3.5 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5" />
      {roleLabel && (
        <span className="shrink-0 rounded-full bg-[#D1FAE5] px-2.5 py-0.5 text-[11px] font-bold text-[#065F46]">
          {roleLabel}
        </span>
      )}
    </Link>
  );
}

export function AppShell({
  headerLeft,
  headerRight,
  nav,
  floatingCta,
  children,
}: {
  headerLeft?: ReactNode;
  headerRight?: ReactNode;
  nav: NavItem[];
  floatingCta?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col bg-[#F7F8FA]">
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-2 bg-[#F7F8FA]/90 px-4 backdrop-blur-lg">
        <div className="flex min-w-0 items-center">{headerLeft}</div>
        {headerRight}
      </header>
      <OfflineNotice />
      <main
        className={cn(
          "flex flex-1 flex-col px-4 pt-1.5",
          nav.length > 0
            ? "pb-[calc(7rem+env(safe-area-inset-bottom))]"
            : "pb-[calc(2rem+env(safe-area-inset-bottom))]",
        )}
      >
        {children}
      </main>
      {floatingCta}
      {nav.length > 0 && <BottomNav items={nav} />}
    </div>
  );
}
