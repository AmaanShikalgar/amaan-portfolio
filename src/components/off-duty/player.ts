// The record player on /off-duty, seen from above. It only draws and moves things: the page owns the sound.
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

type Cover = { src: string; genre: number };
export type Backdrop = { colour: string; dark: boolean; x: number; y: number };
/** Where the song's title goes: in the space the player leaves free. */
export type TitleBox = { left: number; top: number; width: number };
type Events = {
  backdrop: (b: Backdrop) => void;
  titleBox: (b: TitleBox) => void;
  chooseRecord: (i: number) => void;
  toggle: () => void;
};
export type Player = {
  /** Swaps the record. Returns how many seconds until the needle lands. */
  putOn: (i: number) => number;
  setPlaying: (on: boolean) => void;
  dispose: () => void;
};

const SPIN = 3.49; // 33⅓ turns a minute, in radians a second
const NEEDLE = { rest: 0.03, start: 0.545, travel: 0.1 };
const PREVIEW_SECONDS = 30;

const easeInOut = (x: number) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);
const easeOut = (x: number) => 1 - (1 - x) ** 4;
const easeIn = (x: number) => x * x;
const linear = (x: number) => x;

let seed = 5;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const between = (a: number, b: number) => a + random() * (b - a);

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Could not load ${src}`));
    image.src = src;
  });

function draw(size: number, paint: (g: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  paint(canvas.getContext("2d")!);
  return canvas;
}

/** A cover's most telling colour, tuned to work as a full background. */
function coverColour(image: HTMLImageElement) {
  const { data } = draw(32, (g) => g.drawImage(image, 0, 0, 32, 32)).getContext("2d")!.getImageData(0, 0, 32, 32);
  const groups = new Map<number, { weight: number; h: number; s: number; l: number }>();
  const c = new THREE.Color();
  const hsl = { h: 0, s: 0, l: 0 };
  for (let i = 0; i < data.length; i += 4) {
    c.setRGB(data[i] / 255, data[i + 1] / 255, data[i + 2] / 255, THREE.SRGBColorSpace).getHSL(hsl, THREE.SRGBColorSpace);
    const weight = hsl.s * (1 - Math.abs(hsl.l - 0.5) * 1.6);
    if (weight <= 0.04) continue;
    const key = Math.round(hsl.h * 14) % 14;
    const group = groups.get(key) ?? { weight: 0, h: 0, s: 0, l: 0 };
    group.weight += weight;
    group.h += (hsl.h > 0.93 ? hsl.h - 1 : hsl.h) * weight; // keep both ends of red together
    group.s += hsl.s * weight;
    group.l += hsl.l * weight;
    groups.set(key, group);
  }
  const best = [...groups.values()].sort((a, b) => b.weight - a.weight)[0];
  const colourful = best && best.weight >= 14;
  const h = colourful ? (best.h / best.weight + 1) % 1 : 38 / 360;
  const s = colourful ? Math.min(0.78, (best.s / best.weight) * 1.15) : 0.14;
  const l = colourful ? Math.min(0.66, Math.max(0.42, best.l / best.weight)) : 0.78;
  const rgb = c.setHSL(h, s, l, THREE.SRGBColorSpace).getRGB({ r: 0, g: 0, b: 0 }, THREE.SRGBColorSpace);
  return {
    colour: `hsl(${(h * 360).toFixed()} ${(s * 100).toFixed()}% ${(l * 100).toFixed()}%)`,
    dark: rgb.r * 0.3 + rgb.g * 0.59 + rgb.b * 0.11 <= 0.5,
  };
}

/** Small timeline: moves number fields of an object, one after another or together. */
function timeline() {
  type Fields = Record<string, number>;
  type Move = { target: Fields; to: Fields; from?: Fields; start: number; length: number; ease: (x: number) => number };
  let moves: Move[] = [];
  let calls: { at: number; run: () => void }[] = [];
  let now = 0;
  return {
    move(target: object, to: Fields, length: number, delay = 0, ease = easeInOut) {
      moves.push({ target: target as Fields, to, start: now + delay, length, ease });
    },
    stop(...targets: object[]) {
      moves = moves.filter((m) => !targets.includes(m.target));
    },
    after(delay: number, run: () => void) {
      calls.push({ at: now + delay, run });
    },
    clearCalls() {
      calls = [];
    },
    step(dt: number) {
      now += dt;
      const due = calls.filter((c) => c.at <= now);
      calls = calls.filter((c) => c.at > now);
      due.forEach((c) => c.run());
      moves = moves.filter((m) => {
        const x = (now - m.start) / m.length;
        if (x < 0) return true;
        m.from ??= Object.fromEntries(Object.keys(m.to).map((k) => [k, m.target[k]]));
        const e = m.ease(Math.min(1, x));
        for (const k in m.to) m.target[k] = m.from[k] + (m.to[k] - m.from[k]) * e;
        return x < 1;
      });
    },
  };
}

// Sizes and places, in scene units. "need" is the area that must always fit on screen.
const WIDE = { need: [17.6, 11.9], look: [0, 0.35], deck: [3.25, -0.05], sleeve: [-5.35, -1.05], big: 5.7, row: 6.35, rowWidth: 15.6, gap: 2.35, minGap: 0, exit: [-5.6, -14] };
const TALL = { need: [10.7, 20.6], look: [0, 0.9], deck: [0, 1.35], sleeve: [0, -5.75], big: 4.7, row: 10.05, rowWidth: 10.2, gap: 1.95, minGap: 1.15, exit: [0, -15] };
const SMALL_COVER = 3.3;
const FLOOR = -0.9;
const FOV = 13;

export async function createPlayer(host: HTMLElement, covers: Cover[], events: Events, still: boolean): Promise<Player> {
  const images = await Promise.all(covers.map((c) => loadImage(c.src)));
  const colours = images.map(coverColour);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;
  host.append(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = pmrem.fromScene(new RoomEnvironment(), 0.03);
  scene.environment = room.texture;
  scene.environmentIntensity = 0.5;
  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 200);

  const sun = new THREE.DirectionalLight("#fff6ea", 2.6);
  sun.position.set(-9, 17, -8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 9;
  sun.shadow.blurSamples = 16;
  sun.shadow.bias = -0.0005;
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 50 });
  scene.add(sun);

  // ---- helpers
  const textures: THREE.Texture[] = [];
  const texture = (source: HTMLImageElement | HTMLCanvasElement, colour = true) => {
    const t = new THREE.Texture(source);
    t.needsUpdate = true;
    if (colour) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 16;
    textures.push(t);
    return t;
  };
  const material = (color: string, roughness = 0.5, metalness = 0, extra: THREE.MeshPhysicalMaterialParameters = {}) =>
    new THREE.MeshPhysicalMaterial({ color, roughness, metalness, ...extra });
  const add = (geometry: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], at: [number, number, number], parent: THREE.Object3D = scene) => {
    const mesh = new THREE.Mesh(geometry, m);
    mesh.position.set(...at);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const cylinder = (top: number, bottom: number, height: number, sides = 96) => new THREE.CylinderGeometry(top, bottom, height, sides);
  const block = (w: number, h: number, d: number, r = 0.05) => new RoundedBoxGeometry(w, h, d, 5, r);

  const ground = add(new THREE.PlaneGeometry(90, 90), new THREE.ShadowMaterial({ opacity: 0.34 }), [0, -1, 0]);
  ground.rotation.x = -Math.PI / 2;
  ground.castShadow = false;

  // ---- the deck
  const deck = new THREE.Group();
  scene.add(deck);
  const shell = material("#f1eee7", 0.62, 0, { clearcoat: 0.25, clearcoatRoughness: 0.5 });
  const metal = material("#c9cacc", 0.32, 1);
  const black = material("#17171a", 0.55);
  const brushed = texture(
    draw(512, (g) => {
      g.fillStyle = "#888";
      g.fillRect(0, 0, 512, 512);
      for (let r = 2; r < 360; r += 0.7) {
        g.strokeStyle = `rgba(${random() < 0.5 ? 0 : 255},${random() < 0.5 ? 0 : 255},255,.06)`;
        g.beginPath();
        g.arc(256, 256, r, 0, 7);
        g.stroke();
      }
    }),
    false,
  );
  add(block(9.6, 0.95, 7.5, 0.3), shell, [0, -0.475, 0], deck);
  add(cylinder(3.42, 3.42, 0.05), material("#dcd8cf", 0.8), [-1.05, 0.012, 0], deck);
  const platter = add(
    cylinder(3.26, 3.3, 0.24, 160),
    [material("#b7b8ba", 0.3, 1), material("#d4d5d7", 0.35, 1, { bumpMap: brushed, bumpScale: 0.3 }), metal],
    [-1.05, 0.14, 0],
    deck,
  );
  add(cylinder(3.08, 3.08, 0.03, 128), material("#26262a", 0.95), [-1.05, 0.27, 0], deck);
  add(cylinder(0.045, 0.05, 0.34, 24), metal, [-1.05, 0.42, 0], deck);

  // ---- records: the grooves turn, the light on them stays put
  const GAPS = [238, 306, 371, 438]; // the smooth bands between songs
  const rings = (g: CanvasRenderingContext2D, step: number, style: (gap: boolean) => string, width: (gap: boolean) => number) => {
    for (let r = 182; r < 507; r += step) {
      const gap = GAPS.some((b) => Math.abs(r - b) < 3.2);
      g.strokeStyle = style(gap);
      g.lineWidth = width(gap);
      g.beginPath();
      g.arc(512, 512, r, 0, 7);
      g.stroke();
    }
  };
  const grooves = texture(
    draw(1024, (g) => {
      g.fillStyle = "#808080";
      g.fillRect(0, 0, 1024, 1024);
      rings(g, 1.6, (gap) => { const v = gap ? 150 : between(70, 190); return `rgb(${v},${v},${v})`; }, () => 1.1);
    }),
    false,
  );
  const vinyl = texture(
    draw(1024, (g) => {
      g.fillStyle = "#0c0c0e";
      g.fillRect(0, 0, 1024, 1024);
      rings(g, 2.2, (gap) => (gap ? "#050506" : `rgba(255,255,255,${between(0.015, 0.06)})`), (gap) => (gap ? 4 : 1));
    }),
  );
  const shine = texture(
    draw(512, (g) => {
      const light = g.createConicGradient(-1.05, 256, 256);
      for (const [at, a] of [[0, 0], [0.055, 0.5], [0.12, 0], [0.5, 0], [0.555, 0.36], [0.62, 0], [1, 0]]) light.addColorStop(at, `rgba(255,248,238,${a})`);
      g.fillStyle = light;
      g.beginPath();
      g.arc(256, 256, 253, 0, 7);
      g.arc(256, 256, 92, 0, 7, true);
      g.fill();
    }),
  );
  const makeRecord = () => {
    const group = new THREE.Group();
    const turning = new THREE.Group();
    group.add(turning);
    const face = material("#fff", 0.42, 0, { map: vinyl, bumpMap: grooves, bumpScale: 0.5, specularIntensity: 0.5, envMapIntensity: 0.35 });
    add(cylinder(3, 3, 0.05, 160), [material("#0a0a0c", 0.35), face, face], [0, 0, 0], turning);
    const flat = (mesh: THREE.Mesh) => {
      mesh.rotation.x = -Math.PI / 2;
      mesh.castShadow = false;
    };
    const label = material("#fff", 0.75);
    flat(add(new THREE.CircleGeometry(1.03, 72), label, [0, 0.028, 0], turning));
    flat(add(new THREE.CircleGeometry(0.05, 20), material("#111"), [0, 0.031, 0], turning));
    const glare = new THREE.MeshBasicMaterial({ map: shine, transparent: true, opacity: 0.42, depthWrite: false, blending: THREE.AdditiveBlending });
    flat(add(new THREE.CircleGeometry(2.97, 96), glare, [0, 0.034, 0], group));
    group.visible = false;
    scene.add(group);
    return { group, turning, label };
  };
  let record = makeRecord();
  let leaving = makeRecord();

  // ---- tonearm
  const pivot = [3.42, -2.35];
  add(cylinder(0.74, 0.78, 0.1), material("#dcd8cf", 0.7), [pivot[0], 0.05, pivot[1]], deck);
  add(cylinder(0.5, 0.54, 0.42), metal, [pivot[0], 0.24, pivot[1]], deck);
  const arm = new THREE.Group();
  arm.position.set(pivot[0], 0.78, pivot[1]);
  deck.add(arm);
  add(cylinder(0.3, 0.3, 0.3), black, [0, -0.12, 0], arm);
  const tube = new THREE.CatmullRomCurve3([[0, 0, -0.7], [0, 0, 0.4], [0, 0, 2.6], [-0.02, -0.02, 3.9], [-0.2, -0.08, 4.62]].map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  add(new THREE.TubeGeometry(tube, 80, 0.075, 18), metal, [0, 0, 0], arm);
  add(cylinder(0.33, 0.33, 0.62), black, [0, 0, -1.02], arm).rotation.x = Math.PI / 2;
  add(cylinder(0.335, 0.335, 0.08), metal, [0, 0, -0.82], arm).rotation.x = Math.PI / 2;
  add(block(0.4, 0.16, 0.72), black, [-0.31, -0.13, 4.9], arm).rotation.y = -0.36;
  add(block(0.12, 0.02, 0.2, 0.01), material("#e8622c"), [-0.33, -0.045, 4.98], arm).rotation.y = -0.36;

  // ---- buttons and slider
  const buttons = new Set<THREE.Object3D>([
    add(block(0.86, 0.2, 0.86, 0.09), material("#dd4a12", 0.85, 0, { specularIntensity: 0.2, envMapIntensity: 0.4 }), [-4.12, 0.06, 3.02], deck),
    add(block(0.42, 0.14, 0.42, 0.06), metal, [-3.35, 0.04, 3.24], deck),
  ]);
  add(block(0.2, 0.03, 2.3, 0.01), material("#bdb8ad", 0.8), [4.16, 0.01, 2.05], deck);
  add(block(0.6, 0.2, 0.28, 0.06), black, [4.16, 0.09, 2.05], deck);
  add(cylinder(0.2, 0.2, 0.14), metal, [-4.12, 0.06, -3.05], deck);
  const lamp = new THREE.MeshBasicMaterial({ color: "#c9c4b8" });
  add(cylinder(0.05, 0.05, 0.04, 20), lamp, [-2.95, 0.02, 3.36], deck);

  // ---- sleeves. The timeline moves each "pose"; the meshes follow it.
  const sleeves = covers.map(({ genre }, i) => {
    const map = texture(images[i]);
    const card = material("#e9e4d8", 0.8);
    const front = material("#fff", 0.55, 0, { map, envMapIntensity: 0.5 });
    const mesh = add(new THREE.BoxGeometry(1, 0.02, 1), [card, card, front, card, card, card], [0, -9, 0]);
    mesh.visible = false;
    return { mesh, map, genre, lift: 0, pose: { x: 0, y: FLOOR, z: 14, size: SMALL_COVER, turn: 0, tilt: 0 } };
  });
  const indexOf = new Map<THREE.Object3D, number>(sleeves.map((s, i) => [s.mesh, i]));

  // ---- layout
  const time = timeline();
  const speed = still ? 6 : 1; // reduced motion: the same steps, over almost at once
  const needle = { angle: NEEDLE.rest, lift: 0 };
  const motor = { speed: 0 };
  let L: typeof WIDE = WIDE;
  let current = -1;
  let playing = false;
  let playedFor = 0;
  let hovered = -1;

  const toScreen = (x: number, z: number) => {
    const v = new THREE.Vector3(x, FLOOR, z).project(camera);
    return { x: ((v.x + 1) / 2) * host.clientWidth, y: ((1 - v.y) / 2) * host.clientHeight };
  };

  const arrange = (snap = false) => {
    if (current < 0) return;
    const row = sleeves.map((_, i) => i).filter((i) => sleeves[i].genre === sleeves[current].genre);
    const gap = Math.max(L.minGap, Math.min(L.gap, (L.rowWidth - SMALL_COVER) / (row.length - 1)));
    row.forEach((i, k) => {
      const { mesh, pose } = sleeves[i];
      const on = i === current;
      const to = on
        ? { x: L.sleeve[0], y: -0.86, z: L.sleeve[1], size: L.big, turn: 0, tilt: 0 }
        : { x: (k - (row.length - 1) / 2) * gap, y: FLOOR + k * 0.05, z: L.row, size: SMALL_COVER, turn: (((k * 37) % 7) - 3) * 0.012, tilt: 0.12 };
      mesh.visible = true;
      time.stop(pose);
      if (snap) Object.assign(pose, to);
      else time.move(pose, to, on ? 0.9 : 0.7, on ? 0.1 : k * 0.045, on ? easeInOut : easeOut);
    });
  };

  const resize = () => {
    const w = host.clientWidth;
    const h = host.clientHeight;
    const tall = w / h < 0.9;
    L = tall ? TALL : WIDE;
    renderer.setPixelRatio(Math.min(devicePixelRatio, tall ? 1.75 : 1.5));
    renderer.setSize(w, h);
    camera.aspect = w / h;
    const distance = Math.max(L.need[1] / 2, L.need[0] / 2 / camera.aspect) / Math.tan(((FOV / 2) * Math.PI) / 180);
    const lean = 0.07;
    camera.position.set(L.look[0], Math.cos(lean) * distance, L.look[1] + Math.sin(lean) * distance);
    camera.lookAt(L.look[0], 0, L.look[1]);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    deck.position.set(L.deck[0], 0, L.deck[1]);
    if (tall) {
      events.titleBox({ left: 20, top: toScreen(0, L.deck[1] + 3.95).y, width: w - 40 });
    } else {
      const from = toScreen(L.sleeve[0] - L.big / 2, L.sleeve[1] + L.big / 2 + 0.3);
      events.titleBox({ left: from.x, top: from.y, width: toScreen(L.sleeve[0] + L.big / 2 + 0.2, 0).x - from.x });
    }
    if (current >= 0) {
      arrange(true);
      time.stop(record.group.position, record.group.scale);
      record.group.visible = true;
      record.group.scale.setScalar(1);
      record.group.position.set(L.deck[0] - 1.05, 0.315, L.deck[1]);
    }
  };

  const putOn = (i: number) => {
    const before = current;
    const first = before < 0;
    const newGenre = first || sleeves[before].genre !== sleeves[i].genre;
    current = i;
    playing = true;
    playedFor = 0;
    lamp.color.set("#ff6a2b");
    time.clearCalls();

    if (newGenre) {
      sleeves.forEach((s) => {
        if (s.genre === sleeves[i].genre) {
          time.stop(s.pose);
          Object.assign(s.pose, { x: 0, y: FLOOR, z: 15, size: SMALL_COVER, turn: 0, tilt: 0.12 });
        } else if (s.mesh.visible) {
          time.stop(s.pose);
          time.move(s.pose, { z: 15 }, 0.5, 0, easeIn);
        }
      });
      time.after(0.55, () => sleeves.forEach((s) => { if (s.genre !== sleeves[current].genre) s.mesh.visible = false; }));
    }

    // the arm lifts away and the platter slows down
    time.stop(needle, motor, record.group.position, record.group.scale, leaving.group.position, leaving.group.scale);
    leaving.group.visible = false;
    time.move(needle, { lift: 0.34 }, 0.25);
    time.move(needle, { angle: NEEDLE.rest }, 0.55, 0.2);
    time.move(motor, { speed: 0 }, 0.6);

    // the old record flies off, over the player
    [record, leaving] = [leaving, record];
    if (!first) {
      const { group } = leaving;
      time.move(group.position, { y: 2.2 }, 0.35, 0.35, easeOut);
      time.move(group.position, { x: L.exit[0], z: L.exit[1] }, 0.75, 0.5, easeIn);
      time.after(1.3, () => (group.visible = false));
    }
    arrange();

    // the new one slides out of its sleeve and drops on
    const start = first ? 0.75 : 1.1;
    const { group, label } = record;
    label.map = sleeves[i].map;
    label.needsUpdate = true;
    group.visible = false;
    group.scale.setScalar(L.big / 6.25);
    group.position.set(L.sleeve[0], 1.2, L.sleeve[1]);
    time.after(start, () => (group.visible = true));
    time.move(sleeves[i].pose, { y: 1.3 }, 0.45, start - 0.35);
    time.move(group.position, { x: L.deck[0] - 1.05, z: L.deck[1] }, 1.05, start + 0.12);
    time.move(group.scale, { x: 1, y: 1, z: 1 }, 0.9, start + 0.25);
    time.move(group.position, { y: 0.315 }, 0.38, start + 1.2, easeIn);
    time.move(sleeves[i].pose, { y: -0.86 }, 0.6, start + 1.05);

    const landed = start + 1.6;
    time.move(motor, { speed: 1 }, 0.8, landed, linear);
    time.move(needle, { angle: NEEDLE.start }, 0.75, landed + 0.05);
    time.move(needle, { lift: 0 }, 0.3, landed + 0.8);
    time.after(first ? 0.05 : start - 0.2, () => events.backdrop({ ...colours[i], ...toScreen(L.deck[0] - 1.05, L.deck[1]) }));
    return (landed + 1) / speed;
  };

  const setPlaying = (on: boolean) => {
    if (current < 0 || on === playing) return;
    playing = on;
    lamp.color.set(on ? "#ff6a2b" : "#c9c4b8");
    time.stop(needle, motor);
    if (on) {
      time.move(motor, { speed: 1 }, 0.8, 0, linear);
      time.move(needle, { angle: NEEDLE.start }, 0.6, 0.1);
      time.move(needle, { lift: 0 }, 0.3, 0.7);
    } else {
      time.move(needle, { lift: 0.34 }, 0.2);
      time.move(needle, { angle: NEEDLE.rest }, 0.6, 0.2);
      time.move(motor, { speed: 0 }, 1.2);
    }
  };

  // ---- pointer
  const ray = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const under = (e: MouseEvent) => {
    pointer.set((e.offsetX / host.clientWidth) * 2 - 1, 1 - (e.offsetY / host.clientHeight) * 2);
    ray.setFromCamera(pointer, camera);
    return ray.intersectObjects(scene.children, true).find((h) => h.object !== ground && h.object.visible)?.object;
  };
  const canvas = renderer.domElement;
  canvas.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") return;
    const object = under(e);
    hovered = object ? (indexOf.get(object) ?? -1) : -1;
    const active = (hovered >= 0 && hovered !== current) || (object && buttons.has(object) && current >= 0);
    canvas.style.cursor = active ? "pointer" : "";
  });
  canvas.addEventListener("pointerleave", () => (hovered = -1));
  canvas.addEventListener("click", (e) => {
    const object = under(e);
    if (!object) return;
    const i = indexOf.get(object);
    if (i !== undefined && i !== current) events.chooseRecord(i);
    else if (buttons.has(object) && current >= 0) events.toggle();
  });

  // ---- every frame
  let last = 0;
  let turn = 0;
  renderer.setAnimationLoop((ms: number) => {
    const dt = last ? Math.min(0.25, (ms - last) / 1000) : 0;
    last = ms;
    time.step(dt * speed);
    if (!still) turn -= motor.speed * dt * SPIN;
    if (playing && motor.speed > 0.9) playedFor += dt;
    record.turning.rotation.y = platter.rotation.y = turn;
    arm.rotation.y = -needle.angle - (playing ? Math.min(1.2, playedFor / PREVIEW_SECONDS) * NEEDLE.travel : 0);
    arm.position.y = 0.78 + needle.lift;
    arm.rotation.x = 0.012 - needle.lift * 0.08;
    sleeves.forEach((s, i) => {
      if (!s.mesh.visible) return;
      const { pose, mesh } = s;
      s.lift += ((i === hovered && i !== current ? 1 : 0) - s.lift) * (1 - Math.exp(-dt * 12));
      mesh.position.set(pose.x, pose.y + pose.tilt * 3 + s.lift * 0.3, pose.z - s.lift * 0.75);
      mesh.scale.set(pose.size, 2, pose.size);
      mesh.rotation.set(pose.tilt, pose.turn, 0);
    });
    renderer.render(scene, camera);
  });

  const watcher = new ResizeObserver(resize);
  watcher.observe(host);
  resize();

  return {
    putOn,
    setPlaying,
    dispose() {
      watcher.disconnect();
      renderer.setAnimationLoop(null);
      scene.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        o.geometry.dispose();
        [o.material].flat().forEach((m: THREE.Material) => m.dispose());
      });
      textures.forEach((t) => t.dispose());
      room.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
