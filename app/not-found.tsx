import Link from "next/link";
import { getT } from "@/lib/i18n/server";

export const generateMetadata = () => ({ title: `${getT()("Halaman tidak ditemukan")} | AERUN Wear` });

export default function NotFound() {
  const t = getT();
  return (
    <main className="min-h-screen bg-white">
      <div className="w-full px-6 sm:px-8 lg:px-12 xl:px-16 2xl:px-24 py-24 text-center">
        <p className="text-7xl md:text-8xl font-bold text-black mb-6">404</p>
        <h1 className="text-3xl font-medium text-gray-900 mb-2">{t("Halaman tidak ditemukan")}</h1>
        <p className="text-gray-600 mb-8">{t("Alamatnya mungkin salah, atau halamannya sudah dipindahkan.")}</p>
        <div className="flex flex-col sm:flex-row justify-center gap-4">
          <Link
            href="/"
            className="bg-black text-white py-3 px-6 rounded-lg font-medium hover:bg-gray-800 transition-colors"
          >
            {t("Ke Beranda")}
          </Link>
          <Link
            href="/products"
            className="border border-gray-300 text-gray-900 py-3 px-6 rounded-lg font-normal hover:bg-gray-50 transition-colors"
          >
            {t("Lihat Produk")}
          </Link>
        </div>
      </div>
    </main>
  );
}
