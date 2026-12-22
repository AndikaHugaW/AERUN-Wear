import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

// Semua harga dalam integer rupiah (tanpa desimal).

/** Nilai kolom lama products.category. Tidak dipakai kode lagi; diganti products.category_id. */
export const LEGACY_PRODUCT_CATEGORIES = ["jersey", "jacket", "shorts", "long_pants", "socks"] as const;
export const PRODUCT_GENDERS = ["men", "women", "unisex"] as const;
export const PRODUCT_AVAILABILITY = ["ready", "pre_order"] as const;
export const PRODUCT_STATUSES = ["active", "draft", "archived"] as const;
export const DISCOUNT_TYPES = ["percentage", "fixed"] as const;
export const PAYMENT_TYPES = ["full", "dp"] as const;
export const PAYMENT_STATUSES = ["unpaid", "pending", "paid", "expired", "refunded"] as const;
export const ORDER_STATUSES = [
  "awaiting_payment",
  "processing",
  "shipped",
  "completed",
  "cancelled",
] as const;

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () =>
  timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());

/** Bentuk `'a', 'b'` untuk dipakai di CHECK constraint. */
const sqlList = (values: readonly string[]) =>
  sql.raw(values.map((v) => `'${v}'`).join(", "));

// ─── Produk ────────────────────────────────────────────────────────────────

/** Jenis barang. Setiap produk punya tepat satu kategori. */
export const categories = pgTable("categories", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: createdAt(),
});

/** Koleksi/label tampilan. Produk boleh punya nol, satu, atau beberapa style. */
export const styles = pgTable("styles", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: createdAt(),
});

export const products = pgTable(
  "products",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    /** Versi Inggris; kosong = toko memakai teks Indonesianya. */
    nameEn: text("name_en"),
    slug: text("slug").notNull().unique(),
    description: text("description").notNull().default(""),
    descriptionEn: text("description_en"),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "restrict" }),
    /** Kolom lama, hanya disimpan untuk data produk lama. */
    legacyCategory: text("category", { enum: LEGACY_PRODUCT_CATEGORIES }),
    gender: text("gender", { enum: PRODUCT_GENDERS }).notNull().default("unisex"),
    price: integer("price").notNull(),
    compareAtPrice: integer("compare_at_price"),
    availability: text("availability", { enum: PRODUCT_AVAILABILITY }).notNull().default("ready"),
    preOrderEstimate: text("pre_order_estimate"),
    /** Kosong = pakai teks default dari lib/config.ts. */
    preOrderTerms: text("pre_order_terms"),
    status: text("status", { enum: PRODUCT_STATUSES }).notNull().default("active"),
    /** Selalu mengikuti status (true hanya untuk "active"); dibaca oleh query toko. */
    isActive: boolean("is_active").notNull().default(true),
    isFeatured: boolean("is_featured").notNull().default(false),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("products_category_idx").on(t.legacyCategory),
    index("products_category_id_idx").on(t.categoryId),
    index("products_active_idx").on(t.isActive),
    check("products_category_check", sql`${t.legacyCategory} in (${sqlList(LEGACY_PRODUCT_CATEGORIES)})`),
    check("products_gender_check", sql`${t.gender} in (${sqlList(PRODUCT_GENDERS)})`),
    check(
      "products_availability_check",
      sql`${t.availability} in (${sqlList(PRODUCT_AVAILABILITY)})`,
    ),
    check("products_status_check", sql`${t.status} in (${sqlList(PRODUCT_STATUSES)})`),
    check("products_price_check", sql`${t.price} >= 0`),
    check(
      "products_compare_at_price_check",
      sql`${t.compareAtPrice} is null or ${t.compareAtPrice} > ${t.price}`,
    ),
    check(
      "products_pre_order_estimate_check",
      sql`${t.availability} <> 'pre_order' or ${t.preOrderEstimate} is not null`,
    ),
  ],
);

export const productStyles = pgTable(
  "product_styles",
  {
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    styleId: uuid("style_id")
      .notNull()
      .references(() => styles.id, { onDelete: "restrict" }),
  },
  (t) => [primaryKey({ columns: [t.productId, t.styleId] }), index("product_styles_style_idx").on(t.styleId)],
);

export const productVariants = pgTable(
  "product_variants",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    size: text("size").notNull(),
    color: text("color").notNull(),
    sku: text("sku").notNull().unique(),
    /** Stok fisik untuk produk ready. Produk pre-order tidak memakai stok (belum ada kuota). */
    stock: integer("stock").notNull().default(0),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    unique("product_variants_product_size_color_unique").on(t.productId, t.size, t.color),
    index("product_variants_product_idx").on(t.productId),
    check("product_variants_stock_check", sql`${t.stock} >= 0`),
  ],
);

