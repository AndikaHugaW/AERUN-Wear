import type { Order } from "@/lib/db/schema";

// Aturan perubahan status pesanan. Murni (tanpa database), dipakai halaman admin dan transaksinya.

export const ORDER_ACTIONS = ["mark_paid", "ship", "complete", "cancel", "refund"] as const;
export type OrderAction = (typeof ORDER_ACTIONS)[number];

export const ORDER_ACTION_LABELS: Record<OrderAction, string> = {
  mark_paid: "Mark as Paid",
  ship: "Mark as Shipped",
  complete: "Mark as Completed",
  cancel: "Cancel Order",
  refund: "Mark as Refunded",
};

export const ORDER_STATUS_LABELS: Record<Order["orderStatus"], string> = {
  awaiting_payment: "Awaiting payment",
  processing: "Processing",
  shipped: "Shipped",
  completed: "Completed",
  cancelled: "Cancelled",
};

export const PAYMENT_STATUS_LABELS: Record<Order["paymentStatus"], string> = {
  unpaid: "Unpaid",
  pending: "Pending",
  paid: "Paid",
  expired: "Expired",
  refunded: "Refunded",
};

export function availableActions({
  orderStatus,
  paymentStatus,
}: Pick<Order, "orderStatus" | "paymentStatus">): OrderAction[] {
  switch (orderStatus) {
    case "awaiting_payment":
      return ["mark_paid", "cancel"];
    case "processing":
      return paymentStatus === "paid" ? ["ship", "cancel"] : ["mark_paid", "cancel"];
    case "shipped":
      return ["complete"];
    case "cancelled":
      return paymentStatus === "paid" ? ["refund"] : [];
    case "completed":
      return [];
  }
}
