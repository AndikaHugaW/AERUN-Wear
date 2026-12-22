import Link from "next/link";
import { DEFAULT_PRE_ORDER_TERMS } from "@/lib/config";
import { getT } from "@/lib/i18n/server";

export const generateMetadata = () => ({ title: `${getT()("Bantuan")} | AERUN Wear` });

const linkClass = "font-medium text-black underline hover:text-gray-600 transition-colors";

export default function HelpPage() {
  const t = getT();
  return (
    <main className="min-h-screen bg-white">
      <div className="w-full px-6 sm:px-8 lg:px-12 xl:px-16 2xl:px-24 py-12">
        <div className="max-w-2xl mx-auto text-gray-600 leading-relaxed">
          <h1 className="text-3xl font-medium text-gray-900 mb-2">{t("Bantuan")}</h1>
          <p className="mb-10">{t("Cara belanja di AERUN Wear dan melacak pesanan.")}</p>

          <section className="mb-10">
            <h2 className="text-xl font-medium text-gray-900 mb-3">{t("Ready stock: jersey, celana, dan kaos kaki")}</h2>
            <p>
              {t(
                "Pilih warna dan ukuran di halaman produk, lalu masukkan ke keranjang. Ukuran yang habis tidak bisa dipilih. Katalog bisa dilihat tanpa akun, tetapi kamu perlu masuk untuk memakai keranjang, wishlist, dan checkout.",
              )}
            </p>
            <p className="mt-3">
              <Link href="/products?availability=ready" className={linkClass}>
                {t("Lihat produk ready stock")}
              </Link>
            </p>
          </section>

          <section className="mb-10">
            <h2 className="text-xl font-medium text-gray-900 mb-3">{t("Pre-order: jaket")}</h2>
            <ul className="list-disc pl-5 space-y-2">
              {DEFAULT_PRE_ORDER_TERMS.split("\n").map((term) => (
                <li key={term}>{t(term)}</li>
              ))}
            </ul>
            <p className="mt-3">
              <Link href="/products?availability=pre_order" className={linkClass}>
                {t("Lihat produk pre-order")}
              </Link>
            </p>
          </section>

          <section>
            <h2 className="text-xl font-medium text-gray-900 mb-3">{t("Lacak pesanan")}</h2>
            <p>
              {t("Buka halaman")}{" "}
              <Link href="/track" className={linkClass}>
                {t("Lacak Pesanan")}
              </Link>
              {t(
                ", lalu masukkan kode order dan email yang kamu pakai saat checkout. Status pembayaran dan pesanan tampil di sana.",
              )}
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
