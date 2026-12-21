/**
 * Seed 20 produk awal AERUN (nama dan harga masih contoh; deskripsi dan foto diisi lewat admin).
 * Jalankan: npm run db:seed
 *
 * Idempoten: produk yang slug-nya sudah ada dilewati, jadi aman dijalankan ulang.
 * Skrip ini tidak pernah menghapus atau menimpa data.
 */
import { count, eq } from "drizzle-orm";
import { createHttpDb } from "../lib/db/create";
import { categories, products, productVariants } from "../lib/db/schema";
import { loadLocalEnv } from "./load-env";

loadLocalEnv();

/** Slug di tabel categories (diisi oleh migrasi 0004). */
type Category = "jersey" | "jaket" | "shorts" | "long-pants" | "socks";
type Gender = "men" | "women" | "unisex";

interface SeedProduct {
  name: string;
  slug: string;
  category: Category;
  gender: Gender;
  price: number;
  colors: string[];
  isFeatured?: boolean;
}

const PRE_ORDER_ESTIMATE = "Estimasi kirim 4–6 minggu setelah pembayaran";
const APPAREL_SIZES = ["S", "M", "L", "XL"];
const SOCK_SIZES = ["S (35–38)", "M (39–42)", "L (43–46)"];
const READY_STOCK_PER_VARIANT = 10;

const SEED_PRODUCTS: SeedProduct[] = [
  // Jersey (ready)
  { name: "Velocity Race Jersey", slug: "velocity-race-jersey", category: "jersey", gender: "unisex", price: 289000, colors: ["Black", "Volt"], isFeatured: true },
  { name: "Tempo Training Jersey", slug: "tempo-training-jersey", category: "jersey", gender: "unisex", price: 249000, colors: ["Navy", "White"] },
  { name: "Stride Long Sleeve Jersey", slug: "stride-long-sleeve-jersey", category: "jersey", gender: "unisex", price: 319000, colors: ["Black"] },
  { name: "Pacer Singlet", slug: "pacer-singlet", category: "jersey", gender: "men", price: 229000, colors: ["Black", "Red"] },
  { name: "Night Run Reflective Jersey", slug: "night-run-reflective-jersey", category: "jersey", gender: "unisex", price: 299000, colors: ["Black"], isFeatured: true },
  { name: "Velocity Crop Jersey", slug: "velocity-crop-jersey", category: "jersey", gender: "women", price: 269000, colors: ["Black", "Lilac"] },
  // Jaket (pre-order)
  { name: "Windbreaker Shell Jacket", slug: "windbreaker-shell-jacket", category: "jaket", gender: "unisex", price: 549000, colors: ["Black", "Olive"], isFeatured: true },
  { name: "Storm Packable Rain Jacket", slug: "storm-packable-rain-jacket", category: "jaket", gender: "unisex", price: 649000, colors: ["Black"] },
  { name: "Night Run Reflective Jacket", slug: "night-run-reflective-jacket", category: "jaket", gender: "unisex", price: 599000, colors: ["Black"] },
  { name: "Street Track Jacket", slug: "street-track-jacket", category: "jaket", gender: "unisex", price: 499000, colors: ["Black", "Cream"], isFeatured: true },
  { name: "Thermal Hooded Running Jacket", slug: "thermal-hooded-running-jacket", category: "jaket", gender: "unisex", price: 699000, colors: ["Charcoal"] },
  // Celana (ready)
  { name: "Split Race Shorts", slug: "split-race-shorts", category: "shorts", gender: "men", price: 199000, colors: ["Black"] },
  { name: "2-in-1 Trail Shorts", slug: "2-in-1-trail-shorts", category: "shorts", gender: "unisex", price: 239000, colors: ["Black", "Olive"] },
  { name: "Tempo Running Tights", slug: "tempo-running-tights", category: "long-pants", gender: "unisex", price: 279000, colors: ["Black"] },
  { name: "Street Jogger Pants", slug: "street-jogger-pants", category: "long-pants", gender: "unisex", price: 349000, colors: ["Black", "Grey"], isFeatured: true },
  { name: "Run Shorts", slug: "run-shorts-women", category: "shorts", gender: "women", price: 209000, colors: ["Black", "Lilac"] },
  // Kaos kaki (ready)
  { name: "Crew Running Socks", slug: "crew-running-socks", category: "socks", gender: "unisex", price: 69000, colors: ["White", "Black"] },
  { name: "No-Show Race Socks", slug: "no-show-race-socks", category: "socks", gender: "unisex", price: 59000, colors: ["White", "Black"] },
  { name: "Compression Socks", slug: "compression-socks", category: "socks", gender: "unisex", price: 129000, colors: ["Black"] },
  { name: "Trail Wool Socks", slug: "trail-wool-socks", category: "socks", gender: "unisex", price: 99000, colors: ["Grey"] },
];

