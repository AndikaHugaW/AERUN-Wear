"use client";

import Image from "next/image";
import Link from "next/link";
import { LiquidGlassEngine } from "liquid-glass-web-react";
import { useEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import HeroMedia from "@/components/HeroMedia";
import { useT } from "@/components/LocaleProvider";
import { formatRupiah, HERO } from "@/lib/config";
import { pixelDissolve } from "@/lib/pixelDissolve";

export type HeroProduct = { slug: string; name: string; price: number; image: string | null; preOrder: boolean };

const FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white";

const WORD_START_MS = 200;
const WORD_STEP_MS = 70;
const SLIDE_MS = 5000;
/** `radius` harus sama dengan radius desktop `.hero-card` di globals.css. */
const GLASS_OPTIONS = {
  radius: 28,
  strength: 0.055,
  blur: 5,
  depth: 5,
  curvature: 0.25,
  chromaticAberration: 0.25,
  edgeHighlight: 0.6,
  glow: 0.15,
  specularAngle: 45,
};
/** Kebalikan dari kelas yang mematikan filter di pembungkus foto hero. */
const GLASS_MEDIA = "(min-width: 1024px) and (hover: hover)";
const REDUCED_TRANSPARENCY = "(prefers-reduced-transparency: reduce)";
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
              sizes="(min-width: 1024px) 252px, 170px"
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
      <div className="px-1.5 pb-1.5 pt-3">
        <p className="flex flex-col text-[11px] lg:flex-row lg:justify-between lg:gap-3">
          <span className="uppercase tracking-[0.06em]">{product.preOrder ? "Pre-Order" : t("Tersedia Sekarang")}</span>
          <span className="whitespace-nowrap">{formatRupiah(product.price)}</span>
        </p>
        <p className="mt-0.5 line-clamp-2 text-[15px] leading-snug">{product.name}</p>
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

/** Kartu kaca berisi produk dari slide yang sedang tampil. */
function ProductCard({ products, activeSlug, cardRef, onHover }: ProductCardProps) {
  return (
    <div
      ref={cardRef}
      onMouseEnter={() => onHover(true)}
      onMouseLeave={() => onHover(false)}
      className="hero-card mr-2.5 w-[clamp(140px,22svh,190px)] self-end lg:mr-0 lg:w-[280px] lg:shrink-0"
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
  const sectionRef = useRef<HTMLElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const glassRef = useRef<HTMLDivElement>(null);
  const photoRef = useRef<HTMLDivElement>(null);
  const glassDefsRef = useRef<HTMLDivElement>(null);
  const mediaRef = useRef<HTMLDivElement>(null);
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

  // Lensa kaca membiaskan foto hero, jadi posisinya harus selalu tepat di belakang kartu.
  useEffect(() => {
    const section = sectionRef.current;
    const card = cardRef.current;
    const container = glassRef.current;
    const filtered = photoRef.current;
    const defsHost = glassDefsRef.current;
    if (!section || !card || !container || !filtered || !defsHost) return;
    let engine: LiquidGlassEngine | undefined;
    const observer = new ResizeObserver(() => {
      // Peta lensa berat dihitung dan menahan tampilan pertama, jadi dilewati di layar yang filternya mati.
      if (!window.matchMedia(GLASS_MEDIA).matches || window.matchMedia(REDUCED_TRANSPARENCY).matches) return;
      const outer = section.getBoundingClientRect();
      const inner = card.getBoundingClientRect();
      const size = { width: inner.width, height: inner.height };
      engine ??= new LiquidGlassEngine({ container, filtered, defsHost }, { ...GLASS_OPTIONS, ...size });
      engine.setOptions(size);
      engine.setPosition(
        (inner.left - outer.left + inner.width / 2) / outer.width,
        (inner.top - outer.top + inner.height / 2) / outer.height,
      );
    });
    [section, card, card.parentElement!].forEach((element) => observer.observe(element));
    return () => {
      observer.disconnect();
      engine?.destroy();
    };
  }, []);

  // Tiap slide tampil 5 detik, dibagi rata untuk produknya. Berhenti saat kartu disentuh kursor atau ada fokus keyboard.
  useEffect(() => {
    const media = mediaRef.current;
    if (paused || !pageLoaded || !media) return;
    let cancelled = false;
    const productCount = Math.max(products[step.slide].length, 1);
    const timer = setTimeout(async () => {
      if (step.product + 1 < productCount) {
        setStep({ ...step, product: step.product + 1 });
        return;
      }
      const slide = (step.slide + 1) % HERO.slides.length;
      const images = media.querySelectorAll("img");
      // Slide baru menunggu fotonya siap, supaya teks dan foto selalu cocok di koneksi lambat.
      await images[slide].decode().catch(() => {});
      if (cancelled) return;
      if (canvasRef.current && !HERO.video) pixelDissolve(canvasRef.current, images[step.slide]);
      setStep({ slide, product: 0 });
    }, SLIDE_MS / productCount);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [step, paused, pageLoaded, products]);

  const slide = HERO.slides[step.slide];
  const cardProducts = products.flat();
  const title = t(slide.title);
  const words = title.split(" ");
  const afterTitle = WORD_START_MS + words.length * WORD_STEP_MS;

  return (
    <section ref={sectionRef} aria-label={t("Sorotan")} className={`relative ${HERO_HEIGHT} overflow-hidden bg-black text-white`}>
      {/* Di mobile dan layar sentuh filter dimatikan karena Safari iOS bisa gagal menggambarnya ulang (kotak hitam). */}
      <div ref={glassRef} className="relative">
        <div ref={photoRef} className="max-lg:![filter:none] [@media(hover:none)]:![filter:none] [@media(prefers-reduced-transparency:reduce)]:![filter:none]">
          <div className={`relative ${HERO_HEIGHT}`}>
            <HeroMedia
              slides={HERO.slides}
              active={step.slide}
              video={HERO.video}
              loadRest={pageLoaded}
              mediaRef={mediaRef}
            />
          </div>
        </div>
        <div ref={glassDefsRef} aria-hidden="true" className="pointer-events-none absolute inset-0" />
      </div>
      {/* Canvas transisi di luar lensa kaca: di dalamnya, filter dihitung ulang tiap frame dan transisi jadi patah-patah. */}
      <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-black/75 to-transparent transition-opacity duration-1000 motion-reduce:transition-none ${
          slide.topShade ? "" : "opacity-0"
        }`}
      />

      {/* Desktop: teks kiri dan kartu kanan rata bawah, 24px di atas ticker. */}
      <div
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        className="absolute inset-x-0 bottom-10 z-10 flex flex-col gap-6 px-5 pb-6 lg:flex-row-reverse lg:items-end lg:justify-between lg:px-10"
      >
        {cardProducts.length > 0 && (
          <ProductCard
            products={cardProducts}
            activeSlug={products[step.slide][step.product]?.slug}
            cardRef={cardRef}
            onHover={setHovered}
          />
        )}

        {/* key: teks slide baru muncul dengan animasi hero-rise dari awal. */}
        <div key={step.slide} className="max-w-3xl [text-shadow:0_1px_14px_rgba(0,0,0,0.55)]">
          <p className="hero-rise text-[13px] font-bold uppercase tracking-[0.08em]" style={delay(afterTitle)}>
            {t(slide.eyebrow)}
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
            href={slide.cta.href}
            className={`hero-rise mt-5 inline-flex h-11 items-center justify-center border border-white bg-white px-5 [text-shadow:none] text-xs font-bold uppercase tracking-[0.08em] text-black transition-colors duration-200 hover:bg-transparent hover:text-white lg:h-10 ${FOCUS}`}
            style={delay(afterTitle + 120)}
          >
            {t(slide.cta.label)}
          </Link>
        </div>
      </div>

      <Ticker items={HERO.ticker.map((item) => t(item))} />
    </section>
  );
}
