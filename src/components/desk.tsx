"use client";

import { useEffect, useRef } from "react";
import { HeroMascot, REACT_EVENT } from "./hero-mascot";

// The first screen after the scroll opening: a desk you can mess with. Photos, taped labels and number notes
// can be picked up and swing as they move; the name can be stretched by its corners. Everything springs home
// when let go. The layout is drawn on a fixed-size stage that is scaled to fit the screen.

const STAGE = { wide: [1400, 880], phone: [390, 760] } as const;
const PHONE = 768;

type Place = [x: number, y: number, rotate: number, scale?: number] | null;
type Props = { d: Place; p: Place; demo?: string; className?: string; style?: React.CSSProperties; children: React.ReactNode };

function Item({ d, p, demo, className = "", style, children }: Props) {
  return (
    <div data-item data-demo={demo} data-d={JSON.stringify(d)} data-p={JSON.stringify(p)} className={`desk-item ${className}`} style={style}>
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
  src: string; alt: string; caption: string; width: number; tape: string; tilt?: number; ratio?: string; at?: string; demo?: string; d: Place; p: Place;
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
    let stretching = false;
    // While stretching, the opposite corner stays put: offset of the name's top left from its home.
    let pin = { cx: 1, cy: 1 };

    const place = (b: Body) => {
      const z = b === nameBody ? zoom : b.s;
      let { x, y } = b;
      if (b === nameBody) {
        x += (1 - pin.cx) * name.offsetWidth * (1 - zoom);
        y += (1 - pin.cy) * name.offsetHeight * (1 - zoom);
      }
      b.el.style.transform = `translate(${x}px, ${y}px) rotate(${b.r}deg) scale(${z})`;
    };
    const showSize = () => {
      name.style.setProperty("--zoom", String(zoom));
      name.toggleAttribute("data-stretched", zoom !== 1);
      size.textContent = `font-size: ${Math.round(base * zoom)}px`;
    };

    const layout = () => {
      const phone = box.clientWidth < PHONE;
      const [w, h] = STAGE[phone ? "phone" : "wide"];
      scale = Math.min(box.clientWidth / w, box.clientHeight / h, phone ? 9 : 1.3);
      box.toggleAttribute("data-phone", phone);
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
        b.hx = at[0] - (b.el.offsetWidth * (1 - b.s)) / 2;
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
        }
      }
      for (const b of bodies) {
        if (b.held) { place(b); continue; }
        const off = Math.abs(b.hx - b.x) + Math.abs(b.hy - b.y) + Math.abs(b.hr - b.r) + Math.abs(b.vx) + Math.abs(b.vy) + Math.abs(b.vr);
        if (off < 0.05) Object.assign(b, { x: b.hx, y: b.hy, r: b.hr, vx: 0, vy: 0, vr: 0 });
        else busy = true;
        place(b);
      }
      if (stretching || Math.abs(1 - zoom) + Math.abs(zoomV) > 0.0008) busy = true;
      else [zoom, zoomV] = [1, 0];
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
          zoomV = 0;
          name.style.zIndex = String(++top);
        },
        stretch,
        () => {
          stretching = false;
          if (calm) [zoom, zoomV] = [1, 0];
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
      const lift = async (key: string, path: [number, number][], ms: number) => {
        const b = find(key);
        if (!b) return;
        grab(b);
        await hold(() => drop(b), async () => {
          for (const [dx, dy] of path) await glide(dx, dy, ms, (x, y) => shift(b, x, y));
        });
        await pause(700);
      };
      const crease = async (key: string, side: "left" | "right") => {
        const b = find(key);
        if (!b) return;
        b.el.setAttribute("data-fold", side);
        await hold(() => b.el.removeAttribute("data-fold"), () => pause(700));
        await pause(160);
      };
      const landed = () => {
        const html = document.documentElement;
        return onScreen && !document.hidden && (!html.hasAttribute("data-hero") || html.hasAttribute("data-hero-done"));
      };

      for (;;) {
        do await pause(1200);
        while (!landed());
        pin = { cx: 1, cy: 1 };
        stretching = true;
        zoomV = 0;
        await hold(() => { stretching = false; }, () => glide(name.offsetWidth * 0.23, name.offsetHeight * 0.23, 700, stretch));
        await pause(900);
        await crease("api", "right");
        await crease("ai", "left");
        await crease("role", "right");
        await lift("bash", [[52, -46], [54, 26]], 460);
        await crease("n1", "right");
        await crease("n2", "right");
        await crease("n3", "right");
        await lift("code", [[36, -62]], 420);
        await pause(5000);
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

        <Photo src="/desk/bash.webp" alt="Bash, a ticketing site, on its home page" caption="Bash, live now" demo="bash" width={236} tape="var(--pink)" ratio="1.5" d={[72, 372, -5]} p={[14, 88, -5, 0.47]} />
        <Photo src="/desk/documind.webp" alt="A PDF page in DocuMind with the cited passage highlighted" caption="DocuMind cites the page" width={204} tape="var(--sky)" tilt={4} ratio="1.08" d={[1092, 104, 5]} p={[274, 80, 5, 0.48]} />
        <Photo src="/desk/pune.webp" alt="Ink drawing of an old Pune street under an orange sun" caption="where this gets built" width={204} tape="var(--sun)" tilt={3} ratio="1.08" at="50% 100%" d={[1032, 506, -4]} p={[272, 602, -4, 0.48]} />

        <Item demo="api" d={[398, 132, -3]} p={null}><Fold className="desk-label desk-pixel bg-[var(--mint)]">APIs + databases</Fold></Item>
        <Item demo="ai" d={[908, 138, 3]} p={null}><Fold className="desk-label desk-pixel bg-[var(--sun)]">AI search + RAG</Fold></Item>
        <Item demo="role" d={[272, 318, -4]} p={[24, 322, -4, 0.85]}><Fold className="desk-label desk-hand bg-[var(--sun)]">full-stack developer</Fold></Item>
        <Item d={[932, 316, 4]} p={[268, 320, 4, 0.85]}><Fold className="desk-label desk-hand bg-[var(--mint)]">Pune, India</Fold></Item>

        <Item demo="n1" d={[458, 704, -3]} p={[16, 604, -3, 0.85]}><Fold className="desk-note bg-[var(--sky)]"><b>95%</b><span>right passage found, up from 74%</span></Fold></Item>
        <Item demo="n2" d={[630, 722, 2]} p={[142, 624, 2, 0.85]}><Fold className="desk-note bg-[var(--sun)]"><b>88 s</b><span>to let in 1,000 guests in a load test</span></Fold></Item>
        <Item demo="n3" d={[802, 702, -2]} p={null}><Fold className="desk-note bg-[var(--pink)]"><b>346</b><span>tests run on every pull request</span></Fold></Item>

        <Item demo="code" d={[318, 632, -8]} p={null}>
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
          {["0,0", "1,0", "0,1", "1,1"].map((c) => (
            <i key={c} data-corner={c} style={{ left: `${+c[0] * 100}%`, top: `${+c[2] * 100}%`, cursor: c[0] === c[2] ? "nwse-resize" : "nesw-resize" }} />
          ))}
          <span data-size className="desk-size">font-size: 128px</span>
        </div>

        <div className="desk-copy">
          <h1>I build web apps end to end, and the tools that make them useful.</h1>
          <a href="#work" className="desk-button">
            <span>See the work</span>
            <svg aria-hidden viewBox="0 0 9 9" shapeRendering="crispEdges"><path d="M4 0h1v6h1V5h1V4h1v2H7v1H6v1H5v1H4V8H3V7H2V6H1V4h1v1h1v1h1z" /></svg>
          </a>
        </div>
      </div>
    </div>
  );
}
