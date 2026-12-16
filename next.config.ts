import type { NextConfig } from "next";

// Sent with every page. `frame-ancestors 'none'` is the only CSP rule, so scripts and styles are not affected.
const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=(self)" },
];

const nextConfig: NextConfig = {
  // Produces .next/standalone: a minimal server + only the files it needs.
  // The Dockerfile copies just that into the final image.
  output: "standalone",
  experimental: {
    serverActions: {
      allowedOrigins: [
        "localhost:3000",
        "127.0.0.1:3000",
        "100.107.144.103:3000",
        "*.trycloudflare.com",
        "*.vercel.app",
        "cement.buildcity.cloud",
      ],
    },
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
