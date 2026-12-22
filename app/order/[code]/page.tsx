import Image from "next/image";
import Link from "next/link";
import OrderLookupForm from "@/components/store/OrderLookupForm";
import CartTotals from "@/components/store/CartTotals";
import { authHref } from "@/lib/auth/constants";
import { getCurrentCustomer } from "@/lib/auth/customer-session";
import { formatRupiah } from "@/lib/config";
import { getDateFormatter, getT } from "@/lib/i18n/server";
import { PLACEHOLDER_IMAGE } from "@/lib/store/catalog";
import { hasOrderAccess } from "@/lib/store/order-access";
import { getOrderByCode } from "@/lib/store/orders";

export const dynamic = "force-dynamic";
export const generateMetadata = () => ({ title: `${getT()("Pesanan")} | AERUN Wear`, robots: { index: false } });

const PAYMENT_LABELS: Record<string, string> = {
  unpaid: "Belum dibayar",
  pending: "Menunggu konfirmasi pembayaran",
  paid: "Lunas",
  expired: "Kedaluwarsa",
  refunded: "Dana dikembalikan",
};

const ORDER_LABELS: Record<string, string> = {
  awaiting_payment: "Menunggu pembayaran",
  processing: "Diproses",
  shipped: "Dikirim",
  completed: "Selesai",
  cancelled: "Dibatalkan",
};

