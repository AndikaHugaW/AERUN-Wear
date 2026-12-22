"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { MIN_CUSTOMER_PASSWORD_LENGTH, safeCustomerRedirect } from "@/lib/auth/constants";
import { createCustomerSession, destroyCustomerSession, getCurrentCustomer } from "@/lib/auth/customer-session";
import { getDummyHash, hashPassword, verifyPassword } from "@/lib/auth/password";
import {
  attemptKeys,
  clearAccountAttempts,
  getClientIp,
  getRetryAfterSeconds,
  recordFailedAttempt,
  registerKeys,
} from "@/lib/auth/rate-limit";
import { getDb } from "@/lib/db";
import { isUniqueViolation } from "@/lib/db/errors";
import { customers, wishlistItems } from "@/lib/db/schema";
import { getT } from "@/lib/i18n/server";

export type AuthState = { error?: string; name?: string; email?: string };

const INVALID_CREDENTIALS = "Email atau password salah.";

const emailSchema = z.string().trim().toLowerCase().max(254).pipe(z.email("Format email tidak valid."));

const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(256),
});

const signUpSchema = z.object({
  name: z.string().trim().min(1, "Nama wajib diisi.").max(100, "Nama terlalu panjang."),
  email: emailSchema,
  password: z
    .string()
    .min(MIN_CUSTOMER_PASSWORD_LENGTH, `Password minimal ${MIN_CUSTOMER_PASSWORD_LENGTH} karakter.`)
    .max(256, "Password terlalu panjang."),
});

const tooManyAttempts = (seconds: number) =>
  getT()("Terlalu banyak percobaan. Coba lagi dalam {n} menit.", { n: Math.ceil(seconds / 60) });

export async function signIn(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const typed = { email: String(formData.get("email") ?? "") };
  const parsed = signInSchema.safeParse({ ...typed, password: formData.get("password") });
  if (!parsed.success) return { ...typed, error: INVALID_CREDENTIALS };
  const { email, password } = parsed.data;

  // Awalan "customer:" memisahkan hitungan ini dari login admin dengan email yang sama.
  const keys = attemptKeys(getClientIp(), `customer:${email}`);
  const retryAfter = await getRetryAfterSeconds(keys);
  if (retryAfter > 0) return { ...typed, error: tooManyAttempts(retryAfter) };

  const [customer] = await getDb()
    .select({ id: customers.id, passwordHash: customers.passwordHash })
    .from(customers)
    .where(eq(customers.email, email))
    .limit(1);

  // Tetap jalankan verifikasi saat email tidak ada, agar waktu respons sama.
  const valid = await verifyPassword(password, customer?.passwordHash ?? (await getDummyHash()));
  if (!customer || !valid) {
    await recordFailedAttempt(keys);
    return { ...typed, error: INVALID_CREDENTIALS };
  }

  await clearAccountAttempts(keys);
  await createCustomerSession(customer.id);
  revalidatePath("/", "layout");
  redirect(safeCustomerRedirect(formData.get("next")));
}

export async function signUp(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const typed = { name: String(formData.get("name") ?? ""), email: String(formData.get("email") ?? "") };
  const parsed = signUpSchema.safeParse({ ...typed, password: formData.get("password") });
  if (!parsed.success) return { ...typed, error: parsed.error.issues[0]?.message };
  const { name, email, password } = parsed.data;

  const keys = registerKeys(getClientIp());
  const retryAfter = await getRetryAfterSeconds(keys);
  if (retryAfter > 0) return { ...typed, error: tooManyAttempts(retryAfter) };
  await recordFailedAttempt(keys);

  let customerId: string;
  try {
    const [customer] = await getDb()
      .insert(customers)
      .values({ name, email, passwordHash: await hashPassword(password) })
      .returning({ id: customers.id });
    customerId = customer.id;
  } catch (error) {
    if (isUniqueViolation(error, "customers_email")) {
      return { ...typed, error: "Email ini sudah terdaftar. Silakan masuk." };
    }
    throw error;
  }

  await createCustomerSession(customerId);
  revalidatePath("/", "layout");
  redirect(safeCustomerRedirect(formData.get("next")));
}

export async function signOut(): Promise<void> {
  await destroyCustomerSession();
  revalidatePath("/", "layout");
  redirect("/");
}

/** Menyimpan atau menghapus produk dari wishlist. Mengembalikan false jika belum login. */
export async function setWishlist(productId: string, saved: boolean): Promise<boolean> {
  const customer = await getCurrentCustomer();
  if (!customer) return false;

  const id = z.uuid().parse(productId);
  if (saved) {
    await getDb().insert(wishlistItems).values({ customerId: customer.id, productId: id }).onConflictDoNothing();
  } else {
    await getDb()
      .delete(wishlistItems)
      .where(and(eq(wishlistItems.customerId, customer.id), eq(wishlistItems.productId, id)));
  }
  // Layout ikut disegarkan supaya jumlah di navbar sesuai.
  revalidatePath("/", "layout");
  return true;
}
