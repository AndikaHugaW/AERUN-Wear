"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useT } from "@/components/LocaleProvider";
import { formatRupiah } from "@/lib/config";

export type EditorialProduct = { slug: string; name: string; price: number; image: string | null };

type EditorialFeatureProps = {
  title: string;
  description: string;
  href: string;
  price: number | null;
  image: string | null;
  products: EditorialProduct[];
};

const EASE = "ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none";
const FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white";

/** Foto pengisi bingkai. Tanpa foto, tampil blok gradien netral. */
function Photo({ src, sizes }: { src: string | null; sizes: string }) {
  if (!src) return <div className="absolute inset-0 bg-gradient-to-br from-gray-700 to-gray-900" />;
  return <Image src={src} alt="" fill sizes={sizes} className="object-cover" />;
}

/** Section editorial hitam: foto besar di kiri, dua produk di kanan atas, teks dan tombol di bawah produk kedua. */
export default function EditorialFeature({ title, description, href, price, image, products }: EditorialFeatureProps) {
  const t = useT();
  const ref = useRef<HTMLElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    if (!ref.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setShown(true);
        observer.disconnect();
      },
      { threshold: 0.15 },
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  const rise = `transition-[opacity,transform] duration-700 ${EASE} motion-reduce:opacity-100 motion-reduce:translate-y-0 ${
    shown ? "opacity-100 translate-y-0" : "opacity-0 translate-y-5"
  }`;
  const delay = (step: number): CSSProperties => ({ transitionDelay: `${step * 120}ms` });

  return (
    <section
      ref={ref}
      className="bg-black text-white pb-16 lg:pt-[190px] lg:pb-[110px] lg:grid lg:grid-cols-[calc(50%-24px)_minmax(0,1fr)] lg:items-start lg:gap-x-12 lg:pr-4"
    >
      {/* Lebar 76% kolom + 18px = 38% lebar section, jadi foto 4:5 tidak terpotong; diletakkan di tengah kolom kiri. */}
      <Link
        href={href}
        aria-label={t("Lihat {name}", { name: title })}
        className="relative block aspect-[4/5] overflow-hidden lg:w-[calc(76%+18px)] lg:justify-self-center focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white"
      >
        <div
          className={`absolute inset-0 transition-[opacity,transform] duration-[900ms] ${EASE} motion-reduce:opacity-100 motion-reduce:scale-100 ${
            shown ? "opacity-100 scale-100" : "opacity-0 scale-[1.06]"
          }`}
        >
          <Photo src={image} sizes="(min-width: 1024px) 38vw, 100vw" />
        </div>
      </Link>

      <div className="flex flex-col gap-10 md:gap-12 lg:gap-[50px] md:px-8 md:pt-3 lg:p-0">
        <ul className="grid grid-cols-2 md:gap-3 lg:gap-[26px]">
          {products.map((product, index) => (
            <li key={`${product.slug}-${index}`} className={`${rise} max-md:translate-y-0`} style={delay(index + 1)}>
              <Link
                href={`/products/${product.slug}`}
                aria-label={`${product.name}, ${formatRupiah(product.price)}`}
                className={`group block ${FOCUS} max-md:focus-visible:outline-none`}
              >
                {/* Foto mobile menempel ke tepi layar, jadi garis fokus digambar di dalam foto. */}
                <div className="relative aspect-[5/8] lg:aspect-auto lg:h-[405px] w-full overflow-hidden max-md:group-focus-visible:after:absolute max-md:group-focus-visible:after:inset-1 max-md:group-focus-visible:after:border-2 max-md:group-focus-visible:after:border-white">
                  <div
                    className={`absolute inset-0 transition-transform duration-[600ms] ${EASE} motion-safe:group-hover:scale-[1.04]`}
                  >
                    <Photo src={product.image} sizes="(min-width: 1024px) 24vw, 50vw" />
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>

        <div className="px-6 md:px-0 lg:grid lg:grid-cols-2 lg:gap-[26px]">
          <div className={`max-w-[44ch] lg:max-w-none lg:col-start-2 lg:pl-[13px] ${rise}`} style={delay(3)}>
            <h2 className="font-medium text-base uppercase tracking-[0.2em]">{title}</h2>
            {price !== null && <p className="mt-2 text-sm font-medium">{formatRupiah(price)}</p>}
            {description && <p className="mt-4 lg:mt-8 text-sm leading-relaxed">{t(description)}</p>}
            {/* Efek 3D sama dengan tombol Daftar di navbar: bingkai diam, muka tombol bergeser. */}
            <Link
              href={href}
              className={`group relative mt-6 lg:mt-10 inline-block text-sm lg:text-xs font-semibold uppercase tracking-wider ${FOCUS}`}
            >
              <span className="absolute inset-0 border border-current"></span>
              <span className="flex min-h-12 items-center justify-center border border-white bg-white px-7 text-black transition-transform group-hover:-translate-x-1 group-hover:-translate-y-1 group-active:translate-x-0.5 group-active:translate-y-0.5 group-active:bg-gray-200 motion-reduce:transition-none">
                {t("Belanja Sekarang")}
              </span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
