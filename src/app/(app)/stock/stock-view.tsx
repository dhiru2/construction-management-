"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { EmptyState } from "@/components/app/empty-state";
import { SelectField } from "@/components/app/select-field";
import {
  CHANNEL_LABELS,
  formatTonnes,
  hasManyBrands,
  PRODUCT_CHANNELS,
  type ProductChannel,
} from "@/lib/catalogue-rules";
import {
  brandNames,
  NO_FILTERS,
  stockByPlace,
  stockByProduct,
  stockTotal,
  typeCodes,
  type StockFilters,
  type StockProduct,
  type StockRow,
} from "@/lib/stock-view-rules";
import { cn } from "@/lib/utils";
import { formatCount } from "@/lib/words";

type View = "product" | "place";

function getBrandBadge(name: string) {
  const lower = name.toLowerCase();
  if (lower.includes("plus") || lower.includes("champion plus")) {
    return { label: "P+", bg: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400" };
  }
  if (lower.includes("duratech")) {
    return { label: "PD", bg: "bg-amber-500/15 text-amber-700 dark:text-amber-400" };
  }
  if (lower.includes("opc") || lower.includes("33") || lower.includes("43") || lower.includes("53")) {
    const match = name.match(/\b(33|43|53)\b/);
    return { label: match ? match[1] : "OPC", bg: "bg-blue-500/15 text-blue-700 dark:text-blue-400" };
  }
  if (lower.includes("champion")) {
    return { label: "PC", bg: "bg-indigo-500/15 text-indigo-700 dark:text-indigo-400" };
  }
  const clean = name.replace(/[^A-Za-z0-9]/g, "").slice(0, 2).toUpperCase();
  return { label: clean || "CM", bg: "bg-blue-500/10 text-blue-600 dark:text-blue-400" };
}

/** Stock by product or by place, with brand, Trade / Non-trade and type filters. */
export function StockView({
  products,
  rows,
  truckDrivers = {},
}: {
  products: StockProduct[];
  rows: StockRow[];
  truckDrivers?: Record<string, string>;
}) {
  const view: View = useSearchParams().get("view") === "place" ? "place" : "product";
  function setView(next: View) {
    const params = new URLSearchParams(window.location.search);
    if (next === "place") params.set("view", "place");
    else params.delete("view");
    const query = params.toString();
    window.history.replaceState(null, "", query ? `?${query}` : window.location.pathname);
  }

  const [filters, setFilters] = useState<StockFilters>(NO_FILTERS);
  const total = stockTotal(rows, products, filters);
  const isFiltered =
    filters.brand !== "all" || filters.channel !== "all" || filters.typeCode !== "all";

  const brands = brandNames(rows, products);
  const bySection = view === "product" ? stockByProduct(rows, products, filters) : [];
  const byPlace = view === "place" ? stockByPlace(rows, products, filters) : [];
  const empty = view === "product" ? bySection.length === 0 : byPlace.length === 0;

  return (
    <div className="flex flex-col gap-3.5">
      {/* Sleek Segmented View Toggle */}
      <div className="inline-flex w-full rounded-2xl bg-muted/60 p-1 font-bold text-xs">
        <button
          type="button"
          role="tab"
          aria-selected={view === "product"}
          className={cn(
            "flex-1 py-1.5 rounded-xl transition-all font-extrabold text-center",
            view === "product"
              ? "bg-card text-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground",
          )}
          onClick={() => setView("product")}
        >
          By product
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={view === "place"}
          className={cn(
            "flex-1 py-1.5 rounded-xl transition-all font-extrabold text-center",
            view === "place"
              ? "bg-card text-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground",
          )}
          onClick={() => setView("place")}
        >
          By place
        </button>
      </div>

      {/* Filter Row */}
      <div className="flex flex-col gap-2">
        {hasManyBrands(brands) && (
          <SelectField
            label="Brand"
            value={filters.brand}
            onChange={(v) => setFilters({ ...filters, brand: v })}
            options={[{ value: "all", label: "All" }, ...brands.map((b) => ({ value: b, label: b }))]}
          />
        )}
        <div className="grid grid-cols-2 gap-2">
          <SelectField
            label="Trade / Non-trade"
            value={filters.channel}
            onChange={(v) => setFilters({ ...filters, channel: v as "all" | ProductChannel })}
            options={[
              { value: "all", label: "All" },
              ...PRODUCT_CHANNELS.map((c) => ({ value: c, label: CHANNEL_LABELS[c] })),
            ]}
          />
          <SelectField
            label="Type"
            value={filters.typeCode}
            onChange={(v) => setFilters({ ...filters, typeCode: v })}
            options={[
              { value: "all", label: "All" },
              ...typeCodes(products).map((t) => ({ value: t, label: t })),
            ]}
          />
        </div>
      </div>

      {/* Filtered Result Indicator (Shows only when filter is active) */}
      {isFiltered && (
        <div className="flex items-center justify-between rounded-xl bg-muted/50 px-3 py-2 text-xs font-semibold text-muted-foreground ring-1 ring-foreground/6">
          <span>Filtered Inventory:</span>
          <span className="font-bold text-foreground tabular-nums">
            {formatCount(total.bags)} bags ({formatTonnes(total.kg)})
          </span>
        </div>
      )}

      {empty && <EmptyState title="No stock found for selected filters" />}

      {/* By Product View: High-Density Balanced Cards */}
      {bySection.map((s) => (
        <section key={s.label} className="flex flex-col gap-2">
          {bySection.length > 1 && (
            <h2 className="text-xs font-extrabold tracking-wide uppercase text-muted-foreground px-1">
              {s.label}
            </h2>
          )}
          <ul className="flex flex-col gap-2.5">
            {s.items.map((i) => {
              const badge = getBrandBadge(i.product.name);
              return (
                <li
                  key={i.product.id}
                  className="flex flex-col gap-2.5 rounded-2xl bg-card p-3.5 shadow-card ring-1 ring-foreground/6 transition-all hover:ring-primary/40"
                >
                  {/* Top Row: Name + Tag on left, Quantity + MT on right */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={cn(
                          "flex size-8 shrink-0 items-center justify-center rounded-xl font-black text-xs shadow-2xs",
                          badge.bg,
                        )}
                      >
                        {badge.label}
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-sm font-extrabold text-foreground truncate">
                          {i.product.name}
                        </h3>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                          {i.product.channel === "trade" ? "Trade" : "Non-trade"}
                          {i.product.grade && ` • ${i.product.grade}`}
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm sm:text-base font-black text-foreground tabular-nums">
                        {formatCount(i.bags)}{" "}
                        <span className="text-xs font-semibold text-muted-foreground">bags</span>
                      </p>
                      <p className="text-[10px] font-bold text-muted-foreground tabular-nums">
                        {formatTonnes(i.kg)}
                      </p>
                    </div>
                  </div>

                  {/* Location Pills: Godown vs Truck with Driver Name */}
                  <div className="space-y-1.5 pt-0.5">
                    {i.places.map((p) => {
                      const isVehicle = p.kind === "vehicle";
                      const driver = isVehicle
                        ? truckDrivers[p.name] || truckDrivers[p.key]
                        : null;
                      return (
                        <div
                          key={p.key}
                          className="flex items-center justify-between rounded-xl bg-muted/40 px-2.5 py-1.5 ring-1 ring-foreground/5 text-xs"
                        >
                          <div className="flex items-center gap-1.5 font-semibold text-foreground min-w-0 truncate">
                            <span
                              className={
                                isVehicle
                                  ? "text-blue-600 dark:text-blue-400"
                                  : "text-amber-600 dark:text-amber-400"
                              }
                            >
                              {isVehicle ? "🚚" : "🏢"}
                            </span>
                            <span className="font-extrabold truncate">
                              {isVehicle ? `Truck ${p.name}` : p.name}
                            </span>
                            {driver && (
                              <>
                                <span className="text-muted-foreground/60">•</span>
                                <span className="text-muted-foreground truncate">
                                  Driver: {driver}
                                </span>
                              </>
                            )}
                            {!isVehicle && (
                              <span className="text-[10px] text-muted-foreground font-medium">
                                (Godown)
                              </span>
                            )}
                          </div>
                          <span className="font-black text-foreground tabular-nums shrink-0 ml-2">
                            {formatCount(p.bags)} bags
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ))}

      {/* By Place View: Cards for Godowns & Loaded Trucks */}
      {byPlace.length > 0 && (
        <ul className="flex flex-col gap-2.5">
          {byPlace.map((c) => {
            const isVehicle = c.kind === "vehicle";
            const driver = isVehicle ? truckDrivers[c.name] || truckDrivers[c.key] : null;
            return (
              <li
                key={c.key}
                className="flex flex-col gap-2.5 rounded-2xl bg-card p-3.5 shadow-card ring-1 ring-foreground/6 transition-all hover:ring-primary/40"
              >
                {/* Place Header: Icon + Name + Driver on left, Total bags + MT on right */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={cn(
                        "flex size-8 shrink-0 items-center justify-center rounded-xl text-base shadow-2xs",
                        isVehicle
                          ? "bg-blue-500/10 text-blue-600 dark:text-blue-400"
                          : "bg-amber-500/10 text-amber-600 dark:text-amber-400",
                      )}
                    >
                      {isVehicle ? "🚚" : "🏢"}
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-sm font-extrabold text-foreground truncate">
                        {isVehicle ? `Truck ${c.name}` : c.name}
                      </h3>
                      <p className="text-[10px] font-bold text-muted-foreground truncate">
                        {isVehicle
                          ? driver
                            ? `Driver: ${driver}`
                            : "Vehicle Transit"
                          : "Warehouse / Godown"}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm sm:text-base font-black text-foreground tabular-nums">
                      {formatCount(c.bags)}{" "}
                      <span className="text-xs font-semibold text-muted-foreground">bags</span>
                    </p>
                    <p className="text-[10px] font-bold text-muted-foreground tabular-nums">
                      {formatTonnes(c.kg)}
                    </p>
                  </div>
                </div>

                {/* Products inside this Place */}
                <div className="space-y-1.5 pt-0.5">
                  {c.lines.map((l) => {
                    const badge = getBrandBadge(l.product.name);
                    return (
                      <div
                        key={l.product.id}
                        className="flex items-center justify-between rounded-xl bg-muted/40 px-2.5 py-1.5 ring-1 ring-foreground/5 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0 truncate">
                          <span
                            className={cn(
                              "flex size-5 shrink-0 items-center justify-center rounded-md font-black text-[9px]",
                              badge.bg,
                            )}
                          >
                            {badge.label}
                          </span>
                          <span className="font-semibold text-foreground truncate">
                            {l.product.name}
                          </span>
                        </div>
                        <span className="font-black text-foreground tabular-nums shrink-0 ml-2">
                          {formatCount(l.bags)} bags
                        </span>
                      </div>
                    );
                  })}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
