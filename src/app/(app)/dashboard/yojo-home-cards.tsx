"use client";

import {
  ArrowRight,
  BadgeCheck,
  Building2,
  Check,
  ChevronRight,
  ClipboardList,
  Grid2x2,
  IndianRupee,
  Package,
  PackagePlus,
  ShoppingCart,
  Store,
  Truck,
  Users,
  Warehouse,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { useUiLang } from "@/components/app/lang-provider";
import { cn } from "@/lib/utils";
import { formatINR } from "@/lib/money";
import type {
  CashPeriodKey,
  CashPeriodSummary,
  LogisticsPeriodSummary,
  SalesmanPeriodSummary,
  SalesPeriodSummary,
} from "@/lib/owner-home";
import { decideOrder } from "../orders/actions";
import { verifyOnline } from "../receipts/actions";
import { answerHandover } from "../wallet/actions";

const num = (v: number) => new Intl.NumberFormat("en-IN").format(v);

/** Segmented Approval Card for Owner Home: Hold | Approve mint-green pill */
export function OwnerApprovalRow({
  id,
  retailerName,
  retailerPlace,
  productName,
  bags,
  ratePaise,
  totalText,
}: {
  id: string;
  retailerName: string;
  retailerPlace: string;
  productName: string;
  bags: number;
  ratePaise: number | null;
  totalText: string | null;
}) {
  const router = useRouter();
  const { t } = useUiLang();
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);

  function handleApprove() {
    if (ratePaise == null) {
      router.push(`/orders/${id}`);
      return;
    }
    setErr(null);
    start(async () => {
      const res = await decideOrder(id, "approved", null, "", ratePaise, null);
      if (!res.ok) {
        if ("needsOverride" in res && res.needsOverride) {
          router.push("/approvals");
          return;
        }
        setErr(res.error);
      }
      router.refresh();
    });
  }

  return (
    <div className="rounded-2xl bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.06)]">
      <div className="flex items-start justify-between gap-3">
        <Link href={`/orders/${id}`} className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-bold text-[#0F172A]">{retailerName}</p>
          <p className="mt-0.5 truncate text-xs text-slate-500">
            {retailerPlace} · {productName} · {num(bags)} {t("bags", "bori")}
          </p>
          {totalText && <p className="mt-1 text-sm font-extrabold text-[#0F172A] tabular">{totalText}</p>}
        </Link>

        {/* Segmented Hold | Approve Mint Pill */}
        <div className="inline-flex shrink-0 items-center rounded-full bg-slate-100 p-1">
          <Link
            href="/approvals"
            className="rounded-full px-3 py-1.5 text-xs font-bold text-slate-600 transition-colors hover:text-slate-900"
          >
            {t("Hold", "Roko")}
          </Link>
          <button
            type="button"
            disabled={pending}
            onClick={handleApprove}
            className="rounded-full bg-[#D1FAE5] px-3.5 py-1.5 text-xs font-bold text-[#065F46] transition-transform active:scale-95 disabled:opacity-60"
          >
            {pending ? "..." : t("Approve", "Manzoor")}
          </button>
        </div>
      </div>
      {err && <p className="mt-2 text-xs font-medium text-[#DC2626]">{err}</p>}
    </div>
  );
}

/** Segmented Online/UTR Verify Card for Munim Home: Reject | Verify mint pill */
export function MunimVerifyRow({
  id,
  retailerName,
  amountText,
  receivedOn,
}: {
  id: string;
  retailerName: string;
  amountText: string;
  receivedOn: string;
}) {
  const router = useRouter();
  const { t } = useUiLang();
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);

  function handleVerify() {
    setErr(null);
    start(async () => {
      const res = await verifyOnline(id);
      if (!res.ok) setErr(res.error);
      router.refresh();
    });
  }

  return (
    <div className="rounded-2xl bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.06)]">
      <div className="flex items-center justify-between gap-3">
        <Link href={`/receipts/${id}`} className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-bold text-[#0F172A]">{retailerName}</p>
          <p className="mt-0.5 text-xs text-slate-500">
            <span className="font-bold text-[#047857] tabular">{amountText}</span> · {receivedOn}
          </p>
        </Link>

        <div className="inline-flex shrink-0 items-center rounded-full bg-slate-100 p-1">
          <Link
            href="/receipts/review"
            className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold text-[#DC2626] transition-colors hover:bg-red-50"
          >
            <X className="size-3.5" />
            {t("Reject", "Cancel")}
          </Link>
          <button
            type="button"
            disabled={pending}
            onClick={handleVerify}
            className="inline-flex items-center gap-1 rounded-full bg-[#D1FAE5] px-3.5 py-1.5 text-xs font-bold text-[#065F46] transition-transform active:scale-95 disabled:opacity-60"
          >
            <Check className="size-3.5" />
            {pending ? "..." : t("Verify", "Pakka Karein")}
          </button>
        </div>
      </div>
      {err && <p className="mt-2 text-xs font-medium text-[#DC2626]">{err}</p>}
    </div>
  );
}

/** Staff Handover Card for Munim Home: cash age pill + Receive mint pill */
export function MunimHandoverRow({
  id,
  collectorName,
  amountPaise,
  amountText,
  ageLabel,
}: {
  id: string;
  collectorName: string;
  amountPaise: number;
  amountText: string;
  ageLabel?: string | null;
}) {
  const router = useRouter();
  const { t } = useUiLang();
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);

  function handleReceive() {
    setErr(null);
    start(async () => {
      const res = await answerHandover(id, { action: "confirm", amountPaise });
      if (!res.ok) setErr(res.error);
      router.refresh();
    });
  }

  return (
    <div className="rounded-2xl bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.06)]">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="truncate text-[15px] font-bold text-[#0F172A]">{collectorName}</p>
            {ageLabel && (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                {ageLabel}
              </span>
            )}
          </div>
          <p className="mt-0.5 text-sm font-extrabold text-[#047857] tabular">{amountText}</p>
        </div>

        <button
          type="button"
          disabled={pending}
          onClick={handleReceive}
          className="shrink-0 rounded-full bg-[#D1FAE5] px-4 py-2 text-xs font-bold text-[#065F46] transition-transform active:scale-95 disabled:opacity-60"
        >
          {pending ? "..." : t("Receive", "Jama Karein")}
        </button>
      </div>
      {err && <p className="mt-2 text-xs font-medium text-[#DC2626]">{err}</p>}
    </div>
  );
}

/** Logistics Order Card: Call Shop | Send Truck segmented pill */
export function LogisticsOrderRow({
  id,
  retailerName,
  retailerPlace,
  productName,
  remainingBags,
}: {
  id: string;
  retailerName: string;
  retailerPlace: string;
  retailerPhone?: string | null;
  productName: string;
  remainingBags: number;
  deliverTo?: string | null;
}) {
  const { t } = useUiLang();
  return (
    <Link
      href={`/dispatch?orderId=${id}`}
      className="flex items-center justify-between gap-3 rounded-2xl bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.06)] transition-transform active:scale-[0.99]"
    >
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-bold text-[#0F172A]">{retailerName}</p>
        <p className="mt-0.5 truncate text-xs text-slate-500">
          {retailerPlace} · {productName} ·{" "}
          <span className="font-bold text-[#164BB8] tabular">
            {num(remainingBags)} {t("bags", "bori")}
          </span>
        </p>
      </div>

      <span className="shrink-0 rounded-full bg-[#D1FAE5] px-3.5 py-1.5 text-xs font-bold text-[#065F46]">
        {t("Send →", "Bhejo →")}
      </span>
    </Link>
  );
}

/** Section header helper with bilingual support */
export function YojoSectionHeader({
  en,
  hi,
  href,
  count,
}: {
  en: string;
  hi: string;
  href?: string;
  count?: number;
}) {
  const { t } = useUiLang();
  return (
    <div className="flex items-center justify-between px-0.5">
      <div className="flex items-center gap-2">
        <h2 className="text-[15px] font-extrabold tracking-tight text-[#0F172A]">{t(en, hi)}</h2>
        {typeof count === "number" && count > 0 && (
          <span className="rounded-full bg-[#D1FAE5] px-2 py-0.5 text-[11px] font-bold text-[#065F46] tabular">
            {count}
          </span>
        )}
      </div>
      {href && (
        <Link href={href} className="inline-flex items-center gap-0.5 text-xs font-bold text-[#164BB8] hover:underline">
          <span>{t("View all", "Sab dekhein")}</span>
          <ChevronRight className="size-3.5" />
        </Link>
      )}
    </div>
  );
}

const YOJO_ICONS = {
  cart: ShoppingCart,
  rupee: IndianRupee,
  purchase: PackagePlus,
  more: Grid2x2,
  orders: ClipboardList,
  store: Store,
  warehouse: Warehouse,
  truck: Truck,
  package: Package,
  building: Building2,
  users: Users,
};

export type YojoIconName = keyof typeof YOJO_ICONS;

export function SalesHeroCard({
  heldPaise,
  pendingPaise,
  periodRanges,
  pendingRate,
  retailersWithDues,
}: {
  heldPaise: number;
  pendingPaise: number;
  periodRanges: Record<CashPeriodKey, SalesmanPeriodSummary>;
  pendingRate: number;
  retailersWithDues: number;
}) {
  const { t } = useUiLang();
  const [period, setPeriod] = useState<CashPeriodKey>("today");
  const cur = periodRanges[period];
  const money = (p: number) => formatINR(p, { hidePaise: true });

  const tabs: { id: CashPeriodKey; en: string; hi: string; labelEn: string; labelHi: string }[] = [
    { id: "today", en: "Today", hi: "Aaj", labelEn: "Today Orders", labelHi: "Aaj ke Order" },
    { id: "week", en: "7d", hi: "7d", labelEn: "7d Orders", labelHi: "7 Din Order" },
    { id: "days15", en: "15d", hi: "15d", labelEn: "15d Orders", labelHi: "15 Din Order" },
    { id: "days30", en: "30d", hi: "30d", labelEn: "30d Orders", labelHi: "30 Din Order" },
  ];
  const activeTab = tabs.find((x) => x.id === period) ?? tabs[0];

  return (
    <div className="rounded-2xl bg-[#164BB8] p-5 text-white shadow-[0_8px_24px_-6px_rgba(22,75,184,0.45)]">
      <div className="mb-3 inline-flex rounded-full bg-white/15 p-0.5">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setPeriod(tab.id)}
            className={cn(
              "rounded-full px-2.5 py-0.5 text-[10px] font-bold transition-colors",
              period === tab.id ? "bg-white text-[#164BB8] shadow-xs" : "text-blue-100 hover:text-white",
            )}
          >
            {t(tab.en, tab.hi)}
          </button>
        ))}
      </div>

      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-blue-100">
            {t("Cash in Hand", "Aapke Paas Cash")}
          </p>
          <p className="mt-1 text-3xl font-black tracking-tight tabular">{money(heldPaise)}</p>
          {pendingPaise > 0 && (
            <p className="mt-1 text-xs font-medium text-blue-100 tabular">
              {money(pendingPaise)} {t("waiting office confirm", "office confirm baki")}
            </p>
          )}
        </div>
        <Link
          href="/wallet"
          className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-3.5 py-2 text-xs font-bold text-[#164BB8] shadow-xs transition-transform active:scale-95"
        >
          {t("Give to Office", "Office ko Dein")}
          <ArrowRight className="size-3.5" />
        </Link>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2 border-t border-white/15 pt-3 text-center">
        <div>
          <p className="text-lg font-black tabular">{num(cur.orders)}</p>
          <p className="text-[11px] text-blue-100">{t(activeTab.labelEn, activeTab.labelHi)}</p>
        </div>
        <div>
          <p className="text-lg font-black tabular">{num(pendingRate)}</p>
          <p className="text-[11px] text-blue-100">{t("Need Rate", "Rate Baki")}</p>
        </div>
        <div>
          <p className="text-lg font-black tabular">{num(retailersWithDues)}</p>
          <p className="text-[11px] text-blue-100">{t("Shops Due", "Baki Dukaan")}</p>
        </div>
      </div>
    </div>
  );
}

