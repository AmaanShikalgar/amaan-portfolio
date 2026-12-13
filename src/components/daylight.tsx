"use client";

import { useEffect, useRef, useState } from "react";
import { hourOverride, indiaHour, phaseAt, type Phase } from "@/lib/daylight";

// The light over the page for each phase (the paper tint itself is in globals.css). Multiplied over
// the page, so it only ever warms or shades: text keeps at least 4.5:1 contrast everywhere.
const LIGHT: Record<Phase, string> = {
  day: "none",
  dawn: "radial-gradient(ellipse 80% 70% at 88% -8%, rgba(255,186,150,0.32), transparent 70%)",
  golden: "linear-gradient(100deg, rgba(255,176,92,0.24) 0%, rgba(255,196,120,0.1) 45%, transparent 75%)",
  dusk: "radial-gradient(ellipse 120% 90% at 50% 40%, transparent 50%, rgba(92,72,120,0.2) 100%), linear-gradient(180deg, rgba(150,110,170,0.12), transparent 50%)",
  // A desk lamp: clear and warm around the cursor, dim further away.
  night:
    "radial-gradient(circle 300px at var(--lamp-x) var(--lamp-y), rgba(255,214,150,0.2), transparent 100%), radial-gradient(circle at var(--lamp-x) var(--lamp-y), transparent 0, transparent 200px, rgba(38,32,52,0.2) 620px)",
};

const NOTE: Record<Phase, string | null> = {
  day: null,
  dawn: "Sunrise in Pune. The page is lit to match.",
  golden: "Golden hour in Pune. The page is lit to match.",
  dusk: "Dusk in Pune. The page is lit to match.",
  night: "Night in Pune, so the lamp's on.",
};

function currentPhase(): Phase {
  return phaseAt(hourOverride(location.search) ?? indiaHour());
}

export function Daylight() {
  const [phase, setPhase] = useState<Phase | null>(null);
  const [time, setTime] = useState("");
  const [note, setNote] = useState(false);
  const [touch, setTouch] = useState(false);
  const layer = useRef<HTMLDivElement>(null);

  // Keep the phase current: check once a minute.
  useEffect(() => {
    const fmt = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit" });
    const tick = () => {
      const p = currentPhase();
      document.documentElement.setAttribute("data-phase", p);
      setPhase(p);
      setTime(fmt.format(new Date()));
    };
    tick();
    setTouch(matchMedia("(hover: none)").matches);
    const id = setInterval(tick, 60_000);
    return () => clearInterval(id);
  }, []);

  // At night the lamp follows the cursor (or the last tap), easing after it.
  useEffect(() => {
    const root = layer.current;
    if (phase !== "night" || !root) return;
    const target = { x: innerWidth * 0.5, y: innerHeight * 0.4 };
    const at = { ...target };
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    const draw = () => {
      at.x += (target.x - at.x) * (still ? 1 : 0.14);
      at.y += (target.y - at.y) * (still ? 1 : 0.14);
      root.style.setProperty("--lamp-x", `${at.x.toFixed(1)}px`);
      root.style.setProperty("--lamp-y", `${at.y.toFixed(1)}px`);
      raf = Math.abs(target.x - at.x) + Math.abs(target.y - at.y) > 0.5 ? requestAnimationFrame(draw) : 0;
    };
    const move = (e: PointerEvent) => {
      target.x = e.clientX;
      target.y = e.clientY;
      if (!raf) raf = requestAnimationFrame(draw);
    };
    draw();
    addEventListener("pointermove", move, { passive: true });
    addEventListener("pointerdown", move, { passive: true });
    return () => {
      removeEventListener("pointermove", move);
      removeEventListener("pointerdown", move);
      cancelAnimationFrame(raf);
    };
  }, [phase]);

  // Say once per visit what's going on, so the tint reads as a feature and not a glitch.
  useEffect(() => {
    if (!phase || !NOTE[phase] || sessionStorage.getItem("daylight-note")) return;
    sessionStorage.setItem("daylight-note", "1");
    const show = setTimeout(() => setNote(true), 1800);
    const hide = setTimeout(() => setNote(false), 9000);
    return () => {
      clearTimeout(show);
      clearTimeout(hide);
    };
  }, [phase]);

  if (!phase || phase === "day") return null;

  return (
    <>
      <div
        ref={layer}
        aria-hidden
        className="daylight pointer-events-none fixed inset-0 z-[90] mix-blend-multiply transition-opacity duration-1000"
        style={{ background: LIGHT[phase] }}
      />
      <div
        role="status"
        className={`no-print fixed bottom-4 left-4 z-[95] max-w-[calc(100vw-2rem)] rounded-full bg-ink px-4 py-2 text-[13px] text-paper shadow-xl transition duration-500 ${
          note ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-3 opacity-0"
        }`}
      >
        <span aria-hidden className="mr-2">
          {phase === "night" ? "☾" : phase === "dusk" ? "◐" : "☀"}
        </span>
        {time && <span className="font-mono text-[11px] text-paper/60">{time} · </span>}
        {NOTE[phase]}
        {phase === "night" && <span className="text-paper/60"> It follows your {touch ? "finger" : "cursor"}.</span>}
      </div>
    </>
  );
}
