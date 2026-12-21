import Link from "next/link";
import ProductForm from "@/components/admin/ProductForm";
import { requireAdmin } from "@/lib/auth/session";
import { listCategories, listStyles } from "@/lib/store/catalog";

export default async function NewProduct() {
  await requireAdmin();
  const [categories, styles] = await Promise.all([listCategories(), listStyles()]);
  return (
    <div className="p-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-medium text-gray-900">Add New Product</h1>
          <Link
            href="/admin/products"
            className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors text-gray-900 font-normal"
          >
            ← Back to Products
          </Link>
        </div>
        <ProductForm categories={categories} styles={styles} />
      </div>
    </div>
  );
}
