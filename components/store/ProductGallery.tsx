"use client";

import Image from "next/image";
import { useState } from "react";
import { useT } from "@/components/LocaleProvider";

export interface GalleryImage {
  url: string;
  alt: string;
}

export default function ProductGallery({ images }: { images: GalleryImage[] }) {
  const t = useT();
  const [active, setActive] = useState(0);
  const current = images[active] ?? images[0];

  return (
    <div className="space-y-4">
      <div className="relative aspect-square bg-gray-100 rounded-lg overflow-hidden">
        <Image
          src={current.url}
          alt={current.alt}
          fill
          priority
          sizes="(min-width: 1024px) 50vw, 100vw"
          className="object-cover"
        />
      </div>
      {images.length > 1 && (
        <div className="grid grid-cols-4 gap-4">
          {images.slice(0, 8).map((image, index) => (
            <button
              key={`${image.url}-${index}`}
              type="button"
              onClick={() => setActive(index)}
              aria-label={t("Lihat gambar {n}", { n: index + 1 })}
              aria-pressed={index === active}
              className={`relative aspect-square bg-gray-100 rounded-lg overflow-hidden border-2 transition-colors ${
                index === active ? "border-black" : "border-transparent hover:border-gray-300"
              }`}
            >
              <Image src={image.url} alt="" fill sizes="25vw" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
