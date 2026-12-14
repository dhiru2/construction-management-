"use client";

import { ChevronDown, MapPin, Minus, Plus, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useState, type ReactNode } from "react";
import { FormHint } from "@/components/app/form-hint";
import { GroupCaption } from "@/components/app/group-caption";
import { useUiLang } from "@/components/app/lang-provider";
import { PageHeader } from "@/components/app/page-header";
import { PinnedAction } from "@/components/app/pinned-action";
import { RateField } from "@/components/app/rate-field";
import { RateHints, StockHintLine } from "@/components/app/rate-hints";
import { Sheet } from "@/components/app/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { firstMissing } from "@/lib/form-rules";
import { formatINR } from "@/lib/money";
import {
  addDaysToKey,
  DELIVER_TO,
  DELIVER_TO_LABELS,
  MAX_ORDER_NOTE,
  MAX_RECEIVER_NAME,
  MAX_REQUIRED_BY_DAYS,
  MAX_SITE_ADDRESS,
  ORDER_SOURCE_LABELS,
  STAFF_ORDER_SOURCES,
  type DeliverTo,
} from "@/lib/order-delivery-rules";
import { groupPickerRetailers } from "@/lib/retailer-rules";
import { useFormError } from "@/lib/use-form-error";
import { useSubmit } from "@/lib/use-submit";
import { cn } from "@/lib/utils";
import { placeOrder } from "../actions";
import { getOrderHints, type OrderHints } from "../hints-actions";

type Retailer = {
  id: string;
  name: string;
  place: string;
  phone?: string | null;
  address?: string | null;
  pincode?: string | null;
  mine?: boolean;
  creditStatus?: string | null;
};
type Product = { id: string; name: string; channel: string; brand: string };

function creditDotColor(status?: string | null) {
  if (status === "blocked") return "bg-[#DC2626]";
  if (status === "hold") return "bg-amber-500";
  return "bg-[#047857]";
}

function Field({ label, children }: { label: string; children: (id: string) => ReactNode }) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id} className="text-xs font-bold text-slate-600">
        {label}
      </Label>
      {children(id)}
    </div>
  );
}

