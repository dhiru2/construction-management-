import {
  ArrowRight,
  BadgeCheck,
  Building2,
  IndianRupee,
  ShoppingCart,
  Truck,
  Wallet,
  Warehouse,
} from "lucide-react";
import Link from "next/link";
import { EmptyState } from "@/components/app/empty-state";
import { UiText } from "@/components/app/lang-provider";
import {
  getAccountsHome,
  getAdminHome,
  getLogisticsHome,
  getMyCash,
  getRetailerHome,
  getSalesHome,
} from "@/lib/home-stats";
import { formatINR, formatINRCompact } from "@/lib/money";
import { getCashWithStaff, getOwnerMonth, getOwnerRisk, getOwnerToday } from "@/lib/owner-home";
import { cashAgePill, homeWindows } from "@/lib/owner-home-rules";
import { getSuppliers } from "@/lib/suppliers";
import {
  MunimHandoverRow,
  MunimVerifyRow,
  OwnerApprovalRow,
  YojoSectionHeader,
  YojoTile,
} from "./yojo-home-cards";

const num = (v: number) => new Intl.NumberFormat("en-IN").format(v);
const money = (p: number) => formatINR(p, { hidePaise: true });
const short = (p: number) => (Math.abs(p) >= 1_00_000_00 ? formatINRCompact(p) : money(p));

/* =========================================================================
   1. OWNER / ADMIN HOME
   ========================================================================= */

