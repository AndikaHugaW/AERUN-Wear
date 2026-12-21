import { useId } from "react";

export const inputClass =
  "w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent bg-white text-gray-900 placeholder:text-gray-500";

/** Label + kontrol. `children` menerima id supaya label dan input tersambung. */
export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: (id: string) => React.ReactNode;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-normal text-gray-900 mb-2">
        {label}
      </label>
      {children(id)}
      {hint && <p className="mt-1 text-xs text-gray-600">{hint}</p>}
    </div>
  );
}

export function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">
      {message}
    </div>
  );
}

/** Isi input angka → number, atau null jika kosong. */
export const toNumberOrNull = (value: string): number | null => (value.trim() === "" ? null : Number(value));
/** Isi input angka yang wajib diisi; kosong menjadi NaN supaya ditolak validasi server. */
export const toNumber = (value: string): number => (value.trim() === "" ? Number.NaN : Number(value));
