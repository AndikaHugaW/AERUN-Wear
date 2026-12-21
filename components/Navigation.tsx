"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { SIGN_IN_PATH, SIGN_UP_PATH } from "@/lib/auth/constants";
import { clearCart, setVoucherCode, useCartCount } from "@/lib/cart/store";
import { CATEGORY_LABELS, STORE_NAME } from "@/lib/config";
import { signOut } from "@/lib/store/account";

type GenderTab = "men" | "women";

const CATEGORIES = Object.entries(CATEGORY_LABELS) as [keyof typeof CATEGORY_LABELS, string][];

const NAV_ITEMS = [
  { href: "/", label: "Home" },
  { href: "/products", label: "Produk", hasDropdown: true },
  { href: "/service", label: "Bantuan" },
  { href: "/blog", label: "Blog" },
  { href: "/track", label: "Lacak Pesanan" },
];

function CartLink() {
  const count = useCartCount();
  return (
    <Link
      href="/cart"
      className="relative p-2 hover:bg-gray-100 rounded-lg transition-colors"
      aria-label={count > 0 ? `Keranjang, ${count} item` : "Keranjang"}
    >
      <svg className="w-5 h-5 text-gray-900" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
      </svg>
      {count > 0 && (
        <span className="absolute -top-1 -right-1 min-w-[1rem] h-4 bg-red-500 text-white text-xs rounded-full flex items-center justify-center font-medium px-1">
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}

function WishlistLink() {
  return (
    <Link href="/wishlist" className="p-2 hover:bg-gray-100 rounded-lg transition-colors" aria-label="Wishlist">
      <svg className="w-5 h-5 text-gray-900" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
      </svg>
    </Link>
  );
}

function AccountButtons({ customerName }: { customerName: string | null }) {
  const pathname = usePathname() ?? "/";

  if (customerName) {
    // Keranjang ada di browser ini; dikosongkan supaya tidak terlihat oleh pengguna berikutnya.
    const emptyCart = () => {
      clearCart();
      setVoucherCode("");
    };
    return (
      <div className="flex items-center gap-3 text-sm text-gray-900">
        <span className="max-w-[7rem] truncate font-medium" title={customerName}>
          {customerName}
        </span>
        <form action={signOut} onSubmit={emptyCart}>
          <button type="submit" className="font-light underline hover:text-gray-600 transition-colors">
            Keluar
          </button>
        </form>
      </div>
    );
  }

  const onAuthPage = pathname === SIGN_IN_PATH || pathname === SIGN_UP_PATH;
  const query = onAuthPage ? "" : `?next=${encodeURIComponent(pathname)}`;
  return (
    <div className="flex items-center gap-3">
      <Link
        href={`${SIGN_IN_PATH}${query}`}
        className="group relative inline-block text-sm font-medium text-black"
      >
        <span className="absolute inset-0 border border-black"></span>
        <span className="block border border-black bg-white px-4 py-2 transition-transform group-hover:-translate-x-1 group-hover:-translate-y-1">
          Masuk
        </span>
      </Link>
      <Link
        href={`${SIGN_UP_PATH}${query}`}
        className="group relative inline-block text-sm font-medium text-white"
      >
        <span className="absolute inset-0 border border-black"></span>
        <span className="block border border-black bg-black px-4 py-2 transition-transform group-hover:-translate-x-1 group-hover:-translate-y-1">
          Daftar
        </span>
      </Link>
    </div>
  );
}

function SearchForm({ onDone }: { onDone?: () => void }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        const q = query.trim();
        router.push(q ? `/products?q=${encodeURIComponent(q)}` : "/products");
        onDone?.();
      }}
      className="flex items-center bg-gray-100 rounded-full p-1 pl-4"
    >
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Cari produk"
        aria-label="Cari produk"
        className="bg-transparent border-none outline-none text-sm w-full text-gray-600 placeholder-gray-400"
      />
      <button type="submit" className="bg-black hover:bg-gray-800 text-white p-2 rounded-full transition-colors" aria-label="Cari">
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
      </button>
    </form>
  );
}

