"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useT } from "@/components/LocaleProvider";
import CartTotals from "@/components/store/CartTotals";
import { useCartSummary } from "@/components/store/useCartSummary";
import { clearCart, setVoucherCode, useVoucherCode } from "@/lib/cart/store";
import { formatRupiah } from "@/lib/config";
import { placeOrder } from "@/lib/store/actions";
import type { FieldErrors } from "@/lib/store/validation";

const inputClass =
  "w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent";
const labelClass = "block text-sm font-medium text-gray-900 mb-2";

type TextField =
  | "customerName"
  | "customerEmail"
  | "customerWhatsapp"
  | "shippingAddress"
  | "shippingCity"
  | "shippingProvince"
  | "shippingPostalCode"
  | "notes";

const EMPTY_FORM: Record<TextField, string> = {
  customerName: "",
  customerEmail: "",
  customerWhatsapp: "",
  shippingAddress: "",
  shippingCity: "",
  shippingProvince: "",
  shippingPostalCode: "",
  notes: "",
};

export default function CheckoutForm({ name, email }: { name: string; email: string }) {
  const router = useRouter();
  const t = useT();
  const voucher = useVoucherCode();
  const { items, summary, error, loading } = useCartSummary(voucher);
  const [form, setForm] = useState({ ...EMPTY_FORM, customerName: name, customerEmail: email });
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, startSubmit] = useTransition();
  const [placed, setPlaced] = useState(false);
  const formError = error ?? errors.form ?? errors.items;

  const update = (field: TextField) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const field = (name: TextField, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label htmlFor={name} className={labelClass}>
        {t(label)}
      </label>
      <input
        id={name}
        name={name}
        value={form[name]}
        onChange={update(name)}
        aria-invalid={errors[name] ? true : undefined}
        aria-describedby={errors[name] ? `${name}-error` : undefined}
        className={inputClass}
        {...props}
      />
      {errors[name] && (
        <p id={`${name}-error`} className="mt-1 text-sm text-red-600">
          {t(errors[name])}
        </p>
      )}
    </div>
  );

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!summary) return;
    setErrors({});
    startSubmit(async () => {
      const result = await placeOrder({
        ...form,
        notes: form.notes || undefined,
        discountCode: summary.discountCode ?? undefined,
        preOrderTermsAccepted: summary.hasPreOrder ? termsAccepted : false,
        items,
      });
      if (result.ok) {
        setPlaced(true);
        clearCart();
        setVoucherCode("");
        router.push(`/order/${result.code}`);
      } else {
        setErrors(result.errors);
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    });
  };

  if (placed) {
    return (
      <main className="min-h-screen bg-white">
        <p className="py-24 text-center text-gray-600" role="status">
          {t("Pesanan dibuat. Membuka halaman pesanan…")}
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-white">
      <div className="w-full px-6 sm:px-8 lg:px-12 xl:px-16 2xl:px-24 py-8">
        <div className="max-w-7xl mx-auto">
          <Link href="/cart" className="inline-block text-sm text-gray-600 hover:text-gray-900 mb-4">
            {t("← Kembali ke Keranjang")}
          </Link>
          <h1 className="text-3xl font-medium text-gray-900 mb-8">Checkout</h1>

          {formError && (
            <p role="alert" className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {t(formError)}
            </p>
          )}

          {loading && !summary ? (
            <p className="text-gray-600" aria-busy="true">
              {t("Memuat keranjang…")}
            </p>
          ) : !summary || items.length === 0 ? (
            <div className="text-center py-16">
              <p className="text-gray-600 font-normal mb-4">{t("Keranjang kamu masih kosong.")}</p>
              <Link
                href="/products"
                className="inline-block bg-black text-white py-3 px-6 rounded-lg font-medium hover:bg-gray-800 transition-colors"
              >
                {t("Lihat Produk")}
              </Link>
            </div>
          ) : (
            <form onSubmit={submit} noValidate className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2 space-y-6">
                <section className="border border-gray-200 rounded-lg p-6">
                  <h2 className="text-lg font-medium text-gray-900 mb-4">{t("Data Pembeli")}</h2>
                  <div className="space-y-4">
                    {field("customerName", "Nama lengkap", { autoComplete: "name", required: true })}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {field("customerEmail", "Email", { type: "email", autoComplete: "email", required: true })}
                      {field("customerWhatsapp", "Nomor WhatsApp", {
                        type: "tel",
                        autoComplete: "tel",
                        inputMode: "tel",
                        placeholder: "0812 3456 7890",
                        required: true,
                      })}
                    </div>
                    <p className="text-xs text-gray-600">
                      {t(
                        "Setelah checkout kamu mendapat kode order. Untuk melacak pesanan, kamu perlu kode order dan email ini.",
                      )}
                    </p>
                  </div>
                </section>

                <section className="border border-gray-200 rounded-lg p-6">
                  <h2 className="text-lg font-medium text-gray-900 mb-4">{t("Alamat Pengiriman")}</h2>
                  <div className="space-y-4">
                    <div>
                      <label htmlFor="shippingAddress" className={labelClass}>
                        {t("Alamat lengkap")}
                      </label>
                      <textarea
                        id="shippingAddress"
                        name="shippingAddress"
                        rows={3}
                        value={form.shippingAddress}
                        onChange={update("shippingAddress")}
                        autoComplete="street-address"
                        aria-invalid={errors.shippingAddress ? true : undefined}
                        aria-describedby={errors.shippingAddress ? "shippingAddress-error" : undefined}
                        className={inputClass}
                        placeholder={t("Nama jalan, nomor rumah, RT/RW, kelurahan, kecamatan")}
                      />
                      {errors.shippingAddress && (
                        <p id="shippingAddress-error" className="mt-1 text-sm text-red-600">
                          {t(errors.shippingAddress)}
                        </p>
                      )}
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {field("shippingCity", "Kota/Kabupaten", { autoComplete: "address-level2" })}
                      {field("shippingProvince", "Provinsi", { autoComplete: "address-level1" })}
                      {field("shippingPostalCode", "Kode pos", {
                        autoComplete: "postal-code",
                        inputMode: "numeric",
                        maxLength: 5,
                      })}
                    </div>
                    <div>
                      <label htmlFor="notes" className={labelClass}>
                        {t("Catatan (opsional)")}
                      </label>
                      <textarea
                        id="notes"
                        name="notes"
                        rows={2}
                        value={form.notes}
                        onChange={update("notes")}
                        className={inputClass}
                      />
                      {errors.notes && <p className="mt-1 text-sm text-red-600">{t(errors.notes)}</p>}
                    </div>
                  </div>
                </section>

                {summary.hasPreOrder && (
                  <section className="border border-gray-900 rounded-lg p-6">
                    <h2 className="text-lg font-medium text-gray-900 mb-4">{t("Syarat Pre-Order")}</h2>
                    <div className="space-y-3 text-sm text-gray-600 mb-4">
                      {summary.preOrderTerms.map((terms) => (
                        <ul key={terms} className="list-disc pl-5 space-y-1">
                          {terms
                            .split("\n")
                            .filter(Boolean)
                            .map((term) => (
                              <li key={term}>{t(term)}</li>
                            ))}
                        </ul>
                      ))}
                    </div>
                    <label className="flex items-start gap-3 text-sm text-gray-900">
                      <input
                        type="checkbox"
                        checked={termsAccepted}
                        onChange={(e) => setTermsAccepted(e.target.checked)}
                        aria-describedby={errors.preOrderTermsAccepted ? "terms-error" : undefined}
                        className="mt-0.5 h-4 w-4 accent-black"
                      />
                      <span>{t("Saya sudah membaca dan menyetujui syarat pre-order di atas.")}</span>
                    </label>
                    {errors.preOrderTermsAccepted && (
                      <p id="terms-error" className="mt-2 text-sm text-red-600">
                        {t(errors.preOrderTermsAccepted)}
                      </p>
                    )}
                  </section>
                )}

                <section className="border border-gray-200 rounded-lg p-6">
                  <h2 className="text-lg font-medium text-gray-900 mb-2">{t("Pembayaran")}</h2>
                  <p className="text-sm text-gray-600">
                    {t(
                      "Setelah pesanan dibuat, kamu akan mendapat kode order dan instruksi pembayaran. Pembayaran dibayar penuh, termasuk untuk produk pre-order. Bayar dalam 24 jam agar pesanan tidak dibatalkan.",
                    )}
                  </p>
                </section>
              </div>

              {/* Summary */}
              <div className="lg:col-span-1">
                <div className="border border-gray-200 rounded-lg p-6 sticky top-24">
                  <h2 className="text-lg font-medium text-gray-900 mb-4">{t("Ringkasan Pesanan")}</h2>
                  <ul className="space-y-4 mb-6">
                    {summary.lines.map((line) => (
                      <li key={line.variantId} className="flex gap-3">
                        <div className="relative w-16 h-16 flex-shrink-0 bg-gray-100 rounded overflow-hidden">
                          <Image src={line.imageUrl} alt="" fill sizes="64px" className="object-cover" />
                        </div>
                        <div className="flex-1 min-w-0 text-sm">
                          <p className="font-medium text-gray-900 truncate">{line.productName}</p>
                          <p className="text-gray-600">
                            {line.size} · {line.color} · {line.quantity}×
                          </p>
                          {line.availability === "pre_order" && (
                            <p className="text-xs text-gray-900 font-semibold">Pre-Order</p>
                          )}
                          {line.problem && <p className="text-red-600">{t(line.problem)}</p>}
                        </div>
                        <p className="text-sm font-medium text-gray-900">{formatRupiah(line.lineTotal)}</p>
                      </li>
                    ))}
                  </ul>
                  <CartTotals totals={summary} discountCode={summary.discountCode} t={t} />
                  <button
                    type="submit"
                    disabled={submitting || !summary.canCheckout || (summary.hasPreOrder && !termsAccepted)}
                    className="mt-6 w-full bg-black text-white py-3 px-6 rounded-lg font-semibold hover:bg-gray-800 transition-colors disabled:bg-gray-300 disabled:text-gray-600 disabled:cursor-not-allowed"
                  >
                    {t(submitting ? "Membuat pesanan…" : "Buat Pesanan")}
                  </button>
                  {!summary.canCheckout && (
                    <p className="mt-3 text-sm text-red-600">
                      {t("Ada item yang stoknya kurang.")}{" "}
                      <Link href="/cart" className="underline">
                        {t("Perbaiki di keranjang")}
                      </Link>
                      .
                    </p>
                  )}
                  {summary.hasPreOrder && !termsAccepted && summary.canCheckout && (
                    <p className="mt-3 text-xs text-gray-600">{t("Centang persetujuan syarat pre-order untuk lanjut.")}</p>
                  )}
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </main>
  );
}
