import { cn } from "@/lib/utils";
import type { OrderStatus } from "@/lib/order-rules";

export type { OrderStatus };

const config: Record<OrderStatus, { label: string; chip: string; dot: string }> = {
  placed: { label: "Placed", chip: "bg-amber-100 text-amber-800", dot: "bg-amber-500" },
  approved: { label: "Approved", chip: "bg-[#D1FAE5] text-[#065F46]", dot: "bg-[#047857]" },
  rejected: { label: "Rejected", chip: "bg-[#FEE2E2] text-[#DC2626]", dot: "bg-[#DC2626]" },
  partly_dispatched: { label: "Partly dispatched", chip: "bg-[#EEF2FF] text-[#164BB8]", dot: "bg-[#164BB8]" },
  dispatched: { label: "Dispatched", chip: "bg-[#EEF2FF] text-[#164BB8]", dot: "bg-[#164BB8]" },
  cancelled: { label: "Cancelled", chip: "bg-slate-100 text-slate-600", dot: "bg-slate-400" },
};

/**
 * A soft coloured pill with a dot and a word, one per order status. Colour carries the meaning;
 * nothing blinks. Payments reuse these colours with their own `label` (see receiptChip).
 */
export function StatusChip({ status, label: labelOverride, className }: { status: OrderStatus; label?: string; className?: string }) {
  const { label: defaultLabel, chip, dot } = config[status];
  const label = labelOverride ?? defaultLabel;
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold",
        chip,
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", dot)} />
      {label}
    </span>
  );
}
