"use client";

import { useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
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
                    <form
                      className="space-y-2"
                      onSubmit={(e) => {
                        e.preventDefault();
                        const form = new FormData(e.currentTarget);
                        update((next) => {
                          for (const key of ["min", "max"]) {
                            const v = form.get(key)?.toString().replace(/\D/g, "");
                            if (v) next.set(key, v);
                            else next.delete(key);
                          }
                        });
                      }}
                    >
                      <div className="flex items-center gap-2">
                        <input
                          name="min"
                          inputMode="numeric"
                          defaultValue={params.get("min") ?? ""}
                          placeholder="Min"
                          aria-label={t("Harga minimum")}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-black"
                        />
                        <span>–</span>
                        <input
                          name="max"
                          inputMode="numeric"
                          defaultValue={params.get("max") ?? ""}
                          placeholder={t("Maks")}
                          aria-label={t("Harga maksimum")}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-black"
                        />
                      </div>
                      <div className="flex items-center justify-between text-xs text-gray-500">
                        <span>{t("Hingga {price}", { price: formatRupiah(maxPrice) })}</span>
                        <button type="submit" className="underline hover:text-gray-900">
                          {t("Terapkan")}
                        </button>
                      </div>
                    </form>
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
