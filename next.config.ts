import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: 'standalone',
  env: { REFRESH: Date.now().toString() },
  experimental: {
    serverActions: {
      bodySizeLimit: '100mb',
    },
  },
};

export default nextConfig;
