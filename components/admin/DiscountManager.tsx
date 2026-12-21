"use client";

import { useEffect, useState } from "react";
import { deleteDiscountAction, saveDiscountAction } from "@/app/admin/(panel)/actions";
import { formatRupiah } from "@/lib/config";
import DeleteButton from "./DeleteButton";
import { Field, FormError, inputClass, toNumber, toNumberOrNull } from "./fields";
import StatusBadge from "./StatusBadge";

export type DiscountRow = {
  id: string;
  code: string;
  name: string;
  type: "percentage" | "fixed";
  value: number;
  minPurchase: number;
  maxDiscount: number | null;
  /** YYYY-MM-DD (WIB) */
  startDate: string;
  endDate: string;
  period: string;
  usageLimit: number | null;
  usedCount: number;
  isActive: boolean;
  status: "active" | "scheduled" | "expired" | "inactive";
};

const STATUS_LABELS = { active: "Active", scheduled: "Scheduled", expired: "Expired", inactive: "Inactive" };

const toForm = (d?: DiscountRow) => ({
  code: d?.code ?? "",
  name: d?.name ?? "",
  type: d?.type ?? ("percentage" as DiscountRow["type"]),
  value: d ? String(d.value) : "",
  minPurchase: d?.minPurchase ? String(d.minPurchase) : "",
  maxDiscount: d?.maxDiscount ? String(d.maxDiscount) : "",
  startDate: d?.startDate ?? "",
  endDate: d?.endDate ?? "",
  usageLimit: d?.usageLimit ? String(d.usageLimit) : "",
  isActive: d?.isActive ?? true,
});

