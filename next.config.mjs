/** @type {import('next').NextConfig} */
const nextConfig = {
  // Don't generate AGENTS.md (AI-assistant notes) on `next dev` / `next build`.
  agentRules: false,
  experimental: {
    agentUpgrade: false
  }
};

export default nextConfig;
