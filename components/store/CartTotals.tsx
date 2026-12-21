import { formatRupiah } from "@/lib/config";
import type { Totals } from "@/lib/store/pricing";

export default function CartTotals({ totals, discountCode }: { totals: Totals; discountCode: string | null }) {
  return (
    <dl className="space-y-3">
      <div className="flex justify-between text-sm font-normal text-gray-600">
        <dt>Subtotal</dt>
        <dd>{formatRupiah(totals.subtotal)}</dd>
      </div>
      {totals.discountAmount > 0 && (
        <div className="flex justify-between text-sm">
          <dt className="text-gray-600">Diskon{discountCode ? ` (${discountCode})` : ""}</dt>
          <dd className="text-green-600 font-medium">−{formatRupiah(totals.discountAmount)}</dd>
        </div>
      )}
      <div className="flex justify-between text-sm font-normal text-gray-600">
        <dt>Ongkos kirim</dt>
        <dd>{totals.shippingCost > 0 ? formatRupiah(totals.shippingCost) : "Gratis"}</dd>
      </div>
      <div className="border-t border-gray-200 pt-3 flex justify-between text-base font-bold text-gray-900">
        <dt>Total</dt>
        <dd>{formatRupiah(totals.total)}</dd>
      </div>
    </dl>
  );
}
