"use client";

import * as Slider from "@radix-ui/react-slider";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { flushSync } from "react-dom";
import { useT } from "@/components/LocaleProvider";
import { AVAILABILITY_LABELS, formatRupiah } from "@/lib/config";

type Props = {
  sizes: string[];
  colors: string[];
  maxPrice: number;
  sortOptions: Record<string, string>;
};

type Section = "search" | "availability" | "size" | "color" | "price" | "sort";

const SECTIONS: { id: Section; label: string }[] = [
  { id: "search", label: "Cari" },
  { id: "availability", label: "Ketersediaan" },
  { id: "size", label: "Ukuran" },
  { id: "color", label: "Warna" },
  { id: "price", label: "Harga" },
  { id: "sort", label: "Urutkan" },
];

const FILTER_KEYS = ["q", "availability", "size", "color", "min", "max", "sort"];

const PRICE_STEP = 10_000;

type PriceRangeProps = {
  /** Nilai `min` dan `max` dari URL; null = tidak dibatasi. */
  min: string | null;
  max: string | null;
  maxPrice: number;
  onCommit: (min: string | null, max: string | null) => void;
};

/** Slider rentang harga. Label ikut bergerak saat diseret; filter baru diterapkan saat titik dilepas. */
function PriceRange({ min, max, maxPrice, onCommit }: PriceRangeProps) {
  const t = useT();
  const limit = Math.max(Math.ceil(maxPrice / PRICE_STEP), 1) * PRICE_STEP;
  const fromUrl = (value: string | null, fallback: number) =>
    Math.min(Math.round((parseInt(value ?? "", 10) || fallback) / PRICE_STEP) * PRICE_STEP, limit);
  const high = Math.max(fromUrl(max, limit), PRICE_STEP);
  const low = Math.max(Math.min(fromUrl(min, 0), high - PRICE_STEP), 0);
  const [range, setRange] = useState([low, high]);
  const committed = useRef(`${low}-${high}`);

  // Ikuti URL saat diubah dari luar (tombol back, hapus filter), tapi jangan timpa titik yang sedang diseret.
  useEffect(() => {
    if (committed.current !== `${low}-${high}`) setRange([low, high]);
    committed.current = `${low}-${high}`;
  }, [low, high]);

  const commit = ([nextLow, nextHigh]: number[]) => {
    committed.current = `${nextLow}-${nextHigh}`;
    onCommit(nextLow > 0 ? String(nextLow) : null, nextHigh < limit ? String(nextHigh) : null);
  };
  const reset = () => {
    setRange([0, limit]);
    commit([0, limit]);
  };

  return (
    // Jarak samping memberi ruang untuk area sentuh 44px, yang lebih lebar dari lingkarannya.
    <div className="px-1.5">
      <div className="flex justify-between text-gray-900">
        <span>{formatRupiah(range[0])}</span>
        <span>{formatRupiah(range[1])}</span>
      </div>
      <Slider.Root
        value={range}
        // Tanpa flushSync, titik yang dilepas cepat menyimpan nilai satu langkah sebelumnya.
        onValueChange={(next) => flushSync(() => setRange(next))}
        onValueCommit={commit}
        max={limit}
        step={PRICE_STEP}
        minStepsBetweenThumbs={1}
        preserveThumbOrder
        // Di ujung kanan kedua titik bertumpuk; titik minimum (anak kedua) harus di atas supaya masih bisa ditarik ke kiri.
        className={`relative flex h-11 w-full touch-none select-none items-center ${
          range[0] > limit / 2 ? "[&>:nth-child(2)]:z-10" : ""
        }`}
      >
        <Slider.Track className="relative h-0.5 grow bg-gray-200">
          <Slider.Range className="absolute h-full bg-black" />
        </Slider.Track>
        {[t("Harga minimum"), t("Harga maksimum")].map((label, index) => (
          <Slider.Thumb
            key={index}
            aria-label={label}
            aria-valuetext={formatRupiah(range[index])}
            className="relative block size-[18px] cursor-pointer rounded-full border-[1.5px] border-black bg-white before:absolute before:left-1/2 before:top-1/2 before:size-11 before:-translate-x-1/2 before:-translate-y-1/2 focus:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2"
          />
        ))}
      </Slider.Root>
      {(range[0] > 0 || range[1] < limit) && (
        <button type="button" onClick={reset} className="text-xs text-gray-500 underline hover:text-gray-900">
          Reset
        </button>
      )}
    </div>
  );
}