const CATEGORY_SKU_CODES: Record<Category, string> = {
  jersey: "JRS",
  jaket: "JKT",
  // Dulu satu kategori "pants"; kode tetap PNT supaya SKU yang sudah ada tidak berubah.
  shorts: "PNT",
  "long-pants": "PNT",
  socks: "SCK",
};

/** SKU stabil dari posisi produk di daftar seed, mis. AER-JKT02-M-BLA. */
function skuFor(item: SeedProduct, index: number, size: string, color: string): string {
  const productCode = `${CATEGORY_SKU_CODES[item.category]}${String(index + 1).padStart(2, "0")}`;
  const sizeCode = size.split(" ")[0];
  const colorCode = color.replace(/\s+/g, "").slice(0, 3).toUpperCase();
  return `AER-${productCode}-${sizeCode}-${colorCode}`;
}

async function main() {
  const db = createHttpDb();
  const categoryIds = new Map(
    (await db.select({ id: categories.id, slug: categories.slug }).from(categories)).map((c) => [c.slug, c.id]),
  );
  let created = 0;
  let skipped = 0;

  for (let index = 0; index < SEED_PRODUCTS.length; index++) {
    const item = SEED_PRODUCTS[index];
    const isPreOrder = item.category === "jaket";
    const categoryId = categoryIds.get(item.category);
    if (!categoryId) throw new Error(`Kategori "${item.category}" belum ada. Jalankan npm run db:migrate dulu.`);

    const inserted = await db
      .insert(products)
      .values({
        name: item.name,
        slug: item.slug,
        categoryId,
        gender: item.gender,
        price: item.price,
        availability: isPreOrder ? "pre_order" : "ready",
        preOrderEstimate: isPreOrder ? PRE_ORDER_ESTIMATE : null,
        isFeatured: item.isFeatured ?? false,
      })
      .onConflictDoNothing({ target: products.slug })
      .returning({ id: products.id });

    if (inserted.length === 0) {
      skipped++;
      continue;
    }

    const productId = inserted[0].id;
    const sizes = item.category === "socks" ? SOCK_SIZES : APPAREL_SIZES;

    await db
      .insert(productVariants)
      .values(
        item.colors.flatMap((color) =>
          sizes.map((size) => ({
            productId,
            size,
            color,
            sku: skuFor(item, index, size, color),
            // Pre-order tidak memakai stok.
            stock: isPreOrder ? 0 : READY_STOCK_PER_VARIANT,
          })),
        ),
      )
      .onConflictDoNothing({ target: productVariants.sku });

    created++;
  }

  const [{ total }] = await db
    .select({ total: count() })
    .from(products)
    .where(eq(products.isActive, true));

  console.log(`Seed selesai: ${created} produk dibuat, ${skipped} dilewati (sudah ada).`);
  console.log(`Total produk aktif di database: ${total}.`);
}

main().catch((error: unknown) => {
  console.error("Seed gagal:", error instanceof Error ? error.message : error);
  process.exit(1);
});
