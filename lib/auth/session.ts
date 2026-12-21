import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt, lt } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getDb } from "@/lib/db";
import { adminSessions, adminUsers } from "@/lib/db/schema";
import { ADMIN_SESSION_COOKIE, ADMIN_SESSION_TTL_MS, ADMIN_SIGN_IN_PATH } from "./constants";

export interface CurrentAdmin {
  id: string;
  email: string;
  name: string;
}

/** Hanya hash token yang disimpan; token asli hanya ada di cookie browser. */
export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** Membuat sesi baru dan memasang cookie. Hanya bisa dipanggil dari Server Action / route handler. */
export async function createAdminSession(adminId: string): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + ADMIN_SESSION_TTL_MS);
  const db = getDb();

  // Bersihkan sesi kedaluwarsa milik admin ini sekalian.
  await db
    .delete(adminSessions)
    .where(and(eq(adminSessions.adminId, adminId), lt(adminSessions.expiresAt, new Date())));
  await db.insert(adminSessions).values({ id: hashToken(token), adminId, expiresAt });

  cookies().set(ADMIN_SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

/** Admin yang sedang login, atau null. Di-cache per request. */
export const getCurrentAdmin = cache(async (): Promise<CurrentAdmin | null> => {
  const token = cookies().get(ADMIN_SESSION_COOKIE)?.value;
  if (!token) return null;

  const [row] = await getDb()
    .select({ id: adminUsers.id, email: adminUsers.email, name: adminUsers.name })
    .from(adminSessions)
    .innerJoin(adminUsers, eq(adminSessions.adminId, adminUsers.id))
    .where(and(eq(adminSessions.id, hashToken(token)), gt(adminSessions.expiresAt, new Date())))
    .limit(1);

  return row ?? null;
});

/** Untuk halaman & Server Action admin: redirect ke halaman login jika belum login. */
export async function requireAdmin(): Promise<CurrentAdmin> {
  const admin = await getCurrentAdmin();
  if (!admin) redirect(ADMIN_SIGN_IN_PATH);
  return admin;
}

/** Menghapus sesi saat ini (logout). */
export async function destroyCurrentSession(): Promise<void> {
  const token = cookies().get(ADMIN_SESSION_COOKIE)?.value;
  if (token) {
    await getDb().delete(adminSessions).where(eq(adminSessions.id, hashToken(token)));
  }
  cookies().delete(ADMIN_SESSION_COOKIE);
}
