"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useLocale, useT } from "@/components/LocaleProvider";
import { authHref, type AuthMode } from "@/lib/auth/constants";
import { clearCart, setVoucherCode, useCartCount } from "@/lib/cart/store";
import { HEADER_BLEND, STORE_NAME } from "@/lib/config";
import { signOut } from "@/lib/store/account";
import type { Taxonomy } from "@/lib/store/catalog";
import { isCategoryFor, isProductPage } from "@/lib/utils";

type GenderTab = "men" | "women";

const NAV_ITEMS = [
  { href: "/products", label: "Produk", hasDropdown: true },
  { href: "/service", label: "Bantuan" },
  { href: "/blog", label: "Blog" },
  { href: "/track", label: "Lacak Pesanan" },
];

/** Kartu foto di menu mobile; latar hitam tampil jika fotonya gagal dimuat. */
const MENU_CARDS = [
  { gender: "men", label: "Man", image: "/images/nav/koleksi-terbaru.jpg" },
  { gender: "women", label: "Woman", image: "/images/nav/best-seller-wanita.jpg" },
];

const MENU_SECONDARY = [
  { href: "/track", label: "Lacak Pesanan" },
  { href: "/service", label: "Bantuan" },
  { href: "/blog", label: "Blog" },
];

/** Mulai lebar ini navbar desktop tampil dan menu mobile tidak dipakai. */
const DESKTOP = "(min-width: 1024px)";

/** Apakah latar tepat di bawah tengah header gelap. Elemen header sendiri dilewati. */
function isDarkBehind(header: HTMLElement) {
  const rect = header.getBoundingClientRect();
  const under = document
    .elementsFromPoint(window.innerWidth / 2, rect.top + rect.height / 2)
    .find((el) => !header.contains(el));
  for (let el = under ?? null; el; el = el.parentElement) {
    const [r, g, b, a = 1] = (getComputedStyle(el).backgroundColor.match(/[\d.]+/g) ?? []).map(Number);
    if (r === undefined || a < 0.5) continue;
    return 0.299 * r + 0.587 * g + 0.114 * b < 128;
  }
  return false;
}

/** Perubahan scroll di bawah ini diabaikan supaya header halaman produk tidak berkedip. */
const SCROLL_THRESHOLD_PX = 5;

const TEXT_LINK = "hover:opacity-70 transition-opacity duration-200";

/** Logo navbar tanpa garis dan TM. Ikon dan tulisan terpisah karena jaraknya berbeda di mobile dan desktop. */
function LogoLink({ light }: { light: boolean }) {
  // Logo aslinya putih; brightness-0 menjadikannya hitam di atas header putih.
  const filter = `w-auto transition-[filter] duration-[250ms] motion-reduce:transition-none ${light ? "" : "brightness-0"}`;
  return (
    <Link href="/" aria-label={STORE_NAME} className="flex min-h-11 shrink-0 items-center gap-2 lg:gap-2.5">
      <Image src="/logo/logo navbar ikon.svg" alt="" width={180} height={155} priority className={`h-7 lg:h-8 ${filter}`} />
      {/* Naik 0,5px: bobot visual ikon ada di atas titik tengahnya. */}
      <Image
        src="/logo/logo navbar tulisan.svg"
        alt=""
        width={366}
        height={61}
        priority
        className={`h-[13px] -translate-y-[0.5px] lg:h-[15px] ${filter}`}
      />
    </Link>
  );
}

function CountBadge({ count }: { count: number }) {
  if (count === 0) return null;
  return (
    <span className="absolute -top-1 -right-1 max-lg:top-0 max-lg:right-0 min-w-[1rem] h-4 bg-red-500 text-white text-xs tracking-normal rounded-full flex items-center justify-center font-medium px-1">
      {count > 99 ? "99+" : count}
    </span>
  );
}

function SearchIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path strokeLinecap="round" d="M15.5 15.5 20 20" />
    </svg>
  );
}

function BagIcon() {
  return (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24" aria-hidden="true">
      <path strokeLinejoin="round" d="M4.5 8.5h15v12h-15z" />
      <path strokeLinecap="round" d="M8.5 8.5V7a3.5 3.5 0 0 1 7 0v1.5" />
    </svg>
  );
}

