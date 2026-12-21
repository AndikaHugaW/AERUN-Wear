"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { deletePost, savePost } from "@/lib/admin/blog";
import { deleteDiscount, saveDiscount } from "@/lib/admin/discounts";
import { createImageUpload } from "@/lib/admin/images";
import { ORDER_ACTIONS } from "@/lib/admin/order-rules";
import { applyOrderAction } from "@/lib/admin/orders";
import { saveProduct } from "@/lib/admin/products";
import { toResult, type ActionResult } from "@/lib/admin/result";
import { blogPostSchema, discountSchema, firstError, imageUploadSchema, productSchema } from "@/lib/admin/validation";
import { requireAdmin } from "@/lib/auth/session";

// Setiap Server Action bisa dipanggil langsung lewat HTTP, jadi semuanya harus memanggil requireAdmin().

const idSchema = z.uuid();

/** Validasi id + data, simpan, lalu segarkan halaman yang menampilkannya. */
async function save<S extends z.ZodType>(
  label: string,
  schema: S,
  id: unknown,
  input: unknown,
  persist: (id: string | null, data: z.output<S>) => Promise<unknown>,
): Promise<ActionResult> {
  await requireAdmin();
  const parsedId = idSchema.nullable().safeParse(id);
  if (!parsedId.success) return { ok: false, error: "Invalid request." };
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstError(parsed.error) };
  return finish(await toResult(label, () => persist(parsedId.data, parsed.data)));
}

async function remove(label: string, id: unknown, persist: (id: string) => Promise<unknown>): Promise<ActionResult> {
  await requireAdmin();
  const parsedId = idSchema.safeParse(id);
  if (!parsedId.success) return { ok: false, error: "Invalid request." };
  return finish(await toResult(label, () => persist(parsedId.data)));
}

function finish(result: ActionResult): ActionResult {
  // Data admin tampil di banyak halaman (toko, dashboard, badge sidebar), jadi segarkan semuanya.
  if (result.ok) revalidatePath("/", "layout");
  return result;
}

export async function saveProductAction(id: string | null, input: unknown): Promise<ActionResult> {
  return save("saveProduct", productSchema, id, input, saveProduct);
}

export type ImageUploadResult = { ok: true; uploadUrl: string; url: string } | { ok: false; error: string };

export async function createImageUploadAction(input: unknown): Promise<ImageUploadResult> {
  await requireAdmin();
  const parsed = imageUploadSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstError(parsed.error) };
  let upload = { uploadUrl: "", url: "" };
  const result = await toResult("createImageUpload", async () => {
    upload = await createImageUpload(parsed.data);
  });
  return result.ok ? { ok: true, ...upload } : result;
}

export async function saveDiscountAction(id: string | null, input: unknown): Promise<ActionResult> {
  return save("saveDiscount", discountSchema, id, input, saveDiscount);
}

export async function deleteDiscountAction(id: string): Promise<ActionResult> {
  return remove("deleteDiscount", id, deleteDiscount);
}

export async function savePostAction(id: string | null, input: unknown): Promise<ActionResult> {
  return save("savePost", blogPostSchema, id, input, savePost);
}

export async function deletePostAction(id: string): Promise<ActionResult> {
  return remove("deletePost", id, deletePost);
}

export async function orderAction(id: string, action: unknown): Promise<ActionResult> {
  await requireAdmin();
  const parsed = z.object({ id: idSchema, action: z.enum(ORDER_ACTIONS) }).safeParse({ id, action });
  if (!parsed.success) return { ok: false, error: "Invalid request." };
  return finish(await toResult("orderAction", () => applyOrderAction(parsed.data.id, parsed.data.action)));
}
