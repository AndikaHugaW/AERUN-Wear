"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useTransition } from "react";
import { useT } from "@/components/LocaleProvider";
import CartTotals from "@/components/store/CartTotals";
import { useCartSummary } from "@/components/store/useCartSummary";
import { removeFromCart, setCartQuantity, setVoucherCode, useVoucherCode } from "@/lib/cart/store";
import { formatRupiah } from "@/lib/config";
import { getCartSummary } from "@/lib/store/actions";
import { MAX_QTY_PER_LINE } from "@/lib/store/pricing";

export default function CartPage() {
  const t = useT();
  const voucher = useVoucherCode();
  const { items, summary, error, loading } = useCartSummary(voucher);
  const [voucherInput, setVoucherInput] = useState("");
  const [voucherError, setVoucherError] = useState<string | null>(null);
  const [checkingVoucher, startVoucherCheck] = useTransition();

  const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);
  const lines = summary?.lines ?? [];
  const hasReady = lines.some((l) => l.availability === "ready");

  const applyVoucher = () => {
    const code = voucherInput.trim();
    if (!code) return;
    setVoucherError(null);
    startVoucherCheck(async () => {
      try {
        const result = await getCartSummary(items, code);
        if (result.discountCode) setVoucherCode(result.discountCode);
        else setVoucherError(result.discountError);
      } catch {
        setVoucherError("Voucher gagal diperiksa. Coba lagi.");
      }
    });
  };

  return (
    <main className="min-h-screen bg-white">
      {/* Header */}
      <div className="w-full px-6 sm:px-8 lg:px-12 xl:px-16 2xl:px-24 py-8 border-b border-gray-200">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-3xl font-medium text-gray-900 mb-2">{t("Keranjang")}</h1>
          <p className="text-sm text-gray-600 font-normal">{t("{n} item di keranjang", { n: itemCount })}</p>
        </div>
      </div>

      <div className="w-full px-6 sm:px-8 lg:px-12 xl:px-16 2xl:px-24 py-8">
        <div className="max-w-7xl mx-auto">
          {error && (
            <p role="alert" className="mb-6 text-sm text-red-600">
              {t(error)}
            </p>
          )}

          {loading && !summary ? (
            <div className="space-y-4" aria-busy="true">
              {[1, 2].map((i) => (
                <div key={i} className="flex gap-4 border border-gray-200 rounded-lg p-4 animate-pulse">
                  <div className="w-24 h-24 bg-gray-200 rounded"></div>
                  <div className="flex-1 space-y-3">
                    <div className="h-5 bg-gray-200 rounded w-3/4"></div>
                    <div className="h-6 bg-gray-200 rounded w-1/6"></div>
                  </div>
                </div>
              ))}
            </div>
          ) : items.length === 0 || !summary ? (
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
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Items */}
              <div className="lg:col-span-2 space-y-4">
                {lines.map((line) => (
                  <div key={line.variantId} className="flex gap-4 border border-gray-200 rounded-lg p-4">
                    <Link
                      href={`/products/${line.productSlug}`}
                      className="relative w-24 h-24 flex-shrink-0 bg-gray-100 rounded overflow-hidden"
                    >
                      <Image src={line.imageUrl} alt={line.productName} fill sizes="96px" className="object-cover" />
                    </Link>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-start gap-4">
                        <div className="min-w-0">
                          {line.availability === "pre_order" && (
                            <p className="text-xs font-semibold text-white bg-black inline-block px-2 py-0.5 rounded mb-1">
                              Pre-Order
                            </p>
                          )}
                          <Link
                            href={`/products/${line.productSlug}`}
                            className="block text-base font-medium text-gray-900 hover:underline"
                          >
                            {line.productName}
                          </Link>
                          <div className="flex flex-wrap gap-4 text-xs text-gray-600 font-normal mt-1 mb-2">
                            <span>{t("Ukuran")}: {line.size}</span>
                            <span>{t("Warna")}: {line.color}</span>
                          </div>
                          {line.availability === "pre_order" && line.preOrderEstimate && (
                            <p className="text-xs text-gray-600 mb-2">{t(line.preOrderEstimate)}</p>
                          )}
                          <div className="flex items-center gap-2">
                            <span className="text-base font-bold text-gray-900">{formatRupiah(line.unitPrice)}</span>
                            {line.compareAtPrice && line.compareAtPrice > line.unitPrice && (
                              <span className="text-sm text-gray-400 line-through font-normal">
                                {formatRupiah(line.compareAtPrice)}
                              </span>
                            )}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFromCart(line.variantId)}
                          className="text-gray-400 hover:text-red-600 transition-colors flex-shrink-0"
                          aria-label={t("Hapus {name} dari keranjang", { name: line.productName })}
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-4 mt-4">
                        <div className="flex items-center border border-gray-300 rounded">
                          <button
                            type="button"
                            onClick={() => setCartQuantity(line.variantId, line.quantity - 1)}
                            className="px-3 py-1 hover:bg-gray-100 transition-colors"
                            aria-label={t("Kurangi jumlah")}
                          >
                            −
                          </button>
                          <span className="px-4 py-1 text-sm font-normal text-gray-900 min-w-[3rem] text-center">
                            {line.quantity}
                          </span>
                          <button
                            type="button"
                            disabled={
                              line.quantity >= MAX_QTY_PER_LINE || (line.stock !== null && line.quantity >= line.stock)
                            }
                            onClick={() => setCartQuantity(line.variantId, line.quantity + 1)}
                            className="px-3 py-1 hover:bg-gray-100 transition-colors disabled:text-gray-300 disabled:hover:bg-transparent"
                            aria-label={t("Tambah jumlah")}
                          >
                            +
                          </button>
                        </div>
                        <span className="text-sm text-gray-600">Subtotal {formatRupiah(line.lineTotal)}</span>
                      </div>
                      {line.problem && (
                        <p role="alert" className="mt-2 text-sm text-red-600">
                          {t("{problem} Kurangi jumlah atau hapus item ini untuk lanjut.", { problem: t(line.problem) })}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Summary */}
              <div className="lg:col-span-1">
                <div className="border border-gray-200 rounded-lg p-6 sticky top-24">
                  <h2 className="text-lg font-medium text-gray-900 mb-4">{t("Ringkasan Pesanan")}</h2>

                  <form
                    className="mb-4"
                    onSubmit={(e) => {
                      e.preventDefault();
                      applyVoucher();
                    }}
                  >
                    <label htmlFor="voucher" className="block text-sm font-medium text-gray-900 mb-2">
                      {t("Kode voucher")}
                    </label>
                    {voucher && summary.discountCode ? (
                      <div className="flex items-center justify-between border border-gray-300 rounded-lg px-4 py-2 text-sm">
                        <span className="font-medium text-gray-900">{summary.discountCode}</span>
                        <button
                          type="button"
                          onClick={() => {
                            setVoucherCode("");
                            setVoucherInput("");
                          }}
                          className="text-gray-600 hover:text-red-600"
                        >
                          {t("Hapus")}
                        </button>
                      </div>
                    ) : (
                      <div className="flex gap-2">
                        <input
                          id="voucher"
                          value={voucherInput}
                          onChange={(e) => {
                            setVoucherInput(e.target.value);
                            setVoucherError(null);
                          }}
                          aria-invalid={voucherError ? true : undefined}
                          aria-describedby={voucherError ? "voucher-error" : undefined}
                          placeholder={t("Masukkan kode")}
                          autoComplete="off"
                          className="flex-1 min-w-0 px-4 py-2 border border-gray-300 rounded-lg uppercase focus:ring-2 focus:ring-black focus:border-transparent"
                        />
                        <button
                          type="submit"
                          disabled={checkingVoucher}
                          className="border border-gray-300 text-gray-900 py-2 px-4 rounded-lg font-normal hover:bg-gray-50 transition-colors text-sm disabled:opacity-50"
                        >
                          {t(checkingVoucher ? "Memeriksa…" : "Pakai")}
                        </button>
                      </div>
                    )}
                    {voucherError && (
                      <p id="voucher-error" role="alert" className="mt-2 text-sm text-red-600">
                        {t(voucherError)}
                      </p>
                    )}
                  </form>

                  <CartTotals totals={summary} discountCode={summary.discountCode} t={t} />

                  {summary.hasPreOrder && (
                    <p className="mt-4 text-xs text-gray-600 border border-gray-200 rounded-lg p-3">
                      {t(
                        hasReady
                          ? "Keranjang berisi produk ready dan pre-order. Seluruh pesanan dikirim bersamaan saat produk pre-order siap."
                          : "Keranjang berisi produk pre-order. Pesanan dikirim sesuai estimasi produk.",
                      )}
                    </p>
                  )}

                  <div className="mt-6">
                    {summary.canCheckout ? (
                      <Link
                        href="/checkout"
                        className="w-full text-center bg-black text-white py-3 px-6 rounded-lg font-medium hover:bg-gray-800 transition-colors mb-4 inline-block"
                      >
                        {t("Lanjut ke Checkout")}
                      </Link>
                    ) : (
                      <button
                        type="button"
                        disabled
                        className="w-full text-center bg-gray-300 text-gray-600 py-3 px-6 rounded-lg font-medium mb-4 cursor-not-allowed"
                      >
                        {t("Lanjut ke Checkout")}
                      </button>
                    )}
                    <Link
                      href="/products"
                      className="w-full text-center border border-gray-300 text-gray-900 py-3 px-6 rounded-lg font-normal hover:bg-gray-50 transition-colors inline-block"
                    >
                      {t("Lanjut Belanja")}
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
