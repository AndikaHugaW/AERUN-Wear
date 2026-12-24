import Link from "next/link";
import ProductCard from "@/components/store/ProductCard";
import ProductFilters from "@/components/store/ProductFilters";
import { GENDER_LABELS } from "@/lib/config";
import { getT } from "@/lib/i18n/server";
import {
  getFilterOptions,
  listCategories,
  listProducts,
  listStyles,
  parseProductFilters,
  SORT_OPTIONS,
  type Taxonomy,
} from "@/lib/store/catalog";
import { isCategoryFor } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const generateMetadata = () => ({ title: `${getT()("Produk")} | AERUN Wear` });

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

const tabsOf = (list: Taxonomy[]) => [
  { value: null, label: "Semua" },
  ...list.map((item) => ({ value: item.slug, label: item.name })),
];

const tabClass = (active: boolean) =>
  `text-sm whitespace-nowrap transition-colors ${
    active ? "font-bold text-gray-900" : "font-light text-gray-600 hover:text-gray-900"
  }`;

/** Menu kategori/style di sidebar: baris geser di layar kecil, daftar tegak di desktop. */
function TaxonomyNav({
  label,
  param,
  list,
  current,
  searchParams,
}: {
  label: string;
  param: "category" | "style";
  list: Taxonomy[];
  current: string | undefined;
  searchParams: SearchParams;
}) {
  const t = getT();
  return (
    <nav aria-label={t(label)} className="border-b border-gray-200 pb-6">
      <h3 className="mb-3 text-xs uppercase tracking-[0.12em] text-gray-400">{t(label)}</h3>
      <ul className="flex gap-6 overflow-x-auto scrollbar-hide lg:flex-col lg:gap-2 lg:overflow-visible">
        {tabsOf(list).map((tab) => {
          const active = (current ?? null) === tab.value;
          return (
            <li key={tab.label}>
              <Link
                href={hrefWith(searchParams, { [param]: tab.value })}
                aria-current={active ? "page" : undefined}
                className={tabClass(active)}
              >
                {t(tab.label)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export default async function ProductsPage({ searchParams }: { searchParams: SearchParams }) {
  const t = getT();
  const parsed = parseProductFilters(searchParams);
  const [allCategories, styles, options] = await Promise.all([listCategories(), listStyles(), getFilterOptions()]);
  const categories = allCategories.filter((c) => isCategoryFor(c.slug, parsed.gender));
  // Slug yang tidak dikenal atau bukan untuk gender ini diabaikan, sama seperti filter lain.
  const category = categories.find((c) => c.slug === parsed.category);
  const style = styles.find((s) => s.slug === parsed.style);
  const filters = { ...parsed, category: category?.slug, style: style?.slug };
  const items = await listProducts(filters);

  const categoryLabel = [style?.name, category && t(category.name)].filter(Boolean).join(" ") || t("Semua Produk");
  const genderLabel = filters.gender ? t(GENDER_LABELS[filters.gender]) : null;

  return (
    <main className="min-h-screen bg-white">
      {/* Gender Menu */}
      <section className="border-b border-gray-200">
        <div className="w-full px-6 sm:px-8 lg:px-12 xl:px-16 2xl:px-24">
          <nav aria-label="Gender" className="flex items-center justify-center gap-8 h-16">
            {GENDER_TABS.map((tab) => {
              const active = (filters.gender ?? null) === tab.value;
              return (
                <Link
                  key={tab.label}
                  href={hrefWith(searchParams, {
                    gender: tab.value,
                    category: category && isCategoryFor(category.slug, tab.value) ? category.slug : null,
                  })}
                  aria-current={active ? "page" : undefined}
                  className={`text-sm transition-colors relative ${
                    active ? "font-bold text-gray-900" : "font-light text-gray-600 hover:text-gray-900"
                  }`}
                >
                  {t(tab.label)}
                  {active && <span className="absolute left-0 -bottom-4 h-0.5 bg-black w-full"></span>}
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
          <h1 className="text-5xl md:text-6xl lg:text-7xl font-medium">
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
                    {genderLabel ?? t("Semua")} / {categoryLabel}
                  </p>
                  <h2 className="text-3xl font-medium text-gray-900">{categoryLabel}</h2>
                  <p className="mt-1 text-sm text-gray-500">{t("{n} produk", { n: items.length })}</p>
                </div>
                <TaxonomyNav
                  label="Kategori"
                  param="category"
                  list={categories}
                  current={filters.category}
                  searchParams={searchParams}
                />
                <TaxonomyNav
                  label="Style"
                  param="style"
                  list={styles}
                  current={filters.style}
                  searchParams={searchParams}
                />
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
                  <p className="text-gray-600 mb-3">{t("Tidak ada produk yang cocok dengan filter ini.")}</p>
                  <Link href="/products" className="text-sm text-gray-600 hover:text-gray-900 underline">
                    {t("Lihat semua produk")}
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
    </main>
  );
}
