import Link from "next/link";
import Footer from "@/components/Footer";
import ProductCard from "@/components/store/ProductCard";
import ProductFilters from "@/components/store/ProductFilters";
import { CATEGORY_LABELS, GENDER_LABELS } from "@/lib/config";
import {
  getFilterOptions,
  listProducts,
  parseProductFilters,
  SORT_OPTIONS,
} from "@/lib/store/catalog";

export const dynamic = "force-dynamic";
export const metadata = { title: "Produk | AERUN Wear" };

type SearchParams = Record<string, string | string[] | undefined>;

function hrefWith(params: SearchParams, changes: Record<string, string | null>): string {
  const next = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (typeof value === "string") next.set(key, value);
  }
  for (const [key, value] of Object.entries(changes)) {
    if (value) next.set(key, value);
    else next.delete(key);
  }
  const qs = next.toString();
  return qs ? `/products?${qs}` : "/products";
}

const GENDER_TABS = [
  { value: null, label: "Semua" },
  { value: "men", label: GENDER_LABELS.men },
  { value: "women", label: GENDER_LABELS.women },
] as const;

const CATEGORY_TABS = [
  { value: null, label: "Semua" },
  ...(Object.keys(CATEGORY_LABELS) as (keyof typeof CATEGORY_LABELS)[]).map((value) => ({
    value,
    label: CATEGORY_LABELS[value],
  })),
];

export default async function ProductsPage({ searchParams }: { searchParams: SearchParams }) {
  const filters = parseProductFilters(searchParams);
  const [items, options] = await Promise.all([listProducts(filters), getFilterOptions()]);

  const categoryLabel = filters.category ? CATEGORY_LABELS[filters.category] : "Semua Produk";
  const genderLabel = filters.gender ? GENDER_LABELS[filters.gender] : null;

  return (
    <main className="min-h-screen bg-white">
      {/* Gender & Category Menu */}
      <section className="border-b border-gray-200">
        <div className="w-full px-6 sm:px-8 lg:px-12 xl:px-16 2xl:px-24">
          <nav aria-label="Gender" className="flex items-center justify-center gap-8 h-16 border-b border-gray-200">
            {GENDER_TABS.map((tab) => {
              const active = (filters.gender ?? null) === tab.value;
              return (
                <Link
                  key={tab.label}
                  href={hrefWith(searchParams, { gender: tab.value })}
                  aria-current={active ? "page" : undefined}
                  className={`text-sm transition-colors relative ${
                    active ? "font-bold text-gray-900" : "font-light text-gray-600 hover:text-gray-900"
                  }`}
                >
                  {tab.label}
                  {active && <span className="absolute left-0 -bottom-4 h-0.5 bg-black w-full"></span>}
                </Link>
              );
            })}
          </nav>
          <nav aria-label="Kategori" className="flex items-center justify-center gap-8 h-14 overflow-x-auto">
            {CATEGORY_TABS.map((tab) => {
              const active = (filters.category ?? null) === tab.value;
              return (
                <Link
                  key={tab.label}
                  href={hrefWith(searchParams, { category: tab.value })}
                  aria-current={active ? "page" : undefined}
                  className={`text-sm whitespace-nowrap transition-colors ${
                    active ? "font-bold text-gray-900" : "font-light text-gray-600 hover:text-gray-900"
                  }`}
                >
                  {tab.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </section>

      {/* Category Banner */}
      <section className="relative bg-black text-white overflow-hidden">
        <div className="absolute inset-0 z-0 opacity-20">
          <div
            className="absolute inset-0"
            style={{
              backgroundImage: `linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px),
                              linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px)`,
              backgroundSize: "40px 40px",
            }}
          ></div>
        </div>
        <div className="relative z-10 w-full px-6 sm:px-8 lg:px-12 xl:px-16 2xl:px-24 py-16 md:py-24 text-center">
          <h1 className="text-5xl md:text-6xl lg:text-7xl font-normal">
            {genderLabel ? `${genderLabel} - ${categoryLabel}` : categoryLabel}
          </h1>
        </div>
      </section>

      {/* Main Content Area */}
      <section className="bg-white min-h-screen">
        <div className="w-full px-6 sm:px-8 lg:px-12 xl:px-16 2xl:px-24 py-12 md:py-16">
          <div className="flex flex-col lg:flex-row gap-8 lg:gap-12">
            {/* Left Sidebar */}
            <aside className="lg:w-64 flex-shrink-0">
              <div className="space-y-6">
                <div>
                  <p className="text-sm text-gray-600 mb-2">
                    {genderLabel ?? "Semua"} / {categoryLabel}
                  </p>
                  <h2 className="text-3xl font-normal text-gray-900">{categoryLabel}</h2>
                  <p className="mt-1 text-sm text-gray-500">{items.length} produk</p>
                </div>
                <ProductFilters
                  sizes={options.sizes}
                  colors={options.colors}
                  maxPrice={options.maxPrice}
                  sortOptions={SORT_OPTIONS}
                />
              </div>
            </aside>

            {/* Products Grid */}
            <div className="flex-1">
              {items.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 text-center">
                  <p className="text-gray-600 mb-3">Tidak ada produk yang cocok dengan filter ini.</p>
                  <Link href="/products" className="text-sm text-gray-600 hover:text-gray-900 underline">
                    Lihat semua produk
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {items.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
