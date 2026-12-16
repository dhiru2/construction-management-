"use client";

import { CalendarCheck, ClipboardList, Home, MapPin, MoreHorizontal, Package, Receipt, Store, Truck, Wallet } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useUiLang } from "./lang-provider";

/** Icons are picked by name because components cannot be passed from server to client. */
const icons = {
  home: Home,
  orders: ClipboardList,
  stock: Package,
  money: Wallet,
  receipts: Receipt,
  retailers: Store,
  vehicles: Truck,
  attendance: CalendarCheck,
  leads: MapPin,
  more: MoreHorizontal,
};

const HI_LABELS: Record<string, string> = {
  Home: "Home",
  Orders: "Orders",
  Retailers: "Dukaan",
  Payments: "Paisa",
  Stock: "Godam",
  Trucks: "Gaadi",
  Attendance: "Haziri",
  Leads: "Leads",
  Ledger: "Khata",
  More: "More",
};

export type NavItem = { href: string; label: string; icon: keyof typeof icons };

/** Fixed bottom tabs. Calm Yojo-style outline icons with Mint/Blue active pill. */
export function BottomNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  const { lang } = useUiLang();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 bg-white/95 shadow-[0_-1px_6px_rgba(15,23,42,0.06)] backdrop-blur-lg">
      <ul className="mx-auto flex h-16 max-w-md pb-[env(safe-area-inset-bottom)] box-content">
        {items.map(({ href, label, icon }) => {
          const Icon = icons[icon];
          const active = pathname === href || pathname.startsWith(`${href}/`);
          const shownLabel = lang === "hi" ? (HI_LABELS[label] ?? label) : label;
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-16 flex-col items-center justify-center gap-0.5 font-medium transition-colors duration-150",
                  items.length > 5 ? "text-[10px]" : "text-[11px]",
                  active ? "font-bold text-[#164BB8]" : "text-slate-500 active:text-slate-900",
                )}
              >
                <span
                  className={cn(
                    "flex h-7 items-center justify-center rounded-full transition-colors duration-150",
                    items.length > 5 ? "w-10" : "w-12",
                    active ? "bg-[#D1FAE5] text-[#065F46]" : "bg-transparent",
                  )}
                >
                  <Icon
                    className="size-5"
                    strokeWidth={active ? 2.1 : 1.65}
                  />
                </span>
                <span>{shownLabel}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
