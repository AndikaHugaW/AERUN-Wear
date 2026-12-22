import { z } from "zod";
import {
  DISCOUNT_TYPES,
  PRODUCT_AVAILABILITY,
  PRODUCT_GENDERS,
  PRODUCT_STATUSES,
} from "@/lib/db/schema";
import { IMAGE_TYPES, MAX_IMAGE_MB } from "@/lib/config";
import { toWibDate, wibDayStart } from "./dates";

const MAX_AMOUNT = 1_000_000_000;

export function slugify(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 90) // sisakan tempat untuk akhiran "-2" di bawah batas 100 slugField
    .replace(/^-+|-+$/g, "");
}

const requiredText = (label: string, max: number) =>
  z.string().trim().min(1, `${label} is required.`).max(max, `${label} is too long.`);

const optionalText = (label: string, max: number) =>
  z
    .string()
    .trim()
    .max(max, `${label} is too long.`)
    .transform((v) => v || null);

const wholeNumber = (label: string, min: number, max: number) =>
  z
    .number(`${label} must be a number.`)
    .int(`${label} must be a whole number.`)
    .min(min, `${label} must be at least ${min}.`)
    .max(max, `${label} is too large.`);

/** Boleh kosong: slug lalu dibuat dari nama/judul. */
const slugField = z
  .string()
  .trim()
  .max(100, "Slug is too long.")
  .regex(/^([a-z0-9]+(-[a-z0-9]+)*)?$/, "Slug may only contain lowercase letters, numbers, and hyphens.");

/** Path lokal ("/images/...") atau URL https. "//host" ditolak karena menunjuk ke host lain. */
const imageUrl = z
  .string()
  .trim()
  .max(1000, "Image URL is too long.")
  .regex(/^(https:\/\/\S+|\/(?!\/)\S*)$/, "Image must be an https:// URL or a path starting with /.");

export const imageUploadSchema = z.object({
  type: z.enum(IMAGE_TYPES, "Use a JPG, PNG, or WebP image."),
  size: z
    .number()
    .int()
    .min(1, "The file is empty.")
    .max(MAX_IMAGE_MB * 1024 * 1024, `Images can be at most ${MAX_IMAGE_MB} MB.`),
});

export type ImageUpload = z.output<typeof imageUploadSchema>;

const dateField = (label: string) =>
  z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, `${label} is required.`)
    .refine((v) => {
      const date = wibDayStart(v);
      return !Number.isNaN(date.getTime()) && toWibDate(date) === v;
    }, `${label} is not a valid date.`);

export const productSchema = z
  .object({
    name: requiredText("Product name", 120),
    nameEn: optionalText("English product name", 120),
    slug: slugField,
    description: z.string().trim().max(5000, "Description is too long."),
    descriptionEn: optionalText("English description", 5000),
    categoryId: z.uuid("Category is required."),
    styleIds: z.array(z.uuid("Invalid style.")).max(20, "Too many styles."),
    gender: z.enum(PRODUCT_GENDERS, "Gender is required."),
    price: wholeNumber("Price", 1, MAX_AMOUNT),
    compareAtPrice: wholeNumber("Compare-at price", 1, MAX_AMOUNT).nullable(),
    availability: z.enum(PRODUCT_AVAILABILITY, "Availability is required."),
    preOrderEstimate: optionalText("Pre-order estimate", 200),
    preOrderTerms: optionalText("Pre-order terms", 2000),
    status: z.enum(PRODUCT_STATUSES, "Status is required."),
    isFeatured: z.boolean(),
    images: z.array(imageUrl).max(8, "Use at most 8 images."),
    variants: z
      .array(
        z.object({
          id: z.uuid().optional(),
          size: requiredText("Variant size", 40),
          color: requiredText("Variant color", 40),
          /** Boleh kosong: SKU lalu dibuat otomatis. */
          sku: z.string().trim().toUpperCase().max(80, "SKU is too long."),
          stock: wholeNumber("Stock", 0, 1_000_000),
          /** Stok yang tampil saat form dibuka; dipakai untuk menghitung selisih. */
          initialStock: wholeNumber("Stock", 0, 1_000_000),
        }),
      )
      .min(1, "Add at least one variant.")
      .max(100, "Too many variants."),
  })
  .superRefine((p, ctx) => {
    const fail = (message: string) => ctx.addIssue({ code: "custom", message });
    if (p.compareAtPrice !== null && p.compareAtPrice <= p.price) {
      fail("Compare-at price must be higher than the price.");
    }
    if (p.availability === "pre_order" && !p.preOrderEstimate) {
      fail("Pre-order products need a shipping estimate.");
    }
    const seen = new Set<string>();
    for (const v of p.variants) {
      const key = `${v.size}|${v.color}`.toLowerCase();
      if (seen.has(key)) fail(`Variant ${v.size} / ${v.color} is listed twice.`);
      seen.add(key);
    }
  });

export const discountSchema = z
  .object({
    code: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z0-9_-]{3,30}$/, "Code must be 3-30 letters, numbers, hyphens, or underscores."),
    name: requiredText("Discount name", 100),
    type: z.enum(DISCOUNT_TYPES),
    value: wholeNumber("Discount value", 1, MAX_AMOUNT),
    minPurchase: wholeNumber("Minimum purchase", 0, MAX_AMOUNT),
    maxDiscount: wholeNumber("Maximum discount", 1, MAX_AMOUNT).nullable(),
    startDate: dateField("Start date"),
    endDate: dateField("End date"),
    usageLimit: wholeNumber("Usage limit", 1, 1_000_000).nullable(),
    isActive: z.boolean(),
  })
  .superRefine((d, ctx) => {
    if (d.type === "percentage" && d.value > 100) {
      ctx.addIssue({ code: "custom", message: "Percentage discount cannot exceed 100%." });
    }
    if (d.endDate < d.startDate) {
      ctx.addIssue({ code: "custom", message: "End date must be on or after the start date." });
    }
  });

export const blogPostSchema = z.object({
  title: requiredText("Headline", 200),
  slug: slugField,
  excerpt: z.string().trim().max(500, "Subheadline is too long."),
  content: z.string().trim().max(50_000, "Content is too long."),
  category: requiredText("Category", 50),
  author: z
    .string()
    .trim()
    .max(100, "Author is too long.")
    .transform((v) => v || "AERUN"),
  coverImageUrl: imageUrl.or(z.literal("")).transform((v) => v || null),
  isPublished: z.boolean(),
  /** Kosong = pakai waktu saat diterbitkan. */
  publishDate: dateField("Publish date").or(z.literal("")),
});

export type ProductInput = z.input<typeof productSchema>;
export type ProductData = z.output<typeof productSchema>;
export type DiscountInput = z.input<typeof discountSchema>;
export type DiscountData = z.output<typeof discountSchema>;
export type BlogPostInput = z.input<typeof blogPostSchema>;
export type BlogPostData = z.output<typeof blogPostSchema>;

export const firstError = (error: z.ZodError): string => error.issues[0]?.message ?? "Invalid input.";
