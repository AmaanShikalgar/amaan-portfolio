"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import s from "./nav-mascot.module.css";

/*
 * A chibi me, lying on his front beside my name in the navbar.
 *
 * Idle: reading, gaming, blowing bubbles, music and a nap (SCENES, SCENE_MS each), feet kicking,
 * breathing and blinking at random.
 *
 * A click on a blank part of the page startles him out of the navbar: he falls, pulls on a mask,
 * webs the bottom of the navbar, swings up, lets go, flips back into his spot and lies down again.
 * phase: idle -> falling -> masked -> swinging -> landing -> settle -> cooldown -> idle.
 *
 * Everything is decorative (aria-hidden, pointer-events: none), moves with transform and opacity
 * only, stops while the tab is hidden, and stays still for anyone who prefers reduced motion.
 */

// Change these to tune the look.
const C = {
  line: "#1d1916",
  skin: "#c88d66",
  skinShade: "#a5694a",
  hair: "#1b1715",
  hairHi: "#4a3d36",
  tee: "#2a2827",
  teeHi: "#4a4643",
  jeans: "#43597e",
  jeansFar: "#354868",
  shoe: "#f4f1ea",
  sole: "#cfc7b8",
  blush: "#e2735f",
  mouth: "#6d2a22",
  tongue: "#e57f7a",
  watch: "#6b7a4b",
  page: "#fdfaf3",
  text: "#bdb4a4",
  cover: "#b5452f",
  device: "#2f3a4a",
  screen: "#9fe0c0",
  phones: "#4a5a78",
  bubble: "#7f9cc9",
  maskRed: "#d0312d",
  maskWeb: "#6e1612",
};

const SCENES = ["book", "console", "bubbles", "music", "nap"] as const;
const SCENE_MS = 6000;

// Clicks on these (or inside them) are real interactions, not blank space.
const INTERACTIVE =
  'a, button, input, textarea, select, summary, label, iframe, canvas, video, audio, dialog, [contenteditable=""], [contenteditable="true"], [role="button"], [role="link"], [role="tab"], [role="slider"], [role="menuitem"], [data-interactive]';

type Phase = "idle" | "falling" | "masked" | "swinging" | "landing" | "settle" | "cooldown";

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
    setPhase("cooldown");
    setTimeout(() => setPhase("idle"), 1000);
  }, [setPhase]);

  // Back on the book as he lands.
  useEffect(() => {
    if (phase === "landing") setScene(0);
  }, [phase]);

  const away = phase !== "idle" && phase !== "cooldown" && phase !== "settle";

  return (
    <>
      <span ref={spot} aria-hidden="true" className={`no-print ${s.spot}`} data-away={away ? "" : undefined}>
        <IdlePose scene={still ? "book" : SCENES[scene]} blink={blink} paused={hidden} still={still} />
      </span>
      {jump && createPortal(<Rescue from={jump} onPhase={setPhase} onDone={done} phase={phase} />, document.body)}
    </>
  );
}

/* --------------------------------------------------------------- the head --------------------------------------------------------------- */

// Hair, face and features, drawn around a head centred at (25, 29.5). Shared by both poses.
const HAIR =
  "M9.4 26.5 C8.8 21 10.4 16.8 13.6 14.2 C11.6 10.4 13.6 5.2 19.4 3.2 C25.4 1.2 33.6 2.4 38 7 C41.2 10.4 42.2 15.6 41 20 C41.6 22.4 41.4 24.6 40.8 26.5 C39.8 23.6 38.2 21.6 35.6 20.6 C32 19.2 28 18.4 24.6 18.8 C21 19.2 17.8 19.4 15.4 17.6 C13.2 19.6 11 22.6 9.4 26.5Z";

function Ears() {
  return (
    <g fill={C.skin} stroke={C.line} strokeWidth="1">
      <circle cx="8.8" cy="31.6" r="3" />
      <circle cx="41.2" cy="31.6" r="3" />
    </g>
  );
}

function Face() {
  return <ellipse cx="25" cy="29.6" rx="16.4" ry="15.6" fill={C.skin} stroke={C.line} strokeWidth="1" />;
}

function Hair() {
  return (
    <g>
      <path d={HAIR} fill={C.hair} stroke={C.line} strokeWidth="1" strokeLinejoin="round" />
      <path d="M17.4 7.6 C22.6 3.6 31 3.6 36.4 7.6 C30.6 5.6 23.4 5.8 17.4 7.6Z" fill="#6a5a50" />
      <path
        d="M18 8.4 C23 4.6 31 4.4 36.6 8.4 M19.6 13.4 C24.6 9.4 32 9.2 38.4 13 M15.4 17.6 C13.4 15.4 13 12.4 14.6 10"
        stroke={C.hairHi}
        strokeWidth="1.1"
        fill="none"
        strokeLinecap="round"
      />
    </g>
  );
}

