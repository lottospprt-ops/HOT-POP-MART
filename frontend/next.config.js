/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  swcMinify: true,
  i18n: {
    locales: ['th', 'en', 'zh', 'ja', 'vi', 'ar'],
    defaultLocale: 'th',
    localeDetection: false,
  },
  images: {
    domains: ['images.unsplash.com', 'flagcdn.com', 'firebasestorage.googleapis.com'],
  },
}

module.exports = nextConfig