"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import s from "./nav-mascot.module.css";

/*
 * A small cartoon me, lazing beside my name in the navbar.
 *
 * Idle: lying on his back, cycling through reading, gaming, blowing bubbles, music and a nap
 * (SCENES, SCENE_MS each), breathing and blinking at random.
 *
 * A click on a blank part of the page knocks him out of the navbar: he falls, pulls on a mask,
 * shoots a web line back up to his spot, swings home on it, takes the mask off and lies back down.
 * phase: idle -> falling -> masked -> swinging -> landing -> cooldown -> idle.
 *
 * Everything is decorative (aria-hidden, pointer-events: none), moves with transform and opacity
 * only, stops while the tab is hidden, and stays still for anyone who prefers reduced motion.
 */

// Change these to tune the look.
const C = {
  skin: "#c98d63",
  skinShade: "#a9714b",
  hair: "#2b2420",
  shirt: "#d9441f",
  pants: "#3d3a35",
  shoe: "#161513",
  ink: "#161513",
  pillow: "#e2dacb",
  blush: "#e8806a",
  blue: "#5b6b8c",
  page: "#fbf8f1",
  device: "#3d3a35",
  screen: "#9fdcae",
  maskRed: "#c8322b",
  maskBlue: "#2f4f9e",
  maskWeb: "#7d1d18",
};

const SCENES = ["book", "console", "bubbles", "music", "nap"] as const;
const SCENE_MS = 6000;

// Clicks on these (or inside them) are real interactions, not blank space.
const INTERACTIVE =
  'a, button, input, textarea, select, summary, label, iframe, canvas, video, audio, dialog, [contenteditable=""], [contenteditable="true"], [role="button"], [role="link"], [role="tab"], [role="slider"], [role="menuitem"], [data-interactive]';

