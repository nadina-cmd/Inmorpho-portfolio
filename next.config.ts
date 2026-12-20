import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: "/",
        destination: "/nadina-portfolio.html",
      },
      {
        source: "/work/:slug",
        destination: "/work/:slug.html",
      },
    ];
  },
};

export default nextConfig;
