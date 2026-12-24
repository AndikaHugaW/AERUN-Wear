"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { useT } from "@/components/LocaleProvider";
import { authHref } from "@/lib/auth/constants";
import { addToCart } from "@/lib/cart/store";
import { getColorStyle } from "@/lib/store/colors";

interface VariantOption {
  id: string;
  size: string;
  color: string;
  stock: number;
}

const FOCUS = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black";
const BUTTON = `h-11 w-full rounded-sm text-[13px] font-medium uppercase tracking-[0.08em] lg:h-10 ${FOCUS}`;
// Jarak 140%: label panjang yang miring masih mengintip di tepi tombol pada 110%.
const ROLL = "absolute inset-0 flex items-center justify-center transition-transform duration-[425ms] ease-[cubic-bezier(0.65,0,0.35,1)] motion-reduce:transition-none";

const OPTION = "h-11 rounded-sm border text-xs transition-colors duration-150 ease-out lg:h-10";

function ColorButton({ name, selected, onClick }: { name: string; selected: boolean; onClick: () => void }) {
  const { background, color, twoTone } = getColorStyle(name);
  return (
    <div className="text-center">
      <button
        type="button"
        onClick={onClick}
        aria-pressed={selected}
        aria-label={name}
        style={{ background, color }}
        // Garis fokus digeser 5px supaya tidak tertutup ring tombol terpilih.
        className={`border-neutral-300 px-4 hover:border-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[5px] focus-visible:outline-black ${OPTION} ${
          selected ? "ring-2 ring-black ring-offset-2" : ""
        }`}
      >
        {/* Teks tetap di dalam supaya lebar tombol sama. */}
        <span className={twoTone ? "invisible" : ""}>{name}</span>
      </button>
      {twoTone && (
        <p aria-hidden="true" className="mt-2 text-xs text-ink">
          {name}
        </p>
      )}
    </div>
  );
}

function LoadingDots() {
  return (
    <span aria-hidden="true" className="flex items-center justify-center gap-1">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          style={{ animationDelay: `${i * 200}ms` }}
          className="h-1 w-1 animate-pulse rounded-full bg-current motion-reduce:animate-none"
        />
      ))}
    </span>
  );
}

