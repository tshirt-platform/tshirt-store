import type { NextConfig } from "next";
import { adminOrigins } from "./src/lib/templates/admin-origins";

// Not the checked environment: `next start` reads this file too, where values given to the build may be missing.
// The headers themselves are written down by the build, which has checked the values.
const backendUrl = process.env.NEXT_PUBLIC_MEDUSA_URL || "http://localhost:9000";
const moreAdmins = process.env.NEXT_PUBLIC_ADMIN_ORIGINS ?? "";

const nextConfig: NextConfig = {
  // Asked for by browsers and feed readers that do not look at the page
  redirects: async () => [{ source: "/favicon.ico", destination: "/shop-icon", permanent: false }],
  headers: async () => [
    {
      // Only the admin may show this page in a frame, and no search engine should list it
      source: "/template-preview",
      headers: [
        {
          key: "Content-Security-Policy",
          value: `frame-ancestors ${adminOrigins(backendUrl, moreAdmins).join(" ")}`,
        },
        { key: "X-Robots-Tag", value: "noindex, nofollow" },
      ],
    },
  ],
  // Read from disk to put share pictures together; nothing imports them, so they have to be named
  outputFileTracingIncludes: { "/share-picture/*": ["./public/images/garment/*"] },
};

export default nextConfig;
