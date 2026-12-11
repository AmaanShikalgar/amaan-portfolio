// Runs DocuMind's v2 default pipeline (structure-aware chunks, BM25 + dense, RRF, TinyBERT rerank)
// over its public demo index for each demo question, and records every stage for the site's walkthrough.
// Writes src/data/documind-walkthrough.json. Mirrors frontend/src/engine/{bm25,retrieval}.ts in
// github.com/AmaanShikalgar/DocuMindAI.
import { writeFileSync } from "node:fs";
import { embed, rerankScores } from "./models.mjs";

const RAW = "https://raw.githubusercontent.com/AmaanShikalgar/DocuMindAI/HEAD";
const CANDIDATES = 20;
const K = 5;

const get = async (path, as = "json") => {
  const r = await fetch(`${RAW}/${path}`);
  if (!r.ok) throw new Error(`${path}: ${r.status}`);
  return as === "json" ? r.json() : new Float32Array(await r.arrayBuffer());
};

// --- BM25, ported from DocuMind (rank_bm25 BM25Okapi: k1 1.5, b 0.75, epsilon 0.25) ---
const TOKEN = /[a-z0-9]+(?:[.'-][a-z0-9]+)*/g;
const STOP = new Set(
  (
    "a an and are as at be but by for from has have in is it its of on or that the this to was were " +
    "will with what which who whom how when where why does do did can could should would i you we they"
  ).split(" "),
);
const tokenize = (t) => (t.toLowerCase().match(TOKEN) ?? []).filter((w) => !STOP.has(w));

function bm25(corpus, k1 = 1.5, b = 0.75, epsilon = 0.25) {
  const freqs = corpus.map((doc) => {
    const f = new Map();
    for (const w of doc) f.set(w, (f.get(w) ?? 0) + 1);
    return f;
  });
  const lens = corpus.map((d) => d.length);
  const avgdl = lens.reduce((a, b) => a + b, 0) / corpus.length;
  const nd = new Map();
  for (const f of freqs) for (const w of f.keys()) nd.set(w, (nd.get(w) ?? 0) + 1);
  const idf = new Map();
  let sum = 0;
  const neg = [];
  for (const [w, n] of nd) {
    const v = Math.log(corpus.length - n + 0.5) - Math.log(n + 0.5);
    idf.set(w, v);
    sum += v;
    if (v < 0) neg.push(w);
  }
  for (const w of neg) idf.set(w, (epsilon * sum) / nd.size);
  return (query) => {
    const out = new Float64Array(corpus.length);
    for (const q of query) {
      const v = idf.get(q) ?? 0;
      if (!v) continue;
      freqs.forEach((f, i) => {
        const tf = f.get(q) ?? 0;
        if (tf) out[i] += (v * (tf * (k1 + 1))) / (tf + k1 * (1 - b + (b * lens[i]) / avgdl));
      });
    }
    return out;
  };
}

const index = await get("frontend/public/demo/index.json");
const vectors = await get("frontend/public/demo/vectors_structure.f32", "f32");
const spans = await get("eval/results/evidence_spans.json");
const chunks = index.chunks.structure;
const dim = index.dim;
if (vectors.length !== chunks.length * dim) throw new Error("vector / chunk count mismatch");

const indexText = (c) => (c.section ? `${c.section}\n${c.text}` : c.text);
const score = bm25(chunks.map((c) => tokenize(indexText(c))).map((t) => (t.length ? t : ["_"])));
const docs = Object.fromEntries(index.docs.map((d) => [d.id, d]));

const used = new Set();
const questions = [];
for (const q of index.questions) {
  const tokens = tokenize(q);

  const s = score(tokens);
  const sparse = [...s.keys()].sort((a, b) => s[b] - s[a]).slice(0, CANDIDATES).filter((i) => s[i] > 0);

  const [qv] = await embed([q]);
  const dense = chunks
    .map((_, i) => {
      let d = 0;
      for (let k = 0; k < dim; k++) d += qv[k] * vectors[i * dim + k];
      return [i, d];
    })
    .sort((a, b) => b[1] - a[1])
    .slice(0, CANDIDATES);

  const dRank = new Map(dense.map(([i], r) => [i, r + 1]));
  const sRank = new Map(sparse.map((i, r) => [i, r + 1]));
  const rrf = new Map();
  for (const ranks of [dRank, sRank]) for (const [i, r] of ranks) rrf.set(i, (rrf.get(i) ?? 0) + 1 / (60 + r));
  const fused = [...rrf.entries()].sort((a, b) => b[1] - a[1]).slice(0, CANDIDATES);

  const logits = await rerankScores(q, fused.map(([i]) => indexText(chunks[i])));
  const reranked = fused
    .map(([i], j) => ({ i, logit: logits[j], fusedRank: j + 1 }))
    .sort((a, b) => b.logit - a.logit || a.fusedRank - b.fusedRank)
    .slice(0, K);

  // Mark chunks that overlap the hand-labelled evidence for this question, if it is in the eval set.
  const ev = spans.find((x) => x.question === q)?.spans ?? [];
  const isEvidence = (i) =>
    ev.some((e) => e.doc_id === chunks[i].doc_id && e.page === chunks[i].page && chunks[i].start < e.end && e.start < chunks[i].end);

  for (const [i] of [...dense, ...fused]) used.add(i);
  sparse.forEach((i) => used.add(i));

  questions.push({
    q,
    tokens,
    labelled: ev.length > 0,
    bm25: sparse.map((i) => ({ i, score: +s[i].toFixed(3) })),
    dense: dense.map(([i, d]) => ({ i, score: +d.toFixed(4) })),
    fused: fused.map(([i, v]) => ({ i, score: +v.toFixed(5), d: dRank.get(i) ?? null, s: sRank.get(i) ?? null })),
    final: reranked.map((r) => ({ ...r, logit: +r.logit.toFixed(3), evidence: isEvidence(r.i) })),
  });
  console.log(q, "→ top:", chunks[reranked[0].i].section || chunks[reranked[0].i].text.slice(0, 50), "| evidence in top 5:", reranked.some((r) => isEvidence(r.i)), ev.length ? "" : "(not in eval set)");
}

const trim = (t, n) => (t.length > n ? t.slice(0, n).replace(/\s+\S*$/, "") + "…" : t);
writeFileSync(
  new URL("../src/data/documind-walkthrough.json", import.meta.url),
  JSON.stringify({
    source: "github.com/AmaanShikalgar/DocuMindAI · frontend/public/demo",
    totalChunks: chunks.length,
    docs: index.docs.map((d) => ({ id: d.id, title: d.title, pages: d.num_pages, chunks: d.num_chunks.structure })),
    chunks: Object.fromEntries(
      [...used].map((i) => [
        i,
        { doc: docs[chunks[i].doc_id].title, page: chunks[i].page, section: chunks[i].section, text: trim(chunks[i].text.replace(/\s+/g, " "), 260) },
      ]),
    ),
    questions,
  }),
);
console.log(`Wrote ${questions.length} questions, ${used.size} chunks.`);
