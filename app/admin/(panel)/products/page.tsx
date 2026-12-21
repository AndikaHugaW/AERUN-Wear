import Image from "next/image";
import Link from "next/link";
import AutoRefresh from "@/components/admin/AutoRefresh";
import { listAdminProducts } from "@/lib/admin/products";
import { requireAdmin } from "@/lib/auth/session";
import { AVAILABILITY_LABELS, formatRupiah, PRODUCT_STATUS_LABELS } from "@/lib/config";
import { PRODUCT_STATUSES } from "@/lib/db/schema";
import { listCategories, PLACEHOLDER_IMAGE } from "@/lib/store/catalog";

type SearchParams = Record<string, string | string[] | undefined>;

const controlClass =
  "px-4 py-2 border border-gray-300 rounded-lg text-sm text-gray-900 bg-white focus:ring-2 focus:ring-black focus:border-transparent";

export default async function AdminProducts({ searchParams }: { searchParams: SearchParams }) {
  await requireAdmin();
  const q = typeof searchParams.q === "string" ? searchParams.q.trim().slice(0, 100) || undefined : undefined;
  const categories = await listCategories();
  const category = categories.find((c) => c.slug === searchParams.category)?.slug;
  const status = PRODUCT_STATUSES.find((s) => s === searchParams.status);
  const products = await listAdminProducts({ q, category, status });
  const isFiltered = Boolean(q || category || status);

  return (
    <div className="p-8">
      <AutoRefresh />
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-medium text-gray-900">Manage Products</h1>
          <Link href="/admin/products/new" className="px-6 py-2 bg-black text-white rounded hover:bg-gray-800">
            Add New Product
          </Link>
        </div>

        <form action="/admin/products" className="mb-6 flex flex-wrap items-center gap-2">
          <input
            type="search"
            name="q"
            aria-label="Search products"
            defaultValue={q}
            placeholder="Product name"
            className={`w-72 ${controlClass}`}
          />
          <select name="category" aria-label="Category" defaultValue={category ?? ""} className={controlClass}>
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
          <select name="status" aria-label="Status" defaultValue={status ?? ""} className={controlClass}>
            <option value="">All statuses</option>
            {PRODUCT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {PRODUCT_STATUS_LABELS[s]}
              </option>
            ))}
          </select>
          <button type="submit" className="px-4 py-2 bg-black text-white rounded-lg text-sm hover:bg-gray-800">
            Search
          </button>
          {/* <a>, bukan <Link>: halaman dimuat ulang supaya isian filter ikut kosong. */}
          {isFiltered && (
            <a href="/admin/products" className="px-2 py-2 text-sm text-gray-600 hover:text-black">
              Clear
            </a>
          )}
          <span className="ml-auto text-sm text-gray-600">
            {products.length} {products.length === 1 ? "product" : "products"}
          </span>
        </form>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {products.map((product) => (
            <div
              key={product.id}
              className="bg-white border border-gray-200 rounded-lg overflow-hidden hover:shadow-lg transition-shadow"
            >
              <div className="relative aspect-square bg-gray-100">
                <Image
                  src={product.imageUrl ?? PLACEHOLDER_IMAGE}
                  alt=""
                  fill
                  sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
                  className="object-cover"
                />
                {product.status !== "active" && (
                  <span className="absolute top-3 left-3 px-2 py-1 rounded bg-gray-900 text-white text-xs font-medium">
                    {PRODUCT_STATUS_LABELS[product.status]}
                  </span>
                )}
              </div>
              <div className="p-4">
                <p className="text-xs text-gray-900 uppercase mb-1 font-medium">{product.categoryName}</p>
                <h2 className="font-medium mb-2 line-clamp-2 text-gray-900">{product.name}</h2>
                <p className="text-sm text-gray-900 font-medium">{formatRupiah(product.price)}</p>
                <p className="text-sm text-gray-600 mb-4">
                  {product.availability === "ready"
                    ? `Stock: ${product.totalStock}`
                    : AVAILABILITY_LABELS[product.availability]}
                </p>
                <Link
                  href={`/admin/products/${product.id}/edit`}
                  className="block w-full text-center px-4 py-2 bg-black text-white rounded hover:bg-gray-800 transition-colors"
                >
                  Edit Product
                </Link>
              </div>
            </div>
          ))}
        </div>

        {products.length === 0 && (
          <div className="text-center py-12">
            <p className="text-gray-900">{isFiltered ? "No products match this search." : "No products found."}</p>
            {!isFiltered && (
              <Link
                href="/admin/products/new"
                className="mt-4 inline-block px-6 py-2 bg-black text-white rounded hover:bg-gray-800"
              >
                Add Your First Product
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
