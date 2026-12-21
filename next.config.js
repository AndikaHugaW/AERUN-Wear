const r2PublicUrl = process.env.R2_PUBLIC_URL

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    remotePatterns: r2PublicUrl ? [{ protocol: 'https', hostname: new URL(r2PublicUrl).hostname }] : [],
  },
}

module.exports = nextConfig
