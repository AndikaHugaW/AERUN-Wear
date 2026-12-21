import "server-only";
import { and, count, desc, eq, ilike, inArray, or, sql } from "drizzle-orm";
import { getDb, runTransaction, type Tx } from "@/lib/db";
import { correlated } from "@/lib/db/correlated";
import {
  discounts,
  ORDER_STATUSES,
  orderItems,
  orders,
  productVariants,
  type Order,
  type OrderItem,
} from "@/lib/db/schema";
import { availableActions, type OrderAction } from "./order-rules";
import { AdminError } from "./result";

export type OrderStatus = Order["orderStatus"];
export const ORDERS_PER_PAGE = 25;

export const isOrderStatus = (value: unknown): value is OrderStatus =>
  (ORDER_STATUSES as readonly unknown[]).includes(value);

const itemSummary = {
  firstItemName: correlated(sql<string | null>`(
    select ${orderItems.productName} from ${orderItems} where ${orderItems.orderId} = ${orders.id}
    order by ${orderItems.createdAt}, ${orderItems.id} limit 1
  )`),
  imageUrl: correlated(sql<string | null>`(
    select ${orderItems.imageUrl} from ${orderItems} where ${orderItems.orderId} = ${orders.id}
    order by ${orderItems.createdAt}, ${orderItems.id} limit 1
  )`),
  quantity: correlated(sql<number>`(
    select coalesce(sum(${orderItems.quantity}), 0)::int from ${orderItems}
    where ${orderItems.orderId} = ${orders.id}
  )`),
};

export async function listAdminOrders(filter: { status?: OrderStatus; q?: string; page: number }) {
  const db = getDb();
  const pattern = filter.q ? `%${filter.q.replace(/[%_\\]/g, "\\$&")}%` : null;
  const search = pattern
    ? or(
        ilike(orders.code, pattern),
        ilike(orders.customerName, pattern),
        ilike(orders.customerEmail, pattern),
        ilike(orders.customerWhatsapp, pattern),
      )
    : undefined;

  const [rows, statusRows] = await Promise.all([
    db
      .select({
        id: orders.id,
        code: orders.code,
        customerName: orders.customerName,
        customerEmail: orders.customerEmail,
        total: orders.total,
        orderStatus: orders.orderStatus,
        paymentStatus: orders.paymentStatus,
        hasPreOrder: orders.hasPreOrder,
        createdAt: orders.createdAt,
        ...itemSummary,
      })
      .from(orders)
      .where(and(search, filter.status ? eq(orders.orderStatus, filter.status) : undefined))
      .orderBy(desc(orders.createdAt), desc(orders.id))
      .limit(ORDERS_PER_PAGE)
      .offset((filter.page - 1) * ORDERS_PER_PAGE),
    db
      .select({ status: orders.orderStatus, total: count() })
      .from(orders)
      .where(search)
      .groupBy(orders.orderStatus),
  ]);

  const counts = Object.fromEntries(ORDER_STATUSES.map((s) => [s, 0])) as Record<OrderStatus, number>;
  for (const row of statusRows) counts[row.status] = row.total;
  const all = Object.values(counts).reduce((sum, n) => sum + n, 0);
  return { rows, counts, all };
}

/** Pesanan yang masih menunggu tindakan admin (untuk badge di sidebar). */
export async function countOpenOrders(): Promise<number> {
  const [row] = await getDb()
    .select({ total: count() })
    .from(orders)
    .where(inArray(orders.orderStatus, ["awaiting_payment", "processing"]));
  return row?.total ?? 0;
}

export async function getAdminOrder(id: string): Promise<{ order: Order; items: OrderItem[] } | null> {
  const db = getDb();
  const [[order], items] = await Promise.all([
    db.select().from(orders).where(eq(orders.id, id)).limit(1),
    db.select().from(orderItems).where(eq(orderItems.orderId, id)).orderBy(orderItems.createdAt, orderItems.id),
  ]);
  return order ? { order, items } : null;
}

/** Mengembalikan stok produk ready dan kuota voucher dari pesanan yang dibatalkan. */
async function releaseOrder(tx: Tx, order: Order): Promise<void> {
  const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, order.id));
  const restock = items
    .flatMap((i) => (i.availability === "ready" && i.variantId ? [{ id: i.variantId, qty: i.quantity }] : []))
    .sort((a, b) => a.id.localeCompare(b.id));
  for (const { id, qty } of restock) {
    await tx
      .update(productVariants)
      .set({ stock: sql`${productVariants.stock} + ${qty}::int` })
      .where(eq(productVariants.id, id));
  }
  if (order.discountId) {
    await tx
      .update(discounts)
      .set({ usedCount: sql`greatest(0, ${discounts.usedCount} - 1)` })
      .where(eq(discounts.id, order.discountId));
  }
}

export async function applyOrderActionTx(tx: Tx, id: string, action: OrderAction): Promise<void> {
  // Kunci baris supaya dua klik bersamaan tidak mengembalikan stok dua kali.
  const [order] = await tx.select().from(orders).where(eq(orders.id, id)).for("update");
  if (!order) throw new AdminError("Order not found.");
  if (!availableActions(order).includes(action)) {
    throw new AdminError("This order has changed and the action is no longer available. Reload the page.");
  }

  let changes: Partial<Order>;
  switch (action) {
    case "mark_paid":
      changes = {
        paymentStatus: "paid",
        paidAt: new Date(),
        paymentMethod: order.paymentMethod ?? "manual",
        orderStatus: "processing",
      };
      break;
    case "ship":
      changes = { orderStatus: "shipped" };
      break;
    case "complete":
      changes = { orderStatus: "completed" };
      break;
    case "cancel":
      await releaseOrder(tx, order);
      changes = { orderStatus: "cancelled" };
      break;
    case "refund":
      changes = { paymentStatus: "refunded" };
      break;
  }
  await tx.update(orders).set(changes).where(eq(orders.id, id));
}

export const applyOrderAction = (id: string, action: OrderAction): Promise<void> =>
  runTransaction((tx) => applyOrderActionTx(tx, id, action));
