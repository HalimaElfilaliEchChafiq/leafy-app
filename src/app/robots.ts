import type { MetadataRoute } from "next";
import { env } from "@/server/env";

/** Read on request: the address and the products are known only at run time. */
export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/api", "/cart", "/checkout", "/order"],
    },
    sitemap: `${env().SITE_URL}/sitemap.xml`,
  };
}
