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

/**
 * Akun media sosial di footer.
 * CONTOH SEMENTARA: ganti dengan alamat asli sebelum situs dipublikasikan.
 * WhatsApp memakai format wa.me/62xxxxxxxxxx (tanpa 0 di depan, tanpa spasi).
 */
export const SOCIAL_LINKS = [
  { label: "Instagram", href: "https://www.instagram.com/aerunwear" },
  { label: "Facebook", href: "https://www.facebook.com/aerunwear" },
  { label: "TikTok", href: "https://www.tiktok.com/@aerunwear" },
  { label: "WhatsApp", href: "https://wa.me/6280000000000" },
];

/**
 * Header transparan di halaman detail produk; warna logo dan menu berbalik mengikuti gambar di belakangnya.
 * Nyalakan setelah latar foto produk terang merata: di atas abu-abu sedang teksnya sulit dibaca.
 */
export const HEADER_BLEND: boolean = false;

/** Teks bar berjalan di atas header halaman detail produk (terjemahan Inggris di lib/i18n/en.ts). Kosong = bar tidak tampil. */
export const ANNOUNCEMENT = "";

export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const MAX_IMAGE_MB = 5;
/** Foto produk dikecilkan ke WebP: sisi terpanjang (px) dan kualitas (0-1). */
export const IMAGE_MAX_SIDE = 2000;
export const IMAGE_QUALITY = 0.82;

/**
 * Foto sampul kategori per slug (nama dan daftar kategori ada di tabel categories).
 * Path di public/, mis. { jersey: "/images/categories/jersey.jpg" }. Slug tanpa foto tampil sebagai blok netral.
 */
export const CATEGORY_COVERS: Record<string, string> = {};

/** Slug kategori khusus wanita; tidak tampil di menu, filter, dan daftar produk Pria. */
export const WOMEN_ONLY_CATEGORIES = ["crop-top"];

/** Foto kartu di section Style beranda per slug style. Path di public/, rasio 4:5; slug tanpa foto tampil sebagai blok netral. */
export const STYLE_COVERS: Record<string, string> = {
  "new-arrivals": "/images/nav/koleksi-terbaru.jpg",
  sports: "/images/styles/sports.jpg",
  lifestyle: "/images/styles/lifestyle.jpg",
  // Style ini tampil dengan nama "Limited Edition".
  "best-seller": "/images/nav/jaket-pre-order.jpg",
};

/**
 * Section editorial di beranda menampilkan produk `productSlug`: nama, harga, dan paragraf pertama deskripsinya,
 * dengan foto besar = gambar ke-3 dan dua kartu di kanan = gambar ke-1 dan ke-2 (urutan gambar di admin).
 * title, description, dan href hanya dipakai jika produk itu tidak ditemukan.
 */
export const EDITORIAL_FEATURE = {
  title: "Jersey",
  description:
    "Jersey lari untuk latihan harian sampai hari lomba. Semuanya ready stock, jadi kamu tinggal pilih warna dan ukuran. Temukan yang pas untuk lari berikutnya.",
  href: "/products?category=jersey",
  productSlug: "4",
};

/**
 * Isi hero beranda. Media: path di public/.
 * title: judul dua baris untuk semua slide; baris pertama bergaya kaca.
 * slides: tampil bergantian sesuai urutan.
 * - image: foto landscape 16:9; foto slide pertama juga dipakai sebagai poster video.
 * - imageMobile: potongan 3:4 dari image untuk layar kecil, dipotong di titik focus; null = pakai image.
 * - focus: object-position foto; menentukan bagian yang tetap terlihat di layar potret.
 * - topShade: bayangan gelap di atas foto, supaya menu putih terbaca bila bagian atas foto terang.
 * - productSlugs: produk di kartu kaca, bergantian selama slide tampil.
 * video: MP4 tanpa audio (≤8MB), mis. "/videos/hero.mp4", menutupi semua foto; null = hanya gambar.
 */
export const HERO = {
  title: ["Beyond the Pace.", "Inspired by fashion,", "driven by performance."],
  slides: [
    {
      image: "/images/hero/background hero 1.jpg",
      imageMobile: "/images/hero/background hero 1 mobile.webp" as string | null,
      focus: "50% 50%",
      topShade: false,
      cta: { label: "Belanja Sekarang", href: "/products?availability=pre_order" },
      productSlugs: ["1", "3"],
    },
    {
      image: "/images/hero/background hero 2.png",
      imageMobile: "/images/hero/background hero 2 mobile.webp" as string | null,
      focus: "28% 50%",
      topShade: false,
      cta: { label: "Belanja Sekarang", href: "/products/5" },
      productSlugs: ["5"],
    },
    {
      image: "/images/hero/background hero 3.png",
      imageMobile: "/images/hero/background hero 3 mobile.webp" as string | null,
      focus: "50% 50%",
      topShade: true,
      cta: { label: "Belanja Sekarang", href: "/products/10" },
      productSlugs: ["10"],
    },
  ],
  video: null as string | null,
  ticker: ["PRE-ORDER JAKET DIBUKA", "JERSEY, CELANA & KAOS KAKI READY STOCK"],
};

/** Slug produk di section "Produk Terbaru" beranda, sesuai urutan tampil. */
export const NEWEST_PRODUCT_SLUGS = ["2", "1", "3"];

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
