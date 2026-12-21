import { neon, Pool } from "@neondatabase/serverless";
import { drizzle as drizzleHttp } from "drizzle-orm/neon-http";
import { drizzle as drizzleWs } from "drizzle-orm/neon-serverless";
import * as schema from "./schema";

// Pabrik koneksi tanpa `server-only`, supaya bisa dipakai juga oleh skrip CLI (seed, admin:create).
// Kode aplikasi harus mengimpor dari "@/lib/db", bukan dari file ini.

function requireUrl(name: "DATABASE_URL" | "DATABASE_URL_UNPOOLED"): string {
  const url = process.env[name];
  if (!url) {
    throw new Error(`${name} belum diatur. Isi di .env.local (lihat .env.example).`);
  }
  return url;
}

/**
 * Driver HTTP: cepat untuk query tunggal, tanpa transaksi interaktif.
 * `no-store` wajib: Next.js 14 menyimpan hasil `fetch` di cache, termasuk di halaman `force-dynamic`,
 * sehingga stok dan pesanan yang tampil bisa basi sampai cache dibersihkan.
 */
export function createHttpDb(url = requireUrl("DATABASE_URL")) {
  return drizzleHttp({ client: neon(url, { fetchOptions: { cache: "no-store" } }), schema });
}

export type HttpDb = ReturnType<typeof createHttpDb>;

function createPoolDb(url: string) {
  const pool = new Pool({ connectionString: url });
  return { db: drizzleWs({ client: pool, schema }), pool };
}

export type PoolDb = ReturnType<typeof createPoolDb>["db"];
export type Tx = Parameters<Parameters<PoolDb["transaction"]>[0]>[0];

/**
 * Menjalankan `fn` di dalam satu transaksi lewat driver WebSocket.
 * Pool dibuat dan ditutup per pemanggilan, sesuai pola serverless.
 */
export async function runTransaction<T>(
  fn: (tx: Tx) => Promise<T>,
  url = requireUrl("DATABASE_URL"),
): Promise<T> {
  const { db, pool } = createPoolDb(url);
  try {
    return await db.transaction(fn);
  } finally {
    await pool.end();
  }
}
