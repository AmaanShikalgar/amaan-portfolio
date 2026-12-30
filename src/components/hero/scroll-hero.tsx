"use client";

import { useEffect, useRef } from "react";

// The scroll opening. A tall section pins a full-screen WebGL stage while you scroll through it; the page
// itself sits under the last screen of it and shows through as the stage fades. Shown only when the boot
// script sets data-hero on <html> (see ../intro/boot.ts). Three.js loads only then.

const CREDIT = "After Michelangelo, The Creation of Adam (c. 1512), reimagined with machines.";

export function ScrollHero() {
  const section = useRef<HTMLDivElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const ui = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    const variant = root.getAttribute("data-hero");
    if (!variant || !section.current || !canvas.current) return;

    // ?p=0.5 freezes the opening at that point of the scroll (for screenshots and tuning).
    const frozen = Number(new URLSearchParams(location.search).get("p"));
    // Where the opening ends: the desk exactly fills the screen.
    const end = () => section.current!.offsetTop + section.current!.offsetHeight - pin.current!.offsetHeight;
    const progress = () => {
      if (frozen > 0) return Math.min(frozen, 1);
      const from = section.current!.offsetTop;
      return Math.min(1, Math.max(0, (window.scrollY - from) / (end() - from)));
    };

    let disposed = false;
    let handle: { dispose: () => void } | null = null;
    let done = false;

    // The opening trails the scroll, so a hard fling could carry the page past the desk while the painting
    // still covers it. The page waits at the desk until the opening has played, then scrolls on as normal.
    const abort = new AbortController();
    const { signal } = abort;
    const arrived = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    // Did the visitor scroll, rather than the browser restoring a position? (The boot script watches first.)
    let scrolled = Boolean((window as Window & { __scrolled?: boolean }).__scrolled);
    // How much has been shown. Scrolling before the painting loaded doesn't count as having seen it.
    let shown = scrolled && arrived?.type === "navigate" ? 0 : progress();
    let loaded = false;
    let jumping = false; // following a link to a section: don't get in the way
    let holding = false;
    let lastMove = 0;
    let timer = 0;

    const release = () => {
      holding = false;
      window.clearTimeout(timer);
      root.style.overflow = "";
    };
    const giveUp = () => {
      disposed = true;
      release();
      abort.abort();
      root.removeAttribute("data-hero");
      window.scrollTo({ top: 0, behavior: "instant" });
    };
    const hold = () => {
      holding = true;
      root.style.overflow = "hidden"; // stops the fling's momentum
      window.scrollTo({ top: end(), behavior: "instant" });
      const since = performance.now();
      let ready = 0;
      const check = () => {
        const now = performance.now();
        if (!loaded && now - since > 4000) return giveUp(); // a slow connection: just show the page
        if (shown > 0.97) {
          ready ||= now;
          // Let what is left of the fling run out first, or it would carry on past the desk.
          if ((now - ready > 300 && now - lastMove > 200) || now - ready > 1200) return release();
        }
        timer = window.setTimeout(check, 50);
      };
      check();
    };
    const onScroll = () => {
      if (!scrolled || jumping || shown > 0.97 || window.scrollY <= end() + 1) return;
      if (holding) window.scrollTo({ top: end(), behavior: "instant" });
      else hold();
    };
    const byHand = () => {
      scrolled = true;
      jumping = false;
    };
    const jump = (e: Event) => {
      if (!(e.target as Element).closest?.('a[href^="#"]')) return;
      jumping = true;
      if (holding) release();
    };
    if (!frozen) {
      window.addEventListener("scroll", onScroll, { passive: true, signal });
      window.addEventListener(
        "wheel",
        (e) => {
          byHand();
          lastMove = performance.now();
          if (holding && e.deltaY < 0) release();
        },
        { passive: true, signal },
      );
      window.addEventListener(
        "touchmove",
        () => {
          byHand();
          lastMove = performance.now();
        },
        { passive: true, signal },
      );
      window.addEventListener("keydown", (e) => { if (e.key !== "Enter" && e.key !== "Tab") byHand(); }, { signal });
      document.addEventListener("click", jump, { signal, capture: true });
      onScroll();
    }

    import("./stage")
      .then(async ({ runStage, T }) => {
        const span = (p: number, a: number, b: number) => Math.min(1, Math.max(0, (p - a) / (b - a)));
        const onProgress = (p: number) => {
          shown = p;
          if (!loaded) requestAnimationFrame(() => root.setAttribute("data-hero-painted", ""));
          loaded = true;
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
        const h = await runStage(canvas.current!, progress, onProgress, () => shown);
        if (disposed) h.dispose();
        else handle = h;
      })
      .catch(() => {
        // No WebGL, or the image failed: drop the opening and show the page as normal.
        if (!disposed) giveUp();
      });

    return () => {
      disposed = true;
      release();
      abort.abort();
      handle?.dispose();
    };
  }, []);

  return (
    <div ref={section} className="scroll-hero no-print" aria-hidden="true">
      <div ref={pin} className="pointer-events-none sticky top-0 z-40 h-[100lvh] w-full overflow-hidden">
        <canvas ref={canvas} className="pointer-events-none absolute inset-0 notebook block h-full w-full" />
        {/* The painting, still: there from the first paint, until the canvas has drawn the same picture. */}
        <div className="hero-poster">
          <i className="sky" />
          <i className="robot" />
          <i className="man" />
        </div>
        <div ref={ui} className="pointer-events-none absolute inset-0">
          {/* A little shade at the bottom, so the cue reads over the clouds and the cloth. */}
          <div className="absolute inset-x-0 bottom-0 h-2/5 bg-linear-to-t from-[#142634]/75 to-transparent" />
          {/* The credit, top left. */}
          <div className="absolute left-4 top-4 max-w-[min(34ch,calc(100vw-2rem))] text-paper [text-shadow:0_1px_16px_#0f2433,0_0_5px_#0f2433aa] md:left-8 md:top-8">
            <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-paper/80 md:text-[11px]">Plate I</p>
            <p className="mt-1 font-plate text-base italic leading-snug md:text-xl">{CREDIT}</p>
          </div>
          {/* The scroll cue: big italic serif, with a line drawing downward under it. */}
          <div className="absolute inset-x-0 bottom-6 flex flex-col items-center text-paper [text-shadow:0_2px_26px_#0f2433cc] md:bottom-8">
            <span className="font-plate text-6xl italic leading-none tracking-[-0.02em] md:text-8xl">
              Scroll
            </span>
            <span className="mt-2 font-mono text-[11px] uppercase tracking-[0.25em] md:text-xs">
              to bring them together
            </span>
            <span className="scroll-line mt-3 block h-14 w-px bg-paper md:h-20" />
          </div>
        </div>
      </div>
    </div>
  );
}
