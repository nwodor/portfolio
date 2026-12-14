import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // The development badge overlaps the phone dock in the local preview.
  devIndicators: process.env.npm_lifecycle_event === "preview" ? false : undefined,
  output: "standalone",
  // Keep server.js beside the copied public assets even if a parent has a lockfile.
  outputFileTracingRoot: __dirname,
  turbopack: { root: __dirname },
  images: {
    unoptimized: true,
  },
  async redirects() {
    return [
      { source: "/preview", destination: "/", permanent: true },
      { source: "/preview/projects", destination: "/projects", permanent: true },
      { source: "/preview/research", destination: "/research", permanent: true },
      { source: "/preview/certificates", destination: "/certificates", permanent: true },
      { source: "/preview/certificate-file", destination: "/certificate-file", permanent: true },
    ];
  },
};

export default nextConfig;
