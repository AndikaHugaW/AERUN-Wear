import Link from "next/link";
import { notFound } from "next/navigation";
import Footer from "@/components/Footer";
import ProductGallery from "@/components/store/ProductGallery";
import ProductPurchase from "@/components/store/ProductPurchase";
import WishlistButton from "@/components/store/WishlistButton";
import { getCurrentCustomer } from "@/lib/auth/customer-session";
import {
  AVAILABILITY_LABELS,
  CATEGORY_LABELS,
  DEFAULT_PRE_ORDER_TERMS,
  formatRupiah,
  GENDER_LABELS,
  SEED_DESCRIPTION,
} from "@/lib/config";
import { getProductBySlug, isInWishlist, PLACEHOLDER_IMAGE } from "@/lib/store/catalog";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: { slug: string } }) {
  const detail = await getProductBySlug(params.slug);
  return { title: detail ? `${detail.product.name} | AERUN Wear` : "Produk tidak ditemukan | AERUN Wear" };
}

export default async function ProductDetailPage({ params }: { params: { slug: string } }) {
  const detail = await getProductBySlug(params.slug);
  if (!detail) notFound();
  const { product, variants, images } = detail;
  const customer = await getCurrentCustomer();
  const saved = customer ? await isInWishlist(customer.id, product.id) : false;

  const isPreOrder = product.availability === "pre_order";
  const discount =
    product.compareAtPrice && product.compareAtPrice > product.price
      ? Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100)
      : 0;
  const galleryImages =
    images.length > 0
      ? images.map((image) => ({ url: image.url, alt: image.alt ?? product.name }))
      : [{ url: PLACEHOLDER_IMAGE, alt: product.name }];
  const description = product.description === SEED_DESCRIPTION ? "" : product.description;
  const terms = (product.preOrderTerms ?? DEFAULT_PRE_ORDER_TERMS).split("\n").filter(Boolean);

  return (
    <main className="min-h-screen bg-white">
      <div className="w-full px-6 sm:px-8 lg:px-12 xl:px-16 2xl:px-24 py-8 md:py-12">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="mb-6 text-sm text-gray-600">
          <Link href="/" className="hover:text-gray-900">
            Home
          </Link>
          <span className="mx-2">/</span>
          <Link href="/products" className="hover:text-gray-900">
            Produk
          </Link>
          <span className="mx-2">/</span>
          <Link href={`/products?category=${product.category}`} className="hover:text-gray-900">
            {CATEGORY_LABELS[product.category]}
          </Link>
          <span className="mx-2">/</span>
          <span className="text-gray-900">{product.name}</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
          <ProductGallery images={galleryImages} />

          <div className="space-y-6">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <span
                  className={`text-xs font-semibold px-2.5 py-1 rounded ${
                    isPreOrder ? "bg-black text-white" : "bg-gray-100 text-gray-900"
                  }`}
                >
                  {AVAILABILITY_LABELS[product.availability]}
                </span>
                <span className="text-xs text-gray-600">
                  {CATEGORY_LABELS[product.category]} · {GENDER_LABELS[product.gender]}
                </span>
              </div>
              <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">{product.name}</h1>
              <div className="flex items-center gap-3">
                <span className="text-3xl font-bold text-gray-900">{formatRupiah(product.price)}</span>
                {discount > 0 && product.compareAtPrice && (
                  <>
                    <span className="text-xl text-gray-500 line-through">
                      {formatRupiah(product.compareAtPrice)}
                    </span>
                    <span className="bg-red-500 text-white text-xs font-bold px-2 py-1 rounded">
                      -{discount}%
                    </span>
                  </>
                )}
              </div>
            </div>

            {isPreOrder && (
              <section aria-labelledby="pre-order-heading" className="border border-gray-900 rounded-lg p-4">
                <h2 id="pre-order-heading" className="text-sm font-bold text-gray-900 mb-1">
                  Produk Pre-Order
                </h2>
                {product.preOrderEstimate && (
                  <p className="text-sm text-gray-900 mb-3">{product.preOrderEstimate}</p>
                )}
                <ul className="list-disc pl-5 space-y-1 text-sm text-gray-600">
                  {terms.map((term) => (
                    <li key={term}>{term}</li>
                  ))}
                </ul>
              </section>
            )}

            <ProductPurchase
              slug={product.slug}
              signedIn={customer !== null}
              availability={product.availability}
              variants={variants.map((variant) => ({
                id: variant.id,
                size: variant.size,
                color: variant.color,
                stock: variant.stock,
              }))}
            />

            <WishlistButton productId={product.id} slug={product.slug} saved={saved} signedIn={customer !== null} />

            {description && (
              <section className="border-t border-gray-200 pt-6">
                <h2 className="text-lg font-bold text-gray-900 mb-3">Deskripsi</h2>
                <p className="text-gray-600 leading-relaxed whitespace-pre-line">{description}</p>
              </section>
            )}
          </div>
        </div>
      </div>
      <Footer />
    </main>
  );
}
