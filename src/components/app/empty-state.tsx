import { Inbox, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { IconTile, type Tone } from "./icon-tile";

/** A single word or two, with a soft icon. No explanations. */
export function EmptyState({
  title,
  action,
  icon = Inbox,
  tone = "slate",
}: {
  title: string;
  action?: ReactNode;
  icon?: LucideIcon;
  tone?: Tone;
}) {
  return (
    <div className="animate-in-up flex flex-col items-center gap-3.5 rounded-2xl bg-white px-6 py-12 text-center shadow-[0_1px_3px_rgba(15,23,42,0.06)]">
      <IconTile icon={icon} tone={tone} size="lg" className="animate-pop" />
      <p className="text-sm font-bold text-slate-500">{title}</p>
      {action}
    </div>
  );
}
