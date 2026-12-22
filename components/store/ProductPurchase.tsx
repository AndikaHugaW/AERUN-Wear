"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useT } from "@/components/LocaleProvider";
import { authHref } from "@/lib/auth/constants";
import { addToCart } from "@/lib/cart/store";
import { MAX_QTY_PER_LINE } from "@/lib/store/pricing";

interface VariantOption {
  id: string;
  size: string;
  color: string;
  stock: number;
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
  const [quantity, setQuantity] = useState(1);
  const [message, setMessage] = useState<string | null>(null);

  const sizesForColor = variants.filter((v) => v.color === color);
  const selected = sizesForColor.find((v) => v.size === size) ?? null;
  const maxQty = selected ? (isPreOrder ? MAX_QTY_PER_LINE : Math.min(MAX_QTY_PER_LINE, selected.stock)) : 1;

  if (variants.length === 0) {
    return <p className="text-sm text-gray-600">{t("Produk ini belum memiliki varian yang bisa dibeli.")}</p>;
  }

  const chooseColor = (next: string) => {
    setColor(next);
    setSize(null);
    setQuantity(1);
    setMessage(null);
  };

  const submit = (goToCheckout: boolean) => {
    if (!selected) {
      setMessage("Pilih ukuran terlebih dahulu.");
      return;
    }
    if (!isAvailable(selected)) {
      setMessage("Ukuran ini sedang habis.");
      return;
    }
    if (!signedIn) {
      router.push(`${authHref(`/products/${slug}`)}&reason=cart`, { scroll: false });
      return;
    }
    addToCart(selected.id, Math.min(quantity, maxQty));
    if (goToCheckout) {
      router.push("/checkout");
    } else {
      setMessage("Ditambahkan ke keranjang.");
    }
  };

  return (
    <div className="space-y-6">
      {/* Color */}
      <div>
        <p className="text-sm font-medium text-gray-900 mb-3">
          {t("Warna")}: <span className="font-normal text-gray-600">{color}</span>
        </p>
        <div className="flex flex-wrap gap-2">
          {colors.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => chooseColor(option)}
              aria-pressed={option === color}
              className={`py-2 px-4 rounded border-2 text-sm font-medium transition-colors ${
                option === color
                  ? "border-black bg-black text-white"
                  : "border-gray-300 text-gray-900 hover:border-gray-900"
              }`}
            >
              {option}
            </button>
          ))}
        </div>
      </div>

      {/* Size */}
      <div>
        <p className="text-sm font-medium text-gray-900 mb-3">{t("Ukuran")}</p>
        <div className="flex flex-wrap gap-2">
          {sizesForColor.map((variant) => {
            const available = isAvailable(variant);
            return (
              <button
                key={variant.id}
                type="button"
                disabled={!available}
                onClick={() => {
                  setSize(variant.size);
                  setQuantity(1);
                  setMessage(null);
                }}
                aria-pressed={variant.size === size}
                className={`py-2.5 px-4 rounded border-2 text-sm font-medium transition-colors ${
                  variant.size === size
                    ? "border-black bg-black text-white"
                    : available
                    ? "border-gray-300 text-gray-900 hover:border-gray-900"
                    : "border-gray-200 text-gray-400 line-through cursor-not-allowed"
                }`}
              >
                {variant.size}
              </button>
            );
          })}
        </div>
        {selected && !isPreOrder && (
          <p className="mt-2 text-xs text-gray-600">
            {selected.stock <= 5 ? t("Sisa {n} pcs.", { n: selected.stock }) : t("Stok tersedia.")}
          </p>
        )}
      </div>

      {/* Quantity */}
      <div>
        <p className="text-sm font-medium text-gray-900 mb-3">{t("Jumlah")}</p>
        <div className="inline-flex items-center border border-gray-300 rounded-lg">
          <button
            type="button"
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            className="px-4 py-2 text-gray-900 hover:bg-gray-100 rounded-l-lg"
            aria-label={t("Kurangi jumlah")}
          >
            −
          </button>
          <span className="px-4 py-2 min-w-[3rem] text-center" aria-live="polite">
            {quantity}
          </span>
          <button
            type="button"
            onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
            className="px-4 py-2 text-gray-900 hover:bg-gray-100 rounded-r-lg"
            aria-label={t("Tambah jumlah")}
          >
            +
          </button>
        </div>
      </div>

      <div className="space-y-3">
        <button
          type="button"
          onClick={() => submit(false)}
          className="w-full bg-black text-white py-3 px-6 rounded-lg font-semibold hover:bg-gray-800 transition-colors"
        >
          {t(isPreOrder ? "Pre-Order ke Keranjang" : "Tambah ke Keranjang")}
        </button>
        <button
          type="button"
          onClick={() => submit(true)}
          className="w-full bg-white text-black py-3 px-6 rounded-lg font-semibold border-2 border-black hover:bg-gray-50 transition-colors"
        >
          {t("Beli Sekarang")}
        </button>
        {message && (
          <p role="status" className="text-sm text-gray-900">
            {t(message)}{" "}
            {message === "Ditambahkan ke keranjang." && (
              <Link href="/cart" className="underline">
                {t("Lihat keranjang")}
              </Link>
            )}
          </p>
        )}
      </div>
    </div>
  );
}
