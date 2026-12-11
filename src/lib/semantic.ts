// Loads the MiniLM embedding model in the browser, only when someone first searches.
// transformers.js comes from the CDN at runtime (not bundled), so the site's own JavaScript stays small.
// The passage vectors were made offline with the same model and settings (scripts/embed-resume.mjs).

import resumeVectors from "@/data/resume-vectors.json";

const LIB = "https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2/dist/transformers.min.js";

export type LoadState = { status: "idle" | "loading" | "ready" | "error"; loaded: number; total: number };

type Embedder = (text: string) => Promise<Float32Array>;
let embedder: Promise<Embedder> | null = null;

export function loadEmbedder(onProgress: (loaded: number, total: number) => void): Promise<Embedder> {
  embedder ??= (async () => {
    const { pipeline, env } = await import(/* webpackIgnore: true */ LIB);
    env.allowLocalModels = false;
    const files = new Map<string, { loaded: number; total: number }>();
    const extractor = await pipeline("feature-extraction", resumeVectors.model, {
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

const passageVectors = decode(resumeVectors.vectors);

// Cosine similarity of the query against every passage (both are unit length, so a dot product).
export function denseScores(q: Float32Array): number[] {
  const { dim, count } = resumeVectors;
  return Array.from({ length: count }, (_, i) => {
    let s = 0;
    for (let d = 0; d < dim; d++) s += q[d] * passageVectors[i * dim + d];
    return s;
  });
}
