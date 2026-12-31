"use client";

import { useEffect, useRef } from "react";
import { HeroMascot, REACT_EVENT } from "./hero-mascot";

// The first screen after the scroll opening: a desk you can mess with. Photos, taped labels and number notes
// can be picked up and swing as they move; the name can be stretched by its corners. Everything springs home
// when let go. The layout is drawn on a fixed-size stage that is scaled to fit the screen.

const STAGE = { wide: [1400, 880], phone: [390, 760] } as const;
const PHONE = 768;

type Place = [x: number, y: number, rotate: number, scale?: number] | null;
type Props = { d: Place; p: Place; demo?: string; edge?: -1 | 1; className?: string; style?: React.CSSProperties; children: React.ReactNode };

function Item({ d, p, demo, edge, className = "", style, children }: Props) {
  return (
    <div data-item data-demo={demo} data-edge={edge} data-d={JSON.stringify(d)} data-p={JSON.stringify(p)} className={`desk-item ${className}`} style={style}>
      {children}
    </div>
  );
}

// Paper that bends up along a crease at whichever end you touch. Each half is the same content, clipped.
function Fold({ children, className }: { children: React.ReactNode; className: string }) {
  return (
    <div className="desk-fold">
      <div className={`desk-half desk-left ${className}`}>{children}</div>
      <div aria-hidden className={`desk-half desk-right ${className}`}>
        {children}
      </div>
    </div>
  );
}

function Photo({ src, alt, caption, width, tape, tilt = -3, ratio = "5 / 4", at = "50% 50%", ...place }: {
  src: string; alt: string; caption: string; width: number; tape: string; tilt?: number; ratio?: string; at?: string; demo?: string; edge?: -1 | 1; d: Place; p: Place;
}) {
  return (
    <Item {...place} className="desk-photo" style={{ width, "--tape": tape, "--tilt": `${tilt}deg` } as React.CSSProperties}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} draggable={false} decoding="async" style={{ aspectRatio: ratio, objectPosition: at }} />
      <p>{caption}</p>
    </Item>
  );
}

const LETTERS: Record<string, string[]> = {
  A: [".###.", "##.##", "##.##", "#####", "##.##", "##.##", "##.##"],
  M: ["##...##", "###.###", "#######", "##.#.##", "##...##", "##...##", "##...##"],
  N: ["##..##", "###.##", "######", "##.###", "##..##", "##..##", "##..##"],
};
const blocks: [number, number][] = [];
let cursor = 1.2;
for (const ch of "AMAAN") {
  LETTERS[ch].forEach((row, y) => [...row].forEach((c, x) => c === "#" && blocks.push([cursor + x, y + 0.55])));
  cursor += LETTERS[ch][0].length + 1;
}
const NAME_W = cursor + 0.2;

// The sticker: </> in pixels.
const CODE = ["...#....#.#...", "..#.....#..#..", ".#.....#....#.", "#......#.....#", ".#....#.....#.", "..#...#....#..", "...#..#...#..."];

const HANDLES = [
  [0, 0, "nwse-resize"],
  [1, 0, "nesw-resize"],
  [0, 0.5, "ew-resize"],
  [1, 0.5, "ew-resize"],
  [0, 1, "nesw-resize"],
  [1, 1, "nwse-resize"],
] as const;

const ARROWS: { d: [number, number]; path: string }[] = [
  { d: [438, 170], path: "M2 2c18 2 30 12 36 32M28 25l10 10 5-13" },
  { d: [904, 176], path: "M44 2C26 4 13 14 8 34M1 23l6 12 11-9" },
  { d: [446, 268], path: "M2 40C20 38 34 26 42 6M29 12L43 4l4 15" },
];

