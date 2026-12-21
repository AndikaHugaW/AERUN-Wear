const storageUrl = process.env.AWS_ENDPOINT_URL_S3

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async redirects() {
    return [{ source: '/aboutus', destination: '/blog', permanent: true }]
  },
  images: {
    remotePatterns: storageUrl
      ? [{ protocol: 'https', hostname: new URL(storageUrl).hostname, pathname: '/product-images/**' }]
      : [],
  },
}

module.exports = nextConfig
