import Link from "next/link";
import { CategoryChart, OrdersTrendChart, SalesTrendChart } from "@/components/admin/charts";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { parseRange, RANGES, type RangeKey } from "@/lib/admin/ranges";
import { getAnalytics } from "@/lib/admin/stats";
import { requireAdmin } from "@/lib/auth/session";
import { formatRupiah } from "@/lib/config";

const CATEGORY_COLORS = ["#1e40af", "#2563eb", "#60a5fa", "#93c5fd", "#9ca3af"];

const trendText = (change: number | null) =>
  change === null
    ? "No data for the previous period"
    : change === 0
      ? "Same as the previous period"
      : `${change > 0 ? "Up" : "Down"} ${Math.abs(change)}% vs the previous period`;

export default async function AdminAnalytics({ searchParams }: { searchParams: { range?: string } }) {
  await requireAdmin();
  const range = parseRange(searchParams.range);
  const { sales, orders, categories } = await getAnalytics(range);
  const label = RANGES[range].label;
  const colored = categories.map((c, i) => ({ ...c, color: CATEGORY_COLORS[i % CATEGORY_COLORS.length] }));

  return (
    <div className="p-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-medium text-gray-900 mb-2">Analytics Dashboard</h1>
          <p className="text-gray-900">Sales count paid orders only, by payment date (WIB).</p>
        </div>

        <Card className="mb-6 bg-white border-gray-200">
          <CardContent className="pt-6">
            <nav aria-label="Time range" className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-medium text-gray-900 mr-2">Time Range:</span>
              {(Object.keys(RANGES) as RangeKey[]).map((key) => (
                <Link
                  key={key}
                  href={`/admin/analytics?range=${key}`}
                  aria-current={range === key ? "page" : undefined}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    range === key ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                >
                  {RANGES[key].label}
                </Link>
              ))}
            </nav>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          <Card className="bg-white border-gray-200">
            <CardHeader>
              <CardTitle className="text-gray-900 font-normal">Sales Trend</CardTitle>
              <CardDescription className="text-gray-700 font-medium">
                {label}: {formatRupiah(sales.total)}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <SalesTrendChart data={sales.current} />
            </CardContent>
            <CardFooter className="text-sm font-medium text-gray-900">{trendText(sales.change)}</CardFooter>
          </Card>

          <Card className="bg-white border-gray-200">
            <CardHeader>
              <CardTitle className="text-gray-900 font-normal">Orders Trend</CardTitle>
              <CardDescription className="text-gray-700 font-medium">
                {label}: {orders.total} orders placed, paid or not
              </CardDescription>
            </CardHeader>
            <CardContent>
              <OrdersTrendChart data={orders.current} />
            </CardContent>
            <CardFooter className="text-sm font-medium text-gray-900">{trendText(orders.change)}</CardFooter>
          </Card>
        </div>

        <Card className="bg-white border-gray-200">
          <CardHeader>
            <CardTitle className="text-gray-900 font-normal">Sales by Category</CardTitle>
            <CardDescription className="text-gray-700 font-medium">
              Item prices before discounts and shipping
            </CardDescription>
          </CardHeader>
          <CardContent>
            {colored.length === 0 ? (
              <p className="py-12 text-center text-gray-600">No paid orders in this period</p>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-center">
                <CategoryChart data={colored} />
                <ul className="space-y-4">
                  {colored.map((c) => (
                    <li key={c.category}>
                      <div className="flex items-center justify-between mb-1 text-sm text-gray-900">
                        <span className="flex items-center gap-2 font-medium">
                          <span className="w-3 h-3 rounded-full" style={{ backgroundColor: c.color }} />
                          {c.category}
                        </span>
                        <span className="font-semibold">{formatRupiah(c.sales)}</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                          className="h-2 rounded-full"
                          style={{ width: `${c.percentage}%`, backgroundColor: c.color }}
                        />
                      </div>
                      <p className="mt-1 text-xs text-gray-600">{c.percentage}% of total sales</p>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
