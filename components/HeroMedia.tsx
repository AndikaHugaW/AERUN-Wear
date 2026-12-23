"use client";

import { getImageProps } from "next/image";
import { useEffect, useRef, useState, type RefObject } from "react";
import { useT } from "@/components/LocaleProvider";

type HeroSlide = { image: string; imageMobile: string | null; focus: string };

type HeroImageProps = HeroSlide & { first: boolean; active: boolean };

type HeroMediaProps = {
  slides: HeroSlide[];
  active: number;
  video: string | null;
  /** Foto slide berikutnya baru dimuat setelah halaman selesai dimuat, supaya tidak berebut jaringan dengan foto pertama. */
  loadRest: boolean;
  mediaRef: RefObject<HTMLDivElement>;
};

type NetworkInfo = { saveData?: boolean; effectiveType?: string };

/** Video hanya diputar jika pengunjung tidak meminta gerak minimal dan tidak sedang hemat data. */
function canPlayVideo() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  const connection = (navigator as Navigator & { connection?: NetworkInfo }).connection;
  return !connection?.saveData && !["slow-2g", "2g"].includes(connection?.effectiveType ?? "");
}

/** Gambar landscape di layar lebar, potret (3:4) di layar kecil. Potongan potret memakai titik `focus` yang sama. */
function HeroImage({ image, imageMobile, focus, first, active }: HeroImageProps) {
  // Foto 16:9 memenuhi tinggi layar, jadi di layar potret lebarnya melebihi 100vw.
  const common = {
    alt: "",
    fill: true,
    sizes: "max(100vw, 178vh)",
    quality: 90,
    priority: first,
    style: { objectPosition: focus },
  };
  const desktop = getImageProps({ ...common, src: image }).props;
  const { srcSet: mobileSrcSet, ...mobile } = getImageProps({
    ...common,
    src: imageMobile ?? image,
    sizes: imageMobile ? "max(100vw, 75vh)" : common.sizes,
  }).props;
  return (
    <picture>
      <source media="(min-width: 768px), (min-aspect-ratio: 3/4)" srcSet={desktop.srcSet} sizes={desktop.sizes} />
      {/* eslint-disable-next-line jsx-a11y/alt-text, @next/next/no-img-element -- props dari getImageProps, alt="" ada di dalamnya */}
      <img
        {...mobile}
        srcSet={mobileSrcSet}
        loading="eager"
        fetchPriority={first ? "high" : "low"}
        className={`object-cover ${active ? "" : "opacity-0"}`}
      />
    </picture>
  );
}

/** Latar hero: foto tiap slide dan video bila ada. */
export default function HeroMedia({ slides, active, video, loadRest, mediaRef }: HeroMediaProps) {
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
    <div ref={mediaRef} className="absolute inset-0 bg-gradient-to-br from-gray-900 to-black">
      {(loadRest ? slides : slides.slice(0, 1)).map(({ image, imageMobile, focus }, index) => (
        <HeroImage
          key={image}
          image={image}
          imageMobile={imageMobile}
          focus={focus}
          first={index === 0}
          active={index === active}
        />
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
    </div>
  );
}
