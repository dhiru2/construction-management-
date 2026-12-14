"use client";

import { ChevronLeft } from "lucide-react";
import { useRouter } from "next/navigation";

/**
 * Navigates back to the exact previous in-app screen when history exists,
 * falling back to `fallback` when opened directly in a new tab / bookmark.
 */
export function BackButton({ fallback }: { fallback: string }) {
  const router = useRouter();

  function handleBack() {
    const state = window.history.state as { __NA?: boolean; idx?: number } | null;
    const sameOriginRef = Boolean(document.referrer && document.referrer.startsWith(window.location.origin));
    const hasInAppHistory =
      window.history.length > 1 &&
      (Boolean(state?.__NA) || (typeof state?.idx === "number" && state.idx > 0) || sameOriginRef);

    if (hasInAppHistory) {
      router.back();
    } else {
      router.push(fallback);
    }
  }

  return (
    <button
      type="button"
      onClick={handleBack}
      aria-label="Back"
      className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-white text-[#0F172A] shadow-[0_1px_3px_rgba(15,23,42,0.08)] transition-transform duration-150 ease-out active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <ChevronLeft aria-hidden className="size-5" />
    </button>
  );
}
