// Perhitungan harga murni (tanpa database), dipakai keranjang, checkout, dan pembuatan order.
// Semua nominal dalam integer rupiah.

import type { Translate } from "@/lib/i18n";

export const MAX_QTY_PER_LINE = 20;
export const MAX_CART_LINES = 30;

export interface DiscountRule {
  code: string;
  type: "percentage" | "fixed";
  value: number;
  minPurchase: number;
  maxDiscount: number | null;
  startsAt: Date;
  endsAt: Date;
  usageLimit: number | null;
  usedCount: number;
  isActive: boolean;
}

export type DiscountResult =
  | { ok: true; amount: number }
  | { ok: false; reason: string };

/** Menilai apakah voucher berlaku untuk subtotal ini, dan berapa potongannya. */
export function evaluateDiscount(
  rule: DiscountRule,
  subtotal: number,
  t: Translate,
  now = new Date(),
): DiscountResult {
  if (!rule.isActive) return { ok: false, reason: "Kode voucher tidak aktif." };
  if (now < rule.startsAt) return { ok: false, reason: "Kode voucher belum berlaku." };
  if (now > rule.endsAt) return { ok: false, reason: "Kode voucher sudah kedaluwarsa." };
  if (rule.usageLimit !== null && rule.usedCount >= rule.usageLimit) {
    return { ok: false, reason: "Kuota kode voucher sudah habis." };
  }
  if (subtotal < rule.minPurchase) {
    return {
      ok: false,
      reason: t("Minimal belanja {amount} rupiah untuk voucher ini.", {
        amount: new Intl.NumberFormat("id-ID").format(rule.minPurchase),
      }),
    };
  }

  let amount =
    rule.type === "percentage" ? Math.floor((subtotal * rule.value) / 100) : rule.value;
  if (rule.maxDiscount !== null) amount = Math.min(amount, rule.maxDiscount);
  amount = Math.max(0, Math.min(amount, subtotal));

  return { ok: true, amount };
}

export interface Totals {
  subtotal: number;
  discountAmount: number;
  shippingCost: number;
  total: number;
}

export function computeTotals(subtotal: number, discountAmount: number, shippingFlatRate: number): Totals {
  const shippingCost = subtotal > 0 ? shippingFlatRate : 0;
  return {
    subtotal,
    discountAmount,
    shippingCost,
    total: subtotal - discountAmount + shippingCost,
  };
}

/** Menggabungkan baris keranjang dengan varian yang sama dan membatasi jumlahnya. */
export function normalizeCartItems(
  items: { variantId: string; quantity: number }[],
): { variantId: string; quantity: number }[] {
  const merged = new Map<string, number>();
  for (const item of items) {
    if (!item || typeof item.variantId !== "string") continue;
    const qty = Math.trunc(Number(item.quantity));
    if (!Number.isFinite(qty) || qty < 1) continue;
    merged.set(item.variantId, Math.min(MAX_QTY_PER_LINE, (merged.get(item.variantId) ?? 0) + qty));
  }
  return [...merged.entries()]
    .slice(0, MAX_CART_LINES)
    .map(([variantId, quantity]) => ({ variantId, quantity }));
}
