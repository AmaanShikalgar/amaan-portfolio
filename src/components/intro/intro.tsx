"use client";

import { useEffect, useRef, useState } from "react";

// The opening: a full-screen WebGL scene over the page, chosen by the boot script (./boot.ts).
// Three.js and the scene are only downloaded when an opening actually plays.

export type SceneHandle = { dispose: () => void };
export type RunScene = (canvas: HTMLCanvasElement, done: () => void) => Promise<SceneHandle>;

const FADE_MS = 650;

export function Intro() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const veil = useRef<HTMLDivElement>(null);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    const variant = root.getAttribute("data-intro");
    if (!variant || !canvas.current) {
      setGone(true);
      return;
    }

    let handle: SceneHandle | null = null;
    let finished = false;

    const finish = () => {
      if (finished) return;
      finished = true;
      try {
        sessionStorage.setItem("intro-seen", "1");
      } catch {}
      const v = veil.current;
      if (v) {
        v.style.transition = `opacity ${FADE_MS}ms ease`;
        v.style.opacity = "0";
      }
      root.removeAttribute("data-intro"); // page can scroll again
      setTimeout(() => {
        handle?.dispose();
        setGone(true);
      }, FADE_MS);
    };

    const skipKeys = (e: KeyboardEvent) => {
      if (["Escape", "Enter", " ", "ArrowDown", "PageDown"].includes(e.key)) finish();
    };
    window.addEventListener("wheel", finish, { passive: true, once: true });
    window.addEventListener("touchmove", finish, { passive: true, once: true });
    window.addEventListener("keydown", skipKeys);

    const load =
      variant === "painting"
        ? import("./painting-scene").then((m) => m.runPainting)
        : import("./cover-scene").then((m) => m.runCover);

    // Never trap anyone behind a broken or slow opening.
    const frozen = new URLSearchParams(location.search).has("t");
    const safety = setTimeout(finish, frozen ? 600_000 : 9000);

    load
      .then((run) => run(canvas.current!, finish))
      .then((h) => {
        handle = h;
        if (finished) h.dispose();
      })
      .catch(finish);

    return () => {
      clearTimeout(safety);
      window.removeEventListener("wheel", finish);
      window.removeEventListener("touchmove", finish);
      window.removeEventListener("keydown", skipKeys);
      handle?.dispose();
    };
  }, []);

  if (gone) return null;

  return (
    <div ref={veil} className="intro-veil" onClick={() => window.dispatchEvent(new Event("wheel"))} aria-hidden>
      <canvas ref={canvas} className="absolute inset-0 h-full w-full" />
      <button
        type="button"
        className="label absolute bottom-6 right-6 rounded-full border border-rule bg-paper/80 px-4 py-2 !text-ink-2 backdrop-blur transition hover:border-ink"
        onClick={(e) => {
          e.stopPropagation();
          window.dispatchEvent(new Event("wheel"));
        }}
      >
        Skip intro
      </button>
    </div>
  );
}
