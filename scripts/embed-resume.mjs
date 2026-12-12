// Embeds every passage in src/data/resume-passages.json and writes src/data/resume-vectors.json.
// The browser only has to embed the visitor's query with the same model.
import { readFileSync, writeFileSync } from "node:fs";
import { EMBED_MODEL, embed, toBase64 } from "./models.mjs";

const root = new URL("../src/data/", import.meta.url);
const passages = JSON.parse(readFileSync(new URL("resume-passages.json", root), "utf8"));
const vecs = await embed(passages.map((p) => `${p.section}\n${p.text}${p.tags ? `\n${p.tags}` : ""}`));
const flat = new Float32Array(vecs.length * vecs[0].length);
vecs.forEach((v, i) => flat.set(v, i * v.length));

writeFileSync(
  new URL("resume-vectors.json", root),
  JSON.stringify({ model: EMBED_MODEL, dtype: "q8", dim: vecs[0].length, count: vecs.length, vectors: toBase64(flat) }),
);
console.log(`Embedded ${vecs.length} passages (${vecs[0].length} dims).`);