export function LogisticsHeroCard({
  ready,
  trucksCount,
  godownBags,
  periodRanges,
}: {
  ready: number;
  trucksCount: number;
  godownBags: number;
  periodRanges: Record<CashPeriodKey, LogisticsPeriodSummary>;
}) {
  const { t } = useUiLang();
  const [period, setPeriod] = useState<CashPeriodKey>("today");
  const cur = periodRanges[period];

  const tabs: { id: CashPeriodKey; en: string; hi: string; sentEn: string; sentHi: string }[] = [
    { id: "today", en: "Today", hi: "Aaj", sentEn: "sent today", sentHi: "aaj bheja" },
    { id: "week", en: "7d", hi: "7d", sentEn: "sent in 7d", sentHi: "7 din me bheja" },
    { id: "days15", en: "15d", hi: "15d", sentEn: "sent in 15d", sentHi: "15 din me bheja" },
    { id: "days30", en: "30d", hi: "30d", sentEn: "sent in 30d", sentHi: "30 din me bheja" },
  ];
  const activeTab = tabs.find((x) => x.id === period) ?? tabs[0];

  return (
    <div className="rounded-2xl bg-[#164BB8] p-5 text-white shadow-[0_8px_24px_-6px_rgba(22,75,184,0.45)]">
      <div className="mb-3 inline-flex rounded-full bg-white/15 p-0.5">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setPeriod(tab.id)}
            className={cn(
              "rounded-full px-2.5 py-0.5 text-[10px] font-bold transition-colors",
              period === tab.id ? "bg-white text-[#164BB8] shadow-xs" : "text-blue-100 hover:text-white",
            )}
          >
            {t(tab.en, tab.hi)}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 divide-x divide-white/20">
        <Link href="/dispatch" className="pr-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-blue-100">
            {t("Orders to Send", "Bhejne Wale Order")}
          </p>
          <p className="mt-1 text-3xl font-black tracking-tight tabular">{num(ready)}</p>
          <p className="mt-1 text-xs font-medium text-blue-100 tabular">
            {num(cur.bagsSent)} {t(`bags ${activeTab.sentEn}`, `bori ${activeTab.sentHi}`)}
          </p>
        </Link>

        <Link href="/stock" className="pl-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-blue-100">
            {t("Loaded Trucks", "Bhari Gaadi")}
          </p>
          <p className="mt-1 text-3xl font-black tracking-tight tabular">{num(trucksCount)}</p>
          <p className="mt-1 text-xs font-medium text-blue-100 tabular">
            {t(`Godown: ${num(godownBags)} bags`, `Godam: ${num(godownBags)} bori`)}
          </p>
        </Link>
      </div>
    </div>
  );
}

