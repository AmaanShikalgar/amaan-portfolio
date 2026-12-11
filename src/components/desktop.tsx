"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { metrics, profile, projects } from "@/lib/content";
import { AboutPane, ArchivePane, ContactPane, ExperiencePane, ProjectPane, StackPane } from "./panes";
import { Window, type WinState } from "./window";

type Item = { id: string; file: string; title: string; width: number; group: "system" | "work" | "more" };

const systemItems: Item[] = [
  { id: "about", file: "about.md", title: "About", width: 560, group: "system" },
  { id: "experience", file: "experience.log", title: "Experience", width: 600, group: "system" },
  { id: "stack", file: "stack.json", title: "Stack", width: 560, group: "system" },
  { id: "contact", file: "contact.sh", title: "Contact", width: 480, group: "system" },
  { id: "archive", file: "all-projects/", title: "All projects", width: 560, group: "system" },
];

const items: Item[] = [
  ...systemItems,
  ...projects.map<Item>((p) => ({
    id: p.id,
    file: p.file,
    title: p.title,
    width: 600,
    group: p.kind === "featured" ? "work" : "more",
  })),
];

const extColour: Record<string, string> = {
  py: "#f2c94c",
  ts: "#5aa9ff",
  tsx: "#5aa9ff",
  js: "#f7df1e",
  jsx: "#61dafb",
  sql: "#ff8a65",
  md: "var(--fg)",
  log: "#9be37a",
  json: "#c792ea",
  sh: "var(--accent)",
};

function ext(file: string) {
  if (file.endsWith("/")) return "dir";
  return file.split(".").pop() ?? "";
}

function FileIcon({ file }: { file: string }) {
  const e = ext(file);
  if (e === "dir") {
    return (
      <svg viewBox="0 0 40 32" className="h-9 w-11" aria-hidden>
        <path d="M2 6a3 3 0 0 1 3-3h10l4 4h16a3 3 0 0 1 3 3v17a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3z" fill="var(--line-2)" />
        <path d="M2 11h36v16a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3z" fill="var(--muted)" opacity=".55" />
      </svg>
    );
  }
  return (
    <div className="relative h-11 w-9">
      <svg viewBox="0 0 36 44" className="absolute inset-0 h-full w-full" aria-hidden>
        <path d="M3 1h21l11 11v29a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V3a2 2 0 0 1 2-2z" fill="var(--panel)" stroke="var(--line-2)" />
        <path d="M24 1v9a2 2 0 0 0 2 2h9" fill="none" stroke="var(--line-2)" />
      </svg>
      <span
        className="absolute bottom-1.5 left-1/2 -translate-x-1/2 rounded-[3px] px-1 text-[8px] font-bold uppercase leading-[13px] text-black"
        style={{ background: extColour[e] ?? "var(--muted)" }}
      >
        {e}
      </span>
    </div>
  );
}

function useClock() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  if (!now) return "";
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: profile.timezone,
    weekday: "short",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  })
    .format(now)
    .replace(/,/g, "")
    .toUpperCase();
}

function useIsMobile() {
  const [mobile, setMobile] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const set = () => setMobile(mq.matches);
    set();
    mq.addEventListener("change", set);
    return () => mq.removeEventListener("change", set);
  }, []);
  return mobile;
}

function Typed({ text }: { text: string }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (n >= text.length) return;
    const t = setTimeout(() => setN(n + 1), 45 + Math.random() * 40);
    return () => clearTimeout(t);
  }, [n, text]);
  return (
    <>
      {text.slice(0, n)}
      <span className="blink ml-0.5 inline-block h-[1em] w-[0.55em] translate-y-[0.15em] bg-accent" />
    </>
  );
}

