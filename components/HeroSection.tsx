"use client";

import Image from "next/image";
import Link from "next/link";
import { LiquidGlass } from "liquid-glass-web-react";
import { useEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import HeroMedia from "@/components/HeroMedia";
import { useT } from "@/components/LocaleProvider";
import { formatRupiah, HERO } from "@/lib/config";

export type HeroProduct = { slug: string; name: string; price: number; image: string | null; preOrder: boolean };

const FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white";

const WORD_START_MS = 200;
const WORD_STEP_MS = 70;
const SLIDE_MS = 3000;
const GLASS_RADIUS = 24;
const HERO_HEIGHT = "h-[100svh] min-h-[560px]";

const delay = (ms: number): CSSProperties => ({ animationDelay: `${ms}ms` });

/** Isi kartu untuk satu produk: satu baris di layar kecil, bergambar besar pada desktop. */
function ProductSlide({ product, active }: { product: HeroProduct; active: boolean }) {
  const t = useT();
  return (
    <Link
      href={`/products/${product.slug}`}
      className={`group flex items-center gap-3 rounded-2xl transition-[opacity,visibility] duration-500 [grid-area:1/1] motion-reduce:transition-none lg:block ${
        active ? "opacity-100" : "invisible opacity-0"
      } ${FOCUS}`}
    >
      <div className="relative size-16 shrink-0 overflow-hidden rounded-2xl bg-gray-200 lg:aspect-square lg:size-auto lg:w-full">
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
      <div className="min-w-0 flex-1 lg:px-1.5 lg:pb-1.5 lg:pt-3">
        <p className="flex justify-between gap-3 text-[11px] font-bold">
          <span className="uppercase tracking-[0.06em]">{product.preOrder ? "Pre-Order" : t("Tersedia Sekarang")}</span>
          <span className="whitespace-nowrap">{formatRupiah(product.price)}</span>
        </p>
        <p className="mt-0.5 line-clamp-2 text-[15px] font-medium leading-snug">{product.name}</p>
      </div>
    </Link>
  );
}

/** Kartu kaca yang berganti produk tiap 3 detik; berhenti saat disentuh kursor atau fokus keyboard. */
function ProductCard({ products, cardRef }: { products: HeroProduct[]; cardRef: RefObject<HTMLDivElement> }) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || products.length < 2) return;
    const timer = setInterval(() => setActive((index) => (index + 1) % products.length), SLIDE_MS);
    return () => clearInterval(timer);
  }, [paused, products.length]);

  return (
    <div
      ref={cardRef}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      style={{ borderRadius: GLASS_RADIUS }}
      className="w-full max-w-[340px] border border-white/30 bg-black/40 p-2 shadow-[0_8px_32px_rgba(0,0,0,0.25),inset_0_1px_1px_rgba(255,255,255,0.55),inset_0_0_14px_rgba(255,255,255,0.18)] lg:w-[260px] lg:shrink-0"
    >
      <div className="hero-rise grid" style={delay(400)}>
        {products.map((product, index) => (
          <ProductSlide key={product.slug} product={product} active={index === active} />
        ))}
      </div>
    </div>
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

export default function HeroSection({ products }: { products: HeroProduct[] }) {
  const t = useT();
  const sectionRef = useRef<HTMLElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const [lens, setLens] = useState({ x: 0.5, y: 0.5, width: 1, height: 1 });

  // Lensa kaca membiaskan foto hero, jadi posisinya harus selalu tepat di belakang kartu.
  useEffect(() => {
    const section = sectionRef.current;
    const card = cardRef.current;
    if (!section || !card) return;
    const observer = new ResizeObserver(() => {
      const outer = section.getBoundingClientRect();
      const inner = card.getBoundingClientRect();
      setLens({
        x: (inner.left - outer.left + inner.width / 2) / outer.width,
        y: (inner.top - outer.top + inner.height / 2) / outer.height,
        width: inner.width,
        height: inner.height,
      });
    });
    [section, card, card.parentElement!].forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);

  const title = t(HERO.title);
  const words = title.split(" ");
  const afterTitle = WORD_START_MS + words.length * WORD_STEP_MS;

  return (
    <section ref={sectionRef} aria-label={t("Sorotan")} className={`relative ${HERO_HEIGHT} overflow-hidden bg-black text-white`}>
      {/* Library memasang will-change: filter, yang membuat filter dihitung ulang tiap frame dan halaman jadi berat. */}
      <LiquidGlass
        {...lens}
        radius={GLASS_RADIUS}
        strength={0.06}
        depth={16}
        blur={6}
        edgeHighlight={0.4}
        shadow={false}
        className="[&>div]:!will-change-auto"
      >
        <div className={`relative ${HERO_HEIGHT}`}>
          <HeroMedia image={HERO.image} imageMobile={HERO.imageMobile} video={HERO.video} />
        </div>
      </LiquidGlass>

      {/* Desktop: teks kiri dan kartu kanan rata bawah, 24px di atas ticker. */}
      <div className="absolute inset-x-0 bottom-10 z-10 flex flex-col gap-6 px-5 pb-6 lg:flex-row-reverse lg:items-end lg:justify-between lg:px-10">
        {products.length > 0 && <ProductCard products={products} cardRef={cardRef} />}

        <div className="max-w-3xl [text-shadow:0_1px_14px_rgba(0,0,0,0.55)]">
          <p className="hero-rise text-[13px] font-bold uppercase tracking-[0.08em]" style={delay(afterTitle)}>
            {t(HERO.eyebrow)}
          </p>
          <h1
            aria-label={title}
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
            className={`hero-rise mt-5 inline-flex h-11 items-center justify-center border border-white bg-white px-5 [text-shadow:none] text-xs font-bold uppercase tracking-[0.08em] text-black transition-colors duration-200 hover:bg-transparent hover:text-white lg:h-10 ${FOCUS}`}
            style={delay(afterTitle + 120)}
          >
            {t(HERO.cta.label)}
          </Link>
        </div>
      </div>

      <Ticker items={HERO.ticker.map((item) => t(item))} />
    </section>
  );
}
