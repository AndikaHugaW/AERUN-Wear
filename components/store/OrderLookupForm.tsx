"use client";

import { useFormState, useFormStatus } from "react-dom";
import { lookupOrder, type LookupState } from "@/lib/store/actions";

const inputClass =
  "w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full bg-black text-white py-3 px-6 rounded-lg font-semibold hover:bg-gray-800 transition-colors disabled:bg-gray-300 disabled:text-gray-600"
    >
      {pending ? "Mencari…" : "Lacak Pesanan"}
    </button>
  );
}

export default function OrderLookupForm({ defaultCode = "" }: { defaultCode?: string }) {
  const [state, action] = useFormState<LookupState, FormData>(lookupOrder, { code: defaultCode });

  return (
    <form action={action} className="space-y-4" noValidate>
      <div>
        <label htmlFor="code" className="block text-sm font-medium text-gray-900 mb-2">
          Kode order
        </label>
        <input
          id="code"
          name="code"
          defaultValue={state.code}
          placeholder="AER-251221-XXXX"
          autoComplete="off"
          required
          className={`${inputClass} uppercase`}
        />
      </div>
      <div>
        <label htmlFor="email" className="block text-sm font-medium text-gray-900 mb-2">
          Email saat checkout
        </label>
        <input
          id="email"
          name="email"
          type="email"
          defaultValue={state.email}
          autoComplete="email"
          required
          className={inputClass}
        />
      </div>
      {state.error && (
        <p role="alert" className="text-sm text-red-600">
          {state.error}
        </p>
      )}
      <SubmitButton />
    </form>
  );
}
