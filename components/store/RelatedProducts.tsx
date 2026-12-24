import Image from "next/image";
import Link from "next/link";
import DragSlider from "@/components/store/DragSlider";
import Reveal from "@/components/store/Reveal";
import { AVAILABILITY_LABELS, formatRupiah } from "@/lib/config";
import { getT } from "@/lib/i18n/server";
import { listRelatedProducts, type RelatedProduct } from "@/lib/store/catalog";

// 1,3 kartu di mobile, 2,5 di tablet, 4 dan sedikit kartu ke-5 di desktop. Pengurangnya adalah jarak 12px antarkartu.
const CARD_WIDTH =
  "w-[calc((100%-12px)/1.3)] shrink-0 md:w-[calc((100%-24px)/2.5)] lg:w-[calc((100%-48px)/4.2)]";
const CARD_SIZES = "(min-width: 1024px) 24vw, (min-width: 768px) 40vw, 75vw";

function RelatedSection({ children }: { children: React.ReactNode }) {
  return (
    <section aria-labelledby="related-heading" className="overflow-x-clip pt-20 lg:pt-32">
      <h2 id="related-heading" className="mb-8 px-4 text-4xl font-medium text-gray-900 lg:px-10">
        {getT()("Produk Terkait")}
      </h2>
      {children}
    </section>
  );
}

function RelatedCard({ product }: { product: RelatedProduct }) {
  const t = getT();
  const badge =
    product.availability === "pre_order" ? AVAILABILITY_LABELS.pre_order : product.soldOut ? "Habis" : null;

  return (
    <li className={`${CARD_WIDTH} snap-start`}>
      <Link
        href={`/products/${product.slug}`}
        className="group block rounded focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-black"
      >
        <div className="relative aspect-[4/5] overflow-hidden rounded bg-surface">
          <Image
            src={product.imageUrl}
            alt=""
            fill
            sizes={CARD_SIZES}
            className={`object-cover ${product.soldOut ? "opacity-60" : ""}`}
          />
          {product.hoverImageUrl && (
            <Image
              src={product.hoverImageUrl}
              alt=""
              fill
              sizes={CARD_SIZES}
              className="object-cover opacity-0 transition-opacity duration-150 ease-out group-hover:opacity-100 motion-reduce:transition-none"
            />
          )}
          {badge && (
            <span className="absolute left-3 top-3 rounded-sm bg-black px-2 py-1 text-[10px] font-medium uppercase leading-none tracking-[0.08em] text-white">
              {t(badge)}
            </span>
          )}
        </div>
        <h3 className="mt-3 text-sm font-medium text-gray-900">{product.name}</h3>
        {product.colors && <p className="mt-1 text-xs text-gray-600">{product.colors}</p>}
        <p className="mt-1 text-sm text-gray-900">
          {formatRupiah(product.price)}
          {product.compareAtPrice && product.compareAtPrice > product.price && (
            <span className="ml-2 text-xs text-gray-500 line-through">{formatRupiah(product.compareAtPrice)}</span>
          )}
        </p>
      </Link>
    </li>
  );
}

export function RelatedProductsSkeleton() {
  return (
    <RelatedSection>
      <div aria-busy="true" className="flex gap-3 overflow-hidden px-4 lg:px-10">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className={`${CARD_WIDTH} animate-pulse motion-reduce:animate-none`}>
            <div className="aspect-[4/5] rounded bg-surface" />
            <div className="mt-3 h-5 w-3/4 rounded bg-surface" />
            <div className="mt-1 h-4 w-1/4 rounded bg-surface" />
            <div className="mt-1 h-5 w-1/3 rounded bg-surface" />
          </div>
        ))}
      </div>
    </RelatedSection>
  );
}

export default async function RelatedProducts({ productId, categoryId }: { productId: string; categoryId: string }) {
  const products = await listRelatedProducts(productId, categoryId);
  if (products.length === 0) return null;

  return (
    <RelatedSection>
      <Reveal className="[--reveal-y:0px]">
        <DragSlider>
          {products.map((product) => (
            <RelatedCard key={product.id} product={product} />
          ))}
        </DragSlider>
      </Reveal>
    </RelatedSection>
  );
}