function Brows({ className }: { className?: string }) {
  return (
    <g className={className} stroke={C.hair} strokeWidth="2" strokeLinecap="round">
      <path d="M15 24.8 L21.4 24.2" />
      <path d="M28.6 24.2 L35 24.8" />
    </g>
  );
}

function OpenEyes() {
  return (
    <g>
      <ellipse cx="18.6" cy="30.6" rx="2.3" ry="3" fill={C.line} />
      <ellipse cx="31.4" cy="30.6" rx="2.3" ry="3" fill={C.line} />
      <circle cx="19.4" cy="29.4" r="0.9" fill="#fff" />
      <circle cx="32.2" cy="29.4" r="0.9" fill="#fff" />
    </g>
  );
}

/* ------------------------------------------------------------------ idle ------------------------------------------------------------------ */

function Leg({ className, knee, ankle, color }: { className: string; knee: [number, number]; ankle: [number, number]; color: string }) {
  const d = `M${knee[0]} ${knee[1]} L${ankle[0]} ${ankle[1]}`;
  return (
    <g className={className}>
      <path d={d} stroke={C.line} strokeWidth="8.6" strokeLinecap="round" />
      <path d={d} stroke={color} strokeWidth="6.6" strokeLinecap="round" />
      <g transform={`translate(${ankle[0] + 0.6} ${ankle[1] - 2.4}) rotate(14)`}>
        <ellipse rx="3.6" ry="4.8" fill={C.shoe} stroke={C.line} strokeWidth="1" />
        <path d="M-3.4 -1.4 Q0 -4.4 3.4 -1.4" stroke={C.sole} strokeWidth="1.4" fill="none" />
      </g>
    </g>
  );
}

// An arm from the shoulder to a hand, in the tee's short sleeve.
function Arm({ from, to, className }: { from: [number, number]; to: [number, number]; className?: string }) {
  const d = `M${from[0]} ${from[1]} L${to[0]} ${to[1]}`;
  return (
    <g className={className}>
      <path d={d} stroke={C.line} strokeWidth="5.4" strokeLinecap="round" />
      <path d={d} stroke={C.skin} strokeWidth="3.6" strokeLinecap="round" />
      <circle cx={from[0]} cy={from[1]} r="3.2" fill={C.tee} stroke={C.line} strokeWidth="1" />
      <circle cx={to[0]} cy={to[1]} r="2.9" fill={C.skin} stroke={C.line} strokeWidth="1" />
    </g>
  );
}

