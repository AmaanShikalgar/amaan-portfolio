"use client";

import { useEffect, useRef } from "react";

const LEFTWARD = ["saree", "boy", "gym", "suit"];
const RIGHTWARD = ["girl", "photo", "guitar", "old"];
const SIZE: Record<string, number> = { girl: 0.96, old: 1, saree: 0.97, boy: 0.95, gym: 1.05, photo: 0.95, guitar: 1.02, suit: 1.03 };

/** Back to front. Sizes, lifts and gaps are fractions of a person's height; speed is heights per second, minus walks left. */
const LANES = [
  { tint: "b", height: 0.7, lift: 0.215, speed: 0.6, gap: 0.3, people: RIGHTWARD },
  { tint: "b", height: 0.74, lift: 0.185, speed: -0.68, gap: 0.32, people: LEFTWARD },
  { tint: "m", height: 0.84, lift: 0.115, speed: 1.05, gap: 0.42, people: RIGHTWARD },
  { tint: "m", height: 0.88, lift: 0.09, speed: -1.15, gap: 0.46, people: LEFTWARD },
  { tint: "f", height: 0.97, lift: 0.03, speed: 1.5, gap: 0.66, people: RIGHTWARD },
  { tint: "f", height: 1, lift: 0, speed: -1.38, gap: 0.86, people: LEFTWARD },
];

/** Hurrying past right up against the glass, too close to be in focus. */
const PASSERS = ["gym-x", "guitar-x", "saree-x", "photo-x"];
const PASS_EVERY = 1.9;
const PASS_TAKES = 1.15;

/** The world's speed while the cursor is on the one standing still, and how many seconds it takes to ease there. */
const SLOW = 0.12;
const EASE = 0.22;
/** A tap has no hover to end, so it wears off by itself. */
const TAP_LASTS = 3000;

/** The wind at Amaan's back. Boxes are in pixels of the full drawing; sway is how far the free end travels, lift how high it rides. */
const TALL = 1766;
const TIE = { name: "me-tie", x: 221, y: 356, h: 194, sway: 50, lift: 34, waves: 5, speed: 9, grip: 1.25 };
const FLAP = { name: "me-flap", x: 406, y: 672, h: 195, sway: 34, lift: 14, waves: 2.2, speed: 7, grip: 1.4 };

/** Walker sheets hold the body on the left and the two legs, from this height down, stacked on the right. */
const HIP = 0.48;
/** Two legs stacked are a touch taller than the person. */
const SHEET = 2 * (1 - HIP);
/** How far each foot travels, in widths, to end up under the body. */
const BACK_FOOT = 0.37;
const FRONT_FOOT = -0.36;
/** Ground covered by one step, in heights. */
const STEP = 0.6;
/** A saree only gives so much. */
const SWING: Record<string, number> = { saree: 0.42 };
/** The coat hangs behind the leading leg. */
const LEG_OVER_BODY = new Set(["photo"]);

type Sprite = { bitmap: CanvasImageSource & { width: number; height: number }; w: number; h: number; y: number };
type Walker = Sprite & { x: number; loop: number; speed: number; phase: number; swing: number; over: boolean };
type Cloth = Sprite & { cloth: typeof TIE };
type Scene = { walkers: Walker[]; me: Sprite; tie: Cloth; flap: Cloth; passers: Sprite[]; width: number; unit: number; ratio: number };

const files = new Map<string, Promise<HTMLImageElement>>();
function load(name: string) {
  let file = files.get(name);
  if (!file) {
    const image = new Image();
    image.src = `/footer/crowd/${name}.webp`;
    file = image.decode().then(() => image);
    file.catch(() => files.delete(name));
    files.set(name, file);
  }
  return file;
}

/** Everything the crowd needs, fetched while the visitor is still at the top. */
function loadAll() {
  const people = LANES.flatMap((lane) => lane.people.map((name) => `${name}-${lane.tint}`));
  for (const name of new Set(["me", TIE.name, FLAP.name, ...people, ...PASSERS])) load(name).catch(() => {});
}

/** Resampled once to its exact size on screen, so lines stay sharp and each frame is a plain copy. */
async function resample(image: HTMLImageElement, height: number): Promise<CanvasImageSource & { width: number; height: number }> {
  const resizeHeight = Math.round(height / 2) * 2;
  const resizeWidth = Math.round((image.naturalWidth * resizeHeight) / image.naturalHeight);
  try {
    return await createImageBitmap(image, { resizeWidth, resizeHeight, resizeQuality: "high" });
  } catch {
    const canvas = document.createElement("canvas");
    canvas.width = resizeWidth;
    canvas.height = resizeHeight;
    const context = canvas.getContext("2d")!;
    context.imageSmoothingQuality = "high";
    context.drawImage(image, 0, 0, resizeWidth, resizeHeight);
    return canvas;
  }
}

