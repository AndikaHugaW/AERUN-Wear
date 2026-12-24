"use client";

import { getImageProps } from "next/image";
import { useEffect, useRef, useState, type SyntheticEvent } from "react";
import { useT } from "@/components/LocaleProvider";

type HeroSlide = { image: string; imageMobile: string | null; focus: string };

type HeroImageProps = HeroSlide & { index: number; active: boolean; onLoad: () => void };

type HeroMediaProps = {
  slides: HeroSlide[];
  active: number;
  video: string | null;
  /** Dipanggil tiap kali sebuah foto selesai dimuat. */
  onPhotoLoad: () => void;
};

/** Layar yang memakai foto landscape; sama dengan kondisi `.hero-photo` di globals.css. */
const WIDE_MEDIA = "(min-width: 768px), (min-aspect-ratio: 3/4)";

type NetworkInfo = { saveData?: boolean; effectiveType?: string };

/** Video hanya diputar jika pengunjung tidak meminta gerak minimal dan tidak sedang hemat data. */
function canPlayVideo() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  const connection = (navigator as Navigator & { connection?: NetworkInfo }).connection;
  return !connection?.saveData && !["slow-2g", "2g"].includes(connection?.effectiveType ?? "");
}

/** Foto landscape untuk layar lebar dan potret (3:4) untuk layar kecil. Potongan potret memakai titik `focus` yang sama. */
function getPhotoProps({ image, imageMobile, focus }: HeroSlide) {
  // Foto 16:9 memenuhi tinggi layar, jadi di layar potret lebarnya melebihi 100vw.
  const common = {
    alt: "",
    fill: true,
    sizes: "max(100vw, 178vh)",
    quality: 90,
    style: { objectPosition: focus },
  };
  return {
    wide: getImageProps({ ...common, src: image }).props,
    tall: getImageProps({
      ...common,
      src: imageMobile ?? image,
      sizes: imageMobile ? "max(100vw, 75vh)" : common.sizes,
    }).props,
  };
}

/** Foto sebuah slide yang dipakai di ukuran layar saat ini. */
export function getHeroPhoto(root: HTMLElement, slide: number) {
  const wide = window.matchMedia(WIDE_MEDIA).matches;
  return root.querySelector<HTMLImageElement>(`img[data-slide="${slide}"][data-wide="${wide}"]`);
}

/**
 * Mengunci foto ke ukuran yang sudah dipilih browser. Dengan srcset biasa, naturalWidth berbeda dari ukuran asli berkas,
 * dan library kaca memakainya untuk memotong foto, jadi isi kaca bergeser dari latarnya.
 */
export function lockPhotoSize(photo: HTMLImageElement) {
  if (photo.currentSrc && !photo.srcset.endsWith(" 1x")) photo.srcset = `${photo.currentSrc} 1x`;
}

/** Foto pertama memakai loading="lazy" supaya hanya satu ukuran yang diunduh; preload membuatnya tetap dimuat paling awal. */
export function HeroPreload({ slide }: { slide: HeroSlide }) {
  const { wide, tall } = getPhotoProps(slide);
  return (
    <>
      <link rel="preload" as="image" imageSrcSet={wide.srcSet} imageSizes={wide.sizes} media={WIDE_MEDIA} fetchPriority="high" />
      <link
        rel="preload"
        as="image"
        imageSrcSet={tall.srcSet}
        imageSizes={tall.sizes}
        media="(max-width: 767.98px) and (max-aspect-ratio: 3/4)"
        fetchPriority="high"
      />
    </>
  );
}

/** Hanya foto slide aktif yang tampil: kaca kartu menggambar semua <img> yang tampil tanpa melihat opacity. */
function HeroImage({ index, active, onLoad, ...slide }: HeroImageProps) {
  const { wide, tall } = getPhotoProps(slide);
  const shared = {
    "data-slide": index,
    "data-active": active,
    className: "hero-photo",
    onLoad: (event: SyntheticEvent<HTMLImageElement>) => {
      lockPhotoSize(event.currentTarget);
      onLoad();
    },
    fetchPriority: index === 0 ? ("high" as const) : ("low" as const),
  };
  return (
    <>
      {/* eslint-disable jsx-a11y/alt-text, @next/next/no-img-element -- props dari getImageProps, alt="" ada di dalamnya */}
      <img {...wide} {...shared} data-wide="true" />
      <img {...tall} {...shared} data-wide="false" />
      {/* eslint-enable jsx-a11y/alt-text, @next/next/no-img-element */}
    </>
  );
}

/** Latar hero: foto tiap slide dan video bila ada. Tanpa pembungkus, karena kaca kartu hanya melacak <img> yang langsung di dalam root. */
export default function HeroMedia({ slides, active, video, onPhotoLoad }: HeroMediaProps) {
  const t = useT();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [showVideo, setShowVideo] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (video) setShowVideo(canPlayVideo());
  }, [video]);

  const togglePlay = () => {
    const element = videoRef.current;
    if (!element) return;
    if (element.paused) element.play();
    else element.pause();
  };

  return (
    <>
      {slides.map((slide, index) => (
        <HeroImage key={slide.image} {...slide} index={index} active={index === active} onLoad={onPhotoLoad} />
      ))}
      {video && showVideo && (
        <>
          <video
            ref={videoRef}
            className="absolute inset-0 h-full w-full object-cover"
            autoPlay
            muted
            loop
            playsInline
            poster={slides[0].image}
            aria-hidden="true"
            onPlay={() => setPaused(false)}
            onPause={() => setPaused(true)}
          >
            <source src={video} type="video/mp4" />
          </video>
          <button
            type="button"
            onClick={togglePlay}
            className="absolute right-5 top-24 z-20 rounded-full border border-white/60 bg-black/40 px-4 py-2 text-xs uppercase tracking-[0.12em] text-white hover:bg-black/60 transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white lg:right-10"
          >
            {t(paused ? "Putar" : "Jeda")}
          </button>
        </>
      )}
    </>
  );
}