function BookmarkIcon() {
  return (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24" aria-hidden="true">
      <path strokeLinejoin="round" d="M6.5 3.5h11v17L12 16l-5.5 4.5z" />
    </svg>
  );
}

function MenuIcon({ open }: { open: boolean }) {
  return (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.5}
        d={open ? "M6 18L18 6M6 6l12 12" : "M4 6h16M4 12h16M4 18h16"}
      />
    </svg>
  );
}

/** Ikon bulat; `light` dipakai saat header transparan di atas hero. */
const iconClass = (light: boolean) =>
  `relative p-2 max-lg:p-3 rounded-lg transition-colors ${light ? "hover:bg-white/10" : "hover:bg-gray-900/5"}`;

/** `plain`: ikon dengan jumlah dalam kurung, untuk header desktop. */
function CartLink({ light = false, plain = false }: { light?: boolean; plain?: boolean }) {
  const count = useCartCount();
  const t = useT();
  return (
    <Link
      href="/cart"
      className={plain ? `flex items-center gap-1.5 ${TEXT_LINK}` : iconClass(light)}
      aria-label={count > 0 ? t("Keranjang, {n} item", { n: count }) : t("Keranjang")}
    >
      <BagIcon />
      {plain ? <span aria-hidden="true">({count})</span> : <CountBadge count={count} />}
    </Link>
  );
}

function WishlistLink({ count, light = false, plain = false }: { count: number; light?: boolean; plain?: boolean }) {
  const t = useT();
  return (
    <Link
      href="/wishlist"
      className={plain ? `flex items-center gap-1.5 ${TEXT_LINK}` : iconClass(light)}
      aria-label={count > 0 ? t("Wishlist, {n} produk", { n: count }) : "Wishlist"}
    >
      <BookmarkIcon />
      {plain ? count > 0 && <span aria-hidden="true">({count})</span> : <CountBadge count={count} />}
    </Link>
  );
}

const LANGUAGES = [
  { code: "id", label: "Bahasa Indonesia" },
  { code: "en", label: "English" },
] as const;

