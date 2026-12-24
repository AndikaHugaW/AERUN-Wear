"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useT } from "@/components/LocaleProvider";
import { SOCIAL_LINKS, STORE_NAME } from "@/lib/config";
import type { Taxonomy } from "@/lib/store/catalog";

const columnsFor = (categories: Taxonomy[]) => [
  {
    title: "Belanja",
    links: [
      { href: "/products", label: "Semua Produk" },
      ...categories.map((category) => ({ href: `/products?category=${category.slug}`, label: category.name })),
    ],
  },
  {
    title: "Bantuan",
    links: [
      { href: "/service", label: "Cara Belanja" },
      { href: "/track", label: "Lacak Pesanan" },
    ],
  },
  { title: "Cerita", links: [{ href: "/blog", label: "Blog" }] },
];

// Alur beli hanya menampilkan bar bawah, supaya tidak ada tautan yang mengajak keluar.
const COMPACT_PATHS = ["/cart", "/checkout", "/order"];

const linkClass =
  "inline-flex items-center min-h-11 lg:min-h-7 uppercase underline decoration-1 decoration-transparent underline-offset-4 hover:text-white hover:decoration-white transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

/**
 * Wordmark AERUN selebar layar dengan huruf Pavelt dan TM kecil di kanan atas.
 * Ukuran diambil dari metrik Pavelt; textLength mengunci lebar supaya tetap satu baris walau font cadangan yang tampil.
 */
function Wordmark() {
  const ref = useRef<SVGSVGElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    if (!ref.current) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setShown(true);
      observer.disconnect();
    });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return (
    <svg
      ref={ref}
      aria-hidden="true"
      viewBox="0 0 1336 213"
      className={`block w-[90%] mx-auto my-16 lg:my-24 overflow-visible transition-[opacity,transform] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none motion-reduce:opacity-100 motion-reduce:translate-y-0 ${
        shown ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
      }`}
    >
      <g className="font-pavelt" fill="currentColor">
        <text y="212" fontSize="280" textLength="1242">
          AERUN
        </text>
        <text x="1240" y="-4" fontSize="48" textLength="98">
          TM
        </text>
      </g>
    </svg>
  );
}

export default function Footer({ categories }: { categories: Taxonomy[] }) {
  const pathname = usePathname();
  const t = useT();
  // Halaman admin punya layout sendiri.
  if (pathname.startsWith("/admin")) return null;
  const compact = COMPACT_PATHS.some((path) => pathname.startsWith(path));

  return (
    <footer className="bg-black text-white">
      {!compact && (
        <>
          <nav
            aria-label="Footer"
            className="grid grid-cols-2 grid-rows-[auto_1fr] lg:grid-cols-4 lg:grid-rows-1 gap-x-6 gap-y-8 px-6 sm:px-8 lg:px-10 pt-14"
          >
            {columnsFor(categories).map((column) => (
              <div key={column.title} className="first:row-span-2 lg:first:row-span-1">
                <h2 className="font-medium mb-2 lg:mb-4 text-xs uppercase tracking-[0.25em] text-gray-400">{t(column.title)}</h2>
                <ul>
                  {column.links.map((link) => (
                    <li key={link.href}>
                      <Link href={link.href} className={`${linkClass} text-xs tracking-[0.08em] text-gray-300`}>
                        {t(link.label)}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            <div>
              <h2 className="font-medium mb-2 lg:mb-4 text-xs uppercase tracking-[0.25em] text-gray-400">{t("Ikuti Kami")}</h2>
              <ul>
                {SOCIAL_LINKS.map((link) => (
                  <li key={link.label}>
                    <a
                      href={link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`${linkClass} text-xs tracking-[0.08em] text-gray-300`}
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </nav>
          <Wordmark />
        </>
      )}

      <div className="px-6 sm:px-8 lg:px-10">
        <div className="flex flex-col items-center gap-2 lg:grid lg:grid-cols-3 border-t border-gray-800 pt-8 pb-10 text-[11px] lg:text-[10px] uppercase tracking-[0.2em] text-gray-400">
          <p className="lg:justify-self-start">Indonesia · IDR</p>
          <p className="order-first lg:order-none lg:justify-self-center" suppressHydrationWarning>
            © {new Date().getFullYear()} {STORE_NAME}
          </p>
          <a
            href="https://hugastudio.vercel.app"
            target="_blank"
            rel="noopener noreferrer"
            className={`${linkClass} lg:justify-self-end`}
          >
            {t("Dikembangkan oleh Huga Studio")}
          </a>
        </div>
      </div>
    </footer>
  );
}
