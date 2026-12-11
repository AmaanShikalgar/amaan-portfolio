"use client";

import { useEffect, useRef } from "react";

// The scroll opening. A tall section pins a full-screen WebGL stage while you scroll through it; the page
// itself sits under the last screen of it and shows through as the stage fades. Shown only when the boot
// script sets data-hero on <html> (see ../intro/boot.ts). Three.js loads only then.

const CREDIT: Record<string, string> = {
  painting: "Michelangelo, The Creation of Adam, c. 1512 · Sistine Chapel · public domain",
  robot: "After Michelangelo, The Creation of Adam, c. 1512 · the machine is new",
};

export function ScrollHero() {
  const section = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const ui = useRef<HTMLDivElement>(null);
  const credit = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    const variant = root.getAttribute("data-hero");
    if ((variant !== "painting" && variant !== "robot") || !section.current || !canvas.current) return;
    if (credit.current) credit.current.textContent = CREDIT[variant];

    // ?p=0.5 freezes the opening at that point of the scroll (for screenshots and tuning).
    const frozen = Number(new URLSearchParams(location.search).get("p"));
    const progress = () => {
      if (frozen > 0) return Math.min(frozen, 1);
      const el = section.current!;
      const total = el.offsetHeight - window.innerHeight;
      return Math.min(1, Math.max(0, (window.scrollY - el.offsetTop) / total));
    };

    let disposed = false;
    let handle: { dispose: () => void } | null = null;
    let done = false;

    import("./stage")
      .then(async ({ runStage, T }) => {
        const span = (p: number, a: number, b: number) => Math.min(1, Math.max(0, (p - a) / (b - a)));
        const onProgress = (p: number) => {
          root.style.setProperty("--hero-nav", span(p, T.navA, T.navB).toFixed(3));
          root.style.setProperty("--hero-logo", span(p, T.landA, T.landB).toFixed(3));
          root.toggleAttribute("data-hero-nav", p > T.navA + 0.05);
          if (canvas.current) canvas.current.style.opacity = String(1 - span(p, T.fadeA, T.fadeB));
          if (ui.current) ui.current.style.opacity = String(1 - span(p, 0.0, 0.07));
          if (!done && p > T.landA) {
            done = true;
            root.setAttribute("data-hero-done", ""); // lets the headline's reveal play
          }
        };
        const h = await runStage(canvas.current!, variant, progress, onProgress);
        if (disposed) h.dispose();
        else handle = h;
      })
      .catch(() => {
        // No WebGL, or the image failed: drop the opening and show the page as normal.
        root.removeAttribute("data-hero");
      });

    return () => {
      disposed = true;
      handle?.dispose();
    };
  }, []);

  return (
    <div ref={section} className="scroll-hero no-print" aria-hidden="true">
      <div className="sticky top-0 z-40 h-[100lvh] w-full overflow-hidden">
        <canvas ref={canvas} className="pointer-events-none absolute inset-0 block h-full w-full bg-paper" />
        <div ref={ui} className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-6 px-5 pb-6 md:px-10 md:pb-8">
          <p ref={credit} className="label max-w-[34ch] !text-[10px] leading-relaxed text-ink-2/80" />
          <p className="label flex flex-col items-center gap-2 text-ink-2">
            Scroll
            <span className="block h-8 w-px animate-pulse bg-ink-2/60" />
          </p>
        </div>
      </div>
    </div>
  );
}
