import Image from "next/image";
import Link from "next/link";
import { formatRupiah } from "@/lib/config";
import { getT } from "@/lib/i18n/server";
import type { ProductCardData } from "@/lib/store/catalog";

export default function ProductCard({ product }: { product: ProductCardData }) {
  const t = getT();
  const discount =
    product.compareAtPrice && product.compareAtPrice > product.price
      ? Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100)
      : 0;

  return (
    <Link
      href={`/products/${product.slug}`}
      className="group cursor-pointer bg-white rounded-lg overflow-hidden relative block"
    >
      {/* Product Image */}
      <div className="relative aspect-square overflow-hidden bg-gray-100">
        <Image
          src={product.imageUrl}
          alt={product.name}
          fill
          sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
          className={`object-cover group-hover:scale-110 transition-transform duration-500 ${
            product.soldOut ? "opacity-60" : ""
          }`}
        />

        {/* Discount Badge - Top Left */}
        {discount > 0 && (
          <div className="absolute top-3 left-3 z-10">
            <span className="bg-red-500 text-white text-xs font-bold px-2 py-1 rounded">-{discount}%</span>
          </div>
        )}

        {/* Availability Badge - Top Right */}
        {product.availability === "pre_order" ? (
          <div className="absolute top-3 right-3 z-10">
            <span className="bg-black text-white text-xs font-bold px-2 py-1 rounded uppercase tracking-wide">
              Pre-Order
            </span>
          </div>
        ) : product.soldOut ? (
          <div className="absolute top-3 right-3 z-10">
            <span className="bg-gray-700 text-white text-xs font-bold px-2 py-1 rounded uppercase tracking-wide">
              {t("Habis")}
            </span>
          </div>
        ) : null}
      </div>

      {/* Product Info */}
      <div className="p-4 space-y-2">
        <p className="text-xs font-bold text-gray-600 uppercase tracking-wider">
          {t(product.categoryName)}
        </p>
        <h3 className="text-base font-medium text-gray-900 line-clamp-2 min-h-12">{product.name}</h3>
        <div className="flex items-center gap-2">
          <span className="text-base font-bold text-gray-900">{formatRupiah(product.price)}</span>
          {discount > 0 && product.compareAtPrice && (
            <span className="text-sm text-gray-400 line-through">{formatRupiah(product.compareAtPrice)}</span>
          )}
        </div>

        {/* Hover CTA (variant must be chosen on the product page); disembunyikan di layar sentuh supaya tidak menyisakan ruang kosong */}
        <span className="mt-3 w-full group/btn relative hidden [@media(hover:hover)_and_(pointer:fine)]:inline-block text-base font-bold text-white opacity-0 group-hover:opacity-100 translate-y-2 group-hover:translate-y-0 transition-all duration-300">
          <span className="absolute inset-0 border border-black"></span>
          <span className="w-full border border-black bg-black py-3 transition-transform group-hover/btn:-translate-x-1 group-hover/btn:-translate-y-1 flex items-center justify-center gap-2">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
            </svg>
            {t(product.soldOut ? "Lihat Produk" : "Pilih Ukuran")}
          </span>
        </span>
      </div>
    </Link>
  );
}
