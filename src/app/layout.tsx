import type { Metadata, Viewport } from "next";
import "@fontsource-variable/anek-latin/wdth.css";
import "@fontsource/pixelify-sans/500.css";
import "@fontsource/nanum-pen-script/400.css";
import "@fontsource/instrument-serif/400-italic.css";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";
import { introBootScript } from "@/components/intro/boot";
import { Intro } from "@/components/intro/intro";
import { profile } from "@/lib/content";
import { SITE } from "@/lib/site";

const description =
  "Amaan Shikalgar is a full-stack and AI engineer in Pune, India. See the web apps Amaan has built, how each one works, and the resume.";

// Structured data, so search engines know this is Amaan Shikalgar's own site and tie it to the
// same person's other profiles (helps the site show up, and show up first, for his name).
const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Person",
      "@id": `${SITE}/#person`,
      name: profile.name,
      givenName: "Amaan",
      familyName: "Shikalgar",
      url: SITE,
      image: `${SITE}/desk/me.webp`,
      description,
      jobTitle: profile.role,
      worksFor: { "@type": "Organization", name: "CloudHub B.V." },
      address: { "@type": "PostalAddress", addressLocality: "Pune", addressRegion: "Maharashtra", addressCountry: "IN" },
      email: `mailto:${profile.email}`,
      alumniOf: { "@type": "CollegeOrUniversity", name: "Dr. D. Y. Patil Institute of Engineering, Management and Research, Pune" },
      sameAs: [profile.github, profile.linkedin, profile.x, profile.instagram],
      knowsAbout: ["Full-stack development", "TypeScript", "React", "Next.js", "Node.js", "PostgreSQL", "AI applications"],
    },
    {
      "@type": "WebSite",
      "@id": `${SITE}/#website`,
      url: SITE,
      name: profile.name,
      author: { "@id": `${SITE}/#person` },
    },
    {
      "@type": "ProfilePage",
      "@id": `${SITE}/#page`,
      url: SITE,
      name: `${profile.name}: portfolio`,
      isPartOf: { "@id": `${SITE}/#website` },
      mainEntity: { "@id": `${SITE}/#person` },
    },
  ],
};

const OG_ALT = "Amaan Shikalgar, full-stack developer in Pune. The name Amaan in big pixel letters, with photos and sticky notes around it.";

export const metadata: Metadata = {
  title: "Amaan Shikalgar — Full-stack & AI engineer",
  description,
  metadataBase: new URL(SITE),
  alternates: { canonical: "/" },
  authors: [{ name: profile.name, url: SITE }],
  // Google Search Console ownership check. Keep it, or the site drops out of Search Console.
  verification: { google: "A0Jia8o5K0mg08RN8QDmGp7y1ZWnt76SbcgMf-uaHKc" },
  // A static JPEG (~125 KB): WhatsApp drops preview images over ~300 KB, and the generated PNG was 1.5 MB.
  openGraph: {
    title: "Amaan Shikalgar — Full-stack & AI engineer",
    description,
    type: "website",
    url: "/",
    images: [{ url: "/og-desk.jpg", width: 1200, height: 630, type: "image/jpeg", alt: OG_ALT }],
  },
  twitter: { card: "summary_large_image", creator: "@AmaanShikalgar1", images: [{ url: "/og-desk.jpg", alt: OG_ALT }] },
};

export const viewport: Viewport = {
  themeColor: "#f4f4f0",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Decides before first paint whether the opening plays, so the page never flashes underneath it. */}
        <script dangerouslySetInnerHTML={{ __html: introBootScript }} />
      </head>
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
        />
        <Intro />
        {children}
      </body>
    </html>
  );
}
