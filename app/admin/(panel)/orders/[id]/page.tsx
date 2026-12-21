import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import OrderActions from "@/components/admin/OrderActions";
import StatusBadge from "@/components/admin/StatusBadge";
import { formatDateTime } from "@/lib/admin/dates";
import { availableActions, ORDER_STATUS_LABELS, PAYMENT_STATUS_LABELS } from "@/lib/admin/order-rules";
import { getAdminOrder } from "@/lib/admin/orders";
import { requireAdmin } from "@/lib/auth/session";
import { formatRupiah } from "@/lib/config";
import { PLACEHOLDER_IMAGE } from "@/lib/store/catalog";

const cardClass = "bg-white border border-gray-200 rounded-xl p-6";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-gray-600">{label}</dt>
      <dd className="text-gray-900 text-right">{children}</dd>
    </div>
  );
}

export default async function AdminOrderDetail({ params }: { params: { id: string } }) {
  await requireAdmin();
  const found = z.uuid().safeParse(params.id).success ? await getAdminOrder(params.id) : null;
  if (!found) notFound();
  const { order, items } = found;

  return (
    <div className="p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        <Link href="/admin/orders" className="inline-block text-gray-600 hover:text-gray-900">
          ← Back to Orders
        </Link>

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-normal text-gray-900 mb-1">{order.code}</h1>
            <p className="text-sm text-gray-600">{formatDateTime(order.createdAt)}</p>
          </div>
          <div className="flex gap-2">
            <StatusBadge status={order.paymentStatus} label={PAYMENT_STATUS_LABELS[order.paymentStatus]} />
            <StatusBadge status={order.orderStatus} label={ORDER_STATUS_LABELS[order.orderStatus]} />
          </div>
        </div>

        <section className={cardClass}>
          <h2 className="text-sm font-medium text-gray-900 mb-4">Update Order</h2>
          <OrderActions orderId={order.id} actions={availableActions(order)} />
        </section>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <section className={`${cardClass} text-sm`}>
            <h2 className="font-medium text-gray-900 mb-3">Customer Information</h2>
            <dl className="space-y-2">
              <Row label="Name">{order.customerName}</Row>
              <Row label="Email">
                <a href={`mailto:${order.customerEmail}`} className="underline break-all">
                  {order.customerEmail}
                </a>
              </Row>
              <Row label="WhatsApp">
                <a
                  href={`https://wa.me/${order.customerWhatsapp}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline"
                >
                  +{order.customerWhatsapp}
                </a>
              </Row>
            </dl>
          </section>
          <section className={`${cardClass} text-sm`}>
            <h2 className="font-medium text-gray-900 mb-3">Shipping Address</h2>
            <p className="text-gray-900 whitespace-pre-line">{order.shippingAddress}</p>
            <p className="text-gray-900">
              {order.shippingCity}, {order.shippingProvince} {order.shippingPostalCode}
            </p>
            {order.notes && <p className="mt-3 text-gray-600 whitespace-pre-line">Notes: {order.notes}</p>}
          </section>
        </div>

        <section className={cardClass}>
          <h2 className="text-sm font-medium text-gray-900 mb-4">Order Items ({items.length})</h2>
          <ul className="space-y-3">
            {items.map((item) => (
              <li key={item.id} className="flex items-center gap-4 p-4 bg-gray-50 rounded-lg text-sm">
                <div className="relative w-20 h-20 bg-white rounded-lg overflow-hidden flex-shrink-0">
                  <Image
                    src={item.imageUrl ?? PLACEHOLDER_IMAGE}
                    alt=""
                    fill
                    sizes="80px"
                    className="object-cover"
                    unoptimized
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-gray-900 mb-1">{item.productName}</div>
                  <div className="text-gray-600">
                    {item.size} · {item.color} · Qty: {item.quantity}
                  </div>
                  {item.availability === "pre_order" && (
                    <div className="text-xs text-gray-600 mt-1">
                      Pre-Order{item.preOrderEstimate && ` · ${item.preOrderEstimate}`}
                    </div>
                  )}
                </div>
                <div className="text-right">
                  <div className="font-medium text-gray-900">{formatRupiah(item.unitPrice * item.quantity)}</div>
                  <div className="text-xs text-gray-600">{formatRupiah(item.unitPrice)} each</div>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <section className={`${cardClass} text-sm`}>
            <h2 className="font-medium text-gray-900 mb-3">Order Summary</h2>
            <dl className="space-y-2">
              <Row label="Subtotal">{formatRupiah(order.subtotal)}</Row>
              {order.discountAmount > 0 && (
                <Row label={`Discount${order.discountCode ? ` (${order.discountCode})` : ""}`}>
                  -{formatRupiah(order.discountAmount)}
                </Row>
              )}
              <Row label="Shipping">{order.shippingCost > 0 ? formatRupiah(order.shippingCost) : "Free"}</Row>
              <div className="border-t border-gray-200 pt-2 font-medium">
                <Row label="Total">{formatRupiah(order.total)}</Row>
              </div>
            </dl>
          </section>
          <section className={`${cardClass} text-sm`}>
            <h2 className="font-medium text-gray-900 mb-3">Payment</h2>
            <dl className="space-y-2">
              <Row label="Method">{order.paymentMethod ?? "Not set"}</Row>
              {order.paymentReference && <Row label="Reference">{order.paymentReference}</Row>}
              {order.paidAt && <Row label="Paid">{formatDateTime(order.paidAt)}</Row>}
              {order.orderStatus === "awaiting_payment" && order.paymentExpiresAt && (
                <Row label="Pay before">{formatDateTime(order.paymentExpiresAt)}</Row>
              )}
            </dl>
          </section>
        </div>
      </div>
    </div>
  );
}
