"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Mengambil ulang data saat tab kembali terlihat. Tanpa timer, supaya database Neon bisa tidur. */
export default function AutoRefresh() {
  const router = useRouter();

  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    document.addEventListener("visibilitychange", refresh);
    return () => document.removeEventListener("visibilitychange", refresh);
  }, [router]);

  return null;
}
