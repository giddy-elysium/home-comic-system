/** @type {import('next').NextConfig} */
const nextConfig = {
  agentRules: false,
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "cdn.marvel.com" },
      { protocol: "https", hostname: "imagecomics.com" },
      { protocol: "https", hostname: "cdn.imagecomics.com" }
    ]
  },
  experimental: {
    agentUpgrade: false
  }
};

export default nextConfig;