export function Desktop() {
  const [wins, setWins] = useState<WinState[]>([]);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const zTop = useRef(10);
  const clock = useClock();
  const mobile = useIsMobile();

  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === "light" ? "light" : "dark");
  }, []);

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("theme", next);
    } catch {}
  };

  const open = useCallback(
    (id: string) => {
      const item = items.find((i) => i.id === id);
      if (!item) return;
      zTop.current += 1;
      const z = zTop.current;
      setWins((ws) => {
        if (ws.some((w) => w.id === id)) return ws.map((w) => (w.id === id ? { ...w, z } : w));
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const n = ws.length % 6;
        const x = Math.max(16, Math.min(vw - item.width - 16, vw / 2 - item.width / 2 + n * 28 - 40));
        const y = Math.max(64, Math.min(vh - 300, 90 + n * 28));
        return [...ws, { id, x, y, z }];
      });
    },
    [],
  );

  const close = (id: string) => setWins((ws) => ws.filter((w) => w.id !== id));
  const focus = (id: string) => {
    const top = Math.max(0, ...wins.map((w) => w.z));
    if (wins.find((w) => w.id === id)?.z === top) return;
    zTop.current += 1;
    const z = zTop.current;
    setWins((ws) => ws.map((w) => (w.id === id ? { ...w, z } : w)));
  };
  const move = (id: string, x: number, y: number) =>
    setWins((ws) => ws.map((w) => (w.id === id ? { ...w, x, y } : w)));

  const activeId = wins.length ? wins.reduce((a, b) => (a.z > b.z ? a : b)).id : null;

  // Keyboard: Ctrl/⌘+K opens the palette, Esc closes the palette or the front window.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((o) => !o);
      } else if (e.key === "Escape") {
        if (paletteOpen) setPaletteOpen(false);
        else if (activeId) close(activeId);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [paletteOpen, activeId]);

  const render = (id: string) => {
    switch (id) {
      case "about":
        return <AboutPane />;
      case "experience":
        return <ExperiencePane />;
      case "stack":
        return <StackPane />;
      case "contact":
        return <ContactPane />;
      case "archive":
        return <ArchivePane onOpen={open} />;
      default: {
        const p = projects.find((x) => x.id === id);
        return p ? <ProjectPane project={p} /> : null;
      }
    }
  };

  const work = items.filter((i) => i.group === "work");
  const more = items.filter((i) => i.group === "more");

  return (
    <div className="desk-grid relative min-h-[100dvh] overflow-hidden">
      {/* Top bar */}
      <header className="fixed inset-x-0 top-0 z-[5000] flex h-12 items-center justify-between border-b border-line bg-bg/80 px-4 text-xs backdrop-blur md:px-6">
        <button type="button" onClick={() => setWins([])} className="flex items-center gap-2 text-fg" title="Close all windows">
          <span className="h-2 w-2 rounded-full bg-accent" />
          <span>
            {profile.handle}@pune<span className="text-dim">:~</span>
          </span>
        </button>
        <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
          {[
            ["about", "About"],
            ["experience", "Experience"],
            ["stack", "Stack"],
            ["archive", "Projects"],
            ["contact", "Contact"],
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => open(id)}
              className={`rounded-md px-3 py-1.5 transition hover:bg-bg-2 hover:text-fg ${
                wins.some((w) => w.id === id) ? "text-fg" : "text-muted"
              }`}
            >
              {label}
            </button>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <a
            href={profile.resume}
            target="_blank"
            rel="noreferrer"
            className="rounded-md border border-line px-2.5 py-1 text-muted transition hover:border-line-2 hover:text-fg"
          >
            Resume ↓
          </a>
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="hidden items-center gap-2 rounded-md border border-line px-2.5 py-1 text-muted transition hover:border-line-2 hover:text-fg sm:flex"
          >
            Search <kbd className="text-[10px] text-dim">Ctrl K</kbd>
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
            className="flex h-7 w-7 items-center justify-center rounded-md border border-line text-muted transition hover:text-fg"
          >
            {theme === "dark" ? "☀" : "☾"}
          </button>
        </div>
      </header>

      {/* Desktop */}
      <main className="relative mx-auto flex min-h-[100dvh] max-w-[1400px] flex-col px-4 pb-24 pt-20 md:px-8">
        <div className="grid flex-1 gap-10 md:grid-cols-[1fr_auto]">
          {/* Hero */}
          <div className="rise flex flex-col justify-end md:pb-10">
            <p className="mb-6 text-xs text-muted">
              <span className="text-accent">$</span> <Typed text="whoami" />
            </p>
            <h1 className="font-sans text-[clamp(2.6rem,7.5vw,6.5rem)] font-semibold leading-[0.92] tracking-[-0.04em]">
              Amaan
              <br />
              Shikalgar<span className="text-accent">.</span>
            </h1>
            <p className="mt-6 max-w-xl font-sans text-lg leading-snug text-muted md:text-xl">{profile.headline}</p>
            <div className="mt-8 flex flex-wrap items-center gap-3 text-xs">
              <span className="inline-flex items-center gap-2 rounded-full border border-line px-3 py-1.5">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-60" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-accent" />
                </span>
                {profile.status}
              </span>
              <button
                type="button"
                onClick={() => open("contact")}
                className="rounded-full bg-accent px-4 py-1.5 font-medium text-accent-ink transition hover:opacity-90"
              >
                Get in touch →
              </button>
              <a
                href={profile.resume}
                target="_blank"
                rel="noreferrer"
                className="rounded-full border border-line-2 px-4 py-1.5 text-fg transition hover:border-fg"
              >
                Resume (PDF)
              </a>
            </div>
          </div>

          {/* Files */}
          <div className="rise grid content-start gap-8 [animation-delay:150ms] md:w-[340px]" aria-label="Files">
            <FileGroup label="~/work" items={work} onOpen={open} openIds={wins.map((w) => w.id)} />
            <FileGroup label="~/more" items={more} onOpen={open} openIds={wins.map((w) => w.id)} />
            <FileGroup
              label="~/me"
              items={systemItems}
              onOpen={open}
              openIds={wins.map((w) => w.id)}
            />
          </div>
        </div>
      </main>

      {/* Status bar */}
      <footer className="fixed inset-x-0 bottom-0 z-[4000] flex h-10 items-center gap-6 overflow-x-auto border-t border-line bg-bg/85 px-4 text-[11px] text-muted backdrop-blur md:px-6">
        <span className="shrink-0 text-fg">{clock || " "}</span>
        <span className="hidden shrink-0 lg:inline">
          {profile.location} · {profile.coords} · {profile.tzLabel}
        </span>
        <span className="ml-auto hidden shrink-0 items-center gap-6 md:flex">
          {metrics.map((m) => (
            <span key={m.label}>
              <span className="text-accent">{m.value}</span> {m.label}
            </span>
          ))}
        </span>
      </footer>

      {/* Windows */}
      {wins.map((w) => {
        const item = items.find((i) => i.id === w.id)!;
        return (
          <Window
            key={w.id}
            win={w}
            title={`${item.file} — ${item.title}`}
            width={item.width}
            mobile={mobile}
            active={w.id === activeId}
            onFocus={() => focus(w.id)}
            onMove={(x, y) => move(w.id, x, y)}
            onClose={() => close(w.id)}
          >
            {render(w.id)}
          </Window>
        );
      })}

      {paletteOpen && <Palette onClose={() => setPaletteOpen(false)} onOpen={open} />}
    </div>
  );
}

