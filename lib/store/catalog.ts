import "server-only";
import { cache } from "react";
import { and, asc, count, desc, eq, exists, gte, ilike, inArray, lte, ne, notInArray, or, sql, type SQL } from "drizzle-orm";
import { WOMEN_ONLY_CATEGORIES } from "@/lib/config";
import { getDb } from "@/lib/db";
import { correlated } from "@/lib/db/correlated";
import {
  categories,
  PRODUCT_AVAILABILITY,
  PRODUCT_GENDERS,
  productImages,
  products,
  productStyles,
  productVariants,
  styles,
  wishlistItems,
  type Product,
  type ProductImage,
  type ProductVariant,
} from "@/lib/db/schema";
import { getLocale } from "@/lib/i18n/server";

/** Nama produk dalam bahasa yang dipilih pengunjung. */
export const productName = () =>
  getLocale() === "en" ? sql<string>`coalesce(${products.nameEn}, ${products.name})` : products.name;

export const PLACEHOLDER_IMAGE = "/images/placeholder-product.svg";

type Gender = (typeof PRODUCT_GENDERS)[number];
type Availability = (typeof PRODUCT_AVAILABILITY)[number];

export const SORT_OPTIONS = {
  newest: "Terbaru",
  price_asc: "Harga terendah",
  price_desc: "Harga tertinggi",
} as const;
export type SortOption = keyof typeof SORT_OPTIONS;

/** Kategori atau style, seperti yang ditampilkan di toko. */
export interface Taxonomy {
  id: string;
  slug: string;
  name: string;
}

export async function listCategories(): Promise<Taxonomy[]> {
  return getDb()
    .select({ id: categories.id, slug: categories.slug, name: categories.name })
    .from(categories)
    .orderBy(asc(categories.sortOrder));
}

export async function listStyles(): Promise<Taxonomy[]> {
  return getDb()
    .select({ id: styles.id, slug: styles.slug, name: styles.name })
    .from(styles)
    .orderBy(asc(styles.sortOrder));
}

export interface ProductFilters {
  /** Slug kategori. */
  category?: string;
  /** Slug style. */
  style?: string;
  gender?: Gender;
  availability?: Availability;
  sizes: string[];
  colors: string[];
  minPrice?: number;
  maxPrice?: number;
  q?: string;
  sort: SortOption;
}

export interface ProductCardData {
  id: string;
  name: string;
  slug: string;
  categoryName: string;
  price: number;
  compareAtPrice: number | null;
  availability: Availability;
  imageUrl: string;
  soldOut: boolean;
}

const oneOf = <T extends string>(values: readonly T[], value: unknown): T | undefined =>
  typeof value === "string" && (values as readonly string[]).includes(value) ? (value as T) : undefined;

const list = (value: string | string[] | undefined): string[] =>
  (Array.isArray(value) ? value : value ? [value] : [])
    .flatMap((v) => v.split(","))
    .map((v) => v.trim())
    .filter(Boolean)
    .slice(0, 20);

const slugParam = (value: string | undefined) =>
  value && /^[a-z0-9-]{1,50}$/.test(value) ? value : undefined;

const int = (value: string | string[] | undefined): number | undefined => {
  const n = Number.parseInt(Array.isArray(value) ? value[0] : value ?? "", 10);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
};

/** Membaca filter dari query string; nilai yang tidak dikenal diabaikan. */
export function parseProductFilters(params: Record<string, string | string[] | undefined>): ProductFilters {
  const one = (k: string) => (Array.isArray(params[k]) ? params[k]?.[0] : params[k]);
  const q = one("q")?.trim().slice(0, 80);
  return {
    category: slugParam(one("category")),
    style: slugParam(one("style")),
    gender: oneOf(PRODUCT_GENDERS, one("gender")),
    availability: oneOf(PRODUCT_AVAILABILITY, one("availability")),
    sizes: list(params.size),
    colors: list(params.color),
    minPrice: int(params.min),
    maxPrice: int(params.max),
    q: q || undefined,
    sort: oneOf(Object.keys(SORT_OPTIONS) as SortOption[], one("sort")) ?? "newest",
  };
}

/** Gambar ke-(offset + 1) per produk (subquery berkorelasi). */
const imageUrlAt = (offset: number) =>
  correlated(sql<string | null>`(
  select ${productImages.url} from ${productImages}
  where ${productImages.productId} = ${products.id}
  order by ${productImages.sortOrder}, ${productImages.createdAt}
  limit 1 offset ${offset}
)`);

