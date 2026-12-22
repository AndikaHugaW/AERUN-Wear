"use client";

import { useRouter } from "next/navigation";
import { createContext, useContext, useMemo, useState } from "react";
import { LOCALE_COOKIE, translator, type Locale, type Translate } from "@/lib/i18n";

const LocaleContext = createContext<{ locale: Locale; t: Translate; setLocale: (next: Locale) => void } | null>(null);

export function LocaleProvider({ initial, children }: { initial: Locale; children: React.ReactNode }) {
  const router = useRouter();
  const [locale, setLocaleState] = useState(initial);
  const value = useMemo(
    () => ({
      locale,
      t: translator(locale),
      // Cookie dibaca server; refresh memuat ulang teks dari server tanpa menghilangkan isi form atau posisi scroll.
      setLocale: (next: Locale) => {
        document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
        setLocaleState(next);
        router.refresh();
      },
    }),
    [locale, router],
  );
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale() {
  const context = useContext(LocaleContext);
  if (!context) throw new Error("useLocale harus dipakai di dalam LocaleProvider");
  return context;
}

export const useT = () => useLocale().t;
