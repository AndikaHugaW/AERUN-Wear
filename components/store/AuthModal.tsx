"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { useT } from "@/components/LocaleProvider";
import AuthForm from "@/components/store/AuthForm";
import { authHref, safeCustomerRedirect } from "@/lib/auth/constants";

/** Modal masuk/daftar. Terbuka saat URL berisi `?auth=sign-in` atau `?auth=sign-up` (lihat authHref). */
export default function AuthModal({ signedIn }: { signedIn: boolean }) {
  const router = useRouter();
  const t = useT();
  const pathname = usePathname() ?? "/";
  const searchParams = useSearchParams();
  const dialogRef = useRef<HTMLDialogElement>(null);

  const auth = searchParams.get("auth");
  const mode = auth === "sign-in" || auth === "sign-up" ? auth : null;
  const open = mode !== null && !signedIn;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (open && dialog && !dialog.open) dialog.showModal();
  }, [open]);

  if (!mode || signedIn) return null;

  // Alamat halaman di belakang modal, tanpa parameter milik modal.
  const rest = new URLSearchParams(searchParams.toString());
  ["auth", "next", "reason"].forEach((key) => rest.delete(key));
  const query = rest.toString();
  const pageUrl = query ? `${pathname}?${query}` : pathname;
  const next = safeCustomerRedirect(searchParams.get("next") ?? pageUrl);

  const close = () => router.replace(pageUrl, { scroll: false });
  const notice =
    mode === "sign-in" && searchParams.get("reason") === "cart"
      ? t("Masuk dulu untuk menambahkan produk ke keranjang. Setelah masuk, kamu kembali ke halaman produk tadi.")
      : undefined;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="auth-title"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
      className="w-[calc(100%-2rem)] max-w-md max-h-[calc(100%-2rem)] overflow-y-auto rounded-lg bg-white p-0 text-gray-900 backdrop:bg-black/60"
    >
      <div className="relative p-6 sm:p-8">
        <AuthForm
          key={mode}
          mode={mode}
          next={next}
          notice={notice}
          switchHref={authHref(next, mode === "sign-in" ? "sign-up" : "sign-in", pageUrl)}
        />
        {/* Diletakkan terakhir supaya fokus awal jatuh ke kolom pertama, bukan tombol tutup. */}
        <button
          type="button"
          onClick={close}
          aria-label={t("Tutup")}
          className="absolute right-3 top-3 p-2 rounded-lg hover:bg-gray-100 transition-colors"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" d="M6 18 18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </dialog>
  );
}
