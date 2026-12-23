"use client";

import { useEffect, useRef, useState } from "react";

// Pixel me, beside the headline. The head follows the cursor; a click shows a reaction long
// enough to see it, a different one each time. Rapid clicks make him dizzy, and he dozes off
// when nobody has moved for a while.
// Adapted from page-mascot by Kamran Ahmed (MIT), which flashed each reaction for ~0.4s.

// Cell order on both 3x3 sheets in public/mascots.
const DIRECTIONS = ["up-left", "up", "up-right", "left", "center", "right", "down-left", "down", "down-right"] as const;
const R = { blink: 0, heart: 1, sparkle: 2, surprised: 3, starstruck: 4, blush: 5, sleepy: 6, dizzy: 7, grin: 8 };

/** Dispatch on window with a reaction's name as `detail` to make him pull that face. */
export const REACT_EVENT = "mascot:react";

const CYCLE = [R.heart, R.grin, R.starstruck, R.surprised, R.sparkle, R.blush];
const CLOCKWISE = ["right", "down-right", "down", "down-left", "left", "up-left", "up", "up-right"] as const;
const SECTOR = (Math.PI * 2) / CLOCKWISE.length;
const DEAD_ZONE = 70;
const HOLD = 1600;
const DIZZY_AFTER = 4;
const DIZZY_WINDOW = 1500;
const DIZZY_HOLD = 2000;
const DOZE_AFTER = 20000;

const SQUASH: Keyframe[] = [
  { transform: "scale(1, 1)", easing: "ease-in" },
  { transform: "scale(1.1, 0.86)", offset: 0.18, easing: "ease-out" },
  { transform: "scale(0.95, 1.08)", offset: 0.45, easing: "ease-in-out" },
  { transform: "scale(1.03, 0.97)", offset: 0.72, easing: "ease-in-out" },
  { transform: "scale(1, 1)" },
];

const pos = (i: number) => `${(i % 3) * 50}% ${Math.floor(i / 3) * 50}%`;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

const layer: React.CSSProperties = {
  position: "absolute",
  inset: 0,
  backgroundSize: "300% 300%",
  backgroundRepeat: "no-repeat",
};

export function HeroMascot() {
  const ref = useRef<HTMLButtonElement>(null);
  const squashRef = useRef<HTMLSpanElement>(null);
  const holdRef = useRef<number | undefined>(undefined);
  const dozeRef = useRef<number | undefined>(undefined);
  const clicks = useRef({ n: 0, at: 0, next: 0 });
  const [dir, setDir] = useState<(typeof DIRECTIONS)[number]>("center");
  const [reaction, setReaction] = useState<number | null>(null);
  const [asleep, setAsleep] = useState(false);

  useEffect(() => {
    const wake = () => {
      setAsleep(false);
      window.clearTimeout(dozeRef.current);
      dozeRef.current = window.setTimeout(() => setAsleep(true), DOZE_AFTER);
    };
    wake();

    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    let sector = -1;
    let pointer: { x: number; y: number } | null = null;
    const aim = () => {
      const el = ref.current;
      if (!el || !pointer) return;
      const box = el.getBoundingClientRect();
      const dx = pointer.x - (box.left + box.width / 2);
      const dy = pointer.y - (box.top + box.height / 2);
      if (Math.hypot(dx, dy) < DEAD_ZONE) {
        sector = -1;
        setDir("center");
        return;
      }
      const angle = Math.atan2(dy, dx);
      if (sector !== -1 && Math.abs(wrap(angle - sector * SECTOR)) < SECTOR / 2 + 0.12) return;
      sector = (Math.round(angle / SECTOR) + CLOCKWISE.length) % CLOCKWISE.length;
      setDir(CLOCKWISE[sector]);
    };
    const onMove = (e: PointerEvent) => {
      wake();
      if (!fine) return;
      pointer = { x: e.clientX, y: e.clientY };
      aim();
    };
    const onScroll = () => {
      wake();
      if (fine) aim();
    };
    const onReact = (e: Event) => {
      const next = R[(e as CustomEvent<keyof typeof R>).detail];
      if (next === undefined) return;
      setReaction(next);
      window.clearTimeout(holdRef.current);
      holdRef.current = window.setTimeout(() => setReaction(null), 900);
    };
    window.addEventListener(REACT_EVENT, onReact);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", wake, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener(REACT_EVENT, onReact);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", wake);
      window.removeEventListener("scroll", onScroll);
      window.clearTimeout(dozeRef.current);
      window.clearTimeout(holdRef.current);
    };
  }, []);

  const boop = () => {
    const now = Date.now();
    const c = clicks.current;
    c.n = now - c.at < DIZZY_WINDOW ? c.n + 1 : 1;
    c.at = now;

    let next: number;
    let hold = HOLD;
    if (c.n >= DIZZY_AFTER) {
      c.n = 0;
      next = R.dizzy;
      hold = DIZZY_HOLD;
    } else {
      next = CYCLE[c.next % CYCLE.length];
      c.next++;
    }
    setReaction(next);
    window.clearTimeout(holdRef.current);
    holdRef.current = window.setTimeout(() => setReaction(null), hold);

    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      squashRef.current?.animate(SQUASH, { duration: 420, easing: "linear" });
    }
  };

  const face = reaction ?? (asleep ? R.sleepy : null);

  return (
    <button
      ref={ref}
      type="button"
      onClick={boop}
      aria-label="Boop pixel Amaan"
      className="no-print relative block size-[2em] shrink-0 cursor-pointer touch-manipulation select-none [-webkit-tap-highlight-color:transparent] [image-rendering:pixelated] md:size-[2.7em]"
    >
      <span ref={squashRef} className="absolute inset-0 block origin-bottom">
        <span
          style={{
            ...layer,
            backgroundImage: "url(/mascots/amaan-directions.webp)",
            backgroundPosition: pos(DIRECTIONS.indexOf(dir)),
            opacity: face === null ? 1 : 0,
          }}
        />
        <span
          style={{
            ...layer,
            backgroundImage: "url(/mascots/amaan-reactions.webp)",
            backgroundPosition: pos(face ?? 0),
            opacity: face === null ? 0 : 1,
          }}
        />
      </span>
    </button>
  );
}
