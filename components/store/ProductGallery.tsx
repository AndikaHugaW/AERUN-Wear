"use client";

import Image from "next/image";
import { useRef, useState, type CSSProperties } from "react";
import { useT } from "@/components/LocaleProvider";

export interface GalleryImage {
  url: string;
  alt: string;
}

const SWIPE_PX = 40;

function Chevron({ direction }: { direction: "left" | "right" }) {
  return (
    <svg className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth={1} viewBox="0 0 24 24" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d={direction === "left" ? "m15 5-7 7 7 7" : "m9 5 7 7-7 7"} />
    </svg>
  );
}

export default function ProductGallery({ images }: { images: GalleryImage[] }) {
  const t = useT();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const openerRef = useRef<HTMLButtonElement | null>(null);
  const touchX = useRef(0);
  const [active, setActive] = useState<number | null>(null);
  const single = images.length === 1;
  const gallerySizes = single
    ? "(min-width: 1024px) 60vw, 100vw"
    : "(min-width: 1024px) 30vw, (min-width: 768px) 50vw, 80vw";

  const open = (index: number, opener: HTMLButtonElement) => {
    openerRef.current = opener;
    setActive(index);
    dialogRef.current?.showModal();
  };

  const step = (by: number) =>
    setActive((index) => (index === null ? null : (index + by + images.length) % images.length));

  return (
    <>
      <div className="scrollbar-hide flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 md:grid md:grid-cols-2 md:overflow-visible lg:px-0">
        {images.map((image, index) => (
          <button
            key={`${image.url}-${index}`}
            type="button"
            onClick={(e) => open(index, e.currentTarget)}
            aria-label={t("Perbesar gambar {n}", { n: index + 1 })}
            aria-haspopup="dialog"
            // Gambar pertama tidak memakai opacity 0 supaya LCP tidak tertunda.
            style={{ "--i": index, "--enter-opacity": index === 0 ? 1 : 0 } as CSSProperties}
            className={`product-enter relative aspect-[4/5] shrink-0 cursor-zoom-in snap-start overflow-hidden rounded [--enter-from:translateX(-8px)] [--enter-stagger:75ms] focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-black md:w-auto md:[--enter-from:translateY(12px)] ${
              single ? "w-full md:col-span-2" : "w-[80vw]"
            }`}
          >
            <Image
              src={image.url}
              alt={image.alt}
              fill
              priority={index === 0}
              sizes={gallerySizes}
              className="object-cover"
            />
          </button>
        ))}
      </div>

      <dialog
        ref={dialogRef}
        aria-label={images[0].alt}
        onClose={() => {
          setActive(null);
          openerRef.current?.focus();
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") step(-1);
          if (e.key === "ArrowRight") step(1);
        }}
        onTouchStart={(e) => {
          touchX.current = e.touches[0].clientX;
        }}
        onTouchEnd={(e) => {
          const distance = e.changedTouches[0].clientX - touchX.current;
          if (Math.abs(distance) > SWIPE_PX) step(distance > 0 ? -1 : 1);
        }}
        className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none bg-surface p-0 text-gray-900"
      >
        {active !== null && (
          <>
            {/* Versi galeri sudah ada di cache browser, jadi langsung terlihat selama versi besar dimuat. */}
            <Image
              key={`preview-${active}`}
              src={images[active].url}
              alt=""
              fill
              sizes={gallerySizes}
              className="object-contain"
            />
            <Image
              key={active}
              src={images[active].url}
              alt={images[active].alt}
              fill
              sizes="100vw"
              className="object-contain"
            />
            {!single && (
              <>
                <button
                  type="button"
                  onClick={() => step(-1)}
                  aria-label={t("Gambar sebelumnya")}
                  className="absolute inset-y-0 left-0 flex w-1/2 cursor-w-resize items-center justify-start p-4 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-black lg:p-10"
                >
                  <span className="rounded-full bg-white p-2">
                    <Chevron direction="left" />
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => step(1)}
                  aria-label={t("Gambar berikutnya")}
                  className="absolute inset-y-0 right-0 flex w-1/2 cursor-e-resize items-center justify-end p-4 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-black lg:p-10"
                >
                  <span className="rounded-full bg-white p-2">
                    <Chevron direction="right" />
                  </span>
                </button>
                <p
                  aria-live="polite"
                  className="absolute bottom-6 left-1/2 -translate-x-1/2 rounded-sm bg-white px-2 py-1 text-xs"
                >
                  {active + 1} / {images.length}
                </p>
              </>
            )}
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              aria-label={t("Tutup")}
              className="absolute right-4 top-4 rounded-full bg-white p-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-black lg:right-10 lg:top-10"
            >
              <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
              </svg>
            </button>
          </>
        )}
      </dialog>
    </>
  );
}
