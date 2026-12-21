"use client";

import { useSyncExternalStore } from "react";

// Keranjang tamu disimpan di localStorage, hanya berisi variantId + jumlah.
// Harga, stok, dan diskon selalu diambil ulang dari server.

export interface StoredCartItem {
  variantId: string;
  quantity: number;
}

const KEY = "aerun_cart_v1";
const EVENT = "aerun-cart-change";
const MAX_QTY = 20;
const EMPTY: StoredCartItem[] = [];

let cache: { raw: string | null; items: StoredCartItem[] } = { raw: null, items: EMPTY };

function read(): StoredCartItem[] {
  if (typeof window === "undefined") return EMPTY;
  const raw = window.localStorage.getItem(KEY);
  if (raw === cache.raw) return cache.items;
  let items: StoredCartItem[] = EMPTY;
  try {
    const parsed = raw ? JSON.parse(raw) : [];
    if (Array.isArray(parsed)) {
      items = parsed
        .filter((i) => i && typeof i.variantId === "string" && Number.isInteger(i.quantity) && i.quantity > 0)
        .map((i) => ({ variantId: i.variantId, quantity: Math.min(MAX_QTY, i.quantity) }));
    }
  } catch {
    items = EMPTY;
  }
  cache = { raw, items };
  return items;
}

function write(items: StoredCartItem[]): void {
  window.localStorage.setItem(KEY, JSON.stringify(items));
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(onChange: () => void): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) onChange();
  };
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onStorage); // sinkron antar tab
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

export function useCartItems(): StoredCartItem[] {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

export function useCartCount(): number {
  return useCartItems().reduce((sum, i) => sum + i.quantity, 0);
}

export function addToCart(variantId: string, quantity = 1): void {
  // Salin dulu: objek dari read() adalah cache yang tidak boleh diubah langsung.
  const items = read().map((i) => ({ ...i }));
  const existing = items.find((i) => i.variantId === variantId);
  if (existing) existing.quantity = Math.min(MAX_QTY, existing.quantity + quantity);
  else items.push({ variantId, quantity: Math.min(MAX_QTY, quantity) });
  write(items);
}

export function setCartQuantity(variantId: string, quantity: number): void {
  const q = Math.trunc(quantity);
  write(
    q <= 0
      ? read().filter((i) => i.variantId !== variantId)
      : read().map((i) => (i.variantId === variantId ? { ...i, quantity: Math.min(MAX_QTY, q) } : i)),
  );
}

export function removeFromCart(variantIds: string | string[]): void {
  const drop = new Set(Array.isArray(variantIds) ? variantIds : [variantIds]);
  write(read().filter((i) => !drop.has(i.variantId)));
}

export function clearCart(): void {
  write([]);
}

const noopSubscribe = () => () => {};

/** false saat render server dan render pertama di browser, lalu true. */
export function useHydrated(): boolean {
  return useSyncExternalStore(noopSubscribe, () => true, () => false);
}

// Kode voucher yang dimasukkan di keranjang, dibawa ke checkout.
// Hanya kodenya yang disimpan; validasi dan nilai diskon dari server.
const VOUCHER_KEY = "aerun_voucher_v1";

function readVoucher(): string {
  if (typeof window === "undefined") return "";
  return window.localStorage.getItem(VOUCHER_KEY) ?? "";
}

function subscribeVoucher(onChange: () => void): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key === VOUCHER_KEY) onChange();
  };
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

export function useVoucherCode(): string {
  return useSyncExternalStore(subscribeVoucher, readVoucher, () => "");
}

export function setVoucherCode(code: string): void {
  const value = code.trim().toUpperCase().slice(0, 50);
  if (value) window.localStorage.setItem(VOUCHER_KEY, value);
  else window.localStorage.removeItem(VOUCHER_KEY);
  window.dispatchEvent(new Event(EVENT));
}
