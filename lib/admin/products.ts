import "server-only";
import { and, asc, desc, eq, ilike, inArray, like, ne, notInArray, sql } from "drizzle-orm";
import { getDb, runTransaction, type Tx } from "@/lib/db";
import { correlated } from "@/lib/db/correlated";
import { isForeignKeyViolation, isUniqueViolation } from "@/lib/db/errors";
import {
  categories,
  productImages,
  products,
  productStyles,
  productVariants,
  type Product,
  type ProductImage,
  type ProductVariant,
} from "@/lib/db/schema";
import { compareVariants } from "@/lib/store/catalog";
import { storageKeyFromUrl } from "./images";
import { AdminError } from "./result";
import { slugify, type ProductData } from "./validation";

export interface AdminProductFilters {
  q?: string;
  /** Slug kategori. */
  category?: string;
  status?: Product["status"];
}

export async function listAdminProducts({ q, category, status }: AdminProductFilters) {
  return getDb()
    .select({
      id: products.id,
      name: products.name,
      categoryName: categories.name,
      price: products.price,
      availability: products.availability,
      status: products.status,
      imageUrl: correlated(sql<string | null>`(
        select ${productImages.url} from ${productImages}
        where ${productImages.productId} = ${products.id}
        order by ${productImages.sortOrder}, ${productImages.createdAt} limit 1
      )`),
      totalStock: correlated(sql<number>`(
        select coalesce(sum(${productVariants.stock}), 0)::int from ${productVariants}
        where ${productVariants.productId} = ${products.id}
      )`),
    })
    .from(products)
    .innerJoin(categories, eq(categories.id, products.categoryId))
    .where(
      and(
        q ? ilike(products.name, `%${q.replace(/[%_\\]/g, "\\$&")}%`) : undefined,
        category ? eq(categories.slug, category) : undefined,
        status ? eq(products.status, status) : undefined,
      ),
    )
    .orderBy(desc(products.createdAt), asc(products.name));
}

export interface AdminProduct {
  product: Product;
  variants: ProductVariant[];
  images: ProductImage[];
  styleIds: string[];
}

export async function getAdminProduct(id: string): Promise<AdminProduct | null> {
  const db = getDb();
  const [[product], variants, images, styleRows] = await Promise.all([
    db.select().from(products).where(eq(products.id, id)).limit(1),
    db.select().from(productVariants).where(eq(productVariants.productId, id)).orderBy(asc(productVariants.sku)),
    db
      .select()
      .from(productImages)
      .where(eq(productImages.productId, id))
      .orderBy(asc(productImages.sortOrder), asc(productImages.createdAt)),
    db.select({ styleId: productStyles.styleId }).from(productStyles).where(eq(productStyles.productId, id)),
  ]);
  return product
    ? { product, variants: variants.sort(compareVariants), images, styleIds: styleRows.map((r) => r.styleId) }
    : null;
}

/**
 * SKU otomatis. Diberi akhiran -2, -3, dan seterusnya kalau sudah dipakai, misalnya oleh varian yang warnanya diganti:
 * SKU lamanya tidak ikut berubah.
 */
async function freeSku(tx: Tx, slug: string, size: string, color: string, variantId?: string): Promise<string> {
  // Slug dipotong dari depan supaya ukuran, warna, dan akhiran slug tidak ikut terpotong.
  const base = `AER-${slugify(`${slug.slice(-40)}-${size}-${color}`)}`.toUpperCase().slice(0, 76);
  const rows = await tx
    .select({ sku: productVariants.sku })
    .from(productVariants)
    .where(and(like(productVariants.sku, `${base}%`), variantId ? ne(productVariants.id, variantId) : undefined));
  const taken = new Set(rows.map((row) => row.sku));
  let sku = base;
  for (let n = 2; taken.has(sku); n++) sku = `${base}-${n}`;
  return sku;
}

/** Slug dari nama produk; kalau sudah dipakai produk lain diberi akhiran -2, -3, dan seterusnya. */
async function freeSlug(tx: Tx, name: string, id: string | null): Promise<string> {
  const base = slugify(name);
  if (!base) throw new AdminError("Enter a slug: it cannot be generated from this name.");
  const rows = await tx
    .select({ slug: products.slug })
    .from(products)
    .where(and(like(products.slug, `${base}%`), id ? ne(products.id, id) : undefined));
  const taken = new Set(rows.map((row) => row.slug));
  let slug = base;
  for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
  return slug;
}

