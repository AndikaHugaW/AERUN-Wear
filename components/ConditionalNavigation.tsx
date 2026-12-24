"use client";

import { usePathname } from "next/navigation";
import type { Taxonomy } from "@/lib/store/catalog";
import { isProductPage } from "@/lib/utils";
import AnnouncementBar from "./AnnouncementBar";
import Navigation from "./Navigation";

export default function ConditionalNavigation({
  customerName,
  wishlistCount,
  categories,
}: {
  customerName: string | null;
  wishlistCount: number;
  categories: Taxonomy[];
}) {
  const pathname = usePathname();
  // Halaman admin punya layout sendiri.
  if (pathname?.startsWith("/admin")) return null;
  return (
    <>
      {pathname && isProductPage(pathname) && <AnnouncementBar />}
      <Navigation customerName={customerName} wishlistCount={wishlistCount} categories={categories} />
    </>
  );
}
