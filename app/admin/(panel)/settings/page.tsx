import { requireAdmin } from "@/lib/auth/session";
import {
  DEFAULT_PRE_ORDER_TERMS,
  formatRupiah,
  getShippingFlatRate,
  ORDER_CODE_PREFIX,
  PAYMENT_WINDOW_HOURS,
  STORE_NAME,
} from "@/lib/config";

export default async function AdminSettings() {
  await requireAdmin();
  const settings = [
    { label: "Store name", value: STORE_NAME, source: "lib/config.ts" },
    { label: "Currency", value: "Rupiah (IDR)", source: "Fixed" },
    { label: "Flat shipping cost", value: formatRupiah(getShippingFlatRate()), source: "SHIPPING_FLAT_RATE" },
    { label: "Payment window", value: `${PAYMENT_WINDOW_HOURS} hours`, source: "lib/config.ts" },
    { label: "Order code prefix", value: ORDER_CODE_PREFIX, source: "lib/config.ts" },
    { label: "Default pre-order terms", value: DEFAULT_PRE_ORDER_TERMS, source: "lib/config.ts" },
  ];

  return (
    <div className="p-6">
      <div className="max-w-4xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-medium text-gray-900 mb-2">Settings</h1>
          <p className="text-gray-600">
            The settings the store uses now. They are read-only here: change the environment variable in Vercel or the
            file listed under each value, then deploy again.
          </p>
        </div>
        <dl className="bg-white border border-gray-200 rounded-lg shadow-sm divide-y divide-gray-200">
          {settings.map((s) => (
            <div key={s.label} className="p-6 grid grid-cols-1 md:grid-cols-3 gap-2">
              <dt className="text-sm font-medium text-gray-900">{s.label}</dt>
              <dd className="md:col-span-2 text-sm text-gray-900 whitespace-pre-line">
                {s.value}
                <span className="block mt-1 text-xs text-gray-600">{s.source}</span>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
