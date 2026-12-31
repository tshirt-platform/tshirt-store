import type { NextConfig } from "next";
import { env } from "./src/lib/env";
import { adminOrigins } from "./src/lib/templates/admin-origins";

const nextConfig: NextConfig = {
  headers: async () => [
    {
      // Only the admin may show this page in a frame, and no search engine should list it
      source: "/template-preview",
      headers: [
        {
          key: "Content-Security-Policy",
          value: `frame-ancestors ${adminOrigins(env.NEXT_PUBLIC_MEDUSA_URL, env.NEXT_PUBLIC_ADMIN_ORIGINS).join(" ")}`,
        },
        { key: "X-Robots-Tag", value: "noindex, nofollow" },
      ],
    },
  ],
};

export default nextConfig;
