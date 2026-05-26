/** @type {import('next').NextConfig} */
const nextConfig = {
  // Next.js 16 uses Turbopack by default — we add an empty turbopack config
  // to confirm we know what we're doing (no custom bundler config needed).
  // Babylon.js works fine with Turbopack out of the box!
  turbopack: {},
};

export default nextConfig;