export function AdminHeroCard({
  salesRanges,
  loadedTrucksCount,
  loadedTruckBags,
}: {
  salesRanges: Record<CashPeriodKey, SalesPeriodSummary>;
  loadedTrucksCount: number;
  loadedTruckBags: number;
}) {
  const { t } = useUiLang();
  const [period, setPeriod] = useState<CashPeriodKey>("today");
  const cur = salesRanges[period];
  const money = (p: number) => formatINR(p, { hidePaise: true });

  const tabs: { id: CashPeriodKey; en: string; hi: string }[] = [
    { id: "today", en: "Today", hi: "Aaj" },
    { id: "week", en: "7d", hi: "7d" },
    { id: "days15", en: "15d", hi: "15d" },
    { id: "days30", en: "30d", hi: "30d" },
  ];

  return (
    <div className="rounded-2xl bg-[#164BB8] p-5 text-white shadow-[0_8px_24px_-6px_rgba(22,75,184,0.45)]">
      <div className="mb-3 inline-flex rounded-full bg-white/15 p-0.5">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setPeriod(tab.id)}
            className={cn(
              "rounded-full px-2.5 py-0.5 text-[10px] font-bold transition-colors",
              period === tab.id ? "bg-white text-[#164BB8] shadow-xs" : "text-blue-100 hover:text-white",
            )}
          >
            {t(tab.en, tab.hi)}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 divide-x divide-white/20">
        <Link href="/reports/sales" className="pr-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-blue-100">
            {t("Bags Sold", "Bori Biki")}
          </p>
          <p className="mt-1 text-3xl font-black tracking-tight tabular">{num(cur.bags)}</p>
          <p className="mt-1 text-xs font-medium text-blue-100 tabular">{money(cur.salesPaise)}</p>
        </Link>

        <Link href="/trucks?tab=loaded" className="pl-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-blue-100">
            {t("Loaded Trucks", "Bhari Gaadi")}
          </p>
          <p className="mt-1 text-3xl font-black tracking-tight tabular">{num(loadedTrucksCount)}</p>
          <p className="mt-1 text-xs font-medium text-blue-100 tabular">
            {num(loadedTruckBags)} {t("bags on wheels", "bori gaadi pe")}
          </p>
        </Link>
      </div>
    </div>
  );
}

