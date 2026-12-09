"use client";

import Link from "next/link";
import {
  Building2,
  ChevronDown,
  ChevronUp,
  Maximize2,
  Minimize2,
  Package,
  Pencil,
  Truck,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { EmptyState } from "@/components/app/empty-state";
import { PageHeader } from "@/components/app/page-header";
import { Sheet } from "@/components/app/sheet";
import { Stat } from "@/components/app/stat";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { activeLoadedTrucks } from "@/lib/truck-rules";
import type { TruckRow } from "@/lib/trucks";
import { useFormError } from "@/lib/use-form-error";
import { cn } from "@/lib/utils";
import { formatCount } from "@/lib/words";
import { editTruck, setTruckActive } from "./actions";

const counterClass = "rounded-2xl bg-card p-3 shadow-card ring-1 ring-foreground/6";

const PRODUCT_PALETTE = [
  { fill: "#2563eb", bg: "bg-blue-600", dot: "bg-blue-500", text: "text-blue-500" },
  { fill: "#16a34a", bg: "bg-emerald-600", dot: "bg-emerald-500", text: "text-emerald-500" },
  { fill: "#d97706", bg: "bg-amber-500", dot: "bg-amber-500", text: "text-amber-500" },
  { fill: "#9333ea", bg: "bg-purple-600", dot: "bg-purple-500", text: "text-purple-500" },
  { fill: "#e11d48", bg: "bg-rose-600", dot: "bg-rose-500", text: "text-rose-500" },
];

export function TrucksView({ rows }: { rows: TruckRow[]; initialTab?: string }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [sheet, setSheet] = useState<{ truck: TruckRow } | null>(null);
  const [expandAll, setExpandAll] = useState(false);

  const trimmed = query.trim();
  const normalized = trimmed.toUpperCase().replace(/[^A-Z0-9]/g, "");
  function matchesQuery(r: TruckRow): boolean {
    if (!trimmed) return true;
    const matchNum = normalized !== "" && r.number.toUpperCase().includes(normalized);
    const matchDriver = r.driverName.toLowerCase().includes(trimmed.toLowerCase());
    const matchPhone = r.driverPhone.includes(trimmed);
    return matchNum || matchDriver || matchPhone;
  }

  // Only loaded trucks holding bags (`bags > 0`) stay in operational UI.
  // Once bags reach 0, trucks stay in Admin Reports & CSV only.
  const visibleRows = activeLoadedTrucks(rows);
  const shown = visibleRows.filter(matchesQuery);
  const totalBagsOnTrucks = visibleRows.reduce((sum, r) => sum + r.bags, 0);

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Trucks" back="/more" />

      {/* Live Fleet Radar Banner */}
      <div className="flex items-center justify-between gap-2 rounded-2xl bg-gradient-to-r from-blue-600/10 via-indigo-600/10 to-emerald-600/10 p-3.5 ring-1 ring-primary/20">
        <div className="flex items-center gap-2">
          <span className="relative flex size-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex size-2.5 rounded-full bg-emerald-500" />
          </span>
          <span className="text-xs font-black tracking-wide uppercase text-foreground">Live Fleet Radar</span>
        </div>
        <span className="text-xs font-semibold text-muted-foreground">
          {visibleRows.length} active {visibleRows.length === 1 ? "truck" : "trucks"} on road
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Stat label="Loaded trucks" value={formatCount(visibleRows.length)} className={counterClass} />
        <Stat label="Bags on trucks" value={formatCount(totalBagsOnTrucks)} className={counterClass} />
      </div>

      {visibleRows.length > 0 && (
        <div className="flex flex-col gap-2">
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search truck no., driver, phone"
            aria-label="Search trucks"
            autoComplete="off"
          />
          <div className="flex items-center justify-between px-1 text-xs font-semibold text-muted-foreground">
            <span>
              Showing {shown.length} {shown.length === 1 ? "truck" : "trucks"}
            </span>
            <button
              type="button"
              onClick={() => setExpandAll((v) => !v)}
              className="flex items-center gap-1.5 rounded-lg bg-muted/60 px-2.5 py-1 text-foreground transition-all hover:bg-muted active:scale-95"
            >
              {expandAll ? (
                <>
                  <Minimize2 className="size-3" />
                  <span>Collapse All</span>
                </>
              ) : (
                <>
                  <Maximize2 className="size-3" />
                  <span>Expand All</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {visibleRows.length === 0 ? (
        <EmptyState
          title="No loaded trucks right now"
          action={
            <p className="max-w-xs text-xs text-muted-foreground">
              Add truck details when recording a Purchase. Once bags reach 0, trucks stay in Admin Reports &amp; CSV only.
            </p>
          }
        />
      ) : shown.length === 0 ? (
        <EmptyState title="No matching trucks" />
      ) : (
        <ul className="flex flex-col gap-3">
          {shown.map((r) => (
            <li key={r.id}>
              <TruckCard
                truck={r}
                forceExpanded={expandAll}
                onEdit={() => setSheet({ truck: r })}
              />
            </li>
          ))}
        </ul>
      )}

      <Sheet
        open={sheet !== null}
        onOpenChange={(o) => !o && setSheet(null)}
        title="Edit truck"
      >
        {sheet && (
          <TruckForm
            key={sheet.truck.id}
            initial={sheet.truck}
            onDone={() => {
              setSheet(null);
              router.refresh();
            }}
          />
        )}
      </Sheet>
    </div>
  );
}

function computeSegments(
  prods: { productId?: string; name: string; bags: number }[],
  totalBags: number,
) {
  const flatbedTotalWidth = 120;
  const flatbedStartX = 24;
  let currX = flatbedStartX;
  return prods.map((p, idx) => {
    const rawW = Math.round((p.bags / totalBags) * flatbedTotalWidth);
    const w = Math.max(22, Math.min(rawW, flatbedStartX + flatbedTotalWidth - currX));
    const x = currX;
    currX += w;
    return {
      name: p.name,
      bags: p.bags,
      x,
      w,
      fill: PRODUCT_PALETTE[idx % PRODUCT_PALETTE.length].fill,
    };
  });
}

function SimpleTruckGraphic({
  bags,
  products,
}: {
  bags: number;
  products?: { productId?: string; name: string; bags: number }[];
}) {
  const prods = (products ?? []).filter((p) => p.bags > 0);
  const totalBags = Math.max(1, bags);
  const segments = computeSegments(prods, totalBags);

  return (
    <div className="relative overflow-hidden">
      <svg
        viewBox="10 14 210 44"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-10 w-full max-w-[210px]"
        role="img"
        aria-label="Loaded Truck Graphic"
      >
        {/* Dashed Road line */}
        <line
          x1="12"
          y1="52"
          x2="216"
          y2="52"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeDasharray="6 5"
          className="text-muted-foreground/35"
        />

        {/* Flatbed Trailer Chassis */}
        <rect x="20" y="44" width="132" height="4" rx="2" className="fill-zinc-600 dark:fill-zinc-400" />

        {/* Blue Truck Cabin (Facing Right) */}
        <path
          d="M152 18 H172 C176 18 184 26 187 32 L187 44 H152 V18 Z"
          className="fill-blue-600 dark:fill-blue-500"
        />
        {/* Cabin Window */}
        <path
          d="M160 21 H172 C174 21 178 26 180 30 L180 34 H160 V21 Z"
          className="fill-sky-100 dark:fill-sky-950"
        />
        {/* Headlight */}
        <circle cx="186" cy="38" r="2.2" className="fill-amber-400" />
        {/* Front Bumper */}
        <rect x="184" y="43" width="5" height="3" rx="1" className="fill-zinc-800" />

        {/* Cargo Container(s) stacked on the bed */}
        {bags > 0 ? (
          segments.length > 1 ? (
            segments.map((seg, i) => (
              <g key={seg.name || i}>
                <rect
                  x={seg.x}
                  y="18"
                  width={seg.w - 1.5}
                  height="26"
                  rx="3"
                  fill={seg.fill}
                />
                {/* Horizontal slat highlights */}
                <line x1={seg.x + 2} y1="24" x2={seg.x + seg.w - 3.5} y2="24" stroke="#ffffff" strokeWidth="1" strokeOpacity="0.25" />
                <line x1={seg.x + 2} y1="32" x2={seg.x + seg.w - 3.5} y2="32" stroke="#ffffff" strokeWidth="1" strokeOpacity="0.25" />
                <text
                  x={seg.x + (seg.w - 1.5) / 2}
                  y="34"
                  textAnchor="middle"
                  fontSize="9.5"
                  fontWeight="900"
                  fill="#ffffff"
                >
                  {seg.bags}
                </text>
              </g>
            ))
          ) : (
            <g>
              <rect x="24" y="18" width="124" height="26" rx="3" className="fill-blue-600" />
              {/* Horizontal container slats */}
              <line x1="28" y1="24" x2="144" y2="24" stroke="#ffffff" strokeWidth="1" strokeOpacity="0.3" />
              <line x1="28" y1="32" x2="144" y2="32" stroke="#ffffff" strokeWidth="1" strokeOpacity="0.3" />
              <text x="86" y="34" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#ffffff">
                {formatCount(bags)} Bags
              </text>
            </g>
          )
        ) : (
          <rect x="24" y="41" width="124" height="3" rx="1.5" className="fill-muted-foreground/30" />
        )}

        {/* Truck Wheels */}
        <g>
          {/* Dual trailer wheels */}
          <circle cx="44" cy="48" r="6" className="fill-zinc-900 dark:fill-zinc-950" />
          <circle cx="44" cy="48" r="2.5" className="fill-zinc-300" />
          <circle cx="64" cy="48" r="6" className="fill-zinc-900 dark:fill-zinc-950" />
          <circle cx="64" cy="48" r="2.5" className="fill-zinc-300" />
          {/* Middle & Front wheels */}
          <circle cx="128" cy="48" r="6" className="fill-zinc-900 dark:fill-zinc-950" />
          <circle cx="128" cy="48" r="2.5" className="fill-zinc-300" />
          <circle cx="170" cy="48" r="6" className="fill-zinc-900 dark:fill-zinc-950" />
          <circle cx="170" cy="48" r="2.5" className="fill-zinc-300" />
        </g>
      </svg>
    </div>
  );
}

function TruckCard({
  truck: r,
  forceExpanded,
  onEdit,
}: {
  truck: TruckRow;
  forceExpanded: boolean;
  onEdit: () => void;
}) {
  const router = useRouter();
  const [localExpanded, setLocalExpanded] = useState<boolean | null>(null);
  const isExpanded = localExpanded !== null ? localExpanded : forceExpanded;
  const prods = (r.products ?? []).filter((p) => p.bags > 0);

  if (!isExpanded) {
    // Collapsed Single Row State - Clean Minimal without colored bar
    return (
      <div
        role="button"
        tabIndex={0}
        onClick={() => setLocalExpanded(true)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setLocalExpanded(true);
          }
        }}
        className="group flex items-center justify-between gap-3 rounded-2xl bg-card p-3 shadow-card ring-1 ring-foreground/6 transition-all hover:ring-primary/40 cursor-pointer"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
            <Truck className="size-4" />
          </span>
          <span className="text-base font-extrabold text-foreground tracking-wide group-hover:text-primary transition-colors truncate">
            {r.number}
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="font-black text-sm text-foreground tabular-nums">
            {formatCount(r.bags)} <span className="text-xs font-semibold text-muted-foreground">bags</span>
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setLocalExpanded(true);
            }}
            className="flex size-7 items-center justify-center rounded-lg bg-muted/60 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            aria-label={`Expand ${r.number}`}
          >
            <ChevronDown className="size-4" />
          </button>
        </div>
      </div>
    );
  }

  // Expanded Card State - Clickable anywhere to navigate to /trucks/[id]
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => router.push(`/trucks/${r.id}`)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          router.push(`/trucks/${r.id}`);
        }
      }}
      className="group relative flex flex-col gap-3 rounded-3xl bg-card p-4 shadow-card ring-1 ring-foreground/6 transition-all hover:ring-primary/40 cursor-pointer"
    >
      {/* Top Header Row */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-2xl bg-blue-500/10 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400">
            <Truck className="size-5" />
          </span>
          <span className="text-base sm:text-lg font-black tracking-wide text-foreground group-hover:text-primary transition-colors truncate">
            {r.number}
          </span>
        </div>

        {/* Right side: Bags badge + Chota Edit button + Minimize chevron */}
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="rounded-full bg-blue-500/10 px-3 py-1 text-xs font-black text-blue-600 dark:bg-blue-500/20 dark:text-blue-400 tabular-nums">
            {formatCount(r.bags)} bags
          </span>
          {/* Chota Edit Button Upar */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onEdit();
            }}
            className="flex size-7 items-center justify-center rounded-lg bg-muted/60 text-muted-foreground transition-all hover:bg-muted hover:text-foreground active:scale-95 ring-1 ring-foreground/6"
            title="Edit truck"
            aria-label="Edit truck"
          >
            <Pencil className="size-3.5" />
          </button>
          {/* Minimize Button */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setLocalExpanded(false);
            }}
            className="flex size-7 items-center justify-center rounded-lg bg-muted/60 text-muted-foreground transition-all hover:bg-muted hover:text-foreground active:scale-95 ring-1 ring-foreground/6"
            title="Minimize card"
            aria-label="Minimize card"
          >
            <ChevronUp className="size-4" />
          </button>
        </div>
      </div>

      {/* Truck Graphic Section: Truck on the Left, Live Tracking on the Right in front of it */}
      <div className="flex items-center justify-between gap-2 rounded-2xl bg-muted/30 px-2.5 py-1.5 ring-1 ring-foreground/5 transition-colors group-hover:bg-muted/50">
        <div className="min-w-0 flex-1">
          <SimpleTruckGraphic bags={r.bags} products={r.products} />
        </div>
        <span className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 dark:text-blue-400 group-hover:underline shrink-0">
          Track Live Journey ➔
        </span>
      </div>

      {/* Product Row (Clean rounded box with cube icon) */}
      {prods.length > 0 ? (
        <div className="divide-y divide-border/40 rounded-2xl bg-muted/40 p-2.5 ring-1 ring-foreground/5">
          {prods.map((p, idx) => {
            const pal = PRODUCT_PALETTE[idx % PRODUCT_PALETTE.length];
            return (
              <div
                key={p.productId || p.name}
                className="flex items-center justify-between py-1 text-xs sm:text-sm font-bold first:pt-0 last:pb-0"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className={cn("flex size-7 shrink-0 items-center justify-center rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400", pal.text)}>
                    <Package className="size-4" />
                  </span>
                  <span className="truncate text-foreground">{p.name}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0 text-muted-foreground">
                  <span className="h-3.5 w-px bg-foreground/15" />
                  <span className="font-black text-foreground tabular-nums">
                    {formatCount(p.bags)} bags
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="flex items-center justify-between rounded-2xl bg-muted/40 p-2.5 text-xs font-semibold text-muted-foreground ring-1 ring-foreground/5">
          <span>No products loaded</span>
          <span>0 bags</span>
        </div>
      )}

      {/* Operational Action Buttons: [Unload] and [Dispatch] */}
      {r.bags > 0 && (
        <div className="grid grid-cols-2 gap-2.5 pt-0.5">
          <Link
            href={`/stock/transfer?from=vehicle:${r.id}`}
            onClick={(e) => e.stopPropagation()}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-blue-500/25 bg-blue-500/10 px-4 py-2.5 text-sm font-black text-blue-600 dark:text-blue-400 transition-all hover:bg-blue-500/15 active:scale-95 shadow-2xs"
          >
            <Building2 className="size-4" />
            Unload
          </Link>
          <Link
            href={`/dispatch?truck=${encodeURIComponent(r.number)}`}
            onClick={(e) => e.stopPropagation()}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-blue-600 px-4 py-2.5 text-sm font-black text-white shadow-xs transition-all hover:bg-blue-700 active:scale-95"
          >
            <Truck className="size-4" />
            Dispatch
          </Link>
        </div>
      )}
    </div>
  );
}

function TruckForm({
  initial,
  onDone,
}: {
  initial: TruckRow;
  onDone: () => void;
}) {
  const [driverName, setDriverName] = useState(initial.driverName ?? "");
  const [driverPhone, setDriverPhone] = useState(initial.driverPhone ?? "");
  const [active, setActive] = useState(initial.active);
  const { error, setError, clearError } = useFormError([driverName, driverPhone, active]);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    clearError();
    setPending(true);
    try {
      const res = await editTruck(initial.id, {
        number: initial.number,
        driverName,
        driverPhone,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      if (active !== initial.active) {
        const actRes = await setTruckActive(initial.id, active);
        if (!actRes.ok) {
          setError(actRes.error);
          return;
        }
      }
      onDone();
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      {error && <p className="text-sm font-semibold text-destructive">{error}</p>}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="truck-num">Truck Number</Label>
        <Input id="truck-num" value={initial.number} disabled className="bg-muted" />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="truck-driver">Driver Name</Label>
        <Input
          id="truck-driver"
          value={driverName}
          onChange={(e) => setDriverName(e.target.value)}
          placeholder="e.g. Ramesh Yadav"
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="truck-phone">Driver Phone</Label>
        <Input
          id="truck-phone"
          type="tel"
          value={driverPhone}
          onChange={(e) => setDriverPhone(e.target.value)}
          placeholder="10-digit mobile"
        />
      </div>
      <div className="flex items-center justify-between rounded-xl bg-muted/40 p-3 ring-1 ring-foreground/6">
        <div>
          <span className="text-sm font-bold text-foreground">Truck Active Status</span>
          <p className="text-xs text-muted-foreground">Active trucks appear in daily operations</p>
        </div>
        <input
          type="checkbox"
          checked={active}
          onChange={(e) => setActive(e.target.checked)}
          className="size-5 rounded accent-primary cursor-pointer"
        />
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? "Saving..." : "Save changes"}
        </Button>
      </div>
    </form>
  );
}
