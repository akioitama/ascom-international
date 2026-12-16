import type { MetadataRoute } from "next";
import { getDivisions, getIndustries, getProducts } from "@/lib/content";
import { siteUrl } from "@/lib/utils";

// Projects are browsed on /projects and on their business page, so there are no per-project
// URLs to list; the sitemap names only the pages that exist.
export default function sitemap(): MetadataRoute.Sitemap {
  const site = siteUrl();
  const paths = [
    "",
    "/about",
    "/businesses",
    "/products",
    "/projects",
    "/industries",
    "/resources",
    "/careers",
    "/contact",
    "/code-of-conduct",
    ...getDivisions().map((item) => `/businesses/${item.slug}`),
    ...getProducts().map((item) => `/products/${item.slug}`),
    ...getIndustries().map((item) => `/industries/${item.slug}`),
  ];
  return paths.map((path) => ({ url: `${site}${path || "/"}` }));
}