export function MunimCashCard({
  ranges,
  approvals,
}: {
  ranges: Record<CashPeriodKey, CashPeriodSummary>;
  approvals: number;
}) {
  const { t } = useUiLang();
  const [period, setPeriod] = useState<CashPeriodKey>("today");
  const cur = ranges[period];
  const money = (p: number) => formatINR(p, { hidePaise: true });

  const tabs: { id: CashPeriodKey; en: string; hi: string; titleEn: string; titleHi: string }[] = [
    { id: "today", en: "Today", hi: "Aaj", titleEn: "Cash in Hand & Today", titleHi: "Aaj ka Hisab" },
    { id: "week", en: "Week", hi: "7 Din", titleEn: "Cash & Last 7 Days", titleHi: "7 Din ka Hisab" },
    { id: "days15", en: "15 Days", hi: "15 Din", titleEn: "Cash & Last 15 Days", titleHi: "15 Din ka Hisab" },
    { id: "days30", en: "30 Days", hi: "30 Din", titleEn: "Cash & Last 30 Days", titleHi: "30 Din ka Hisab" },
  ];
  const activeTab = tabs.find((x) => x.id === period) ?? tabs[0];

  return (
    <div className="rounded-2xl bg-white p-5 text-center shadow-[0_1px_3px_rgba(15,23,42,0.06)]">
      {/* Compact top period selector: Today | Week | 15 Days | 30 Days */}
      <div className="mb-3 inline-flex rounded-full bg-slate-100 p-0.5">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setPeriod(tab.id)}
            className={cn(
              "rounded-full px-2.5 py-1 text-[11px] font-bold transition-colors",
              period === tab.id ? "bg-[#164BB8] text-white shadow-xs" : "text-slate-600 hover:text-slate-900",
            )}
          >
            {t(tab.en, tab.hi)}
          </button>
        ))}
      </div>

      <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
        {t(activeTab.titleEn, activeTab.titleHi)}
      </p>
      <p className="mt-1 text-3xl font-black tracking-tight text-[#0F172A] tabular">{money(cur.cashPaise)}</p>

      <div className="mt-4 grid grid-cols-2 divide-x divide-slate-100 border-t border-slate-100 pt-3">
        <div>
          <p className="text-xs font-semibold text-slate-500">{t("In (Collected)", "Aaya (Jama)")}</p>
          <p className="mt-0.5 text-base font-black text-[#047857] tabular">{money(cur.inPaise)}</p>
        </div>
        <div>
          <p className="text-xs font-semibold text-slate-500">{t("Out (Purchase)", "Gaya (Kharch)")}</p>
          <p className="mt-0.5 text-base font-black text-[#DC2626] tabular">{money(cur.outPaise)}</p>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-center gap-2">
        <Link
          href="/wallet"
          className="inline-flex items-center gap-1.5 rounded-full bg-[#164BB8] px-4 py-2 text-xs font-bold text-white shadow-xs transition-transform active:scale-95"
        >
          <Building2 className="size-3.5" />
          {t("Bank Deposit", "Bank Jama")}
        </Link>
        <Link
          href="/approvals"
          className="inline-flex items-center gap-1.5 rounded-full bg-[#D1FAE5] px-4 py-2 text-xs font-bold text-[#065F46]"
        >
          <BadgeCheck className="size-3.5" />
          {t(`Approvals (${approvals})`, `Manzoori (${approvals})`)}
        </Link>
      </div>
    </div>
  );
}

