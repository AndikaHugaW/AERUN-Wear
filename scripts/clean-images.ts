/**
 * Menghapus file di bucket product-images yang tidak dipakai produk, pesanan, maupun blog.
 *
 *   npm run images:clean              Hanya menampilkan daftar file. Tidak menghapus apa pun.
 *   npm run images:clean -- --apply   Menghapus file di daftar itu secara permanen.
 *
 * File yang berumur kurang dari 24 jam dilewati, karena bisa jadi baru diunggah dari form yang belum disimpan.
 */
import { DeleteObjectCommand, paginateListObjectsV2, S3Client } from "@aws-sdk/client-s3";
import { createHttpDb } from "../lib/db/create";
import { blogPosts, orderItems, productImages } from "../lib/db/schema";
import { loadLocalEnv } from "./load-env";

loadLocalEnv();

const BUCKET = "product-images";
const MIN_AGE_MS = 24 * 60 * 60 * 1000;

async function main() {
  const endpoint = process.env.AWS_ENDPOINT_URL_S3;
  if (!endpoint) throw new Error("AWS_ENDPOINT_URL_S3 belum diatur di .env.local.");
  const prefix = `${endpoint}/${BUCKET}/`;
  const client = new S3Client({ endpoint, forcePathStyle: true });

  // Daftar bucket diambil sebelum database, supaya foto yang baru disimpan tidak dianggap tak terpakai.
  const oldFiles: { key: string; size: number }[] = [];
  let total = 0;
  for await (const page of paginateListObjectsV2({ client }, { Bucket: BUCKET })) {
    for (const file of page.Contents ?? []) {
      total++;
      if (Date.now() - file.LastModified!.getTime() >= MIN_AGE_MS) oldFiles.push({ key: file.Key!, size: file.Size! });
    }
  }

  const db = createHttpDb();
  const rows = await Promise.all([
    db.select({ url: productImages.url, key: productImages.storageKey }).from(productImages),
    db.select({ url: orderItems.imageUrl }).from(orderItems),
    db.select({ url: blogPosts.coverImageUrl, content: blogPosts.content }).from(blogPosts),
  ]);
  const used = JSON.stringify(rows);
  if (!used.includes(prefix)) throw new Error("Database tidak memakai bucket ini sama sekali. Periksa .env.local.");
  const unused = oldFiles.filter((file) => !used.includes(file.key));

  console.log(`Database: ${new URL(process.env.DATABASE_URL!).hostname}`);
  console.log(`Bucket: ${prefix}`);
  console.log(`${total} file di bucket, ${total - oldFiles.length} dilewati karena berumur kurang dari 24 jam.`);
  const mb = unused.reduce((sum, file) => sum + file.size, 0) / 1024 / 1024;
  console.log(`${unused.length} file tidak dipakai (${mb.toFixed(1)} MB).`);
  if (!process.argv.includes("--apply")) {
    unused.forEach((file) => console.log(`  ${file.key}`));
    console.log("Belum ada yang dihapus. Tambahkan -- --apply untuk menghapus.");
    return;
  }

  for (const { key } of unused) {
    await client.send(new DeleteObjectCommand({ Bucket: BUCKET, Key: key }));
    console.log(`✓ ${key} dihapus`);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error: unknown) => {
    console.error("Gagal:", error instanceof Error ? error.message : error);
    process.exit(1);
  });
