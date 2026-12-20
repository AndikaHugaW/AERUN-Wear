# AERUN Wear — Website E-Commerce Fashion & Streetwear

AERUN Wear adalah website e-commerce untuk produk fashion dan streetwear. Website ini dibangun dengan **Next.js 14 (App Router)**, **TypeScript**, **Tailwind CSS**, dan **Supabase**. Pelanggan bisa menjelajahi koleksi, menyaring produk, menyimpan wishlist, mengisi keranjang, dan checkout dengan kode diskon. Admin mengelola produk, pesanan, pengguna, diskon, dan konten blog dari satu dashboard.

---

## ✨ Fitur untuk Pelanggan

### 🛍️ Katalog & Penjelajahan Produk
- **Halaman beranda** dengan hero section dinamis (gambar diatur dari database), animasi *parallax*, *scroll reveal*, dan *infinite moving cards*.
- **New Arrivals**: produk terbaru tampil otomatis di beranda.
- **Daftar produk** dengan filter **kategori, brand, gender, warna, ukuran, dan rentang harga**. Daftar brand diperbarui otomatis saat admin menambah brand baru.
- **Pencarian produk** berdasarkan nama.
- **Detail produk** berisi galeri banyak gambar, pilihan warna dan ukuran, serta tombol tambah ke keranjang atau wishlist.

### ❤️ Wishlist & 🛒 Keranjang
- Simpan produk favorit ke **wishlist** dan pindahkan ke keranjang kapan saja.
- **Keranjang belanja** menyimpan varian warna dan ukuran, jumlah item, dan subtotal. Data keranjang tersimpan per akun di database.

### 💳 Checkout & Pesanan
- **Checkout** dengan form alamat pengiriman, ongkos kirim, dan ringkasan pesanan.
- Pilihan **metode pembayaran**: kartu kredit, PayPal, dan transfer bank (alur UI, belum terhubung ke payment gateway).
- **Kode diskon / voucher**: potongan persentase atau nominal tetap, dengan syarat minimal belanja.
- **Halaman konfirmasi pesanan** setelah checkout berhasil.

### 👤 Akun Pengguna
- **Registrasi, login, lupa password, dan reset password** lewat Supabase Auth.
- **Halaman profil**: ubah data diri, unggah foto profil (avatar), dan lihat riwayat pesanan.
- **Notifikasi**: pemberitahuan status pesanan dan promo, dengan opsi tandai sudah dibaca satu per satu atau sekaligus.

### 📰 Konten & Brand
- **Blog / editorial**: artikel lookbook, rilis koleksi, dan cerita brand.
- Halaman **About Us** dan **Service** untuk informasi brand dan layanan.
- **Modal promo diskon** yang muncul untuk menarik pengunjung baru.

---

## 🧑‍💼 Fitur Dashboard Admin (`/admin`)

| Modul | Fungsi |
|---|---|
| **Dashboard** | Ringkasan penjualan, jumlah pesanan, dan jumlah pengguna dalam bentuk grafik (Recharts). |
| **Analytics** | Grafik tren pendapatan dan performa penjualan. |
| **Produk** | Tambah, ubah, dan hapus produk; unggah banyak gambar; atur kategori, brand, gender, warna, ukuran, harga, dan stok. |
| **Pesanan** | Lihat semua pesanan dan ubah statusnya (`pending` → `paid` → `processing` → `completed` / `cancelled`). |
| **Pengguna** | Kelola akun pelanggan dan role pengguna. |
| **Diskon** | Buat dan kelola kode voucher (persentase atau nominal tetap, minimal pembelian). |
| **Blog** | Tulis, ubah, dan terbitkan artikel. |
| **Chat** | Tampilan panel live chat dengan pelanggan (masih prototipe UI dengan data contoh). |
| **Settings & Help** | Pengaturan toko dan halaman bantuan admin. |

**Keamanan admin**
- Login admin terpisah (`/admin/sign-in`) dengan sesi yang tidak bercampur dengan sesi pelanggan.
- Pendaftaran admin memerlukan **kode admin** (`NEXT_PUBLIC_ADMIN_CODE`).
- **Middleware** memeriksa role `admin` di tabel `profiles` sebelum mengizinkan akses ke halaman `/admin`.
- **Row Level Security (RLS)** Supabase melindungi data produk, keranjang, wishlist, dan pesanan.

---

## 🧰 Tech Stack

| Bagian | Teknologi |
|---|---|
| Framework | Next.js 14 (App Router) + React 18 |
| Bahasa | TypeScript |
| Styling | Tailwind CSS, `class-variance-authority`, `tailwind-merge` |
| Backend & Database | Supabase (PostgreSQL, Auth, Storage) |
| Grafik | Recharts |
| Ikon | Lucide React |
| Utilitas tanggal | date-fns |

---

## 📁 Struktur Proyek

```
├── app/
│   ├── page.tsx              # Beranda
│   ├── products/             # Katalog & detail produk
│   ├── cart/                 # Keranjang
│   ├── wishlist/             # Wishlist
│   ├── checkout/             # Checkout
│   ├── order-confirmation/   # Konfirmasi pesanan
│   ├── profile/              # Profil & riwayat pesanan
│   ├── notifications/        # Notifikasi pengguna
│   ├── blog/                 # Artikel blog
│   ├── admin/                # Dashboard admin
│   └── api/                  # API routes (produk, cart, order, diskon, dll.)
├── components/               # Komponen UI (Navigation, Hero, Footer, dll.)
├── hooks/                    # Custom hooks (useAuth)
├── lib/                      # Supabase client & utilitas
├── supabase/                 # Schema, migrasi SQL, RLS, dan seed data
├── middleware.ts             # Proteksi route admin
└── public/                   # Aset statis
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

Buat file `.env.local` di root proyek:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
NEXT_PUBLIC_ADMIN_CODE=your-admin-registration-code
```

> Jangan commit `.env.local`. File ini sudah masuk `.gitignore`.

### 3. Siapkan database Supabase

Jalankan file SQL berikut di **Supabase SQL Editor**, sesuai urutan:

1. `supabase/schema.sql`: tabel utama
2. Semua file di `supabase/migrations/`: cart, wishlist, orders, discounts, notifications, blog, dan avatar bucket
3. `supabase/rls_policies_products.sql` dan `supabase/storage_setup.sql`: kebijakan keamanan dan storage
4. *(Opsional)* `supabase/seed_products.sql`: contoh data produk

Untuk menjadikan sebuah akun admin:

```sql
UPDATE profiles SET role = 'admin' WHERE email = 'email-admin@example.com';
```

Panduan detail ada di [`supabase/README_SEED.md`](supabase/README_SEED.md) dan [`MIGRATION_INSTRUCTIONS.md`](MIGRATION_INSTRUCTIONS.md).

### 4. Jalankan development server

```bash
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000) untuk toko, dan [http://localhost:3000/admin](http://localhost:3000/admin) untuk dashboard admin.

### Script lain

```bash
npm run build   # Build production
npm run start   # Jalankan hasil build
npm run lint    # Cek linting
```

---

## 🗺️ Rencana Pengembangan

- Integrasi payment gateway (mis. Midtrans / Xendit)
- Live chat admin–pelanggan secara realtime
- Cek ongkir otomatis dari kurir
- Ulasan dan rating produk

---

© AERUN Wear. All rights reserved.
