import { evalRuns } from "@/lib/content";

// Horizontal bars of DocuMind's hit@5 per configuration, with v1 and the v2 default called out.
export function EvalChart() {
  const min = 70;
  return (
    <figure className="flex h-full flex-col border-t border-rule pt-6">
      <figcaption className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
        <span className="font-serif text-2xl">Every retrieval setup I tried</span>
        <span className="label">Hit@5 · 42 answerable questions · 3 PDFs</span>
      </figcaption>
      {/* On desktop the rows spread to the height of the galaxy beside it. */}
      <ul className="flex flex-col gap-1.5 lg:flex-1 lg:justify-between lg:gap-0 lg:py-2">
        {evalRuns.map((r) => {
          const strong = r.note === "v2";
          const base = r.note === "v1";
          return (
            <li key={r.config} className="grid grid-cols-[minmax(0,13rem)_1fr_3rem] items-center gap-3 text-sm">
              <span className={`truncate ${strong ? "font-medium text-ink" : "text-ink-2"}`}>{r.config}</span>
              <span className="relative h-5 lg:h-6">
                <span
                  className={`absolute inset-y-0 left-0 rounded-[2px] ${
                    strong ? "bg-signal" : base ? "bg-ink" : "bg-ink/15"
                  }`}
                  style={{ width: `${((r.hit - min) / (100 - min)) * 100}%` }}
                />
                {(strong || base) && (
                  <span
                    className={`absolute top-1/2 -translate-y-1/2 whitespace-nowrap pl-2 text-xs ${strong ? "text-signal" : "text-ink"}`}
                    style={{ left: `${((r.hit - min) / (100 - min)) * 100}%` }}
                  >
                    {base ? "v1" : "v2 default"}
                  </span>
                )}
              </span>
              <span className="text-right font-mono text-xs tabular-nums">{r.hit}%</span>
            </li>
          );
        })}
      </ul>
      <p className="mt-5 max-w-xl text-sm leading-relaxed text-muted lg:mt-6">
        Axis starts at 70%. BM25 + rerank scored highest, one question ahead, but hybrid stayed the default:
        its embedding half catches questions phrased differently from the document, which real users ask more
        than this eval set does. With 42 questions each one is worth 2.4 points, so small gaps are noise.
      </p>
    </figure>
  );
}
