import "server-only";
import { createHttpDb, runTransaction, type HttpDb, type Tx } from "./create";

// Koneksi database untuk kode server (Server Components, Server Actions, route handlers).
// `server-only` membuat build gagal jika modul ini terimpor ke kode browser.

let cached: HttpDb | undefined;

/** Koneksi dibuat saat pertama dipakai, supaya build tidak butuh DATABASE_URL. */
export function getDb(): HttpDb {
  cached ??= createHttpDb();
  return cached;
}

export { runTransaction };
export type { Tx };
export * as schema from "./schema";