function IdlePose({ scene, blink, paused, still }: { scene: string; blink: boolean; paused: boolean; still: boolean }) {
  return (
    <svg
      viewBox="0 0 96 64"
      className={s.svg}
      data-scene={scene}
      data-blink={blink ? "" : undefined}
      data-paused={paused ? "" : undefined}
      data-still={still ? "" : undefined}
      focusable="false"
    >
      <ellipse cx="50" cy="61.4" rx="44" ry="2.2" fill={C.line} opacity="0.09" />

      {/* legs, feet up behind him */}
      <Leg className={`${s.leg} ${s.legFar}`} knee={[80, 55]} ankle={[84, 41]} color={C.jeansFar} />
      <path d="M62 54 L80 55.2" stroke={C.line} strokeWidth="10.6" strokeLinecap="round" />
      <path d="M62 54 L80 55.2" stroke={C.jeans} strokeWidth="8.6" strokeLinecap="round" />
      <Leg className={`${s.leg} ${s.legNear}`} knee={[77, 56]} ankle={[79.4, 41.6]} color={C.jeans} />

      {/* body, lying on his front */}
      <g className={s.torso}>
        <path
          d="M12 52 Q12 45 20 45 L62 45.6 Q68.6 46 68.6 52.4 L68.6 55 Q68.6 60.4 62 60.4 L17 60.4 Q12 60.4 12 56Z"
          fill={C.tee}
          stroke={C.line}
          strokeWidth="1"
        />
        <path d="M58 46.6 Q60.4 52.6 58.6 59.6" stroke={C.teeHi} strokeWidth="0.9" fill="none" strokeLinecap="round" />
      </g>

      {/* head */}
      <g className={s.breathHead}>
        <g className={s.headPose}>
          <g className={s.headBob}>
            <g className={s.cheekPuff} fill={C.skin} stroke={C.line} strokeWidth="1">
              <ellipse cx="10.4" cy="36.4" rx="3.6" ry="4" />
              <ellipse cx="39.6" cy="36.4" rx="3.6" ry="4" />
            </g>
            <Ears />
            <Face />
            <Hair />
            <Brows className={s.brows} />
            <g className={s.browsFocus} stroke={C.hair} strokeWidth="2" strokeLinecap="round">
              <path d="M15 23.8 L21.4 25.6" />
              <path d="M28.6 25.6 L35 23.8" />
            </g>
            <g className={s.look}>
              <g className={s.eyesOpen}>
                <OpenEyes />
              </g>
            </g>
            <g className={s.eyesHappy} stroke={C.line} strokeWidth="1.4" fill="none" strokeLinecap="round">
              <path d="M16 31.4 Q18.6 28.4 21.2 31.4" />
              <path d="M28.8 31.4 Q31.4 28.4 34 31.4" />
            </g>
            <g className={s.eyesShut} stroke={C.line} strokeWidth="1.4" fill="none" strokeLinecap="round">
              <path d="M16 30.6 Q18.6 32.8 21.2 30.6" />
              <path d="M28.8 30.6 Q31.4 32.8 34 30.6" />
            </g>
            <path d="M25.4 32.6 Q26.6 34.4 24.8 35" stroke={C.skinShade} strokeWidth="0.9" fill="none" strokeLinecap="round" />
            <g className={s.blush} fill={C.blush} opacity="0.35">
              <ellipse cx="14.4" cy="36" rx="2.6" ry="1.6" />
              <ellipse cx="35.6" cy="36" rx="2.6" ry="1.6" />
            </g>
            <path className={s.mSmile} d="M22.4 38.6 Q25 41 27.6 38.6" stroke={C.line} strokeWidth="1.1" fill="none" strokeLinecap="round" />
            <ellipse className={s.mO} cx="25" cy="39.4" rx="1.5" ry="1.8" fill={C.mouth} stroke={C.line} strokeWidth="0.6" />
            <g className={s.mTongue}>
              <path d="M22.6 39 Q25 40.2 27.6 38.8" stroke={C.line} strokeWidth="1.1" fill="none" strokeLinecap="round" />
              <path d="M25.6 39.6 Q26.2 42.4 27.8 41.2 Q28.2 40 27.2 39.2" fill={C.tongue} stroke={C.line} strokeWidth="0.6" />
            </g>
            <ellipse className={s.mSleep} cx="25" cy="39.4" rx="1" ry="1.2" fill={C.mouth} />

            {/* headphones, for the music scene */}
            <g className={s.phones}>
              <path d="M7.4 31 C5.4 7.6 44.6 7.6 42.6 31" stroke={C.line} strokeWidth="3.6" fill="none" strokeLinecap="round" />
              <path d="M7.4 31 C5.4 7.6 44.6 7.6 42.6 31" stroke={C.phones} strokeWidth="2" fill="none" strokeLinecap="round" />
              <rect x="3.6" y="25.6" width="6.4" height="11.4" rx="3.2" fill={C.phones} stroke={C.line} strokeWidth="1" />
              <rect x="40" y="25.6" width="6.4" height="11.4" rx="3.2" fill={C.phones} stroke={C.line} strokeWidth="1" />
            </g>
          </g>
        </g>
      </g>

      {/* reading: an open book flat on the floor, pages, text, a ribbon, and a page that turns */}
      <g className={`${s.scene} ${s.book}`}>
        <Arm from={[13, 47]} to={[6.4, 56]} />
        <Arm from={[39.4, 47]} to={[46.2, 56]} />
        <path d="M8 47.6 L44 47.6 L50.6 61.2 L1.4 61.2Z" fill={C.cover} stroke={C.line} strokeWidth="1" strokeLinejoin="round" />
        <path d="M9.6 47 Q17.4 45.6 26 47.6 L26 59.8 Q15 58 3.6 59.8Z" fill={C.page} stroke={C.line} strokeWidth="0.8" strokeLinejoin="round" />
        <path d="M26 47.6 Q34.6 45.6 42.4 47 L48.4 59.8 Q37 58 26 59.8Z" fill={C.page} stroke={C.line} strokeWidth="0.8" strokeLinejoin="round" />
        <g stroke={C.text} strokeWidth="0.75" fill="none" strokeLinecap="round">
          <path d="M11 49.6 Q17.6 48.6 23.8 50 M10.2 52.1 Q17 51 23.8 52.5 M9.4 54.6 Q16.4 53.5 23.8 55 M8.6 57.1 Q15.6 56 20 57.3" />
          <path d="M28.2 50 Q34.4 48.6 41 49.6 M28.2 52.5 Q35 51 41.8 52.1 M28.2 55 Q35.6 53.5 42.6 54.6 M28.2 57.5 Q36.4 56 43.4 57.1" />
        </g>
        <path d="M30.6 59.4 L30.6 63.2 L31.6 62.2 L32.6 63.2 L32.6 59.2" fill={C.cover} stroke={C.line} strokeWidth="0.6" strokeLinejoin="round" />
        <path className={s.flip} d="M26 47.6 Q34.6 45.6 42.4 47 L48.4 59.8 Q37 58 26 59.8Z" fill={C.page} stroke={C.line} strokeWidth="0.8" strokeLinejoin="round" />
        <circle cx="6.4" cy="56" r="2.9" fill={C.skin} stroke={C.line} strokeWidth="1" />
        <circle cx="46.2" cy="56" r="2.9" fill={C.skin} stroke={C.line} strokeWidth="1" />
      </g>

      {/* gaming: a handheld, thumbs mashing */}
      <g className={`${s.scene} ${s.console}`}>
        <Arm from={[13, 47]} to={[11.6, 53]} />
        <Arm from={[39.4, 47]} to={[39.4, 53]} />
        <rect x="8.4" y="46.4" width="34" height="13.6" rx="5.4" fill={C.device} stroke={C.line} strokeWidth="1" />
        <rect x="18.4" y="48.4" width="14" height="9.4" rx="1.4" fill={C.screen} stroke={C.line} strokeWidth="0.7" className={s.screenLit} />
        <rect className={s.hop} x="22.4" y="53.6" width="2.4" height="2.4" fill={C.device} />
        <path d="M27 55.6 h4" stroke={C.device} strokeWidth="0.8" />
        <path d="M12.6 53.2 h4.4 M14.8 51 v4.4" stroke="#8f9aa8" strokeWidth="1.3" strokeLinecap="round" />
        <circle cx="36" cy="51.2" r="1.1" fill="#e0574a" />
        <circle cx="38.4" cy="53.8" r="1.1" fill="#e8c14a" />
        <circle className={s.thumbL} cx="14.6" cy="53.2" r="2.8" fill={C.skin} stroke={C.line} strokeWidth="1" />
        <circle className={s.thumbR} cx="37" cy="52.6" r="2.8" fill={C.skin} stroke={C.line} strokeWidth="1" />
        <ellipse className={s.glow} cx="25" cy="38" rx="11" ry="5" fill={C.screen} />
      </g>

      {/* bubbles: a wand beside his chin, puffed cheeks, a bubble that grows, floats off and pops */}
      <g className={`${s.scene} ${s.bubbles}`}>
        <Arm from={[39.4, 47]} to={[31.6, 45.4]} />
        <Arm from={[13, 47]} to={[15.4, 46.2]} />
        <path d="M14.6 45.6 L10.4 43.2" stroke={C.line} strokeWidth="1.6" strokeLinecap="round" />
        <path d="M14.6 45.6 L10.4 43.2" stroke="#c99a5b" strokeWidth="0.8" strokeLinecap="round" />
        <circle cx="8.8" cy="42.4" r="1.9" stroke={C.cover} strokeWidth="0.9" fill="none" />
        <circle cx="15.4" cy="46.2" r="2.9" fill={C.skin} stroke={C.line} strokeWidth="1" />
        <g className={s.bubble}>
          <circle cx="8.8" cy="42.4" r="6" fill="rgba(127,156,201,0.16)" stroke={C.bubble} strokeWidth="0.7" />
          <path d="M5 40.2 Q6 37.8 8.4 37.4" stroke="#fff" strokeWidth="1" fill="none" strokeLinecap="round" />
        </g>
        <g className={s.pop} stroke={C.bubble} strokeWidth="0.8" strokeLinecap="round">
          <path d="M9.8 12.4 v-2 M9.8 24.4 v2 M3.8 18.4 h-2 M15.8 18.4 h2 M5.6 14.2 l-1.4 -1.4 M14.0 14.2 l1.4 -1.4 M5.6 22.6 l-1.4 1.4 M14.0 22.6 l1.4 1.4" />
        </g>
      </g>

      {/* music: chin on his hands, headphones on, notes */}
      <g className={`${s.scene} ${s.music}`}>
        <Arm from={[13, 47]} to={[18.4, 45.4]} />
        <Arm from={[39.4, 47]} to={[31.6, 45.4]} />
        <text className={s.note1} x="46" y="30" fontSize="8" fill={C.line}>
          ♪
        </text>
        <text className={s.note2} x="52" y="34" fontSize="7" fill={C.phones}>
          ♫
        </text>
      </g>

      {/* nap: head down on folded arms */}
      <g className={`${s.scene} ${s.nap}`}>
        <rect x="7.4" y="44.4" width="37" height="8" rx="4" fill={C.skin} stroke={C.line} strokeWidth="1" />
        <path d="M26 44.6 V52.2" stroke={C.skinShade} strokeWidth="0.8" />
        <text className={`${s.z} ${s.z1}`} x="42" y="20" fontSize="6" fill={C.line} fontFamily="serif" fontStyle="italic">
          z
        </text>
        <text className={`${s.z} ${s.z2}`} x="42" y="20" fontSize="7.5" fill={C.line} fontFamily="serif" fontStyle="italic">
          z
        </text>
        <text className={`${s.z} ${s.z3}`} x="42" y="20" fontSize="9" fill={C.line} fontFamily="serif" fontStyle="italic">
          z
        </text>
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------- fall and swing ------------------------------------------------------------- */

// The upright figure's viewBox, and where its raised hand (the web's end) sits in it.
const AW = 48;
const AH = 64;
const HAND = { x: 37.6, y: 4.4 };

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

  // The upright figure is a touch taller than the navbar spot.
  const H = Math.round(from.height * 1.12);
  const W = (H * AW) / AH;
  const hx = (W * HAND.x) / AW;
  const hy = (H * HAND.y) / AH;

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
    const reset = (...e: Element[]) => e.forEach((x) => x.getAnimations().forEach((a) => a.cancel()));
    const rad = (d: number) => (d * Math.PI) / 180;
    const deg = (r: number) => (r * 180) / Math.PI;
    const rot = (x: number, y: number, a: number) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];

    // Home: the middle of the navbar spot. Anchor: just under the navbar, toward where he falls.
    const S = { x: from.left + from.width / 2, y: from.top + from.height / 2 };
    const dir = S.x < innerWidth / 2 ? 1 : -1;
    const D = Math.min(Math.max(innerHeight * 0.4, 170), 340);
    const room = dir > 0 ? innerWidth - S.x - W : S.x - W;
    const dx = dir * Math.max(60, Math.min(D * 0.55, room - 20));
    const A = { x: S.x + dir * Math.min(Math.abs(dx) * 0.5, 96), y: from.bottom + 8 };

    // Free flight: the figure's centre (relative to the anchor) and its turn.
    const free = (cx: number, cy: number, turn: number) =>
      `translate(${cx - A.x - W / 2}px, ${cy - A.y - H / 2}px) rotate(${turn}deg)`;
    // On the web: the rig turns about the anchor, the hand hangs L below it.
    const at = (a: number) => `translate(${A.x}px, ${A.y}px) rotate(${a}deg)`;
    const hang = (L: number) => `translate(${-hx}px, ${L - hy}px)`;
    // Centre offset from the hand, in the figure's own frame.
    const c0 = [W / 2 - hx, H / 2 - hy];
    const centreOnWeb = (a: number, L: number) => {
      const [x, y] = rot(c0[0], c0[1] + L, rad(a));
      return { x: A.x + x, y: A.y + y };
    };

    (async () => {
      rigEl.style.transform = at(0);
      holderEl.style.transform = "none";
      bodyEl.style.transform = free(S.x, S.y, -90);

      // 1. Startled: he springs up out of the spot, then drops with gravity, arms flailing.
      const up = { x: S.x + dir * 4, y: S.y - 12 };
      await bodyEl.animate([{ transform: free(S.x, S.y, -90) }, { transform: free(up.x, up.y, -dir * 8) }], {
        duration: 260,
        easing: "cubic-bezier(.2,.9,.3,1.2)",
        fill: "forwards",
      }).finished;
      if (!live) return;
      const P = { x: S.x + dx, y: S.y + D };
      const fall = Array.from({ length: 9 }, (_, i) => {
        const t = i / 8;
        return {
          transform: free(up.x + (P.x - up.x) * t, up.y + (P.y - up.y) * t * t, -dir * 8 - dir * 200 * t * t),
        };
      });
      await bodyEl.animate(fall, { duration: 700, easing: "linear", fill: "forwards" }).finished;
      if (!live) return;

      // 2. Mask on mid-fall: the drop slows, he rights himself, aiming his hand at the anchor.
      onPhase("masked");
      const Pm = { x: P.x + dir * 8, y: P.y + 24 };
      const q = [Pm.x - A.x, Pm.y - A.y];
      const qLen = Math.hypot(q[0], q[1]);
      const L0 = Math.sqrt(Math.max(qLen * qLen - c0[0] * c0[0], 1)) - c0[1];
      const aWeb = deg(Math.atan2(q[1], q[0]) - Math.atan2(c0[1] + L0, c0[0]));
      const endTurn = aWeb - dir * 360;
      await Promise.all([
        bodyEl.animate([{ transform: fall[8].transform }, { transform: free(Pm.x, Pm.y, endTurn) }], {
          duration: 520,
          easing: "cubic-bezier(.15,.7,.3,1)",
          fill: "forwards",
        }).finished,
        maskEl.animate(
          [
            { transform: "scale(0.2)", opacity: 0 },
            { transform: "scale(1.25)", opacity: 1, offset: 0.55 },
            { transform: "scale(1)", opacity: 1 },
          ],
          { duration: 320, delay: 60, easing: "ease-out", fill: "forwards" },
        ).finished,
      ]);
      if (!live) return;

      // Same pose, now hung from the anchor.
      rigEl.style.transform = at(aWeb);
      holderEl.style.transform = hang(L0);
      bodyEl.style.transform = "none";
      maskEl.style.opacity = "1";
      maskEl.style.transform = "scale(1)";
      reset(bodyEl, maskEl);

      // 3. Thwip: the web shoots from his hand up to the anchor and sticks.
      onPhase("swinging");
      lineEl.style.height = `${L0 + hy * 0.4}px`;
      lineEl.style.transformOrigin = "50% 100%";
      await lineEl.animate([{ transform: "scaleY(0)" }, { transform: "scaleY(1)" }], {
        duration: 200,
        easing: "cubic-bezier(.2,.8,.3,1)",
        fill: "forwards",
      }).finished;
      if (!live) return;
      lineEl.style.transform = "scaleY(1)";
      lineEl.style.transformOrigin = "50% 0";
      reset(lineEl);
      splatEl.animate(
        [
          { transform: "scale(0)", opacity: 0 },
          { transform: "scale(1.3)", opacity: 1, offset: 0.6 },
          { transform: "scale(1)", opacity: 1 },
        ],
        { duration: 220, easing: "ease-out", fill: "forwards" },
      );
      await wait(90);
      if (!live) return;

      // 4. Swing: down through the bottom of the arc and up the far side, reeling the web in.
      const a1 = dir * 74;
      const L1 = Math.max(Math.min(L0 * 0.3, 80), 46);
      const swing = { duration: 980, easing: "cubic-bezier(.32,.05,.42,1)", fill: "forwards" as const };
      await Promise.all([
        rigEl.animate([{ transform: at(aWeb) }, { transform: at(a1) }], swing).finished,
        holderEl.animate([{ transform: hang(L0) }, { transform: hang(L1) }], swing).finished,
        lineEl.animate([{ transform: "scaleY(1)" }, { transform: `scaleY(${(L1 + hy * 0.4) / (L0 + hy * 0.4)})` }], swing)
          .finished,
      ]);
      if (!live) return;

      // 5. Let go: the web springs back to the anchor, he flips up and over into his spot.
      const R = centreOnWeb(a1, L1);
      rigEl.style.transform = at(0);
      holderEl.style.transform = "none";
      bodyEl.style.transform = free(R.x, R.y, a1);
      reset(rigEl, holderEl);
      lineEl.style.transform = `scaleY(${(L1 + hy * 0.4) / (L0 + hy * 0.4)})`;
      reset(lineEl);
      lineEl.animate([{ opacity: 1 }, { transform: "scaleY(0)", opacity: 0 }], {
        duration: 200,
        easing: "ease-in",
        fill: "forwards",
      });
      splatEl.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, delay: 200, fill: "forwards" });
      const hop = Array.from({ length: 11 }, (_, i) => {
        const t = i / 10;
        const e = 1 - (1 - t) * (1 - t); // easing out toward the spot
        return {
          transform: free(R.x + (S.x - R.x) * e, R.y + (S.y - R.y) * e - 26 * 4 * t * (1 - t), a1 + (dir * 360 - a1) * e),
        };
      });
      await bodyEl.animate(hop, { duration: 520, easing: "linear", fill: "forwards" }).finished;
      if (!live) return;

      // 6. Land with a squash, whip the mask off, and lie back down.
      onPhase("landing");
      const home = free(S.x, S.y, 0);
      bodyEl.style.transform = home;
      reset(bodyEl);
      await bodyEl.animate(
        [
          { transform: `${home} scale(1, 1)` },
          { transform: `${home} translateY(${H * 0.08}px) scale(1.16, .8)`, offset: 0.35 },
          { transform: `${home} scale(.95, 1.06)`, offset: 0.7 },
          { transform: `${home} scale(1, 1)` },
        ],
        { duration: 320, easing: "ease-out" },
      ).finished;
      if (!live) return;
      await maskEl.animate(
        [
          { transform: "translate(0, 0) rotate(0deg)", opacity: 1 },
          { transform: "translate(1px, -4px) rotate(-12deg)", opacity: 1, offset: 0.3 },
          { transform: `translate(${dir * 14}px, -22px) rotate(${dir * 70}deg)`, opacity: 0 },
        ],
        { duration: 560, easing: "cubic-bezier(.3,.6,.4,1)", fill: "forwards" },
      ).finished;
      if (!live) return;
      await wait(320);
      onPhase("settle");
      await Promise.all([
        bodyEl.animate([{ transform: home }, { transform: free(S.x, S.y + 3, -90) }], {
          duration: 300,
          easing: "ease-in",
          fill: "forwards",
        }).finished,
        rootEl.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, easing: "ease-in", fill: "forwards" }).finished,
      ]);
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
        <div ref={line} className={s.line}>
          <WebLine />
        </div>
        <div ref={splat} className={s.splat}>
          <WebSplat />
        </div>
        <div ref={holder} className={s.holder}>
          <div ref={body} className={s.body} style={{ width: W, height: H }}>
            <ActionPose maskRef={mask} />
          </div>
        </div>
      </div>
    </div>
  );
}

