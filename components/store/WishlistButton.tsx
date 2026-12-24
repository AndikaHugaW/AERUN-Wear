"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useT } from "@/components/LocaleProvider";
import { authHref } from "@/lib/auth/constants";
import { setWishlist } from "@/lib/store/account";

export default function WishlistButton({
  productId,
  slug,
  saved: initialSaved,
  signedIn,
  iconOnly = false,
}: {
  productId: string;
  slug: string;
  saved: boolean;
  signedIn: boolean;
  iconOnly?: boolean;
}) {
  const router = useRouter();
  const t = useT();
  const [saved, setSaved] = useState(initialSaved);
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();
  const signInUrl = authHref(`/products/${slug}`);
  const label = t(saved ? "Hapus dari Wishlist" : "Simpan ke Wishlist");

  const toggle = () => {
    if (!signedIn) {
      router.push(signInUrl, { scroll: false });
      return;
    }
    setFailed(false);
    startTransition(async () => {
      try {
        if (await setWishlist(productId, !saved)) setSaved(!saved);
        else router.push(signInUrl, { scroll: false });
      } catch {
        setFailed(true);
      }
    });
  };

  return (
    <div>
      <button
        type="button"
        onClick={toggle}
        disabled={pending}
        aria-label={iconOnly ? label : undefined}
        className={`inline-flex items-center gap-2 text-sm font-medium text-gray-900 hover:text-gray-600 transition-colors disabled:opacity-50 ${
          iconOnly ? "p-3" : ""
        }`}
      >
        <svg
          className="w-5 h-5"
          fill={saved ? "currentColor" : "none"}
          stroke="currentColor"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={iconOnly ? 1.5 : 2}
            d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
          />
        </svg>
        {!iconOnly && label}
      </button>
      {failed && (
        <p role="alert" className="mt-2 text-sm text-red-600">
          {t("Wishlist gagal diperbarui. Coba lagi.")}
        </p>
      )}
    </div>
  );
}
