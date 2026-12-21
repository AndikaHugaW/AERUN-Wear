import "server-only";
import { and, count, desc, eq, gte, isNotNull, lt, sql } from "drizzle-orm";
import { CATEGORY_LABELS } from "@/lib/config";
import { getDb } from "@/lib/db";
import { orderItems, orders, products } from "@/lib/db/schema";
import { DAY_MS, toWibDate, wibDayStart } from "./dates";
import { bucketize, percentChange, RANGES, type RangeKey } from "./ranges";

// "Sales" = pesanan yang sudah dibayar, dihitung pada tanggal bayar.
// Pesanan yang dananya dikembalikan tidak dihitung.

function periodOf(range: RangeKey, now = new Date()) {
  const { days } = RANGES[range];
  const end = new Date(wibDayStart(toWibDate(now)).getTime() + DAY_MS);
  const start = new Date(end.getTime() - days * DAY_MS);
  const previousStart = new Date(start.getTime() - days * DAY_MS);
  return { previousStart, start, end };
}

const paidDay = sql<string>`to_char(${orders.paidAt} at time zone 'Asia/Jakarta', 'YYYY-MM-DD')`;
const createdDay = sql<string>`to_char(${orders.createdAt} at time zone 'Asia/Jakarta', 'YYYY-MM-DD')`;

const isPaidBetween = (from: Date, to: Date) =>
  and(eq(orders.paymentStatus, "paid"), gte(orders.paidAt, from), lt(orders.paidAt, to));

const sumOf = (points: { value: number }[]) => points.reduce((sum, p) => sum + p.value, 0);

async function getSalesSeries(range: RangeKey) {
  const { previousStart, start, end } = periodOf(range);
  const rows = await getDb()
    .select({ day: paidDay, value: sql<number>`sum(${orders.total})::float8` })
    .from(orders)
    .where(isPaidBetween(previousStart, end))
    .groupBy(paidDay);
  const current = bucketize(rows, start, range);
  const previous = bucketize(rows, previousStart, range);
  return { current, previous, total: sumOf(current), change: percentChange(sumOf(current), sumOf(previous)) };
}

async function getOrderSeries(range: RangeKey) {
  const { previousStart, start, end } = periodOf(range);
  const rows = await getDb()
    .select({ day: createdDay, value: count() })
    .from(orders)
    .where(and(gte(orders.createdAt, previousStart), lt(orders.createdAt, end)))
    .groupBy(createdDay);
  const current = bucketize(rows, start, range);
  const previous = bucketize(rows, previousStart, range);
  return { current, total: sumOf(current), change: percentChange(sumOf(current), sumOf(previous)) };
}

/** Pesanan selesai/dibatalkan, berdasarkan tanggal pesanan dibuat. */
async function getOutcomeCounts(range: RangeKey) {
  const { previousStart, start, end } = periodOf(range);
  const inCurrent = sql`${orders.createdAt} >= ${start.toISOString()}::timestamptz`;
  const [row] = await getDb()
    .select({
      completed: sql<number>`(count(*) filter (where ${orders.orderStatus} = 'completed' and ${inCurrent}))::int`,
      completedBefore: sql<number>`(count(*) filter (where ${orders.orderStatus} = 'completed' and not ${inCurrent}))::int`,
      cancelled: sql<number>`(count(*) filter (where ${orders.orderStatus} = 'cancelled' and ${inCurrent}))::int`,
      cancelledBefore: sql<number>`(count(*) filter (where ${orders.orderStatus} = 'cancelled' and not ${inCurrent}))::int`,
    })
    .from(orders)
    .where(and(gte(orders.createdAt, previousStart), lt(orders.createdAt, end)));
  return {
    completed: { total: row.completed, change: percentChange(row.completed, row.completedBefore) },
    cancelled: { total: row.cancelled, change: percentChange(row.cancelled, row.cancelledBefore) },
  };
}

async function getTopProducts(range: RangeKey, limit = 5) {
  const { start, end } = periodOf(range);
  const quantity = sql<number>`sum(${orderItems.quantity})::int`;
  return getDb()
    .select({ name: orderItems.productName, quantity })
    .from(orderItems)
    .innerJoin(orders, eq(orders.id, orderItems.orderId))
    .where(isPaidBetween(start, end))
    .groupBy(orderItems.productName)
    .orderBy(desc(quantity), orderItems.productName)
    .limit(limit);
}

const recentColumns = {
  id: orders.id,
  code: orders.code,
  customerName: orders.customerName,
  total: orders.total,
  orderStatus: orders.orderStatus,
  createdAt: orders.createdAt,
  paidAt: orders.paidAt,
};

export async function getDashboard(range: RangeKey) {
  const db = getDb();
  const [sales, outcomes, topProducts, [activeProducts], transactions, recentOrders] = await Promise.all([
    getSalesSeries(range),
    getOutcomeCounts(range),
    getTopProducts(range),
    db.select({ total: count() }).from(products).where(eq(products.isActive, true)),
    db
      .select(recentColumns)
      .from(orders)
      .where(and(eq(orders.paymentStatus, "paid"), isNotNull(orders.paidAt)))
      .orderBy(desc(orders.paidAt))
      .limit(5),
    db.select(recentColumns).from(orders).orderBy(desc(orders.createdAt)).limit(5),
  ]);
  return { sales, ...outcomes, topProducts, activeProducts: activeProducts.total, transactions, recentOrders };
}

async function getCategorySales(range: RangeKey) {
  const { start, end } = periodOf(range);
  const value = sql<number>`sum(${orderItems.unitPrice}::bigint * ${orderItems.quantity})::float8`;
  const rows = await getDb()
    .select({ category: products.category, value })
    .from(orderItems)
    .innerJoin(orders, eq(orders.id, orderItems.orderId))
    .leftJoin(products, eq(products.id, orderItems.productId))
    .where(isPaidBetween(start, end))
    .groupBy(products.category)
    .orderBy(desc(value));
  const total = sumOf(rows);
  return rows.map((r) => ({
    category: r.category ? CATEGORY_LABELS[r.category] : "Deleted products",
    sales: r.value,
    percentage: total > 0 ? Math.round((r.value / total) * 100) : 0,
  }));
}

export async function getAnalytics(range: RangeKey) {
  const [sales, orderSeries, categories] = await Promise.all([
    getSalesSeries(range),
    getOrderSeries(range),
    getCategorySales(range),
  ]);
  return { sales, orders: orderSeries, categories };
}
