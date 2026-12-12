"use client";

import { useEffect, useMemo, useState } from "react";
import { buildIndex, tokenize } from "@/lib/bm25";
import { profile, resumePassages } from "@/lib/content";
import { loadEmbedder, loadSpace, type LoadState } from "@/lib/semantic";
import { ResumeSpace } from "@/components/resume-space";

type Passage = (typeof resumePassages)[number] & { tags?: string };
type Row = { i: number; score: number; terms?: string[]; kw?: number | null; mean?: number | null };

const suggestions = [
  "Do you know React?",
  "Any AI experience?",
  "chat app",
  "keeping data secure",
  "Have you led a team?",
  "When can you join?",
  "Can you relocate?",
  "What sports do you play?",
];
// Below this cosine, with no keyword hit either, the resume has nothing on the question.
const WEAK = 0.35;
// Common tools a recruiter may ask about that aren't on the resume, so the answer can say so plainly.
const NOT_LISTED = new Set(
  "java kotlin swift go golang rust php ruby rails laravel django spring springboot angular vue svelte aws azure gcp kubernetes terraform ansible jenkins kafka redis elasticsearch hadoop spark scala c# .net dotnet flutter android ios unity salesforce sap tableau powerbi figma".split(" "),
);
const NOTHING = 0.2;
// For a tool I haven't used, the closest honest answer is the list of what I do use.
const SKILLS = resumePassages.findIndex((p) => p.section === "Skills");
const SHOW = 3;
const POOL = 10;

function highlight(text: string, terms: string[] = []) {
  if (!terms.length) return text;
  return text.split(/(\s+)/).map((part, i) => {
    const t = tokenize(part)[0];
    return t && terms.includes(t) ? <mark key={i}>{part}</mark> : part;
  });
}

const clip = (t: string, n = 190) => (t.length > n ? t.slice(0, n).replace(/\s+\S*$/, "") + "…" : t);

