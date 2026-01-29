import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: 'standalone',
  env: { REFRESH: Date.now().toString() }
};

export default nextConfig;
