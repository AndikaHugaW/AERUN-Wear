import Link from "next/link";
import AdminHeader from "@/components/admin/AdminHeader";
import { SalesComparisonChart } from "@/components/admin/charts";
import StatusBadge from "@/components/admin/StatusBadge";
import { formatDate } from "@/lib/admin/dates";
import { ORDER_STATUS_LABELS } from "@/lib/admin/order-rules";
import { parseRange, RANGES } from "@/lib/admin/ranges";
import { getDashboard } from "@/lib/admin/stats";
import { requireAdmin } from "@/lib/auth/session";
import { formatRupiah } from "@/lib/config";

const cardClass = "bg-white rounded-lg shadow-sm p-6 border border-gray-200";

function Change({ value, upIsGood = true }: { value: number | null; upIsGood?: boolean }) {
  if (value === null) return <span className="text-gray-600">No data for the previous period</span>;
  const color = value === 0 ? "text-gray-600" : value > 0 === upIsGood ? "text-green-700" : "text-red-600";
  return (
    <>
      <span className={`font-medium ${color}`}>
        {value > 0 ? "↑" : value < 0 ? "↓" : ""} {Math.abs(value)}%
      </span>{" "}
      <span className="text-gray-600">vs previous period</span>
    </>
  );
}

export default async function AdminDashboard({ searchParams }: { searchParams: { range?: string } }) {
  await requireAdmin();
  const range = parseRange(searchParams.range);
  const data = await getDashboard(range);
  const period = RANGES[range].label.toLowerCase();
  const topQuantity = Math.max(1, ...data.topProducts.map((p) => p.quantity));

  const metrics = [
    { label: "Total Sales", value: formatRupiah(data.sales.total), note: <Change value={data.sales.change} /> },
    {
      label: "Active Products",
      value: data.activeProducts,
      note: <span className="text-gray-600">Visible in the store</span>,
    },
    { label: "Completed Orders", value: data.completed.total, note: <Change value={data.completed.change} /> },
    {
      label: "Cancelled Orders",
      value: data.cancelled.total,
      note: <Change value={data.cancelled.change} upIsGood={false} />,
    },
  ];

  return (
    <>
      <AdminHeader range={range} />
      <main className="p-6">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-2xl font-normal text-gray-900 mb-6">Dashboard Overview</h1>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 mb-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-gray-200">
            {metrics.map((m) => (
              <div key={m.label} className="p-6">
                <h2 className="text-sm font-normal text-gray-600 mb-3">{m.label}</h2>
                <div className="text-3xl font-normal text-gray-900 mb-2">{m.value}</div>
                <div className="text-sm">{m.note}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            <section className={cardClass}>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-normal text-gray-900">Sales, {period}</h2>
                <Link href="/admin/analytics" className="text-sm text-gray-600 hover:text-gray-900 font-medium">
                  View More
                </Link>
              </div>
              <div className="flex items-center gap-4 mb-4 text-xs text-gray-600">
                <span className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-gray-800" /> This period
                </span>
                <span className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-gray-400" /> Previous period
                </span>
              </div>
              <div className="h-64">
                <SalesComparisonChart current={data.sales.current} previous={data.sales.previous} />
              </div>
            </section>

            <section className={cardClass}>
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-normal text-gray-900">Best-Selling Products</h2>
                <Link href="/admin/products" className="text-sm text-gray-600 hover:text-gray-900 font-medium">
                  View More
                </Link>
              </div>
              {data.topProducts.length === 0 ? (
                <p className="text-center py-8 text-gray-600">No paid orders in the {period}</p>
              ) : (
                <ul className="space-y-6">
                  {data.topProducts.map((p) => (
                    <li key={p.name}>
                      <div className="flex items-center justify-between text-sm text-gray-900 mb-2">
                        <span>{p.name}</span>
                        <span>{p.quantity} sold</span>
                      </div>
                      <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gray-800 rounded-full"
                          style={{ width: `${(p.quantity / topQuantity) * 100}%` }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className={cardClass}>
              <h2 className="text-lg font-normal text-gray-900 mb-4">Last Payments</h2>
              {data.transactions.length === 0 ? (
                <p className="text-center py-8 text-gray-600">No payments yet</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-gray-200 text-left text-xs text-gray-600 uppercase">
                        <th className="py-3 pr-2 font-normal">Order</th>
                        <th className="py-3 px-2 font-normal">Customer</th>
                        <th className="py-3 px-2 font-normal">Total</th>
                        <th className="py-3 pl-2 font-normal">Paid</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.transactions.map((t) => (
                        <tr key={t.id} className="border-b border-gray-100">
                          <td className="py-3 pr-2 whitespace-nowrap">
                            <Link href={`/admin/orders/${t.id}`} className="text-gray-900 underline">
                              {t.code}
                            </Link>
                          </td>
                          <td className="py-3 px-2 text-gray-700">{t.customerName}</td>
                          <td className="py-3 px-2 font-medium text-gray-900 whitespace-nowrap">
                            {formatRupiah(t.total)}
                          </td>
                          <td className="py-3 pl-2 text-gray-600 whitespace-nowrap">
                            {t.paidAt && formatDate(t.paidAt)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className={cardClass}>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-normal text-gray-900">Recent Orders</h2>
                <Link href="/admin/orders" className="text-sm text-blue-600 hover:text-blue-700 font-medium">
                  See All
                </Link>
              </div>
              {data.recentOrders.length === 0 ? (
                <p className="text-center py-8 text-gray-600">No orders yet</p>
              ) : (
                <ul className="space-y-1">
                  {data.recentOrders.map((o) => (
                    <li key={o.id}>
                      <Link
                        href={`/admin/orders/${o.id}`}
                        className="flex items-center justify-between gap-4 p-3 hover:bg-gray-50 rounded-lg transition-colors"
                      >
                        <span className="min-w-0">
                          <span className="block text-sm font-medium text-gray-900">{o.code}</span>
                          <span className="block text-sm text-gray-600 truncate">
                            {o.customerName} · {formatRupiah(o.total)}
                          </span>
                        </span>
                        <StatusBadge status={o.orderStatus} label={ORDER_STATUS_LABELS[o.orderStatus]} />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      </main>
    </>
  );
}
