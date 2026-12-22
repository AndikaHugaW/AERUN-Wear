import OrderLookupForm from "@/components/store/OrderLookupForm";
import { getT } from "@/lib/i18n/server";

export const generateMetadata = () => ({ title: `${getT()("Lacak Pesanan")} | AERUN Wear` });

export default function TrackOrderPage() {
  const t = getT();
  return (
    <main className="min-h-screen bg-white">
      <div className="w-full px-6 sm:px-8 lg:px-12 xl:px-16 2xl:px-24 py-12">
        <div className="max-w-md mx-auto">
          <h1 className="text-3xl font-medium text-gray-900 mb-2">{t("Lacak Pesanan")}</h1>
          <p className="text-sm text-gray-600 mb-8">
            {t("Masukkan kode order dan email yang kamu pakai saat checkout.")}
          </p>
          <div className="border border-gray-200 rounded-lg p-6">
            <OrderLookupForm />
          </div>
        </div>
      </div>
    </main>
  );
}
