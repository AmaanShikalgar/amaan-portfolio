import type { MetadataRoute } from "next";
import { projects } from "@/lib/content";
import { SITE, UPDATED } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE}/`, lastModified: UPDATED, images: [`${SITE}/desk/me.webp`, ...projects.map((p) => SITE + p.image.src)] },
    { url: `${SITE}/about`, lastModified: UPDATED, images: [`${SITE}/desk/me.webp`] },
    { url: `${SITE}/off-duty` },
    { url: `${SITE}/resume.pdf` },
  ];
}
