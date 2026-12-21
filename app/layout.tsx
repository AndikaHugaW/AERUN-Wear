import type { Metadata } from "next";
import "./globals.css";
import ConditionalNavigation from "@/components/ConditionalNavigation";
import Footer from "@/components/Footer";
import { getCurrentCustomer } from "@/lib/auth/customer-session";
import { STORE_NAME } from "@/lib/config";
import { countWishlist } from "@/lib/store/catalog";
// Import font Nippo dari Figma
import localFont from "next/font/local";

// Konfigurasi Font Nippo dari Figma
const nippo = localFont({
  src: [
    {
      path: "../public/fonts/Nippo-Regular.otf",
      weight: "400",
      style: "normal",
    },
    {
      path: "../public/fonts/Nippo-Bold.otf",
      weight: "700",
      style: "normal",
    },
    {
      path: "../public/fonts/Nippo-Light.otf",
      weight: "300",
      style: "normal",
    },
    {
      path: "../public/fonts/Nippo-Medium.otf",
      weight: "500",
      style: "normal",
    },
    {
      path: "../public/fonts/Nippo-Extralight.otf",
      weight: "200",
      style: "normal",
    },
  ],
  variable: "--font-nippo",
  display: "swap",
});

const pavelt = localFont({
  src: "../public/fonts/Pavelt.otf",
  variable: "--font-pavelt",
  display: "swap",
});

export const metadata: Metadata = {
  title: STORE_NAME,
  description: "Pakaian lari: jersey, celana, dan kaos kaki ready stock, serta jaket pre-order.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const customer = await getCurrentCustomer();
  const wishlistCount = customer ? await countWishlist(customer.id) : 0;
  return (
    <html lang="id">
      <body className={`${nippo.variable} ${pavelt.variable}`}>
        {/* ConditionalNavigation will handle its own logic to hide on admin pages */}
        <ConditionalNavigation customerName={customer?.name ?? null} wishlistCount={wishlistCount} />
        <div id="konten">{children}</div>
        <Footer />
      </body>
    </html>
  );
}

