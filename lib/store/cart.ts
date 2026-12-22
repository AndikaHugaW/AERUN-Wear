import "server-only";
import { and, eq, inArray, sql } from "drizzle-orm";
import { DEFAULT_PRE_ORDER_TERMS, getShippingFlatRate } from "@/lib/config";
import { getDb } from "@/lib/db";
import { discounts, productImages, products, productVariants } from "@/lib/db/schema";
import { getT } from "@/lib/i18n/server";
import { PLACEHOLDER_IMAGE, productName } from "./catalog";
import { computeTotals, evaluateDiscount, normalizeCartItems, type Totals } from "./pricing";
import type { CartItemInput } from "./validation";

export interface CartLine {
  variantId: string;
  productName: string;
  productSlug: string;
  imageUrl: string;
  size: string;
  color: string;
  unitPrice: number;
  compareAtPrice: number | null;
  quantity: number;
  lineTotal: number;
  availability: "ready" | "pre_order";
  preOrderEstimate: string | null;
  /** Untuk produk ready: stok tersedia. Null untuk pre-order. */
  stock: number | null;
  /** Masalah yang harus diperbaiki sebelum checkout, mis. stok kurang. */
  problem: string | null;
}

export interface CartSummary extends Totals {
  lines: CartLine[];
  /** variantId yang sudah tidak ada / tidak aktif (hapus dari keranjang browser). */
  removedVariantIds: string[];
  hasPreOrder: boolean;
  /** Teks syarat pre-order yang berlaku untuk keranjang ini (tanpa duplikat). */
  preOrderTerms: string[];
  discountCode: string | null;
  discountError: string | null;
  canCheckout: boolean;
}

/**
 * Membaca keranjang dari database: harga, stok, dan diskon selalu dihitung ulang di server.
 * Data dari browser hanya dipakai sebagai daftar variantId + jumlah.
 */
export async function resolveCart(items: CartItemInput[], discountCode?: string): Promise<CartSummary> {
  const normalized = normalizeCartItems(items);
  const ids = normalized.map((i) => i.variantId);
  const db = getDb();
  const t = getT();

  const rows = ids.length
    ? await db
        .select({
          variantId: productVariants.id,
          size: productVariants.size,
          color: productVariants.color,
          stock: productVariants.stock,
          productName: productName(),
          productSlug: products.slug,
          price: products.price,
          compareAtPrice: products.compareAtPrice,
          availability: products.availability,
          preOrderEstimate: products.preOrderEstimate,
          preOrderTerms: products.preOrderTerms,
          imageUrl: sql<string | null>`(
            select ${productImages.url} from ${productImages}
            where ${productImages.productId} = ${products.id}
            order by ${productImages.sortOrder}, ${productImages.createdAt} limit 1
          )`,
        })
        .from(productVariants)
        .innerJoin(products, eq(products.id, productVariants.productId))
        .where(and(inArray(productVariants.id, ids), eq(products.isActive, true)))
    : [];

  const byId = new Map(rows.map((r) => [r.variantId, r]));
  const lines: CartLine[] = [];
  const terms = new Set<string>();

  for (const item of normalized) {
    const row = byId.get(item.variantId);
    if (!row) continue;
    const isReady = row.availability === "ready";
    let problem: string | null = null;
    if (isReady && row.stock <= 0) problem = "Stok habis.";
    else if (isReady && row.stock < item.quantity) problem = t("Stok tersisa {n}.", { n: row.stock });
    if (!isReady) terms.add(row.preOrderTerms?.trim() || DEFAULT_PRE_ORDER_TERMS);

    lines.push({
      variantId: row.variantId,
      productName: row.productName,
      productSlug: row.productSlug,
      imageUrl: row.imageUrl ?? PLACEHOLDER_IMAGE,
      size: row.size,
      color: row.color,
      unitPrice: row.price,
      compareAtPrice: row.compareAtPrice,
      quantity: item.quantity,
      lineTotal: row.price * item.quantity,
      availability: row.availability,
      preOrderEstimate: row.preOrderEstimate,
      stock: isReady ? row.stock : null,
      problem,
    });
  }

  const subtotal = lines.reduce((sum, l) => sum + l.lineTotal, 0);

  let discountAmount = 0;
  let discountError: string | null = null;
  let appliedCode: string | null = null;
  const code = discountCode?.trim().toUpperCase();
  if (code) {
    const [rule] = await db.select().from(discounts).where(eq(discounts.code, code)).limit(1);
    if (!rule) {
      discountError = "Kode voucher tidak ditemukan.";
    } else {
      const result = evaluateDiscount(rule, subtotal, t);
      if (result.ok) {
        discountAmount = result.amount;
        appliedCode = rule.code;
      } else {
        discountError = result.reason;
      }
    }
  }

  const totals = computeTotals(subtotal, discountAmount, getShippingFlatRate());
  return {
    ...totals,
    lines,
    removedVariantIds: normalized.filter((i) => !byId.has(i.variantId)).map((i) => i.variantId),
    hasPreOrder: lines.some((l) => l.availability === "pre_order"),
    preOrderTerms: [...terms],
    discountCode: appliedCode,
    discountError,
    canCheckout: lines.length > 0 && lines.every((l) => !l.problem),
  };
}