function Column({
  title,
  note,
  rows,
  empty,
  children,
  accent,
}: {
  title: string;
  note: string;
  rows: Row[] | null;
  empty: string;
  children?: React.ReactNode;
  accent?: boolean;
}) {
  const top = rows?.[0]?.score ?? 1;
  return (
    <div className={`border-t-2 pt-4 ${accent ? "border-signal" : "border-ink"}`}>
      <p className="font-serif text-2xl">{title}</p>
      <p className="label mt-1">{note}</p>
      <div className="mt-5 min-h-[16rem]">
        {children}
        {rows && rows.length === 0 && <p className="text-sm leading-relaxed text-muted">{empty}</p>}
        <ol className="space-y-5">
          {rows?.slice(0, SHOW).map((r, n) => {
            const p: Passage = resumePassages[r.i];
            return (
              <li key={r.i} className="reveal [animation-duration:.5s]" style={{ animationDelay: `${n * 60}ms` }}>
                <div className="mb-1 flex items-center gap-3">
                  <span className="font-serif text-lg leading-none text-muted">{n + 1}</span>
                  <span className="label">{p.section}</span>
                  <span className="ml-auto h-[3px] w-14 overflow-hidden rounded-full bg-paper-2">
                    <span
                      className={`block h-full ${accent ? "bg-signal" : "bg-ink"}`}
                      style={{ width: `${Math.max(8, (r.score / top) * 100)}%` }}
                    />
                  </span>
                </div>
                <p className="text-[14px] leading-relaxed text-ink-2">{highlight(clip(p.text), r.terms)}</p>
                {(r.kw !== undefined || r.mean !== undefined) && (
                  <p className="mt-1 font-mono text-[10px] text-muted">
                    keyword {r.kw ? `#${r.kw}` : "—"} · meaning {r.mean ? `#${r.mean}` : "—"}
                  </p>
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}

export function AskResume() {
  const bm25 = useMemo(
    () => buildIndex(resumePassages as Passage[], (p) => `${p.section} ${p.text} ${p.tags ?? ""}`),
    [],
  );
  const [q, setQ] = useState("");
  const [load, setLoad] = useState<LoadState>({ status: "idle", loaded: 0, total: 0 });
  const [dense, setDense] = useState<{ q: string; rows: Row[]; scores: number[] } | null>(null);

  const query = q.trim();

  const keyword: Row[] | null = useMemo(() => {
    if (!query) return null;
    return bm25(query, POOL).map((h) => ({ i: (resumePassages as Passage[]).indexOf(h.doc), score: h.score, terms: h.terms }));
  }, [query, bm25]);

  // Embed the query (debounced). The model downloads the first time this runs.
  useEffect(() => {
    if (!query) return;
    let live = true;
    const t = setTimeout(async () => {
      try {
        setLoad((l) => (l.status === "idle" || l.status === "error" ? { ...l, status: "loading" } : l));
        const embed = await loadEmbedder((loaded, total) => live && setLoad({ status: "loading", loaded, total }));
        if (!live) return;
        setLoad((l) => (l.status === "ready" ? l : { ...l, status: "ready" }));
        const [{ denseScores }, qv] = await Promise.all([loadSpace(), embed(query)]);
        const scores = denseScores(qv);
        if (!live) return;
        const rows = scores
          .map((score, i) => ({ i, score }))
          .sort((a, b) => b.score - a.score)
          .slice(0, POOL);
        setDense({ q: query, rows, scores });
      } catch {
        if (live) setLoad((l) => ({ ...l, status: "error" }));
      }
    }, 220);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [query]);

  const meaning = dense && dense.q === query ? dense.rows : null;

  // Reciprocal Rank Fusion, k = 60, exactly as in DocuMind.
  const hybrid: Row[] | null = useMemo(() => {
    if (!keyword || !meaning) return null;
    const kwRank = new Map(keyword.map((r, n) => [r.i, n + 1]));
    const mRank = new Map(meaning.map((r, n) => [r.i, n + 1]));
    const fused = new Map<number, number>();
    for (const ranks of [mRank, kwRank]) for (const [i, r] of ranks) fused.set(i, (fused.get(i) ?? 0) + 1 / (60 + r));
    const terms = new Map(keyword.map((r) => [r.i, r.terms]));
    return [...fused.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([i, score]) => ({ i, score, terms: terms.get(i), kw: kwRank.get(i) ?? null, mean: mRank.get(i) ?? null }));
  }, [keyword, meaning]);

  // The short answer: the hybrid winner, or the keyword winner while the model is still loading.
  // With no keyword hit and only a weak meaning match, say so instead of pretending.
  const answer = useMemo(() => {
    if (!query || !keyword) return null;
    // Two or more matched words is a strong signal of intent ("best project", "years of experience"); trust it.
    const best = (keyword[0]?.terms?.length ?? 0) >= 2 ? keyword[0] : (hybrid?.[0] ?? keyword[0]);
    const missing = [...new Set(query.toLowerCase().match(/[a-z0-9#.+]+/g) ?? [])].filter((w) => NOT_LISTED.has(w));
    if (missing.length) return { kind: "near" as const, i: SKILLS, terms: [] as string[], missing };
    if (keyword.length) return best ? { kind: "hit" as const, i: best.i, terms: best.terms, missing: [] as string[] } : null;
    if (!meaning?.length) return null;
    const top = meaning[0];
    if (top.score >= WEAK) return { kind: "hit" as const, i: top.i, terms: [], missing: [] as string[] };
    if (top.score >= NOTHING) return { kind: "near" as const, i: top.i, terms: [], missing: [] as string[] };
    return { kind: "none" as const, i: -1, terms: [], missing: [] as string[] };
  }, [query, keyword, meaning, hybrid]);

  const mb = (n: number) => (n / 1048576).toFixed(1);
  const waiting = (
    <div className="mb-5 text-sm text-muted">
      {load.status === "error" ? (
        <p>The model couldn&apos;t load here (maybe offline). Keyword search still works.</p>
      ) : (
        <>
          <p>
            {load.total
              ? `Downloading the embedding model, ${mb(load.loaded)} of ${mb(load.total)} MB…`
              : load.status === "ready"
                ? "Thinking…"
                : "Fetching the embedding model (about 23 MB, once)…"}
          </p>
          {load.status !== "ready" && (
            <span className="mt-2 block h-[3px] w-full overflow-hidden rounded-full bg-paper-2">
              <span
                className="block h-full bg-ink transition-[width] duration-300"
                style={{ width: load.total ? `${(load.loaded / load.total) * 100}%` : "8%" }}
              />
            </span>
          )}
        </>
      )}
    </div>
  );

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
          placeholder="Ask what a recruiter would"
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

      {answer && (
        <div key={query} className="reveal mt-8 max-w-3xl border-l-2 border-signal pl-5 [animation-duration:.4s]">
          <p className="label">
            {answer.kind === "hit"
              ? `Short answer · ${resumePassages[answer.i].section}`
              : answer.kind === "near"
                ? answer.missing.length
                  ? `No ${answer.missing.map((w) => (w.length <= 3 ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1))).join(", ")} on my résumé yet · what I do use`
                  : "Not on my résumé · closest thing I have"
                : "Not on my résumé"}
          </p>
          {answer.kind === "none" ? (
            <p className="mt-2 font-serif text-xl leading-snug md:text-3xl">
              That one isn&apos;t covered here. Ask me directly at{" "}
              <a href={`mailto:${profile.email}`} className="underline decoration-signal underline-offset-4">
                {profile.email}
              </a>
              .
            </p>
          ) : (
            <p className="mt-2 font-serif text-xl leading-snug md:text-3xl">
              {highlight(resumePassages[answer.i].text, answer.terms)}
            </p>
          )}
        </div>
      )}

      <ResumeSpace
        query={query}
        scores={dense && dense.q === query ? dense.scores : null}
        top={meaning ? meaning.slice(0, SHOW).map((r) => r.i) : []}
      />

      {!query ? (
        <p className="mt-8 max-w-xl text-sm leading-relaxed text-muted">
          Ask about skills, projects, sport, languages, when I can join. Three searches run on every query, side by side. Keyword search matches exact words. Meaning search compares
          embeddings, so “keeping data secure” finds my JWT and row-level security work without sharing a single word with it. Hybrid merges the two rankings with Reciprocal Rank Fusion, which
          is how DocuMind decides what to show its model.
        </p>
      ) : (
        <div className="mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
          <Column
            title="Keyword"
            note="BM25 · exact words"
            rows={keyword}
            empty="No passage contains these exact words. Keyword search can't tell that “secure” relates to JWT or row-level security."
          />
          <Column title="Meaning" note="MiniLM embeddings · cosine" rows={meaning} empty="">
            {!meaning && waiting}
          </Column>
          <Column title="Hybrid" note="Reciprocal Rank Fusion, k = 60" rows={hybrid} empty="" accent>
            {!hybrid && <p className="text-sm text-muted">Waits for both rankings…</p>}
          </Column>
        </div>
      )}
      {meaning && (
        <p className="label mt-8">
          All {resumePassages.length} passages ranked three ways, on your device. Nothing you type leaves this page.
        </p>
      )}
    </div>
  );
}
