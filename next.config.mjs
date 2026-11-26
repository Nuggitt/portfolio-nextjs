/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    // Workaround for vercel/next.js#100251 (regression in 16.4): after a
    // `next dev` restart the persisted dev cache answers every HMR subscribe
    // with `restart`, so open tabs reload forever. Remove once fixed upstream.
    turbopackFileSystemCacheForDev: false,
  },
};

export default nextConfig;
