import "server-only";
import { randomInt } from "node:crypto";
import { and, eq, getTableColumns, gte, inArray, sql } from "drizzle-orm";
import { getShippingFlatRate, ORDER_CODE_PREFIX, PAYMENT_WINDOW_HOURS } from "@/lib/config";
import { getDb, runTransaction, type Tx } from "@/lib/db";
import {
  discounts,
  orderItems,
  orders,
  productImages,
  products,
  productVariants,
  type Order,
  type OrderItem,
} from "@/lib/db/schema";
import { isUniqueViolation } from "@/lib/db/errors";
import { getLocale, getT } from "@/lib/i18n/server";
import { productName } from "./catalog";
import { computeTotals, evaluateDiscount, normalizeCartItems } from "./pricing";
import type { CheckoutData } from "./validation";

/** Kesalahan yang aman ditampilkan ke pembeli. */
export class CheckoutError extends Error {}

const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // tanpa 0/O, 1/I/L

function jakartaDateStamp(now: Date): string {
  // en-CA memberi format YYYY-MM-DD.
  const ymd = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(now);
  return ymd.slice(2).replace(/-/g, "");
}

export function generateOrderCode(now = new Date()): string {
  let suffix = "";
  for (let i = 0; i < 4; i++) suffix += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  return `${ORDER_CODE_PREFIX}-${jakartaDateStamp(now)}-${suffix}`;
}

async function placeOrderTx(tx: Tx, data: CheckoutData, code: string, customerId: string): Promise<string> {
  const t = getT();
  const items = normalizeCartItems(data.items);
  const ids = items.map((i) => i.variantId);

  // Kunci baris varian supaya dua checkout bersamaan tidak menjual stok yang sama.
  const rows = await tx
    .select({
      variantId: productVariants.id,
      productId: products.id,
      size: productVariants.size,
      color: productVariants.color,
      stock: productVariants.stock,
      name: products.name,
      displayName: productName(),
      slug: products.slug,
      price: products.price,
      availability: products.availability,
      preOrderEstimate: products.preOrderEstimate,
      isActive: products.isActive,
      imageUrl: sql<string | null>`(
        select ${productImages.url} from ${productImages}
        where ${productImages.productId} = ${products.id}
        order by ${productImages.sortOrder}, ${productImages.createdAt} limit 1
      )`,
    })
    .from(productVariants)
    .innerJoin(products, eq(products.id, productVariants.productId))
    .where(inArray(productVariants.id, ids))
    .for("update", { of: productVariants });

  const byId = new Map(rows.map((r) => [r.variantId, r]));
  const lines = items.map((item) => {
    const row = byId.get(item.variantId);
    if (!row || !row.isActive) {
      throw new CheckoutError("Ada produk di keranjang yang sudah tidak tersedia. Muat ulang keranjang.");
    }
    if (row.availability === "ready" && row.stock < item.quantity) {
      const name = `${row.displayName} (${row.size}, ${row.color})`;
      throw new CheckoutError(
        row.stock > 0 ? t("Stok {name} tinggal {n}.", { name, n: row.stock }) : t("{name} sudah habis.", { name }),
      );
    }
    return { ...row, quantity: item.quantity };
  });

  const hasPreOrder = lines.some((l) => l.availability === "pre_order");
  if (hasPreOrder && !data.preOrderTermsAccepted) {
    throw new CheckoutError("Setujui syarat pre-order untuk melanjutkan.");
  }

  const subtotal = lines.reduce((sum, l) => sum + l.price * l.quantity, 0);

  let discountId: string | null = null;
  let discountCode: string | null = null;
  let discountAmount = 0;
  if (data.discountCode) {
    const [rule] = await tx
      .select()
      .from(discounts)
      .where(eq(discounts.code, data.discountCode))
      .for("update");
    if (!rule) throw new CheckoutError("Kode voucher tidak ditemukan.");
    const result = evaluateDiscount(rule, subtotal, t);
    if (!result.ok) throw new CheckoutError(result.reason);
    discountId = rule.id;
    discountCode = rule.code;
    discountAmount = result.amount;
    await tx
      .update(discounts)
      .set({ usedCount: sql`${discounts.usedCount} + 1` })
      .where(eq(discounts.id, rule.id));
  }

  // Kurangi stok produk ready secara atomik (pre-order tidak memakai stok).
  for (const line of lines) {
    if (line.availability !== "ready") continue;
    const updated = await tx
      .update(productVariants)
      .set({ stock: sql`${productVariants.stock} - ${line.quantity}` })
      .where(and(eq(productVariants.id, line.variantId), gte(productVariants.stock, line.quantity)))
      .returning({ id: productVariants.id });
    if (updated.length === 0) throw new CheckoutError(t("Stok {name} tidak cukup.", { name: line.displayName }));
  }

  const totals = computeTotals(subtotal, discountAmount, getShippingFlatRate());
  const now = new Date();

  const [order] = await tx
    .insert(orders)
    .values({
      code,
      customerId,
      customerName: data.customerName,
      customerEmail: data.customerEmail,
      customerWhatsapp: data.customerWhatsapp,
      shippingAddress: data.shippingAddress,
      shippingCity: data.shippingCity,
      shippingProvince: data.shippingProvince,
      shippingPostalCode: data.shippingPostalCode,
      notes: data.notes || null,
      subtotal: totals.subtotal,
      discountId,
      discountCode,
      discountAmount: totals.discountAmount,
      shippingCost: totals.shippingCost,
      total: totals.total,
      paymentType: "full",
      paymentStatus: "unpaid",
      orderStatus: "awaiting_payment",
      paymentExpiresAt: new Date(now.getTime() + PAYMENT_WINDOW_HOURS * 60 * 60 * 1000),
      hasPreOrder,
      preOrderTermsAcceptedAt: hasPreOrder ? now : null,
    })
    .returning({ id: orders.id });

  await tx.insert(orderItems).values(
    lines.map((l) => ({
      orderId: order.id,
      productId: l.productId,
      variantId: l.variantId,
      productName: l.name,
      productSlug: l.slug,
      imageUrl: l.imageUrl,
      size: l.size,
      color: l.color,
      unitPrice: l.price,
      quantity: l.quantity,
      availability: l.availability,
      preOrderEstimate: l.preOrderEstimate,
    })),
  );

  return order.id;
}

