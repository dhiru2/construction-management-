"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type UiLang = "en" | "hi";

type LangContextValue = {
  lang: UiLang;
  toggleLang: () => void;
  t: (en: string, hi: string) => string;
};

const LangContext = createContext<LangContextValue>({
  lang: "en",
  toggleLang: () => {},
  t: (en) => en,
});

const STORAGE_KEY = "cement_ui_lang";

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<UiLang>("en");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "hi" || saved === "en") {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setLang(saved);
      }
    } catch {}
  }, []);

  function toggleLang() {
    setLang((prev) => {
      const next: UiLang = prev === "en" ? "hi" : "en";
      try {
        window.localStorage.setItem(STORAGE_KEY, next);
      } catch {}
      return next;
    });
  }

  const t = (en: string, hi: string) => (lang === "hi" ? hi : en);

  return <LangContext.Provider value={{ lang, toggleLang, t }}>{children}</LangContext.Provider>;
}

export function useUiLang() {
  return useContext(LangContext);
}

/** Inline text helper for Server Components to render EN or Hinglish dynamically. */
export function UiText({ en, hi }: { en: string; hi: string }) {
  const { lang } = useUiLang();
  return <>{lang === "hi" ? hi : en}</>;
}

/** Calm 1-tap EN / हिंदी toggle pill for the top header. */
export function LangToggle() {
  const { lang, toggleLang } = useUiLang();
  return (
    <button
      type="button"
      onClick={toggleLang}
      aria-label="Switch language between English and Hinglish"
      className="inline-flex h-8 items-center gap-1 rounded-full bg-white px-2.5 text-[11px] font-bold tracking-tight text-[#0F172A] shadow-[0_1px_3px_rgba(15,23,42,0.08)] ring-1 ring-slate-900/5 transition-transform active:scale-95"
    >
      <span className={lang === "en" ? "text-[#164BB8]" : "text-slate-400"}>EN</span>
      <span className="text-slate-300">/</span>
      <span className={lang === "hi" ? "text-[#065F46]" : "text-slate-500"}>हिंदी</span>
    </button>
  );
}
