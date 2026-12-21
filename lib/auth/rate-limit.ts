import "server-only";
import { createHash } from "node:crypto";
import { and, eq, gte, inArray, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { getDb } from "@/lib/db";
import { loginAttempts } from "@/lib/db/schema";

// Rate limit di Postgres (tanpa Redis) untuk login, pendaftaran, dan lacak pesanan. Jendela tetap 15 menit.
const WINDOW_MINUTES = 15;
const LIMITS = {
  /** Kombinasi IP + email. */
  account: 5,
  /** Satu IP, semua email (mencegah menebak banyak email dari satu sumber). */
  ip: 20,
  /** Percobaan lacak pesanan yang gagal per IP (mencegah menebak email pemilik order). */
  track: 20,
  /** Pendaftaran akun per IP. */
  register: 10,
} as const;

type Kind = keyof typeof LIMITS;
export type AttemptKey = { kind: Kind; key: string };

const windowInterval = sql.raw(`interval '${WINDOW_MINUTES} minutes'`);

/** IP klien. Di Vercel, x-forwarded-for diisi oleh platform. */
export function getClientIp(): string {
  const h = headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

function hashed(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

/** Key disimpan dalam bentuk hash, jadi email dan IP tidak tersimpan apa adanya. */
export function attemptKeys(ip: string, email: string): AttemptKey[] {
  return [
    { kind: "account", key: `account:${hashed(`${ip}|${email}`)}` },
    { kind: "ip", key: `ip:${hashed(ip)}` },
  ];
}

export function trackKeys(ip: string): AttemptKey[] {
  return [{ kind: "track", key: `track:${hashed(ip)}` }];
}

export function registerKeys(ip: string): AttemptKey[] {
  return [{ kind: "register", key: `register:${hashed(ip)}` }];
}

/** Sisa waktu blokir dalam detik, atau 0 jika boleh mencoba. */
export async function getRetryAfterSeconds(keys: AttemptKey[]): Promise<number> {
  const rows = await getDb()
    .select({
      key: loginAttempts.key,
      count: loginAttempts.count,
      retryAfter: sql<number>`ceil(extract(epoch from (${loginAttempts.windowStart} + ${windowInterval} - now())))::int`,
    })
    .from(loginAttempts)
    .where(
      and(
        inArray(
          loginAttempts.key,
          keys.map((k) => k.key),
        ),
        gte(loginAttempts.windowStart, sql`now() - ${windowInterval}`),
      ),
    );

  let retryAfter = 0;
  for (const row of rows) {
    const kind = keys.find((k) => k.key === row.key)?.kind;
    if (kind && row.count >= LIMITS[kind]) retryAfter = Math.max(retryAfter, row.retryAfter);
  }
  return retryAfter;
}

/** Catat satu percobaan gagal; jendela direset jika sudah lewat 15 menit. */
export async function recordFailedAttempt(keys: AttemptKey[]): Promise<void> {
  const expired = sql`${loginAttempts.windowStart} < now() - ${windowInterval}`;
  await getDb()
    .insert(loginAttempts)
    .values(keys.map((k) => ({ key: k.key, count: 1, windowStart: sql`now()` })))
    .onConflictDoUpdate({
      target: loginAttempts.key,
      set: {
        count: sql`case when ${expired} then 1 else ${loginAttempts.count} + 1 end`,
        windowStart: sql`case when ${expired} then now() else ${loginAttempts.windowStart} end`,
      },
    });
}

/** Login berhasil: hapus hitungan untuk kombinasi IP + email (hitungan per-IP tetap). */
export async function clearAccountAttempts(keys: AttemptKey[]): Promise<void> {
  const account = keys.find((k) => k.kind === "account");
  if (account) await getDb().delete(loginAttempts).where(eq(loginAttempts.key, account.key));
}
