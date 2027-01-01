import type { Metadata } from "next";
import { Suspense } from "react";
import "./globals.css";
import ConditionalNavigation from "@/components/ConditionalNavigation";
import Footer from "@/components/Footer";
import { LocaleProvider } from "@/components/LocaleProvider";
import AuthModal from "@/components/store/AuthModal";
import { getCurrentCustomer } from "@/lib/auth/customer-session";
import { STORE_NAME } from "@/lib/config";
import { getLocale, getT } from "@/lib/i18n/server";
import { countWishlist, listCategories } from "@/lib/store/catalog";
import localFont from "next/font/local";

const satoshi = localFont({
  src: [
    { path: "../public/fonts/Satoshi-Light.otf", weight: "300", style: "normal" },
    { path: "../public/fonts/Satoshi-Regular.otf", weight: "400", style: "normal" },
    { path: "../public/fonts/Satoshi-Medium.otf", weight: "500", style: "normal" },
    { path: "../public/fonts/Satoshi-Bold.otf", weight: "700", style: "normal" },
    { path: "../public/fonts/Satoshi-BoldItalic.otf", weight: "700", style: "italic" },
    { path: "../public/fonts/Satoshi-Black.otf", weight: "900", style: "normal" },
  ],
  variable: "--font-satoshi",
  display: "swap",
});

const pavelt = localFont({
  src: "../public/fonts/Pavelt.otf",
  variable: "--font-pavelt",
  display: "swap",
});

export const generateMetadata = (): Metadata => ({
  title: STORE_NAME,
  description: getT()("Pakaian lari: jersey, celana, dan kaos kaki ready stock, serta jaket pre-order."),
  icons: { icon: "/favicon/favicon.svg" },
});

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [customer, categories] = await Promise.all([getCurrentCustomer(), listCategories()]);
  const wishlistCount = customer ? await countWishlist(customer.id) : 0;
  const locale = getLocale();
  return (
    <html lang={locale}>
      <body className={`${satoshi.variable} ${pavelt.variable}`}>
        <LocaleProvider initial={locale}>
          {/* ConditionalNavigation will handle its own logic to hide on admin pages */}
          <ConditionalNavigation
            customerName={customer?.name ?? null}
            wishlistCount={wishlistCount}
            categories={categories}
          />
          <div id="konten">{children}</div>
          <Footer categories={categories} />
          <Suspense fallback={null}>
            <AuthModal signedIn={customer !== null} />
          </Suspense>
        </LocaleProvider>
      </body>
    </html>
  );
}

