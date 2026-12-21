"use client";

import { usePathname } from "next/navigation";
import Navigation from "./Navigation";

export default function ConditionalNavigation({
  customerName,
  wishlistCount,
}: {
  customerName: string | null;
  wishlistCount: number;
}) {
  const pathname = usePathname();
  // Halaman admin punya layout sendiri.
  if (pathname?.startsWith("/admin")) return null;
  return <Navigation customerName={customerName} wishlistCount={wishlistCount} />;
}