const colorNames = correlated(sql<string | null>`(
  select string_agg(distinct ${productVariants.color}, ', ') from ${productVariants}
  where ${productVariants.productId} = ${products.id}
)`);

/** Produk ready dianggap habis jika total stok semua variannya 0. */
const totalStock = correlated(sql<number>`(
  select coalesce(sum(${productVariants.stock}), 0)::int from ${productVariants}
  where ${productVariants.productId} = ${products.id}
)`);

function toCard(row: {
  id: string;
  name: string;
  slug: string;
  categoryName: string;
  price: number;
  compareAtPrice: number | null;
  availability: Availability;
  imageUrl: string | null;
  totalStock: number;
}): ProductCardData {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    categoryName: row.categoryName,
    price: row.price,
    compareAtPrice: row.compareAtPrice,
    availability: row.availability,
    imageUrl: row.imageUrl ?? PLACEHOLDER_IMAGE,
    soldOut: row.availability === "ready" && row.totalStock <= 0,
  };
}

const cardColumns = () => ({
  id: products.id,
  name: productName(),
  slug: products.slug,
  categoryName: categories.name,
  price: products.price,
  compareAtPrice: products.compareAtPrice,
  availability: products.availability,
  imageUrl: imageUrlAt(0),
  totalStock,
});

export async function listProducts(filters: ProductFilters): Promise<ProductCardData[]> {
  const where: SQL[] = [eq(products.isActive, true)];
  if (filters.category) where.push(eq(categories.slug, filters.category));
  if (filters.style) {
    where.push(
      exists(
        getDb()
          .select({ one: sql`1` })
          .from(productStyles)
          .innerJoin(styles, eq(styles.id, productStyles.styleId))
          .where(and(eq(productStyles.productId, products.id), eq(styles.slug, filters.style))),
      ),
    );
  }
  if (filters.gender) where.push(inArray(products.gender, [filters.gender, "unisex"]));
  if (filters.gender === "men") where.push(notInArray(categories.slug, WOMEN_ONLY_CATEGORIES));
  if (filters.availability) where.push(eq(products.availability, filters.availability));
  if (filters.minPrice !== undefined) where.push(gte(products.price, filters.minPrice));
  if (filters.maxPrice !== undefined) where.push(lte(products.price, filters.maxPrice));
  if (filters.q) {
    const pattern = `%${filters.q.replace(/[%_\\]/g, "\\$&")}%`;
    where.push(or(ilike(products.name, pattern), ilike(products.nameEn, pattern))!);
  }

  if (filters.sizes.length || filters.colors.length) {
    const variantWhere: SQL[] = [eq(productVariants.productId, products.id)];
    if (filters.sizes.length) variantWhere.push(inArray(productVariants.size, filters.sizes));
    if (filters.colors.length) variantWhere.push(inArray(productVariants.color, filters.colors));
    where.push(
      exists(
        getDb()
          .select({ one: sql`1` })
          .from(productVariants)
          .where(and(...variantWhere)),
      ),
    );
  }

  const orderBy =
    filters.sort === "price_asc"
      ? [asc(products.price), asc(products.name)]
      : filters.sort === "price_desc"
        ? [desc(products.price), asc(products.name)]
        : [desc(products.createdAt), asc(products.name)];

  const rows = await getDb()
    .select(cardColumns())
    .from(products)
    .innerJoin(categories, eq(categories.id, products.categoryId))
    .where(and(...where))
    .orderBy(...orderBy)
    .limit(100);
  return rows.map(toCard);
}

export async function getFeaturedProducts(limit = 6): Promise<ProductCardData[]> {
  const rows = await getDb()
    .select(cardColumns())
    .from(products)
    .innerJoin(categories, eq(categories.id, products.categoryId))
    .where(and(eq(products.isActive, true), eq(products.isFeatured, true)))
    .orderBy(desc(products.createdAt))
    .limit(limit);
  return rows.map(toCard);
}

export interface RelatedProduct extends ProductCardData {
  /** Nama warna dipisah koma. */
  colors: string | null;
  hoverImageUrl: string | null;
}

/** Produk sekategori, maksimal 10. Jika kurang dari 4, sisanya diisi dari kategori lain. */
export async function listRelatedProducts(productId: string, categoryId: string): Promise<RelatedProduct[]> {
  const rows = await getDb()
    .select({ ...cardColumns(), categoryId: products.categoryId, colors: colorNames, hoverImageUrl: imageUrlAt(1) })
    .from(products)
    .innerJoin(categories, eq(categories.id, products.categoryId))
    .where(and(eq(products.isActive, true), ne(products.id, productId)))
    .orderBy(desc(eq(products.categoryId, categoryId)), desc(products.createdAt), asc(products.name))
    .limit(10);
  const sameCategory = rows.filter((row) => row.categoryId === categoryId);
  return (sameCategory.length < 4 ? rows : sameCategory).map((row) => ({
    ...toCard(row),
    colors: row.colors,
    hoverImageUrl: row.hoverImageUrl,
  }));
}

