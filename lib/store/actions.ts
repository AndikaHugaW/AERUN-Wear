"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { getCurrentCustomer } from "@/lib/auth/customer-session";
import {
  getClientIp,
  getRetryAfterSeconds,
  recordFailedAttempt,
  trackKeys,
} from "@/lib/auth/rate-limit";
import { getT } from "@/lib/i18n/server";
import { resolveCart, type CartSummary } from "./cart";
import { grantOrderAccess } from "./order-access";
import { CheckoutError, createOrder, getOrderByCode } from "./orders";
import {
  cartItemsSchema,
  checkoutSchema,
  fieldErrorsFrom,
  type CheckoutInput,
  type FieldErrors,
} from "./validation";

/** Ringkasan keranjang dari database. Data browser hanya berisi variantId + jumlah. */
export async function getCartSummary(items: unknown, discountCode?: string): Promise<CartSummary> {
  const parsed = cartItemsSchema.safeParse(items);
  const code = typeof discountCode === "string" ? discountCode.slice(0, 50) : undefined;
  return resolveCart(parsed.success ? parsed.data : [], code);
}

export type PlaceOrderResult =
  | { ok: true; code: string }
  | { ok: false; errors: FieldErrors };

export async function placeOrder(input: CheckoutInput): Promise<PlaceOrderResult> {
  const customer = await getCurrentCustomer();
  if (!customer) {
    return { ok: false, errors: { form: "Sesi kamu sudah berakhir. Masuk lagi untuk melanjutkan checkout." } };
  }

  const parsed = checkoutSchema.safeParse(input);
  if (!parsed.success) return { ok: false, errors: fieldErrorsFrom(parsed.error) };

  try {
    const { code, orderId } = await createOrder(parsed.data, customer.id);
    grantOrderAccess(code, orderId, parsed.data.customerEmail);
    return { ok: true, code };
  } catch (error) {
    if (error instanceof CheckoutError) return { ok: false, errors: { form: error.message } };
    console.error("placeOrder failed:", error);
    return { ok: false, errors: { form: "Terjadi kesalahan saat membuat pesanan. Silakan coba lagi." } };
  }
}

export type LookupState = { error?: string; code?: string; email?: string };

const lookupSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{3}-\d{6}-[A-Z0-9]{4}$/, "Format kode order: AER-YYMMDD-XXXX."),
  email: z.string().trim().toLowerCase().pipe(z.email("Format email tidak valid.")),
});

/** Lacak pesanan: wajib kode order + email yang dipakai saat checkout. */
export async function lookupOrder(_prev: LookupState, formData: FormData): Promise<LookupState> {
  const typed = { code: String(formData.get("code") ?? ""), email: String(formData.get("email") ?? "") };
  const parsed = lookupSchema.safeParse(typed);
  if (!parsed.success) return { ...typed, error: parsed.error.issues[0]?.message };

  const keys = trackKeys(getClientIp());
  const retryAfter = await getRetryAfterSeconds(keys);
  if (retryAfter > 0) {
    const error = getT()("Terlalu banyak percobaan. Coba lagi dalam {n} menit.", { n: Math.ceil(retryAfter / 60) });
    return { ...typed, error };
  }

  const found = await getOrderByCode(parsed.data.code);
  if (!found || found.order.customerEmail !== parsed.data.email) {
    await recordFailedAttempt(keys);
    return { ...typed, error: "Kode order atau email tidak cocok." };
  }

  grantOrderAccess(found.order.code, found.order.id, found.order.customerEmail);
  redirect(`/order/${found.order.code}`);
}