// Upright, for the fall and the swing. The raised hand at HAND is where the web attaches.
function ActionPose({ maskRef }: { maskRef: React.Ref<SVGGElement> }) {
  const limb = (d: string, color: string, w: number) => (
    <>
      <path d={d} stroke={C.line} strokeWidth={w + 2} strokeLinecap="round" fill="none" />
      <path d={d} stroke={color} strokeWidth={w} strokeLinecap="round" fill="none" />
    </>
  );
  return (
    <svg viewBox={`0 0 ${AW} ${AH}`} className={s.svg} focusable="false">
      <g className={s.aLegL}>
        {limb("M19.4 50 L17.4 58.6", C.jeansFar, 5.4)}
        <ellipse cx="16.6" cy="60.4" rx="4" ry="2.6" fill={C.shoe} stroke={C.line} strokeWidth="1" />
      </g>
      <g className={s.aLegR}>
        {limb("M27 50 L29.6 58.6", C.jeans, 5.4)}
        <ellipse cx="30.6" cy="60.4" rx="4" ry="2.6" fill={C.shoe} stroke={C.line} strokeWidth="1" />
      </g>
      <g className={s.aArmB}>
        {limb("M15.6 41.4 Q10 39.6 6.4 34", C.skin, 3.4)}
        <circle cx="6" cy="33.2" r="2.7" fill={C.skin} stroke={C.line} strokeWidth="1" />
      </g>
      <rect x="13.4" y="37.4" width="20.4" height="15" rx="6" fill={C.tee} stroke={C.line} strokeWidth="1" />
      <path d="M20 38.4 Q23.6 41 27.2 38.4" stroke={C.teeHi} strokeWidth="0.9" fill="none" strokeLinecap="round" />
      <g className={s.aArmA}>
        {limb("M31.6 40.6 Q38.4 26 37.6 6.6", C.skin, 3.6)}
        <rect x="35.2" y="11" width="5" height="2.6" rx="1" fill={C.watch} stroke={C.line} strokeWidth="0.7" transform="rotate(-6 37.7 12.3)" />
        <circle cx={HAND.x} cy={HAND.y} r="3" fill={C.skin} stroke={C.line} strokeWidth="1" />
      </g>
      <text className={s.bang} x="4" y="12" fontSize="11" fontWeight="700" fill={C.cover} fontFamily="sans-serif">
        !
      </text>

      {/* the shared head, scaled down onto this body */}
      <g transform="translate(22.4 21.6) scale(0.86) translate(-25 -29.6)">
        <Ears />
        <Face />
        <Hair />
        <g className={s.aCalm}>
          <Brows />
          <OpenEyes />
        </g>
        <g className={s.aScared}>
          <g stroke={C.hair} strokeWidth="2" strokeLinecap="round">
            <path d="M15 23 L21.4 21.8" />
            <path d="M28.6 21.8 L35 23" />
          </g>
          <circle cx="18.6" cy="30" r="3.3" fill="#fff" stroke={C.line} strokeWidth="1" />
          <circle cx="31.4" cy="30" r="3.3" fill="#fff" stroke={C.line} strokeWidth="1" />
          <circle cx="18.6" cy="30.4" r="1.4" fill={C.line} />
          <circle cx="31.4" cy="30.4" r="1.4" fill={C.line} />
          <ellipse cx="25" cy="39.2" rx="2" ry="2.5" fill={C.mouth} stroke={C.line} strokeWidth="0.7" />
        </g>
        <path className={s.aSmile} d="M21.6 38 Q25 42 28.4 38" stroke={C.line} strokeWidth="1.2" fill={C.mouth} strokeLinejoin="round" />
        <g className={s.aBlush} fill={C.blush} opacity="0.35">
          <ellipse cx="14.4" cy="36" rx="2.6" ry="1.6" />
          <ellipse cx="35.6" cy="36" rx="2.6" ry="1.6" />
        </g>

        {/* An original mask: red, a web pattern, big white lenses. His quiff sticks out the top. */}
        <g ref={maskRef} className={s.mask}>
          <ellipse cx="25" cy="28.4" rx="17.6" ry="17" fill={C.maskRed} stroke={C.line} strokeWidth="1" />
          <g stroke={C.maskWeb} strokeWidth="0.55" fill="none" opacity="0.9">
            <path d="M25 31 V11.4 M25 31 L12.2 16.6 M25 31 L37.8 16.6 M25 31 L8.2 27.4 M25 31 L41.8 27.4 M25 31 L11.4 41 M25 31 L38.6 41 M25 31 V45.4" />
            <path d="M17.6 21.4 Q25 18.4 32.4 21.4 M12.8 25.4 Q25 18.2 37.2 25.4 M14.4 37.6 Q25 43 35.6 37.6 M18.8 35.4 Q25 38.4 31.2 35.4" />
          </g>
          <path d="M11.8 26.8 Q17 22.2 22.6 28.6 Q17.6 33.4 11.8 26.8Z" fill="#fff" stroke={C.line} strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M38.2 26.8 Q33 22.2 27.4 28.6 Q32.4 33.4 38.2 26.8Z" fill="#fff" stroke={C.line} strokeWidth="1.5" strokeLinejoin="round" />
          <path
            d="M13.6 12 C11.6 9 13.6 5.2 19.4 3.2 C25.4 1.2 33.6 2.4 38 7 C39.2 8.4 40 10 40.4 11.6 C32 9.6 22 9.8 13.6 12Z"
            fill={C.hair}
            stroke={C.line}
            strokeWidth="1"
            strokeLinejoin="round"
          />
        </g>
      </g>
    </svg>
  );
}

