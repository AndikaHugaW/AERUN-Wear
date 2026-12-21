import Image from "next/image";
import Link from "next/link";
import AutoRefresh from "@/components/admin/AutoRefresh";
import StatusBadge from "@/components/admin/StatusBadge";
import { formatDateTime } from "@/lib/admin/dates";
import { ORDER_STATUS_LABELS, PAYMENT_STATUS_LABELS } from "@/lib/admin/order-rules";
import { isOrderStatus, listAdminOrders, ORDERS_PER_PAGE, type OrderStatus } from "@/lib/admin/orders";
import { requireAdmin } from "@/lib/auth/session";
import { formatRupiah } from "@/lib/config";
import { ORDER_STATUSES } from "@/lib/db/schema";
import { PLACEHOLDER_IMAGE } from "@/lib/store/catalog";

type SearchParams = Record<string, string | string[] | undefined>;

function ordersHref(params: { status?: OrderStatus; q?: string; page?: number }): string {
  const query = new URLSearchParams();
  if (params.status) query.set("status", params.status);
  if (params.q) query.set("q", params.q);
  if (params.page && params.page > 1) query.set("page", String(params.page));
  const qs = query.toString();
  return qs ? `/admin/orders?${qs}` : "/admin/orders";
}

export default async function AdminOrders({ searchParams }: { searchParams: SearchParams }) {
  await requireAdmin();
  const status = isOrderStatus(searchParams.status) ? searchParams.status : undefined;
  const q = typeof searchParams.q === "string" ? searchParams.q.trim().slice(0, 100) || undefined : undefined;
  const page = Math.min(10_000, Math.max(1, Number.parseInt(String(searchParams.page ?? "1"), 10) || 1));
  const { rows, counts, all } = await listAdminOrders({ status, q, page });
  const hasNext = page * ORDERS_PER_PAGE < (status ? counts[status] : all);

  const filters: { value: OrderStatus | undefined; label: string; count: number }[] = [
    { value: undefined, label: "All", count: all },
    ...ORDER_STATUSES.map((s) => ({ value: s, label: ORDER_STATUS_LABELS[s], count: counts[s] })),
  ];

  return (
    <div className="p-6">
      <AutoRefresh />
      <div className="max-w-7xl mx-auto">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-normal text-gray-900 mb-1">Orders Management</h1>
            <p className="text-sm text-gray-600 font-normal">Manage and track all customer orders</p>
          </div>
          <form action="/admin/orders" className="flex gap-2">
            {status && <input type="hidden" name="status" value={status} />}
            <input
              type="search"
              name="q"
              aria-label="Search orders"
              defaultValue={q}
              placeholder="Order code, name, email, WhatsApp"
              className="w-72 px-4 py-2 border border-gray-300 rounded-lg text-sm text-gray-900 bg-white focus:ring-2 focus:ring-black focus:border-transparent"
            />
            <button type="submit" className="px-4 py-2 bg-black text-white rounded-lg text-sm hover:bg-gray-800">
              Search
            </button>
          </form>
        </div>

        <nav aria-label="Filter by status" className="mb-6 flex flex-wrap items-center gap-3">
          {filters.map((f) => {
            const active = status === f.value;
            return (
              <Link
                key={f.label}
                href={ordersHref({ status: f.value, q })}
                aria-current={active ? "page" : undefined}
                className={`px-4 py-2 rounded-lg text-sm font-normal transition-all ${
                  active
                    ? "bg-black text-white shadow-sm"
                    : "bg-white text-gray-700 border border-gray-200 hover:bg-gray-50"
                }`}
              >
                {f.label}
                {f.count > 0 && (
                  <span className={`ml-2 px-1.5 py-0.5 rounded text-xs ${active ? "bg-white/20" : "bg-gray-100"}`}>
                    {f.count}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {rows.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-200 p-12 text-center text-gray-600">
            {q ? `No orders match "${q}".` : "No orders found."}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {rows.map((order) => (
              <Link
                key={order.id}
                href={`/admin/orders/${order.id}`}
                className="block bg-white rounded-xl border border-gray-200 p-5 hover:shadow-md transition-all"
              >
                <div className="flex items-start justify-between gap-4 mb-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="relative w-16 h-16 bg-gray-100 rounded-lg overflow-hidden flex-shrink-0">
                      <Image
                        src={order.imageUrl ?? PLACEHOLDER_IMAGE}
                        alt=""
                        fill
                        sizes="64px"
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="font-medium text-gray-900 mb-1">{order.code}</div>
                      <div className="text-sm text-gray-600 truncate">{order.firstItemName}</div>
                    </div>
                  </div>
                  <div className="flex flex-wrap justify-end gap-2">
                    {order.hasPreOrder && <StatusBadge status="pre_order" label="Pre-Order" />}
                    <StatusBadge
                      status={order.paymentStatus}
                      label={PAYMENT_STATUS_LABELS[order.paymentStatus]}
                    />
                    <StatusBadge status={order.orderStatus} label={ORDER_STATUS_LABELS[order.orderStatus]} />
                  </div>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div className="min-w-0">
                    <div className="text-gray-600 mb-1">Customer</div>
                    <div className="font-medium text-gray-900 truncate">{order.customerName}</div>
                    <div className="text-gray-600 text-xs truncate">{order.customerEmail}</div>
                  </div>
                  <div>
                    <div className="text-gray-600 mb-1">Quantity</div>
                    <div className="font-medium text-gray-900">{order.quantity}</div>
                  </div>
                  <div>
                    <div className="text-gray-600 mb-1">Total</div>
                    <div className="font-medium text-gray-900">{formatRupiah(order.total)}</div>
                  </div>
                  <div>
                    <div className="text-gray-600 mb-1">Date</div>
                    <div className="font-medium text-gray-900">{formatDateTime(order.createdAt)}</div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}

        {(page > 1 || hasNext) && (
          <nav aria-label="Pages" className="mt-6 flex items-center justify-between text-sm text-gray-900">
            {page > 1 ? <Link href={ordersHref({ status, q, page: page - 1 })}>← Newer</Link> : <span />}
            <span className="text-gray-600">Page {page}</span>
            {hasNext ? <Link href={ordersHref({ status, q, page: page + 1 })}>Older →</Link> : <span />}
          </nav>
        )}
      </div>
    </div>
  );
}
