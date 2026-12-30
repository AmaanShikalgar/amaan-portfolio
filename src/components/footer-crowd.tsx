"use client";

import { useEffect, useRef } from "react";

const LEFTWARD = ["saree", "boy", "gym", "suit"];
const RIGHTWARD = ["girl", "photo", "guitar", "old"];
const SIZE: Record<string, number> = { girl: 0.96, old: 1, saree: 0.97, boy: 0.95, gym: 1.05, photo: 0.95, guitar: 1.02, suit: 1.03 };

/** Back to front. Sizes, lifts and gaps are fractions of a person's height; speed is heights per second, minus walks left. */
const LANES = [
  { tint: "b", height: 0.7, lift: 0.215, speed: 0.08, gap: 0.3, people: RIGHTWARD },
  { tint: "b", height: 0.74, lift: 0.185, speed: -0.11, gap: 0.32, people: LEFTWARD },
  { tint: "m", height: 0.84, lift: 0.115, speed: 0.16, gap: 0.42, people: RIGHTWARD },
  { tint: "m", height: 0.88, lift: 0.09, speed: -0.19, gap: 0.46, people: LEFTWARD },
  { tint: "f", height: 0.97, lift: 0.03, speed: 0.26, gap: 0.66, people: RIGHTWARD },
  { tint: "f", height: 1, lift: 0, speed: -0.34, gap: 0.86, people: LEFTWARD },
];

type Sprite = { bitmap: CanvasImageSource; w: number; h: number; y: number };
type Walker = Sprite & { x: number; loop: number; speed: number; phase: number };
type Scene = { walkers: Walker[]; me: Sprite; passer: Sprite; width: number; unit: number; ratio: number };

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

/** Resampled once to its exact size on screen, so lines stay sharp and each frame is a plain copy. */
async function resample(image: HTMLImageElement, height: number): Promise<CanvasImageSource & { width: number; height: number }> {
  const resizeHeight = Math.round(height);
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
      const phase = random(0, Math.PI * 2);
      pending.push(
        sprite(`${name}-${lane.tint}`, unit * lane.height * SIZE[name], ground - unit * lane.lift).then((s) => {
          row[i] = { ...s, x: at, loop: 0, speed: lane.speed * unit, phase };
        }),
      );
      x += unit * lane.gap * random(0.72, 1.25);
    }
    await Promise.all(pending);
    row.forEach((walker) => (walker.loop = x));
    return row;
  });
  const [me, passer, ...rows] = await Promise.all([sprite("me", unit * 1.09, ground + unit * 0.03), sprite("blur", unit * 1.4, ground + unit * 0.33), ...lanes]);
  return { walkers: (rows as Walker[][]).flat(), me, passer, width, unit, ratio };
}

function draw(context: CanvasRenderingContext2D, scene: Scene, time: number) {
  const { walkers, me, passer, width, unit, ratio } = scene;
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.clearRect(0, 0, context.canvas.width, context.canvas.height);
  const put = (s: Sprite, x: number, lift = 0, turn = 0, facing = 1) => {
    context.setTransform(ratio * facing, 0, 0, ratio, (x + s.w / 2) * ratio, (s.y - lift) * ratio);
    if (turn) context.rotate(turn);
    context.drawImage(s.bitmap, -s.w / 2, -s.h, s.w, s.h);
  };
  for (const walker of walkers) {
    const x = ((((walker.x + walker.speed * time) % walker.loop) + walker.loop) % walker.loop) - unit * 0.75;
    if (x > width || x + walker.w < 0) continue;
    const facing = Math.sign(walker.speed);
    const step = time * 8.5 + walker.phase;
    put(walker, x, Math.abs(Math.sin(step)) * unit * 0.011, Math.sin(step * 2) * 0.0096 * facing, facing);
  }
  put(me, (width - me.w) / 2);
  // now and then somebody hurries past, right up against the glass
  const pass = ((time + 3) % 9) / 1.7;
  if (pass < 1) put(passer, width - (width + passer.w) * pass, 0, 0, -1);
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
    let time = 0;
    let last = 0;
    let job = 0;
    let settle = 0;

    const tick = (now: number) => {
      frame = 0;
      if (!scene) return;
      time += Math.min((now - last) / 1000, 0.05);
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
      const mine = ++job;
      const next = await build(width, height, ratio).catch(() => undefined);
      if (!next || mine !== job) return;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      scene = next;
      draw(context, scene, time);
      canvas.style.opacity = "1";
      start();
    };

    const approach = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        near = true;
        approach.disconnect();
        rebuild();
      },
      { rootMargin: "1200px" },
    );
    const watch = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
    });
    const resize = new ResizeObserver(() => {
      clearTimeout(settle);
      settle = window.setTimeout(rebuild, 150);
    });
    approach.observe(canvas);
    watch.observe(canvas);
    resize.observe(canvas);
    still.addEventListener("change", start);
    return () => {
      job++;
      cancelAnimationFrame(frame);
      clearTimeout(settle);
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
