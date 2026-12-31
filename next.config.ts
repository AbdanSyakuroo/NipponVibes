import type { NextConfig } from "next";
import { redirects, rewrites } from "./src/i18n/routes";

const config: NextConfig = {
  serverExternalPackages: ["@libsql/client"],
  poweredByHeader: false,
  images: { formats: ["image/avif", "image/webp"], qualities: [55, 75], deviceSizes: [640, 750, 828, 960, 1080, 1200, 1920, 2048, 3840] },
  // Alamat Indonesia dan Inggris untuk halaman yang sama, lihat src/i18n/routes.ts.
  rewrites: async () => rewrites,
  redirects: async () => redirects,
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      ],
    },
    // Rekaman suara jarang berubah, jadi browser cukup mengunduhnya sekali.
    { source: "/suara/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=2592000" }] },
  ],
};

export default config;
