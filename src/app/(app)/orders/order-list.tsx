import { eq, ilike, inArray, or, sql } from "drizzle-orm";
import Link from "next/link";
import { StatusChip } from "@/components/app/status-chip";
import { db } from "@/db";
import { dispatches, orders, products, retailers } from "@/db/schema";
import { formatDate } from "@/lib/datetime";
import { formatINR } from "@/lib/money";
import { cancelledNote, orderCardActions } from "@/lib/order-access";
import { escapeLike, isOrderIdTerm, orderSearchTerms } from "@/lib/order-filter-rules";
import { isOrderStatus, orderValuePaise } from "@/lib/order-rules";
import { bagsText } from "@/lib/words";

const orderCardColumns = {
  id: orders.id,
  bags: orders.bags,
  ratePaise: orders.ratePaise,
  status: orders.status,
  salesRepId: orders.salesRepId,
  createdAt: orders.createdAt,
  retailer: retailers.name,
  product: products.name,
};

export type OrderCardRow = {
  id: string;
  bags: number;
  ratePaise: number | null;
  status: string;
  salesRepId: string | null;
  createdAt: Date;
  retailer: string;
  product: string;
};

/** Every word must match the shop name, place, phone, or the start of the order number. */
export function orderSearchWhere(q: string) {
  return orderSearchTerms(q).map((term) => {
    const like = `%${escapeLike(term)}%`;
    return or(
      ilike(retailers.name, like),
      ilike(retailers.place, like),
      ilike(retailers.phone, like),
      isOrderIdTerm(term) ? ilike(sql`${orders.id}::text`, `${term}%`) : undefined,
    );
  });
}

export type OrderLoad = { orderId: string; bags: number; ratePaise: number };

/**
 * Truck loads: the amount counts each load at its own rate (staff only), and a cancelled
 * order shows how many bags went out.
 */
export async function getOrderLoads(orderIds: string[]): Promise<OrderLoad[]> {
  if (orderIds.length === 0) return [];
  return db
    .select({ orderId: dispatches.orderId, bags: dispatches.bags, ratePaise: dispatches.ratePaise })
    .from(dispatches)
    .where(inArray(dispatches.orderId, orderIds));
}

/** Order cards' rows: orders joined to their shop and product. Add the where, order and limit. */
export function selectOrderCards() {
  return db
    .select(orderCardColumns)
    .from(orders)
    .innerJoin(retailers, eq(orders.retailerId, retailers.id))
    .innerJoin(products, eq(orders.productId, products.id));
}

/** One order in a list styled matching the modern prototype cards. */
export function OrderCard({
  order: o,
  loads,
  href,
  index,
  showPrice,
  viewer,
}: {
  order: OrderCardRow;
  loads: OrderLoad[];
  href: string;
  index: number;
  showPrice: boolean;
  viewer: { id: string; role?: string | null | undefined };
}) {
  const own = loads.filter((l) => l.orderId === o.id);
  const sentBags = own.reduce((n, l) => n + l.bags, 0);
  const remaining = Math.max(0, o.bags - sentBags);
  const value = orderValuePaise({ ...o, loads: own });
  const note = cancelledNote(o.status, o.bags, sentBags);
  const orderNum = o.id.slice(0, 6).toUpperCase();

  const { canDispatch, canApprove, canFillRate: needsRate, canAlsoApprove } = orderCardActions(
    { role: viewer.role, userId: viewer.id },
    o,
    remaining,
  );

  return (
    <div className="group block rounded-2xl bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.06)] transition-all duration-150 hover:shadow-[0_4px_12px_rgba(15,23,42,0.08)]">
      <Link href={href} className="block">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              #ORD-{orderNum} · {formatDate(o.createdAt)}
            </span>
            <h3 className="mt-0.5 truncate text-base font-extrabold text-[#0F172A] transition-colors group-hover:text-[#164BB8]">
              {o.retailer}
            </h3>
          </div>
          {isOrderStatus(o.status) && <StatusChip status={o.status} />}
        </div>

        <div className="mt-3 flex items-center justify-between rounded-xl bg-[#F7F8FA] p-3 text-xs">
          <div>
            <span className="text-sm font-extrabold text-[#0F172A] tabular">{bagsText(o.bags)}</span>
            <span className="block text-[11px] font-medium text-slate-500">{o.product}</span>
          </div>
          <div className="text-right">
            {showPrice && value !== null && (
              <span className="text-sm font-extrabold text-[#0F172A] tabular">{formatINR(value, { hidePaise: true })}</span>
            )}
            {showPrice && o.ratePaise !== null && (
              <span className="block text-[11px] font-medium text-slate-500 tabular">
                @ {formatINR(o.ratePaise)}/bag
              </span>
            )}
          </div>
        </div>

        {note && <div className="mt-2 text-xs font-semibold text-[#DC2626]">{note}</div>}
      </Link>

      {showPrice && (canDispatch || canApprove || needsRate) && (
        <div className="mt-3 flex items-center justify-end gap-2 pt-1">
          {canDispatch && (
            <Link
              href={`/dispatch?orderId=${o.id}`}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#164BB8] px-3.5 py-1.5 text-xs font-bold text-white shadow-xs transition-transform active:scale-95"
            >
              🚚 Dispatch ({bagsText(remaining)} left)
            </Link>
          )}
          {canApprove && (
            <Link
              href={href}
              className="inline-flex items-center gap-1 rounded-full bg-[#D1FAE5] px-3.5 py-1.5 text-xs font-bold text-[#065F46] transition-transform active:scale-95"
            >
              ✓ Approve
            </Link>
          )}
          {needsRate && (
            <Link
              href={href}
              className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3.5 py-1.5 text-xs font-bold text-amber-800 transition-transform active:scale-95"
            >
              {canAlsoApprove ? "⚡ Set Rate & Approve" : "⚡ Set Rate"}
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
