import "server-only";
import { randomBytes } from "node:crypto";
import { and, eq, gt, lt } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getDb } from "@/lib/db";
import { customers, customerSessions } from "@/lib/db/schema";
import { CUSTOMER_SESSION_COOKIE, CUSTOMER_SESSION_TTL_MS, authHref } from "./constants";
import { hashToken } from "./session";

export interface CurrentCustomer {
  id: string;
  email: string;
  name: string;
}

/** Membuat sesi baru dan memasang cookie. Hanya bisa dipanggil dari Server Action / route handler. */
export async function createCustomerSession(customerId: string): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + CUSTOMER_SESSION_TTL_MS);
  const db = getDb();

  // Bersihkan sesi kedaluwarsa milik pelanggan ini sekalian.
  await db
    .delete(customerSessions)
    .where(and(eq(customerSessions.customerId, customerId), lt(customerSessions.expiresAt, new Date())));
  await db.insert(customerSessions).values({ id: hashToken(token), customerId, expiresAt });

  cookies().set(CUSTOMER_SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

/** Pelanggan yang sedang login, atau null. Dibaca sekali per request. */
export const getCurrentCustomer = cache(async (): Promise<CurrentCustomer | null> => {
  const token = cookies().get(CUSTOMER_SESSION_COOKIE)?.value;
  if (!token) return null;

  const [row] = await getDb()
    .select({ id: customers.id, email: customers.email, name: customers.name })
    .from(customerSessions)
    .innerJoin(customers, eq(customerSessions.customerId, customers.id))
    .where(and(eq(customerSessions.id, hashToken(token)), gt(customerSessions.expiresAt, new Date())))
    .limit(1);

  return row ?? null;
});

/** Untuk halaman yang wajib login: buka modal masuk di beranda, lalu kembali ke `next`. */
export async function requireCustomer(next: string): Promise<CurrentCustomer> {
  const customer = await getCurrentCustomer();
  if (!customer) redirect(authHref(next, "sign-in", "/"));
  return customer;
}

/** Menghapus sesi saat ini (logout). */
export async function destroyCustomerSession(): Promise<void> {
  const token = cookies().get(CUSTOMER_SESSION_COOKIE)?.value;
  if (token) {
    await getDb().delete(customerSessions).where(eq(customerSessions.id, hashToken(token)));
  }
  cookies().delete(CUSTOMER_SESSION_COOKIE);
}
