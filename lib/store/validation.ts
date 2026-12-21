import { z } from "zod";
import { MAX_CART_LINES, MAX_QTY_PER_LINE } from "./pricing";

/** Ubah nomor Indonesia ke format 62xxxxxxxxx; null jika tidak valid. */
export function normalizeWhatsapp(input: string): string | null {
  const digits = input.replace(/[\s\-().]/g, "");
  let n = digits.startsWith("+") ? digits.slice(1) : digits;
  if (n.startsWith("0")) n = `62${n.slice(1)}`;
  else if (n.startsWith("8")) n = `62${n}`;
  // Nomor seluler Indonesia: 62 8xx, total 10–13 digit setelah 62.
  return /^628\d{8,11}$/.test(n) ? n : null;
}

export const cartItemsSchema = z
  .array(
    z.object({
      variantId: z.uuid(),
      quantity: z.number().int().min(1).max(MAX_QTY_PER_LINE),
    }),
  )
  .max(MAX_CART_LINES);

export type CartItemInput = z.infer<typeof cartItemsSchema>[number];

const requiredText = (label: string, max: number) =>
  z
    .string()
    .trim()
    .min(1, `${label} wajib diisi.`)
    .max(max, `${label} terlalu panjang.`);

export const checkoutSchema = z.object({
  customerName: requiredText("Nama lengkap", 100),
  customerEmail: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email("Format email tidak valid.")),
  customerWhatsapp: z
    .string()
    .trim()
    .transform((value, ctx) => {
      const normalized = normalizeWhatsapp(value);
      if (!normalized) {
        ctx.addIssue({ code: "custom", message: "Nomor WhatsApp tidak valid. Contoh: 0812 3456 7890." });
        return z.NEVER;
      }
      return normalized;
    }),
  shippingAddress: requiredText("Alamat", 500),
  shippingCity: requiredText("Kota/Kabupaten", 100),
  shippingProvince: requiredText("Provinsi", 100),
  shippingPostalCode: z
    .string()
    .trim()
    .regex(/^\d{5}$/, "Kode pos harus 5 digit."),
  notes: z.string().trim().max(500, "Catatan terlalu panjang.").optional(),
  discountCode: z.string().trim().toUpperCase().max(50).optional(),
  preOrderTermsAccepted: z.boolean(),
  items: cartItemsSchema.min(1, "Keranjang kosong."),
});

export type CheckoutInput = z.input<typeof checkoutSchema>;
export type CheckoutData = z.output<typeof checkoutSchema>;

export type FieldErrors = Partial<Record<keyof CheckoutData | "form", string>>;

export function fieldErrorsFrom(error: z.ZodError): FieldErrors {
  const out: FieldErrors = {};
  for (const issue of error.issues) {
    const key = (issue.path[0] ?? "form") as keyof FieldErrors;
    out[key] ??= issue.message;
  }
  return out;
}
