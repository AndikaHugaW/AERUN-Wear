# AERUN Wear — Website E-Commerce Running Apparel

AERUN Wear adalah website e-commerce untuk pakaian lari. Website ini dibangun dengan **Next.js 14 (App Router)**, **TypeScript**, **Tailwind CSS**, dan **Neon Postgres** lewat **Drizzle ORM**. Katalog bisa dilihat tanpa akun; keranjang, wishlist, dan checkout wajib login. Admin mengelola produk, pesanan, voucher, dan artikel dari satu dashboard.

---

## ✨ Fitur untuk Pembeli

- **Katalog** dengan filter kategori, gender, ketersediaan (ready stock / pre-order), ukuran, warna, dan rentang harga, serta pencarian produk.
- **Detail produk** dengan galeri gambar dan pilihan warna dan ukuran sesuai stok.
- **Akun pelanggan**: daftar dan masuk dengan email dan password.
- **Wishlist** yang tersimpan di akun.
- **Keranjang** yang tersimpan di browser dan dikosongkan saat keluar. Harga, stok, dan diskon selalu dihitung ulang di server.
- **Voucher**: potongan persentase atau nominal tetap, dengan minimal belanja, batas potongan, dan kuota.
- **Checkout** untuk pelanggan yang sudah login, termasuk persetujuan syarat untuk produk pre-order.
- **Lacak pesanan** dengan kode order dan email.
- **Blog** untuk berita dan cerita brand.

> Pembayaran belum terhubung ke payment gateway. Admin menandai pesanan sebagai dibayar secara manual.

---

## 🧑‍💼 Dashboard Admin (`/admin`)

| Modul | Fungsi |
|---|---|
| **Overview** | Penjualan, produk aktif, pesanan selesai dan dibatalkan, produk terlaris, dan pesanan terbaru. |
| **Order** | Cari dan saring pesanan, lalu ubah statusnya. Pembatalan mengembalikan stok dan kuota voucher. |
| **Product** | Cari, saring, tambah, dan ubah produk, pilihan warna, varian, stok, dan gambar (unggah file atau path di `public/`). Status produk: aktif, draft, atau arsip; hanya yang aktif tampil di toko. |
| **Blog** | Tulis, jadwalkan, terbitkan, dan hapus artikel. |
| **Analytics** | Tren penjualan dan pesanan, serta penjualan per kategori. |
| **Discount** | Buat, ubah, dan hapus voucher. |
| **Settings** | Pengaturan yang sedang dipakai (hanya baca). |
| **Admin Accounts** | Daftar akun admin (hanya baca). |

Perubahan di admin langsung tampil di toko tanpa deploy ulang. Daftar produk dan pesanan di admin diperbarui otomatis setiap 60 detik selama tab terlihat.

Alur status pesanan: `awaiting_payment` → `processing` → `shipped` → `completed`, atau `cancelled`.

**Keamanan admin**
- Akun admin hanya bisa dibuat lewat terminal (`npm run admin:create`); tidak ada halaman pendaftaran.
- Sesi disimpan di database dan cookie-nya `httpOnly`.
- Setiap halaman dan Server Action admin memeriksa sesi di server.

---

## 🧰 Tech Stack

| Bagian | Teknologi |
|---|---|
| Framework | Next.js 14 (App Router) + React 18 |
| Bahasa | TypeScript |
| Styling | Tailwind CSS |
| Database | Neon Postgres + Drizzle ORM |
| Gambar produk | Neon Object Storage |
| Validasi | Zod |
| Grafik | Recharts |

---

## 📁 Struktur Proyek

