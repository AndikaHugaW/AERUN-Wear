"use client";

import { useT } from "@/components/LocaleProvider";
import { ANNOUNCEMENT } from "@/lib/config";

/** Bar teks berjalan di atas header. Tidak ikut menempel, jadi hanya terlihat di puncak halaman. */
export default function AnnouncementBar() {
  const t = useT();
  if (!ANNOUNCEMENT) return null;
  // Teks diulang sampai tiap paruh trek lebih lebar dari layar, supaya putarannya tanpa celah.
  const half = (
    <span className="flex shrink-0">
      {Array.from({ length: 12 }, (_, i) => (
        <span key={i} className="px-6">
          {t(ANNOUNCEMENT)}
        </span>
      ))}
    </span>
  );
  return (
    <div className="hero-ticker h-6 overflow-hidden bg-black text-[11px] uppercase tracking-[0.08em] text-white">
      <p className="sr-only">{t(ANNOUNCEMENT)}</p>
      <div aria-hidden="true" className="hero-ticker-track flex h-full w-max items-center">
        {half}
        {half}
      </div>
    </div>
  );
}