export function Desk() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const box = root.current!;
    const stage = box.querySelector<HTMLElement>("[data-stage]")!;
    const name = box.querySelector<HTMLElement>("[data-name]")!;
    const size = box.querySelector<HTMLElement>("[data-size]")!;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const abort = new AbortController();
    const { signal } = abort;

    let scale = 1;
    let base = 128;
    let top = 10;
    // One moving thing: where it lives (home), where it is, and its spring.
    type Body = { el: HTMLElement; hx: number; hy: number; hr: number; s: number; x: number; y: number; r: number; vx: number; vy: number; vr: number; held: boolean; lean: number };
    const bodies: Body[] = [...box.querySelectorAll<HTMLElement>("[data-item], [data-name]")].map((el) => ({
      el, hx: 0, hy: 0, hr: 0, s: 1, x: 0, y: 0, r: 0, vx: 0, vy: 0, vr: 0, held: false, lean: 0,
    }));
    const nameBody = bodies.find((b) => b.el === name)!;
    let zoom = 1;
    let zoomV = 0;
    // Pulling a side handle only makes the name wider.
    let wide = 1;
    let wideV = 0;
    let nameW = 420;
    let nameH = 0;
    let phone = false;
    let stretching = false;
    // While stretching, the opposite corner stays put: offset of the name's top left from its home.
    let pin = { cx: 1, cy: 1 };

    const place = (b: Body) => {
      const z = b === nameBody ? zoom : b.s;
      let { x, y } = b;
      if (b === nameBody) {
        x += (1 - pin.cx) * nameW * (1 - wide * zoom);
        y += (1 - pin.cy) * nameH * (1 - zoom);
      }
      b.el.style.transform = `translate(${x}px, ${y}px) rotate(${b.r}deg) scale(${z})`;
    };
    let [sizedZoom, sizedWide, sizedBase] = [0, 0, 0];
    const showSize = () => {
      if (zoom === sizedZoom && wide === sizedWide && base === sizedBase) return;
      [sizedZoom, sizedWide, sizedBase] = [zoom, wide, base];
      name.style.setProperty("--zoom", String(zoom));
      name.style.width = wide === 1 ? "" : `${nameW * wide}px`;
      name.toggleAttribute("data-stretched", zoom !== 1 || wide !== 1);
      size.textContent = `font-size: ${Math.round(base * zoom)}px`;
    };

    const layout = () => {
      phone = box.clientWidth < PHONE;
      const [w, h] = STAGE[phone ? "phone" : "wide"];
      scale = Math.min(box.clientWidth / w, box.clientHeight / h, phone ? 9 : 1.3);
      box.toggleAttribute("data-phone", phone);
      // Screens wider than the stage: the photos move out towards the edges to use the room.
      const spread = phone ? 0 : Math.min(190, Math.max(0, (box.clientWidth / scale - w) / 2)) * 0.8;
      stage.style.setProperty("--spread", `${spread}px`);
      name.style.width = "";
      sizedZoom = 0;
      nameW = name.offsetWidth;
      nameH = name.offsetHeight; // kept, as reading it while things move makes the page lay itself out every frame
      stage.style.width = `${w}px`;
      stage.style.height = `${h}px`;
      stage.style.transform = `scale(${scale}) translate(-50%, -50%)`;
      base = phone ? 92 : 128;
      for (const b of bodies) {
        const at = JSON.parse((phone ? b.el.dataset.p : b.el.dataset.d) ?? "null") as Place;
        b.el.hidden = !at;
        if (!at) continue;
        b.s = at[3] ?? 1;
        // Places are top-left corners, but things shrink about their middle.
        b.hx = at[0] + Number(b.el.dataset.edge ?? 0) * spread - (b.el.offsetWidth * (1 - b.s)) / 2;
        b.hy = at[1] - (b.el.offsetHeight * (1 - b.s)) / 2;
        b.hr = at[2];
        Object.assign(b, { x: b.hx, y: b.hy, r: b.hr, vx: 0, vy: 0, vr: 0 });
        place(b);
      }
      showSize();
      box.setAttribute("data-ready", "");
    };

    let running = false;
    let last = 0;
    const tick = (now: number) => {
      // Fixed small steps, so the springs feel the same on 60 and 144 Hz screens.
      let dt = Math.min(48, now - last);
      last = now;
      let busy = false;
      for (; dt > 0; dt -= 8) {
        for (const b of bodies) {
          if (b.held) {
            b.lean *= 0.94;
            b.vr = (b.vr + (Math.max(-16, Math.min(16, b.lean)) - b.r) * 0.05) * 0.8;
            b.r += b.vr;
            busy = true;
            continue;
          }
          b.vx = (b.vx + (b.hx - b.x) * 0.018) * 0.88;
          b.vy = (b.vy + (b.hy - b.y) * 0.018) * 0.88;
          b.vr = (b.vr + (b.hr - b.r) * 0.03) * 0.88;
          b.x += b.vx;
          b.y += b.vy;
          b.r += b.vr;
        }
        if (!stretching) {
          zoomV = (zoomV + (1 - zoom) * 0.02) * 0.88;
          zoom += zoomV;
          wideV = (wideV + (1 - wide) * 0.02) * 0.88;
          wide += wideV;
        }
      }
      for (const b of bodies) {
        if (b.held) { place(b); continue; }
        const off = Math.abs(b.hx - b.x) + Math.abs(b.hy - b.y) + Math.abs(b.hr - b.r) + Math.abs(b.vx) + Math.abs(b.vy) + Math.abs(b.vr);
        if (off < 0.05) Object.assign(b, { x: b.hx, y: b.hy, r: b.hr, vx: 0, vy: 0, vr: 0 });
        else busy = true;
        place(b);
      }
      if (stretching || Math.abs(1 - zoom) + Math.abs(zoomV) + Math.abs(1 - wide) + Math.abs(wideV) > 0.0008) busy = true;
      else [zoom, zoomV, wide, wideV] = [1, 0, 1, 0];
      place(nameBody);
      showSize();
      if (busy) requestAnimationFrame(tick);
      else running = false;
    };
    const wake = () => {
      if (running) return;
      running = true;
      last = performance.now();
      requestAnimationFrame(tick);
    };

    const drag = (el: HTMLElement, start: () => void, move: (dx: number, dy: number) => void, end: () => void, skip?: string) => {
      el.addEventListener("pointerdown", (e) => {
        if (e.button || (skip && (e.target as Element).closest(skip))) return;
        e.stopPropagation();
        const id = e.pointerId;
        el.setPointerCapture(id);
        let [px, py] = [e.clientX, e.clientY];
        const session = new AbortController();
        const opts = { signal: AbortSignal.any([session.signal, signal]) };
        start();
        wake();
        el.addEventListener("pointermove", (m) => {
          if (m.pointerId !== id) return;
          move((m.clientX - px) / scale, (m.clientY - py) / scale);
          [px, py] = [m.clientX, m.clientY];
        }, opts);
        const stop = (u: PointerEvent) => {
          if (u.pointerId !== id) return;
          session.abort();
          end();
          wake();
        };
        el.addEventListener("pointerup", stop, opts);
        el.addEventListener("pointercancel", stop, opts);
      }, { signal });
    };

    const grab = (b: Body) => {
      b.held = true;
      b.lean = 0;
      b.vx = b.vy = 0;
      b.el.style.zIndex = String(++top);
      b.el.setAttribute("data-held", "");
    };
    const shift = (b: Body, dx: number, dy: number) => {
      b.x += dx;
      b.y += dy;
      b.lean += calm ? 0 : dx * 0.5;
    };
    const drop = (b: Body) => {
      b.held = false;
      b.el.removeAttribute("data-held");
      if (calm) Object.assign(b, { x: b.hx, y: b.hy, r: b.hr, vr: 0 });
    };
    const stretch = (dx: number, dy: number) => {
      const grow = ((pin.cx ? dx : -dx) / name.offsetWidth + (pin.cy ? dy : -dy) / name.offsetHeight) / 2;
      zoom = Math.max(0.4, Math.min(2.1, zoom + grow));
      window.dispatchEvent(new CustomEvent(REACT_EVENT, { detail: zoom > 1.25 ? "starstruck" : zoom < 0.75 ? "surprised" : "sparkle" }));
    };

    const widen = (dx: number) => {
      wide = Math.max(0.6, Math.min(1.7, wide + (pin.cx ? dx : -dx) / nameW));
      window.dispatchEvent(new CustomEvent(REACT_EVENT, { detail: "surprised" }));
    };

    for (const b of bodies) {
      drag(b.el, () => grab(b), (dx, dy) => shift(b, dx, dy), () => drop(b), "button, [data-corner]");
      // Fold whichever end is being touched.
      const fold = (e: PointerEvent) => {
        const r = b.el.getBoundingClientRect();
        b.el.setAttribute("data-fold", e.clientX < r.left + r.width / 2 ? "left" : "right");
      };
      const flat = () => b.el.removeAttribute("data-fold");
      b.el.addEventListener("pointerenter", fold, { signal });
      b.el.addEventListener("pointerdown", fold, { signal });
      b.el.addEventListener("pointerleave", flat, { signal });
      b.el.addEventListener("pointercancel", flat, { signal });
    }

    for (const corner of box.querySelectorAll<HTMLElement>("[data-corner]")) {
      const [cx, cy] = corner.dataset.corner!.split(",").map(Number);
      drag(
        corner,
        () => {
          pin = { cx, cy };
          stretching = true;
          zoomV = wideV = 0;
          name.style.zIndex = String(++top);
        },
        cy === 0.5 ? widen : stretch,
        () => {
          stretching = false;
          if (calm) [zoom, wide] = [1, 1];
        },
      );
    }

    // Until someone touches the desk it shows what it can do, one thing at a time, while it is on screen.
    let auto = !calm;
    let onScreen = false;
    let letGo: (() => void) | null = null; // undoes whatever the demo is holding
    const takeOver = () => {
      if (!auto) return;
      auto = false;
      letGo?.();
      wake();
    };
    const demo = async () => {
      const stopped = new Error("demo stopped");
      const pause = async (ms: number) => {
        await new Promise((r) => setTimeout(r, ms));
        if (!auto) throw stopped;
      };
      const glide = async (dx: number, dy: number, ms: number, move: (dx: number, dy: number) => void) => {
        const t0 = performance.now();
        let done = 0;
        while (done < 1) {
          await new Promise(requestAnimationFrame);
          if (!auto) throw stopped;
          const k = Math.min(1, (performance.now() - t0) / ms);
          const eased = k * k * (3 - 2 * k);
          move(dx * (eased - done), dy * (eased - done));
          done = eased;
        }
      };
      const hold = async (undo: () => void, act: () => Promise<void>) => {
        letGo = undo;
        wake();
        await act();
        letGo = null;
        undo();
        wake();
      };
      const find = (key: string) => bodies.find((b) => b.el.dataset.demo === key && !b.el.hidden);
      // Phones have less room to sweep through.
      const reach = () => (phone ? 0.3 : 1);
      // Pick something up, carry it, hold it there a moment, let go.
      const carry = async (key: string, dx: number, dy: number, ms: number, rest = 220) => {
        const b = find(key);
        if (!b) return;
        grab(b);
        await hold(() => drop(b), async () => {
          await glide(dx * 0.35 * reach(), dy * 1.2 * reach(), ms * 0.45, (x, y) => shift(b, x, y));
          await glide(dx * 0.65 * reach(), dy * -0.2 * reach(), ms * 0.55, (x, y) => shift(b, x, y));
          await pause(rest);
        });
        await pause(620);
      };
      // Fold several things in a quick ripple.
      const ripple = async (keys: [string, "left" | "right"][]) => {
        const them = keys.flatMap(([key, side]) => {
          const b = find(key);
          return b ? [{ el: b.el, side }] : [];
        });
        await hold(() => them.forEach(({ el }) => el.removeAttribute("data-fold")), async () => {
          for (const { el, side } of them) {
            el.setAttribute("data-fold", side);
            await pause(150);
          }
          await pause(330);
          for (const { el } of them) {
            el.removeAttribute("data-fold");
            await pause(130);
          }
        });
        await pause(420);
      };
      const pull = async (cx: number, cy: number, dx: number, dy: number, ms: number) => {
        const handle = name.querySelector(`[data-corner="${cx},${cy}"]`);
        pin = { cx, cy };
        stretching = true;
        zoomV = wideV = 0;
        handle?.setAttribute("data-active", "");
        await hold(
          () => {
            stretching = false;
            handle?.removeAttribute("data-active");
          },
          async () => {
            await glide(dx * nameW * reach(), dy * name.offsetHeight * reach(), ms, cy === 0.5 ? widen : stretch);
            await pause(160);
          },
        );
        await pause(820);
      };
      const wiggle = async (key: string) => {
        const b = find(key);
        if (!b) return;
        b.vr = 4.2;
        wake();
        await pause(650);
      };
      const landed = () => {
        const html = document.documentElement;
        return onScreen && !document.hidden && (!html.hasAttribute("data-hero") || html.hasAttribute("data-hero-open"));
      };

      for (;;) {
        do await pause(500);
        while (!landed());
        await carry("n2", 62, -58, 620);
        await pull(0, 0.5, -0.24, 0, 480);
        await carry("me", -212, 74, 900, 320);
        await pull(1, 1, 0.36, 0.36, 760);
        await ripple([["api", "right"], ["ai", "right"], ["role", "right"], ["place", "right"]]);
        await wiggle("code");
        await carry("bash", 176, -52, 820, 260);
        await ripple([["n1", "right"], ["n2", "right"], ["n3", "right"]]);
        await carry("pune", -150, -46, 820, 260);
        await carry("code", 46, -70, 480, 120);
      }
    };
    // Capture: this runs before the item's own handlers, so the visitor starts from a clean desk.
    const touched = (e: PointerEvent) => {
      if ((e.target as Element).closest("[data-item], [data-name]")) takeOver();
    };
    box.addEventListener("pointerover", touched, { signal, capture: true });
    box.addEventListener("pointerdown", touched, { signal, capture: true });
    signal.addEventListener("abort", () => { auto = false; });
    const seen = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; }, { threshold: 0.6 });
    seen.observe(box);
    if (auto) demo().catch(() => {}); // ends by throwing once someone takes over

    layout();
    const watch = new ResizeObserver(layout);
    watch.observe(box);
    return () => {
      abort.abort();
      watch.disconnect();
      seen.disconnect();
    };
  }, []);

  return (
    <div ref={root} className="desk no-print ml-[calc(50%-50vw)] w-screen">
      <div data-stage className="desk-stage">
        <p className="desk-hand desk-hi">hi, I&apos;m</p>

        {ARROWS.map((a) => (
          <svg key={a.path} aria-hidden viewBox="0 0 48 44" className="desk-arrow" style={{ left: a.d[0], top: a.d[1] }}>
            <path d={a.path} />
          </svg>
        ))}

        <Photo src="/desk/bash.webp" alt="Bash, a ticketing site, on its home page" caption="Bash, live now" demo="bash" edge={-1} width={236} tape="var(--pink)" ratio="1.5" d={[54, 372, -5]} p={[14, 88, -5, 0.47]} />
        <Photo src="/desk/me.webp" alt="Amaan Shikalgar sitting on a rock ledge outside old rock-cut caves, looking away" caption="that's me" demo="me" edge={1} width={204} tape="var(--sky)" tilt={4} ratio="1.08" d={[1092, 104, 5]} p={[274, 80, 5, 0.48]} />
        <Photo src="/desk/pune.webp" alt="Ink drawing of an old Pune street under an orange sun" caption="where this gets built" demo="pune" edge={1} width={204} tape="var(--sun)" tilt={3} ratio="1.08" at="50% 100%" d={[1032, 506, -4]} p={[272, 602, -4, 0.48]} />

        <Item demo="api" d={[398, 132, -3]} p={null}><Fold className="desk-label desk-pixel bg-[var(--mint)]">APIs + databases</Fold></Item>
        <Item demo="ai" d={[908, 138, 3]} p={null}><Fold className="desk-label desk-pixel bg-[var(--sun)]">AI search + RAG</Fold></Item>
        <Item demo="role" d={[272, 318, -4]} p={[24, 322, -4, 0.85]}><Fold className="desk-label desk-hand bg-[var(--sun)]">full-stack developer</Fold></Item>
        <Item demo="place" d={[932, 316, 4]} p={[268, 320, 4, 0.85]}><Fold className="desk-label desk-hand bg-[var(--mint)]">Pune, India</Fold></Item>

        <Item demo="n1" d={[458, 704, -3]} p={[16, 604, -3, 0.85]}><Fold className="desk-note bg-[var(--sky)]"><b>95%</b><span>right passage found, up from 74%</span></Fold></Item>
        <Item demo="n2" d={[630, 722, 2]} p={[142, 624, 2, 0.85]}><Fold className="desk-note bg-[var(--sun)]"><b>88 s</b><span>to let in 1,000 guests in a load test</span></Fold></Item>
        <Item demo="n3" d={[802, 702, -2]} p={null}><Fold className="desk-note bg-[var(--pink)]"><b>346</b><span>tests run on every pull request</span></Fold></Item>

        <Item demo="code" edge={-1} d={[318, 632, -8]} p={null}>
          <svg viewBox="0 0 20 15" width={76} height={58} shapeRendering="crispEdges" role="img" aria-label="Code sticker" className="block">
            <path d="M1 0h18v1h1v13h-1v1H1v-1H0V1h1z" fill="var(--signal)" />
            {CODE.flatMap((row, y) => [...row].map((c, x) => c === "#" && <rect key={`${x}-${y}`} x={x + 3} y={y + 4} width={1.04} height={1.04} fill="#fff" />))}
          </svg>
        </Item>
        <p className="desk-hand desk-hint">go on, move things</p>
        <svg aria-hidden viewBox="0 0 48 44" className="desk-arrow desk-hint-arrow"><path d="M4 42C16 40 26 30 30 10M20 18L31 8l8 12" /></svg>

        <div data-name data-d="[490,216,0]" data-p="[39,214,0]" className="desk-name">
          <svg role="img" aria-label="Amaan" viewBox={`0 0 ${NAME_W} 8.1`} preserveAspectRatio="none" shapeRendering="crispEdges">
            {blocks.map(([x, y]) => <rect key={`${x}-${y}`} x={x} y={y} width={1.02} height={1.02} />)}
          </svg>
          <div className="desk-mascot"><HeroMascot /></div>
          {HANDLES.map(([x, y, cursor]) => (
            <i key={`${x},${y}`} data-corner={`${x},${y}`} style={{ left: `${x * 100}%`, top: `${y * 100}%`, cursor }} />
          ))}
          <span data-size className="desk-size">font-size: 128px</span>
        </div>

        <div className="desk-copy">
          {/* The name above is drawn, not typed, so the heading says it for screen readers and search. */}
          <h1><span className="sr-only">Amaan Shikalgar. </span>I build web apps end to end, and the tools that make them useful.</h1>
          <a href="#work" className="desk-button">
            <span>See the work</span>
            <svg aria-hidden viewBox="0 0 9 9" shapeRendering="crispEdges"><path d="M4 0h1v6h1V5h1V4h1v2H7v1H6v1H5v1H4V8H3V7H2V6H1V4h1v1h1v1h1z" /></svg>
          </a>
        </div>
      </div>
    </div>
  );
}
