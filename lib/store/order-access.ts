import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

// Akses halaman order lewat kode order + email (Lacak Pesanan), tanpa login.
// Token = SHA-256(id order + email). ID order (UUID acak) tidak pernah ditampilkan ke publik,
// jadi token tidak bisa dibuat hanya dari kode order + tebakan email.

const COOKIE = "aerun_orders";
const MAX_ORDERS = 20;
const MAX_AGE_SECONDS = 90 * 24 * 60 * 60;

function tokenFor(orderId: string, email: string): string {
  return createHash("sha256").update(`${orderId}:${email.toLowerCase()}`).digest("base64url").slice(0, 32);
}

function readGrants(): Record<string, string> {
  try {
    const raw = cookies().get(COOKIE)?.value;
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

/** Simpan izin melihat order ini di browser. Hanya dari Server Action / route handler. */
export function grantOrderAccess(code: string, orderId: string, email: string): void {
  const grants = readGrants();
  delete grants[code];
  const entries = [...Object.entries(grants), [code, tokenFor(orderId, email)] as const].slice(-MAX_ORDERS);
  cookies().set(COOKIE, JSON.stringify(Object.fromEntries(entries)), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

export function hasOrderAccess(code: string, orderId: string, email: string): boolean {
  const given = readGrants()[code];
  if (typeof given !== "string") return false;
  const expected = tokenFor(orderId, email);
  return given.length === expected.length && timingSafeEqual(Buffer.from(given), Buffer.from(expected));
}
