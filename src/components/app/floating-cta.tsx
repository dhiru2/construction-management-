"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useUiLang } from "./lang-provider";

type CtaConfig = {
  href: string;
  en: string;
  hi: string;
};

/**
 * Floating Royal Blue pill CTA in bottom-right, matched to current screen & role.
 * Main content uses `pb-28` so it never overlaps card buttons.
 */
export function FloatingCta({
  canOrder,
  canPayment,
  canPurchase,
}: {
  canOrder: boolean;
  canPayment: boolean;
  canPurchase: boolean;
}) {
  const pathname = usePathname();
  const { t } = useUiLang();

  let cta: CtaConfig | null = null;

  if (pathname === "/receipts" && canPayment) {
    cta = { href: "/receipts/new", en: "Payment In", hi: "Paisa Jama" };
  } else if ((pathname === "/stock" || pathname === "/godowns") && canPurchase) {
    cta = { href: "/stock?action=purchase", en: "Purchase", hi: "Maal Aaya" };
  } else if (pathname === "/wallet" && canPayment) {
    cta = { href: "/receipts/new", en: "Add Entry", hi: "Nayi Entry" };
  } else if ((pathname === "/dashboard" || pathname === "/orders") && canOrder) {
    cta = { href: "/orders/new", en: "New Order", hi: "Naya Order" };
  }

  if (!cta) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-30 mx-auto flex max-w-md justify-end px-4">
      <Link
        href={cta.href}
        className="pointer-events-auto inline-flex h-12 items-center gap-1.5 rounded-full bg-[#164BB8] px-4 text-sm font-bold text-white shadow-[0_8px_24px_-4px_rgba(22,75,184,0.48)] transition-transform duration-150 hover:brightness-110 active:scale-95"
      >
        <Plus className="size-4" strokeWidth={2.5} />
        <span>{t(cta.en, cta.hi)}</span>
      </Link>
    </div>
  );
}