export default function Navigation({ customerName }: { customerName: string | null }) {
  const pathname = usePathname() ?? "/";
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [gender, setGender] = useState<GenderTab>("men");
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setMenuOpen(false);
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
  }, []);

  const openMenu = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setMenuOpen(true);
  };
  const scheduleClose = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setMenuOpen(false), 250);
  };

  const isActive = (href: string) => pathname === href || (href !== "/" && pathname.startsWith(href));

  return (
    <nav className="bg-white shadow-md sticky top-0 z-50">
      <div className="w-full px-6 sm:px-8 lg:px-12 xl:px-16 2xl:px-24">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center gap-12">
            <div className="flex-shrink-0">
              <Link href="/" className="flex items-center">
                <span className="text-xl font-bold text-black whitespace-nowrap">{STORE_NAME}</span>
              </Link>
            </div>
            <div className="hidden md:block">
              <div className="flex items-baseline space-x-8">
                {NAV_ITEMS.map((item) => {
                  const active = isActive(item.href);
                  const link = (
                    <Link
                      href={item.href}
                      className={`group relative text-gray-900 text-sm transition-colors ${
                        active ? "font-bold" : "font-light"
                      }`}
                    >
                      {item.label}
                      <span
                        className={`absolute left-0 -bottom-1 h-0.5 bg-black transition-all duration-300 ${
                          active || (item.hasDropdown && menuOpen) ? "w-full" : "w-0 group-hover:w-full"
                        }`}
                      ></span>
                    </Link>
                  );
                  if (!item.hasDropdown) return <div key={item.href}>{link}</div>;

                  return (
                    <div
                      key={item.href}
                      className="relative"
                      onMouseEnter={openMenu}
                      onMouseLeave={scheduleClose}
                      onFocus={openMenu}
                      onBlur={scheduleClose}
                    >
                      {link}
                      {menuOpen && (
                        <div className="fixed left-0 top-16 w-screen bg-white shadow-xl border-t border-gray-200 z-50">
                          <div className="w-full px-6 sm:px-8 lg:px-12 xl:px-16 2xl:px-24">
                            <div className="flex">
                              <div className="w-80 border-r border-gray-200 py-10 px-8">
                                <div className="flex gap-6 mb-8 pb-6 border-b border-gray-200">
                                  {(["men", "women"] as const).map((tab) => (
                                    <button
                                      key={tab}
                                      type="button"
                                      onClick={() => setGender(tab)}
                                      aria-pressed={gender === tab}
                                      className={`text-sm font-light tracking-wide uppercase transition-all duration-200 ${
                                        gender === tab
                                          ? "text-black font-bold border-b border-black pb-1"
                                          : "text-gray-600 hover:text-black"
                                      }`}
                                    >
                                      {tab === "men" ? "Pria" : "Wanita"}
                                    </button>
                                  ))}
                                </div>
                                <p className="text-sm font-bold tracking-wider uppercase text-black mb-6">AERUN</p>
                                <div className="flex flex-col space-y-3">
                                  <Link
                                    href={`/products?gender=${gender}`}
                                    className="text-sm font-light tracking-wide uppercase text-black hover:text-gray-600 transition-colors py-1"
                                  >
                                    Semua Produk
                                  </Link>
                                  {CATEGORIES.map(([value, label]) => (
                                    <Link
                                      key={value}
                                      href={`/products?gender=${gender}&category=${value}`}
                                      className="text-sm font-light tracking-wide uppercase text-gray-700 hover:text-black hover:pl-6 transition-all duration-200 pl-4 py-1"
                                    >
                                      {label}
                                    </Link>
                                  ))}
                                  <Link
                                    href="/products?availability=pre_order"
                                    className="text-sm font-light tracking-wide uppercase text-gray-700 hover:text-black hover:pl-6 transition-all duration-200 pl-4 py-1"
                                  >
                                    Pre-Order
                                  </Link>
                                </div>
                              </div>
                              <div className="flex-1 py-10 px-12">
                                <div className="grid grid-cols-2 gap-8">
                                  {[
                                    {
                                      href: `/products?gender=${gender}`,
                                      label: "Koleksi Terbaru",
                                      src: gender === "men" ? "/images/fashion/man1.jpeg" : "/images/fashion/woman1.jpeg",
                                    },
                                    {
                                      href: `/products?gender=${gender}&category=jacket`,
                                      label: "Jaket Pre-Order",
                                      src: gender === "men" ? "/images/fashion/man2.webp" : "/images/fashion/woman2.jpeg",
                                    },
                                  ].map((tile) => (
                                    <Link key={tile.label} href={tile.href} className="group">
                                      <div className="relative aspect-[4/5] overflow-hidden bg-gray-100 mb-4">
                                        <Image
                                          src={tile.src}
                                          alt=""
                                          fill
                                          sizes="25vw"
                                          className="object-cover group-hover:scale-105 transition-transform duration-500"
                                          unoptimized
                                        />
                                      </div>
                                      <p className="text-sm font-light tracking-wide uppercase text-black group-hover:text-gray-600 transition-colors">
                                        {tile.label}
                                      </p>
                                    </Link>
                                  ))}
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden xl:block w-64">
              <SearchForm />
            </div>
            <WishlistLink />
            <CartLink />
            <div className="hidden lg:block">
              <AccountButtons customerName={customerName} />
            </div>
            <button
              type="button"
              onClick={() => setMobileOpen((open) => !open)}
              className="xl:hidden p-2 hover:bg-gray-100 rounded-lg transition-colors"
              aria-expanded={mobileOpen}
              aria-controls="mobile-menu"
              aria-label="Menu"
            >
              <svg className="w-5 h-5 text-gray-900" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d={mobileOpen ? "M6 18L18 6M6 6l12 12" : "M4 6h16M4 12h16M4 18h16"}
                />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {mobileOpen && (
        <div id="mobile-menu" className="xl:hidden border-t border-gray-200 bg-white">
          <div className="px-6 py-4 space-y-4">
            <SearchForm onDone={() => setMobileOpen(false)} />
            <div className="lg:hidden">
              <AccountButtons customerName={customerName} />
            </div>
            <ul className="space-y-1 md:hidden">
              {NAV_ITEMS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={`block py-2 text-sm text-gray-900 ${isActive(item.href) ? "font-bold" : "font-light"}`}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </nav>
  );
}
