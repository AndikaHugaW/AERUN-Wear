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

const WORD_START_MS = 200;
const WORD_STEP_MS = 70;
const SLIDE_MS = 5000;
/** `cornerRadius` harus sama dengan radius `.hero-card` di globals.css. */
const GLASS_DESKTOP = {
  cornerRadius: 32,
  zRadius: 18,
  refraction: 1.2,
  blurAmount: 0.25,
  chromAberration: 0.06,
  edgeHighlight: 0.45,
  specular: 0.3,
  fresnel: 1,
  // Di atas -0.6 teks putih tidak terbaca (di bawah 4.5:1) saat celana putih di slide 2 ada di belakang kartu.
  brightness: -0.6,
  saturation: 0.2,
  shadowOpacity: 0.3,
  shadowSpread: 14,
  shadowOffsetY: 4,
};
const GLASS_MOBILE = { ...GLASS_DESKTOP, cornerRadius: 24, zRadius: 12, refraction: 0.9 };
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
              sizes="(min-width: 1024px) 248px, 170px"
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

/** Kartu kaca berisi produk dari slide yang sedang tampil. Di mobile jaraknya dari bawah cukup untuk judul dua baris. */
function ProductCard({ products, activeSlug, cardRef, onHover }: ProductCardProps) {
  return (
    <div
      ref={cardRef}
      onMouseEnter={() => onHover(true)}
      onMouseLeave={() => onHover(false)}
      className="hero-card absolute bottom-[250px] right-[30px] z-10 isolate w-[clamp(140px,22svh,190px)] md:bottom-[270px] lg:bottom-16 lg:right-10 lg:w-[280px]"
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
    const desktop = window.matchMedia("(min-width: 1024px)");
    const applyConfig = () => {
      card.dataset.config = JSON.stringify(desktop.matches ? GLASS_DESKTOP : GLASS_MOBILE);
    };
    applyConfig();
    desktop.addEventListener("change", applyConfig);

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
      desktop.removeEventListener("change", applyConfig);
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
  const title = t(slide.title);
  const words = title.split(" ");
  const afterTitle = WORD_START_MS + words.length * WORD_STEP_MS;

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
            className={`hero-rise pointer-events-auto mt-5 inline-flex h-11 items-center justify-center border border-white bg-white px-5 [text-shadow:none] text-xs font-bold uppercase tracking-[0.08em] text-black transition-colors duration-200 hover:bg-transparent hover:text-white lg:h-10 ${FOCUS}`}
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
