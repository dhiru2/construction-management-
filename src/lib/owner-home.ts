import { and, eq, gte, sql } from "drizzle-orm";
import { cache } from "react";
import { db } from "@/db";
import { orders, retailers, walletMovements } from "@/db/schema";
import { getOverrideTotals } from "@/lib/credit-check";
import { hasNoLimit, totalDuesPaise } from "@/lib/home-rules";
import { dueRows } from "@/lib/home-stats";
import { nameMaps } from "@/lib/names";
import { getOverdueRows } from "@/lib/overdue";
import { sortOverdue } from "@/lib/overdue-rules";
import {
  cashWithStaff,
  collections,
  dsoDays,
  overduePercent,
  stockValue,
  type HomeWindows,
} from "@/lib/owner-home-rules";
import { istStartOf, rangeOf, type ReportRange } from "@/lib/report-range";
import { shiftDay } from "@/lib/attendance-rules";
import { toISTDateKey } from "@/lib/datetime";
import { getProfitReport, getPurchaseTotals, getSalesReport, paymentsReceivedIn, purchaseCostRows } from "@/lib/reports";
import { purchaseCostTotals } from "@/lib/sales-report";
import { paymentsByMode } from "@/lib/staff-report";
import { getBalances } from "@/lib/stock";

/**
 * Read-only numbers for the Owner Home (admin). Server-only, and only called from `AdminHome`, which
 * the dashboard renders for admins only (`homeSections`) behind `requireUser()`.
 * Every formula is in `owner-home-rules.ts`; this file only reads rows.
 */

/** Payments received in the range (by `received_on`), by mode: the same rows as Reports → Cash. */
async function collected(range: ReportRange) {
  return collections(paymentsByMode(await paymentsReceivedIn(range)));
}

/** The overdue rows once per request and IST day (Risk and Top overdue share them). */
const overdueRows = cache((dayKey: string) => getOverdueRows(istStartOf(dayKey)));

export type CashPeriodKey = "today" | "week" | "days15" | "days30";
export type CashPeriodSummary = { cashPaise: number; inPaise: number; outPaise: number };

export async function getAccountsCashRanges(now: Date): Promise<Record<CashPeriodKey, CashPeriodSummary>> {
  const todayKey = toISTDateKey(now);
  const ranges: Record<CashPeriodKey, ReportRange> = {
    today: rangeOf(todayKey, todayKey),
    week: rangeOf(shiftDay(todayKey, -6), todayKey),
    days15: rangeOf(shiftDay(todayKey, -14), todayKey),
    days30: rangeOf(shiftDay(todayKey, -29), todayKey),
  };
  const keys: CashPeriodKey[] = ["today", "week", "days15", "days30"];
  const results = await Promise.all(
    keys.map(async (k) => {
      const [cash, purchases] = await Promise.all([collected(ranges[k]), getPurchaseTotals(ranges[k])]);
      return [
        k,
        {
          cashPaise: cash.cashPaise,
          inPaise: cash.totalPaise,
          outPaise: purchases.valuePaise,
        },
      ] as const;
    }),
  );
  return Object.fromEntries(results) as Record<CashPeriodKey, CashPeriodSummary>;
}

export type SalesPeriodSummary = { bags: number; salesPaise: number };

export async function getOwnerSalesRanges(now: Date): Promise<Record<CashPeriodKey, SalesPeriodSummary>> {
  const todayKey = toISTDateKey(now);
  const ranges: Record<CashPeriodKey, ReportRange> = {
    today: rangeOf(todayKey, todayKey),
    week: rangeOf(shiftDay(todayKey, -6), todayKey),
    days15: rangeOf(shiftDay(todayKey, -14), todayKey),
    days30: rangeOf(shiftDay(todayKey, -29), todayKey),
  };
  const keys: CashPeriodKey[] = ["today", "week", "days15", "days30"];
  const results = await Promise.all(
    keys.map(async (k) => {
      const sales = await getSalesReport(ranges[k]);
      return [k, { bags: sales.bags, salesPaise: sales.valuePaise }] as const;
    }),
  );
  return Object.fromEntries(results) as Record<CashPeriodKey, SalesPeriodSummary>;
}

export type SalesmanPeriodSummary = { orders: number; bags: number };

export async function getSalesmanPeriodRanges(
  userId: string,
  now: Date,
): Promise<Record<CashPeriodKey, SalesmanPeriodSummary>> {
  const todayKey = toISTDateKey(now);
  const starts: Record<CashPeriodKey, Date> = {
    today: istStartOf(todayKey),
    week: istStartOf(shiftDay(todayKey, -6)),
    days15: istStartOf(shiftDay(todayKey, -14)),
    days30: istStartOf(shiftDay(todayKey, -29)),
  };
  const keys: CashPeriodKey[] = ["today", "week", "days15", "days30"];
  const results = await Promise.all(
    keys.map(async (k) => {
      const [row] = await db
        .select({
          orders: sql<number>`count(*)::int`,
          bags: sql<number>`coalesce(sum(${orders.bags}), 0)::int`,
        })
        .from(orders)
        .where(and(eq(orders.salesRepId, userId), gte(orders.createdAt, starts[k])));
      return [k, { orders: row?.orders ?? 0, bags: row?.bags ?? 0 }] as const;
    }),
  );
  return Object.fromEntries(results) as Record<CashPeriodKey, SalesmanPeriodSummary>;
}

