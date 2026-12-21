// Konfigurasi toko AERUN Wear. Aman diimpor dari server maupun browser
// (tidak ada secret di sini).

export const STORE_NAME = "AERUN Wear";
export const ORDER_CODE_PREFIX = "AER";

/** Batas waktu bayar sebelum order dianggap kedaluwarsa. */
export const PAYMENT_WINDOW_HOURS = 24;

/** Dipakai jika produk pre-order tidak punya teks syarat sendiri. */
export const DEFAULT_PRE_ORDER_TERMS = [
  "Produk pre-order dibayar penuh di muka.",
  "Barang mulai dikirim sesuai estimasi yang tertera di halaman produk; estimasi bisa bergeser dan akan kami kabarkan lewat WhatsApp.",
  "Jika pesanan berisi produk ready dan pre-order, seluruh pesanan dikirim bersamaan saat produk pre-order siap.",
  "Pesanan pre-order tidak dapat dibatalkan setelah pembayaran, kecuali produksi gagal; dalam hal itu dana dikembalikan penuh.",
].join("\n");

export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const MAX_IMAGE_MB = 5;

/** Nama kategori di toko. Kunci di kiri tetap jenis produk yang tersimpan di database. */
export const CATEGORY_LABELS = {
  jersey: "Sport",
  jacket: "Lifestyle",
  shorts: "Shorts",
  long_pants: "Long Pants",
  socks: "Essentials",
} as const;

/** Foto sampul kategori: path di public/, mis. "/images/categories/jersey.jpg". Null = blok netral. */
const CATEGORY_COVERS: Record<keyof typeof CATEGORY_LABELS, string | null> = {
  jersey: null,
  jacket: null,
  shorts: null,
  long_pants: null,
  socks: null,
};

/** Daftar kategori untuk CategoryStrip. */
export const CATEGORIES = (Object.keys(CATEGORY_LABELS) as (keyof typeof CATEGORY_LABELS)[]).map((slug) => ({
  slug,
  label: CATEGORY_LABELS[slug],
  cover: CATEGORY_COVERS[slug],
}));

/** Nama jenis produk di section "Product" beranda; berbeda dari nama kategori di bagian lain toko. */
const PRODUCT_TYPE_LABELS: Record<keyof typeof CATEGORY_LABELS, string> = {
  jersey: "Jersey",
  jacket: "Jaket",
  shorts: "Shorts",
  long_pants: "Long Pants",
  socks: "Kaos Kaki",
};

export const PRODUCT_TYPES = CATEGORIES.map((category) => ({ ...category, label: PRODUCT_TYPE_LABELS[category.slug] }));

/** Isi section editorial di beranda. Foto: path di public/, mis. "/images/editorial/sport.jpg". Null = blok netral. */
export const EDITORIAL_FEATURE: { title: string; description: string; href: string; image: string | null } = {
  title: CATEGORY_LABELS.jersey,
  description:
    "Jersey lari untuk latihan harian sampai hari lomba. Semuanya ready stock, jadi kamu tinggal pilih warna dan ukuran. Temukan yang pas untuk lari berikutnya.",
  href: "/products?category=jersey",
  image: null,
};

/**
 * Isi hero beranda. Media: path di public/.
 * - image: foto landscape (±2400×1350), juga dipakai sebagai poster video.
 * - imageMobile: foto potret (±1080×1920) untuk layar kecil; null = pakai image.
 * - video: MP4 tanpa audio (≤8MB), mis. "/videos/hero.mp4"; null = hanya gambar.
 * Semua null = latar gradien gelap.
 */
export const HERO = {
  image: null as string | null,
  imageMobile: null as string | null,
  video: null as string | null,
  eyebrow: "PRE-ORDER DIBUKA",
  title: "Koleksi Jaket AERUN",
  cta: { label: "Belanja Sekarang", href: "/products?availability=pre_order" },
  ticker: ["PRE-ORDER JAKET DIBUKA", "JERSEY, CELANA & KAOS KAKI READY STOCK"],
};

/** Teks bawaan seed lama yang masih tersimpan di database; dianggap kosong di toko. */
export const SEED_DESCRIPTION = "Deskripsi produk belum diisi. Ubah lewat halaman admin.";

export const GENDER_LABELS = {
  men: "Pria",
  women: "Wanita",
  unisex: "Unisex",
} as const;

export const AVAILABILITY_LABELS = {
  ready: "Ready Stock",
  pre_order: "Pre-Order",
} as const;

export const PRODUCT_STATUS_LABELS = {
  active: "Active",
  draft: "Draft",
  archived: "Archived",
} as const;

/**
 * Ongkir flat sementara (rupiah), dari env SHIPPING_FLAT_RATE.
 * Hanya dibaca di server; nilai default 0 jika env tidak diisi.
 */
export function getShippingFlatRate(): number {
  const raw = process.env.SHIPPING_FLAT_RATE;
  const value = raw ? Number.parseInt(raw, 10) : 0;
  return Number.isFinite(value) && value >= 0 ? value : 0;
}

const rupiahFormatter = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

export function formatRupiah(amount: number): string {
  return rupiahFormatter.format(amount);
}
