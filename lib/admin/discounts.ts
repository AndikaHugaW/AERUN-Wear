import "server-only";
import { desc, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { isUniqueViolation } from "@/lib/db/errors";
import { discounts, type Discount } from "@/lib/db/schema";
import { wibDayEnd, wibDayStart } from "./dates";
import { AdminError } from "./result";
import type { DiscountData } from "./validation";

export type DiscountStatus = "active" | "scheduled" | "expired" | "inactive";

export function discountStatus(d: Discount, now = new Date()): DiscountStatus {
  if (!d.isActive) return "inactive";
  if (now > d.endsAt) return "expired";
  return now < d.startsAt ? "scheduled" : "active";
}

export async function listDiscounts(): Promise<Discount[]> {
  return getDb().select().from(discounts).orderBy(desc(discounts.createdAt));
}

export async function saveDiscount(id: string | null, data: DiscountData): Promise<void> {
  const { startDate, endDate, ...rest } = data;
  const values = {
    ...rest,
    maxDiscount: data.type === "percentage" ? data.maxDiscount : null,
    startsAt: wibDayStart(startDate),
    endsAt: wibDayEnd(endDate),
  };
  const db = getDb();
  try {
    if (!id) {
      await db.insert(discounts).values(values);
      return;
    }
    const updated = await db
      .update(discounts)
      .set(values)
      .where(eq(discounts.id, id))
      .returning({ id: discounts.id });
    if (updated.length === 0) throw new AdminError("Discount not found. It may have been deleted.");
  } catch (error) {
    if (isUniqueViolation(error, "discounts_code")) {
      throw new AdminError("Discount code already exists. Please use a different code.");
    }
    throw error;
  }
}

/** Pesanan lama tetap menyimpan kode dan nominal potongannya. */
export async function deleteDiscount(id: string): Promise<void> {
  await getDb().delete(discounts).where(eq(discounts.id, id));
}
