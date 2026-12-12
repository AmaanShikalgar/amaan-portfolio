import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: "https://amaan-shikalgar.vercel.app/", changeFrequency: "monthly", priority: 1 },
    { url: "https://amaan-shikalgar.vercel.app/resume.pdf", changeFrequency: "monthly", priority: 0.8 },
  ];
}
