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

/** Di beranda, header transparan di atas hero sampai halaman digulir sejauh ini. */
const HERO_SCROLL_OFFSET = 80;

const TEXT_LINK = "hover:opacity-70 transition-opacity duration-200";

function CountBadge({ count, inline = false }: { count: number; inline?: boolean }) {
  if (count === 0) return null;
  return (
    <span
      className={`min-w-[1rem] h-4 bg-red-500 text-white text-xs tracking-normal rounded-full flex items-center justify-center font-medium px-1 ${
        inline ? "ml-1.5" : "absolute -top-1 -right-1"
      }`}
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}

/** Ikon bulat; `light` dipakai saat header transparan di atas hero. */
const iconClass = (light: boolean) =>
  `relative p-2 rounded-lg transition-colors ${light ? "hover:bg-white/10" : "hover:bg-gray-100"}`;

function CartLink({ light = false, text = false }: { light?: boolean; text?: boolean }) {
  const count = useCartCount();
  return (
    <Link
      href="/cart"
      className={text ? `flex items-center ${TEXT_LINK}` : iconClass(light)}
      aria-label={count > 0 ? `Keranjang, ${count} item` : "Keranjang"}
    >
      {text ? (
        "Keranjang"
      ) : (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
        </svg>
      )}
      <CountBadge count={count} inline={text} />
    </Link>
  );
}

function WishlistLink({ count, light = false, text = false }: { count: number; light?: boolean; text?: boolean }) {
  return (
    <Link
      href="/wishlist"
      className={text ? `flex items-center ${TEXT_LINK}` : iconClass(light)}
      aria-label={count > 0 ? `Wishlist, ${count} produk` : "Wishlist"}
    >
      {text ? (
        "Wishlist"
      ) : (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
        </svg>
      )}
      <CountBadge count={count} inline={text} />
    </Link>
  );
}

/** `plain`: tautan teks kecil untuk header beranda. */
function AccountButtons({ customerName, plain = false }: { customerName: string | null; plain?: boolean }) {
  const pathname = usePathname() ?? "/";

  if (customerName) {
    // Keranjang ada di browser ini; dikosongkan supaya tidak terlihat oleh pengguna berikutnya.
    const emptyCart = () => {
      clearCart();
      setVoucherCode("");
    };
    return (
      <div className={`flex items-center ${plain ? "gap-4" : "gap-3 text-sm"}`}>
        <span className={`max-w-[7rem] truncate ${plain ? "" : "font-medium"}`} title={customerName}>
          {customerName}
        </span>
        <form action={signOut} onSubmit={emptyCart}>
          <button
            type="submit"
            className={plain ? `uppercase ${TEXT_LINK}` : "font-light underline hover:text-gray-600 transition-colors"}
          >
            Keluar
          </button>
        </form>
      </div>
    );
  }

  const onAuthPage = pathname === SIGN_IN_PATH || pathname === SIGN_UP_PATH;
  const query = onAuthPage ? "" : `?next=${encodeURIComponent(pathname)}`;

  if (plain) {
    return (
      <div className="flex items-center gap-4">
        <Link href={`${SIGN_IN_PATH}${query}`} className={TEXT_LINK}>
          Masuk
        </Link>
        <Link href={`${SIGN_UP_PATH}${query}`} className={TEXT_LINK}>
          Daftar
        </Link>
      </div>
    );
  }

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

function SearchForm({ onDone, autoFocus = false }: { onDone?: () => void; autoFocus?: boolean }) {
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
        autoFocus={autoFocus}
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

export default function Navigation({
  customerName,
  wishlistCount,
}: {
  customerName: string | null;
  wishlistCount: number;
}) {
  const pathname = usePathname() ?? "/";
  const onHome = pathname === "/";
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [gender, setGender] = useState<GenderTab>("men");
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setMenuOpen(false);
    setMobileOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  useEffect(() => () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
  }, []);

  useEffect(() => {
    if (!onHome) return;
    const onScroll = () => setScrolled(window.scrollY > HERO_SCROLL_OFFSET);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [onHome]);

  const openMenu = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setMenuOpen(true);
  };
  const scheduleClose = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setMenuOpen(false), 250);
  };

  const isActive = (href: string) => pathname === href || (href !== "/" && pathname.startsWith(href));

  // Header beranda transparan di atas hero; putih setelah digulir atau saat ada panel terbuka.
  const light = onHome && !scrolled && !menuOpen && !mobileOpen && !searchOpen;
  const navItems = onHome ? NAV_ITEMS.filter((item) => item.href !== "/") : NAV_ITEMS;

  return (
    <header
      className={
        onHome
          ? `fixed inset-x-0 top-0 z-50 transition-[background-color,box-shadow,color] duration-[250ms] motion-reduce:transition-none ${
              light ? "bg-transparent text-white" : "bg-white text-gray-900 shadow-md"
            }`
          : "bg-white text-gray-900 shadow-md sticky top-0 z-50"
      }
    >
      <a
        href="#konten"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:text-black focus:shadow-md"
      >
        Lewati ke konten
      </a>
      <div className={`w-full ${onHome ? "px-5 lg:px-10" : "px-6 sm:px-8 lg:px-12 xl:px-16 2xl:px-24"}`}>
        <div
          className={
            onHome
              ? "flex items-center justify-between h-20 lg:grid lg:grid-cols-[1fr_auto_1fr]"
              : "flex items-center h-16"
          }
        >
          <Link href="/" className={`flex items-center flex-shrink-0 justify-self-start ${onHome ? "" : "mr-12"}`}>
            {/* Logo aslinya putih; brightness-0 menjadikannya hitam di atas header putih. */}
            <Image
              src="/logo/logo aerun.svg"
              alt={STORE_NAME}
              width={690}
              height={192}
              priority
              className={`w-auto transition-[filter] duration-[250ms] motion-reduce:transition-none ${onHome ? "h-7 lg:h-8" : "h-6"} ${light ? "" : "brightness-0"}`}
            />
          </Link>

          <nav aria-label="Menu utama" className={onHome ? "hidden lg:block" : "hidden md:block"}>
            <div className="flex items-baseline space-x-8">
              {navItems.map((item) => {
                const active = isActive(item.href);
                const link = (
                  <Link
                    href={item.href}
                    className={`group relative transition-colors ${
                      onHome ? "text-xs uppercase tracking-[0.12em] font-medium" : `text-sm ${active ? "font-bold" : "font-light"}`
                    }`}
                  >
                    {item.label}
                    <span
                      className={`absolute left-0 -bottom-1 h-0.5 bg-current transition-all duration-300 ${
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
                      <div className={`fixed left-0 ${onHome ? "top-20" : "top-16"} w-screen bg-white shadow-xl border-t border-gray-200 z-50`}>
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
                                  { href: `/products?gender=${gender}`, label: "Koleksi Terbaru" },
                                  { href: `/products?gender=${gender}&category=jacket`, label: "Jaket Pre-Order" },
                                ].map((tile) => (
                                  <Link
                                    key={tile.label}
                                    href={tile.href}
                                    className="flex items-end aspect-[4/3] p-6 bg-gradient-to-br from-gray-900 to-black text-2xl lg:text-3xl uppercase text-white hover:text-gray-300 transition-colors"
                                  >
                                    {tile.label}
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
          </nav>

          <div className={`flex items-center gap-3 ${onHome ? "justify-self-end" : "ml-auto"}`}>
            {onHome ? (
              <div className="hidden lg:flex items-center gap-6 text-xs font-medium uppercase tracking-[0.12em]">
                <AccountButtons customerName={customerName} plain />
                <button
                  type="button"
                  onClick={() => setSearchOpen((open) => !open)}
                  aria-expanded={searchOpen}
                  aria-controls="search-panel"
                  className={`uppercase ${TEXT_LINK}`}
                >
                  Cari
                </button>
                <WishlistLink count={wishlistCount} text />
                <CartLink text />
              </div>
            ) : (
              <div className="hidden xl:block w-64">
                <SearchForm />
              </div>
            )}
            <div className={onHome ? "flex items-center gap-3 lg:hidden" : "contents"}>
              <WishlistLink count={wishlistCount} light={light} />
              <CartLink light={light} />
            </div>
            {!onHome && (
              <div className="hidden lg:block">
                <AccountButtons customerName={customerName} />
              </div>
            )}
            <button
              type="button"
              onClick={() => setMobileOpen((open) => !open)}
              className={`${onHome ? "lg:hidden" : "xl:hidden"} ${iconClass(light)}`}
              aria-expanded={mobileOpen}
              aria-controls="mobile-menu"
              aria-label="Menu"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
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

      {onHome && searchOpen && (
        <div id="search-panel" className="hidden lg:block border-t border-gray-200 bg-white">
          <div className="flex justify-end px-10 py-4">
            <div className="w-full max-w-md">
              <SearchForm autoFocus onDone={() => setSearchOpen(false)} />
            </div>
          </div>
        </div>
      )}

      {mobileOpen && (
        <div id="mobile-menu" className={`${onHome ? "lg:hidden" : "xl:hidden"} border-t border-gray-200 bg-white text-gray-900`}>
          <div className="px-6 py-4 space-y-4">
            <SearchForm onDone={() => setMobileOpen(false)} />
            <div className="lg:hidden">
              <AccountButtons customerName={customerName} />
            </div>
            <ul className={`space-y-1 ${onHome ? "" : "md:hidden"}`}>
              {NAV_ITEMS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={`block py-2 text-sm ${isActive(item.href) ? "font-bold" : "font-light"}`}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </header>
  );
}