export default function ProductFilters({ sizes, colors, maxPrice, sortOptions }: Props) {
  const router = useRouter();
  const t = useT();
  const pathname = usePathname();
  const params = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [open, setOpen] = useState<Section | null>("availability");
  const [mobileOpen, setMobileOpen] = useState(false);

  const selected = (key: string) => (params.get(key) ?? "").split(",").filter(Boolean);

  const update = (mutate: (next: URLSearchParams) => void) => {
    const next = new URLSearchParams(params.toString());
    mutate(next);
    const qs = next.toString();
    startTransition(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
  };

  const setParam = (key: string, value: string | null) =>
    update((next) => (value ? next.set(key, value) : next.delete(key)));

  const toggleInList = (key: string, value: string) =>
    update((next) => {
      const current = new Set(selected(key));
      if (current.has(value)) current.delete(value);
      else current.add(value);
      if (current.size) next.set(key, [...current].join(","));
      else next.delete(key);
    });

  const activeCount = FILTER_KEYS.filter((k) => params.has(k)).length;

  return (
    <div className={isPending ? "opacity-60" : ""} aria-busy={isPending}>
      <button
        type="button"
        onClick={() => setMobileOpen(!mobileOpen)}
        aria-expanded={mobileOpen}
        aria-controls="product-filters"
        className="lg:hidden w-full border border-gray-300 text-gray-900 py-3 px-6 rounded-lg font-normal hover:bg-gray-50 transition-colors"
      >
        {mobileOpen ? t("Tutup filter") : activeCount > 0 ? `Filter (${activeCount})` : "Filter"}
      </button>
      <div id="product-filters" className={`space-y-1 mt-4 lg:mt-0 lg:block ${mobileOpen ? "" : "hidden"}`}>
        {SECTIONS.map((section) => (
          <div key={section.id} className="border-b border-gray-200">
            <button
              type="button"
              onClick={() => setOpen(open === section.id ? null : section.id)}
              aria-expanded={open === section.id}
              className="w-full flex items-center justify-between py-3 text-left group"
            >
              <span className="text-sm font-normal text-gray-900 uppercase tracking-wide">{t(section.label)}</span>
              <svg
                className={`w-4 h-4 text-gray-600 transition-transform duration-200 ${open === section.id ? "rotate-90" : ""}`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
            <div
              className={`overflow-hidden transition-all duration-300 ease-in-out ${
                open === section.id ? "max-h-96 opacity-100" : "max-h-0 opacity-0"
              }`}
            >
              <div className="py-2 space-y-2">
                <div className="text-sm text-gray-600 px-2">
                  {section.id === "search" && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const q = new FormData(e.currentTarget).get("q")?.toString().trim();
                        setParam("q", q || null);
                      }}
                    >
                      <input
                        type="search"
                        name="q"
                        defaultValue={params.get("q") ?? ""}
                        placeholder={t("Cari produk...")}
                        aria-label={t("Cari produk")}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-black"
                      />
                    </form>
                  )}

                  {section.id === "availability" && (
                    <div className="space-y-2">
                      {(Object.keys(AVAILABILITY_LABELS) as (keyof typeof AVAILABILITY_LABELS)[]).map((value) => (
                        <label key={value} className="flex items-center cursor-pointer hover:bg-gray-50 p-1 rounded">
                          <input
                            type="radio"
                            name="availability"
                            checked={params.get("availability") === value}
                            onChange={() => setParam("availability", value)}
                            className="mr-2"
                          />
                          <span>{t(AVAILABILITY_LABELS[value])}</span>
                        </label>
                      ))}
                      {params.has("availability") && (
                        <button
                          type="button"
                          onClick={() => setParam("availability", null)}
                          className="text-xs text-gray-500 underline hover:text-gray-900"
                        >
                          {t("Semua")}
                        </button>
                      )}
                    </div>
                  )}

                  {section.id === "size" && (
                    <div className="flex flex-wrap gap-2">
                      {sizes.length > 0 ? (
                        sizes.map((size) => (
                          <button
                            key={size}
                            type="button"
                            aria-pressed={selected("size").includes(size)}
                            onClick={() => toggleInList("size", size)}
                            className={`px-3 py-1 border rounded text-xs transition-colors ${
                              selected("size").includes(size)
                                ? "bg-black text-white border-black"
                                : "border-gray-300 hover:bg-gray-100"
                            }`}
                          >
                            {size}
                          </button>
                        ))
                      ) : (
                        <p className="text-xs text-gray-400">{t("Belum ada ukuran")}</p>
                      )}
                    </div>
                  )}

                  {section.id === "color" && (
                    <div className="flex flex-wrap gap-2">
                      {colors.length > 0 ? (
                        colors.map((color) => (
                          <button
                            key={color}
                            type="button"
                            aria-pressed={selected("color").includes(color)}
                            onClick={() => toggleInList("color", color)}
                            className={`px-3 py-1 border rounded text-xs transition-colors ${
                              selected("color").includes(color)
                                ? "bg-black text-white border-black"
                                : "border-gray-300 hover:bg-gray-100"
                            }`}
                          >
                            {color}
                          </button>
                        ))
                      ) : (
                        <p className="text-xs text-gray-400">{t("Belum ada warna")}</p>
                      )}
                    </div>
                  )}

                  {section.id === "price" && (
                    <PriceRange
                      min={params.get("min")}
                      max={params.get("max")}
                      maxPrice={maxPrice}
                      onCommit={(min, max) =>
                        update((next) => {
                          if (min) next.set("min", min);
                          else next.delete("min");
                          if (max) next.set("max", max);
                          else next.delete("max");
                        })
                      }
                    />
                  )}

                  {section.id === "sort" && (
                    <select
                      value={params.get("sort") ?? "newest"}
                      onChange={(e) => setParam("sort", e.target.value === "newest" ? null : e.target.value)}
                      aria-label={t("Urutkan produk")}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-black"
                    >
                      {Object.entries(sortOptions).map(([value, label]) => (
                        <option key={value} value={value}>
                          {t(label)}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}

        {activeCount > 0 && (
          <button
            type="button"
            onClick={() =>
              update((next) => FILTER_KEYS.forEach((k) => next.delete(k)))
            }
            className="pt-3 text-sm text-gray-600 hover:text-gray-900 underline"
          >
            {t("Hapus semua filter")}
          </button>
        )}
      </div>
    </div>
  );
}
