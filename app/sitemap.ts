import type { MetadataRoute } from "next";
import { GUIDES, GUIDES_UPDATED } from "@/lib/guides";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/pricing", ...GUIDES.map((guide) => `/${guide.slug}`)].map((path) => ({ url: `${SITE_URL}${path}`, lastModified: GUIDES_UPDATED }));
}