export default async function OrderPage({ params }: { params: { code: string } }) {
  const t = getT();
  const dateFormatter = getDateFormatter({ dateStyle: "long", timeStyle: "short" });
  const code = decodeURIComponent(params.code).toUpperCase();
  const found = /^[A-Z]{3}-\d{6}-[A-Z0-9]{4}$/.test(code) ? await getOrderByCode(code) : null;
  const customer = await getCurrentCustomer();
  const isOwner = customer !== null && found?.order.customerId === customer.id;
  const allowed =
    isOwner || (found ? hasOrderAccess(found.order.code, found.order.id, found.order.customerEmail) : false);

  // Tanpa izin, tampilkan form yang sama untuk order yang ada maupun tidak,
  // supaya halaman ini tidak membocorkan kode order mana yang terdaftar.
  if (!found || !allowed) {
    return (
      <main className="min-h-screen bg-white">
        <div className="w-full px-6 sm:px-8 lg:px-12 xl:px-16 2xl:px-24 py-12">
          <div className="max-w-md mx-auto">
            <h1 className="text-3xl font-medium text-gray-900 mb-2">{t("Lihat Pesanan")}</h1>
            <p className="text-sm text-gray-600 mb-8">
              {t("Untuk melihat pesanan, masukkan email yang kamu pakai saat checkout.")}
            </p>
            <div className="border border-gray-200 rounded-lg p-6">
              <OrderLookupForm defaultCode={code} />
            </div>
          </div>
        </div>
      </main>
    );
  }

  const { order, items } = found;
  const awaitingPayment = order.paymentStatus === "unpaid" && order.orderStatus === "awaiting_payment";

  return (
    <main className="min-h-screen bg-white">
      <div className="w-full px-6 sm:px-8 lg:px-12 xl:px-16 2xl:px-24 py-8 md:py-12">
        <div className="max-w-4xl mx-auto space-y-6">
          <div>
            <p className="text-sm text-gray-600 mb-1">{t("Kode order")}</p>
            <h1 className="text-3xl font-medium text-gray-900 tracking-wide">{order.code}</h1>
            <p className="mt-1 text-sm text-gray-600">{t("Dibuat {date} WIB", { date: dateFormatter.format(order.createdAt) })}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="border border-gray-200 rounded-lg p-4">
              <p className="text-xs text-gray-600 mb-1">{t("Status pesanan")}</p>
              <p className="font-semibold text-gray-900">{t(ORDER_LABELS[order.orderStatus] ?? order.orderStatus)}</p>
            </div>
            <div className="border border-gray-200 rounded-lg p-4">
              <p className="text-xs text-gray-600 mb-1">{t("Status pembayaran")}</p>
              <p className="font-semibold text-gray-900">
                {t(PAYMENT_LABELS[order.paymentStatus] ?? order.paymentStatus)}
              </p>
            </div>
          </div>

          {awaitingPayment && (
            <section className="border border-gray-900 rounded-lg p-6">
              <h2 className="text-lg font-medium text-gray-900 mb-2">{t("Pembayaran")}</h2>
              <p className="text-sm text-gray-600">
                {t("Total yang harus dibayar:")} <strong className="text-gray-900">{formatRupiah(order.total)}</strong>.
                {order.paymentExpiresAt && (
                  <> {t("Bayar sebelum {date} WIB.", { date: dateFormatter.format(order.paymentExpiresAt) })}</>
                )}
              </p>
              {customer ? (
                <p className="mt-2 text-sm text-gray-600">
                  {t(
                    "Pembayaran QRIS otomatis sedang disiapkan. Untuk sementara, tim AERUN akan menghubungi kamu lewat WhatsApp dengan instruksi pembayaran. Simpan kode order ini.",
                  )}
                </p>
              ) : (
                <Link
                  href={authHref(`/order/${order.code}`)}
                  scroll={false}
                  className="mt-4 inline-block bg-black text-white py-3 px-6 rounded-lg font-semibold hover:bg-gray-800 transition-colors"
                >
                  {t("Masuk untuk Membayar")}
                </Link>
              )}
            </section>
          )}

          <section className="border border-gray-200 rounded-lg p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4">{t("Item")}</h2>
            <ul className="divide-y divide-gray-200">
              {items.map((item) => (
                <li key={item.id} className="flex gap-4 py-4 first:pt-0 last:pb-0">
                  <div className="relative w-20 h-20 flex-shrink-0 bg-gray-100 rounded overflow-hidden">
                    <Image
                      src={item.imageUrl ?? PLACEHOLDER_IMAGE}
                      alt=""
                      fill
                      sizes="80px"
                      className="object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0 text-sm">
                    <Link href={`/products/${item.productSlug}`} className="font-medium text-gray-900 hover:underline">
                      {item.productName}
                    </Link>
                    <p className="text-gray-600">
                      {item.size} · {item.color} · {item.quantity} × {formatRupiah(item.unitPrice)}
                    </p>
                    {item.availability === "pre_order" && (
                      <p className="mt-1 text-xs">
                        <span className="font-semibold text-gray-900">Pre-Order</span>
                        {item.preOrderEstimate && <span className="text-gray-600"> · {t(item.preOrderEstimate)}</span>}
                      </p>
                    )}
                  </div>
                  <p className="text-sm font-medium text-gray-900">{formatRupiah(item.unitPrice * item.quantity)}</p>
                </li>
              ))}
            </ul>
            <div className="mt-6 border-t border-gray-200 pt-4">
              <CartTotals totals={order} discountCode={order.discountCode} t={t} />
            </div>
            {order.hasPreOrder && (
              <p className="mt-4 text-xs text-gray-600">
                {t(
                  "Pesanan ini berisi produk pre-order. Seluruh pesanan dikirim bersamaan saat produk pre-order siap.",
                )}
              </p>
            )}
          </section>

          <section className="border border-gray-200 rounded-lg p-6 text-sm">
            <h2 className="text-lg font-medium text-gray-900 mb-4">{t("Pengiriman")}</h2>
            <p className="font-medium text-gray-900">{order.customerName}</p>
            <p className="text-gray-600">{order.customerWhatsapp}</p>
            <p className="mt-2 text-gray-600 whitespace-pre-line">{order.shippingAddress}</p>
            <p className="text-gray-600">
              {order.shippingCity}, {order.shippingProvince} {order.shippingPostalCode}
            </p>
            {order.notes && <p className="mt-2 text-gray-600">{t("Catatan: {notes}", { notes: order.notes })}</p>}
          </section>

          <Link href="/products" className="inline-block text-sm text-gray-600 hover:text-gray-900 underline">
            {t("Lanjut belanja")}
          </Link>
        </div>
      </div>
    </main>
  );
}
