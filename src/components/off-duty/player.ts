// The night room on /off-duty: a crate of records, a record player and a brass lamp on a wooden table.
// It only draws and moves things: the page owns the sound.
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

type Cover = { src: string; genre: number };
/** Where the song's title goes: on the bare wall. `scale` is the scene's size next to a 900px tall window. Null on phones. */
export type TitleBox = { left: number; top: number; width: number; scale: number } | null;
type Events = {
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

/** A cover's most telling colour, tuned to work as light on the wall. */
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
  const s = colourful ? Math.min(0.92, (best.s / best.weight) * 1.35) : 0.35;
  return new THREE.Color().setHSL(h, s, 0.5, THREE.SRGBColorSpace);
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
    get busy() {
      return moves.length > 0;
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

// Everything is in units of 10 cm: a record is 3 across. Two arrangements: side by side, and stacked for phones.
type Three = [number, number, number];
const WIDE = { fov: 30, aspect: 1.6, camera: [-0.1, 7.5, 13.8] as Three, look: [0.05, 1.72, 0] as Three, crate: [-3.5, 0.35, 0.2] as Three, deck: [1.75, 0.55, -0.12] as Three, lamp: [5.6, -1.5, 0.12] as Three, lampSize: 1, lampPower: 95, wall: -3.6, rise: 2.3, slide: [3.25, 0] };
const TALL = { fov: 36, aspect: 0.462, camera: [0.1, 11.3, 17.2] as Three, look: [0.1, 0.35, 0] as Three, crate: [-0.7, -2.3, 0.08] as Three, deck: [0.12, 2.75, -0.05] as Three, lamp: [2.5, -3.3, 1.2] as Three, lampSize: 0.68, lampPower: 80, wall: -5.6, rise: 0.6, slide: [0, 2.6] };
const SLEEVE = 3.12;
const SPINDLE = -0.5; // where the middle of the platter is on the deck
const ON_PLATTER = 0.83;
const ARM = { rest: -0.08, start: -0.567, travel: -0.1 };
const BACK = -0.3; // how far records lean back in the crate, and forward once flipped past
const FORWARD = 0.5;

export async function createPlayer(host: HTMLElement, covers: Cover[], firstGenre: number, events: Events, still: boolean): Promise<Player> {
  const room = (name: string) => loadImage(`/off-duty/room/${name}.webp`);
  // Only the first kind of music has to be here before the page opens. The rest follow.
  const [firstCovers, [tableWood, deckWood, crateWood, plaster]] = await Promise.all([
    Promise.all(covers.map((c) => (c.genre === firstGenre ? loadImage(c.src) : null))),
    Promise.all(["table", "deck", "crate", "plaster"].map(room)),
  ]);
  const colours = covers.map(() => new THREE.Color("#8a4a22"));

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.NeutralToneMapping; // keeps the covers' own colours
  renderer.toneMappingExposure = 1.2;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false; // redrawn only while something moves
  host.append(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#0a0706");
  const pmrem = new THREE.PMREMGenerator(renderer);
  const soft = pmrem.fromScene(new RoomEnvironment(), 0.03);
  scene.environment = soft.texture;
  scene.environmentIntensity = 0.12;
  const camera = new THREE.PerspectiveCamera(30, 1, 1, 80);

  // ---- helpers
  const textures: THREE.Texture[] = [];
  const texture = (source: HTMLImageElement | HTMLCanvasElement | null, colour = true) => {
    const t = new THREE.Texture(source ?? undefined);
    if (source) t.needsUpdate = true;
    if (colour) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 16;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    textures.push(t);
    return t;
  };
  const material = (color: string, roughness = 0.5, metalness = 0, extra: THREE.MeshPhysicalMaterialParameters = {}) =>
    new THREE.MeshPhysicalMaterial({ color, roughness, metalness, dithering: true, ...extra });
  const add = (geometry: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], at: Three, parent: THREE.Object3D = scene) => {
    const mesh = new THREE.Mesh(geometry, m);
    mesh.position.set(...at);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const cylinder = (top: number, bottom: number, height: number, sides = 72) => new THREE.CylinderGeometry(top, bottom, height, sides);
  const block = (w: number, h: number, d: number, r = 0.05, detail = 4) => new RoundedBoxGeometry(w, h, d, detail, r);
  const group = (parent: THREE.Object3D = scene) => {
    const g = new THREE.Group();
    parent.add(g);
    return g;
  };

  // ---- the room
  const tableMap = texture(tableWood);
  tableMap.repeat.set(1.6, 2);
  const table = add(block(26, 0.5, 17, 0.06), material("#fff", 0.55, 0, { map: tableMap, specularIntensity: 0.5 }), [0, -0.25, 0]);
  table.castShadow = false;
  const bumps = texture(plaster, false);
  bumps.repeat.set(5, 2.5);
  const wall = add(new THREE.PlaneGeometry(44, 22), material("#5b4a48", 0.95, 0, { bumpMap: bumps, bumpScale: 0.7 }), [0, 8, 0]);
  wall.castShadow = false;

  // ---- the crate
  const crate = group();
  const planks = [0, 1, 2, 3].map((i) => {
    const map = texture(crateWood);
    map.repeat.set(1, 0.24);
    map.offset.set(i * 0.31, i * 0.25);
    return material("#fff", 0.62, 0, { map });
  });
  const [cw, cd] = [3.6, 3.9];
  let plank = 0;
  const wood = () => planks[plank++ % planks.length];
  for (const y of [0.38, 1.12])
    for (const side of [-1, 1]) {
      add(block(cw + 0.2, 0.6, 0.13, 0.02), wood(), [0, y, (side * cd) / 2], crate);
      add(block(cd, 0.6, 0.13, 0.02), wood(), [(side * cw) / 2, y, 0], crate).rotation.y = Math.PI / 2;
    }
  for (const x of [-1, 1]) for (const z of [-1, 1]) add(block(0.2, 1.5, 0.2, 0.02), wood(), [x * (cw / 2 - 0.12), 0.76, z * (cd / 2 - 0.15)], crate);
  add(new THREE.BoxGeometry(cw, 0.08, cd), wood(), [0, 0.06, 0], crate);

  const sleeveShape = new THREE.BoxGeometry(SLEEVE, SLEEVE, 0.05);
  const card = material("#e9e4da", 0.8);
  const cardBack = material("#26221f", 0.7);
  const sleeves = covers.map(({ genre }, i) => {
    const map = texture(firstCovers[i]);
    const front = material("#fff", 0.8, 0, { map, specularIntensity: 0.12 });
    const mesh = add(sleeveShape, [card, card, card, card, front, cardBack], [0, 0, 0], crate);
    mesh.visible = false;
    // where it is in the crate, how far it is pulled out for playing, and how far above the crate it still is
    return { mesh, map, genre, slot: 0, hover: 0, pose: { out: 0, away: 9 } };
  });
  covers.forEach(({ src }, i) => {
    const ready = firstCovers[i];
    if (ready) return colours[i].copy(coverColour(ready));
    loadImage(src)
      .then((image) => {
        sleeves[i].map.image = image;
        sleeves[i].map.needsUpdate = true;
        colours[i].copy(coverColour(image));
        if (i === current) moodTo.copy(colours[i]);
      })
      .catch(console.error);
  });
  covers.forEach((c, i) => (sleeves[i].slot = covers.slice(0, i).filter((o) => o.genre === c.genre).length));
  const indexOf = new Map<THREE.Object3D, number>(sleeves.map((s, i) => [s.mesh, i]));
  const countOf = (genre: number) => sleeves.filter((s) => s.genre === genre).length;

  // ---- the player
  const deck = group();
  const deckMap = texture(deckWood);
  deckMap.repeat.set(1, 0.7);
  const chrome = material("#d9d9dc", 0.2, 1, { envMapIntensity: 1 });
  const black = material("#151516", 0.42, 0.2);
  const steel = material("#cfcfd2", 0.28, 1);
  add(block(4.7, 0.5, 3.7, 0.09, 6), material("#fff", 0.34, 0, { map: deckMap, clearcoat: 0.6, clearcoatRoughness: 0.2 }), [0, 0.38, 0], deck);
  for (const x of [-1.9, 1.9]) for (const z of [-1.4, 1.4]) add(cylinder(0.24, 0.2, 0.16, 32), black, [x, 0.08, z], deck).castShadow = false;
  add(cylinder(1.6, 1.6, 0.15, 160), steel, [SPINDLE, 0.72, 0], deck);
  add(cylinder(0.03, 0.033, 0.12, 24), chrome, [SPINDLE, 0.86, 0], deck);
  const knob = add(cylinder(0.17, 0.18, 0.1, 48), steel, [1.78, 0.67, 1.25], deck);
  add(block(0.05, 0.015, 0.9, 0.006), black, [2.08, 0.635, 0.35], deck);
  add(block(0.17, 0.07, 0.1, 0.015), chrome, [2.08, 0.66, 0.5], deck);
  const buttons = new Set<THREE.Object3D>([knob]);

  const pivot = group(deck);
  pivot.position.set(1.72, 0, -1.1);
  add(cylinder(0.36, 0.38, 0.14), steel, [0, 0.69, 0], pivot).receiveShadow = false;
  add(cylinder(0.17, 0.19, 0.42, 48), black, [0, 0.96, 0], pivot);
  const arm = group(pivot);
  const reach = 2.325;
  const tube = new THREE.CatmullRomCurve3([[0, 0, -0.62], [0, 0, 0], [0, 0, reach * 0.45], [0.1, -0.015, reach * 0.72], [0.02, -0.03, reach - 0.36]].map((p) => new THREE.Vector3(...(p as Three))));
  add(new THREE.TubeGeometry(tube, 70, 0.034, 14), chrome, [0, 0, 0], arm);
  add(cylinder(0.16, 0.16, 0.32, 48), black, [0, 0, -0.62], arm).rotation.x = Math.PI / 2;
  add(cylinder(0.163, 0.163, 0.04, 48), chrome, [0, 0, -0.5], arm).rotation.x = Math.PI / 2;
  const head = group(arm);
  head.position.set(0, -0.05, reach - 0.17);
  head.rotation.set(0.07, -0.12, 0);
  add(block(0.17, 0.035, 0.44, 0.012), black, [0, 0.03, 0], head);
  add(block(0.14, 0.09, 0.25, 0.02), material("#e8562a", 0.35, 0, { clearcoat: 0.5 }), [0, -0.035, 0.06], head);
  add(cylinder(0.006, 0.003, 0.1, 8), chrome, [0, -0.1, 0.15], head).rotation.x = -0.4;

  // ---- records. The grooves stretch the light into rays, as on real vinyl.
  const strip = document.createElement("canvas");
  strip.width = 2048;
  strip.height = 4;
  const sg = strip.getContext("2d")!;
  for (let x = 0; x < 2048; x++) {
    const gap = [0.36, 0.49, 0.63, 0.75, 0.88].some((b) => Math.abs(x / 2048 - b) < 0.0045); // the bands between songs
    const v = gap ? 128 : 128 + Math.sin(x * 1.5) * 70 + between(-34, 34);
    sg.fillStyle = `rgb(${v},${v},${v})`;
    sg.fillRect(x, 0, 1, 4);
  }
  const grooves = texture(strip, false);
  const ring = (inner: number, outer: number, along: boolean) => {
    const g = new THREE.RingGeometry(inner, outer, 160, along ? 6 : 1);
    const { position, uv } = g.attributes;
    const tangent: number[] = [];
    for (let i = 0; i < position.count; i++) {
      const [x, y] = [position.getX(i), position.getY(i)];
      const r = Math.hypot(x, y);
      if (along) uv.setXY(i, (r - inner) / (outer - inner), 0.5);
      tangent.push(-y / r, x / r, 0, 1);
    }
    g.setAttribute("tangent", new THREE.Float32BufferAttribute(tangent, 4));
    return g.rotateX(-Math.PI / 2);
  };
  const shapes = { face: ring(0.5, 1.485, true), label: ring(0.036, 0.5, false), body: cylinder(1.5, 1.5, 0.03, 160) };
  const face = material("#0a0a0b", 0.34, 0, { bumpMap: grooves, bumpScale: 1.1, clearcoat: 0.3, clearcoatRoughness: 0.2, anisotropy: 0.9, specularIntensity: 0.75 });
  const edge = material("#0b0b0c", 0.35);
  const makeRecord = () => {
    const g = group();
    add(shapes.body, edge, [0, -0.016, 0], g);
    add(shapes.face, face, [0, 0.001, 0], g).castShadow = false;
    const back = add(shapes.face, face, [0, -0.033, 0], g);
    back.rotation.x = Math.PI;
    back.castShadow = false;
    const label = material("#fff", 0.62);
    const turning = add(shapes.label, label, [0, 0.003, 0], g);
    turning.castShadow = false;
    g.visible = false;
    // where it is on its way from the crate (0) to the player (1)
    return { group: g, turning, label, from: { position: new THREE.Vector3(), turn: new THREE.Quaternion() }, path: { slide: 0, fly: 1, lift: 0, leave: 0 }, owner: -1 };
  };
  let record = makeRecord();
  let leaving = makeRecord();

  // ---- the lamp. Brass needs something to reflect: a dark room with a few soft windows of light.
  const studio = new THREE.Scene();
  studio.background = new THREE.Color("#120b08");
  const panes: [string, number, number, number, Three][] = [
    ["#ffe3bd", 7, 2.2, 7, [-6, 3, 5]], ["#ffd2a0", 4, 1, 8, [5, 2, 6]], ["#ff9a55", 2.2, 9, 3, [0, -5, 2]], ["#ffe9d0", 5, 6, 1.2, [0, 7, 1]],
    ["#ffd9a8", 1.5, 7, 4, [1, 6, -5]], ["#ffe2ba", 0.9, 14, 2.5, [0, 4, -8]], ["#c02848", 1.6, 5, 5, [-8, 0, -3]], ["#7a4a2a", 0.8, 12, 6, [0, -2, 9]],
  ];
  for (const [colour, power, w, h, at] of panes) {
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(colour).multiplyScalar(power), side: THREE.DoubleSide }));
    pane.position.set(...at);
    pane.lookAt(0, 0, 0);
    studio.add(pane);
  }
  const reflections = pmrem.fromScene(studio, 0.012);
  studio.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    o.geometry.dispose();
    o.material.dispose();
  });
  const brass = material("#e2b660", 0.19, 1, { envMap: reflections.texture, side: THREE.DoubleSide });
  const lamp = group();
  const lathe = (points: [number, number][], m: THREE.Material, parent: THREE.Object3D = lamp) =>
    add(new THREE.LatheGeometry(new THREE.SplineCurve(points.map((p) => new THREE.Vector2(...p))).getPoints(40), 96), m, [0, 0, 0], parent);
  add(cylinder(0.98, 1.02, 0.1, 96), brass, [0, 0.05, 0], lamp);
  lathe([[0.97, 0.1], [0.93, 0.15], [0.6, 0.19], [0.22, 0.23], [0.11, 0.34], [0.075, 0.5]], brass);
  const neck = new THREE.CatmullRomCurve3([[0, 0.3, 0], [0, 1.6, 0], [0, 3.1, 0], [-0.12, 3.95, 0.05], [-0.62, 4.5, 0.18], [-1.22, 4.52, 0.34], [-1.6, 4.2, 0.45]].map((p) => new THREE.Vector3(...(p as Three))));
  add(new THREE.TubeGeometry(neck, 110, 0.062, 18), brass, [0, 0, 0], lamp);
  add(cylinder(0.095, 0.095, 0.14, 40), brass, [0, 1.2, 0], lamp);
  const shade = group(lamp);
  shade.position.set(-1.6, 4.2, 0.45);
  shade.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), new THREE.Vector3(-0.5, -0.8, 0.42).normalize());
  add(cylinder(0.15, 0.17, 0.3, 48), brass, [0, -0.02, 0], shade);
  lathe([[0.13, -0.14], [0.3, -0.19], [0.62, -0.36], [0.87, -0.66], [1, -1.02]], brass, shade).receiveShadow = false; // its own shadow would speckle it
  add(new THREE.TorusGeometry(1, 0.024, 14, 110), brass, [0, -1.02, 0], shade).rotation.x = Math.PI / 2;
  const glow = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    vertexShader: "varying float y; void main() { y = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `varying float y; void main() {
      gl_FragColor = vec4(mix(vec3(2.6, 1.35, 0.5), vec3(0.95, 0.4, 0.11), smoothstep(0.0, 0.42, abs(y + 0.62))), 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  });
  lathe([[0.12, -0.17], [0.29, -0.22], [0.6, -0.39], [0.85, -0.68], [0.975, -1]], glow, shade).castShadow = false;
  add(new THREE.SphereGeometry(0.25, 32, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 7.2, 4.8) }), [0, -0.7, 0], shade).castShadow = false;
  // the haze around the bulb
  const haze = document.createElement("canvas");
  haze.width = haze.height = 128;
  const hg = haze.getContext("2d")!;
  const fade = hg.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [at, a] of [[0, 0.55], [0.18, 0.3], [0.45, 0.09], [0.75, 0.02], [1, 0]]) fade.addColorStop(at, `rgba(255,176,96,${a})`);
  hg.fillStyle = fade;
  hg.fillRect(0, 0, 128, 128);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture(haze), blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true, opacity: 0.16 }));
  halo.position.set(0, -0.8, 0);
  halo.scale.setScalar(4);
  shade.add(halo);

  // ---- light
  const spot = (colour: string, power: number, angle: number, blur: number, shadows = true) => {
    const l = new THREE.SpotLight(colour, power, 0, angle, 0.8, 2);
    l.castShadow = shadows;
    l.shadow.mapSize.set(2048, 2048);
    l.shadow.radius = blur;
    l.shadow.bias = -0.0006;
    l.shadow.normalBias = 0.03;
    l.shadow.camera.near = 1;
    scene.add(l, l.target);
    return l;
  };
  const key = spot("#fff0e0", 330, 0.55, 2.2);
  key.position.set(3.5, 8.5, -1.5);
  key.target.position.set(0.6, 0.6, 0.6);
  const onCrate = spot("#fff6ec", 400, 0.3, 2.2);
  const cool = spot("#5d78ff", 150, 0.7, 1, false);
  cool.position.set(-6, 7, 5);
  cool.target.position.set(-1, 0.5, 0);
  const bulb = spot("#ffd9b0", 78, 1.22, 2.5);
  bulb.penumbra = 0.25;
  bulb.shadow.mapSize.set(2048, 2048);
  bulb.shadow.camera.near = 0.35;
  // the colours of whatever is playing, on the wall
  const mood = new THREE.PointLight("#e01440", 26, 0, 2);
  const mood2 = new THREE.PointLight("#e01440", 0, 0, 2);
  scene.add(mood, mood2);
  const moodFrom = new THREE.Color("#e01440");
  const moodTo = new THREE.Color("#e01440");
  const moodMix = { at: 1 };

  // ---- state
  const time = timeline();
  const speed = still ? 6 : 1; // reduced motion: the same steps, over almost at once
  const needle = { angle: ARM.rest, lift: 0.16 };
  const motor = { speed: 0 };
  const flip = { at: 0, to: 0 }; // which record is at the front of the crate
  let L: typeof WIDE = WIDE;
  let genre = -1;
  let current = -1;
  let playing = false;
  let playedFor = 0;
  let hovered = -1;
  let swaps = 0;
  let stale = 2; // frames of shadows still to redraw

  const v = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const face90 = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
  const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

  // Where a sleeve sits in the crate: leaning back until it is flipped past, then forward.
  const poseSleeve = (s: (typeof sleeves)[number]) => {
    const d = s.slot - flip.at;
    const k = easeInOut(clamp(-d, 0, 1));
    const behind = Math.max(0, d);
    const tilt = BACK + (FORWARD - BACK) * k + Math.sin(s.slot * 12.9) * 0.012;
    const foot = { y: 0.13 + Math.min(behind * 0.09, 0.62) - k * 0.5, z: 0.55 - behind * 0.29 + k * (0.42 + Math.max(0, -d - 1) * 0.03) };
    const along = SLEEVE / 2 + s.pose.out + s.hover * 0.22;
    s.mesh.rotation.set(tilt, Math.sin(s.slot * 7.3) * 0.01, Math.sin(s.slot * 4.1) * 0.01);
    s.mesh.position.set(Math.sin(s.slot * 3.7) * 0.05, foot.y + Math.cos(tilt) * along + s.pose.away, foot.z + Math.sin(tilt) * along);
  };

  const showGenre = (next: number) => {
    if (next === genre) return;
    sleeves.forEach((s) => {
      if (s.genre !== next && s.genre !== genre) return;
      time.stop(s.pose);
      if (s.genre === genre) {
        time.move(s.pose, { away: 8, out: 0 }, 0.5, s.slot * 0.03, easeIn);
      } else {
        s.mesh.visible = true;
        s.pose.out = 0;
        s.pose.away = 8;
        const n = countOf(next);
        time.move(s.pose, { away: 0 }, 0.65, (genre < 0 ? 0.1 : 0.45) + (n - 1 - s.slot) * 0.06, easeOut);
      }
    });
    const gone = genre;
    if (gone >= 0) time.after(0.8, () => sleeves.forEach((s) => { if (s.genre === gone && gone !== genre) s.mesh.visible = false; }));
    genre = next;
    flip.at = flip.to = 0;
    hovered = -1;
  };

  const placeRecord = (r: typeof record) => {
    if (!r.group.visible) return;
    const { path, from } = r;
    v.set(SPINDLE, ON_PLATTER, 0).applyAxisAngle(scene.up, deck.rotation.y).add(deck.position);
    if (path.fly < 1) {
      const s = sleeves[r.owner];
      crate.updateMatrixWorld();
      s.mesh.updateMatrixWorld();
      if (path.fly === 0) {
        from.position.set(L.slide[0] * path.slide, L.slide[1] * path.slide, 0).applyMatrix4(s.mesh.matrixWorld);
        s.mesh.getWorldQuaternion(from.turn).multiply(face90);
      }
      const f = path.fly;
      r.group.position.lerpVectors(from.position, v, f);
      r.group.position.y += Math.sin(Math.PI * f) * 1.1;
      r.group.quaternion.slerpQuaternions(from.turn, q.identity(), f);
    } else {
      r.group.position.copy(v);
      r.group.quaternion.identity();
    }
    r.group.position.y += path.lift;
    r.group.position.z += path.leave * 11;
    r.group.position.x += path.leave * 1.5;
  };

  const putOn = (i: number) => {
    const first = current < 0;
    const newGenre = sleeves[i].genre !== genre;
    const turnNo = ++swaps; // a quicker click cancels what this swap still had planned
    if (!first) {
      time.stop(sleeves[current].pose);
      time.move(sleeves[current].pose, { out: 0, away: 0 }, 0.4);
    }
    showGenre(sleeves[i].genre);
    flip.to = sleeves[i].slot;
    current = i;
    playing = true;
    playedFor = 0;

    // the arm lifts away and the platter slows down
    time.stop(needle, motor, record.path, leaving.path, moodMix);
    leaving.group.visible = false;
    time.move(needle, { lift: 0.16 }, 0.25);
    time.move(needle, { angle: ARM.rest }, 0.55, 0.2);
    time.move(motor, { speed: 0 }, 0.6);

    // the old record is taken off, towards us
    [record, leaving] = [leaving, record];
    if (!first && leaving.path.fly === 1) {
      const { group: old, path } = leaving;
      old.visible = true;
      time.move(path, { lift: 1.3 }, 0.4, 0.45, easeOut);
      time.move(path, { leave: 1 }, 0.8, 0.65, easeIn);
      time.after(1.5, () => { if (turnNo === swaps) old.visible = false; });
    } else leaving.group.visible = false;

    // the new one rises out of the crate, slides from its sleeve and flies over
    const start = newGenre ? 1.15 : first ? 0.15 : 0.35;
    const { path, label } = record;
    label.map = sleeves[i].map;
    label.needsUpdate = true;
    record.owner = i;
    const mine = record;
    mine.group.visible = false;
    Object.assign(path, { slide: 0, fly: 0, lift: 0, leave: 0 });
    const { pose } = sleeves[i];
    time.move(pose, { out: L.rise }, 0.55, start);
    time.after(start + 0.4, () => { if (turnNo === swaps) mine.group.visible = true; });
    time.move(path, { slide: 1 }, 0.55, start + 0.45);
    time.move(path, { lift: 0.5 }, 0.5, start + 1.1, easeOut);
    time.move(path, { fly: 1 }, 0.95, start + 1);
    time.move(path, { lift: 0 }, 0.4, start + 1.9, easeIn);
    time.move(pose, { out: 0 }, 0.6, start + 1.15);

    const landed = start + 2.3;
    time.move(motor, { speed: 1 }, 0.8, landed, linear);
    time.move(needle, { angle: ARM.start }, 0.75, landed + 0.05);
    time.move(needle, { lift: 0 }, 0.3, landed + 0.8);
    moodFrom.copy(mood.color);
    moodTo.copy(colours[i]);
    moodMix.at = 0;
    time.move(moodMix, { at: 1 }, 1.6, start + 1);
    return (landed + 1) / speed;
  };

  const setPlaying = (on: boolean) => {
    if (current < 0 || on === playing) return;
    playing = on;
    time.stop(needle, motor);
    if (on) {
      time.move(motor, { speed: 1 }, 0.8, 0, linear);
      time.move(needle, { angle: ARM.start }, 0.6, 0.1);
      time.move(needle, { lift: 0 }, 0.3, 0.7);
    } else {
      time.move(needle, { lift: 0.16 }, 0.2);
      time.move(needle, { angle: ARM.rest }, 0.6, 0.2);
      time.move(motor, { speed: 0 }, 1.2);
    }
  };

  // ---- layout
  const eye = new THREE.Vector3();
  const look = new THREE.Vector3();
  let quality = 1; // only slow devices go below 1, and never below what their screen can show clearly
  const resize = () => {
    const w = host.clientWidth;
    const h = host.clientHeight;
    if (!w || !h) return;
    const tall = w / h < 0.9;
    L = tall ? TALL : WIDE;
    renderer.setPixelRatio(Math.min(3, Math.max(1.5, devicePixelRatio * (devicePixelRatio < 2 ? 1.5 : 1))) * quality);
    renderer.setSize(w, h);
    const back = Math.max(1, L.aspect / (w / h)); // step back until the whole scene fits across
    look.set(...L.look);
    eye.set(...L.camera).sub(look).multiplyScalar(back).add(look);
    camera.fov = L.fov;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    wall.position.z = L.wall;
    crate.position.set(L.crate[0], 0, L.crate[1]);
    crate.rotation.y = L.crate[2];
    crate.scale.setScalar(tall ? 0.92 : 1);
    deck.position.set(L.deck[0], 0, L.deck[1]);
    deck.rotation.y = L.deck[2];
    lamp.position.set(L.lamp[0], 0, L.lamp[1]);
    lamp.rotation.y = L.lamp[2];
    lamp.scale.setScalar(L.lampSize);
    lamp.updateMatrixWorld(true);
    bulb.position.set(0, -0.72, 0);
    shade.localToWorld(bulb.position);
    bulb.target.position.set(0, -3, 0);
    shade.localToWorld(bulb.target.position);
    bulb.intensity = L.lampPower;
    onCrate.position.set(-0.5, 9, 7);
    onCrate.target.position.set(L.crate[0], 1.5, L.crate[1]);
    mood.position.set(-6.4, 4.4, L.wall + 2.4);
    mood2.position.set(tall ? 0 : 0.2, tall ? 6 : 5.4, L.wall + 1.5);
    stale = 2;
    if (tall) events.titleBox(null);
    else {
      const scale = h / back / 900;
      events.titleBox({ left: w / 2 - 172 * scale, top: h / 2 - 300 * scale, width: 440 * scale, scale });
    }
  };

  // ---- pointer: scroll or drag to flip through the crate, tap a record to play it
  const ray = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const sway = { x: 0, y: 0, tx: 0, ty: 0 };
  const canvas = renderer.domElement;
  const under = (e: MouseEvent) => {
    pointer.set((e.offsetX / host.clientWidth) * 2 - 1, 1 - (e.offsetY / host.clientHeight) * 2);
    ray.setFromCamera(pointer, camera);
    return ray.intersectObjects(scene.children, true).find((h) => h.object.visible && !(h.object instanceof THREE.Sprite))?.object;
  };
  const flipTo = (to: number) => (flip.to = clamp(to, 0, countOf(genre) - 1));
  let wheel = 0;
  let wheelAt = 0;
  canvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    if (e.timeStamp - wheelAt > 250) wheel = 0;
    wheelAt = e.timeStamp;
    wheel += (Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX) * (e.deltaMode === 1 ? 33 : 1);
    const steps = Math.trunc(wheel / 70);
    if (!steps) return;
    wheel -= steps * 70;
    flipTo(Math.round(flip.to) + clamp(steps, -1, 1));
  }, { passive: false });
  let drag: { x: number; y: number; from: number; moved: boolean; id: number } | null = null;
  canvas.addEventListener("pointerdown", (e) => {
    drag = { x: e.clientX, y: e.clientY, from: flip.to, moved: false, id: e.pointerId };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "touch") {
      sway.tx = (e.clientX / host.clientWidth) * 2 - 1;
      sway.ty = (e.clientY / host.clientHeight) * 2 - 1;
    }
    if (drag && drag.id === e.pointerId) {
      const [dx, dy] = [e.clientX - drag.x, e.clientY - drag.y];
      if (!drag.moved && Math.hypot(dx, dy) < 9) return;
      drag.moved = true;
      flipTo(drag.from + (Math.abs(dy) > Math.abs(dx) ? dy : -dx) / 62);
      canvas.style.cursor = "grabbing";
      return;
    }
    if (e.pointerType === "touch") return;
    const object = under(e);
    hovered = object ? (indexOf.get(object) ?? -1) : -1;
    canvas.style.cursor = hovered >= 0 || (object && buttons.has(object) && current >= 0) ? "pointer" : "";
  });
  const drop = () => {
    if (drag?.moved) flipTo(Math.round(flip.to));
    canvas.style.cursor = "";
  };
  canvas.addEventListener("pointerup", (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const tapped = !drag.moved;
    drop();
    drag = null;
    if (!tapped || e.button) return;
    const object = under(e);
    if (!object) return;
    const i = indexOf.get(object);
    if (i !== undefined) {
      if (i === current) events.toggle();
      else events.chooseRecord(i);
    } else if (buttons.has(object) && current >= 0) events.toggle();
  });
  canvas.addEventListener("pointercancel", () => {
    drop();
    drag = null;
  });
  canvas.addEventListener("pointerleave", () => {
    hovered = -1;
    sway.tx = sway.ty = 0;
  });

  // ---- every frame
  let last = 0;
  let turn = 0;
  let seen = 0;
  let pace = 0;
  let slowest = 0;
  let settled = false;
  renderer.setAnimationLoop((ms: number) => {
    const gap = last ? (ms - last) / 1000 : 0;
    const dt = Math.min(0.1, gap);
    last = ms;
    // A device that can't keep up draws fewer pixels. If that doesn't make it faster, something else sets the pace
    // (battery saver runs at 30 frames a second), so it goes back to full sharpness and stays there.
    if (!settled && gap > 0 && gap < 0.2 && ++seen > 40) {
      pace += gap;
      if (seen === 100) {
        const average = pace / 60;
        const before = quality;
        if (slowest && average > slowest * 0.88) {
          quality = 1;
          settled = true;
        } else if (average > 0.024 && quality === 1) {
          slowest = average;
          quality = 0.67;
        } else slowest = 0;
        seen = pace = 0;
        if (quality !== before) resize();
      }
    }
    const moving = time.busy;
    time.step(dt * speed);
    const before = flip.at;
    flip.at += (flip.to - flip.at) * (1 - Math.exp(-dt * (still ? 60 : 9)));
    if (Math.abs(flip.to - flip.at) < 0.001) flip.at = flip.to;
    let lifting = false;
    sleeves.forEach((s, i) => {
      if (!s.mesh.visible) return;
      const to = i === hovered && !drag ? 1 : 0;
      if (Math.abs(to - s.hover) > 0.002) lifting = true;
      s.hover += (to - s.hover) * (1 - Math.exp(-dt * 12));
      poseSleeve(s);
    });
    placeRecord(record);
    placeRecord(leaving);
    if (!still) turn -= motor.speed * dt * SPIN;
    if (playing && motor.speed > 0.9) playedFor += dt;
    record.turning.rotation.y = turn;
    arm.rotation.y = needle.angle + (playing ? Math.min(1.2, playedFor / PREVIEW_SECONDS) * ARM.travel : 0);
    arm.position.y = 1.15 + needle.lift; // the needle's height over the record
    arm.rotation.x = -needle.lift * 0.12;
    mood.color.lerpColors(moodFrom, moodTo, moodMix.at);
    mood2.color.copy(mood.color);
    mood2.intensity = current < 0 || L === TALL ? 0 : 9;

    if (!still) {
      const ease = 1 - Math.exp(-dt * 3);
      sway.x += (sway.tx - sway.x) * ease;
      sway.y += (sway.ty - sway.y) * ease;
    }
    camera.position.set(eye.x + sway.x * 0.45, eye.y - sway.y * 0.3, eye.z);
    camera.lookAt(look);

    if (moving || lifting || before !== flip.at) stale = 2;
    if (stale > 0) {
      renderer.shadowMap.needsUpdate = true;
      stale--;
    }
    renderer.render(scene, camera);
  });

  const watcher = new ResizeObserver(resize);
  watcher.observe(host);
  resize();
  showGenre(firstGenre);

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
      soft.dispose();
      reflections.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
