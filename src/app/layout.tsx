import type { Metadata, Viewport } from "next";
import "@fontsource/instrument-serif/400.css";
import "@fontsource/instrument-serif/400-italic.css";
import "@fontsource-variable/inter-tight";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";
import { introBootScript } from "@/components/intro/boot";
import { Intro } from "@/components/intro/intro";

const description =
  "Full-stack engineer in Pune. I build web apps end to end, and the tools that make them useful.";

export const metadata: Metadata = {
  title: "Amaan Shikalgar — Full-stack & AI engineer",
  description,
  metadataBase: new URL("https://amaan-shikalgar.vercel.app"),
  openGraph: { title: "Amaan Shikalgar — Full-stack & AI engineer", description, type: "website", url: "/" },
  twitter: { card: "summary_large_image" },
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
      </head>
      <body className="grain">
        <Intro />
        {children}
      </body>
    </html>
  );
}
