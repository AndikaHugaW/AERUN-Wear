"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { orderAction } from "@/app/admin/(panel)/actions";
import { ORDER_ACTION_LABELS, type OrderAction } from "@/lib/admin/order-rules";
import { FormError } from "./fields";

const CONFIRM: Record<OrderAction, string> = {
  mark_paid: "Mark this order as paid? Only do this after the payment has arrived.",
  ship: "Mark this order as shipped?",
  complete: "Mark this order as completed?",
  cancel: "Cancel this order? Stock and voucher usage will be returned. This cannot be undone.",
  refund: "Mark this order as refunded? This only records it; transfer the money yourself.",
};

export default function OrderActions({ orderId, actions }: { orderId: string; actions: OrderAction[] }) {
  const router = useRouter();
  const [running, setRunning] = useState<OrderAction | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = async (action: OrderAction) => {
    if (!confirm(CONFIRM[action])) return;
    setRunning(action);
    setError(null);
    try {
      const result = await orderAction(orderId, action);
      if (!result.ok) {
        setError(result.error);
        router.refresh();
      }
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    }
    setRunning(null);
  };

  if (actions.length === 0 && !error) {
    return <p className="text-sm text-gray-600">No further action is needed for this order.</p>;
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-3">
        {actions.map((action) => (
          <button
            key={action}
            type="button"
            onClick={() => run(action)}
            disabled={running !== null}
            className={`px-4 py-2 rounded-lg text-sm font-normal transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
              action === "cancel"
                ? "border border-red-200 text-red-600 hover:bg-red-50"
                : "bg-black text-white hover:bg-gray-800"
            }`}
          >
            {running === action ? "Saving..." : ORDER_ACTION_LABELS[action]}
          </button>
        ))}
      </div>
      <FormError message={error} />
    </div>
  );
}
