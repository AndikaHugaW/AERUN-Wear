import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import ProductForm from "@/components/admin/ProductForm";
import { getAdminProduct } from "@/lib/admin/products";
import { requireAdmin } from "@/lib/auth/session";
import { SEED_DESCRIPTION } from "@/lib/config";
import { listCategories, listStyles, PLACEHOLDER_IMAGE } from "@/lib/store/catalog";

export default async function EditProduct({ params }: { params: { id: string } }) {
  await requireAdmin();
  const [found, categories, styles] = await Promise.all([
    z.uuid().safeParse(params.id).success ? getAdminProduct(params.id) : null,
    listCategories(),
    listStyles(),
  ]);
  if (!found) notFound();
  const { product, variants } = found;
  // Placeholder dari seed tidak ikut ke form; kalau ikut, ia tetap jadi gambar utama setelah foto diunggah.
  const images = found.images.map((i) => i.url).filter((url) => url !== PLACEHOLDER_IMAGE);

  return (
    <div className="p-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-medium text-gray-900">Edit Product</h1>
          <Link
            href="/admin/products"
            className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors text-gray-900 font-normal"
          >
            ← Back to Products
          </Link>
        </div>
        <ProductForm
          productId={product.id}
          categories={categories}
          styles={styles}
          initial={{
            name: product.name,
            nameEn: product.nameEn ?? "",
            slug: product.slug,
            description: product.description === SEED_DESCRIPTION ? "" : product.description,
            descriptionEn: product.descriptionEn ?? "",
            categoryId: product.categoryId,
            styleIds: found.styleIds,
            gender: product.gender,
            price: String(product.price),
            compareAtPrice: product.compareAtPrice === null ? "" : String(product.compareAtPrice),
            availability: product.availability,
            preOrderEstimate: product.preOrderEstimate ?? "",
            preOrderTerms: product.preOrderTerms ?? "",
            status: product.status,
            isFeatured: product.isFeatured,
            images: images.length ? images : [""],
            colors: [...new Set(variants.map((v) => v.color))].map((name) => ({ key: name, name })),
            variants: variants.map((v) => ({
              key: v.id,
              id: v.id,
              size: v.size,
              colorKey: v.color,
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