/** Membuat order dalam satu transaksi. Mengembalikan kode order. */
export async function createOrder(
  data: CheckoutData,
  customerId: string,
): Promise<{ code: string; orderId: string }> {
  for (let attempt = 0; attempt < 3; attempt++) {
    const code = generateOrderCode();
    try {
      const orderId = await runTransaction((tx) => placeOrderTx(tx, data, code, customerId));
      return { code, orderId };
    } catch (error) {
      // Tabrakan kode order (sangat jarang): coba lagi dengan kode baru.
      if (isUniqueViolation(error, "orders_code")) continue;
      throw error;
    }
  }
  throw new CheckoutError("Gagal membuat kode order. Silakan coba lagi.");
}

export interface OrderWithItems {
  order: Order;
  items: OrderItem[];
}

export async function getOrderByCode(code: string): Promise<OrderWithItems | null> {
  const db = getDb();
  const [order] = await db.select().from(orders).where(eq(orders.code, code)).limit(1);
  if (!order) return null;
  // Nama saat pembelian disimpan dalam bahasa Indonesia; versi Inggrisnya diambil dari produk.
  const items = await db
    .select({
      ...getTableColumns(orderItems),
      productName:
        getLocale() === "en" ? sql<string>`coalesce(${products.nameEn}, ${orderItems.productName})` : orderItems.productName,
    })
    .from(orderItems)
    .leftJoin(products, eq(products.id, orderItems.productId))
    .where(eq(orderItems.orderId, order.id));
  return { order, items };
}
