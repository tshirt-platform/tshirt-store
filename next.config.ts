import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Read from disk to put share pictures together; nothing imports them, so they have to be named
  outputFileTracingIncludes: { "/api/share-picture/*": ["./public/images/garment/*"] },
};

export default nextConfig;
