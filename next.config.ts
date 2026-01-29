import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["better-sqlite3"],
  env: { REFRESH: Date.now().toString() }
};

export default nextConfig;
