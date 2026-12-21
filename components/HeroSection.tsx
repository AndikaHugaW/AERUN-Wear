import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import HeroMedia from "@/components/HeroMedia";
import { HERO } from "@/lib/config";

export type HeroProduct = { slug: string; name: string; image: string; preOrder: boolean };

const FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white";

const WORD_START_MS = 200;
const WORD_STEP_MS = 70;

const delay = (ms: number): CSSProperties => ({ animationDelay: `${ms}ms` });

/** Kartu produk kecil: ringkas satu baris di layar kecil, kartu bergambar di kanan bawah pada desktop. */
function FeaturedCard({ product }: { product: HeroProduct }) {
  return (
    <Link
      href={`/products/${product.slug}`}
      className={`hero-rise group flex items-center gap-3 self-start rounded-lg bg-black/55 p-2 pr-4 backdrop-blur-sm lg:absolute lg:bottom-6 lg:right-6 lg:block lg:w-[245px] lg:pr-2 ${FOCUS}`}
      style={delay(1000)}
    >
      <div className="relative size-16 shrink-0 overflow-hidden rounded lg:aspect-square lg:size-auto lg:w-full">
        <Image
          src={product.image}
          alt={product.name}
          fill
          sizes="(min-width: 1024px) 229px, 64px"
          className="object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-safe:group-hover:scale-[1.04]"
        />
      </div>
      <div className="min-w-0 lg:px-1 lg:pb-1 lg:pt-3">
        <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-white/80">
          {product.preOrder ? "Pre-Order" : "Tersedia Sekarang"}
        </p>
        <p className="mt-1 truncate text-[15px] font-bold leading-snug lg:line-clamp-2 lg:whitespace-normal">{product.name}</p>
      </div>
    </Link>
  );
}

/** Teks berjalan di dasar hero. Pembaca layar mendapat satu salinan statis. */
function Ticker({ items }: { items: string[] }) {
  const group = (
    <span className="flex shrink-0 items-center">
      {items.map((item) => (
        <span key={item} className="flex items-center">
          <span className="px-6">{item}</span>
          <span className="text-red-500">*</span>
        </span>
      ))}
    </span>
  );
  // Satu paruh trek harus lebih lebar dari layar 1920px supaya tidak ada celah.
  const half = (
    <span className="flex shrink-0">
      {group}
      {group}
      {group}
      {group}
    </span>
  );
  return (
    <div className="hero-ticker absolute inset-x-0 bottom-0 z-10 h-10 overflow-hidden bg-black/40 text-xs uppercase tracking-[0.1em]">
      <p className="sr-only">{items.join(". ")}</p>
      <div aria-hidden="true" className="hero-ticker-track flex h-full w-max items-center">
        {half}
        {half}
      </div>
    </div>
  );
}

export default function HeroSection({ product }: { product: HeroProduct | null }) {
  const words = HERO.title.split(" ");
  const afterTitle = WORD_START_MS + words.length * WORD_STEP_MS;

  return (
    <section aria-label="Sorotan" className="relative h-[100svh] min-h-[560px] overflow-hidden bg-black text-white">
      <HeroMedia image={HERO.image} imageMobile={HERO.imageMobile} video={HERO.video} />
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-b from-black/35 via-black/10 to-black/55" />

      <div className="absolute inset-x-0 bottom-10 z-10 flex flex-col gap-6 px-5 pb-8 lg:px-10 lg:pb-20">
        {product && <FeaturedCard product={product} />}

        <div className="max-w-3xl">
          <p className="hero-rise text-[13px] font-medium uppercase tracking-[0.15em] lg:text-sm" style={delay(afterTitle)}>
            {HERO.eyebrow}
          </p>
          <h1
            aria-label={HERO.title}
            className="mt-3 text-[clamp(1.875rem,1rem+3vw,3.5rem)] font-bold leading-[1.05] tracking-tight"
          >
            {words.map((word, index) => (
              <span key={index} aria-hidden="true">
                <span className="hero-rise inline-block" style={delay(WORD_START_MS + index * WORD_STEP_MS)}>
                  {word}
                </span>
                {index < words.length - 1 && " "}
              </span>
            ))}
          </h1>
          <Link
            href={HERO.cta.href}
            className={`hero-rise mt-6 inline-flex min-h-11 items-center justify-center rounded-full border border-white bg-white px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.1em] text-black transition-colors duration-200 hover:bg-transparent hover:text-white ${FOCUS}`}
            style={delay(afterTitle + 120)}
          >
            {HERO.cta.label}
          </Link>
        </div>
      </div>

      <Ticker items={HERO.ticker} />
    </section>
  );
}
