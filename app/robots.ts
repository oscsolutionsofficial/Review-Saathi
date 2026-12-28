import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/client/", "/admin/", "/api/", "/login", "/onboarding", "/forgot-password", "/change-password"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