/** Dropdown bahasa; di menu mobile terbuka ke atas karena letaknya di dasar layar. */
function LanguageSwitch() {
  const { locale, setLocale, t } = useLocale();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const closeOutside = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [open]);

  const close = () => {
    setOpen(false);
    buttonRef.current?.focus();
  };

  return (
    <div
      ref={rootRef}
      className="relative"
      onKeyDown={(e) => {
        if (e.key !== "Escape" || !open) return;
        // Escape hanya menutup dropdown, bukan menu mobile di belakangnya.
        e.preventDefault();
        e.stopPropagation();
        close();
      }}
      onBlur={(e) => {
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-label={`${t("Bahasa")}: ${locale.toUpperCase()}`}
        className={`flex items-center gap-1 py-2 text-xs font-medium uppercase tracking-[0.12em] max-lg:min-h-11 max-lg:min-w-11 max-lg:justify-end ${TEXT_LINK}`}
      >
        {locale}
        <svg
          className={`h-3 w-3 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.5}
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="m5 9 7 7 7-7" />
        </svg>
      </button>
      {open && (
        <ul className="absolute right-0 z-10 border border-gray-200 bg-white py-2 text-gray-900 shadow-xl max-lg:bottom-full max-lg:mb-2 lg:top-full lg:mt-2">
          {LANGUAGES.map(({ code, label }) => (
            <li key={code}>
              <button
                type="button"
                lang={code}
                aria-current={locale === code ? "true" : undefined}
                onClick={() => {
                  setLocale(code);
                  close();
                }}
                className={`w-full whitespace-nowrap px-4 py-2 text-left text-sm normal-case tracking-normal transition-colors hover:bg-gray-900/5 max-lg:min-h-11 ${
                  locale === code ? "font-bold" : "font-light"
                }`}
              >
                {label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** `plain`: tautan teks kecil untuk header desktop; tanpa itu, tombol untuk menu mobile. */
function AccountButtons({
  customerName,
  plain = false,
  onOpenAuth,
}: {
  customerName: string | null;
  plain?: boolean;
  onOpenAuth?: () => void;
}) {
  const router = useRouter();
  const t = useT();

  if (customerName) {
    // Keranjang ada di browser ini; dikosongkan supaya tidak terlihat oleh pengguna berikutnya.
    const emptyCart = () => {
      clearCart();
      setVoucherCode("");
    };
    return (
      <div className={`flex min-w-0 items-center ${plain ? "gap-4" : "gap-3 max-lg:gap-6 text-sm"}`}>
        <span className={`max-w-[7rem] max-lg:max-w-none truncate ${plain ? "" : "font-medium"}`} title={customerName}>
          {customerName}
        </span>
        <form action={signOut} onSubmit={emptyCart}>
          <button
            type="submit"
            className={plain ? `uppercase ${TEXT_LINK}` : "max-lg:min-h-11 max-lg:min-w-11 max-lg:whitespace-nowrap max-lg:text-gray-600 font-light underline hover:text-gray-600 transition-colors"}
          >
            {t("Keluar")}
          </button>
        </form>
      </div>
    );
  }

  const openAuth = (mode: AuthMode) => {
    router.push(authHref(window.location.pathname + window.location.search, mode), { scroll: false });
    onOpenAuth?.();
  };

  if (plain) {
    return (
      <div className="flex items-center gap-4">
        <button type="button" onClick={() => openAuth("sign-in")} className={`uppercase ${TEXT_LINK}`}>
          {t("Masuk")}
        </button>
        <button type="button" onClick={() => openAuth("sign-up")} className={`uppercase ${TEXT_LINK}`}>
          {t("Daftar")}
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        onClick={() => openAuth("sign-in")}
        className="group relative inline-block text-sm font-medium"
      >
        <span className="absolute inset-0 border border-current"></span>
        <span className="block border border-current bg-white px-4 py-2 max-lg:py-3 transition-transform group-hover:-translate-x-1 group-hover:-translate-y-1">
          {t("Masuk")}
        </span>
      </button>
      <button
        type="button"
        onClick={() => openAuth("sign-up")}
        className="group relative inline-block text-sm font-medium"
      >
        <span className="absolute inset-0 border border-current"></span>
        <span className="block border border-black bg-black px-4 py-2 text-white max-lg:py-3 transition-transform group-hover:-translate-x-1 group-hover:-translate-y-1">
          {t("Daftar")}
        </span>
      </button>
    </div>
  );
}

/** Kotak bergaris di menu mobile; di desktop tanpa garis dan memenuhi lebar header. */
function SearchForm({ onDone, autoFocus = false }: { onDone?: () => void; autoFocus?: boolean }) {
  const router = useRouter();
  const t = useT();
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
      className="flex flex-1 items-center gap-4 max-lg:border max-lg:border-gray-900 max-lg:pl-4 max-lg:has-[input:focus]:ring-2 max-lg:has-[input:focus]:ring-black"
    >
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={t("Cari produk")}
        aria-label={t("Cari produk")}
        autoFocus={autoFocus}
        className="w-full self-stretch bg-transparent text-base text-gray-900 placeholder-gray-600 outline-none lg:h-20 lg:text-xl lg:font-light lg:[&::-webkit-search-cancel-button]:hidden"
      />
      <button type="submit" className={`p-3.5 lg:p-2 ${TEXT_LINK}`} aria-label={t("Cari")}>
        <SearchIcon className="h-4 w-4 lg:h-5 lg:w-5" />
      </button>
    </form>
  );
}

function MobileMenu({
  open,
  onClose,
  customerName,
  wishlistCount,
  categories,
}: {
  open: boolean;
  onClose: () => void;
  customerName: string | null;
  wishlistCount: number;
  categories: Taxonomy[];
}) {
  const t = useT();
  const pathname = usePathname() ?? "/";
  const searchParams = useSearchParams();
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!open) dialog.close();
    else if (!dialog.open && !window.matchMedia(DESKTOP).matches) {
      dialog.showModal();
      // Tanpa ini fokus jatuh ke link logo dan Safari menampilkan garis fokusnya.
      dialog.focus();
    }
  }, [open]);

  const onProducts = pathname === "/products";
  const category = categories.find((c) => onProducts && c.slug === searchParams.get("category"));
  const activeCard = MENU_CARDS.find((card) => onProducts && !category && searchParams.get("gender") === card.gender);
  const shopLinks = [
    { href: "/products", label: "Semua Produk", active: onProducts && !category && !activeCard },
    ...categories.map((c) => ({ href: `/products?category=${c.slug}`, label: c.name, active: c === category })),
  ];
  const rise = (index: number) => ({ className: "menu-rise", style: { animationDelay: `${index * 20}ms` } });

  return (
    <dialog
      ref={dialogRef}
      id="mobile-menu"
      tabIndex={-1}
      aria-label="Menu"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClose={onClose}
      onClick={(e) => {
        if ((e.target as Element).closest("a")) onClose();
      }}
      className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none flex-col bg-white p-0 text-gray-900 backdrop:bg-transparent open:flex"
    >
      <div className="flex h-20 shrink-0 items-center justify-between px-5">
        <LogoLink light={false} />
        <div className="-mr-1 flex items-center gap-1">
          <WishlistLink count={wishlistCount} />
          <CartLink />
          <button type="button" onClick={onClose} aria-label={t("Tutup")} className={iconClass(false)}>
            <MenuIcon open />
          </button>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain border-t border-gray-200 px-5 pb-4 pt-6">
        <div {...rise(0)}>
          <SearchForm onDone={onClose} />
        </div>
        <nav aria-label={t("Menu utama")} className="mt-3">
          <ul>
            {shopLinks.map((link, index) => (
              <li key={link.href} {...rise(index + 1)}>
                <Link
                  href={link.href}
                  aria-current={link.active ? "page" : undefined}
                  className={`flex min-h-12 items-center border-b border-gray-200 text-[22px] uppercase leading-7 ${
                    link.active ? "font-bold" : "font-light"
                  }`}
                >
                  {t(link.label)}
                </Link>
              </li>
            ))}
          </ul>
          <div {...rise(shopLinks.length + 1)}>
            <ul className="mt-5 grid grid-cols-2 gap-3">
              {MENU_CARDS.map((card) => (
                <li key={card.gender}>
                  <Link
                    href={`/products?gender=${card.gender}`}
                    aria-current={card === activeCard ? "page" : undefined}
                    className={`relative flex h-[120px] items-end overflow-hidden bg-black p-3 uppercase leading-5 text-white ${
                      card === activeCard ? "font-bold" : "font-medium"
                    }`}
                  >
                    <Image
                      src={card.image}
                      alt=""
                      fill
                      sizes="(min-width: 640px) 480px, 50vw"
                      className="object-cover object-[50%_8%]"
                    />
                    <span className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/60 to-black/20" />
                    <span className="relative">{card.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div {...rise(shopLinks.length + 2)}>
            <ul className="mt-2 flex gap-6">
              {MENU_SECONDARY.map((link) => {
                const active = pathname === link.href;
                return (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      aria-current={active ? "page" : undefined}
                      className={`flex min-h-11 min-w-11 items-center text-sm ${active ? "font-bold text-gray-900" : "text-gray-600"}`}
                    >
                      {t(link.label)}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </nav>
      </div>

      <div className="flex shrink-0 items-center justify-between gap-4 border-t border-gray-200 px-5 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">
        <AccountButtons customerName={customerName} onOpenAuth={onClose} />
        <LanguageSwitch />
      </div>
    </dialog>
  );
}

export default function Navigation({
  customerName,
  wishlistCount,
  categories,
}: {
  customerName: string | null;
  wishlistCount: number;
  categories: Taxonomy[];
}) {
  const pathname = usePathname() ?? "/";
  const searchParams = useSearchParams();
  const onHome = pathname === "/";
  const onProduct = isProductPage(pathname);
  const blend = HEADER_BLEND && onProduct;
  const t = useT();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [overDark, setOverDark] = useState(onHome);
  const headerRef = useRef<HTMLElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const searchButtonRef = useRef<HTMLButtonElement>(null);
  const [gender, setGender] = useState<GenderTab>("men");
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setMenuOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  // Pindah kategori hanya mengganti query, bukan pathname.
  useEffect(() => setMobileOpen(false), [pathname, searchParams]);

  useEffect(() => {
    const desktop = window.matchMedia(DESKTOP);
    const close = () => {
      setMobileOpen(false);
      setSearchOpen(false);
    };
    desktop.addEventListener("change", close);
    return () => desktop.removeEventListener("change", close);
  }, []);

  useEffect(() => () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
  }, []);

  useEffect(() => {
    const header = headerRef.current;
    if (!header || !onHome) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      setOverDark(isDarkBehind(header));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [onHome]);

  const panelOpen = menuOpen || mobileOpen || searchOpen;

  // Halaman produk: header sembunyi saat scroll turun dan muncul saat scroll naik. Statusnya satu atribut di <html>
  // yang dibaca CSS header dan kartu pembelian (--sticky-top), tanpa render ulang React.
  useEffect(() => {
    const header = headerRef.current;
    if (!header || !onProduct || panelOpen) return;
    const root = document.documentElement;
    const scrollTop = () => Math.max(0, Math.min(window.scrollY, root.scrollHeight - window.innerHeight));
    let lastY = scrollTop();
    let frame = 0;
    const show = () => root.removeAttribute("data-header-hidden");
    const update = () => {
      frame = 0;
      const y = scrollTop();
      const delta = y - lastY;
      if (y > header.offsetHeight && Math.abs(delta) < SCROLL_THRESHOLD_PX) return;
      lastY = y;
      const hidden = y > header.offsetHeight && delta > 0 && !header.querySelector(":focus-visible, [aria-expanded=true]");
      root.toggleAttribute("data-header-hidden", hidden);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    window.addEventListener("scroll", schedule, { passive: true });
    header.addEventListener("focusin", show);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      header.removeEventListener("focusin", show);
      show();
    };
  }, [onProduct, panelOpen]);

  const openMenu = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setMenuOpen(true);
  };
  const scheduleClose = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setMenuOpen(false), 250);
  };

  const closeMobile = () => {
    setMobileOpen(false);
    menuButtonRef.current?.focus();
  };

  const closeSearch = () => {
    // Tombol cari tidak bisa menerima fokus selama baris header masih tersembunyi.
    flushSync(() => setSearchOpen(false));
    searchButtonRef.current?.focus();
  };

  // Beranda: header tanpa latar, teks putih di atas section gelap dan hitam di atas section terang.
  // Latar putih di halaman lain, dan di beranda saat panel (menu, pencarian) terbuka supaya menyatu dengan panelnya.
  // Header blend: teks putih yang dibalik oleh mix-blend-difference; dimatikan saat panel terbuka supaya panelnya solid.
  const light = (blend || (onHome && overDark)) && !panelOpen;

  const headerColor = panelOpen
    ? "bg-white text-gray-900"
    : light
      ? `text-white ${blend ? "mix-blend-difference" : ""}`
      : `text-gray-900 ${onHome ? "" : onProduct ? "bg-surface" : "bg-white"}`;

  return (
    <header
      ref={headerRef}
      onKeyDown={(e) => {
        if (e.key !== "Escape") return;
        if (mobileOpen) closeMobile();
        if (searchOpen) closeSearch();
      }}
      onBlur={(e) => {
        // Fokus keyboard tidak boleh pindah ke halaman yang tertutup menu.
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setMobileOpen(false);
      }}
      className={`${onHome ? "fixed inset-x-0" : "sticky"} top-0 z-50 ${
        onProduct ? "product-header" : "transition-colors duration-[250ms] motion-reduce:transition-none"
      } ${headerColor}`}
    >
      <a
        href="#konten"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:text-black focus:shadow-md"
      >
        {t("Lewati ke konten")}
      </a>
      <div className="relative w-full px-5 lg:px-10">
        <div
          className={`flex items-center justify-between h-20 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:gap-x-6 ${
            searchOpen ? "lg:invisible" : ""
          }`}
        >
          <nav aria-label={t("Menu utama")} className="hidden lg:block">
            <div className="flex items-baseline space-x-5 xl:space-x-8 whitespace-nowrap">
              {NAV_ITEMS.map((item) => {
                const active = pathname.startsWith(item.href);
                const link = (
                  <Link
                    href={item.href}
                    className="group relative text-xs font-medium uppercase tracking-[0.12em] transition-colors"
                  >
                    {t(item.label)}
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
                      <div className="fixed left-0 top-20 w-screen bg-white shadow-xl border-t border-gray-200 z-50">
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
                                    {t(tab === "men" ? "Pria" : "Wanita")}
                                  </button>
                                ))}
                              </div>
                              <p className="text-sm font-bold tracking-wider uppercase text-black mb-6">AERUN</p>
                              <div className="flex flex-col space-y-3">
                                <Link
                                  href={`/products?gender=${gender}`}
                                  className="text-sm font-light tracking-wide uppercase text-black hover:text-gray-600 transition-colors py-1"
                                >
                                  {t("Semua Produk")}
                                </Link>
                                {categories.filter((c) => isCategoryFor(c.slug, gender)).map((category) => (
                                  <Link
                                    key={category.slug}
                                    href={`/products?gender=${gender}&category=${category.slug}`}
                                    className="text-sm font-light tracking-wide uppercase text-gray-700 hover:text-black hover:pl-6 transition-all duration-200 pl-4 py-1"
                                  >
                                    {t(category.name)}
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
                              {/* Kolom 16:15 membuat foto 4:5 dan 3:4 sama tinggi tanpa terpotong. */}
                              <div className="grid grid-cols-[16fr_15fr] gap-8 max-w-[776px]">
                                {[
                                  {
                                    href: `/products?gender=${gender}`,
                                    label: "Koleksi Terbaru",
                                    image: gender === "men" ? "/images/nav/koleksi-terbaru.jpg" : "/images/nav/koleksi-terbaru-wanita.jpg",
                                    aspect: "aspect-[4/5]",
                                  },
                                  gender === "men"
                                    ? {
                                        href: "/products?gender=men&category=jaket",
                                        label: "Jaket Pre-Order",
                                        image: "/images/nav/jaket-pre-order.jpg",
                                        aspect: "aspect-[3/4]",
                                      }
                                    : {
                                        href: "/products?gender=women&category=jersey",
                                        label: "Best Seller",
                                        image: "/images/nav/best-seller-wanita.jpg",
                                        aspect: "aspect-[3/4]",
                                      },
                                ].map((tile) => (
                                  <Link
                                    key={tile.label}
                                    href={tile.href}
                                    className={`relative flex items-end ${tile.aspect} overflow-hidden p-6 text-2xl lg:text-3xl uppercase text-white hover:text-gray-300 transition-colors`}
                                  >
                                    <Image src={tile.image} alt="" fill sizes="384px" className="object-cover" />
                                    <span className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/80 to-transparent" />
                                    <span className="relative">{t(tile.label)}</span>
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

          <LogoLink light={light} />

          <div className="flex items-center gap-3 max-lg:gap-1 max-lg:-mr-1 justify-self-end">
            <div className="hidden lg:flex items-center gap-3 xl:gap-6 text-xs font-medium uppercase tracking-[0.12em]">
              <LanguageSwitch />
              <AccountButtons customerName={customerName} plain />
              <button
                ref={searchButtonRef}
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-expanded={searchOpen}
                aria-controls="search-panel"
                aria-label={t("Cari")}
                className={TEXT_LINK}
              >
                <SearchIcon />
              </button>
              <WishlistLink count={wishlistCount} plain />
              <CartLink plain />
            </div>
            <div className="flex items-center gap-1 lg:hidden">
              <WishlistLink count={wishlistCount} light={light} />
              <CartLink light={light} />
            </div>
            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setMobileOpen((open) => !open)}
              className={`lg:hidden ${iconClass(light)}`}
              aria-expanded={mobileOpen}
              aria-controls="mobile-menu"
              aria-label="Menu"
            >
              <MenuIcon open={mobileOpen} />
            </button>
          </div>
        </div>

        {searchOpen && (
          <div
            id="search-panel"
            className="absolute inset-0 hidden items-center gap-4 bg-white px-10 animate-[fadeIn_200ms_ease-out] motion-reduce:animate-none lg:flex"
          >
            <SearchForm autoFocus onDone={() => setSearchOpen(false)} />
            <button type="button" onClick={closeSearch} aria-label={t("Tutup")} className={`-mr-2 p-2 ${TEXT_LINK}`}>
              <MenuIcon open />
            </button>
          </div>
        )}
      </div>

      {searchOpen && (
        <div onClick={closeSearch} className="fixed inset-x-0 bottom-0 top-20 hidden bg-black/30 lg:block" aria-hidden="true" />
      )}

      <MobileMenu
        open={mobileOpen}
        onClose={closeMobile}
        customerName={customerName}
        wishlistCount={wishlistCount}
        categories={categories}
      />
    </header>
  );
}