async function build(width: number, height: number, ratio: number): Promise<Scene> {
  let seed = 7;
  const random = (low: number, high: number) => {
    seed = (seed * 16807) % 2147483647;
    return low + ((high - low) * seed) / 2147483647;
  };
  const unit = height * 0.88;
  const ground = height * 0.955;
  const cache = new Map<string, Promise<Sprite>>();
  const sprite = (name: string, tall: number, y: number) => {
    let made = cache.get(name + tall);
    if (!made) {
      made = load(name)
        .then((image) => resample(image, tall * ratio))
        .then((bitmap) => ({ bitmap, w: bitmap.width / ratio, h: bitmap.height / ratio, y }));
      cache.set(name + tall, made);
    }
    return made;
  };

  const lanes = LANES.map(async (lane) => {
    const row: Walker[] = [];
    let x = 0;
    // enough people to cover the width, always in whole rounds so nobody follows themselves
    const rounds = Math.max(2, Math.ceil((width / unit + 1.5) / (lane.gap * 0.98 * lane.people.length)));
    const pending: Promise<void>[] = [];
    for (let i = 0; i < rounds * lane.people.length; i++) {
      const name = lane.people[i % lane.people.length];
      const at = x;
      const phase = random(0, Math.PI);
      pending.push(
        sprite(`${name}-${lane.tint}`, unit * lane.height * SIZE[name] * SHEET, ground - unit * lane.lift).then((s) => {
          row[i] = { ...s, w: s.w / 2, h: s.h / SHEET, x: at, loop: 0, speed: lane.speed * unit, phase, swing: SWING[name] ?? 1, over: LEG_OVER_BODY.has(name) };
        }),
      );
      x += unit * lane.gap * random(0.72, 1.25);
    }
    await Promise.all(pending);
    row.forEach((walker) => (walker.loop = x));
    return row;
  });
  const mine = unit * 1.09;
  const cloth = (of: typeof TIE) => sprite(of.name, (mine * of.h) / TALL, 0).then((s) => ({ ...s, cloth: of }));
  const [me, tie, flap, passers, rows] = await Promise.all([
    sprite("me", mine, ground + unit * 0.03),
    cloth(TIE),
    cloth(FLAP),
    Promise.all(PASSERS.map((name) => sprite(name, unit * 1.4, ground + unit * 0.33))),
    Promise.all(lanes),
  ]);
  return { walkers: rows.flat(), me, tie, flap, passers, width, unit, ratio };
}

/** Draws cloth in thin upright slices, each riding a wave that starts still where it is held and grows towards the free end. */
function blow(context: CanvasRenderingContext2D, scene: Scene, { bitmap, cloth }: Cloth, time: number) {
  const { me, width, ratio } = scene;
  const scale = (me.h * ratio) / TALL;
  const left = Math.round(((width - me.w) / 2) * ratio + cloth.x * scale);
  const top = (me.y - me.h) * ratio + cloth.y * scale;
  // gusts come and go, so it never looks like a loop
  const gust = 0.78 + 0.22 * Math.sin(time * 0.9) * Math.sin(time * 0.37 + 1);
  const slice = 1;
  context.setTransform(1, 0, 0, 1, 0, 0);
  for (let x = 0; x < bitmap.width; x += slice) {
    const along = x / bitmap.width;
    const turn = cloth.speed * time - cloth.waves * along;
    const wave = Math.sin(turn) + 0.3 * Math.sin(turn * 1.7 + 1);
    const shift = along ** cloth.grip * gust * (cloth.sway * wave - cloth.lift) * scale;
    const wide = Math.min(slice, bitmap.width - x);
    context.drawImage(bitmap, x, 0, wide, bitmap.height, left + x, top + shift, wide, bitmap.height);
  }
}

function draw(context: CanvasRenderingContext2D, scene: Scene, time: number) {
  const { walkers, me, passers, width, unit, ratio } = scene;
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.clearRect(0, 0, context.canvas.width, context.canvas.height);

  for (const walker of walkers) {
    const { bitmap, w, h, swing } = walker;
    const travelled = walker.speed * time;
    const x = ((((walker.x + travelled) % walker.loop) + walker.loop) % walker.loop) - unit * 0.75;
    if (x > width || x + w < 0) continue;
    const facing = Math.sign(walker.speed);
    // the stride opens and closes with the ground covered, so feet never skate
    const stride = Math.sqrt(Math.cos((Math.PI * travelled) / (STEP * h) + walker.phase) ** 2 + 0.015);
    const closed = (1 - Math.min(stride, 1)) * swing;
    const left = (x + w / 2) * ratio;
    const top = (walker.y - h * (1 + closed * 0.012)) * ratio;
    const sheetW = bitmap.width / 2;
    const legH = bitmap.height / 2;
    const sheetH = bitmap.height / SHEET;
    const hip = sheetH - legH;
    const leg = (row: number, reach: number) => {
      const lean = (reach * sheetW * closed) / legH;
      context.setTransform(facing, 0, lean * facing, 1, left, top + hip);
      context.drawImage(bitmap, sheetW, row * legH, sheetW, legH, -sheetW / 2, 0, sheetW, legH);
    };
    const body = () => {
      context.setTransform(facing, 0, 0, 1, left, top);
      context.drawImage(bitmap, 0, 0, sheetW, sheetH, -sheetW / 2, 0, sheetW, sheetH);
    };
    if (walker.over) {
      leg(0, BACK_FOOT);
      body();
      leg(1, FRONT_FOOT);
    } else {
      leg(1, FRONT_FOOT);
      leg(0, BACK_FOOT);
      body();
    }
  }

  blow(context, scene, scene.flap, time);
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.drawImage(me.bitmap, (width - me.w) / 2, me.y - me.h, me.w, me.h);
  blow(context, scene, scene.tie, time);

  const turn = Math.floor(time / PASS_EVERY);
  const pass = (time - turn * PASS_EVERY) / PASS_TAKES;
  if (pass < 1) {
    const passer = passers[turn % passers.length];
    const facing = turn % 3 === 1 ? 1 : -1;
    const x = facing > 0 ? (width + passer.w) * pass - passer.w : width - (width + passer.w) * pass;
    context.setTransform(ratio * facing, 0, 0, ratio, (x + passer.w / 2) * ratio, passer.y * ratio);
    context.drawImage(passer.bitmap, -passer.w / 2, -passer.h, passer.w, passer.h);
  }
}