export function YojoTile({
  href,
  en,
  hi,
  subEn,
  subHi,
  icon,
  tone = "blue",
  highlight = false,
}: {
  href: string;
  en: string;
  hi: string;
  subEn?: string;
  subHi?: string;
  icon: YojoIconName;
  tone?: "blue" | "green" | "amber" | "slate";
  highlight?: boolean;
}) {
  const { t } = useUiLang();
  const [glowing, setGlowing] = useState(highlight);

  // Glow only the changing number briefly (4s), then settle back to normal.
  useEffect(() => {
    if (!highlight) {
      setGlowing(false);
      return;
    }
    setGlowing(true);
    const timer = setTimeout(() => setGlowing(false), 4_000);
    return () => clearTimeout(timer);
  }, [highlight, subEn]);

  const Icon = YOJO_ICONS[icon];
  const iconTone = {
    blue: "bg-[#EEF2FF] text-[#164BB8]",
    green: "bg-[#D1FAE5] text-[#065F46]",
    amber: "bg-amber-50 text-amber-700",
    slate: "bg-slate-100 text-slate-700",
  }[tone];

  return (
    <Link
      href={href}
      className="flex flex-col items-center justify-center gap-2 rounded-2xl bg-white p-3.5 text-center shadow-[0_1px_3px_rgba(15,23,42,0.06)] transition-transform duration-150 active:scale-[0.97]"
    >
      <div className={cn("flex size-10 items-center justify-center rounded-xl", iconTone)}>
        <Icon className="size-5" strokeWidth={1.9} />
      </div>
      <div className="min-w-0">
        <p className="truncate text-xs font-bold text-[#0F172A]">{t(en, hi)}</p>
        {subEn && subHi && (
          <p
            className={cn(
              "mt-0.5 inline-block truncate rounded-full px-2 py-0.5 text-[10px] transition-all duration-500",
              glowing
                ? "animate-pulse bg-amber-100 font-extrabold text-amber-900 shadow-[0_0_12px_rgba(245,158,11,0.65)]"
                : highlight
                  ? "font-bold text-amber-700"
                  : "font-medium text-slate-500",
            )}
          >
            {t(subEn, subHi)}
          </p>
        )}
      </div>
    </Link>
  );
}
