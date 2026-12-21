import { sql, type SQL } from "drizzle-orm";

/**
 * Bungkus subquery berkorelasi yang dipakai sebagai kolom `select`.
 *
 * Tanpa ini, Drizzle membuang nama tabel pada query tanpa join: `anak.produk_id = produk.id`
 * menjadi `produk_id = id`, yang membandingkan tabel anak dengan dirinya sendiri dan selalu kosong.
 */
export const correlated = <T>(subquery: SQL<T>): SQL<T> => sql<T>`${subquery}`;