/** Everyone hurrying past in ink, and Amaan standing still in the middle. */
export function FooterCrowd() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    let scene: Scene | undefined;
    let near = false;
    let visible = false;
    let frame = 0;
    let time = 1.5;
    let last = 0;
    let job = 0;
    let settle = 0;

    let making = "";
    let pace = 1;
    let slow = false;
    let wake = 0;
    const onMe = (event: PointerEvent) => {
      if (!scene) return false;
      const { me, width } = scene;
      const box = canvas.getBoundingClientRect();
      const y = event.clientY - box.top;
      return Math.abs(event.clientX - box.left - width / 2) < me.w * 0.46 && y > me.y - me.h && y < me.y;
    };
    const hover = (event: PointerEvent) => {
      if (event.pointerType !== "touch") slow = onMe(event);
    };
    const leave = (event: PointerEvent) => {
      if (event.pointerType !== "touch") slow = false;
    };
    const tap = (event: PointerEvent) => {
      if (event.pointerType !== "touch" || !onMe(event)) return;
      slow = true;
      clearTimeout(wake);
      wake = window.setTimeout(() => (slow = false), TAP_LASTS);
    };

    const tick = (now: number) => {
      frame = 0;
      if (!scene) return;
      const passed = Math.min((now - last) / 1000, 0.1);
      pace += ((slow ? SLOW : 1) - pace) * (1 - Math.exp(-passed / EASE));
      time += passed * pace;
      last = now;
      draw(context, scene, time);
      run();
    };
    const run = () => {
      if (frame || !scene || !visible || still.matches) return;
      frame = requestAnimationFrame(tick);
    };
    const start = () => {
      last = performance.now();
      run();
    };
    const rebuild = async () => {
      const { clientWidth: width, clientHeight: height } = canvas;
      if (!near || !width || !height) return;
      const ratio = Math.min(devicePixelRatio || 1, 2);
      if (scene?.width === width && scene.ratio === ratio && canvas.height === Math.round(height * ratio)) return;
      const size = `${width} ${height} ${ratio}`;
      if (making === size) return;
      making = size;
      const mine = ++job;
      const next = await build(width, height, ratio).catch(() => undefined);
      if (mine !== job) return;
      making = "";
      if (!next) {
        settle = window.setTimeout(rebuild, 3000);
        return;
      }
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      scene = next;
      draw(context, scene, time);
      canvas.style.opacity = "1";
      start();
    };

    const approach = new IntersectionObserver(
      (entries) => {
        // a busy page delivers "not yet" and "now" together, so the first entry alone can be stale
        if (!entries.some((entry) => entry.isIntersecting)) return;
        near = true;
        approach.disconnect();
        rebuild();
      },
      { rootMargin: "1200px" },
    );
    const watch = new IntersectionObserver((entries) => {
      visible = entries[entries.length - 1].isIntersecting;
      if (visible) start();
    });
    const resize = new ResizeObserver(() => {
      clearTimeout(settle);
      settle = window.setTimeout(rebuild, 150);
    });
    let early = 0;
    const ahead = () => {
      early = window.setTimeout(loadAll, 300);
    };
    if (document.readyState === "complete") ahead();
    else window.addEventListener("load", ahead, { once: true });
    canvas.addEventListener("pointermove", hover);
    canvas.addEventListener("pointerleave", leave);
    canvas.addEventListener("pointerdown", tap);
    approach.observe(canvas);
    watch.observe(canvas);
    resize.observe(canvas);
    still.addEventListener("change", start);
    return () => {
      job++;
      cancelAnimationFrame(frame);
      clearTimeout(settle);
      clearTimeout(early);
      clearTimeout(wake);
      canvas.removeEventListener("pointermove", hover);
      canvas.removeEventListener("pointerleave", leave);
      canvas.removeEventListener("pointerdown", tap);
      window.removeEventListener("load", ahead);
      approach.disconnect();
      watch.disconnect();
      resize.disconnect();
      still.removeEventListener("change", start);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden
      className="no-print mt-10 block h-[clamp(440px,44vw,920px)] w-full opacity-0 transition-opacity duration-500 md:mt-6"
    />
  );
}