export function NewOrderForm({
  retailers,
  products,
  fixedRetailerId,
  initialRetailerId = null,
  askRate,
  defaultSource,
  todayKey,
  groupMine = false,
}: {
  retailers: Retailer[];
  products: Product[];
  fixedRetailerId: string | null;
  initialRetailerId?: string | null;
  askRate: boolean;
  defaultSource: string | null;
  todayKey: string;
  groupMine?: boolean;
}) {
  const router = useRouter();
  const { t } = useUiLang();
  const initialSelected = fixedRetailerId ?? initialRetailerId;
  const [retailerId, setRetailerId] = useState<string | null>(initialSelected);
  const [step, setStep] = useState<1 | 2>(initialSelected ? 2 : 1);
  const [productId, setProductId] = useState<string | null>(products[0]?.id ?? null);
  const [bags, setBags] = useState("50");
  const [rate, setRate] = useState("");
  const [open, setOpen] = useState(false);
  const [showMore, setShowMore] = useState(false);
  const [search, setSearch] = useState("");
  const [source, setSource] = useState(defaultSource ?? "");
  const [deliverTo, setDeliverTo] = useState<DeliverTo>("shop");
  const [siteAddress, setSiteAddress] = useState("");
  const [receiverName, setReceiverName] = useState("");
  const [receiverPhone, setReceiverPhone] = useState("");
  const [requiredBy, setRequiredBy] = useState("");
  const [shopNote, setShopNote] = useState("");
  const [staffNote, setStaffNote] = useState("");

  const { error, setError, clearError } = useFormError([
    retailerId,
    productId,
    bags,
    rate,
    source,
    deliverTo,
    siteAddress,
    receiverName,
    receiverPhone,
    requiredBy,
    shopNote,
    staffNote,
  ]);
  const staff = defaultSource !== null;
  const { pending, run } = useSubmit();
  const [hints, setHints] = useState<{ key: string; data: OrderHints | null } | null>(null);
  const hintKey = `${retailerId ?? ""}:${productId ?? ""}`;

  useEffect(() => {
    if (!askRate || !productId) return;
    let stale = false;
    getOrderHints({ retailerId, productId })
      .then((data) => {
        if (!stale) setHints({ key: `${retailerId ?? ""}:${productId}`, data });
      })
      .catch(() => {
        if (!stale) setHints({ key: `${retailerId ?? ""}:${productId}`, data: null });
      });
    return () => {
      stale = true;
    };
  }, [askRate, retailerId, productId]);
  const current = hints?.key === hintKey ? hints.data : null;

  const retailer = retailers.find((r) => r.id === retailerId);
  const q = search.trim().toLowerCase();
  const shown = q ? retailers.filter((r) => `${r.name} ${r.place}`.toLowerCase().includes(q)) : retailers;
  const groups = groupMine ? groupPickerRetailers(retailers, search) : null;

  const pickRetailer = (r: Retailer) => {
    setRetailerId(r.id);
    setOpen(false);
    setSearch("");
    setStep(2);
  };

  const shopRow = (r: Retailer) => (
    <li key={r.id}>
      <button
        type="button"
        onClick={() => pickRetailer(r)}
        className={cn(
          "flex min-h-13 w-full items-center justify-between gap-3 rounded-2xl bg-white px-4 py-3 text-left shadow-[0_1px_3px_rgba(15,23,42,0.06)] transition-transform active:scale-[0.99]",
          retailerId === r.id && "ring-2 ring-[#164BB8]",
        )}
      >
        <div className="flex min-w-0 items-center gap-3">
          <span className={cn("size-2.5 shrink-0 rounded-full", creditDotColor(r.creditStatus))} />
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-[#0F172A]">{r.name}</p>
            {r.place && <p className="truncate text-xs text-slate-500">{r.place}</p>}
          </div>
        </div>
        {r.creditStatus === "blocked" && (
          <span className="shrink-0 rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-bold text-[#DC2626]">
            {t("Blocked", "Band")}
          </span>
        )}
      </button>
    </li>
  );

  const bagsNum = Number(bags || 0);
  const rateNum = Number(rate || 0);
  const liveTotalPaise = bagsNum > 0 && rateNum > 0 ? Math.round(bagsNum * rateNum * 100) : 0;

  const adjustBags = (delta: number) => {
    const next = Math.max(0, bagsNum + delta);
    setBags(next === 0 ? "" : String(next));
  };

  const site = deliverTo === "site";
  const hint = firstMissing([
    [!retailerId, t("Pick a shop first", "Pehle dukaan chunein")],
    [bagsNum <= 0, t("Enter number of bags", "Bori ki sankhya dalein")],
    [site && !siteAddress.trim(), t("Enter site address", "Site ka pata dalein")],
    [site && !receiverPhone.trim(), t("Enter receiver phone", "Lene wale ka phone dalein")],
  ]);

  function submit() {
    clearError();
    run(
      (requestId) =>
        placeOrder({
          retailerId,
          productId,
          bags: bagsNum,
          rateRupees: askRate ? rate : undefined,
          deliverTo,
          siteAddress: site ? siteAddress : "",
          receiverName,
          receiverPhone,
          requiredBy,
          source: staff ? source : undefined,
          shopNote,
          staffNote: staff ? staffNote : undefined,
          requestId,
        }),
      (res) => {
        if (res.ok) router.push("/orders");
        else setError(res.error);
      },
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title={t("New order", "Naya Order")} back="/orders" />

      {/* Guided Step Indicator */}
      {!fixedRetailerId && (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setStep(1)}
            className={cn(
              "flex-1 rounded-full py-1.5 text-xs font-bold transition-colors",
              step === 1 ? "bg-[#164BB8] text-white" : "bg-[#D1FAE5] text-[#065F46]",
            )}
          >
            1. {t("Pick Shop", "Dukaan Chunein")}
          </button>
          <button
            type="button"
            disabled={!retailerId}
            onClick={() => retailerId && setStep(2)}
            className={cn(
              "flex-1 rounded-full py-1.5 text-xs font-bold transition-colors disabled:opacity-50",
              step === 2 ? "bg-[#164BB8] text-white" : "bg-white text-slate-500",
            )}
          >
            2. {t("Brand & Bags", "Brand aur Bori")}
          </button>
        </div>
      )}

      {/* STEP 1: Search & Pick Shop with Traffic-Light Dot */}
      {step === 1 && !fixedRetailerId && (
        <div className="flex flex-col gap-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("Search shop name or place...", "Dukaan ya jagah khojein...")}
              autoComplete="off"
              className="h-12 rounded-2xl border-0 bg-white pl-10 shadow-[0_1px_3px_rgba(15,23,42,0.06)]"
            />
          </div>

          {groups ? (
            <div className="flex flex-col gap-4">
              {[
                { label: t("My Shops", "Meri Dukaan"), rows: groups.mine },
                { label: t("Other Shops", "Doosri Dukaan"), rows: groups.other },
              ]
                .filter((g) => g.rows.length > 0)
                .map((g) => (
                  <section key={g.label} className="flex flex-col gap-2">
                    <GroupCaption as="h3" label={g.label} />
                    <ul className="flex flex-col gap-2">{g.rows.map(shopRow)}</ul>
                  </section>
                ))}
              {groups.mine.length + groups.other.length === 0 && (
                <p className="py-6 text-center text-sm text-slate-400">No match</p>
              )}
            </div>
          ) : (
            <ul className="flex flex-col gap-2">
              {shown.map(shopRow)}
              {shown.length === 0 && <li className="py-6 text-center text-sm text-slate-400">No match</li>}
            </ul>
          )}
        </div>
      )}

      {/* STEP 2: Brand Cards + +/- Bag Counter + Live Total */}
      {(step === 2 || fixedRetailerId) && (
        <div className="flex flex-col gap-4">
          {/* Selected Shop Summary Pill */}
          {retailer && (
            <div className="flex items-center justify-between rounded-2xl bg-white p-3.5 shadow-[0_1px_3px_rgba(15,23,42,0.06)]">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className={cn("size-2.5 shrink-0 rounded-full", creditDotColor(retailer.creditStatus))} />
                <div className="min-w-0">
                  <p className="truncate text-sm font-extrabold text-[#0F172A]">{retailer.name}</p>
                  {retailer.place && <p className="truncate text-xs text-slate-500">{retailer.place}</p>}
                </div>
              </div>
              {!fixedRetailerId && (
                <button
                  type="button"
                  onClick={() => setOpen(true)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-[#164BB8]"
                >
                  {t("Change", "Badlein")}
                  <ChevronDown className="size-3.5" />
                </button>
              )}
            </div>
          )}

          {/* Brand / Product Visual Cards */}
          <div className="flex flex-col gap-2">
            <Label className="text-xs font-bold text-slate-600">{t("Select Cement", "Cement Chunein")}</Label>
            <div className="grid grid-cols-2 gap-2">
              {products.map((p) => {
                const active = p.id === productId;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setProductId(p.id)}
                    className={cn(
                      "flex flex-col items-start rounded-2xl p-3 text-left shadow-[0_1px_3px_rgba(15,23,42,0.06)] transition-all active:scale-[0.98]",
                      active ? "bg-[#164BB8] text-white" : "bg-white text-[#0F172A]",
                    )}
                  >
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-[10px] font-bold uppercase",
                        active ? "bg-white/20 text-white" : "bg-[#D1FAE5] text-[#065F46]",
                      )}
                    >
                      {p.brand}
                    </span>
                    <span className="mt-1.5 line-clamp-2 text-xs font-extrabold leading-snug">{p.name}</span>
                  </button>
                );
              })}
            </div>
            {askRate && <StockHintLine stockBags={current?.stockBags ?? null} bags={bagsNum} />}
          </div>

          {/* Bag Counter with +/- Stepper & Quick Chips */}
          <div className="rounded-2xl bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.06)]">
            <div className="flex items-center justify-between">
              <Label htmlFor="order-bags" className="text-xs font-bold text-slate-600">
                {t("Bags (Bori)", "Bori ki Sankhya")}
              </Label>
              {liveTotalPaise > 0 && (
                <span className="rounded-full bg-[#D1FAE5] px-2.5 py-0.5 text-xs font-extrabold text-[#065F46] tabular">
                  {t("Total:", "Kul:")} {formatINR(liveTotalPaise, { hidePaise: true })}
                </span>
              )}
            </div>

            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                onClick={() => adjustBags(-10)}
                className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 active:scale-95"
                aria-label="Decrease 10 bags"
              >
                <Minus className="size-5" />
              </button>
              <Input
                id="order-bags"
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                placeholder="0"
                value={bags}
                onChange={(e) => setBags(e.target.value.replace(/\D/g, "").slice(0, 6))}
                autoComplete="off"
                className="h-12 border-0 bg-slate-50 text-center text-2xl font-black text-[#0F172A] tabular"
              />
              <button
                type="button"
                onClick={() => adjustBags(10)}
                className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-[#D1FAE5] text-[#065F46] active:scale-95"
                aria-label="Increase 10 bags"
              >
                <Plus className="size-5" />
              </button>
            </div>

            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {[25, 50, 100, 200, 500].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setBags(String(preset))}
                  className={cn(
                    "rounded-full px-3 py-1 text-xs font-bold tabular transition-colors",
                    bagsNum === preset ? "bg-[#164BB8] text-white" : "bg-slate-100 text-slate-600",
                  )}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          {askRate && (
            <div className="rounded-2xl bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.06)]">
              <RateField value={rate} onChange={setRate} bags={bagsNum}>
                <RateHints hint={current?.rate ?? null} rateText={rate} />
              </RateField>
            </div>
          )}

          {/* Deliver To Segmented Pill */}
          <div className="rounded-2xl bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.06)]">
            <Label className="text-xs font-bold text-slate-600">{t("Deliver to", "Kahan Bhejna Hai")}</Label>
            <div className="mt-2 grid grid-cols-2 gap-1.5 rounded-full bg-slate-100 p-1">
              {DELIVER_TO.map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setDeliverTo(v)}
                  className={cn(
                    "rounded-full py-2 text-xs font-bold transition-colors",
                    deliverTo === v ? "bg-[#D1FAE5] text-[#065F46]" : "text-slate-600",
                  )}
                >
                  {DELIVER_TO_LABELS[v]}
                </button>
              ))}
            </div>

            {!site && retailer && (
              <div className="mt-3 flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-500">
                <MapPin className="mt-0.5 size-4 shrink-0 text-[#164BB8]" />
                <span>{[retailer.address, retailer.place, retailer.pincode].filter(Boolean).join(", ") || "Shop address"}</span>
              </div>
            )}

            {site && (
              <div className="mt-3 flex flex-col gap-3">
                <Field label={t("Site address", "Site ka Pata")}>
                  {(id) => (
                    <Input
                      id={id}
                      value={siteAddress}
                      onChange={(e) => setSiteAddress(e.target.value)}
                      maxLength={MAX_SITE_ADDRESS}
                      autoComplete="off"
                    />
                  )}
                </Field>
                <Field label={t("Receiver name (optional)", "Lene wale ka Naam")}>
                  {(id) => (
                    <Input
                      id={id}
                      value={receiverName}
                      onChange={(e) => setReceiverName(e.target.value)}
                      maxLength={MAX_RECEIVER_NAME}
                      autoComplete="off"
                    />
                  )}
                </Field>
                <Field label={t("Receiver phone", "Lene wale ka Phone")}>
                  {(id) => (
                    <Input
                      id={id}
                      type="tel"
                      inputMode="numeric"
                      value={receiverPhone}
                      onChange={(e) => setReceiverPhone(e.target.value)}
                      maxLength={16}
                      autoComplete="off"
                    />
                  )}
                </Field>
              </div>
            )}
          </div>

          {/* Collapsible Optional Fields */}
          <button
            type="button"
            onClick={() => setShowMore((v) => !v)}
            className="text-left text-xs font-bold text-[#164BB8]"
          >
            {showMore
              ? t("− Hide extra options", "− Extra options chhupayein")
              : t("+ Needed date, Source & Notes (optional)", "+ Date, Source aur Note jodein (optional)")}
          </button>

          {showMore && (
            <div className="flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.06)]">
              <Field label={t("Needed by (optional)", "Kab tak Chahiye")}>
                {(id) => (
                  <Input
                    id={id}
                    type="date"
                    value={requiredBy}
                    min={todayKey}
                    max={addDaysToKey(todayKey, MAX_REQUIRED_BY_DAYS)}
                    onChange={(e) => setRequiredBy(e.target.value)}
                  />
                )}
              </Field>

              {staff && (
                <div>
                  <Label className="text-xs font-bold text-slate-600">{t("Order Source", "Order Kahan Se Aaya")}</Label>
                  <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                    {STAFF_ORDER_SOURCES.map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => setSource(v)}
                        className={cn(
                          "rounded-xl py-2 text-xs font-bold",
                          source === v ? "bg-[#D1FAE5] text-[#065F46]" : "bg-slate-100 text-slate-600",
                        )}
                      >
                        {ORDER_SOURCE_LABELS[v]}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <Field label={staff ? t("Note for shop (optional)", "Dukaan ke liye Note") : t("Note (optional)", "Note")}>
                {(id) => (
                  <Input
                    id={id}
                    value={shopNote}
                    onChange={(e) => setShopNote(e.target.value)}
                    maxLength={MAX_ORDER_NOTE}
                    autoComplete="off"
                  />
                )}
              </Field>

              {staff && (
                <Field label={t("Staff note (optional)", "Staff Note")}>
                  {(id) => (
                    <Input
                      id={id}
                      value={staffNote}
                      onChange={(e) => setStaffNote(e.target.value)}
                      maxLength={MAX_ORDER_NOTE}
                      autoComplete="off"
                    />
                  )}
                </Field>
              )}
            </div>
          )}

          {error && <p className="text-sm font-medium text-[#DC2626]">{error}</p>}

          <PinnedAction>
            <FormHint>{hint}</FormHint>
            <Button
              onClick={submit}
              disabled={pending || hint !== null}
              className="h-12 rounded-full bg-[#164BB8] text-sm font-bold text-white hover:bg-[#164BB8]/90"
            >
              {pending ? t("Placing...", "Bhej rahe hain...") : t("Place Order", "Order Pakka Karein")}
            </Button>
          </PinnedAction>
        </div>
      )}

      {/* Bottom Sheet for Quick Shop Switch */}
      <Sheet open={open} onOpenChange={setOpen} title={t("Pick Shop", "Dukaan Chunein")}>
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t("Search...", "Khojein...")}
          autoComplete="off"
          className="mb-3"
        />
        <ul className="flex flex-col gap-2 pb-4">
          {shown.map(shopRow)}
          {shown.length === 0 && <li className="py-6 text-center text-slate-400">No match</li>}
        </ul>
      </Sheet>
    </div>
  );
}
