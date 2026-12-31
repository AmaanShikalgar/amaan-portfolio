"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Project } from "@/lib/content";

// macOS window controls: close, minimise, zoom. Their symbols show when the cluster is hovered.
const LIGHTS = {
  close: { fill: "#ff5f57", ring: "#e2463f", glyph: "M3 3l4 4M7 3l-4 4" },
  minimise: { fill: "#febc2e", ring: "#e1a116", glyph: "M2.5 5h5" },
  zoom: { fill: "#28c840", ring: "#14ae2c", glyph: "M3 6.6V3h3.6zM7 3.4V7H3.4z", solid: true },
} as const;
type LightName = keyof typeof LIGHTS;

function Light({ name, label, onClick }: { name: LightName; label?: string; onClick?: () => void }) {
  const l = LIGHTS[name];
  const dot = (
    <span
      className="grid h-3 w-3 place-items-center rounded-full"
      style={{ background: l.fill, boxShadow: `inset 0 0 0 0.5px ${l.ring}` }}
    >
      <svg viewBox="0 0 10 10" aria-hidden className="h-2 w-2 opacity-0 transition-opacity group-hover/lights:opacity-100 group-focus-within/lights:opacity-100">
        <path
          d={l.glyph}
          fill={"solid" in l ? "rgba(0,0,0,0.55)" : "none"}
          stroke={"solid" in l ? "none" : "rgba(0,0,0,0.55)"}
          strokeWidth="1.3"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
  if (!onClick) return <span aria-hidden>{dot}</span>;
  // The dot stays 12px, as on a Mac; the padding gives it a finger-sized hit area.
  return (
    <button type="button" onClick={onClick} aria-label={label} title={label} className="-m-1.5 rounded-full p-1.5 outline-offset-0">
      {dot}
    </button>
  );
}

const reducedMotion = () => typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

// Transform that makes `to` (the window) sit exactly over `from` (the screenshot).
function flip(from: DOMRect, to: DOMRect) {
  const sx = from.width / to.width;
  const sy = from.height / to.height;
  const dx = from.left - to.left;
  const dy = from.top - to.top;
  return `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`;
}

/**
 * The project screenshot in a browser frame. Clicking it (or the green button) opens the real app,
 * running, in a window over the page: red closes it, yellow minimises it back into the screenshot,
 * green toggles full screen.
 */
export function Shot({ project }: { project: Project }) {
  const frame = useRef<HTMLElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [full, setFull] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const closing = useRef(false);

  const inTab = project.embeddable === false;
  const openWindow = useCallback(() => {
    // Sites that refuse to be framed would show a blank window, so they open in a new tab instead.
    if (inTab) return void window.open(project.live, "_blank", "noopener,noreferrer");
    const d = dialog.current;
    if (!d || d.open) return;
    setLoaded(false);
    setOpen(true);
    d.showModal();
    document.documentElement.style.overflow = "hidden";
    const from = frame.current?.getBoundingClientRect();
    if (from && !reducedMotion()) {
      const to = d.getBoundingClientRect();
      d.animate([{ transform: flip(from, to), transformOrigin: "0 0", borderRadius: "6px" }, { transform: "none", transformOrigin: "0 0" }], {
        duration: 520,
        easing: "cubic-bezier(0.2, 0.8, 0.2, 1)",
      });
    }
  }, [inTab, project.live]);

  const finish = useCallback(() => {
    dialog.current?.close();
  }, []);

  // Red: the window fades and drops away. Yellow: it shrinks back into the screenshot it came from.
  const shut = useCallback(
    (into: "away" | "frame") => {
      const d = dialog.current;
      if (!d || closing.current) return;
      if (reducedMotion()) return finish();
      closing.current = true;
      const to = d.getBoundingClientRect();
      const home = frame.current?.getBoundingClientRect();
      const frames =
        into === "frame" && home
          ? [{ transform: "none", transformOrigin: "0 0" }, { transform: flip(home, to), transformOrigin: "0 0", opacity: 0.6 }]
          : [{ transform: "none", opacity: 1 }, { transform: "translateY(12px) scale(0.97)", opacity: 0 }];
      d.animate(frames, { duration: into === "frame" ? 420 : 220, easing: "cubic-bezier(0.5, 0, 0.75, 0)", fill: "forwards" }).finished.then(
        () => {
          closing.current = false;
          finish();
          d.getAnimations().forEach((a) => a.cancel());
        },
      );
    },
    [finish],
  );

  // Runs however the window closes: a button, Esc, or the backdrop.
  const onClose = useCallback(() => {
    setOpen(false);
    setFull(false);
    document.documentElement.style.overflow = "";
  }, []);

  useEffect(() => () => void (document.documentElement.style.overflow = ""), []);

  if (!project.live) {
    return (
      <figure className="overflow-hidden rounded-md border border-ink/15 bg-paper-2 shadow-[0_30px_60px_-30px_rgba(22,21,19,0.35)]">
        <TitleBar url={project.url} />
        {/* Nothing to run in a browser, so the picture leads to the code. */}
        <a href={project.repo} target="_blank" rel="noreferrer" aria-label={`Open ${project.title} on GitHub`} className="group relative block overflow-hidden">
          <Picture project={project} />
          <span className="no-print pointer-events-none absolute inset-0 grid place-items-center bg-ink/0 transition duration-300 group-hover:bg-ink/10">
            <span className="translate-y-2 rounded-full bg-ink px-4 py-2 text-sm text-paper opacity-0 shadow-lg transition duration-300 group-hover:translate-y-0 group-hover:opacity-100">
              Open on GitHub ↗
            </span>
          </span>
        </a>
      </figure>
    );
  }

  return (
    <>
      <figure
        ref={frame}
        className="group overflow-hidden rounded-md border border-ink/15 bg-paper-2 shadow-[0_30px_60px_-30px_rgba(22,21,19,0.35)]"
      >
        <div className="flex h-8 items-center border-b border-ink/10 bg-paper px-3">
          <span className="group/lights flex items-center gap-2">
            <Light name="close" />
            <Light name="minimise" />
            <Light name="zoom" label={inTab ? `Open ${project.title} live in a new tab` : `Open ${project.title} live, here`} onClick={openWindow} />
          </span>
          {project.url && <span className="ml-4 min-w-0 truncate font-mono text-[10px] text-muted">{project.url}</span>}
          <button
            type="button"
            onClick={openWindow}
            className="no-print ml-auto shrink-0 rounded-full border border-ink/15 px-2.5 py-0.5 text-sm text-ink-2 transition hover:border-ink hover:bg-ink hover:text-paper"
          >
            {inTab ? "Open live ↗" : "▸ Try it live"}
          </button>
        </div>
        <button
          type="button"
          onClick={openWindow}
          aria-label={inTab ? `Open ${project.title} live in a new tab` : `Open ${project.title} live, here on the page`}
          className={`relative block w-full ${inTab ? "cursor-pointer" : "cursor-zoom-in"}`}
        >
          <Picture project={project} />
          <span className="no-print pointer-events-none absolute inset-0 grid place-items-center bg-ink/0 transition duration-300 group-hover:bg-ink/10">
            <span className="translate-y-2 rounded-full bg-ink px-4 py-2 text-sm text-paper opacity-0 shadow-lg transition duration-300 group-hover:translate-y-0 group-hover:opacity-100">
              {inTab ? "Open the live app ↗" : "Open the live app"}
            </span>
          </span>
        </button>
      </figure>

      <dialog
        ref={dialog}
        onClose={onClose}
        onClick={(e) => e.target === e.currentTarget && shut("away")}
        onCancel={(e) => {
          e.preventDefault();
          shut("away");
        }}
        aria-label={`${project.title}, live`}
        className={`no-print m-auto max-h-none max-w-none overflow-hidden border border-ink/20 bg-paper p-0 text-ink shadow-[0_40px_120px_-20px_rgba(0,0,0,0.55)] backdrop:bg-ink/55 backdrop:backdrop-blur-[3px] ${
          full
            ? "h-[100dvh] w-screen rounded-none"
            : "h-[100dvh] w-screen rounded-none md:h-[min(90dvh,960px)] md:w-[min(94vw,1440px)] md:rounded-lg"
        }`}
      >
        {open && (
          <div className="flex h-full flex-col">
            <div className="flex h-10 shrink-0 items-center gap-4 border-b border-ink/10 bg-paper px-4">
              <span className="group/lights flex items-center gap-2">
                <Light name="close" label="Close" onClick={() => shut("away")} />
                <Light name="minimise" label="Minimise" onClick={() => shut("frame")} />
                <Light name="zoom" label={full ? "Exit full screen" : "Full screen"} onClick={() => setFull((f) => !f)} />
              </span>
              <span className="mx-auto flex min-w-0 items-center gap-2 rounded-md bg-paper-2 px-3 py-1 font-mono text-[11px] text-ink-2">
                <span aria-hidden className="text-muted">
                  ⌂
                </span>
                <span className="truncate">{project.url}</span>
              </span>
              <a href={project.live} target="_blank" rel="noreferrer" className="link-under shrink-0 text-xs text-ink-2">
                New tab ↗
              </a>
            </div>
            <div className="relative flex-1 bg-white">
              {!loaded && (
                <div className="absolute inset-0 grid place-items-center bg-paper">
                  <div className="text-center">
                    <p className="font-serif text-3xl">Opening {project.title}…</p>
                    <p className="mt-2 text-sm text-muted">
                      The real app, running live. Free servers can take a few seconds to wake up.
                    </p>
                  </div>
                </div>
              )}
              <iframe
                src={project.live}
                title={`${project.title}, running live`}
                // The page has loaded, but single-page apps still need a moment to draw their first screen.
                onLoad={() => setTimeout(() => setLoaded(true), 600)}
                allow="clipboard-write; fullscreen"
                referrerPolicy="strict-origin-when-cross-origin"
                className="h-full w-full border-0"
              />
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}

function TitleBar({ url }: { url?: string }) {
  return (
    <div className="flex h-8 items-center border-b border-ink/10 bg-paper px-3">
      <span className="group/lights flex items-center gap-2">
        <Light name="close" />
        <Light name="minimise" />
        <Light name="zoom" />
      </span>
      {url && <span className="ml-4 min-w-0 truncate font-mono text-[10px] text-muted">{url}</span>}
    </div>
  );
}

function Picture({ project }: { project: Project }) {
  return (
    <Image
      src={project.image.src}
      width={project.image.w}
      height={project.image.h}
      alt={project.image.alt}
      sizes="(min-width: 1320px) 1240px, 100vw"
      className="block h-auto w-full transition duration-700 group-hover:scale-[1.015]"
    />
  );
}
