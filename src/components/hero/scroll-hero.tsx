"use client";

import { useEffect, useRef } from "react";

// The scroll opening. A tall section pins a full-screen WebGL stage while you scroll through it; the page
// itself is pinned under the end of it, fades in there, and stays put for a few more scrolls (.desk-hold). Shown only when the boot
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
    const stayPx = parseFloat(getComputedStyle(root).getPropertyValue("--stay"));
    const end = () => section.current!.offsetTop + section.current!.offsetHeight - stayPx - pin.current!.offsetHeight;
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

    // Then the desk stays put for a few scrolls. They are counted here instead of moving the page: a hard one counts
    // for at most half of what is needed, so it takes two hard ones or about four gentle ones, and the next one scrolls
    // on. Nothing holds or pulls the page back once it moves. Meanwhile the page rests at end(), where the desk is
    // pinned for another --stay pixels (globals.css), so a scroll that gets past us (the tail of a fling, a finger on
    // one of the stickers) can be undone unseen.
    // A scroll is one touch, or wheel movement without a pause; long ones count again every 0.6s.
    const NEED = 400;
    let open = progress() >= 1; // free to scroll on
    let count = 0;
    let used = 0; // how much of the current scroll has counted
    let counts = false; // did it start at the desk, with the opening over?
    let active = false; // is a finger or wheel, or the momentum after it, moving the page?
    let since = 0;
    let lastWheel = 0;
    let finger = 0; // where the finger last was
    let finger0 = 0;
    let calm = 0;
    let idle = 0;
    const atDesk = () => !open && !holding && !jumping && shown > 0.97 && window.scrollY >= end() - 2;
    const letGo = () => {
      if (open || !atDesk()) return;
      open = true;
      window.clearTimeout(calm);
      root.style.overflow = "";
      window.scrollTo({ top: end() + stayPx, behavior: "instant" }); // still pinned: nothing moves
    };
    const begin = (at: number) => {
      if (count >= NEED) letGo();
      since = at;
      used = 0;
      counts = atDesk();
      active = true;
    };
    const add = (px: number) => {
      if (!counts) return;
      const more = Math.min(px, NEED / 2 - used);
      used += more;
      count += more;
    };
    // Once enough has been counted and the visitor pauses, get ready for the next scroll to move the page.
    const rest = (ms: number) => {
      window.clearTimeout(idle);
      idle = window.setTimeout(() => {
        active = false;
        if (count >= NEED) letGo();
      }, ms);
    };
    const keep = () => {
      const y = window.scrollY;
      if (y < end() - 50) {
        open = false;
        count = 0;
      }
      if (!active || !atDesk() || y <= end() + 1) return;
      root.style.overflow = "hidden"; // stops what is left of a fling
      window.clearTimeout(calm);
      calm = window.setTimeout(() => { if (!holding) root.style.overflow = ""; }, 90);
      window.scrollTo({ top: end(), behavior: "instant" });
    };
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.deltaY === 0) return;
      const at = e.timeStamp; // the event's own time, so a busy moment doesn't split one flick into several
      if (at - lastWheel > 200 || at - since > 600) begin(at);
      lastWheel = at;
      rest(220);
      if (e.deltaY < 0 || !atDesk()) {
        if (e.deltaY < 0) active = false;
        return;
      }
      if (e.cancelable) e.preventDefault();
      add(e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? window.innerHeight : 1));
    };
    const onTouchStart = (e: TouchEvent) => {
      window.clearTimeout(idle);
      finger = finger0 = e.touches[0].clientY;
      begin(e.timeStamp);
    };
    const onTouchMove = (e: TouchEvent) => {
      const y = e.touches[0].clientY;
      const up = finger - y;
      finger = y;
      if (e.touches.length > 1 || y > finger0 || !atDesk()) {
        if (y > finger0) active = false;
        return;
      }
      // The stickers are dragged by touch too: leave those touches to the browser.
      if (e.cancelable && !(e.target as Element).closest?.("[data-item], [data-name]")) e.preventDefault();
      if (up > 0) add(up);
    };

    const onScroll = () => {
      keep();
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
      open = true;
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
      // Only over the desk, so the rest of the page scrolls without waiting for this code.
      const desk = document.querySelector<HTMLElement>(".desk-hold")!;
      desk.addEventListener("wheel", onWheel, { passive: false, signal });
      desk.addEventListener("touchstart", onTouchStart, { passive: true, signal });
      desk.addEventListener("touchmove", onTouchMove, { passive: false, signal });
      for (const t of ["touchend", "touchcancel"] as const) desk.addEventListener(t, () => rest(count >= NEED ? 60 : 1500), { passive: true, signal });
      window.addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse") active = false; }, { signal }); // the scrollbar
      window.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === "Tab") return; byHand(); active = false; if (/^(ArrowDown|PageDown|End| )$/.test(e.key)) letGo(); }, { signal });
      document.addEventListener("click", jump, { signal, capture: true });
      onScroll();
    }

    import("./stage")
      .then(async ({ runStage, T }) => {
        const span = (p: number, a: number, b: number) => Math.min(1, Math.max(0, (p - a) / (b - a)));
        // Writing these restyles the whole page, so only when they change.
        const was: Record<string, string> = {};
        const set = (el: HTMLElement | null, k: string, v: string) => {
          if (was[k] !== v) el?.style.setProperty(k, (was[k] = v));
        };
        const onProgress = (p: number) => {
          shown = p;
          if (!loaded) requestAnimationFrame(() => root.setAttribute("data-hero-painted", ""));
          loaded = true;
          // Its ruled lines move with the page, so they meet the desk's own lines as it fades.
          const desk = document.getElementById("top")!.getBoundingClientRect().top;
          set(canvas.current, "--lines", `${desk % 32}px`);
          set(root, "--hero-nav", span(p, T.navA, T.navB).toFixed(3));
          set(root, "--hero-logo", span(p, T.landA, T.landB).toFixed(3));
          root.toggleAttribute("data-hero-nav", p > T.navA + 0.05);
          root.toggleAttribute("data-hero-open", p > T.open); // the page fades in, on the clock rather than the scroll
          if (ui.current) ui.current.style.opacity = String(1 - span(p, 0, 0.08));
          if (!done && p > T.landA) {
            done = true;
            root.setAttribute("data-hero-done", ""); // the desk is on show: it may start moving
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
      window.clearTimeout(calm);
      window.clearTimeout(idle);
      release();
      abort.abort();
      handle?.dispose();
    };
  }, []);

  return (
    <div ref={section} className="scroll-hero no-print" aria-hidden="true">
      <div ref={pin} className="pointer-events-none sticky top-0 z-40 h-[100lvh] w-full overflow-hidden">
        <canvas ref={canvas} className="hero-canvas pointer-events-none absolute inset-0 notebook block h-full w-full" />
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
