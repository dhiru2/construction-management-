import { cn } from "@/lib/utils";

/**
 * Class names for a pill-shaped choice (tabs, filters, payment mode, reasons): 48px tall, the
 * selected one in the primary orange. Use on a `button` or a `Link`.
 */
export function chipClass(on: boolean, className?: string) {
  return cn(
    "inline-flex h-10 shrink-0 items-center justify-center rounded-full px-4 text-xs font-bold transition-[background-color,color,transform] duration-150 ease-out active:scale-[0.97]",
    on
      ? "bg-[#D1FAE5] text-[#065F46]"
      : "bg-white text-slate-600 shadow-[0_1px_3px_rgba(15,23,42,0.06)] hover:text-slate-900",
    className,
  );
}

/** A count badge inside a chip ("Sales 3"), set apart from the label. `on` matches the chip's state. */
export function ChipCount({ n, on }: { n: number; on: boolean }) {
  return (
    <span
      className={cn(
        "tabular ml-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-bold",
        on ? "bg-[#065F46]/15 text-[#065F46]" : "bg-slate-100 text-slate-600",
      )}
    >
      {n}
    </span>
  );
}