/** Membuat (id null) atau memperbarui produk beserta varian dan gambarnya. */
export async function saveProductTx(tx: Tx, id: string | null, data: ProductData): Promise<string> {
  const slug = data.slug || (await freeSlug(tx, data.name, id));

  if (data.images.some((url) => url.startsWith("https://") && !storageKeyFromUrl(url))) {
    throw new AdminError("Images from other websites are not supported. Upload the file instead.");
  }

  const isPreOrder = data.availability === "pre_order";
  const values = {
    name: data.name,
    nameEn: data.nameEn,
    slug,
    description: data.description,
    descriptionEn: data.descriptionEn,
    categoryId: data.categoryId,
    gender: data.gender,
    price: data.price,
    compareAtPrice: data.compareAtPrice,
    availability: data.availability,
    preOrderEstimate: isPreOrder ? data.preOrderEstimate : null,
    preOrderTerms: isPreOrder ? data.preOrderTerms : null,
    status: data.status,
    isActive: data.status === "active",
    isFeatured: data.isFeatured,
  };

  const [saved] = id
    ? await tx.update(products).set(values).where(eq(products.id, id)).returning({ id: products.id })
    : await tx.insert(products).values(values).returning({ id: products.id });
  if (!saved) throw new AdminError("Product not found. It may have been removed.");
  const productId = saved.id;

  const keptIds = data.variants.flatMap((v) => (v.id ? [v.id] : []));
  await tx
    .delete(productVariants)
    .where(
      and(
        eq(productVariants.productId, productId),
        keptIds.length ? notInArray(productVariants.id, keptIds) : undefined,
      ),
    );

  // Warna dikosongkan sementara dengan id varian, supaya menukar warna (Black jadi White dan sebaliknya) tidak
  // melanggar keunikan ukuran + warna di tengah jalan.
  if (keptIds.length) {
    await tx
      .update(productVariants)
      .set({ color: sql`${productVariants.id}::text` })
      .where(and(eq(productVariants.productId, productId), inArray(productVariants.id, keptIds)));
  }

  for (const v of data.variants) {
    const sku = v.sku || (await freeSku(tx, slug, v.size, v.color, v.id));
    if (!v.id) {
      await tx.insert(productVariants).values({ productId, size: v.size, color: v.color, sku, stock: v.stock });
      continue;
    }
    // Terapkan selisihnya, bukan angka akhirnya: checkout bisa mengurangi stok selama form terbuka.
    const delta = v.stock - v.initialStock;
    const updated = await tx
      .update(productVariants)
      .set({
        size: v.size,
        color: v.color,
        sku,
        ...(delta !== 0 && { stock: sql`greatest(0, ${productVariants.stock} + ${delta}::int)` }),
      })
      .where(and(eq(productVariants.id, v.id), eq(productVariants.productId, productId)))
      .returning({ id: productVariants.id });
    if (updated.length === 0) {
      throw new AdminError(`Variant ${v.size} / ${v.color} no longer exists. Reload the page and try again.`);
    }
  }

  await tx.delete(productStyles).where(eq(productStyles.productId, productId));
  const styleIds = [...new Set(data.styleIds)];
  if (styleIds.length) {
    await tx.insert(productStyles).values(styleIds.map((styleId) => ({ productId, styleId })));
  }

  // Gambar disimpan ulang sesuai urutan di form.
  await tx.delete(productImages).where(eq(productImages.productId, productId));
  if (data.images.length) {
    await tx.insert(productImages).values(
      data.images.map((url, sortOrder) => ({
        productId,
        url,
        storageKey: storageKeyFromUrl(url),
        alt: data.name,
        sortOrder,
      })),
    );
  }

  return productId;
}

export async function saveProduct(id: string | null, data: ProductData): Promise<string> {
  try {
    return await runTransaction((tx) => saveProductTx(tx, id, data));
  } catch (error) {
    if (isUniqueViolation(error, "products_slug")) {
      throw new AdminError("Another product already uses this slug.");
    }
    if (isUniqueViolation(error, "product_variants_sku")) {
      throw new AdminError("One of the SKUs is already used by another variant.");
    }
    if (isUniqueViolation(error, "product_variants_product_size_color")) {
      throw new AdminError("Two variants have the same size and color.");
    }
    if (isForeignKeyViolation(error, "categories_id") || isForeignKeyViolation(error, "styles_id")) {
      throw new AdminError("The selected category or style no longer exists. Reload the page and try again.");
    }
    throw error;
  }
}