type Phase = "idle" | "falling" | "masked" | "swinging" | "landing" | "cooldown";

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function NavMascot() {
  const [scene, setScene] = useState(0);
  const [blink, setBlink] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [still, setStill] = useState(false);
  const [phase, setPhaseState] = useState<Phase>("idle");
  const [jump, setJump] = useState<DOMRect | null>(null);
  const phaseRef = useRef<Phase>("idle");
  const spot = useRef<HTMLSpanElement>(null);

  const setPhase = useCallback((p: Phase) => {
    phaseRef.current = p;
    setPhaseState(p);
  }, []);

  // Reduced motion: a still mascot, and no fall.
  useEffect(() => {
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    const on = () => setStill(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  // Stop everything while the tab is in the background.
  useEffect(() => {
    const on = () => setHidden(document.hidden);
    on();
    document.addEventListener("visibilitychange", on);
    return () => document.removeEventListener("visibilitychange", on);
  }, []);

  // Next scene every SCENE_MS.
  useEffect(() => {
    if (still || hidden) return;
    const id = setInterval(() => setScene((n) => (n + 1) % SCENES.length), SCENE_MS);
    return () => clearInterval(id);
  }, [still, hidden]);

  // Blink at random, every 2 to 6 seconds.
  useEffect(() => {
    if (still || hidden) return;
    let t: ReturnType<typeof setTimeout>;
    const next = () => {
      t = setTimeout(() => {
        setBlink(true);
        t = setTimeout(() => {
          setBlink(false);
          next();
        }, 140);
      }, 2000 + Math.random() * 4000);
    };
    next();
    return () => clearTimeout(t);
  }, [still, hidden]);

  // A click on blank page space starts the fall.
  useEffect(() => {
    if (still) return;
    const onClick = (e: MouseEvent) => {
      if (phaseRef.current !== "idle") return;
      if (e.button !== 0 || e.defaultPrevented || e.detail > 1) return;
      const t = e.target;
      if (!(t instanceof Element) || t.closest(INTERACTIVE)) return;
      const sel = getSelection();
      if (sel && !sel.isCollapsed && sel.toString().trim()) return;
      if (document.querySelector("dialog[open]")) return;
      const r = spot.current?.getBoundingClientRect();
      if (!r || r.width === 0 || r.bottom < 0) return;
      setPhase("falling");
      setJump(r);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [still, setPhase]);

  const done = useCallback(() => {
    setJump(null);
    setScene(0); // back to the book
    setPhase("cooldown");
    setTimeout(() => setPhase("idle"), 1000);
  }, [setPhase]);

  const away = phase !== "idle" && phase !== "cooldown";

  return (
    <>
      <span
        ref={spot}
        aria-hidden="true"
        className={`no-print ${s.spot}`}
        data-away={away ? "" : undefined}
      >
        <IdlePose
          scene={still ? "book" : SCENES[scene]}
          blink={blink}
          paused={hidden}
          still={still}
        />
      </span>
      {jump &&
        createPortal(<Rescue from={jump} onPhase={setPhase} onDone={done} phase={phase} />, document.body)}
    </>
  );
}

/* ------------------------------------------------------------------ idle ------------------------------------------------------------------ */

function IdlePose({ scene, blink, paused, still }: { scene: string; blink: boolean; paused: boolean; still: boolean }) {
  return (
    <svg
      viewBox="0 0 64 48"
      className={s.svg}
      data-scene={scene}
      data-blink={blink ? "" : undefined}
      data-paused={paused ? "" : undefined}
      data-still={still ? "" : undefined}
      focusable="false"
    >
      <ellipse cx="33" cy="45.6" rx="28" ry="1.6" fill={C.ink} opacity="0.08" />
      <ellipse cx="13" cy="41.2" rx="11.5" ry="4.2" fill={C.pillow} />

      {/* legs: one straight, one knee up */}
      <path d="M39 40.6 L57 41.6" stroke={C.pants} strokeWidth="5.4" strokeLinecap="round" fill="none" />
      <ellipse cx="59.4" cy="41.4" rx="3" ry="2.1" fill={C.shoe} />
      <g className={s.knee}>
        <path d="M39 38.2 L46 28.6 L51 40.6" stroke={C.pants} strokeWidth="5.4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <ellipse cx="53" cy="41.4" rx="3" ry="2.1" fill={C.shoe} />
      </g>

      {/* body */}
      <g className={s.torso}>
        <rect x="21" y="33" width="21" height="10" rx="5" fill={C.shirt} />
        <path d="M24 34.2 q2 1.4 4 0" stroke="#b8381a" strokeWidth="0.8" fill="none" strokeLinecap="round" />
      </g>

      {/* head */}
      <g className={s.breathHead}>
        <g className={s.head}>
          <circle cx="5.3" cy="32.2" r="1.7" fill={C.skin} />
          <circle cx="22.7" cy="32.2" r="1.7" fill={C.skin} />
          <circle cx="14" cy="31.6" r="9" fill={C.skin} />
          <path d="M5.1 30.6 A9 9 0 0 1 22.9 30.6 Q20 26 15.5 27.2 Q9.5 28 5.1 30.6Z" fill={C.hair} />
          <path d="M11 23.4 q2.4 -2.2 5 -.4" stroke={C.hair} strokeWidth="1.6" fill="none" strokeLinecap="round" />

          <g className={s.look}>
            <g className={s.eyesOpen}>
              <ellipse cx="10.9" cy="32.4" rx="1.05" ry="1.35" fill={C.ink} />
              <ellipse cx="17.1" cy="32.4" rx="1.05" ry="1.35" fill={C.ink} />
            </g>
          </g>
          <g className={s.eyesShut} stroke={C.ink} strokeWidth="0.9" fill="none" strokeLinecap="round">
            <path d="M9.7 32.6 q1.2 1 2.4 0" />
            <path d="M15.9 32.6 q1.2 1 2.4 0" />
          </g>
          <g className={s.brows} stroke={C.ink} strokeWidth="0.9" strokeLinecap="round">
            <path d="M9.4 29.9 l2.6 .9" />
            <path d="M18.6 29.9 l-2.6 .9" />
          </g>
          <path d="M14 33.7 q.7 .6 0 1.1" stroke={C.skinShade} strokeWidth="0.7" fill="none" strokeLinecap="round" />
          <g className={s.cheeks}>
            <circle cx="8.7" cy="35" r="1.4" fill={C.blush} opacity="0.45" />
            <circle cx="19.3" cy="35" r="1.4" fill={C.blush} opacity="0.45" />
          </g>
          <path className={s.mSmile} d="M12.4 35.8 q1.6 1.4 3.2 0" stroke={C.ink} strokeWidth="0.9" fill="none" strokeLinecap="round" />
          <path className={s.mFlat} d="M12.7 36.2 h2.6" stroke={C.ink} strokeWidth="0.9" strokeLinecap="round" />
          <ellipse className={s.mO} cx="14" cy="36.4" rx="1.1" ry="1.25" fill="#7a2e22" />

          {/* headphones, for the music scene */}
          <g className={s.phones}>
            <path d="M4.6 31 A9.6 9.6 0 0 1 23.4 31" stroke={C.ink} strokeWidth="1.5" fill="none" strokeLinecap="round" />
            <rect x="2.6" y="29.4" width="3.6" height="6" rx="1.6" fill={C.blue} />
            <rect x="21.8" y="29.4" width="3.6" height="6" rx="1.6" fill={C.blue} />
          </g>
        </g>
      </g>

      {/* scene props and arms */}
      <g className={`${s.scene} ${s.book}`}>
        <path d="M24 35 Q22 27 19.3 21.6" stroke={C.skin} strokeWidth="2.8" fill="none" strokeLinecap="round" />
        <path d="M29 35.4 Q30.6 27 26.8 21.2" stroke={C.skin} strokeWidth="2.8" fill="none" strokeLinecap="round" />
        <path d="M16.6 20.8 L23 14.4 L29.4 20.8Z" fill={C.page} />
        <path d="M15 21.6 L23 13.2 L31 21.6" stroke={C.blue} strokeWidth="2.2" fill="none" strokeLinejoin="round" strokeLinecap="round" />
        <path className={s.flip} d="M23 14.6 L28.8 20.4" stroke="#cfc6b4" strokeWidth="0.9" strokeLinecap="round" />
        <circle cx="19.2" cy="21.4" r="1.6" fill={C.skin} />
        <circle cx="26.9" cy="21" r="1.6" fill={C.skin} />
      </g>

      <g className={`${s.scene} ${s.console}`}>
        <ellipse className={s.glow} cx="22" cy="27" rx="8" ry="4.5" fill={C.screen} />
        <path d="M24 35 Q20.5 30 20 25.6" stroke={C.skin} strokeWidth="2.8" fill="none" strokeLinecap="round" />
        <path d="M29 35.4 Q32 30 30.2 25.6" stroke={C.skin} strokeWidth="2.8" fill="none" strokeLinecap="round" />
        <rect x="17.4" y="21.4" width="15.2" height="6.2" rx="2.6" fill={C.device} />
        <rect className={s.screenLit} x="22" y="22.5" width="6" height="4" rx="0.7" fill={C.screen} />
        <path d="M19.8 23.6 v2 M18.8 24.6 h2" stroke="#8a857b" strokeWidth="0.6" />
        <circle cx="30.2" cy="23.6" r="0.65" fill={C.shirt} />
        <circle cx="31.1" cy="25.1" r="0.65" fill={C.shirt} />
        <circle className={s.thumbL} cx="19.9" cy="25.4" r="1.4" fill={C.skin} />
        <circle className={s.thumbR} cx="30.4" cy="25" r="1.4" fill={C.skin} />
      </g>

      <g className={`${s.scene} ${s.bubbles}`}>
        <path d="M24 35.4 Q28 33.4 31.4 34.6" stroke={C.skin} strokeWidth="2.8" fill="none" strokeLinecap="round" />
        <circle cx="31.8" cy="34.8" r="1.5" fill={C.skin} />
        <path d="M29 36 Q24.5 39 21.2 38.6" stroke={C.skin} strokeWidth="2.8" fill="none" strokeLinecap="round" />
        <path d="M20.6 38.4 L18.6 37.2" stroke={C.ink} strokeWidth="0.7" strokeLinecap="round" />
        <circle cx="17.9" cy="36.8" r="1.2" stroke={C.blue} strokeWidth="0.6" fill="none" />
        <circle cx="21" cy="38.6" r="1.5" fill={C.skin} />
        <g className={s.bubble}>
          <circle cx="17.9" cy="36.8" r="4.6" fill="rgba(91,107,140,0.12)" stroke={C.blue} strokeWidth="0.55" />
          <path d="M15.4 34.6 q1-1.4 2.6-1.6" stroke="#fff" strokeWidth="0.8" fill="none" strokeLinecap="round" />
        </g>
        <g className={s.pop} stroke={C.blue} strokeWidth="0.6" strokeLinecap="round">
          <path d="M20.9 11 v-1.8 M20.9 22.6 v1.8 M15.1 16.8 h-1.8 M26.7 16.8 h1.8 M16.8 12.7 l-1.3 -1.3 M25 12.7 l1.3 -1.3 M16.8 20.9 l-1.3 1.3 M25 20.9 l1.3 1.3" />
        </g>
      </g>

      <g className={`${s.scene} ${s.music}`}>
        <path d="M24 35.4 Q28 33.2 31.4 34.4" stroke={C.skin} strokeWidth="2.8" fill="none" strokeLinecap="round" />
        <circle className={s.tap} cx="31.8" cy="34.6" r="1.5" fill={C.skin} />
        <text className={s.note1} x="25" y="24" fontSize="6" fill={C.ink}>
          ♪
        </text>
        <text className={s.note2} x="29" y="26" fontSize="5" fill={C.blue}>
          ♫
        </text>
      </g>

      <g className={`${s.scene} ${s.nap}`}>
        <path d="M24 35.6 Q28 33.4 33 35" stroke={C.skin} strokeWidth="2.8" fill="none" strokeLinecap="round" />
        <path d="M27 36.8 Q31 35.6 35 37.2" stroke={C.skin} strokeWidth="2.8" fill="none" strokeLinecap="round" />
        <text className={`${s.z} ${s.z1}`} x="21" y="22" fontSize="4.5" fill={C.ink} fontFamily="serif" fontStyle="italic">
          z
        </text>
        <text className={`${s.z} ${s.z2}`} x="21" y="22" fontSize="5.5" fill={C.ink} fontFamily="serif" fontStyle="italic">
          z
        </text>
        <text className={`${s.z} ${s.z3}`} x="21" y="22" fontSize="6.5" fill={C.ink} fontFamily="serif" fontStyle="italic">
          z
        </text>
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------- fall and swing ------------------------------------------------------------- */

function Rescue({
  from,
  phase,
  onPhase,
  onDone,
}: {
  from: DOMRect;
  phase: Phase;
  onPhase: (p: Phase) => void;
  onDone: () => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const rig = useRef<HTMLDivElement>(null);
  const holder = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const mask = useRef<SVGGElement>(null);
  const line = useRef<HTMLDivElement>(null);
  const splat = useRef<HTMLDivElement>(null);

  // The upright figure is as tall as the navbar spot.
  const H = from.height;
  const W = (H * 40) / 56;

  useEffect(() => {
    let live = true;
    const els = [root.current, rig.current, holder.current, body.current, mask.current, line.current, splat.current];
    if (els.some((e) => !e)) return;
    const [rootEl, rigEl, holderEl, bodyEl, maskEl, lineEl, splatEl] = els as [
      HTMLDivElement,
      HTMLDivElement,
      HTMLDivElement,
      HTMLDivElement,
      SVGGElement,
      HTMLDivElement,
      HTMLDivElement,
    ];
    const reset = (...e: (Element | null)[]) => e.forEach((x) => x?.getAnimations().forEach((a) => a.cancel()));

    // The anchor: top centre of the navbar spot, where the web line will stick.
    const ax = from.left + from.width / 2;
    const ay = from.top;
    const at = (deg = 0) => `translate(${ax}px, ${ay}px) rotate(${deg}deg)`;
    const place = (x: number, y: number) => `translate(${x - W / 2}px, ${y}px)`;

    (async () => {
      rigEl.style.transform = at(0);
      holderEl.style.transform = place(0, 0);

      // 1. Fall: a parabola (straight down, drifting toward the middle of the page), tumbling.
      const D = Math.min(Math.max(innerHeight * 0.42, 170), 360);
      const dir = ax < innerWidth / 2 ? 1 : -1;
      const room = dir > 0 ? innerWidth - ax - W : ax - W;
      const dx = dir * Math.max(40, Math.min(D * 0.45, room - 16));
      const path = [0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => ({ transform: place(dx * t, D * t * t) }));
      const fallMs = 760;
      await Promise.all([
        holderEl.animate(path, { duration: fallMs, easing: "linear", fill: "forwards" }).finished,
        bodyEl.animate([{ transform: "rotate(0deg)" }, { transform: "rotate(540deg)" }], {
          duration: fallMs,
          easing: "cubic-bezier(.45,0,.85,.6)",
          fill: "forwards",
        }).finished,
      ]);
      if (!live) return;

      // 2. Mask on. The fall slows to a drift and he flips upright, leaning toward his spot.
      onPhase("masked");
      const y2 = D + 22;
      const h = H / 2;
      // Lean angle: the body should point along the web line from the anchor to his hand.
      let phi = -Math.atan2(dx, y2);
      for (let i = 0; i < 4; i++) {
        const vx = dx + h * Math.sin(phi);
        const vy = y2 + h - h * Math.cos(phi);
        phi = -Math.atan2(vx, vy);
      }
      const vx = dx + h * Math.sin(phi);
      const vy = y2 + h - h * Math.cos(phi);
      const L = Math.hypot(vx, vy);
      const deg = (phi * 180) / Math.PI;
      await Promise.all([
        holderEl.animate([{ transform: place(dx, D) }, { transform: place(dx, y2) }], {
          duration: 520,
          easing: "cubic-bezier(.2,.7,.3,1)",
          fill: "forwards",
        }).finished,
        bodyEl.animate([{ transform: "rotate(540deg)" }, { transform: `rotate(${720 + deg}deg)` }], {
          duration: 520,
          easing: "cubic-bezier(.3,1.3,.5,1)",
          fill: "forwards",
        }).finished,
        maskEl.animate(
          [
            { transform: "scale(0)", opacity: 0 },
            { transform: "scale(1.35)", opacity: 1, offset: 0.6 },
            { transform: "scale(1)", opacity: 1 },
          ],
          { duration: 300, delay: 90, easing: "ease-out", fill: "forwards" },
        ).finished,
      ]);
      if (!live) return;

      // Same pose, now hung from the anchor: rotating the rig swings him around it.
      rigEl.style.transform = at(deg);
      holderEl.style.transform = place(0, L);
      bodyEl.style.transform = "rotate(0deg)";
      maskEl.style.opacity = "1";
      maskEl.style.transform = "scale(1)";
      reset(holderEl, bodyEl, maskEl);

      // 3. Thwip: the web shoots from his hand up to the anchor and sticks.
      onPhase("swinging");
      // The hand is a few px below the top of the figure: run the line right into it.
      lineEl.style.height = `${L + H * 0.06}px`;
      lineEl.style.transformOrigin = "50% 100%";
      await lineEl.animate([{ transform: "scaleY(0)" }, { transform: "scaleY(1)" }], {
        duration: 240,
        easing: "cubic-bezier(.2,.8,.3,1)",
        fill: "forwards",
      }).finished;
      lineEl.style.transform = "scaleY(1)";
      lineEl.style.transformOrigin = "50% 0";
      reset(lineEl);
      splatEl.animate(
        [
          { transform: "scale(0)", opacity: 0 },
          { transform: "scale(1.25)", opacity: 1, offset: 0.6 },
          { transform: "scale(1)", opacity: 1 },
        ],
        { duration: 220, easing: "ease-out", fill: "forwards" },
      );
      await wait(120);
      if (!live) return;

      // 4. Swing home: across, back, settle, pulling himself up the line, with a little overshoot.
      const k = [1, 0.66, 0.34, 0.1, 0, 0];
      const off = [0, 0.38, 0.64, 0.82, 0.9, 1];
      const sw = [deg, -deg * 1.05, deg * 0.38, -deg * 0.1, 0, 0];
      const lift = [L, L * k[1], L * k[2], L * k[3], -6, 0];
      const opts = { duration: 1500, easing: "linear", fill: "forwards" as const };
      const ease = "cubic-bezier(.45,0,.55,1)";
      await Promise.all([
        rigEl.animate(
          sw.map((d, i) => ({ transform: at(d), offset: off[i], easing: ease })),
          opts,
        ).finished,
        holderEl.animate(
          lift.map((y, i) => ({ transform: place(0, y), offset: off[i], easing: ease })),
          opts,
        ).finished,
        lineEl.animate(
          k.map((v, i) => ({ transform: `scaleY(${v})`, offset: off[i], easing: ease })),
          opts,
        ).finished,
      ]);
      if (!live) return;

      // 5. Land, take a bow with the mask, and lie back down.
      rigEl.style.transform = at(0);
      holderEl.style.transform = place(0, 0);
      lineEl.style.opacity = "0";
      reset(rigEl, holderEl, lineEl);
      onPhase("landing");
      splatEl.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: "forwards" });
      bodyEl.style.transformOrigin = "50% 100%";
      await bodyEl.animate(
        [
          { transform: "scale(1, 1)" },
          { transform: "translateY(1px) scale(1.14, .82)", offset: 0.35 },
          { transform: "scale(.96, 1.05)", offset: 0.7 },
          { transform: "scale(1, 1)" },
        ],
        { duration: 340, easing: "ease-out" },
      ).finished;
      if (!live) return;
      await maskEl.animate(
        [
          { transform: "translate(0, 0) rotate(0deg)", opacity: 1 },
          { transform: "translate(1px, -3px) rotate(-14deg)", opacity: 1, offset: 0.3 },
          { transform: "translate(9px, -16px) rotate(50deg)", opacity: 0 },
        ],
        { duration: 560, easing: "cubic-bezier(.3,.6,.4,1)", fill: "forwards" },
      ).finished;
      if (!live) return;
      await wait(280);
      await rootEl.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: "forwards" }).finished;
      if (live) onDone();
    })().catch(() => {
      // An animation was cancelled because we're unmounting.
    });

    return () => {
      live = false;
    };
    // The sequence runs once per jump.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div ref={root} className={s.overlay} data-phase={phase} aria-hidden="true">
      <div ref={rig} className={s.rig}>
        <div ref={line} className={s.line} />
        <div ref={splat} className={s.splat}>
          <WebSplat />
        </div>
        <div ref={holder} className={s.holder} style={{ width: W, height: H }}>
          <div ref={body} className={s.body}>
            <ActionPose maskRef={mask} />
          </div>
        </div>
      </div>
    </div>
  );
}

// Upright, for the fall. The raised hand sits at the top centre (20, 3), where the web line attaches.
function ActionPose({ maskRef }: { maskRef: React.Ref<SVGGElement> }) {
  return (
    <svg viewBox="0 0 40 56" className={s.svg} focusable="false">
      <g className={s.legL}>
        <path d="M14.5 36 L12.6 48.6" stroke={C.pants} strokeWidth="5" strokeLinecap="round" />
        <ellipse cx="12" cy="50.4" rx="3.2" ry="2.1" fill={C.shoe} />
      </g>
      <g className={s.legR}>
        <path d="M19.5 36 L22.4 48.6" stroke={C.pants} strokeWidth="5" strokeLinecap="round" />
        <ellipse cx="23.2" cy="50.4" rx="3.2" ry="2.1" fill={C.shoe} />
      </g>
      <g className={s.armB}>
        <path d="M11.6 26 Q6.4 21 4.4 14" stroke={C.skin} strokeWidth="3.1" fill="none" strokeLinecap="round" />
        <circle cx="4.2" cy="13.2" r="2" fill={C.skin} />
      </g>
      <rect x="10" y="23" width="14" height="15" rx="5" fill={C.shirt} />
      <g className={s.armA}>
        <path d="M22.6 26 Q23.4 14 20 4.2" stroke={C.skin} strokeWidth="3.1" fill="none" strokeLinecap="round" />
        <circle cx="20" cy="3.4" r="2.2" fill={C.skin} />
      </g>
      <g>
        <circle cx="9.2" cy="15.6" r="1.6" fill={C.skin} />
        <circle cx="24.8" cy="15.6" r="1.6" fill={C.skin} />
        <circle cx="17" cy="15" r="8" fill={C.skin} />
        <path d="M9.1 13.6 A8 8 0 0 1 24.9 13.6 Q22.2 9.6 18 10.6 Q12.6 11.4 9.1 13.6Z" fill={C.hair} />
        <ellipse cx="14.2" cy="15.8" rx="1.1" ry="1.6" fill={C.ink} />
        <ellipse cx="19.8" cy="15.8" rx="1.1" ry="1.6" fill={C.ink} />
        <ellipse className={s.aMouthO} cx="17" cy="20" rx="1.3" ry="1.5" fill="#7a2e22" />
        <path className={s.aMouthSmile} d="M15 19.4 q2 1.8 4 0" stroke={C.ink} strokeWidth="0.9" fill="none" strokeLinecap="round" />
      </g>
      {/* An original mask: red top with a web pattern, blue lower half, big white eyes. */}
      <g ref={maskRef} className={s.mask}>
        <circle cx="17" cy="15" r="8.4" fill={C.maskRed} />
        <path d="M8.7 16.6 A8.4 8.4 0 0 0 25.3 16.6 Z" fill={C.maskBlue} />
        <g stroke={C.maskWeb} strokeWidth="0.35" fill="none" opacity="0.85">
          <path d="M17 16 V6.7 M17 16 L10.6 9.6 M17 16 L23.4 9.6 M17 16 L8.8 13.4 M17 16 L25.2 13.4" />
          <path d="M12.6 11.6 Q17 9.6 21.4 11.6 M10.6 13.8 Q17 10.4 23.4 13.8" />
        </g>
        <path d="M10.4 13.6 Q13.8 11.4 15.8 15 Q12.8 16.8 10.4 13.6Z" fill="#fff" stroke={C.ink} strokeWidth="0.7" />
        <path d="M23.6 13.6 Q20.2 11.4 18.2 15 Q21.2 16.8 23.6 13.6Z" fill="#fff" stroke={C.ink} strokeWidth="0.7" />
      </g>
    </svg>
  );
}

// Where the web line sticks: spokes and two rings of silk.
function WebSplat() {
  const spokes = [0, 45, 90, 135, 180, 225, 270, 315];
  const ring = (r: number) =>
    spokes.map((a, i) => `${i ? "L" : "M"}${(10 + r * Math.cos((a * Math.PI) / 180)).toFixed(2)} ${(10 + r * Math.sin((a * Math.PI) / 180)).toFixed(2)}`).join(" ") + "Z";
  const d = spokes.map((a) => `M10 10 L${(10 + 9 * Math.cos((a * Math.PI) / 180)).toFixed(2)} ${(10 + 9 * Math.sin((a * Math.PI) / 180)).toFixed(2)}`).join(" ");
  const all = `${d} ${ring(3.6)} ${ring(6.6)}`;
  return (
    <svg viewBox="0 0 20 20" width="100%" height="100%" focusable="false">
      <path d={all} stroke="rgba(22,21,19,0.55)" strokeWidth="1.7" fill="none" strokeLinejoin="round" />
      <path d={all} stroke="#fff" strokeWidth="1" fill="none" strokeLinejoin="round" />
      <circle cx="10" cy="10" r="1.6" fill="#fff" stroke="rgba(22,21,19,0.55)" strokeWidth="0.5" />
    </svg>
  );
}