export async function getWishlistProducts(customerId: string): Promise<ProductCardData[]> {
  const rows = await getDb()
    .select(cardColumns())
    .from(wishlistItems)
    .innerJoin(products, eq(products.id, wishlistItems.productId))
    .innerJoin(categories, eq(categories.id, products.categoryId))
    .where(and(eq(wishlistItems.customerId, customerId), eq(products.isActive, true)))
    .orderBy(desc(wishlistItems.createdAt));
  return rows.map(toCard);
}

/** Jumlah produk di halaman wishlist (hanya yang masih aktif). */
export async function countWishlist(customerId: string): Promise<number> {
  const [row] = await getDb()
    .select({ total: count() })
    .from(wishlistItems)
    .innerJoin(products, eq(products.id, wishlistItems.productId))
    .where(and(eq(wishlistItems.customerId, customerId), eq(products.isActive, true)));
  return row.total;
}

export async function isInWishlist(customerId: string, productId: string): Promise<boolean> {
  const rows = await getDb()
    .select({ productId: wishlistItems.productId })
    .from(wishlistItems)
    .where(and(eq(wishlistItems.customerId, customerId), eq(wishlistItems.productId, productId)));
  return rows.length > 0;
}

export interface FilterOptions {
  sizes: string[];
  colors: string[];
  maxPrice: number;
}

const SIZE_ORDER = ["XS", "S", "M", "L", "XL", "XXL"];
const sizeRank = (size: string) => {
  const i = SIZE_ORDER.indexOf(size.split(" ")[0]);
  return i === -1 ? SIZE_ORDER.length : i;
};

/** Urutan tampil varian: per warna, lalu XS → XXL. */
export const compareVariants = (a: Pick<ProductVariant, "size" | "color">, b: Pick<ProductVariant, "size" | "color">) =>
  a.color.localeCompare(b.color) || sizeRank(a.size) - sizeRank(b.size);

export async function getFilterOptions(): Promise<FilterOptions> {
  const db = getDb();
  const [variantRows, [priceRow]] = await Promise.all([
    db
      .selectDistinct({ size: productVariants.size, color: productVariants.color })
      .from(productVariants)
      .innerJoin(products, eq(products.id, productVariants.productId))
      .where(eq(products.isActive, true)),
    db
      .select({ max: sql<number>`coalesce(max(${products.price}), 0)::int` })
      .from(products)
      .where(eq(products.isActive, true)),
  ]);

  const sizes = [...new Set(variantRows.map((r) => r.size))].sort(
    (a, b) => sizeRank(a) - sizeRank(b) || a.localeCompare(b),
  );
  const colors = [...new Set(variantRows.map((r) => r.color))].sort((a, b) => a.localeCompare(b));
  return { sizes, colors, maxPrice: priceRow?.max ?? 0 };
}

export interface ProductDetail {
  product: Product;
  category: { slug: string; name: string };
  variants: ProductVariant[];
  images: ProductImage[];
}

/** `cache` hanya berlaku dalam satu request: generateMetadata dan halaman produk berbagi satu hasil. */
export const getProductBySlug = cache(async (slug: string): Promise<ProductDetail | null> => {
  const db = getDb();
  const [row] = await db
    .select({ product: products, category: { slug: categories.slug, name: categories.name } })
    .from(products)
    .innerJoin(categories, eq(categories.id, products.categoryId))
    .where(and(eq(products.slug, slug), eq(products.isActive, true)))
    .limit(1);
  if (!row) return null;
  const { category } = row;
  const product =
    getLocale() === "en"
      ? {
          ...row.product,
          name: row.product.nameEn ?? row.product.name,
          description: row.product.descriptionEn ?? row.product.description,
        }
      : row.product;

  const [variants, images] = await Promise.all([
    db.select().from(productVariants).where(eq(productVariants.productId, product.id)),
    db
      .select()
      .from(productImages)
      .where(eq(productImages.productId, product.id))
      .orderBy(asc(productImages.sortOrder), asc(productImages.createdAt)),
  ]);

  variants.sort(compareVariants);
  return { product, category, variants, images };
});
