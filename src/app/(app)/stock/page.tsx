import {
  ArrowLeftRight,
  PackageOpen,
  PackagePlus,
  SlidersHorizontal,
  Truck,
  Warehouse,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { PageHeader } from "@/components/app/page-header";
import { formatTonnes } from "@/lib/catalogue-rules";
import { getProducts } from "@/lib/catalogue";
import { istDayStart } from "@/lib/home-rules";
import { backFromMore } from "@/lib/nav-rules";
import { can, rolesFor } from "@/lib/permissions";
import { isAdmin } from "@/lib/roles";
import { requireRole } from "@/lib/session";
import { getBalances } from "@/lib/stock";
import { truckCounts } from "@/lib/truck-rules";
import { countDispatchedSince, getTrucks } from "@/lib/trucks";
import { cn } from "@/lib/utils";
import { formatCount } from "@/lib/words";
import { StockView } from "./stock-view";

export default async function StockPage() {
  const session = await requireRole(...rolesFor("viewStock"));
  const admin = isAdmin(session.user.role);
  const [products, balances, trucks, sentToday] = await Promise.all([
    getProducts({ activeOnly: false }),
    getBalances(),
    getTrucks(),
    countDispatchedSince(istDayStart(new Date())),
  ]);

  const godownBags = balances.filter((b) => b.kind === "godown").reduce((sum, b) => sum + b.bags, 0);
  const truckBags = balances.filter((b) => b.kind === "vehicle").reduce((sum, b) => sum + b.bags, 0);
  const { loaded } = truckCounts(trucks);

  const productMap = new Map(products.map((p) => [p.id, p]));
  const totalBags = godownBags + truckBags;
  const totalKg = balances.reduce((sum, b) => {
    const p = productMap.get(b.productId);
    return sum + b.bags * (p?.bagKg ?? 50);
  }, 0);

  const truckDrivers: Record<string, string> = {};
  for (const t of trucks) {
    if (t.driverName) {
      truckDrivers[t.number] = t.driverName;
      truckDrivers[t.id] = t.driverName;
    }
  }

  const tiles: {
    href: string;
    label: string;
    icon: LucideIcon;
    bg: string;
    text: string;
  }[] = [
    ...(can(session.user.role, "recordPurchase")
      ? [
          {
            href: "/stock/purchase",
            label: "Purchase",
            icon: PackagePlus,
            bg: "bg-emerald-500/10 dark:bg-emerald-500/20",
            text: "text-emerald-600 dark:text-emerald-400",
          },
        ]
      : []),
    ...(can(session.user.role, "dispatch")
      ? [
          {
            href: "/trucks",
            label: `Trucks (${loaded})`,
            icon: Truck,
            bg: "bg-blue-500/10 dark:bg-blue-500/20",
            text: "text-blue-600 dark:text-blue-400",
          },
        ]
      : []),
    ...(can(session.user.role, "transferStock")
      ? [
          {
            href: "/stock/transfer",
            label: "Transfer",
            icon: ArrowLeftRight,
            bg: "bg-amber-500/10 dark:bg-amber-500/20",
            text: "text-amber-600 dark:text-amber-400",
          },
        ]
      : []),
    {
      href: "/godowns",
      label: "Godowns",
      icon: Warehouse,
      bg: "bg-purple-500/10 dark:bg-purple-500/20",
      text: "text-purple-600 dark:text-purple-400",
    },
    ...(admin
      ? [
          {
            href: "/stock/opening",
            label: "Opening",
            icon: PackageOpen,
            bg: "bg-indigo-500/10 dark:bg-indigo-500/20",
            text: "text-indigo-600 dark:text-indigo-400",
          },
          {
            href: "/stock/adjust",
            label: "Adjust",
            icon: SlidersHorizontal,
            bg: "bg-rose-500/10 dark:bg-rose-500/20",
            text: "text-rose-600 dark:text-rose-400",
          },
        ]
      : []),
  ];

  return (
    <div className="flex flex-col gap-3.5">
      <PageHeader title="Stock" back={backFromMore(session.user.role, "/stock")} />

      {/* Style C: Ultra Compact 1-Row Hero Bar */}
      <div className="flex items-center justify-between gap-3 rounded-2xl bg-card p-3 shadow-card ring-1 ring-foreground/6">
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground leading-tight">
            Total Available Bags
          </p>
          <div className="flex items-baseline gap-1.5 mt-0.5">
            <span className="text-xl sm:text-2xl font-black text-foreground tabular-nums">
              {formatCount(totalBags)}
            </span>
            <span className="text-xs font-bold text-muted-foreground">
              ({formatTonnes(totalKg)})
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 text-xs font-bold">
          <Link
            href="/godowns"
            className="flex items-center gap-1.5 rounded-xl bg-muted/60 px-2.5 py-1.5 text-foreground transition-all hover:bg-muted active:scale-95"
            title="Godown stock"
          >
            <span>🏢</span>
            <span className="tabular-nums">{formatCount(godownBags)}</span>
          </Link>
          <Link
            href="/trucks"
            className="flex items-center gap-1.5 rounded-xl bg-blue-500/10 px-2.5 py-1.5 text-blue-600 dark:text-blue-400 transition-all hover:bg-blue-500/15 active:scale-95"
            title="Trucks on road"
          >
            <span>🚚</span>
            <span className="tabular-nums">{formatCount(truckBags)}</span>
            <span className="text-[10px] text-muted-foreground font-semibold hidden xs:inline">
              ({loaded})
            </span>
          </Link>
        </div>
      </div>

      {/* Tactile Quick Action Squircles */}
      {tiles.length > 0 && (
        <div
          className={cn(
            "grid gap-2",
            tiles.length === 4
              ? "grid-cols-4"
              : tiles.length === 5
                ? "grid-cols-5"
                : "grid-cols-3 sm:grid-cols-6",
          )}
        >
          {tiles.map((t) => (
            <Link
              key={t.href}
              href={t.href}
              className="group flex flex-col items-center gap-1.5 rounded-2xl bg-card p-2 shadow-card ring-1 ring-foreground/6 transition-all hover:ring-primary/40 hover:-translate-y-0.5 active:scale-95"
            >
              <span
                className={cn(
                  "flex size-10 items-center justify-center rounded-xl transition-transform group-hover:scale-105 shadow-2xs",
                  t.bg,
                  t.text,
                )}
              >
                <t.icon className="size-5" />
              </span>
              <span className="text-[11px] font-bold text-foreground truncate w-full text-center">
                {t.label}
              </span>
            </Link>
          ))}
        </div>
      )}

      {/* Product & Location Inventory List */}
      <StockView
        products={products.map((p) => ({
          id: p.id,
          name: p.name,
          brand: p.brand,
          channel: p.channel,
          typeCode: p.typeCode,
          grade: p.grade,
          bagKg: p.bagKg,
        }))}
        rows={balances.map((b) => ({
          productId: b.productId,
          placeKey: b.placeKey,
          placeName: b.placeName,
          placeKind: b.kind,
          bags: b.bags,
        }))}
        truckDrivers={truckDrivers}
      />
    </div>
  );
}
