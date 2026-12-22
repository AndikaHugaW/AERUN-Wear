"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale } from "@/components/LocaleProvider";
import { removeFromCart, setVoucherCode, useCartItems, useHydrated, type StoredCartItem } from "@/lib/cart/store";
import { getCartSummary } from "@/lib/store/actions";
import type { CartSummary } from "@/lib/store/cart";

/**
 * Mengambil ringkasan keranjang dari server setiap kali isi keranjang, voucher, atau bahasa berubah.
 * Varian yang sudah tidak dijual dan voucher yang tidak berlaku lagi dibuang dari browser.
 */
export function useCartSummary(voucher: string) {
  const hydrated = useHydrated();
  const { locale } = useLocale();
  const items = useCartItems();
  const [summary, setSummary] = useState<CartSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const requestId = useRef(0);
  const key = JSON.stringify(items) + "|" + voucher;

  useEffect(() => {
    if (!hydrated) return;
    const id = ++requestId.current;
    const snapshot: StoredCartItem[] = JSON.parse(key.slice(0, key.lastIndexOf("|")));
    if (snapshot.length === 0) {
      setSummary(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    getCartSummary(snapshot, voucher || undefined)
      .then((result) => {
        if (id !== requestId.current) return;
        setSummary(result);
        setError(null);
        if (result.removedVariantIds.length > 0) removeFromCart(result.removedVariantIds);
        if (result.discountError) setVoucherCode("");
      })
      .catch(() => {
        if (id === requestId.current) setError("Gagal memuat keranjang. Muat ulang halaman.");
      })
      .finally(() => {
        if (id === requestId.current) setLoading(false);
      });
  }, [hydrated, key, voucher, locale]);

  return { hydrated, items, summary, error, loading: !hydrated || loading };
}
