"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import { safeAdminRedirect } from "@/lib/auth/constants";
import { getDummyHash, verifyPassword } from "@/lib/auth/password";
import {
  attemptKeys,
  clearAccountAttempts,
  getClientIp,
  getRetryAfterSeconds,
  recordFailedAttempt,
} from "@/lib/auth/rate-limit";
import { createAdminSession, destroyCurrentSession } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { adminUsers } from "@/lib/db/schema";

export type SignInState = { error?: string; email?: string };

const signInSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  password: z.string().min(1).max(256),
  next: z.string().optional(),
});

const INVALID_CREDENTIALS = "Incorrect email or password.";

export async function signIn(_prev: SignInState, formData: FormData): Promise<SignInState> {
  const parsed = signInSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    next: formData.get("next") ?? undefined,
  });
  const typedEmail = String(formData.get("email") ?? "");
  if (!parsed.success) {
    return { error: INVALID_CREDENTIALS, email: typedEmail };
  }
  const { email, password, next } = parsed.data;

  const keys = attemptKeys(getClientIp(), email);
  const retryAfter = await getRetryAfterSeconds(keys);
  if (retryAfter > 0) {
    const minutes = Math.max(1, Math.ceil(retryAfter / 60));
    return {
      error: `Too many failed attempts. Try again in ${minutes} minute${minutes === 1 ? "" : "s"}.`,
      email,
    };
  }

  const db = getDb();
  const [admin] = await db
    .select({ id: adminUsers.id, passwordHash: adminUsers.passwordHash })
    .from(adminUsers)
    .where(eq(adminUsers.email, email))
    .limit(1);

  // Tetap jalankan verifikasi saat email tidak ada, agar waktu respons sama.
  const valid = admin
    ? await verifyPassword(password, admin.passwordHash)
    : (await verifyPassword(password, await getDummyHash()), false);

  if (!admin || !valid) {
    await recordFailedAttempt(keys);
    return { error: INVALID_CREDENTIALS, email };
  }

  await clearAccountAttempts(keys);
  await db.update(adminUsers).set({ lastLoginAt: new Date() }).where(eq(adminUsers.id, admin.id));
  await createAdminSession(admin.id);

  redirect(safeAdminRedirect(next));
}

export async function signOut(): Promise<void> {
  await destroyCurrentSession();
  redirect("/admin/sign-in");
}
