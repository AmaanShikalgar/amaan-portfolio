import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const alt = "Amaan Shikalgar, full-stack developer. The Creation of Adam, reimagined with machines.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// The link card LinkedIn, X and chat apps show: the opening's painting, with the name set in the site's serif.
export default async function Image() {
  const root = process.cwd();
  const [painting, serif, serifItalic] = await Promise.all([
    readFile(join(root, "public/hero/creation-machines.jpg")),
    readFile(join(root, "node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff")),
    readFile(join(root, "node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff")),
  ]);
  const src = `data:image/jpeg;base64,${painting.toString("base64")}`;
  // Painting is 1483×672; at 630px tall it is ~1390 wide. Shift it so the two hands sit near the centre.
  const w = Math.round((630 * 1483) / 672);

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: "#161513" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} width={w} height={630} style={{ position: "absolute", left: -Math.round(w * 0.44 - 600), top: 0 }} alt="" />
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            height: 330,
            display: "flex",
            background: "linear-gradient(to bottom, rgba(22,21,19,0), rgba(22,21,19,0.92) 55%)",
          }}
        />
        <div style={{ position: "absolute", left: 64, bottom: 52, display: "flex", flexDirection: "column", color: "#f2efe8" }}>
          <div style={{ fontFamily: "Serif", fontStyle: "italic", fontSize: 104, lineHeight: 1 }}>Amaan Shikalgar</div>
          <div style={{ fontFamily: "Serif", fontSize: 36, marginTop: 14, color: "#e9e5db" }}>
            I build web apps end to end, and the tools that make them useful.
          </div>
        </div>
        <div
          style={{
            position: "absolute",
            right: 64,
            top: 48,
            display: "flex",
            background: "#161513",
            color: "#f2efe8",
            padding: "10px 18px",
            fontFamily: "Serif",
            fontSize: 28,
          }}
        >
          amaan-shikalgar.vercel.app
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Serif", data: serif, style: "normal", weight: 400 },
        { name: "Serif", data: serifItalic, style: "italic", weight: 400 },
      ],
    },
  );
}
