import type { MetadataRoute } from "next";
import { projects } from "@/lib/content";
import { SITE } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE}/`, images: [`${SITE}/desk/me.webp`, ...projects.map((p) => SITE + p.image.src)] },
    { url: `${SITE}/off-duty` },
    { url: `${SITE}/resume.pdf` },
  ];
}
