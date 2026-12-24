import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"
import { WOMEN_ONLY_CATEGORIES } from "@/lib/config"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** Apakah kategori tampil untuk gender ini; tanpa gender, semua kategori tampil. */
export const isCategoryFor = (slug: string, gender?: string | null) =>
  gender !== "men" || !WOMEN_ONLY_CATEGORIES.includes(slug)

/** Halaman detail produk, /products/[slug]. */
export const isProductPage = (pathname: string) => /^\/products\/[^/]+$/.test(pathname)
