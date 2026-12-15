import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  // Store profile Server Actions accept multipart logo uploads (up to 5 MB).
  // Keep the request cap narrowly above the validated file limit.
  experimental: {
    serverActions: {
      bodySizeLimit: "6mb",
    },
  },
};

export default nextConfig;
