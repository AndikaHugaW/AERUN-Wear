"use client";

import Image from "next/image";
import Link from "next/link";
import type { LiquidGlass } from "@ybouane/liquidglass";
import { useEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import HeroMedia, { getHeroPhoto, HeroPreload, lockPhotoSize } from "@/components/HeroMedia";
import { useT } from "@/components/LocaleProvider";
import { formatRupiah, HERO } from "@/lib/config";
import { pixelDissolve } from "@/lib/pixelDissolve";

export type HeroProduct = { slug: string; name: string; price: number; image: string | null; preOrder: boolean };

const FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white";

const SLIDE_MS = 5000;
/** Nilai lain memakai bawaan library: bening, tanpa blur. `cornerRadius` harus sama dengan radius `.hero-card` di globals.css. */
const glassConfig = (mobile: boolean) =>
  JSON.stringify({ blurAmount: 0, refraction: 0.8, cornerRadius: mobile ? 20 : 40 });
const HERO_HEIGHT = "h-[100svh] min-h-[560px]";

const delay = (ms: number): CSSProperties => ({ animationDelay: `${ms}ms` });

/** Isi kartu untuk satu produk: foto di atas, keterangan di bawahnya. */
function ProductSlide({ product, active, first }: { product: HeroProduct; active: boolean; first: boolean }) {
  const t = useT();
  return (
    <Link
      href={`/products/${product.slug}`}
      className={`group block rounded-[var(--photo-radius)] transition-[opacity,visibility] duration-500 [grid-area:1/1] motion-reduce:transition-none ${
        active ? "opacity-100" : "invisible opacity-0"
      } ${FOCUS}`}
    >
      <div className="relative aspect-square overflow-hidden rounded-[var(--photo-radius)] bg-gray-200">
        <div className="absolute inset-0 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-safe:group-hover:scale-[1.04]">
          {product.image ? (
            <Image
              src={product.image}
              alt={product.name}
              fill
              sizes="(min-width: 1024px) 248px, (min-width: 768px) 170px, 164px"
              priority={first}
              fetchPriority={first ? "high" : "low"}
              className="object-cover"
            />
          ) : (
            // Foto produk belum diunggah: blok netral sampai ada foto.
            <span className="flex h-full items-center justify-center text-base tracking-[0.2em] text-gray-400">
              AERUN
            </span>
          )}
        </div>
      </div>
      <div className="px-1.5 pb-1.5 pt-3 font-medium max-md:py-2">
        <p className="flex flex-col text-[11px] lg:flex-row lg:justify-between lg:gap-3">
          <span className="uppercase tracking-[0.06em] max-md:whitespace-nowrap max-md:text-[10px] max-md:font-bold max-md:leading-3">
            {product.preOrder ? "Pre-Order" : t("Tersedia Sekarang")}
          </span>
          <span className="whitespace-nowrap max-md:hidden">{formatRupiah(product.price)}</span>
        </p>
        <p className="mt-0.5 line-clamp-2 text-[15px] leading-snug max-md:line-clamp-3 max-md:text-[13px] max-md:leading-tight max-md:tracking-tight">{product.name}</p>
      </div>
    </Link>
  );
}

type ProductCardProps = {
  products: HeroProduct[];
  activeSlug: string | undefined;
  cardRef: RefObject<HTMLDivElement>;
  onHover: (hovered: boolean) => void;
};

/** Kartu kaca berisi produk dari slide yang sedang tampil. Di mobile jaraknya dari bawah cukup untuk judul dua baris. */
function ProductCard({ products, activeSlug, cardRef, onHover }: ProductCardProps) {
  return (
    <div
      ref={cardRef}
      onMouseEnter={() => onHover(true)}
      onMouseLeave={() => onHover(false)}
      className="hero-card absolute bottom-[240px] right-[30px] z-10 isolate w-[clamp(140px,22svh,190px)] max-md:w-[184px] md:bottom-[270px] lg:bottom-16 lg:right-10 lg:w-[280px]"
    >
      <div className="hero-rise grid" style={delay(400)}>
        {products.map((product, index) => (
          <ProductSlide
            key={product.slug}
            product={product}
            active={product.slug === activeSlug}
            first={index === 0}
          />
        ))}
      </div>
    </div>
  );
}

/** Kaca bening untuk teks: isi tipis, tepi terang, dan bayangan tepi supaya terbaca di foto terang. Semua tajam, tanpa blur. */
function GlassTextFilter() {
  return (
    <svg aria-hidden="true" className="absolute h-0 w-0">
      <filter id="hero-glass-text" colorInterpolationFilters="sRGB">
        <feOffset in="SourceAlpha" dx="1.5" dy="1.5" result="shiftedDown" />
        <feOffset in="SourceAlpha" dx="-1" dy="-1" result="shiftedUp" />
        <feOffset in="SourceAlpha" dx="3" dy="3" result="shiftedDeep" />
        <feComposite in="SourceAlpha" in2="shiftedDeep" operator="out" result="innerShade" />
        <feComposite in="shiftedDown" in2="SourceAlpha" operator="out" result="outerShade" />
        <feMerge result="shades">
          <feMergeNode in="innerShade" />
          <feMergeNode in="outerShade" />
        </feMerge>
        <feComponentTransfer in="shades" result="softShades">
          <feFuncA type="linear" slope="0.4" />
        </feComponentTransfer>
        <feComposite in="SourceGraphic" in2="shiftedDown" operator="out" result="topEdge" />
        <feComposite in="SourceGraphic" in2="shiftedUp" operator="out" result="bottomEdge" />
        <feComponentTransfer in="SourceGraphic" result="body">
          <feFuncA type="linear" slope="0.18" />
        </feComponentTransfer>
        <feComponentTransfer in="bottomEdge" result="softBottomEdge">
          <feFuncA type="linear" slope="0.7" />
        </feComponentTransfer>
        <feMerge>
          <feMergeNode in="body" />
          <feMergeNode in="softShades" />
          <feMergeNode in="softBottomEdge" />
          <feMergeNode in="topEdge" />
        </feMerge>
      </filter>
    </svg>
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

/** `products[i]` adalah isi kartu kaca untuk `HERO.slides[i]`. */
export default function HeroSection({ products }: { products: HeroProduct[][] }) {
  const t = useT();
  const rootRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const glassRef = useRef<LiquidGlass | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [step, setStep] = useState({ slide: 0, product: 0 });
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const paused = hovered || focused;
  const [pageLoaded, setPageLoaded] = useState(false);

  useEffect(() => {
    const onLoad = () => setPageLoaded(true);
    if (document.readyState === "complete") onLoad();
    else window.addEventListener("load", onLoad, { once: true });
    return () => window.removeEventListener("load", onLoad);
  }, []);

  // Foto slide berikutnya baru dimuat setelah halaman selesai dimuat, supaya tidak berebut jaringan dengan foto pertama.
  useEffect(() => {
    if (!pageLoaded) return;
    HERO.slides.forEach((_, index) => {
      const photo = getHeroPhoto(rootRef.current!, index);
      if (photo) photo.loading = "eager";
    });
  }, [pageLoaded]);

  // Kartu memakai kaca buram CSS (.hero-card) sampai kaca WebGL siap, dan tetap begitu kalau WebGL gagal.
  useEffect(() => {
    const root = rootRef.current;
    const card = cardRef.current;
    if (!root || !card || window.matchMedia("(prefers-reduced-transparency: reduce)").matches) return;
    let unmounted = false;

    const mobile = window.matchMedia("(max-width: 767.98px)");
    const applyConfig = () => {
      card.dataset.config = glassConfig(mobile.matches);
    };
    applyConfig();
    mobile.addEventListener("change", applyConfig);

    const start = async () => {
      await document.fonts.ready;
      const photo = getHeroPhoto(root, 0);
      // decode() ditolak kalau srcset diganti lockPhotoSize di tengah jalan; fotonya sendiri tetap siap.
      await photo?.decode().catch(() => {});
      if (photo) lockPhotoSize(photo);
      const { LiquidGlass } = await import("@ybouane/liquidglass");
      if (unmounted) return;
      const glass = await LiquidGlass.init({ root, glassElements: [card] });
      if (unmounted) return glass.destroy();
      glassRef.current = glass;
      card.dataset.glass = "on";
    };
    start().catch((error) => console.warn("Kaca hero memakai cadangan CSS:", error));

    return () => {
      unmounted = true;
      mobile.removeEventListener("change", applyConfig);
      glassRef.current?.destroy();
      glassRef.current = null;
      delete card.dataset.glass;
    };
  }, []);

  // Library tidak bisa melihat pergantian foto, jadi harus diberi tahu.
  const refreshGlass = () => glassRef.current?.markChanged();
  useEffect(refreshGlass, [step.slide]);

  // Tiap slide tampil 5 detik, dibagi rata untuk produknya. Berhenti saat kartu disentuh kursor atau ada fokus keyboard.
  useEffect(() => {
    const root = rootRef.current;
    if (paused || !pageLoaded || !root) return;
    let cancelled = false;
    const productCount = Math.max(products[step.slide].length, 1);
    const timer = setTimeout(async () => {
      if (step.product + 1 < productCount) {
        setStep({ ...step, product: step.product + 1 });
        return;
      }
      const slide = (step.slide + 1) % HERO.slides.length;
      const current = getHeroPhoto(root, step.slide);
      const next = getHeroPhoto(root, slide);
      // Slide baru menunggu fotonya siap, supaya teks dan foto selalu cocok di koneksi lambat.
      if (next) {
        next.loading = "eager";
        await next.decode().catch(() => {});
      }
      if (cancelled) return;
      if (canvasRef.current && current && !HERO.video) {
        pixelDissolve(canvasRef.current, current, () => glassRef.current?.markChanged());
      }
      setStep({ slide, product: 0 });
    }, SLIDE_MS / productCount);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [step, paused, pageLoaded, products]);

  const slide = HERO.slides[step.slide];
  const cardProducts = products.flat();
  const [glassLine, secondLine] = HERO.title;

  return (
    <section
      aria-label={t("Sorotan")}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      className={`relative ${HERO_HEIGHT} overflow-hidden bg-black text-white`}
    >
      <HeroPreload slide={HERO.slides[0]} />
      {/* Root kaca: hanya boleh berisi latar dan kartu. Tanpa z-index, supaya canvas transisi bisa berada di antara keduanya. */}
      <div ref={rootRef} className={`relative ${HERO_HEIGHT} bg-gradient-to-br from-gray-900 to-black`}>
        <HeroMedia slides={HERO.slides} active={step.slide} video={HERO.video} onPhotoLoad={refreshGlass} />
        {cardProducts.length > 0 && (
          <ProductCard
            products={cardProducts}
            activeSlug={products[step.slide][step.product]?.slug}
            cardRef={cardRef}
            onHover={setHovered}
          />
        )}
      </div>
      <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-black/75 to-transparent transition-opacity duration-1000 motion-reduce:transition-none ${
          slide.topShade ? "" : "opacity-0"
        }`}
      />

      {/* Lapisan teks menutupi kartu, jadi hanya tombolnya yang menerima klik. */}
      <div className="pointer-events-none absolute inset-x-0 bottom-10 z-10 px-5 pb-6 lg:px-10">
        <GlassTextFilter />
        <div className="[text-shadow:0_1px_14px_rgba(0,0,0,0.55)]">
          {/* key: teks slide baru muncul dengan animasi hero-rise dari awal; judulnya sama di semua slide, jadi tetap diam. */}
          <p
            key={`eyebrow-${step.slide}`}
            className="hero-rise text-[13px] font-bold uppercase tracking-[0.08em]"
            style={delay(400)}
          >
            {t(slide.eyebrow)}
          </p>
          <h1 className="mt-2 font-bold">
            <span
              className="hero-rise group pointer-events-auto relative block w-fit whitespace-nowrap text-[min(10vw,4.5rem)] leading-none tracking-[-0.02em] lg:text-[min(7vw,6rem)] lg:leading-[1.1]"
              style={delay(200)}
            >
              <span className="hero-glass-text">{glassLine}</span>
              <span
                aria-hidden="true"
                className="absolute inset-0 opacity-0 transition-opacity duration-200 group-hover:opacity-100"
              >
                {glassLine}
              </span>
            </span>
            <span
              className="hero-rise mt-3 block text-[clamp(0.8rem,4vw,1.75rem)] leading-tight"
              style={delay(300)}
            >
              {secondLine}
            </span>
          </h1>
          <Link
            key={`cta-${step.slide}`}
            href={slide.cta.href}
            className={`hero-rise pointer-events-auto mt-5 inline-flex h-11 items-center justify-center border border-white bg-white px-5 [text-shadow:none] text-xs font-bold uppercase tracking-[0.08em] text-black transition-colors duration-200 hover:bg-transparent hover:text-white lg:h-10 ${FOCUS}`}
            style={delay(520)}
          >
            {t(slide.cta.label)}
          </Link>
        </div>
      </div>

      <Ticker items={HERO.ticker.map((item) => t(item))} />
    </section>
  );
}
