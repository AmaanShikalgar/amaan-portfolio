// Lays DocuMind's 695 chunk embeddings (MiniLM, 384 dims) out in 3D with t-SNE, together with the
// four demo questions, so the site can draw the library as a point cloud.
// Reads src/data/documind-walkthrough.json for the questions and what each retrieved.
// Writes src/data/documind-galaxy.json.
import { readFileSync, writeFileSync } from "node:fs";
import { embed } from "./models.mjs";

const RAW = "https://raw.githubusercontent.com/AmaanShikalgar/DocuMindAI/HEAD";
const get = async (path, as = "json") => {
  const r = await fetch(`${RAW}/${path}`);
  if (!r.ok) throw new Error(`${path}: ${r.status}`);
  return as === "json" ? r.json() : new Float32Array(await r.arrayBuffer());
};

const walk = JSON.parse(readFileSync(new URL("../src/data/documind-walkthrough.json", import.meta.url), "utf8"));
const index = await get("frontend/public/demo/index.json");
const vectors = await get("frontend/public/demo/vectors_structure.f32", "f32");
const chunks = index.chunks.structure;
const dim = index.dim;

const qvecs = await embed(walk.questions.map((q) => q.q));
const N = chunks.length + qvecs.length;
const X = [];
for (let i = 0; i < chunks.length; i++) X.push(vectors.subarray(i * dim, (i + 1) * dim));
for (const q of qvecs) X.push(q);

// --- exact t-SNE (small N), seeded so the layout is the same on every run ---
let seed = 7;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(2 * Math.PI * rnd());

const D = new Float64Array(N * N);
for (let i = 0; i < N; i++)
  for (let j = i + 1; j < N; j++) {
    let dot = 0;
    for (let k = 0; k < dim; k++) dot += X[i][k] * X[j][k];
    D[i * N + j] = D[j * N + i] = Math.max(0, 2 - 2 * dot); // squared distance of unit vectors
  }

const PERPLEXITY = 30;
const P = new Float64Array(N * N);
const target = Math.log(PERPLEXITY);
for (let i = 0; i < N; i++) {
  let lo = 0, hi = Infinity, beta = 1;
  for (let it = 0; it < 60; it++) {
    let sum = 0, H = 0;
    for (let j = 0; j < N; j++) {
      if (j === i) continue;
      const p = Math.exp(-D[i * N + j] * beta);
      P[i * N + j] = p;
      sum += p;
    }
    for (let j = 0; j < N; j++) {
      if (j === i) continue;
      const p = P[i * N + j] / sum;
      P[i * N + j] = p;
      if (p > 1e-12) H -= p * Math.log(p);
    }
    if (Math.abs(H - target) < 1e-4) break;
    if (H > target) { lo = beta; beta = hi === Infinity ? beta * 2 : (beta + hi) / 2; }
    else { hi = beta; beta = (beta + lo) / 2; }
  }
}
for (let i = 0; i < N; i++)
  for (let j = i + 1; j < N; j++) {
    const p = Math.max((P[i * N + j] + P[j * N + i]) / (2 * N), 1e-12);
    P[i * N + j] = P[j * N + i] = p;
  }

const Y = new Float64Array(N * 3).map(() => gauss() * 1e-4);
const V = new Float64Array(N * 3);
const G = new Float64Array(N * 3).fill(1);
const num = new Float64Array(N * N);
const ITERS = 900;
const LR = 20;
for (let it = 0; it < ITERS; it++) {
  const exag = it < 120 ? 4 : 1;
  const mom = it < 250 ? 0.5 : 0.8;
  let Z = 0;
  for (let i = 0; i < N; i++)
    for (let j = i + 1; j < N; j++) {
      const dx = Y[i * 3] - Y[j * 3], dy = Y[i * 3 + 1] - Y[j * 3 + 1], dz = Y[i * 3 + 2] - Y[j * 3 + 2];
      const q = 1 / (1 + dx * dx + dy * dy + dz * dz);
      num[i * N + j] = num[j * N + i] = q;
      Z += 2 * q;
    }
  for (let i = 0; i < N; i++) {
    let gx = 0, gy = 0, gz = 0;
    for (let j = 0; j < N; j++) {
      if (j === i) continue;
      const q = num[i * N + j];
      const m = (exag * P[i * N + j] - q / Z) * q;
      gx += m * (Y[i * 3] - Y[j * 3]);
      gy += m * (Y[i * 3 + 1] - Y[j * 3 + 1]);
      gz += m * (Y[i * 3 + 2] - Y[j * 3 + 2]);
    }
    const g = [4 * gx, 4 * gy, 4 * gz];
    for (let d = 0; d < 3; d++) {
      const k = i * 3 + d;
      G[k] = Math.sign(g[d]) !== Math.sign(V[k]) ? G[k] + 0.2 : Math.max(0.01, G[k] * 0.8);
      V[k] = mom * V[k] - LR * G[k] * g[d];
      Y[k] += V[k];
    }
  }
  if (it % 150 === 0) process.stdout.write(`iter ${it}\n`);
}

// center and scale into a unit ball
const c = [0, 0, 0];
for (let i = 0; i < N; i++) for (let d = 0; d < 3; d++) c[d] += Y[i * 3 + d] / N;
// Scale by the 95th-percentile radius so a few far outliers don't squash the rest, then pull outliers in.
const radii = [];
for (let i = 0; i < N; i++) {
  let s = 0;
  for (let d = 0; d < 3; d++) s += (Y[i * 3 + d] - c[d]) ** 2;
  radii.push(Math.sqrt(s));
}
const r = [...radii].sort((a, b) => a - b)[Math.floor(N * 0.95)];
const pos = (i) => {
  const k = radii[i] / r > 1.15 ? (1.15 + Math.log(radii[i] / r / 1.15) * 0.2) / (radii[i] / r) : 1;
  return [0, 1, 2].map((d) => Math.round(((Y[i * 3 + d] - c[d]) / r) * k * 1000) / 1000);
};

const docIds = walk.docs.map((d) => d.id);
const out = {
  source: "DocuMind demo index (structure-aware chunks), MiniLM embeddings, 3D t-SNE",
  docs: walk.docs.map((d) => ({ title: d.title, chunks: d.chunks })),
  points: chunks.map((ch, i) => [...pos(i), docIds.indexOf(ch.doc_id)]),
  questions: walk.questions.map((q, k) => ({
    q: q.q,
    at: pos(chunks.length + k),
    candidates: q.fused.map((x) => x.i),
    top: q.final.map((x) => x.i),
    answer: q.final.find((x) => x.evidence)?.i ?? null,
  })),
};
const file = new URL("../src/data/documind-galaxy.json", import.meta.url);
writeFileSync(file, JSON.stringify(out));
console.log(`Wrote ${out.points.length} points and ${out.questions.length} questions`);
