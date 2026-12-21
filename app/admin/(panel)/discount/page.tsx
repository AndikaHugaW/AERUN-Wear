import DiscountManager from "@/components/admin/DiscountManager";
import { formatDate, toWibDate } from "@/lib/admin/dates";
import { discountStatus, listDiscounts } from "@/lib/admin/discounts";
import { requireAdmin } from "@/lib/auth/session";

export default async function AdminDiscount() {
  await requireAdmin();
  const discounts = await listDiscounts();

  return (
    <div className="p-6">
      <div className="max-w-7xl mx-auto">
        <DiscountManager
          discounts={discounts.map((d) => ({
            id: d.id,
            code: d.code,
            name: d.name,
            type: d.type,
            value: d.value,
            minPurchase: d.minPurchase,
            maxDiscount: d.maxDiscount,
            startDate: toWibDate(d.startsAt),
            endDate: toWibDate(d.endsAt),
            period: `${formatDate(d.startsAt)} to ${formatDate(d.endsAt)}`,
            usageLimit: d.usageLimit,
            usedCount: d.usedCount,
            isActive: d.isActive,
            status: discountStatus(d),
          }))}
        />
      </div>
    </div>
  );
}