```
├── app/
│   ├── page.tsx, products/, cart/, checkout/, order/, track/   # Toko
│   ├── blog/, service/                                         # Blog dan bantuan
│   └── admin/                                                  # Dashboard admin
├── components/       # Komponen UI (admin/ dan store/)
├── drizzle/          # Migrasi SQL
├── lib/
│   ├── admin/        # Logika admin (produk, pesanan, voucher, blog, statistik)
│   ├── auth/         # Password, sesi admin dan pelanggan
│   ├── db/           # Schema dan koneksi database
│   └── store/        # Logika toko (katalog, keranjang, checkout)
├── scripts/          # Seed, pembuatan admin, pemeriksaan database
└── middleware.ts     # Mengarahkan pengunjung tanpa sesi ke login admin
```

---

## 🚀 Cara Menjalankan

### 1. Clone & install

```bash
git clone https://github.com/AndikaHugaW/AERUN-Wear.git
cd AERUN-Wear
npm install
```

### 2. Atur environment variable

Salin `.env.example` ke `.env.local`, lalu isi:

| Variabel | Isi |
|---|---|
| `DATABASE_URL` | Connection string Neon yang pooled, dipakai aplikasi. |
| `DATABASE_URL_UNPOOLED` | Connection string tanpa `-pooler`, dipakai migrasi. |
| `SHIPPING_FLAT_RATE` | Ongkir flat dalam rupiah, misalnya `20000`. Kosong berarti gratis ongkir. |
| `AWS_ENDPOINT_URL_S3`, `AWS_REGION` | Alamat dan region Neon Object Storage. Dibaca saat build, jadi deploy ulang setelah mengubahnya. |
| `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` | Kunci Neon Object Storage. |

Variabel `AWS_*` berasal dari Neon, bukan akun AWS. Bucket didefinisikan di `neon.ts`: jalankan `neon link`, lalu `neon deploy` untuk membuat bucket dan mengisi variabel ini di `.env.local`. Tanpa variabel ini toko tetap berjalan, tetapi unggah gambar di admin tidak bisa dipakai.

> Jangan commit `.env.local`. File ini sudah masuk `.gitignore`.

### 3. Siapkan database

```bash
npm run db:migrate     # Buat tabel
npm run db:seed        # Opsional: isi contoh produk (tanpa foto dan deskripsi)
npm run admin:create   # Buat akun admin (password minimal 12 karakter)
```

### 4. Isi foto dan deskripsi produk

Buka **Admin → Product → Edit**, isi deskripsi, lalu pilih **Upload Images** (JPG, PNG, atau WebP, maksimal 5 MB per file). Gambar pertama jadi gambar utama.

Foto sampul kategori di beranda dan blog: simpan file di `public/images/categories/`, lalu isi path-nya di `CATEGORY_COVERS` (`lib/config.ts`). Selama masih `null`, yang tampil adalah blok netral.

### 5. Jalankan development server

```bash
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000) untuk toko, dan [http://localhost:3000/admin](http://localhost:3000/admin) untuk dashboard admin.

### Deploy di Vercel

Vercel menjalankan `vercel-build`: migrasi database dulu, lalu build. Kalau migrasi gagal, deploy batal dan versi lama tetap jalan. `DATABASE_URL` dan `DATABASE_URL_UNPOOLED` harus ada untuk Production dan Preview. Migrasi berjalan saat versi lama masih melayani pengunjung, jadi buat perubahan schema yang tetap cocok dengan kode lama (tambah kolom dulu, hapus belakangan).

### Script lain

```bash
npm run build         # Build production
npm run start         # Jalankan hasil build
npm run lint          # Cek linting
npm run db:generate   # Buat migrasi dari perubahan schema
npm run db:studio     # Lihat isi database
```

---

## 🗺️ Rencana Pengembangan

- Pembatalan otomatis pesanan yang tidak dibayar. Wajib ada sebelum toko dibuka: saat ini stok pesanan yang belum dibayar baru kembali setelah admin membatalkannya.
- Integrasi payment gateway (mis. Midtrans / Xendit)
- Cek ongkir otomatis dari kurir
- Ulasan dan rating produk

---

© AERUN Wear. All rights reserved.
