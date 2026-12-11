"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import data from "@/data/documind-walkthrough.json";

// Replays DocuMind's real pipeline, stage by stage, for its four demo questions.
// Every number here was produced by scripts/documind-walkthrough.mjs from DocuMind's own index and models.

type Chunk = { doc: string; page: number; section: string; text: string };
const chunks = data.chunks as Record<string, Chunk>;
const questions = data.questions;

const stages = [
  { key: "index", title: "The library", note: "Three PDFs, split along their headings" },
  { key: "bm25", title: "Keyword", note: "BM25 keeps the 20 best exact-word matches" },
  { key: "dense", title: "Meaning", note: "MiniLM embeddings keep the 20 closest in meaning" },
  { key: "fused", title: "Fusion", note: "Reciprocal Rank Fusion merges both lists" },
  { key: "final", title: "Rerank", note: "TinyBERT reads each pair and keeps the best 5" },
] as const;
type StageKey = (typeof stages)[number]["key"];

const docColours = ["#c9c2b4", "#b9b2a3", "#d6cfc1"];
const STEP_MS = 2600;

function docOf(i: number) {
  let start = 0;
  for (let d = 0; d < data.docs.length; d++) {
    if (i < start + data.docs[d].chunks) return d;
    start += data.docs[d].chunks;
  }
  return 0;
}

