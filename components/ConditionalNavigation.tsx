"use client";

import { usePathname } from "next/navigation";
import type { Taxonomy } from "@/lib/store/catalog";
import Navigation from "./Navigation";

export default function ConditionalNavigation({
  customerName,
  wishlistCount,
  categories,
  preOrderImage,
}: {
  customerName: string | null;
  wishlistCount: number;
  categories: Taxonomy[];
  preOrderImage: string | null;
}) {
  const pathname = usePathname();
  // Halaman admin punya layout sendiri.
  if (pathname?.startsWith("/admin")) return null;
  return (
    <Navigation
      customerName={customerName}
      wishlistCount={wishlistCount}
      categories={categories}
      preOrderImage={preOrderImage}
    />
  );
}