function FileGroup({
  label,
  items,
  onOpen,
  openIds,
}: {
  label: string;
  items: Item[];
  onOpen: (id: string) => void;
  openIds: string[];
}) {
  return (
    <div>
      <p className="mb-2 text-[11px] text-dim">{label}</p>
      <div className="grid grid-cols-3 gap-1 sm:grid-cols-4 md:grid-cols-3">
        {items.map((i) => (
          <button
            key={i.id}
            type="button"
            onClick={() => onOpen(i.id)}
            className="group flex flex-col items-center gap-2 rounded-lg px-1 py-3 text-center transition hover:bg-bg-2 focus-visible:bg-bg-2 focus-visible:outline-none"
          >
            <span className="transition group-hover:-translate-y-0.5">
              <FileIcon file={i.file} />
            </span>
            <span
              className={`max-w-full text-[11px] leading-tight ${
                openIds.includes(i.id) ? "rounded bg-accent px-1 text-accent-ink" : "text-muted group-hover:text-fg"
              }`}
            >
              {/* Let long names wrap after "-" or before the extension, not mid-word. */}
              {i.file.replace(/-/g, "-​").replace(/\.(?=[^.]+$)/, "​.")}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

function Palette({ onClose, onOpen }: { onClose: () => void; onOpen: (id: string) => void }) {
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const input = useRef<HTMLInputElement>(null);

  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return items;
    return items.filter((i) => {
      const p = projects.find((x) => x.id === i.id);
      const hay = [i.file, i.title, ...(p?.stack ?? [])].join(" ").toLowerCase();
      return hay.includes(s);
    });
  }, [q]);

  useEffect(() => input.current?.focus(), []);
  useEffect(() => setSel(0), [q]);

  const choose = (id: string) => {
    onOpen(id);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[6000] flex items-start justify-center bg-black/40 px-4 pt-[14vh] backdrop-blur-sm" onClick={onClose}>
      <div
        className="win-in w-full max-w-lg overflow-hidden rounded-xl bg-panel"
        style={{ boxShadow: "var(--shadow)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-line px-4">
          <span className="text-accent">›</span>
          <input
            ref={input}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setSel((s) => Math.min(s + 1, results.length - 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setSel((s) => Math.max(s - 1, 0));
              } else if (e.key === "Enter" && results[sel]) {
                choose(results[sel].id);
              }
            }}
            placeholder="Open a file, or search a tech like 'postgres'…"
            className="h-12 flex-1 bg-transparent text-sm outline-none placeholder:text-dim"
          />
          <kbd className="text-[10px] text-dim">esc</kbd>
        </div>
        <ul className="scroll-thin max-h-[50vh] overflow-y-auto p-1.5">
          {results.length === 0 && <li className="px-3 py-6 text-center text-xs text-dim">No matches.</li>}
          {results.map((r, i) => (
            <li key={r.id}>
              <button
                type="button"
                onMouseEnter={() => setSel(i)}
                onClick={() => choose(r.id)}
                className={`flex w-full items-center justify-between rounded-md px-3 py-2.5 text-left text-sm ${
                  i === sel ? "bg-bg-2 text-fg" : "text-muted"
                }`}
              >
                <span>{r.file}</span>
                <span className="text-xs text-dim">{r.title}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
