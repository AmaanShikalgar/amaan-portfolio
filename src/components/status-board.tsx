"use client";

import { useEffect, useRef, useState } from "react";

// Every service behind the projects on this page, pinged from the visitor's browser.
// Render's free tier sleeps after 15 minutes idle, so the first request can take ~30 s; checking on page
// load also wakes them up before anyone clicks through.
const services = [
  { name: "DocuMind", part: "App + in-browser engine", host: "Vercel", url: "https://frontend-five-eta-rszde1se60.vercel.app/" },
  { name: "Deus Clothing", part: "Storefront", host: "Vercel", url: "https://deus-nu.vercel.app/" },
  { name: "SyncChat", part: "WebSocket server", host: "Render", url: "https://syncchat-z5hd.onrender.com/health" },
  { name: "Brainly", part: "API", host: "Render", url: "https://brainly-mfcu.onrender.com/" },
  { name: "StockFlow", part: "FastAPI", host: "Render", url: "https://stockflowapi-yvbr.onrender.com/" },
  { name: "Profile Analyzer", part: "API", host: "Render", url: "https://github-profile-analyzer-api-9nq0.onrender.com/" },
  { name: "Store Ratings", part: "API", host: "Vercel", url: "https://server-nine-eosin-72.vercel.app/" },
];

const TIMEOUT = 75_000;
const SLOW = 2_500;

type State = { status: "checking" | "waking" | "up" | "down"; ms?: number };

export function StatusBoard() {
  const [states, setStates] = useState<State[]>(() => services.map(() => ({ status: "checking" })));
  const [now, setNow] = useState(0);
  const started = useRef(0);

  useEffect(() => {
    started.current = performance.now();
    const set = (i: number, s: State) => setStates((all) => all.map((x, j) => (j === i ? s : x)));
    const timers: ReturnType<typeof setTimeout>[] = [];

    const run = () => services.forEach((svc, i) => {
      const ctrl = new AbortController();
      const t0 = performance.now();
      // Only flips to "waking" if the server hasn't answered yet.
      timers.push(
        setTimeout(() => setStates((all) => all.map((x, j) => (j === i && x.status === "checking" ? { status: "waking" } : x))), SLOW),
      );
      timers.push(setTimeout(() => ctrl.abort(), TIMEOUT));
      // no-cors: we can't read the response, but it only resolves if the server answered.
      fetch(svc.url, { mode: "no-cors", cache: "no-store", signal: ctrl.signal })
        .then(() => set(i, { status: "up", ms: Math.round(performance.now() - t0) }))
        .catch(() => set(i, { status: "down" }));
    });

    // Start once the page itself has loaded, so the checks don't compete with it for bandwidth.
    if (document.readyState === "complete") run();
    else window.addEventListener("load", run, { once: true });

    const tick = setInterval(() => setNow(performance.now()), 1000);
    return () => {
      window.removeEventListener("load", run);
      timers.forEach(clearTimeout);
      clearInterval(tick);
    };
  }, []);

  const up = states.filter((s) => s.status === "up").length;
  const pending = states.filter((s) => s.status === "checking" || s.status === "waking").length;
  const elapsed = Math.max(0, Math.round((now - started.current) / 1000));

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-baseline justify-between gap-3 border-b border-ink pb-4">
        <h2 className="font-serif text-4xl md:text-5xl">
          {pending ? (
            <>
              Checking <em>live…</em>
            </>
          ) : (
            <>
              {up} of {services.length} <em>running</em> right now
            </>
          )}
        </h2>
        <p className="label">Pinged from your browser just now</p>
      </div>
      <ul className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
        {services.map((svc, i) => {
          const s = states[i];
          const dot =
            s.status === "up" ? "bg-[#2f9e5b]" : s.status === "down" ? "bg-signal" : s.status === "waking" ? "bg-[#d99a1f]" : "bg-rule";
          return (
            <li key={svc.name} className="flex items-center gap-3 border-b border-rule py-3.5">
              <span className="relative flex h-2.5 w-2.5 shrink-0">
                {(s.status === "waking" || s.status === "checking") && (
                  <span className={`absolute inset-0 animate-ping rounded-full ${dot} opacity-60`} />
                )}
                <span className={`relative h-2.5 w-2.5 rounded-full ${dot}`} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate">{svc.name}</span>
                <span className="block truncate text-xs text-muted">
                  {svc.part} · {svc.host}
                </span>
              </span>
              <span className="shrink-0 text-right font-mono text-[11px] tabular-nums text-ink-2">
                {s.status === "up" &&
                  (s.ms! <= SLOW
                    ? `${s.ms} ms`
                    : `${svc.host === "Render" ? "woke in" : "answered in"} ${(s.ms! / 1000).toFixed(0)} s`)}
                {s.status === "waking" && <span className="text-[#a8741a]">waking up · {elapsed} s</span>}
                {s.status === "checking" && <span className="text-muted">…</span>}
                {s.status === "down" && <span className="text-signal">not answering</span>}
              </span>
            </li>
          );
        })}
      </ul>
      <p className="mt-4 max-w-2xl text-xs leading-relaxed text-muted">
        Backends on Render&apos;s free tier fall asleep when nobody uses them, so the first request can take half a
        minute. Opening this page wakes them up, so they&apos;re ready by the time you click through.
      </p>
    </div>
  );
}
