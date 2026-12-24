import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** Halaman detail produk, /products/[slug]. */
export const isProductPage = (pathname: string) => /^\/products\/[^/]+$/.test(pathname)