export function DocuMindWalkthrough() {
  const [qi, setQi] = useState(0);
  const [stage, setStage] = useState(0);
  const [playing, setPlaying] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const q = questions[qi];

  // Start playing the first time the walkthrough scrolls into view.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setPlaying(true);
          io.disconnect();
        }
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!playing) return;
    if (stage >= stages.length - 1) {
      setPlaying(false);
      return;
    }
    const t = setTimeout(() => setStage((s) => s + 1), STEP_MS);
    return () => clearTimeout(t);
  }, [playing, stage]);

  const pick = (i: number) => {
    setQi(i);
    setStage(0);
    setPlaying(true);
  };

  const sets = useMemo(
    () => ({
      bm25: new Set(q.bm25.map((x) => x.i)),
      dense: new Set(q.dense.map((x) => x.i)),
      fused: new Set(q.fused.map((x) => x.i)),
      final: new Map(q.final.map((x, n) => [x.i, n + 1])),
    }),
    [q],
  );

  const key: StageKey = stages[stage].key;

  const cellStyle = (i: number): React.CSSProperties => {
    const base = docColours[docOf(i)];
    let bg = base;
    let opacity = 1;
    let scale = 1;
    if (key !== "index") opacity = 0.28;
    if (key === "bm25" && sets.bm25.has(i)) [bg, opacity] = ["#161513", 1];
    if (key === "dense" && sets.dense.has(i)) [bg, opacity] = ["#5b6b8c", 1];
    if (key === "dense" && sets.bm25.has(i) && !sets.dense.has(i)) [bg, opacity] = ["#161513", 0.35];
    if (key === "fused" && sets.fused.has(i)) {
      opacity = 1;
      bg = sets.bm25.has(i) && sets.dense.has(i) ? "#d9441f" : sets.bm25.has(i) ? "#161513" : "#5b6b8c";
    }
    if (key === "final") {
      if (sets.final.has(i)) [bg, opacity, scale] = ["#d9441f", 1, 1.9];
      else if (sets.fused.has(i)) [bg, opacity] = ["#161513", 0.3];
    }
    return { background: bg, opacity, transform: `scale(${scale})`, zIndex: scale > 1 ? 1 : 0 };
  };

  const list = (() => {
    if (key === "bm25") return q.bm25.slice(0, 6).map((x, n) => ({ i: x.i, n: n + 1, meta: `bm25 ${x.score.toFixed(2)}` }));
    if (key === "dense") return q.dense.slice(0, 6).map((x, n) => ({ i: x.i, n: n + 1, meta: `cosine ${x.score.toFixed(3)}` }));
    if (key === "fused")
      return q.fused.slice(0, 6).map((x, n) => ({
        i: x.i,
        n: n + 1,
        meta: `keyword ${x.s ? "#" + x.s : "—"} · meaning ${x.d ? "#" + x.d : "—"}`,
      }));
    if (key === "final")
      return q.final.map((x, n) => ({
        i: x.i,
        n: n + 1,
        meta: `was #${x.fusedRank} · score ${x.logit.toFixed(2)}`,
        evidence: x.evidence,
      }));
    return [];
  })();

  const both = q.fused.filter((x) => x.s && x.d).length;
  const top = q.final[0];
  const caption: Record<StageKey, string> = {
    index: `${data.totalChunks} chunks from ${data.docs.length} PDFs (${data.docs.map((d) => d.pages).join(", ")} pages). Each square is one chunk.`,
    bm25: `The question becomes ${q.tokens.length} search words: ${q.tokens.map((t) => `“${t}”`).join(", ")}. ${q.bm25.length} chunks contain them.`,
    dense: `The question is embedded as a 384-number vector and compared with every chunk. Blue squares are the closest 20; ${q.dense.filter((x) => sets.bm25.has(x.i)).length} of them keyword search also found.`,
    fused: `${sets.fused.size} candidates survive. ${both} were found by both searches (red), which is what RRF rewards.`,
    final: `A cross-encoder reads the question and each candidate together. The winner was #${top.fusedRank} after fusion${
      top.evidence ? " and contains the hand-labelled answer from the eval set" : ""
    }.`,
  };

  return (
    <div ref={root} className="no-print border-t border-rule pt-6">
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
        <span className="font-serif text-2xl">Watch it find the answer</span>
        <span className="label">Real output of DocuMind&apos;s v2 pipeline</span>
      </div>

      <div className="mb-6 flex flex-wrap gap-2">
        {questions.map((x, i) => (
          <button
            key={x.q}
            type="button"
            onClick={() => pick(i)}
            className={`rounded-full border px-3 py-1 text-left text-sm transition ${
              i === qi ? "border-ink bg-ink text-paper" : "border-rule text-ink-2 hover:border-ink"
            }`}
          >
            {x.q}
          </button>
        ))}
      </div>

      {/* Stage stepper */}
      <ol className="mb-5 grid grid-cols-5 gap-1.5">
        {stages.map((s, i) => (
          <li key={s.key}>
            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                setStage(i);
              }}
              className="group w-full text-left"
            >
              <span className="mb-1.5 block h-[3px] overflow-hidden rounded-full bg-paper-2">
                <span
                  className={`block h-full transition-[width] ease-linear ${i === stage && playing ? "duration-[2600ms]" : "duration-300"} ${
                    i === stages.length - 1 ? "bg-signal" : "bg-ink"
                  }`}
                  style={{ width: i < stage || (i === stage && !playing) ? "100%" : i === stage ? "100%" : "0%" }}
                />
              </span>
              <span className={`block text-xs ${i === stage ? "text-ink" : "text-muted group-hover:text-ink"}`}>
                {i + 1}. {s.title}
              </span>
            </button>
          </li>
        ))}
      </ol>

      <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        {/* The field: one square per chunk */}
        <div>
          <div className="grid grid-cols-[repeat(35,minmax(0,1fr))] gap-[2px]" aria-hidden>
            {Array.from({ length: data.totalChunks }, (_, i) => (
              <span
                key={i}
                className="relative aspect-square rounded-[1px] transition-all duration-500"
                style={{ ...cellStyle(i), transitionDelay: `${(i % 35) * 6}ms` }}
              />
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted">
            {data.docs.map((d, i) => (
              <span key={d.id} className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-[1px]" style={{ background: docColours[i] }} />
                {d.title} · {d.chunks}
              </span>
            ))}
          </div>
        </div>

        {/* What this stage did */}
        <div className="min-h-[19rem]">
          <p className="text-[15px] leading-relaxed text-ink-2">{caption[key]}</p>
          <ol key={`${qi}-${key}`} className="mt-4 space-y-2.5">
            {list.map((r, n) => {
              const c = chunks[String(r.i)];
              const ev = "evidence" in r && Boolean(r.evidence);
              return (
                <li
                  key={r.i}
                  className={`reveal grid grid-cols-[1.5rem_1fr] gap-2 [animation-duration:.45s] ${
                    key === "final" && n === 0 ? "rounded bg-paper-2 p-2" : ""
                  }`}
                  style={{ animationDelay: `${n * 70}ms` }}
                >
                  <span className="font-serif text-lg leading-tight text-muted">{r.n}</span>
                  <div className="min-w-0">
                    <p className="truncate text-sm">
                      <span className="font-medium">{c.section || "Untitled section"}</span>
                      <span className="text-muted">
                        {" "}
                        · {c.doc.split(" (")[0]} p.{c.page}
                      </span>
                    </p>
                    {key === "final" && n === 0 && <p className="mt-1 text-[13px] leading-relaxed text-ink-2">{c.text}</p>}
                    <p className="font-mono text-[10px] text-muted">
                      {r.meta}
                      {ev && <span className="ml-2 text-[#2f7d4f]">✓ labelled answer</span>}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </div>
  );
}
