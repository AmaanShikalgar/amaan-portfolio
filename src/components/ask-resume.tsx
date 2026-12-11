"use client";

import { useMemo, useState } from "react";
import { buildIndex, tokenize } from "@/lib/bm25";
import { resumePassages } from "@/lib/content";

const suggestions = ["PostgreSQL row-level security", "latency", "RAG hit-rate", "WebSockets", "leadership", "Next.js"];

// Wrap every word whose token matched the query in <mark>.
function highlight(text: string, terms: string[]) {
  if (!terms.length) return text;
  return text.split(/(\s+)/).map((part, i) => {
    const t = tokenize(part)[0];
    return t && terms.includes(t) ? <mark key={i}>{part}</mark> : part;
  });
}

export function AskResume() {
  const search = useMemo(() => buildIndex(resumePassages, (p) => `${p.section} ${p.text}`), []);
  const [q, setQ] = useState("");
  const { hits, ms } = useMemo(() => {
    if (!q.trim()) return { hits: [], ms: 0 };
    const t0 = performance.now();
    const hits = search(q, 3);
    return { hits, ms: performance.now() - t0 };
  }, [q, search]);

  const top = hits[0]?.score ?? 1;

  return (
    <div>
      <label htmlFor="ask-input" className="sr-only">
        Search my resume
      </label>
      <div className="flex items-end gap-4 border-b-2 border-ink pb-3">
        <span className="font-serif text-3xl italic text-muted md:text-4xl" aria-hidden>
          ?
        </span>
        <input
          id="ask-input"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Try “postgres” or “latency”"
          autoComplete="off"
          spellCheck={false}
          className="w-full min-w-0 bg-transparent font-serif text-[1.75rem] outline-none placeholder:text-muted/60 md:text-4xl"
        />
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {suggestions.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setQ(s)}
            className={`rounded-full border px-3 py-1 text-sm transition ${
              q === s ? "border-ink bg-ink text-paper" : "border-rule text-ink-2 hover:border-ink"
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      <div className="mt-10 min-h-[12rem]" aria-live="polite">
        {!q.trim() && (
          <p className="max-w-md text-sm leading-relaxed text-muted">
            Results show the passage, which part of my resume it came from, and its BM25 score relative to the
            best match.
          </p>
        )}
        {q.trim() && hits.length === 0 && (
          <p className="max-w-lg text-sm leading-relaxed text-ink-2">
            Nothing matched. BM25 only finds words that literally appear, so “database” won&apos;t find
            “PostgreSQL”. That gap is exactly why DocuMind pairs it with embedding search.
          </p>
        )}
        <ol className="divide-y divide-rule border-y border-rule empty:border-0">
          {hits.map((h, i) => (
            <li key={h.doc.text} className="grid gap-3 py-5 md:grid-cols-[3rem_1fr_9rem] md:gap-6">
              <span className="font-serif text-2xl text-muted">{i + 1}</span>
              <div>
                <p className="label mb-1.5">{h.doc.section}</p>
                <p className="leading-relaxed">{highlight(h.doc.text, h.terms)}</p>
              </div>
              <div className="flex items-center gap-3 md:flex-col md:items-end md:gap-1.5">
                <span className="font-mono text-xs tabular-nums text-ink-2">{h.score.toFixed(2)}</span>
                <span className="h-1 w-24 overflow-hidden rounded-full bg-paper-2">
                  <span className="block h-full bg-signal" style={{ width: `${(h.score / top) * 100}%` }} />
                </span>
              </div>
            </li>
          ))}
        </ol>
        {hits.length > 0 && (
          <p className="label mt-3">
            {resumePassages.length} passages searched in {ms < 1 ? "under 1" : ms.toFixed(1)} ms · on your device
          </p>
        )}
      </div>
    </div>
  );
}
