import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { BackButton } from "./back-button";

/**
 * The title row at the top of every screen (not Home). Always 48px tall, so screens with and without
 * an `action` line up. `back` is the parent screen's href: the arrow goes there (owner decision,
 * PLAN-v3: a back arrow on every inner screen). A bottom-tab screen has no `back`.
 */
export function PageHeader({
  title,
  back,
  action,
  children,
}: {
  /** One or two words, or a record name on detail screens. */
  title: ReactNode;
  /** Href of the parent screen; renders the back arrow. Leave out on a bottom-tab screen. */
  back?: string;
  /** Right side: a StatusChip or TextLink(s). */
  action?: ReactNode;
  /** Subtitle line(s) under the title. */
  children?: ReactNode;
}) {
  return (
    <header className="flex flex-col">
      <div className="flex min-h-12 items-center gap-2.5">
        {back && <BackButton fallback={back} />}
        <h1 className="min-w-0 flex-1 text-xl leading-tight font-extrabold tracking-tight text-[#0F172A] [overflow-wrap:anywhere]">{title}</h1>
        {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
      </div>
      {children && <div className={cn("mt-1 text-xs font-medium text-slate-500", back && "pl-11")}>{children}</div>}
    </header>
  );
}
