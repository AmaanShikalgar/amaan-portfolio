"use client";

import { useEffect, useRef, useState } from "react";

// Live guestbook, served by SyncChat's backend (the same Express + WebSocket server as the chat app).
// If that server doesn't have the guestbook yet, or is down, the section hides itself.
const API = process.env.NEXT_PUBLIC_GUESTBOOK_URL || "https://syncchat-z5hd.onrender.com";
const WS = API.replace(/^http/, "ws") + "/guestbook";
const NAME_MAX = 24;
const TEXT_MAX = 140;

type Note = { id: number; name: string; text: string; createdAt: number };
type Status = "waking" | "live" | "offline" | "missing";

function ago(t: number, now: number) {
  const s = Math.max(0, Math.round((now - t) / 1000));
  if (s < 60) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  if (d < 30) return `${d} d ago`;
  return new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export function Guestbook() {
  const [status, setStatus] = useState<Status>("waking");
  const [notes, setNotes] = useState<Note[]>([]);
  const [readers, setReaders] = useState(0);
  const [name, setName] = useState("");
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [fresh, setFresh] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const ws = useRef<WebSocket | null>(null);

  useEffect(() => {
    let closed = false;
    let retry: ReturnType<typeof setTimeout>;
    let attempt = 0;
    const backoff = () => Math.min(30_000, 2_000 * 2 ** attempt++);

    const connect = () => {
      const socket = new WebSocket(WS);
      ws.current = socket;
      socket.onopen = () => {
        attempt = 0;
      };
      socket.onmessage = (e) => {
        let ev;
        try {
          ev = JSON.parse(e.data);
        } catch {
          return;
        }
        if (ev.type === "hello") {
          setNotes(ev.payload.notes);
          setReaders(ev.payload.readers);
          setStatus("live");
        } else if (ev.type === "readers") setReaders(ev.payload.count);
        else if (ev.type === "note") {
          setNotes((all) => (all.some((n) => n.id === ev.payload.id) ? all : [ev.payload, ...all].slice(0, 30)));
          setFresh(ev.payload.id);
        } else if (ev.type === "removed") setNotes((all) => all.filter((n) => n.id !== ev.payload.id));
      };
      socket.onclose = () => {
        if (closed) return;
        setStatus((s) => (s === "live" ? "offline" : s));
        retry = setTimeout(connect, backoff());
      };
    };

    // Check that this server has a guestbook at all before opening a socket (Render may take ~30 s to wake).
    // A failed first check retries too (with backoff), so the "retrying" label is true.
    const start = (): Promise<unknown> =>
      fetch(`${API}/api/guestbook`, { cache: "no-store" })
        .then((r) => {
          if (r.status === 404) throw new Error("missing");
          if (!r.ok) throw new Error("offline");
          return r.json();
        })
        .then((d: { notes: Note[]; readers: number }) => {
          if (closed) return;
          attempt = 0;
          setNotes(d.notes);
          setReaders(d.readers);
          setStatus("live");
          connect();
        })
        .catch((e: Error) => {
          if (closed) return;
          if (e.message === "missing") return setStatus("missing");
          setStatus("offline");
          retry = setTimeout(start, backoff());
        });

    if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true });
    const tick = setInterval(() => setNow(Date.now()), 30_000);

    return () => {
      closed = true;
      window.removeEventListener("load", start);
      clearTimeout(retry);
      clearInterval(tick);
      ws.current?.close();
    };
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || sending) return;
    setSending(true);
    setError("");
    try {
      const r = await fetch(`${API}/api/guestbook`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: name.trim() || "Anonymous", text }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Something went wrong.");
      setNotes((all) => (all.some((n) => n.id === d.note.id) ? all : [d.note, ...all]));
      setFresh(d.note.id);
      setText("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSending(false);
    }
  };

  if (status === "missing") return null;

  return (
    <section id="guestbook" className="no-print border-t border-ink pb-12 pt-24 md:pb-16 md:pt-32">
      <div className="grid gap-12 md:grid-cols-12 md:gap-x-8">
        <div className="md:col-span-4">
          <p className="label mb-4">Letters to the editor</p>
          <h2 className="font-serif text-5xl leading-[0.95] md:text-6xl">
            Leave a <em>note.</em>
          </h2>
          <p className="mt-6 max-w-sm text-[15px] leading-relaxed text-ink-2">
            This guestbook runs on the WebSocket server I wrote for SyncChat. New notes appear for everyone reading,
            the moment they&apos;re posted.
          </p>
          <p className="mt-6 flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-ink-2">
            <span className="relative flex h-2 w-2">
              {status === "live" && <span className="absolute inset-0 animate-ping rounded-full bg-[#2f9e5b] opacity-60" />}
              <span
                className={`relative h-2 w-2 rounded-full ${
                  status === "live" ? "bg-[#2f9e5b]" : status === "waking" ? "bg-[#d99a1f]" : "bg-signal"
                }`}
              />
            </span>
            {status === "live" && `${readers || 1} ${readers === 1 || readers === 0 ? "person" : "people"} reading now`}
            {status === "waking" && "Waking the server, up to 30 s…"}
            {status === "offline" && "Server unreachable, retrying"}
          </p>
        </div>

        <div className="md:col-span-7 md:col-start-6">
          <form onSubmit={submit} className="border-b border-ink pb-6">
            <div className="grid gap-4 sm:grid-cols-[10rem_1fr]">
              <label className="block">
                <span className="label">Your name</span>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value.slice(0, NAME_MAX))}
                  maxLength={NAME_MAX}
                  autoComplete="nickname"
                  className="mt-1 w-full border-b border-rule bg-transparent py-2 font-serif text-xl outline-none focus:border-ink"
                  placeholder="Anonymous"
                />
              </label>
              <label className="block">
                <span className="label flex justify-between">
                  <span>Your note</span>
                  <span className={text.length > TEXT_MAX - 15 ? "text-signal" : ""}>
                    {text.length}/{TEXT_MAX}
                  </span>
                </span>
                <input
                  value={text}
                  onChange={(e) => setText(e.target.value.slice(0, TEXT_MAX))}
                  maxLength={TEXT_MAX}
                  className="mt-1 w-full border-b border-rule bg-transparent py-2 font-serif text-xl outline-none focus:border-ink"
                  placeholder="Say hi, or tell me what you're building"
                />
              </label>
            </div>
            <div className="mt-4 flex items-center justify-between gap-4">
              <p className="text-xs text-muted" role="status">
                {error ? <span className="text-signal">{error}</span> : "Be kind. No links. Notes can be removed."}
              </p>
              <button
                type="submit"
                disabled={status !== "live" || sending || !text.trim()}
                className="shrink-0 rounded-full bg-ink px-5 py-2 text-sm text-paper transition hover:bg-signal disabled:cursor-not-allowed disabled:opacity-30"
              >
                {sending ? "Posting…" : "Post note"}
              </button>
            </div>
          </form>

          <ol className="mt-2">
            {status === "waking" &&
              [0, 1, 2].map((i) => (
                <li key={i} className="border-b border-rule py-5">
                  <span className="block h-5 w-2/3 animate-pulse rounded bg-paper-2" />
                  <span className="mt-2 block h-3 w-24 animate-pulse rounded bg-paper-2" />
                </li>
              ))}
            {status !== "waking" && notes.length === 0 && (
              <li className="py-6 font-serif text-xl italic text-muted">No notes yet. Be the first.</li>
            )}
            {notes.map((n) => (
              <li key={n.id} className={`border-b border-rule py-5 ${n.id === fresh ? "reveal" : ""}`}>
                <p className="font-serif text-xl leading-snug md:text-2xl">&ldquo;{n.text}&rdquo;</p>
                <p className="mt-1.5 text-xs text-muted">
                  <span className="text-ink-2">{n.name}</span> · {ago(n.createdAt, now)}
                  {n.id === fresh && <span className="ml-2 text-signal">new</span>}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
