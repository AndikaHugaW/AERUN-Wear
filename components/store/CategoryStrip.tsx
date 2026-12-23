"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useT } from "@/components/LocaleProvider";
import { CATEGORY_COVERS } from "@/lib/config";

export type StripCategory = { slug: string; name: string };

const GAP_PX = 10;
const DESKTOP = "(min-width: 1024px)";
const MOTION = "duration-[650ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none";

/**
 * Strip kategori.
 * Desktop: item aktif (hover atau fokus) melebar, sisanya ringkas.
 * Di bawah 1024px: lebar semua item sama, aktif saat berada di tengah strip yang digeser.
 */
export default function CategoryStrip({ categories }: { categories: StripCategory[] }) {
  const t = useT();
  const scrollerRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState(0);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const scroller = scrollerRef.current;
    const list = listRef.current;
    if (!scroller || !list) return;
    const items = Array.from(list.children);

    const reveal = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setShown(true);
        reveal.disconnect();
      },
      { threshold: 0.15 },
    );
    reveal.observe(scroller);

    // Area pantau dipersempit jadi garis di tengah strip.
    const center = new IntersectionObserver(
      (entries) => {
        const hit = entries.find((entry) => entry.isIntersecting);
        if (hit) setActive(items.indexOf(hit.target));
      },
      { root: scroller, rootMargin: "0px -50%" },
    );
    const desktop = window.matchMedia(DESKTOP);
    const syncMode = () => {
      center.disconnect();
      if (desktop.matches) setActive(0);
      else items.forEach((item) => center.observe(item));
    };
    syncMode();
    desktop.addEventListener("change", syncMode);

    return () => {
      reveal.disconnect();
      center.disconnect();
      desktop.removeEventListener("change", syncMode);
    };
  }, []);

  const activateOnDesktop = (index: number) => {
    if (window.matchMedia(DESKTOP).matches) setActive(index);
  };

  const handleFocus = (index: number, link: HTMLElement) => {
    activateOnDesktop(index);
    if (!window.matchMedia(DESKTOP).matches && link.matches(":focus-visible")) {
      link.scrollIntoView({ inline: "center", block: "nearest" });
    }
  };

  // Di mobile tiap item tetap 70vw; lebar yang berubah saat digeser membuat snap melompati item.
  const others = categories.length - 1;
  const mobileWidth = { "--strip-width": `calc(${70 * (others + 1)}vw + ${GAP_PX * others}px)` } as CSSProperties;

  return (
    <div
      ref={scrollerRef}
      onPointerLeave={() => activateOnDesktop(0)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) activateOnDesktop(0);
      }}
      className="overflow-x-auto overscroll-x-contain snap-x snap-mandatory scrollbar-hide lg:overflow-visible lg:snap-none"
    >
      <ul
        ref={listRef}
        style={{ ...mobileWidth, gap: GAP_PX }}
        className="flex box-content w-[var(--strip-width)] px-[15vw] py-1 lg:box-border lg:w-full lg:px-0"
      >
        {categories.map((category, index) => {
          const isActive = index === active;
          const cover = CATEGORY_COVERS[category.slug];
          return (
            <li
              key={category.slug}
              className={`min-w-0 basis-0 grow snap-center snap-always lg:transition-[flex-grow] ${MOTION} ${
                isActive ? "lg:grow-[2.6]" : ""
              }`}
            >
              <Link
                href={`/products?category=${category.slug}`}
                onPointerEnter={() => activateOnDesktop(index)}
                onFocus={(e) => handleFocus(index, e.currentTarget)}
                style={{ transitionDelay: `${index * 80}ms` }}
                className={`group block outline-none transition-[opacity,transform] ${MOTION} motion-reduce:opacity-100 motion-reduce:translate-y-0 ${
                  shown ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
                }`}
              >
                <div className="relative h-[clamp(360px,36vw,520px)] rounded-lg overflow-hidden bg-gradient-to-br from-gray-900 to-black group-focus-visible:ring-2 group-focus-visible:ring-black group-focus-visible:ring-offset-2">
                  {cover ? (
                    <Image
                      src={cover}
                      alt=""
                      fill
                      sizes="(min-width: 1024px) 46vw, 70vw"
                      loading={index === 0 ? "eager" : "lazy"}
                      className={`object-cover transition-transform ${MOTION} motion-reduce:scale-100 ${
                        isActive ? "scale-100" : "scale-[1.04]"
                      }`}
                    />
                  ) : (
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 flex items-center justify-center text-xl lg:text-3xl uppercase whitespace-nowrap text-white"
                    >
                      {t(category.name)}
                    </span>
                  )}
                </div>
                {/* Ukuran label memakai scale, bukan font-size, supaya tinggi baris tidak ikut berubah. */}
                <h3
                  className={`font-medium mt-3 w-max origin-top-left text-xl leading-tight uppercase tracking-wider transition-[transform,color] ${MOTION} ${
                    isActive ? "scale-100 text-black" : "scale-[0.55] text-gray-600"
                  }`}
                >
                  {t(category.name)}
                </h3>
                <span
                  aria-hidden="true"
                  className={`block text-sm text-gray-500 transition-opacity ${MOTION} ${
                    isActive ? "opacity-100" : "opacity-0"
                  }`}
                >
                  {t("Lihat")}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
