"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import type { moreWork } from "@/lib/content";

type Item = (typeof moreWork)[number];

// How far a card has to be thrown (px) or how fast (px/ms) before it leaves the top of the deck.
const WORDS = ["", "One", "Two", "Three", "Four", "Five", "Six"];

const THROW_DISTANCE = 110;
const THROW_SPEED = 0.55;

/**
 * The smaller projects as a deck of cards. Drag or swipe the top card away to see the next one;
 * the arrow buttons (and the arrow keys) do the same.
 */
export function CardDeck({ items }: { items: Item[] }) {
  const [order, setOrder] = useState(() => items.map((_, i) => i));
  const [drag, setDrag] = useState({ x: 0, y: 0, active: false });
  const [leaving, setLeaving] = useState<null | -1 | 1>(null);
  const start = useRef({ x: 0, y: 0, t: 0, moved: false });
  const busy = useRef(false);

  const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  // The top card flies off to one side, then goes to the bottom of the deck.
  const next = (dir: -1 | 1 = 1) => {
    if (busy.current) return;
    busy.current = true;
    setLeaving(dir);
    setTimeout(
      () => {
        setOrder((o) => [...o.slice(1), o[0]]);
        setLeaving(null);
        setDrag({ x: 0, y: 0, active: false });
        busy.current = false;
      },
      still() ? 0 : 320,
    );
  };
  // The bottom card comes back to the top.
  const back = () => {
    if (busy.current) return;
    setOrder((o) => [o[o.length - 1], ...o.slice(0, -1)]);
  };

  const down = (e: React.PointerEvent) => {
    if (busy.current || e.button !== 0) return;
    start.current = { x: e.clientX, y: e.clientY, t: performance.now(), moved: false };
    setDrag({ x: 0, y: 0, active: true });
  };
  const move = (e: React.PointerEvent) => {
    if (!drag.active) return;
    const x = e.clientX - start.current.x;
    const y = e.clientY - start.current.y;
    // Grab the pointer only once it's really a drag, so a plain click on a link still works.
    if (!start.current.moved && Math.abs(x) > 6) {
      start.current.moved = true;
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    }
    setDrag({ x, y: y * 0.3, active: true });
  };
  const up = (e: React.PointerEvent) => {
    if (!drag.active) return;
    const x = e.clientX - start.current.x;
    const speed = Math.abs(x) / Math.max(1, performance.now() - start.current.t);
    if (Math.abs(x) > THROW_DISTANCE || (Math.abs(x) > 30 && speed > THROW_SPEED)) next(x < 0 ? -1 : 1);
    else setDrag({ x: 0, y: 0, active: false });
  };

  const top = items[order[0]];

  return (
    <div className="grid items-center gap-10 md:grid-cols-12 md:gap-x-8">
      <div className="md:col-span-4">
        <p className="font-mono text-xs text-muted">
          <span className="text-ink">{String(order[0] + 1).padStart(2, "0")}</span> / {String(items.length).padStart(2, "0")}
        </p>
        <p className="mt-3 max-w-[30ch] font-serif text-2xl leading-snug">
          {WORDS[items.length] ?? items.length} smaller projects. Throw the top card aside to see the next.
        </p>
        <div className="mt-6 flex gap-3">
          <button
            type="button"
            onClick={back}
            aria-label="Previous project"
            className="grid h-11 w-11 place-items-center rounded-full border border-ink/20 transition hover:border-ink hover:bg-ink hover:text-paper"
          >
            ←
          </button>
          <button
            type="button"
            onClick={() => next(1)}
            aria-label="Next project"
            className="grid h-11 w-11 place-items-center rounded-full border border-ink/20 transition hover:border-ink hover:bg-ink hover:text-paper"
          >
            →
          </button>
        </div>
        <p className="sr-only" aria-live="polite">
          {top.title}, {order[0] + 1} of {items.length}
        </p>
      </div>

      <div
        className="relative mx-auto h-[540px] w-full max-w-[560px] md:col-span-8 md:mx-0 md:h-[560px]"
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") next(1);
          if (e.key === "ArrowLeft") back();
        }}
      >
        {order
          .map((idx, depth) => ({ idx, depth }))
          .reverse()
          .map(({ idx, depth }) => {
            const item = items[idx];
            const isTop = depth === 0;
            const tilt = depth === 0 ? 0 : depth % 2 ? 2.5 : -2;
            let transform = `translateY(${depth * 16}px) scale(${1 - depth * 0.045}) rotate(${tilt}deg)`;
            let transition = "transform 450ms cubic-bezier(0.2,0.8,0.2,1), opacity 300ms";
            let opacity = depth > 2 ? 0 : 1;
            if (isTop && leaving) {
              transform = `translate(${leaving * 140}%, ${drag.y - 40}px) rotate(${leaving * 22}deg)`;
              transition = "transform 320ms cubic-bezier(0.5,0,0.75,0), opacity 320ms";
              opacity = 0;
            } else if (isTop && drag.active) {
              transform = `translate(${drag.x}px, ${drag.y}px) rotate(${drag.x / 16}deg)`;
              transition = "none";
            }
            return (
              <article
                data-interactive
                key={item.title}
                aria-hidden={!isTop}
                inert={!isTop}
                onPointerDown={isTop ? down : undefined}
                onPointerMove={isTop ? move : undefined}
                onPointerUp={isTop ? up : undefined}
                onPointerCancel={isTop ? up : undefined}
                // A drag that ends over a link shouldn't also open it.
                onClickCapture={(e) => {
                  if (start.current.moved) {
                    e.preventDefault();
                    e.stopPropagation();
                    start.current.moved = false;
                  }
                }}
                style={{ transform, transition, opacity, zIndex: items.length - depth, touchAction: "pan-y" }}
                className={`absolute inset-x-0 top-0 flex h-[500px] select-none flex-col overflow-hidden rounded-lg border border-ink/15 bg-paper shadow-[0_30px_60px_-30px_rgba(22,21,19,0.45)] md:h-[520px] ${
                  isTop ? "cursor-grab active:cursor-grabbing" : ""
                }`}
              >
                <div className="relative aspect-[16/10] flex-none overflow-hidden border-b border-ink/10 bg-paper-2">
                  {item.image ? (
                    <Image src={item.image} alt="" fill sizes="560px" draggable={false} className="object-cover object-top" />
                  ) : (
                    // No screenshot: this one is an API with no screen of its own.
                    <div className="grid h-full place-items-center">
                      <div className="text-center">
                        <p className="font-serif text-6xl italic text-ink/80">API</p>
                        <p className="mt-2 font-mono text-[11px] uppercase tracking-wider text-muted">Backend only, no screen</p>
                      </div>
                    </div>
                  )}
                </div>
                <div className="flex flex-1 flex-col p-5 md:p-6">
                  <h3 className="font-serif text-3xl leading-none">{item.title}</h3>
                  <p className="mt-3 text-[15px] leading-relaxed text-ink-2">{item.what}</p>
                  <div className="mt-auto flex items-center justify-between gap-4 pt-4 text-sm">
                    <span className="text-muted">{item.stack}</span>
                    <span className="flex shrink-0 gap-4">
                      {item.live && (
                        <a href={item.live} target="_blank" rel="noreferrer" className="link-under" draggable={false}>
                          Live ↗
                        </a>
                      )}
                      <a href={item.repo} target="_blank" rel="noreferrer" className="link-under" draggable={false}>
                        Source ↗
                      </a>
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
      </div>
    </div>
  );
}