export default function ProductPurchase({
  slug,
  signedIn,
  availability,
  variants,
}: {
  slug: string;
  signedIn: boolean;
  availability: "ready" | "pre_order";
  variants: VariantOption[];
}) {
  const router = useRouter();
  const t = useT();
  const isPreOrder = availability === "pre_order";
  const colors = useMemo(() => Array.from(new Set(variants.map((v) => v.color))), [variants]);

  const isAvailable = (variant: VariantOption) => isPreOrder || variant.stock > 0;

  const [color, setColor] = useState<string>(
    () => variants.find(isAvailable)?.color ?? colors[0] ?? ""
  );
  const [size, setSize] = useState<string | null>(null);
  const [sizeError, setSizeError] = useState<string | null>(null);
  const [added, setAdded] = useState(false);
  const [cartPending, startCart] = useTransition();
  const [checkoutPending, startCheckout] = useTransition();

  const sizesForColor = variants.filter((v) => v.color === color);
  const selected = sizesForColor.find((v) => v.size === size) ?? null;
  // Ukuran kaos kaki seperti "S (35–38)" tidak muat di 5 kolom.
  const sizeColumns = sizesForColor.some((v) => v.size.length > 4) ? "grid-cols-3" : "grid-cols-5";
  const cartLabel = t(isPreOrder ? "Pre-Order ke Keranjang" : "Tambah ke Keranjang");

  if (variants.length === 0) {
    return <p className="text-sm text-gray-600">{t("Produk ini belum memiliki varian yang bisa dibeli.")}</p>;
  }

  const choose = (nextColor: string, nextSize: string | null) => {
    setColor(nextColor);
    setSize(nextSize);
    setSizeError(null);
    setAdded(false);
  };

  const submit = (goToCheckout: boolean) => {
    if (cartPending || checkoutPending) return;
    if (!selected) {
      setSizeError("Pilih ukuran terlebih dahulu.");
      return;
    }
    if (!isAvailable(selected)) {
      setSizeError("Ukuran ini sedang habis.");
      return;
    }
    const startNavigation = goToCheckout ? startCheckout : startCart;
    if (!signedIn) {
      startNavigation(() => router.push(`${authHref(`/products/${slug}`)}&reason=cart`, { scroll: false }));
      return;
    }
    addToCart(selected.id);
    if (goToCheckout) startNavigation(() => router.push("/checkout"));
    else setAdded(true);
  };

  return (
    <div className="space-y-5">
      <div>
        <p className="mb-2 text-[13px] text-gray-600">
          {t("Warna")}: {color}
        </p>
        <div className="flex flex-wrap gap-2">
          {colors.map((option) => (
            <ColorButton
              key={option}
              name={option}
              selected={option === color}
              onClick={() => choose(option, null)}
            />
          ))}
        </div>
      </div>

      <div>
        <p id="size-label" className="mb-2 text-xs text-gray-900">
          {t("Ukuran")}
        </p>
        <div
          role="group"
          aria-labelledby="size-label"
          aria-describedby={sizeError ? "size-error" : undefined}
          className={`grid gap-2 ${sizeColumns}`}
        >
          {sizesForColor.map((variant) =>
            isAvailable(variant) ? (
              <button
                key={variant.id}
                type="button"
                onClick={() => choose(color, variant.size)}
                aria-pressed={variant.size === size}
                className={`${OPTION} ${FOCUS} ${
                  variant.size === size
                    ? "border-ink bg-ink text-white"
                    : "border-neutral-300 bg-white text-ink hover:border-ink"
                }`}
              >
                {variant.size}
              </button>
            ) : (
              <button
                key={variant.id}
                type="button"
                disabled
                aria-label={`${variant.size}, ${t("Habis")}`}
                className="h-11 cursor-not-allowed rounded-sm bg-gray-100 text-xs text-[#676E7B] line-through lg:h-10"
              >
                {variant.size}
              </button>
            ),
          )}
        </div>
        {sizeError && (
          <p id="size-error" role="alert" className="mt-2 text-[13px] text-red-600">
            {t(sizeError)}
          </p>
        )}
        {selected && !isPreOrder && (
          <p className="mt-2 text-xs text-gray-600">
            {selected.stock <= 5 ? t("Sisa {n} pcs.", { n: selected.stock }) : t("Stok tersedia.")}
          </p>
        )}
      </div>

      <div className="space-y-2">
        <button
          type="button"
          onClick={() => submit(false)}
          aria-busy={cartPending}
          aria-label={cartLabel}
          className={`group relative overflow-hidden bg-black text-white ${BUTTON}`}
        >
          {cartPending ? (
            <LoadingDots />
          ) : (
            <>
              <span
                className={`${ROLL} motion-safe:group-hover:-translate-y-[140%] motion-safe:group-hover:skew-y-[12.5deg]`}
              >
                {cartLabel}
              </span>
              <span
                aria-hidden="true"
                className={`${ROLL} translate-y-[140%] skew-y-[12.5deg] motion-safe:group-hover:translate-y-0 motion-safe:group-hover:skew-y-0`}
              >
                {cartLabel}
              </span>
            </>
          )}
        </button>
        <button
          type="button"
          onClick={() => submit(true)}
          aria-busy={checkoutPending}
          aria-label={t("Beli Sekarang")}
          className={`border border-neutral-200 bg-white text-black transition-colors duration-300 hover:border-black ${BUTTON}`}
        >
          {checkoutPending ? <LoadingDots /> : t("Beli Sekarang")}
        </button>
        <p role="status" className="text-[13px] text-gray-900 empty:hidden">
          {added && (
            <>
              {t("Ditambahkan ke keranjang.")}{" "}
              <Link href="/cart" className="underline">
                {t("Lihat keranjang")}
              </Link>
            </>
          )}
        </p>
      </div>
    </div>
  );
}
