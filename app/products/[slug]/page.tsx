import Link from "next/link";
import { notFound } from "next/navigation";
import { Fragment, Suspense, type CSSProperties } from "react";
import Accordion from "@/components/store/Accordion";
import ProductGallery from "@/components/store/ProductGallery";
import ProductPurchase from "@/components/store/ProductPurchase";
import RelatedProducts, { RelatedProductsSkeleton } from "@/components/store/RelatedProducts";
import Reveal from "@/components/store/Reveal";
import WishlistButton from "@/components/store/WishlistButton";
import { getCurrentCustomer } from "@/lib/auth/customer-session";
import { AVAILABILITY_LABELS, DEFAULT_PRE_ORDER_TERMS, formatRupiah, SEED_DESCRIPTION } from "@/lib/config";
import { getT } from "@/lib/i18n/server";
import { getProductBySlug, isInWishlist, PLACEHOLDER_IMAGE } from "@/lib/store/catalog";
import { splitDescription } from "@/lib/store/description";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: { slug: string } }) {
  const detail = await getProductBySlug(params.slug);
  return { title: `${detail ? detail.product.name : getT()("Produk tidak ditemukan")} | AERUN Wear` };
}

/** Kolom galeri dan kartu pembelian; dipakai lagi oleh deskripsi supaya keduanya sejajar. */
const COLUMNS = "lg:grid lg:grid-cols-[62%_31%] lg:justify-between lg:px-10";

export default async function ProductDetailPage({ params }: { params: { slug: string } }) {
  const detail = await getProductBySlug(params.slug);
  if (!detail) notFound();
  const { product, category, variants, images } = detail;
  const t = getT();
  const customer = await getCurrentCustomer();
  const saved = customer ? await isInWishlist(customer.id, product.id) : false;

  const isPreOrder = product.availability === "pre_order";
  const discount =
    product.compareAtPrice && product.compareAtPrice > product.price
      ? Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100)
      : 0;
  const galleryImages =
    images.length > 0
      ? images.map((image) => ({ url: image.url, alt: product.name }))
      : [{ url: PLACEHOLDER_IMAGE, alt: product.name }];

  const description = splitDescription(product.description === SEED_DESCRIPTION ? "" : product.description);
  const terms = isPreOrder ? (product.preOrderTerms ?? DEFAULT_PRE_ORDER_TERMS).split("\n").filter(Boolean) : [];
  const shipping = [product.preOrderEstimate, ...terms].filter((line): line is string => isPreOrder && !!line);
  // Estimasi, syarat pertama (pembayaran), dan syarat terakhir (pembatalan); lengkapnya ada di accordion.
  const highlights = shipping.length > 3 ? [shipping[0], shipping[1], shipping[shipping.length - 1]] : shipping;
  const sections = [
    { title: t("Fitur Utama"), lines: description.features },
    { title: t("Detail Produk"), lines: description.details },
    { title: t("Pengiriman & Pengembalian"), lines: shipping.map((line) => t(line)) },
  ].filter((section) => section.lines.length > 0);

  const breadcrumb = [
    { href: "/", label: "Home" },
    { href: "/products", label: t("Produk") },
    { href: `/products?category=${category.slug}`, label: t(category.name) },
  ];

  return (
    <main className="min-h-screen bg-white pb-20 lg:pb-32">
      {/* Margin negatif: latar abu-abu mulai dari balik header, dibutuhkan saat HEADER_BLEND menyala. */}
      <div className="-mt-16 bg-surface pb-10 pt-16 lg:pb-20">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-x-2 px-4 py-5 text-xs font-medium uppercase tracking-[0.08em] text-gray-600 lg:px-10"
        >
          {breadcrumb.map((item) => (
            <Fragment key={item.href}>
              <Link href={item.href} className="py-1 transition-colors hover:text-gray-900">
                {item.label}
              </Link>
              <svg className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="m9 5 7 7-7 7" />
              </svg>
            </Fragment>
          ))}
          <span aria-current="page" className="py-1 text-gray-900">
            {product.name}
          </span>
        </nav>

        <div className={`items-start ${COLUMNS}`}>
          <ProductGallery images={galleryImages} />

          <div className="product-card product-enter mx-4 mt-4 rounded bg-white p-3 [--enter-duration:300ms] [--enter-from:translateY(-8px)] lg:mx-0 lg:mt-0 lg:p-4">
            <div className="flex items-start justify-between">
              <span className="rounded-sm bg-black px-2 py-1 text-[10px] font-medium uppercase leading-none tracking-[0.08em] text-white">
                {t(AVAILABILITY_LABELS[product.availability])}
              </span>
              <div className="-mr-3 -mt-3">
                <WishlistButton
                  productId={product.id}
                  slug={product.slug}
                  saved={saved}
                  signedIn={customer !== null}
                  iconOnly
                />
              </div>
            </div>

            <p className="text-base font-bold text-gray-900">AERUN</p>
            <h1 className="text-base text-gray-900">{product.name}</h1>
            <p className="mb-5 mt-2 text-base text-gray-900">
              {formatRupiah(product.price)}
              {discount > 0 && product.compareAtPrice && (
                <span className="ml-2 text-[13px] text-gray-600">
                  <s>{formatRupiah(product.compareAtPrice)}</s> -{discount}%
                </span>
              )}
            </p>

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

            {highlights.length > 0 && (
              <ul className="mt-5 space-y-2 text-[13px] leading-snug text-gray-600">
                {highlights.map((line, index) => (
                  <li
                    key={line}
                    style={{ "--i": index } as CSSProperties}
                    className="product-enter flex gap-2 [--enter-duration:200ms] [--enter-ease:ease-in] [--enter-from:translateY(-4px)] [--enter-stagger:150ms]"
                  >
                    <svg className="mt-0.5 h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" d="m5 12.5 4.5 4.5L19 7.5" />
                    </svg>
                    {t(line)}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      {(description.intro || sections.length > 0) && (
        <section aria-labelledby="description-heading" className={`px-4 pt-20 lg:pt-32 ${COLUMNS}`}>
          <h2 id="description-heading" className="sr-only">
            {t("Deskripsi")}
          </h2>
          {description.intro && (
            <Reveal>
              <p className="whitespace-pre-line text-base leading-normal text-gray-900 lg:text-2xl lg:leading-normal">
                {description.intro}
              </p>
            </Reveal>
          )}
          {sections.length > 0 && (
            <Reveal className="mt-10 [--reveal-delay:150ms] [--reveal-duration:300ms] [--reveal-y:8px] lg:col-start-2 lg:-mt-5">
              <Accordion sections={sections} />
            </Reveal>
          )}
        </section>
      )}

      <Suspense fallback={<RelatedProductsSkeleton />}>
        <RelatedProducts productId={product.id} categoryId={product.categoryId} />
      </Suspense>
    </main>
  );
}
