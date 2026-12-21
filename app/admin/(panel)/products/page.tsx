import Image from "next/image";
import Link from "next/link";
import { listAdminProducts } from "@/lib/admin/products";
import { requireAdmin } from "@/lib/auth/session";
import { AVAILABILITY_LABELS, CATEGORY_LABELS, formatRupiah, PRODUCT_STATUS_LABELS } from "@/lib/config";
import { PLACEHOLDER_IMAGE } from "@/lib/store/catalog";

export default async function AdminProducts() {
  await requireAdmin();
  const products = await listAdminProducts();

  return (
    <div className="p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Manage Products</h1>
          <Link href="/admin/products/new" className="px-6 py-2 bg-black text-white rounded hover:bg-gray-800">
            Add New Product
          </Link>
        </div>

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
                <p className="text-xs text-gray-900 uppercase mb-1 font-medium">{CATEGORY_LABELS[product.category]}</p>
                <h2 className="font-semibold mb-2 line-clamp-2 text-gray-900">{product.name}</h2>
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
            <p className="text-gray-900">No products found.</p>
            <Link
              href="/admin/products/new"
              className="mt-4 inline-block px-6 py-2 bg-black text-white rounded hover:bg-gray-800"
            >
              Add Your First Product
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
