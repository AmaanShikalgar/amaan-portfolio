"use client";

import { useEffect, useRef } from "react";

// The scroll opening. A tall section pins a full-screen WebGL stage while you scroll through it; the page
// itself sits under the last screen of it and shows through as the stage fades. Shown only when the boot
// script sets data-hero on <html> (see ../intro/boot.ts). Three.js loads only then.

const CREDIT = "After Michelangelo, The Creation of Adam (c. 1512), reimagined with machines.";

export function ScrollHero() {
  const section = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const ui = useRef<HTMLDivElement>(null);
  const credit = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    const variant = root.getAttribute("data-hero");
    if (!variant || !section.current || !canvas.current) return;
    if (credit.current) credit.current.textContent = CREDIT;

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
          // Its ruled lines move with the page, so they meet the desk's own lines as it fades.
          const desk = document.getElementById("top")!.getBoundingClientRect().top;
          canvas.current?.style.setProperty("--lines", `${desk % 32}px`);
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
        const h = await runStage(canvas.current!, progress, onProgress);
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
      <div className="pointer-events-none sticky top-0 z-40 h-[100lvh] w-full overflow-hidden">
        <canvas ref={canvas} className="pointer-events-none absolute inset-0 notebook block h-full w-full" />
        <div ref={ui} className="pointer-events-none absolute inset-0">
          {/* The credit: a dark museum label, top left. */}
          <div className="absolute left-4 top-4 max-w-[min(30ch,calc(100vw-2rem))] bg-ink px-4 py-3 text-paper shadow-xl md:left-8 md:top-8 md:px-5 md:py-4">
            <p className="font-pixel text-sm text-paper/70">Plate I</p>
            <p ref={credit} className="mt-1 text-base leading-snug md:text-2xl" />
          </div>
          {/* The scroll cue: handwriting in ink, with a line drawing downward under it. */}
          <div className="absolute inset-x-0 bottom-6 flex flex-col items-center text-ink md:bottom-8">
            <span className="font-hand text-7xl leading-none drop-shadow-[0_1px_12px_rgba(242,239,232,0.9)] md:text-8xl">
              Scroll
            </span>
            <span className="mt-2 font-pixel text-base text-ink drop-shadow-[0_1px_6px_rgba(242,239,232,1)] md:text-lg">
              to bring them together
            </span>
            <span className="scroll-line mt-3 block h-14 w-px bg-ink md:h-20" />
          </div>
        </div>
      </div>
    </div>
  );
}
