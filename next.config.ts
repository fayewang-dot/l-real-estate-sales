import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "lrealestate.com.au" },
      { protocol: "https", hostname: "*.lrealestate.com.au" },
    ],
  },
};

export default nextConfig;