export const productImages = pgTable(
  "product_images",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    url: text("url").notNull(),
    /** Key objek di bucket product-images; null untuk gambar lokal/placeholder. */
    storageKey: text("storage_key"),
    alt: text("alt").notNull().default(""),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: createdAt(),
  },
  (t) => [index("product_images_product_sort_idx").on(t.productId, t.sortOrder)],
);

// ─── Diskon ────────────────────────────────────────────────────────────────

export const discounts = pgTable(
  "discounts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** Disimpan dalam huruf besar. */
    code: text("code").notNull().unique(),
    name: text("name").notNull(),
    type: text("type", { enum: DISCOUNT_TYPES }).notNull(),
    value: integer("value").notNull(),
    minPurchase: integer("min_purchase").notNull().default(0),
    maxDiscount: integer("max_discount"),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
    usageLimit: integer("usage_limit"),
    usedCount: integer("used_count").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    check("discounts_type_check", sql`${t.type} in (${sqlList(DISCOUNT_TYPES)})`),
    check("discounts_value_check", sql`${t.value} > 0`),
    check(
      "discounts_percentage_check",
      sql`${t.type} <> 'percentage' or ${t.value} <= 100`,
    ),
    check("discounts_period_check", sql`${t.endsAt} > ${t.startsAt}`),
    check("discounts_used_count_check", sql`${t.usedCount} >= 0`),
  ],
);

// ─── Pelanggan ─────────────────────────────────────────────────────────────

