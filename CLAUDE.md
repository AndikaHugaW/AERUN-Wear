# Aturan proyek AERUN Wear

## Kode sederhana
- Pilih kode yang paling polos dan mudah dibaca. Abstraksi, helper, atau lapisan baru hanya kalau dipakai di dua tempat atau lebih.
- Jangan menambah dependency tanpa bertanya. Utamakan bawaan Next.js, Node, dan paket yang sudah terpasang.
- Fungsi pendek, nama jelas, ikuti pola yang sudah ada. Jangan menulis komentar yang hanya mengulang isi kode.
- Jangan membuat konfigurasi, opsi, atau fitur yang belum diminta.

## Cache dan file sementara
- Jangan menambah lapisan caching: tidak ada Redis, Map/memori cache buatan sendiri, `unstable_cache`, atau logika revalidate khusus. Pakai perilaku bawaan Next.js. Kalau satu halaman perlu caching, tanya dulu dan jelaskan alasannya.
- Jangan membuat file cache, log, hasil build, atau file sementara di dalam repo. `.next`, `node_modules`, `*.tsbuildinfo`, dan folder sementara harus ada di `.gitignore` dan tidak di-commit.

## Batas
- Jangan menghapus atau mengubah `.env*`, `.enola/`, `drizzle/` (migrasi), atau gambar yang masih dipakai.
- Jangan menghapus file apa pun tanpa memberi daftar dan mendapat persetujuan lebih dulu.

## Database Neon dan kuota
- Situs live memakai branch Neon `dev` (host `ep-spring-smoke-biiorc76`), bukan `production`. Jangan menghapus atau me-reset branch itu.
- Situs lokal memakai database live yang sama, jadi perubahan data di lokal langsung berlaku di toko.
- Kuota transfer Neon gratis 5 GB per bulan. Foto produk harus WebP.
- Jangan menjalankan `vercel env pull`: variabel Development di Vercel bisa masih mengarah ke branch `vercel-dev` yang sudah dihapus, dan `.env.local` akan tertimpa.
