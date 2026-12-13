import type { Metadata, Viewport } from "next";
import "@fontsource/instrument-serif/400.css";
import "@fontsource/instrument-serif/400-italic.css";
import "@fontsource-variable/inter-tight";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";
import { introBootScript } from "@/components/intro/boot";
import { Daylight } from "@/components/daylight";
import { daylightBootScript } from "@/lib/daylight";
import { Intro } from "@/components/intro/intro";
import { profile } from "@/lib/content";

const SITE = "https://amaan-shikalgar.vercel.app";

// Structured data, so search engines know this is Amaan Shikalgar's own site and tie it to the
// same person's GitHub and LinkedIn (helps the site show up, and show up first, for his name).
const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Person",
      "@id": `${SITE}/#person`,
      name: profile.name,
      url: SITE,
      image: `${SITE}/og.jpg`,
      jobTitle: "Full-stack engineer",
      worksFor: { "@type": "Organization", name: "CloudHub B.V." },
      address: { "@type": "PostalAddress", addressLocality: "Pune", addressRegion: "Maharashtra", addressCountry: "IN" },
      email: `mailto:${profile.email}`,
      sameAs: [profile.github, profile.linkedin],
      knowsAbout: ["Full-stack development", "TypeScript", "React", "Next.js", "Node.js", "PostgreSQL", "AI applications"],
    },
    {
      "@type": "WebSite",
      "@id": `${SITE}/#website`,
      url: SITE,
      name: profile.name,
      author: { "@id": `${SITE}/#person` },
    },
  ],
};

const description =
  "Full-stack engineer in Pune. I build web apps end to end, and the tools that make them useful.";

const OG_ALT = "Amaan Shikalgar, full-stack developer. The Creation of Adam, reimagined with machines.";

export const metadata: Metadata = {
  title: "Amaan Shikalgar — Full-stack & AI engineer",
  description,
  metadataBase: new URL(SITE),
  alternates: { canonical: "/" },
  authors: [{ name: profile.name, url: SITE }],
  // Google Search Console ownership check. Keep it, or the site drops out of Search Console.
  verification: { google: "A0Jia8o5K0mg08RN8QDmGp7y1ZWnt76SbcgMf-uaHKc" },
  // A static JPEG (~145 KB): WhatsApp drops preview images over ~300 KB, and the generated PNG was 1.5 MB.
  openGraph: {
    title: "Amaan Shikalgar — Full-stack & AI engineer",
    description,
    type: "website",
    url: "/",
    images: [{ url: "/og.jpg", width: 1200, height: 630, type: "image/jpeg", alt: OG_ALT }],
  },
  twitter: { card: "summary_large_image", images: [{ url: "/og.jpg", alt: OG_ALT }] },
};

export const viewport: Viewport = {
  themeColor: "#f2efe8",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Decides before first paint whether the opening plays, so the page never flashes underneath it. */}
        <script dangerouslySetInnerHTML={{ __html: introBootScript }} />
        {/* Tints the paper for the time of day in India before first paint. */}
        <script dangerouslySetInnerHTML={{ __html: daylightBootScript }} />
      </head>
      <body className="grain">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
        />
        <Intro />
        {children}
        <Daylight />
      </body>
    </html>
  );
}
