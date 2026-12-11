// The same two models and settings as DocuMind's browser engine (frontend/src/engine/models.ts):
// MiniLM embeddings, compressed (q8), mean-pooled and L2-normalised; TinyBERT cross-encoder at full precision.
import { tmpdir } from "node:os";
import { join } from "node:path";
import { AutoModelForSequenceClassification, AutoTokenizer, env, pipeline } from "@huggingface/transformers";

// Keep downloaded models in a short path: Windows can't load them from deep inside node_modules.
env.cacheDir = process.env.HF_CACHE_DIR || join(tmpdir(), "hf-models");

export const EMBED_MODEL = "Xenova/all-MiniLM-L6-v2";
export const RERANK_MODEL = "Xenova/ms-marco-TinyBERT-L-2-v2";

let extractor;
export async function embed(texts) {
  extractor ??= await pipeline("feature-extraction", EMBED_MODEL, { dtype: "q8" });
  const out = await extractor(texts, { pooling: "mean", normalize: true });
  const [n, dim] = out.dims;
  return Array.from({ length: n }, (_, i) => out.data.slice(i * dim, (i + 1) * dim));
}

let reranker;
export async function rerankScores(query, passages) {
  reranker ??= await Promise.all([
    AutoTokenizer.from_pretrained(RERANK_MODEL),
    AutoModelForSequenceClassification.from_pretrained(RERANK_MODEL, { dtype: "fp32" }),
  ]);
  const [tok, model] = reranker;
  const inputs = tok(new Array(passages.length).fill(query), {
    text_pair: passages,
    padding: true,
    truncation: true,
    max_length: 256,
  });
  const { logits } = await model(inputs);
  return Array.from(logits.data);
}

export const toBase64 = (f32) => Buffer.from(f32.buffer, f32.byteOffset, f32.byteLength).toString("base64");