export async function SimpleAdminHome() {
  const now = new Date();
  const w = homeWindows(now);

  const [today, month, risk, cashStaff, suppliersList, adminHome, accountsHome, logisticsHome] = await Promise.all([
    getOwnerToday(w).catch(() => null),
    getOwnerMonth(w).catch(() => null),
    getOwnerRisk(w, now).catch(() => null),
    getCashWithStaff(now).catch(() => []),
    getSuppliers().catch(() => []),
    getAdminHome().catch(() => null),
    getAccountsHome().catch(() => null),
    getLogisticsHome(now).catch(() => null),
  ]);

  const todayBags = today?.bags ?? 0;
  const monthBags = month?.sales.bags ?? 0;
  const salesPaise = today?.salesPaise ?? 0;
  const loadedTrucksCount = logisticsHome?.trucks.length ?? 0;
  const loadedTruckBags = logisticsHome?.trucks.reduce((sum, t) => sum + t.bags, 0) ?? 0;

  const toReceivePaise = risk?.outstandingPaise ?? 0;
  const toPayPaise = suppliersList.reduce((acc, s) => acc + Math.max(0, s.balancePaise), 0);
  const totalStaffCash = cashStaff.reduce((acc, p) => acc + p.heldPaise, 0);

  const pendingApprovals = accountsHome?.pendingOrders ?? [];
  const totalApprovalsCount = adminHome?.approvals ?? pendingApprovals.length;

  return (
    <div className="flex flex-col gap-4 pt-1">
      {/* 1. Royal Blue 2-column Hero Card */}
      <div className="rounded-2xl bg-[#164BB8] p-5 text-white shadow-[0_8px_24px_-6px_rgba(22,75,184,0.45)]">
        <div className="grid grid-cols-2 divide-x divide-white/20">
          <Link href="/reports/sales" className="pr-4">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-blue-100">
              <UiText en="Bags Sold" hi="Bori Biki" />
            </p>
            <p className="mt-1 text-3xl font-black tracking-tight tabular">{num(todayBags)}</p>
            <p className="mt-1 text-xs font-medium text-blue-100 tabular">
              {money(salesPaise)} · <UiText en={`${num(monthBags)} mo`} hi={`${num(monthBags)} mahine`} />
            </p>
          </Link>

          <Link href="/trucks?tab=loaded" className="pl-4">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-blue-100">
              <UiText en="Loaded Trucks" hi="Bhari Gaadi" />
            </p>
            <p className="mt-1 text-3xl font-black tracking-tight tabular">{num(loadedTrucksCount)}</p>
            <p className="mt-1 text-xs font-medium text-blue-100 tabular">
              {num(loadedTruckBags)} <UiText en="bags on wheels" hi="bori gaadi pe" />
            </p>
          </Link>
        </div>
      </div>

      {/* 2. 4 White Square Quick Action Tiles */}
      <div className="grid grid-cols-4 gap-2.5">
        <YojoTile href="/orders/new" en="New Order" hi="Naya Order" tone="blue" icon="cart" />
        <YojoTile href="/receipts/new" en="Payment In" hi="Paisa Jama" tone="green" icon="rupee" />
        <YojoTile href="/stock/purchase" en="Purchase" hi="Maal Aaya" tone="amber" icon="purchase" />
        <YojoTile href="/more" en="More" hi="Aur Dekhein" tone="slate" icon="more" />
      </div>

      {/* 3. Centered Party Balances (To receive vs To pay) */}
      <div className="rounded-2xl bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.06)]">
        <p className="text-center text-xs font-bold uppercase tracking-wider text-slate-400">
          <UiText en="Party Balances" hi="Lena Hai / Dena Hai" />
        </p>
        <div className="mt-3 grid grid-cols-2 divide-x divide-slate-100 text-center">
          <Link href="/ledger" className="px-2">
            <p className="text-xs font-semibold text-slate-500">
              <UiText en="To receive" hi="Lena Hai" />
            </p>
            <p className="mt-1 text-xl font-black text-[#047857] tabular">{short(toReceivePaise)}</p>
            <p className="mt-0.5 text-[11px] font-medium text-slate-400">
              <UiText en="From shops" hi="Dukaano se" />
            </p>
          </Link>

          <Link href="/suppliers" className="px-2">
            <p className="text-xs font-semibold text-slate-500">
              <UiText en="To pay" hi="Dena Hai" />
            </p>
            <p className="mt-1 text-xl font-black text-[#DC2626] tabular">{short(toPayPaise)}</p>
            <p className="mt-0.5 text-[11px] font-medium text-slate-400">
              <UiText en="To factories" hi="Company ko" />
            </p>
          </Link>
        </div>
      </div>

      {/* 4. Cash with Staff Summary Card */}
      <Link
        href="/wallet"
        className="flex items-center justify-between rounded-2xl bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.06)] transition-transform active:scale-[0.99]"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#D1FAE5] text-[#065F46]">
            <Wallet className="size-5" strokeWidth={1.9} />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-[#0F172A]">
              <UiText en="Cash with Staff" hi="Staff ke paas Cash" />
            </p>
            <p className="truncate text-xs text-slate-500">
              {cashStaff.length > 0
                ? `${cashStaff.length} ${cashStaff.length === 1 ? "person" : "people"} holding cash`
                : "No cash with staff"}
            </p>
          </div>
        </div>
        <div className="text-right shrink-0">
          <p className="text-base font-black text-[#047857] tabular">{money(totalStaffCash)}</p>
          <span className="text-[11px] font-bold text-[#164BB8]">
            <UiText en="Details →" hi="Dekhein →" />
          </span>
        </div>
      </Link>

      {/* 5. Approvals Cards with Segmented Hold | Approve Mint Pill */}
      <div className="flex flex-col gap-2.5">
        <YojoSectionHeader en="Approvals" hi="Order Manzoori" href="/approvals" count={totalApprovalsCount} />
        {pendingApprovals.length > 0 ? (
          <div className="flex flex-col gap-2.5">
            {pendingApprovals.map((o) => (
              <OwnerApprovalRow
                key={o.id}
                id={o.id}
                retailerName={o.retailerName}
                retailerPlace={o.retailerPlace}
                productName={o.productName}
                bags={o.bags}
                ratePaise={o.ratePaise}
                totalText={o.ratePaise != null ? money(o.bags * o.ratePaise) : null}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl bg-white p-4 text-center text-xs font-medium text-slate-400 shadow-[0_1px_3px_rgba(15,23,42,0.06)]">
            <UiText en="No orders waiting approval" hi="Koi order manzoori ke liye nahi hai" />
          </div>
        )}
      </div>
    </div>
  );
}

/* =========================================================================
   2. SALESMAN HOME
   ========================================================================= */

export async function SimpleSalesHome({ userId }: { userId: string }) {
  const [s, cash] = await Promise.all([getSalesHome(userId), getMyCash(userId)]);

  return (
    <div className="flex flex-col gap-4 pt-1">
      {/* Royal Blue Cash in Hand Hero Card with Give to Office button */}
      <div className="rounded-2xl bg-[#164BB8] p-5 text-white shadow-[0_8px_24px_-6px_rgba(22,75,184,0.45)]">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-blue-100">
              <UiText en="Cash in Hand" hi="Aapke Paas Cash" />
            </p>
            <p className="mt-1 text-3xl font-black tracking-tight tabular">{money(cash.heldPaise)}</p>
            {cash.pendingPaise > 0 && (
              <p className="mt-1 text-xs font-medium text-blue-100 tabular">
                {money(cash.pendingPaise)} <UiText en="waiting office confirm" hi="office confirm baki" />
              </p>
            )}
          </div>
          <Link
            href="/wallet"
            className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-3.5 py-2 text-xs font-bold text-[#164BB8] shadow-xs transition-transform active:scale-95"
          >
            <UiText en="Give to Office" hi="Office ko Dein" />
            <ArrowRight className="size-3.5" />
          </Link>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 border-t border-white/15 pt-3 text-center">
          <div>
            <p className="text-lg font-black tabular">{num(s.today)}</p>
            <p className="text-[11px] text-blue-100">
              <UiText en="Today Orders" hi="Aaj ke Order" />
            </p>
          </div>
          <div>
            <p className="text-lg font-black tabular">{num(s.pendingRate)}</p>
            <p className="text-[11px] text-blue-100">
              <UiText en="Need Rate" hi="Rate Baki" />
            </p>
          </div>
          <div>
            <p className="text-lg font-black tabular">{num(s.retailersWithDues)}</p>
            <p className="text-[11px] text-blue-100">
              <UiText en="Shops Due" hi="Baki Dukaan" />
            </p>
          </div>
        </div>
      </div>

      {/* Large New Order & Payment In Tiles */}
      <div className="grid grid-cols-2 gap-3">
        <Link
          href="/orders/new"
          className="flex flex-col justify-between rounded-2xl bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.06)] transition-transform active:scale-[0.98]"
        >
          <div className="flex size-11 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#164BB8]">
            <ShoppingCart className="size-5" strokeWidth={2} />
          </div>
          <div className="mt-4">
            <p className="text-base font-extrabold text-[#0F172A]">
              <UiText en="New Order" hi="Naya Order" />
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              <UiText en="Book cement bags" hi="Bori book karein" />
            </p>
          </div>
        </Link>

        <Link
          href="/receipts/new"
          className="flex flex-col justify-between rounded-2xl bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.06)] transition-transform active:scale-[0.98]"
        >
          <div className="flex size-11 items-center justify-center rounded-xl bg-[#D1FAE5] text-[#065F46]">
            <IndianRupee className="size-5" strokeWidth={2} />
          </div>
          <div className="mt-4">
            <p className="text-base font-extrabold text-[#0F172A]">
              <UiText en="Payment In" hi="Paisa Jama" />
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              <UiText en="Cash or UPI receipt" hi="Cash ya UPI" />
            </p>
          </div>
        </Link>
      </div>

      {/* Secondary Quick Row */}
      <div className="grid grid-cols-2 gap-3">
        <YojoTile
          href="/orders"
          en="My Orders"
          hi="Mere Orders"
          subEn={`${s.today} today`}
          subHi={`${s.today} aaj`}
          tone="blue"
          icon="orders"
        />
        <YojoTile
          href="/ledger"
          en="Shop Dues"
          hi="Dukaan Khata"
          subEn={`${s.retailersWithDues} shops`}
          subHi={`${s.retailersWithDues} dukaan`}
          tone="slate"
          icon="store"
        />
      </div>
    </div>
  );
}

/* =========================================================================
   3. LOGISTICS / GODOWN HOME
   ========================================================================= */

export async function SimpleLogisticsHome() {
  const now = new Date();
  const s = await getLogisticsHome(now);

  return (
    <div className="flex flex-col gap-4 pt-1">
      {/* Royal Blue Hero Card: Orders to Send | Loaded Trucks (Godown Bags) */}
      <div className="rounded-2xl bg-[#164BB8] p-5 text-white shadow-[0_8px_24px_-6px_rgba(22,75,184,0.45)]">
        <div className="grid grid-cols-2 divide-x divide-white/20">
          <Link href="/dispatch" className="pr-4">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-blue-100">
              <UiText en="Orders to Send" hi="Bhejne Wale Order" />
            </p>
            <p className="mt-1 text-3xl font-black tracking-tight tabular">{num(s.ready)}</p>
            <p className="mt-1 text-xs font-medium text-blue-100">
              <UiText en="Ready for dispatch" hi="Gaadi bhejne ko tayar" />
            </p>
          </Link>

          <Link href="/stock" className="pl-4">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-blue-100">
              <UiText en="Loaded Trucks" hi="Bhari Gaadi" />
            </p>
            <p className="mt-1 text-3xl font-black tracking-tight tabular">{num(s.trucks.length)}</p>
            <p className="mt-1 text-xs font-medium text-blue-100 tabular">
              <UiText en={`Godown: ${num(s.godown.bags)} bags`} hi={`Godam: ${num(s.godown.bags)} bori`} />
            </p>
          </Link>
        </div>
      </div>

      {/* 2 Large Spacious Action Cards (Exact match to Salesman Home) */}
      <div className="grid grid-cols-2 gap-3">
        <Link
          href="/dispatch"
          className="flex flex-col justify-between rounded-2xl bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.06)] transition-transform active:scale-[0.98]"
        >
          <div className="flex size-11 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#164BB8]">
            <Truck className="size-5" strokeWidth={2} />
          </div>
          <div className="mt-4">
            <p className="text-base font-extrabold text-[#0F172A]">
              <UiText en="Send Truck" hi="Gaadi Bhejo" />
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              <UiText en={`${s.ready} orders ready`} hi={`${s.ready} order tayar`} />
            </p>
          </div>
        </Link>

        <Link
          href="/stock/purchase"
          className="flex flex-col justify-between rounded-2xl bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.06)] transition-transform active:scale-[0.98]"
        >
          <div className="flex size-11 items-center justify-center rounded-xl bg-[#D1FAE5] text-[#065F46]">
            <Warehouse className="size-5" strokeWidth={2} />
          </div>
          <div className="mt-4">
            <p className="text-base font-extrabold text-[#0F172A]">
              <UiText en="New Purchase" hi="Maal Aaya" />
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              <UiText en="Add factory stock" hi="Naya stock jodein" />
            </p>
          </div>
        </Link>
      </div>

      {/* 2 Clean Secondary Tiles */}
      <div className="grid grid-cols-2 gap-3">
        <YojoTile
          href="/stock/transfer"
          en="Unload Truck"
          hi="Godam Utaro"
          subEn={`${s.trucks.length} loaded`}
          subHi={`${s.trucks.length} bhari gaadi`}
          tone="amber"
          icon="package"
        />
        <YojoTile
          href="/stock"
          en="Godown Stock"
          hi="Kul Stock"
          subEn={`${num(s.godown.bags)} bags`}
          subHi={`${num(s.godown.bags)} bori`}
          tone="slate"
          icon="building"
        />
      </div>
    </div>
  );
}

/* =========================================================================
   4. MUNIM / ACCOUNTS HOME
   ========================================================================= */

export async function SimpleAccountsHome() {
  const now = new Date();
  const w = homeWindows(now);
  const [s, today] = await Promise.all([getAccountsHome(), getOwnerToday(w).catch(() => null)]);

  const todayIn = today?.collected.totalPaise ?? 0;
  const todayCash = today?.collected.cashPaise ?? 0;
  const todayOut = today?.purchasePaise ?? 0;
  const handoverDays = s.oldest.handovers
    ? Math.max(0, Math.floor((now.getTime() - s.oldest.handovers.getTime()) / 86_400_000))
    : 0;
  const handoverAge = s.oldest.handovers ? cashAgePill(handoverDays) : null;

  return (
    <div className="flex flex-col gap-4 pt-1">
      {/* Centered Cash in Hand Card (In vs Out split + Bank Deposit pill) */}
      <div className="rounded-2xl bg-white p-5 text-center shadow-[0_1px_3px_rgba(15,23,42,0.06)]">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
          <UiText en="Cash in Hand & Today" hi="Aaj ka Hisab" />
        </p>
        <p className="mt-1 text-3xl font-black tracking-tight text-[#0F172A] tabular">{money(todayCash)}</p>

        <div className="mt-4 grid grid-cols-2 divide-x divide-slate-100 border-t border-slate-100 pt-3">
          <div>
            <p className="text-xs font-semibold text-slate-500">
              <UiText en="In (Collected)" hi="Aaya (Jama)" />
            </p>
            <p className="mt-0.5 text-base font-black text-[#047857] tabular">{money(todayIn)}</p>
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500">
              <UiText en="Out (Purchase)" hi="Gaya (Kharch)" />
            </p>
            <p className="mt-0.5 text-base font-black text-[#DC2626] tabular">{money(todayOut)}</p>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-center gap-2">
          <Link
            href="/wallet"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#164BB8] px-4 py-2 text-xs font-bold text-white shadow-xs transition-transform active:scale-95"
          >
            <Building2 className="size-3.5" />
            <UiText en="Bank Deposit" hi="Bank Jama" />
          </Link>
          <Link
            href="/approvals"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#D1FAE5] px-4 py-2 text-xs font-bold text-[#065F46]"
          >
            <BadgeCheck className="size-3.5" />
            <UiText en={`Approvals (${s.approvals})`} hi={`Manzoori (${s.approvals})`} />
          </Link>
        </div>
      </div>

      {/* Online / UTR Verify Cards (Reject | Verify mint pill) */}
      <div className="flex flex-col gap-2.5">
        <YojoSectionHeader
          en="Online / UTR Verify"
          hi="UPI / Bank Verify"
          href="/receipts/review"
          count={s.unverifiedOnline}
        />
        {s.pendingOnline.length > 0 ? (
          <div className="flex flex-col gap-2.5">
            {s.pendingOnline.map((r) => (
              <MunimVerifyRow
                key={r.id}
                id={r.id}
                retailerName={r.retailerName}
                amountText={money(r.totalPaise)}
                receivedOn={String(r.receivedOn)}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl bg-white p-4 text-center text-xs font-medium text-slate-400 shadow-[0_1px_3px_rgba(15,23,42,0.06)]">
            <UiText en="All online payments verified" hi="Sabhi UPI payment verify hain" />
          </div>
        )}
      </div>

      {/* Staff Handovers Cards (cash age + Receive pill) */}
      <div className="flex flex-col gap-2.5">
        <YojoSectionHeader
          en="Staff Handovers"
          hi="Staff se Cash Lena"
          href="/wallet"
          count={s.handoversToConfirm}
        />
        {s.pendingCash.length > 0 ? (
          <div className="flex flex-col gap-2.5">
            {s.pendingCash.map((h) => (
              <MunimHandoverRow
                key={h.id}
                id={h.id}
                collectorName={h.collectorName}
                amountPaise={h.amountPaise}
                amountText={money(h.amountPaise)}
                ageLabel={handoverAge?.text ?? null}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl bg-white p-4 text-center text-xs font-medium text-slate-400 shadow-[0_1px_3px_rgba(15,23,42,0.06)]">
            <UiText en="No pending cash handovers" hi="Koi cash handover baki nahi" />
          </div>
        )}
      </div>
    </div>
  );
}

/* =========================================================================
   5. RETAILER HOME
   ========================================================================= */

export async function SimpleRetailerHome({ userId }: { userId: string }) {
  const s = await getRetailerHome(userId);
  if (!s) return <EmptyState title="No shop linked" />;

  const isDue = s.balancePaise > 0;

  return (
    <div className="flex flex-col gap-4 pt-1">
      {/* Royal Blue Balance to Pay Card */}
      <div className="rounded-2xl bg-[#164BB8] p-5 text-white shadow-[0_8px_24px_-6px_rgba(22,75,184,0.45)]">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-blue-100">
          {isDue ? <UiText en="Balance to Pay" hi="Baki Paisa Dena Hai" /> : <UiText en="Advance Balance" hi="Advance Jama" />}
        </p>
        <p className="mt-1 text-3xl font-black tracking-tight tabular">{money(Math.abs(s.balancePaise))}</p>

        <div className="mt-4 flex items-center justify-between border-t border-white/15 pt-3 text-xs text-blue-100">
          <span>
            <UiText en="Open Orders:" hi="Chalu Order:" />{" "}
            <strong className="text-white">{s.openOrders}</strong>
          </span>
          {s.lastPayment && (
            <span>
              <UiText en="Last Paid:" hi="Pichhla Jama:" />{" "}
              <strong className="text-[#D1FAE5]">{money(s.lastPayment.totalPaise)}</strong>
            </span>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 gap-3">
        <YojoTile
          href="/orders/new"
          en="Order Cement"
          hi="Cement Mangwayein"
          subEn="Place new order"
          subHi="Naya order karein"
          tone="blue"
          icon="cart"
        />
        <YojoTile
          href="/ledger"
          en="My Ledger"
          hi="Mera Khata"
          subEn="Bills & payments"
          subHi="Bill aur hisab"
          tone="green"
          icon="users"
        />
      </div>

      {/* My Orders Status Card */}
      <div className="flex flex-col gap-2.5">
        <YojoSectionHeader en="My Orders" hi="Mere Orders" href="/orders?show=open" count={s.openOrders} />
        {s.openOrders > 0 ? (
          <Link
            href="/orders?show=open"
            className="flex items-center justify-between rounded-2xl bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.06)]"
          >
            <div>
              <p className="text-sm font-bold text-[#0F172A]">
                <UiText en={`${s.openOrders} active order(s)`} hi={`${s.openOrders} chalu order`} />
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                <UiText en="Tap to check dispatch & delivery status" hi="Gaadi aur delivery dekhne ke liye tap karein" />
              </p>
            </div>
            <span className="rounded-full bg-[#D1FAE5] px-3 py-1 text-xs font-bold text-[#065F46]">
              <UiText en="Track →" hi="Dekhein →" />
            </span>
          </Link>
        ) : (
          <div className="rounded-2xl bg-white p-4 text-center text-xs font-medium text-slate-400 shadow-[0_1px_3px_rgba(15,23,42,0.06)]">
            <UiText en="No active orders right now" hi="Abhi koi chalu order nahi hai" />
          </div>
        )}
      </div>
    </div>
  );
}
