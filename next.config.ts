import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          // Upgrade legacy HTTP image/media URLs to HTTPS so storefronts do not
          // silently load insecure mixed-content resources on custom domains.
          { key: "Content-Security-Policy", value: "upgrade-insecure-requests" },
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
        ],
      },
    ];
  },
};

export default nextConfig;
