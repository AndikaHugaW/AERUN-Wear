/**
 * Mengompres foto PNG lama di bucket product-images ke WebP, dengan aturan yang sama seperti unggahan di admin.
 *
 *   npm run images:compress              Hanya menampilkan daftar foto. Tidak mengunduh atau mengubah apa pun.
 *   npm run images:compress -- --apply   Mengunggah versi WebP dengan nama baru, lalu mengganti URL di database.
 *
 * Foto asli tidak dihapus dari bucket, dan salinannya disimpan di ../aerun-foto-asli. Aman diulang: foto yang URL-nya sudah diganti tidak diproses lagi.
 * Tutup form produk di admin selama skrip berjalan, karena menyimpannya mengembalikan URL lama.
 */
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { eq, like } from "drizzle-orm";
import { getMetadata, processBuffer } from "next/dist/server/lib/squoosh/main";
import { IMAGE_MAX_SIDE, IMAGE_QUALITY } from "../lib/config";
import { createHttpDb } from "../lib/db/create";
import { blogPosts, orderItems, productImages } from "../lib/db/schema";
import { loadLocalEnv } from "./load-env";

loadLocalEnv();

const BUCKET = "product-images";
const BACKUP_DIR = "../aerun-foto-asli";

async function toWebp(original: Buffer): Promise<Buffer> {
  const { width, height } = await getMetadata(original);
  const longSide = width >= height ? { width: IMAGE_MAX_SIDE } : { height: IMAGE_MAX_SIDE };
  return processBuffer(original, [{ type: "resize", ...longSide }], "webp", IMAGE_QUALITY * 100);
}

const kb = (bytes: number) => `${Math.round(bytes / 1024)} KB`;

async function main() {
  const endpoint = process.env.AWS_ENDPOINT_URL_S3;
  if (!endpoint) throw new Error("AWS_ENDPOINT_URL_S3 belum diatur di .env.local.");
  const prefix = `${endpoint}/${BUCKET}/`;
  const oldPhotos = `${prefix}%.png`;

  const db = createHttpDb();
  const rows = await Promise.all([
    db.select({ url: productImages.url }).from(productImages).where(like(productImages.url, oldPhotos)),
    db.select({ url: orderItems.imageUrl }).from(orderItems).where(like(orderItems.imageUrl, oldPhotos)),
    db.select({ url: blogPosts.coverImageUrl }).from(blogPosts).where(like(blogPosts.coverImageUrl, oldPhotos)),
  ]);
  const urls = [...new Set(rows.flat().map((row) => row.url!))];

  console.log(`Database: ${new URL(process.env.DATABASE_URL!).hostname}`);
  console.log(`Bucket: ${prefix}`);
  console.log(`${urls.length} foto PNG ditemukan.`);
  if (!process.argv.includes("--apply")) {
    urls.forEach((url) => console.log(`  ${url.slice(prefix.length)}`));
    console.log("Belum ada yang diubah. Tambahkan -- --apply untuk mengompres.");
    return;
  }

  const client = new S3Client({ endpoint, forcePathStyle: true, requestChecksumCalculation: "WHEN_REQUIRED" });
  await mkdir(BACKUP_DIR, { recursive: true });
  for (const url of urls) {
    const name = url.slice(prefix.length);
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${name} gagal diunduh (HTTP ${response.status}).`);
    const original = Buffer.from(await response.arrayBuffer());
    await writeFile(`${BACKUP_DIR}/${name}`, original);
    const webp = await toWebp(original);
    if (webp.length >= original.length) {
      console.log(`- ${name}: dilewati, hasilnya tidak lebih kecil`);
      continue;
    }

    const key = `${randomUUID()}.webp`;
    const newUrl = prefix + key;
    await client.send(new PutObjectCommand({ Bucket: BUCKET, Key: key, Body: webp, ContentType: "image/webp" }));
    await db.batch([
      db.update(productImages).set({ url: newUrl, storageKey: key }).where(eq(productImages.url, url)),
      db.update(orderItems).set({ imageUrl: newUrl }).where(eq(orderItems.imageUrl, url)),
      db.update(blogPosts).set({ coverImageUrl: newUrl }).where(eq(blogPosts.coverImageUrl, url)),
    ]);
    console.log(`✓ ${name} → ${key} (${kb(original.length)} → ${kb(webp.length)})`);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error: unknown) => {
    console.error("Gagal:", error instanceof Error ? error.message : error);
    process.exit(1);
  });
