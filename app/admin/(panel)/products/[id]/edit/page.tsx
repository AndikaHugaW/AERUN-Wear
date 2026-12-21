import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import ProductForm from "@/components/admin/ProductForm";
import { getAdminProduct } from "@/lib/admin/products";
import { requireAdmin } from "@/lib/auth/session";

export default async function EditProduct({ params }: { params: { id: string } }) {
  await requireAdmin();
  const found = z.uuid().safeParse(params.id).success ? await getAdminProduct(params.id) : null;
  if (!found) notFound();
  const { product, variants, images } = found;

  return (
    <div className="p-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Edit Product</h1>
          <Link
            href="/admin/products"
            className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors text-gray-900 font-normal"
          >
            ← Back to Products
          </Link>
        </div>
        <ProductForm
          productId={product.id}
          initial={{
            name: product.name,
            slug: product.slug,
            description: product.description,
            category: product.category,
            gender: product.gender,
            price: String(product.price),
            compareAtPrice: product.compareAtPrice === null ? "" : String(product.compareAtPrice),
            availability: product.availability,
            preOrderEstimate: product.preOrderEstimate ?? "",
            preOrderTerms: product.preOrderTerms ?? "",
            isActive: product.isActive,
            isFeatured: product.isFeatured,
            images: images.length ? images.map((i) => i.url) : [""],
            variants: variants.map((v) => ({
              key: v.id,
              id: v.id,
              size: v.size,
              color: v.color,
              sku: v.sku,
              stock: String(v.stock),
              initialStock: v.stock,
            })),
          }}
        />
      </div>
    </div>
  );
}