export type LogisticsPeriodSummary = { bagsSent: number };

export async function getLogisticsPeriodRanges(now: Date): Promise<Record<CashPeriodKey, LogisticsPeriodSummary>> {
  const todayKey = toISTDateKey(now);
  const ranges: Record<CashPeriodKey, ReportRange> = {
    today: rangeOf(todayKey, todayKey),
    week: rangeOf(shiftDay(todayKey, -6), todayKey),
    days15: rangeOf(shiftDay(todayKey, -14), todayKey),
    days30: rangeOf(shiftDay(todayKey, -29), todayKey),
  };
  const keys: CashPeriodKey[] = ["today", "week", "days15", "days30"];
  const results = await Promise.all(
    keys.map(async (k) => {
      const sales = await getSalesReport(ranges[k]);
      return [k, { bagsSent: sales.bags }] as const;
    }),
  );
  return Object.fromEntries(results) as Record<CashPeriodKey, LogisticsPeriodSummary>;
}

export async function getOwnerToday(w: HomeWindows) {
  const today = rangeOf(w.today, w.today);
  const [sales, purchases, cash] = await Promise.all([getSalesReport(today), getPurchaseTotals(today), collected(today)]);
  return {
    salesPaise: sales.valuePaise,
    bags: sales.bags,
    purchasePaise: purchases.valuePaise,
    purchaseBags: purchases.receivedBags,
    collected: cash,
  };
}

export async function getOwnerMonth(w: HomeWindows) {
  const [sales, prevSales, purchases, profit, prevProfit, cash, prevCash] = await Promise.all([
    getSalesReport(w.mtd),
    getSalesReport(w.prev),
    getPurchaseTotals(w.mtd),
    getProfitReport(w.mtd),
    getProfitReport(w.prev),
    collected(w.mtd),
    collected(w.prev),
  ]);
  return {
    sales: { paise: sales.valuePaise, bags: sales.bags },
    prevSales: { paise: prevSales.valuePaise, bags: prevSales.bags },
    purchase: { paise: purchases.valuePaise, bags: purchases.receivedBags },
    margin: { paise: profit.total.profitPaise, perBagPaise: profit.total.profitPerBagPaise },
    prevMargin: { paise: prevProfit.total.profitPaise, perBagPaise: prevProfit.total.profitPerBagPaise },
    collected: cash,
    prevCollected: prevCash,
  };
}

export async function getOwnerRisk(w: HomeWindows, now: Date) {
  const [dues, overdue, sales90, balances, costs, shops, overrides] = await Promise.all([
    dueRows(),
    overdueRows(w.today),
    getSalesReport(w.last90),
    getBalances(),
    purchaseCostRows(now),
    db.select({ active: retailers.active, creditLimitPaise: retailers.creditLimitPaise }).from(retailers),
    // Approvals over the credit check this month so far (IST).
    getOverrideTotals(w.mtd),
  ]);
  const outstanding = totalDuesPaise(dues);
  const overduePaise = overdue.reduce((n, r) => n + r.overduePaise, 0);
  return {
    outstandingPaise: outstanding,
    overduePct: overduePercent(overduePaise, outstanding),
    dso: dsoDays(outstanding, sales90.valuePaise),
    stock: stockValue(balances, purchaseCostTotals(costs)),
    noLimitShops: shops.filter(hasNoLimit).length,
    overrides: { count: overrides.count, overLimitPaise: overrides.overLimitPaise },
  };
}

export const TOP_OVERDUE = 10;

/** The biggest overdue shops (switched-on first), at most 10. */
export async function getTopOverdue(w: HomeWindows) {
  const rows = await overdueRows(w.today);
  return sortOverdue(rows.filter((r) => r.overduePaise > 0)).slice(0, TOP_OVERDUE);
}

export async function getCashWithStaff(now: Date) {
  const [rows, names] = await Promise.all([
    db
      .select({
        id: walletMovements.id,
        collectorId: walletMovements.collectorId,
        kind: walletMovements.kind,
        amountPaise: walletMovements.amountPaise,
        refId: walletMovements.refId,
        createdAt: walletMovements.createdAt,
      })
      .from(walletMovements),
    nameMaps(),
  ]);
  return cashWithStaff(rows, names.people, now);
}