// The web line: a fine white strand with a second, looser fibre twisting around it.
function WebLine() {
  return (
    <svg viewBox="0 0 8 100" preserveAspectRatio="none" width="100%" height="100%" focusable="false">
      <path d="M4 0 V100" stroke="rgba(29,25,22,0.4)" strokeWidth="3" vectorEffect="non-scaling-stroke" />
      <path d="M4 0 V100" stroke="#fff" strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
      <path
        d="M4 0 C6.4 6 1.6 12 4 18 S6.4 30 4 36 S1.6 48 4 54 S6.4 66 4 72 S1.6 84 4 90 S5.6 97 4 100"
        stroke="rgba(255,255,255,0.85)"
        strokeWidth="0.8"
        fill="none"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

// Where the web sticks: spokes and two rings of silk.
function WebSplat() {
  const spokes = [0, 45, 90, 135, 180, 225, 270, 315];
  const pt = (r: number, a: number) =>
    `${(10 + r * Math.cos((a * Math.PI) / 180)).toFixed(2)} ${(10 + r * Math.sin((a * Math.PI) / 180)).toFixed(2)}`;
  const ring = (r: number) => spokes.map((a, i) => `${i ? "L" : "M"}${pt(r, a)}`).join(" ") + "Z";
  const d = spokes.map((a) => `M10 10 L${pt(9, a)}`).join(" ");
  const all = `${d} ${ring(3.6)} ${ring(6.6)}`;
  return (
    <svg viewBox="0 0 20 20" width="100%" height="100%" focusable="false">
      <path d={all} stroke="rgba(29,25,22,0.45)" strokeWidth="1.5" fill="none" strokeLinejoin="round" />
      <path d={all} stroke="#fff" strokeWidth="0.8" fill="none" strokeLinejoin="round" />
      <circle cx="10" cy="10" r="1.5" fill="#fff" stroke="rgba(29,25,22,0.45)" strokeWidth="0.5" />
    </svg>
  );
}