function DiscountModal({ discount, onClose }: { discount?: DiscountRow; onClose: () => void }) {
  const [form, setForm] = useState(() => toForm(discount));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));
  const isPercentage = form.type === "percentage";

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const result = await saveDiscountAction(discount?.id ?? null, {
        ...form,
        value: toNumber(form.value),
        minPurchase: toNumberOrNull(form.minPurchase) ?? 0,
        maxDiscount: isPercentage ? toNumberOrNull(form.maxDiscount) : null,
        usageLimit: toNumberOrNull(form.usageLimit),
      });
      if (result.ok) {
        onClose();
        return;
      }
      setError(result.error);
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    }
    setSaving(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="discount-modal-title"
        className="bg-white rounded-lg shadow-2xl w-full max-w-md max-h-[85vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between flex-shrink-0">
          <h2 id="discount-modal-title" className="text-xl font-medium text-gray-900">
            {discount ? "Edit Discount" : "Create Discount"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="text-gray-500 hover:text-gray-700 transition-colors rounded-full p-1 hover:bg-gray-100"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto flex-1 px-6 py-4 space-y-4">
          <Field label="Discount Code *">
            {(id) => (
              <input
                id={id}
                type="text"
                required
                autoFocus
                maxLength={30}
                value={form.code}
                onChange={(e) => set({ code: e.target.value.toUpperCase() })}
                className={inputClass}
                placeholder="RUN20"
              />
            )}
          </Field>
          <Field label="Discount Name *">
            {(id) => (
              <input
                id={id}
                type="text"
                required
                maxLength={100}
                value={form.name}
                onChange={(e) => set({ name: e.target.value })}
                className={inputClass}
                placeholder="Race Day Sale"
              />
            )}
          </Field>
          <fieldset>
            <legend className="block text-sm font-normal text-gray-900 mb-2">Discount Type *</legend>
            <div className="flex gap-4 text-sm text-gray-900">
              {(["percentage", "fixed"] as const).map((type) => (
                <label key={type} className="flex items-center gap-2">
                  <input type="radio" name="type" checked={form.type === type} onChange={() => set({ type })} />
                  {type === "percentage" ? "Percentage" : "Fixed Amount"}
                </label>
              ))}
            </div>
          </fieldset>
          <Field label={`Discount Value * ${isPercentage ? "(%)" : "(Rp)"}`}>
            {(id) => (
              <input
                id={id}
                type="number"
                required
                min={1}
                max={isPercentage ? 100 : undefined}
                step={1}
                value={form.value}
                onChange={(e) => set({ value: e.target.value })}
                className={inputClass}
                placeholder={isPercentage ? "20" : "50000"}
              />
            )}
          </Field>
          <Field label="Minimum Purchase (Rp, optional)">
            {(id) => (
              <input
                id={id}
                type="number"
                min={0}
                step={1}
                value={form.minPurchase}
                onChange={(e) => set({ minPurchase: e.target.value })}
                className={inputClass}
                placeholder="200000"
              />
            )}
          </Field>
          {isPercentage && (
            <Field label="Maximum Discount (Rp, optional)">
              {(id) => (
                <input
                  id={id}
                  type="number"
                  min={1}
                  step={1}
                  value={form.maxDiscount}
                  onChange={(e) => set({ maxDiscount: e.target.value })}
                  className={inputClass}
                  placeholder="100000"
                />
              )}
            </Field>
          )}
          <Field label="Start Date *">
            {(id) => (
              <input
                id={id}
                type="date"
                required
                value={form.startDate}
                onChange={(e) => set({ startDate: e.target.value })}
                className={inputClass}
              />
            )}
          </Field>
          <Field label="End Date *" hint="Valid through the end of this day (WIB).">
            {(id) => (
              <input
                id={id}
                type="date"
                required
                min={form.startDate || undefined}
                value={form.endDate}
                onChange={(e) => set({ endDate: e.target.value })}
                className={inputClass}
              />
            )}
          </Field>
          <Field label="Usage Limit (optional)">
            {(id) => (
              <input
                id={id}
                type="number"
                min={1}
                step={1}
                value={form.usageLimit}
                onChange={(e) => set({ usageLimit: e.target.value })}
                className={inputClass}
                placeholder="1000"
              />
            )}
          </Field>
          <label className="flex items-center gap-2 text-sm text-gray-900">
            <input type="checkbox" checked={form.isActive} onChange={(e) => set({ isActive: e.target.checked })} />
            Active
          </label>

          <FormError message={error} />

          <div className="flex gap-3 pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 text-gray-900 rounded-lg font-normal hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 px-4 py-2 bg-black text-white rounded-lg font-medium hover:bg-gray-800 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed"
            >
              {saving ? "Saving..." : discount ? "Update Discount" : "Create Discount"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function DiscountManager({ discounts }: { discounts: DiscountRow[] }) {
  /** undefined = tertutup, null = buat baru. */
  const [editing, setEditing] = useState<DiscountRow | null | undefined>(undefined);
  const [close] = useState(() => () => setEditing(undefined));

  return (
    <>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-medium text-gray-900 mb-2">Discount Management</h1>
          <p className="text-gray-900 font-normal">Create and manage discount codes</p>
        </div>
        <button
          type="button"
          onClick={() => setEditing(null)}
          className="px-5 py-2.5 bg-black text-white rounded-lg hover:bg-gray-800 transition-colors font-normal"
        >
          + Create Discount
        </button>
      </div>

      {discounts.length === 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-12 text-center text-gray-600">
          No discounts yet.
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {discounts.map((d) => (
          <div key={d.id} className="bg-white border border-gray-200 rounded-xl shadow-sm p-6 flex flex-col">
            <div className="flex items-start justify-between gap-3 mb-4">
              <h2 className="text-lg font-medium text-gray-900 break-words min-w-0">{d.name}</h2>
              <StatusBadge status={d.status} label={STATUS_LABELS[d.status]} />
            </div>
            <div className="bg-black text-white p-4 rounded-lg mb-4">
              <div className="text-xs text-white/70 mb-1 font-normal">Code</div>
              <div className="text-2xl font-normal tracking-wide break-all">{d.code}</div>
            </div>
            <dl className="mb-6 text-sm divide-y divide-gray-100">
              <div className="flex justify-between py-3">
                <dt className="text-gray-600">Discount</dt>
                <dd className="text-gray-900">
                  {d.type === "percentage" ? `${d.value}%` : formatRupiah(d.value)}
                  {d.maxDiscount !== null && ` (max ${formatRupiah(d.maxDiscount)})`}
                </dd>
              </div>
              {d.minPurchase > 0 && (
                <div className="flex justify-between py-3">
                  <dt className="text-gray-600">Min. Purchase</dt>
                  <dd className="text-gray-900">{formatRupiah(d.minPurchase)}</dd>
                </div>
              )}
              <div className="flex justify-between py-3">
                <dt className="text-gray-600">Valid Period</dt>
                <dd className="text-gray-900 text-right">{d.period}</dd>
              </div>
              <div className="flex justify-between py-3">
                <dt className="text-gray-600">Usage</dt>
                <dd className="text-gray-900">
                  {d.usedCount}
                  {d.usageLimit !== null && ` / ${d.usageLimit}`}
                </dd>
              </div>
            </dl>
            <div className="mt-auto flex gap-2 pt-4 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setEditing(d)}
                className="flex-1 px-4 py-2.5 border border-gray-300 rounded-lg text-sm font-normal text-gray-900 hover:bg-gray-50 transition-colors"
              >
                Edit
              </button>
              <DeleteButton
                id={d.id}
                action={deleteDiscountAction}
                confirmText={`Are you sure you want to delete discount "${d.code}"?`}
                className="flex-1 px-4 py-2.5 bg-red-600 text-white rounded-lg text-sm font-normal hover:bg-red-700 transition-colors"
              />
            </div>
          </div>
        ))}
      </div>

      {editing !== undefined && <DiscountModal discount={editing ?? undefined} onClose={close} />}
    </>
  );
}
