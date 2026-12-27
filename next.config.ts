import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // the landing page used to live at /welcome
  async redirects() {
    return [{ source: "/welcome", destination: "/", permanent: true }];
  },
  serverExternalPackages: ["mongodb"],
  // the demo seed reads its field photos from disk
  outputFileTracingIncludes: { "/api/demo/*": ["./public/photos/field/*"] },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
