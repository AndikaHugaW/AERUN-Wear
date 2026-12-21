/**
 * Pemeriksaan sebelum db:migrate / db:seed.
 * drizzle-kit keluar dengan exit 1 tanpa pesan jika endpoint hanya-baca, jadi dicek di sini dulu.
 * Hanya menjalankan query baca. Tidak mencetak connection string.
 */
import { neon } from "@neondatabase/serverless";
import { loadLocalEnv } from "./load-env";

loadLocalEnv();

async function main() {
  for (const name of ["DATABASE_URL", "DATABASE_URL_UNPOOLED"] as const) {
    const url = process.env[name];
    if (!url) throw new Error(`${name} belum diatur di .env.local.`);

    const host = new URL(url).hostname;
    const [row] = (await neon(url)`
      select pg_is_in_recovery() as replica,
             current_setting('transaction_read_only') = 'on' as read_only
    `) as { replica: boolean; read_only: boolean }[];

    if (row.replica || row.read_only) {
      throw new Error(
        `${name} (${host}) adalah endpoint hanya-baca (read replica). ` +
          "Pakai connection string compute Primary/Read-write di Neon.",
      );
    }
    console.log(`✓ ${name}: ${host} (read-write)`);
  }
}

main().catch((error: unknown) => {
  console.error("Preflight gagal:", error instanceof Error ? error.message : error);
  process.exit(1);
});
