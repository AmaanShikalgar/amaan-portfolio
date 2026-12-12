import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

// The tab icon and home-screen icon: an italic serif "A" with the logo's orange full stop, on ink.
export async function iconArt(px: number, radius: number) {
  const serif = await readFile(
    join(process.cwd(), "node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff"),
  );
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#161513",
          borderRadius: radius,
          color: "#f2efe8",
          fontFamily: "Serif",
          fontStyle: "italic",
          fontSize: px * 0.86,
          lineHeight: 1,
          paddingTop: px * 0.06,
        }}
      >
        A<span style={{ color: "#d9441f" }}>.</span>
      </div>
    ),
    { width: px, height: px, fonts: [{ name: "Serif", data: serif, style: "italic", weight: 400 }] },
  );
}
