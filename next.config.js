const storageUrl = process.env.AWS_ENDPOINT_URL_S3

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async redirects() {
    return [
      { source: '/aboutus', destination: '/blog', permanent: true },
      // Halaman masuk/daftar sudah diganti modal; tautan lama membuka modal di beranda.
      { source: '/sign-in', destination: '/?auth=sign-in', permanent: false },
      { source: '/sign-up', destination: '/?auth=sign-up', permanent: false },
    ]
  },
  images: {
    deviceSizes: [640, 828, 1200, 1920],
    // 31 hari. Foto di public/ yang diganti harus memakai nama file baru, supaya versi lamanya tidak terus tampil.
    minimumCacheTTL: 2678400,
    remotePatterns: storageUrl
      ? [{ protocol: 'https', hostname: new URL(storageUrl).hostname, pathname: '/product-images/**' }]
      : [],
  },
}

module.exports = nextConfig
