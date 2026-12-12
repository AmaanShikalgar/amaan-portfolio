// A small Okapi BM25 index. Same scoring DocuMind uses for exact-term search, without the dense half.

const STOP = new Set(
  "a an and are as at be by did do does for from has have how i in is it its me my of on or so that the this to was what when where which who why with you your am he his him she her they them about can know tell any ever much many".split(" "),
);

// Shorthand a recruiter might type, mapped to the word the resume uses.
const ALIAS: Record<string, string> = {
  js: "javascript",
  ts: "typescript",
  postgres: "postgresql",
  psql: "postgresql",
  mongo: "mongodb",
  k8s: "kubernetes",
  tailwindcss: "tailwind",
  hobby: "hobbies",
};

// "Node.js", "nodejs" and "node" should all meet, so drop a trailing ".js" / "js" from framework names.
const norm = (t: string) => {
  const base = t.replace(/\.js$/, "").replace(/^(node|next|react|express|vue)js$/, "$1");
  return ALIAS[base] ?? base;
};

// Lowercase, split on anything that isn't a letter, digit, "+" or "#", drop stopwords, fold simple plurals.
export function tokenize(text: string): string[] {
  return (text.toLowerCase().match(/[a-z0-9+#]+(?:\.[a-z0-9]+)*/g) ?? [])
    .map(norm)
    .filter((t) => !STOP.has(t))
    .map((t) => (t.length > 4 && t.endsWith("s") && !t.endsWith("ss") ? t.slice(0, -1) : t));
}

export type Hit<T> = { doc: T; score: number; terms: string[] };

export function buildIndex<T>(docs: T[], text: (d: T) => string, k1 = 1.2, b = 0.75) {
  const toks = docs.map((d) => tokenize(text(d)));
  const avg = toks.reduce((s, t) => s + t.length, 0) / toks.length;
  const df = new Map<string, number>();
  for (const t of toks) for (const w of new Set(t)) df.set(w, (df.get(w) ?? 0) + 1);
  const N = docs.length;
  const idf = (w: string) => {
    const n = df.get(w) ?? 0;
    return Math.log(1 + (N - n + 0.5) / (n + 0.5));
  };

  return function search(query: string, k = 3): Hit<T>[] {
    const q = [...new Set(tokenize(query))];
    const hits: Hit<T>[] = [];
    toks.forEach((t, i) => {
      let score = 0;
      const matched: string[] = [];
      for (const w of q) {
        const f = t.filter((x) => x === w).length;
        if (!f) continue;
        matched.push(w);
        score += idf(w) * ((f * (k1 + 1)) / (f + k1 * (1 - b + (b * t.length) / avg)));
      }
      if (score > 0) hits.push({ doc: docs[i], score, terms: matched });
    });
    return hits.sort((a, b) => b.score - a.score).slice(0, k);
  };
}
