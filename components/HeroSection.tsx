import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import HeroMedia from "@/components/HeroMedia";
import { HERO } from "@/lib/config";

export type HeroProduct = { slug: string; name: string; image: string | null; preOrder: boolean };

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
      className={`hero-rise group flex items-center gap-3 self-start bg-[#1e1e1e]/85 p-2 pr-4 backdrop-blur-sm lg:block lg:w-[245px] lg:shrink-0 lg:self-end lg:pr-2 ${FOCUS}`}
      style={delay(1000)}
    >
      <div className="relative size-16 shrink-0 overflow-hidden bg-gray-200 lg:aspect-square lg:size-auto lg:w-full">
        <div className="absolute inset-0 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-safe:group-hover:scale-[1.04]">
          {product.image ? (
            <Image src={product.image} alt={product.name} fill sizes="(min-width: 1024px) 229px, 64px" className="object-cover" />
          ) : (
            // Foto produk belum diunggah: blok netral sampai ada foto.
            <span className="flex h-full items-center justify-center text-[10px] font-bold tracking-[0.2em] text-gray-400 lg:text-base">
              AERUN
            </span>
          )}
        </div>
      </div>
      <div className="min-w-0 lg:px-0.5 lg:pb-0.5 lg:pt-2.5">
        <p className="text-[10px] font-bold uppercase tracking-[0.06em]">
          {product.preOrder ? "Pre-Order" : "Tersedia Sekarang"}
        </p>
        <p className="mt-0.5 truncate text-[15px] font-medium leading-snug lg:line-clamp-2 lg:whitespace-normal">
          {product.name}
        </p>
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

      {/* Desktop: teks kiri dan kartu kanan rata bawah, 24px di atas ticker. */}
      <div className="absolute inset-x-0 bottom-10 z-10 flex flex-col gap-6 px-5 pb-6 lg:flex-row-reverse lg:items-end lg:justify-between lg:px-10">
        {product && <FeaturedCard product={product} />}

        <div className="max-w-3xl">
          <p className="hero-rise text-[13px] font-bold uppercase tracking-[0.08em]" style={delay(afterTitle)}>
            {HERO.eyebrow}
          </p>
          <h1
            aria-label={HERO.title}
            className="mt-2 text-[clamp(1.75rem,1rem+2vw,2.75rem)] font-medium leading-tight"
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
            className={`hero-rise mt-5 inline-flex h-11 items-center justify-center border border-white bg-white px-5 text-xs font-bold uppercase tracking-[0.08em] text-black transition-colors duration-200 hover:bg-transparent hover:text-white lg:h-10 ${FOCUS}`}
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