export const customers = pgTable("customers", {
  id: uuid("id").primaryKey().defaultRandom(),
  /** Disimpan dalam huruf kecil. */
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const customerSessions = pgTable(
  "customer_sessions",
  {
    /** SHA-256 (hex) dari token sesi; token aslinya hanya ada di cookie. */
    id: text("id").primaryKey(),
    customerId: uuid("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("customer_sessions_customer_idx").on(t.customerId)],
);

export const wishlistItems = pgTable(
  "wishlist_items",
  {
    customerId: uuid("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.customerId, t.productId] })],
);

// ─── Pesanan ───────────────────────────────────────────────────────────────

export const orders = pgTable(
  "orders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** Format AER-YYMMDD-XXXX. */
    code: text("code").notNull().unique(),
    /** Null untuk pesanan tamu yang dibuat sebelum checkout wajib login. */
    customerId: uuid("customer_id").references(() => customers.id, { onDelete: "set null" }),
    customerName: text("customer_name").notNull(),
    customerEmail: text("customer_email").notNull(),
    customerWhatsapp: text("customer_whatsapp").notNull(),
    shippingAddress: text("shipping_address").notNull(),
    shippingCity: text("shipping_city").notNull(),
    shippingProvince: text("shipping_province").notNull(),
    shippingPostalCode: text("shipping_postal_code").notNull(),
    notes: text("notes"),
    subtotal: integer("subtotal").notNull(),
    discountId: uuid("discount_id").references(() => discounts.id, { onDelete: "set null" }),
    discountCode: text("discount_code"),
    discountAmount: integer("discount_amount").notNull().default(0),
    shippingCost: integer("shipping_cost").notNull().default(0),
    total: integer("total").notNull(),
    paymentType: text("payment_type", { enum: PAYMENT_TYPES }).notNull().default("full"),
    paymentStatus: text("payment_status", { enum: PAYMENT_STATUSES }).notNull().default("unpaid"),
    orderStatus: text("order_status", { enum: ORDER_STATUSES })
      .notNull()
      .default("awaiting_payment"),
    paymentMethod: text("payment_method"),
    /** ID transaksi dari payment gateway. */
    paymentReference: text("payment_reference").unique(),
    /** Batas waktu bayar; dipakai pembatalan otomatis. */
    paymentExpiresAt: timestamp("payment_expires_at", { withTimezone: true }),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    hasPreOrder: boolean("has_pre_order").notNull().default(false),
    /** Waktu pembeli menyetujui syarat pre-order. */
    preOrderTermsAcceptedAt: timestamp("pre_order_terms_accepted_at", { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("orders_customer_idx").on(t.customerId),
    index("orders_customer_email_idx").on(t.customerEmail),
    index("orders_status_idx").on(t.orderStatus, t.paymentStatus),
    index("orders_created_at_idx").on(t.createdAt),
    check("orders_payment_type_check", sql`${t.paymentType} in (${sqlList(PAYMENT_TYPES)})`),
    check(
      "orders_payment_status_check",
      sql`${t.paymentStatus} in (${sqlList(PAYMENT_STATUSES)})`,
    ),
    check("orders_order_status_check", sql`${t.orderStatus} in (${sqlList(ORDER_STATUSES)})`),
    check(
      "orders_amounts_check",
      sql`${t.subtotal} >= 0 and ${t.discountAmount} >= 0 and ${t.shippingCost} >= 0 and ${t.total} >= 0`,
    ),
    check(
      "orders_pre_order_terms_check",
      sql`not ${t.hasPreOrder} or ${t.preOrderTermsAcceptedAt} is not null`,
    ),
  ],
);

export const orderItems = pgTable(
  "order_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    productId: uuid("product_id").references(() => products.id, { onDelete: "set null" }),
    variantId: uuid("variant_id").references(() => productVariants.id, { onDelete: "set null" }),
    // Salinan data saat order dibuat, supaya riwayat tidak berubah jika produk diedit.
    productName: text("product_name").notNull(),
    productSlug: text("product_slug").notNull(),
    imageUrl: text("image_url"),
    size: text("size").notNull(),
    color: text("color").notNull(),
    unitPrice: integer("unit_price").notNull(),
    quantity: integer("quantity").notNull(),
    availability: text("availability", { enum: PRODUCT_AVAILABILITY }).notNull(),
    preOrderEstimate: text("pre_order_estimate"),
    createdAt: createdAt(),
  },
  (t) => [
    index("order_items_order_idx").on(t.orderId),
    check("order_items_quantity_check", sql`${t.quantity} > 0`),
    check("order_items_unit_price_check", sql`${t.unitPrice} >= 0`),
  ],
);

/** Log webhook payment gateway. Unique (provider, event_id) membuat pemrosesan idempoten. */
export const paymentEvents = pgTable(
  "payment_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    provider: text("provider").notNull(),
    eventId: text("event_id").notNull(),
    orderId: uuid("order_id").references(() => orders.id, { onDelete: "set null" }),
    type: text("type").notNull(),
    payload: jsonb("payload").notNull(),
    receivedAt: timestamp("received_at", { withTimezone: true }).notNull().defaultNow(),
    processedAt: timestamp("processed_at", { withTimezone: true }),
    error: text("error"),
  },
  (t) => [
    unique("payment_events_provider_event_unique").on(t.provider, t.eventId),
    index("payment_events_order_idx").on(t.orderId),
  ],
);

// ─── Blog ──────────────────────────────────────────────────────────────────

export const blogPosts = pgTable(
  "blog_posts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    excerpt: text("excerpt").notNull().default(""),
    content: text("content").notNull().default(""),
    coverImageUrl: text("cover_image_url"),
    author: text("author").notNull().default("AERUN"),
    category: text("category").notNull().default("News"),
    isPublished: boolean("is_published").notNull().default(false),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("blog_posts_published_idx").on(t.isPublished, t.publishedAt)],
);

// ─── Admin ─────────────────────────────────────────────────────────────────

export const adminUsers = pgTable("admin_users", {
  id: uuid("id").primaryKey().defaultRandom(),
  /** Disimpan dalam huruf kecil. */
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const adminSessions = pgTable(
  "admin_sessions",
  {
    /** SHA-256 (hex) dari token sesi; token aslinya hanya ada di cookie. */
    id: text("id").primaryKey(),
    adminId: uuid("admin_id")
      .notNull()
      .references(() => adminUsers.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("admin_sessions_admin_idx").on(t.adminId)],
);

/** Rate limit login, pendaftaran, dan lacak pesanan. */
export const loginAttempts = pgTable("login_attempts", {
  key: text("key").primaryKey(),
  count: integer("count").notNull().default(0),
  windowStart: timestamp("window_start", { withTimezone: true }).notNull().defaultNow(),
});

export type Category = typeof categories.$inferSelect;
export type Style = typeof styles.$inferSelect;
export type Product = typeof products.$inferSelect;
export type ProductVariant = typeof productVariants.$inferSelect;
export type ProductImage = typeof productImages.$inferSelect;
export type Discount = typeof discounts.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type OrderItem = typeof orderItems.$inferSelect;
export type BlogPost = typeof blogPosts.$inferSelect;
export type AdminUser = typeof adminUsers.$inferSelect;
