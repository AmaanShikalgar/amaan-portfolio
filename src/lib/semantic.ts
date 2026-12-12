// Loads the MiniLM embedding model in the browser, only when someone first searches.
// transformers.js comes from the CDN at runtime (not bundled), so the site's own JavaScript stays small.
// The passage vectors were made offline with the same model and settings (scripts/embed-resume.mjs).
// They load on demand too (loadSpace), so they aren't part of the page's first download.

const EMBED_MODEL = "Xenova/all-MiniLM-L6-v2";

const LIB = "https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2/dist/transformers.min.js";

export type LoadState = { status: "idle" | "loading" | "ready" | "error"; loaded: number; total: number };

type Embedder = (text: string) => Promise<Float32Array>;
let embedder: Promise<Embedder> | null = null;

export function loadEmbedder(onProgress: (loaded: number, total: number) => void): Promise<Embedder> {
  embedder ??= (async () => {
    // one retry: a single dropped request to the CDN shouldn't break meaning search
    const lib = await import(/* webpackIgnore: true */ LIB).catch(
      () => new Promise((ok) => setTimeout(ok, 1500)).then(() => import(/* webpackIgnore: true */ LIB + "?retry")),
    );
    const { pipeline, env } = lib;
    env.allowLocalModels = false;
    const files = new Map<string, { loaded: number; total: number }>();
    const extractor = await pipeline("feature-extraction", EMBED_MODEL, {
      dtype: "q8",
      progress_callback: (e: { status: string; file: string; loaded: number; total: number }) => {
        if (e.status !== "progress") return;
        files.set(e.file, { loaded: e.loaded, total: e.total });
        let loaded = 0;
        let total = 0;
        for (const f of files.values()) {
          loaded += f.loaded;
          total += f.total;
        }
        onProgress(loaded, total);
      },
    });
    return async (text: string) => {
      const out = await extractor(text, { pooling: "mean", normalize: true });
      return out.data as Float32Array;
    };
  })();
  embedder.catch(() => (embedder = null));
  return embedder;
}

function decode(b64: string) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Float32Array(bytes.buffer);
}

export type Space = {
  denseScores: (q: Float32Array) => number[];
  passagePoints: [number, number, number][];
};
let space: Promise<Space> | null = null;

export function loadSpace(): Promise<Space> {
  space ??= import("@/data/resume-vectors.json").then(({ default: resumeVectors }) => {
    if (resumeVectors.model !== EMBED_MODEL) console.warn("resume vectors were made with", resumeVectors.model);
    const passageVectors = decode(resumeVectors.vectors);


    // Cosine similarity of the query against every passage (both are unit length, so a dot product).
    function denseScores(q: Float32Array): number[] {
      const { dim, count } = resumeVectors;
      return Array.from({ length: count }, (_, i) => {
        let s = 0;
        for (let d = 0; d < dim; d++) s += q[d] * passageVectors[i * dim + d];
        return s;
      });
    }

    // A 3D layout of the passages for the resume-space figure: the top three principal components of the
    // passage embeddings (computed here from the 20 vectors, via their small Gram matrix), scaled into a unit ball.
    const points = (): [number, number, number][] => {
      const { dim, count } = resumeVectors;
      const mean = new Float64Array(dim);
      for (let i = 0; i < count; i++) for (let d = 0; d < dim; d++) mean[d] += passageVectors[i * dim + d] / count;
      const X = Array.from({ length: count }, (_, i) =>
        Float64Array.from({ length: dim }, (_, d) => passageVectors[i * dim + d] - mean[d]),
      );
      const G = X.map((a) => X.map((b) => a.reduce((s, v, d) => s + v * b[d], 0)));
      const comps: Float64Array[] = [];
      for (let k = 0; k < 3; k++) {
        let u = Float64Array.from({ length: count }, (_, i) => Math.sin(i * 12.9898 + k * 78.233));
        let lambda = 0;
        for (let it = 0; it < 200; it++) {
          const next = G.map((row) => row.reduce((s, v, j) => s + v * u[j], 0));
          // remove components already found
          for (const c of comps) {
            const dot = next.reduce((s, v, j) => s + v * c[j], 0);
            for (let j = 0; j < count; j++) next[j] -= dot * c[j];
          }
          lambda = Math.hypot(...next);
          u = Float64Array.from(next, (v) => v / (lambda || 1));
        }
        comps.push(u);
      }
      // coordinates of passage i on component k are u_k[i] * sqrt(lambda_k); the unit-ball scaling below absorbs it
      const pts = Array.from({ length: count }, (_, i) => comps.map((u) => u[i]) as [number, number, number]);
      const sd = [0, 1, 2].map((k) => Math.sqrt(pts.reduce((s, p) => s + p[k] ** 2, 0) / count) || 1);
      const scaled = pts.map((p) => p.map((v, k) => (v / sd[k]) * (k === 2 ? 0.6 : 1)) as [number, number, number]);
      // Scale by the 85th-percentile radius and pull far outliers in, so one odd passage can't squash the rest.
      const radii = scaled.map((p) => Math.hypot(...p));
      const r = [...radii].sort((a, b) => a - b)[Math.floor(count * 0.85)] || 1;
      return scaled.map((p, i) => {
        const x = radii[i] / r;
        const k = x > 1 ? (1 + Math.log(x) * 0.35) / x : 1;
        return p.map((v) => (v / r) * k) as [number, number, number];
      });
    };

    return { denseScores, passagePoints: points() };
  });
  space.catch(() => (space = null));
  return space;
}
