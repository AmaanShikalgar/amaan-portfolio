import * as THREE from "three";
import { SERIF, fontsReady, span } from "../intro/shared";

// The scroll-driven opening. Everything is a function of scroll progress p (0 → 1), so scrolling back
// up plays it in reverse:
//   Amaan and the robot start apart  →  scrolling brings their hands almost together  →  the painting
//   blasts into particles  →  they fly straight to the nav bar and become the name there  →  the page
//   fades in where it stands.

// The painting is three pieces, each 1536 × 1024 painting pixels in full and cropped to what it holds:
// the sky, then the robot, then Amaan. `x`, `y`, `w`, `h` say where the crop sits in the painting.
const PIECES = {
  sky: { x: 0, y: 0, w: 1536, h: 1024 },
  robot: { x: 793, y: 5, w: 743, h: 892 },
  man: { x: 0, y: 277, w: 887, h: 747 },
} as const;
type Piece = keyof typeof PIECES;
const ORDER: Piece[] = ["sky", "robot", "man"];
// The point each piece is placed by: the two fingertips, and the gap between them for the sky.
const ANCHOR = { sky: [783, 420], robot: [793, 413], man: [767, 430] } as const;

// Each piece comes in three widths. The boot script (../intro/boot.ts) makes the same choice early,
// preloads them and leaves the width in window.__heroWidth.
export function heroImageWidth() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const need = 1536 * Math.max(w / 1536, h / 1024) * 1.2 * Math.min(window.devicePixelRatio || 1, 2);
  return need <= 1800 ? 1536 : need <= 2600 || w < 700 ? 2304 : 3072;
}

// Scroll timeline.
export const T = {
  touch: 0.38, // the two hands all but meet
  swapA: 0.39, // particles take over from the painting
  swapB: 0.403,
  burstA: 0.393, // the painting blasts apart
  burstB: 0.6,
  flyA: 0.49, // the particles fly to the nav bar
  flyB: 1,
  navA: 0.555, // the nav bar fades in, waiting for its name
  navB: 0.67,
  landA: 0.925, // the real name takes over from the particles
  landB: 0.965,
  open: 0.965, // the page fades in where it stands (.hero-canvas in globals.css)
};

export type StageHandle = { dispose: () => void };

const smooth = (x: number) => x * x * (3 - 2 * x);

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

const pointVert = /* glsl */ `
attribute vec3 aColor;
attribute vec2 aLogo;
attribute vec4 aRand;
uniform float uBurst;
uniform float uVmin;
uniform vec2 uCenter;
uniform vec2 uScreen;
uniform float uFly;
uniform float uTime;
uniform float uCell;
uniform float uDot;
uniform float uDpr;
uniform float uLand;
varying vec3 vColor;
varying float vRound;
varying float vAlpha;
float eio(float x) { return x < 0.5 ? 4.0 * x * x * x : 1.0 - pow(-2.0 * x + 2.0, 3.0) / 2.0; }
void main() {
  // The blast: every piece of paint is thrown away from the hands, the nearest ones hardest.
  vec2 p0 = position.xy;
  vec2 away = p0 - uCenter;
  float dist = length(away);
  vec2 dirOut = dist > 0.001 ? away / dist : vec2(1.0, 0.0);
  float ang = (aRand.z - 0.5) * 1.2;
  dirOut = vec2(dirOut.x * cos(ang) - dirOut.y * sin(ang), dirOut.x * sin(ang) + dirOut.y * cos(ang));
  float late = 0.22 * clamp(dist / uScreen.x, 0.0, 1.0) + aRand.w * 0.1; // it spreads outward from the hands
  float b = 1.0 - pow(1.0 - clamp((uBurst - late) / (1.0 - late), 0.0, 1.0), 3.0);
  float throwLen = (uVmin * 0.14 + 0.4 * dist + uVmin * 0.3 * exp(-dist / (uVmin * 0.25))) * (0.4 + 1.2 * aRand.y);
  vec2 drift = vec2(sin(uTime * 0.5 + aRand.x * 6.283), cos(uTime * 0.4 + aRand.z * 6.283)) * 10.0;
  vec2 p1 = p0 + dirOut * throwLen * b + drift * b;

  // Then it streams into the name in the nav bar, nearest first, along one long curve.
  float far = clamp(length(p0 - aLogo) / length(uScreen), 0.0, 1.0);
  float wait = far * 0.42 + aRand.x * 0.16;
  float e = clamp((uFly - wait) / (1.0 - 0.58), 0.0, 1.0);
  float ee = eio(e);
  vec2 dir = aLogo - p1;
  float arc = sin(3.14159 * ee);
  vec2 p = mix(p1, aLogo, ee);
  p += vec2(-dir.y, dir.x) * (0.24 + (aRand.y - 0.5) * 0.13) * arc;
  p += vec2(sin(uTime * 0.7 + aRand.z * 6.283), cos(uTime * 0.6 + aRand.w * 6.283)) * 14.0 * arc;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 0.0, 1.0);
  float size = mix(uCell + 1.5, uDot * (0.7 + 1.6 * aRand.z * aRand.z), b);
  gl_PointSize = mix(size, 1.1, smoothstep(0.72, 1.0, ee)) * uDpr;
  // It keeps the painting's colours all the way, turning to ink only as it lands.
  vColor = mix(aColor, vec3(0.09, 0.094, 0.106), smoothstep(0.965, 1.0, ee));
  vRound = smoothstep(0.0, 0.3, b);
  vAlpha = 1.0 - uLand;
}`;

const pointFrag = /* glsl */ `
uniform float uSwap;
varying vec3 vColor;
varying float vRound;
varying float vAlpha;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d = mix(max(abs(c.x), abs(c.y)), length(c), vRound);
  if (d > 0.5) discard;
  gl_FragColor = vec4(vColor, vAlpha * uSwap);
}`;

// Sample a line of text drawn in the site's serif into points (screen pixels).
function textPoints(text: string, fontPx: number, cx: number, cy: number) {
  const g = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
  g.font = `${fontPx}px ${SERIF}`;
  const w = Math.ceil(g.measureText(text).width) + 8;
  const h = Math.ceil(fontPx * 1.25);
  g.canvas.width = w;
  g.canvas.height = h;
  g.font = `${fontPx}px ${SERIF}`;
  g.textBaseline = "middle";
  g.fillText(text, 4, h / 2);
  const data = g.getImageData(0, 0, w, h).data;
  const pts: number[] = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (data[(y * w + x) * 4 + 3] > 128) pts.push(cx - w / 2 + x + 0.5, cy - h / 2 + y + 0.5);
  return pts;
}

export async function runStage(
  canvas: HTMLCanvasElement,
  progress: () => number,
  onProgress: (p: number) => void,
  startAt: () => number,
): Promise<StageHandle> {
  const width = (window as Window & { __heroWidth?: number }).__heroWidth ?? heroImageWidth();
  const [images] = await Promise.all([Promise.all(ORDER.map((n) => loadImage(`/hero/morning-${n}-${n === "sky" ? Math.min(width, 2304) : width}.webp`))), fontsReady()]);

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    premultipliedAlpha: false,
    powerPreference: "high-performance",
  });
  const dpr = Math.min(window.devicePixelRatio, 2);
  renderer.setPixelRatio(dpr);
  // Transparent: the paper behind the canvas (CSS) shows through, in exactly the page's colour.
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.autoClear = false;

  // --- The painting: three flat pieces, one behind the other. Everything is placed in screen pixels.
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(0, 1, 0, -1, -10, 10);
  const pieces = ORDER.map((name, i) => {
    const map = new THREE.Texture(images[i]);
    map.colorSpace = THREE.SRGBColorSpace;
    map.generateMipmaps = true;
    map.minFilter = THREE.LinearMipmapLinearFilter;
    map.needsUpdate = true;
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ map, transparent: true, depthTest: false, depthWrite: false }),
    );
    mesh.renderOrder = i;
    scene.add(mesh);
    return { name, mesh, map };
  });

  // --- The particles.
  const pScene = new THREE.Scene();
  const pMat = new THREE.ShaderMaterial({
    vertexShader: pointVert,
    fragmentShader: pointFrag,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      uBurst: { value: 0 },
      uVmin: { value: 800 },
      uCenter: { value: new THREE.Vector2() },
      uScreen: { value: new THREE.Vector2(1, 1) },
      uFly: { value: 0 },
      uTime: { value: 0 },
      uCell: { value: 6 },
      uDot: { value: 2.5 },
      uDpr: { value: dpr },
      uLand: { value: 0 },
      uSwap: { value: 0 },
    },
  });
  let points: THREE.Points | null = null;

  let vw = 1;
  let vh = 1;

  // Place the painting for progress p. (The boot script does the same sums for p = 0, for the still poster.)
  const touch = new THREE.Vector2(); // the gap between the fingertips, on screen
  function pose(p: number) {
    const k = smooth(span(p, 0, T.touch)); // how close the hands are
    const z = smooth(span(p, T.touch * 0.2, T.touch)); // a slow push in
    const cover = Math.max(vw / 1536, vh / 1024);
    const mix = (a: number, b: number, t: number) => a + (b - a) * t;
    const put = (name: Piece, x: number, y: number, scale: number) => {
      const { mesh } = pieces[ORDER.indexOf(name)];
      const c = PIECES[name];
      mesh.scale.set(c.w * scale, c.h * scale, 1);
      mesh.position.set(x + (c.x + c.w / 2 - ANCHOR[name][0]) * scale, -(y + (c.y + c.h / 2 - ANCHOR[name][1]) * scale), 0);
    };
    if (vw / vh < 0.9) {
      // Tall screens: the robot starts above and Amaan below, so both faces show.
      touch.set(vw * 0.5, vh * 0.47);
      const s = mix(vh / 1480, vh / 1040, k);
      put("sky", touch.x, touch.y, cover * mix(1.12, 1.24, z));
      put("robot", mix(vw * 0.23, touch.x + 9, k), mix(vh * 0.35, touch.y - 3, k), s);
      put("man", mix(vw * 0.77, touch.x - 9, k), mix(vh * 0.62, touch.y + 3, k), s);
    } else {
      touch.set(vw * 0.51, vh * 0.43);
      const s = cover * mix(1.03, 1.2, z);
      const apart = (1 - k) * vw * 0.055;
      put("sky", touch.x, touch.y, cover * mix(1.06, 1.13, z));
      put("robot", touch.x + 11 + apart, touch.y - 4 - apart * 0.16, s);
      put("man", touch.x - 11 - apart, touch.y + 4 + apart * 0.12, s);
    }
  }

  // Build the particles: one per cell of a grid over the screen, coloured by rendering the scene at the
  // moment of the swap and reading the pixels back.
  function buildParticles() {
    const cols = vw < 700 ? 170 : 340;
    const rows = Math.round((cols * vh) / vw);
    const rw = cols * 2;
    const rh = rows * 2;
    const rt = new THREE.WebGLRenderTarget(rw, rh);
    rt.texture.colorSpace = THREE.SRGBColorSpace;
    pose(T.touch);
    renderer.setRenderTarget(rt);
    renderer.clear();
    renderer.render(scene, camera);
    const buf = new Uint8Array(rw * rh * 4);
    renderer.readRenderTargetPixels(rt, 0, 0, rw, rh, buf);
    renderer.setRenderTarget(null);
    rt.dispose();

    // The logo in the header, where the name ends up.
    const logo = document.querySelector<HTMLElement>('header a[href="#top"]');
    const r = logo?.getBoundingClientRect();
    const lf = logo ? parseFloat(getComputedStyle(logo).fontSize) : 20;
    const name = textPoints("Amaan Shikalgar", lf, r ? r.left + r.width / 2 : 120, r ? r.top + r.height / 2 : 28);

    const n = cols * rows;
    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    const logoT = new Float32Array(n * 2);
    const rand = new Float32Array(n * 4);
    for (let k = 0; k < n; k++) {
      const y = Math.floor(k / cols);
      const x = k % cols;
      pos[k * 3] = ((x + 0.5) / cols) * vw;
      pos[k * 3 + 1] = -((y + 0.5) / rows) * vh;
      // Average the 2×2 block (render target rows start at the bottom).
      const sx = x * 2;
      const sy = (rows - 1 - y) * 2;
      for (let c = 0; c < 3; c++) {
        let sum = 0;
        for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) sum += buf[((sy + dy) * rw + sx + dx) * 4 + c];
        col[k * 3 + c] = sum / 4 / 255;
      }
      const m = Math.floor((Math.random() * name.length) / 2) * 2;
      logoT[k * 2] = name[m];
      logoT[k * 2 + 1] = -name[m + 1];
      for (let c = 0; c < 4; c++) rand[k * 4 + c] = Math.random();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
    geo.setAttribute("aLogo", new THREE.BufferAttribute(logoT, 2));
    geo.setAttribute("aRand", new THREE.BufferAttribute(rand, 4));
    if (points) {
      points.geometry.dispose();
      pScene.remove(points);
    }
    points = new THREE.Points(geo, pMat);
    points.frustumCulled = false;
    pScene.add(points);
    pMat.uniforms.uCell.value = vw / cols;
    pMat.uniforms.uVmin.value = Math.min(vw, vh);
    pMat.uniforms.uScreen.value.set(vw, vh);
    pMat.uniforms.uCenter.value.set(touch.x, -touch.y);
    pMat.uniforms.uDot.value = Math.max(2.2, vw / 480);
  }

  function resize() {
    vw = window.innerWidth;
    vh = window.innerHeight;
    renderer.setSize(vw, vh, false);
    camera.right = vw;
    camera.bottom = -vh;
    camera.updateProjectionMatrix();
    buildParticles();
  }
  resize();

  // Ignore the small height changes from a phone's address bar showing and hiding.
  let lastW = vw;
  let lastH = vh;
  let resizeTimer = 0;
  const onResize = () => {
    clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (w === lastW && Math.abs(h - lastH) < 140) return;
      lastW = w;
      lastH = h;
      resize();
      wake();
    }, 150);
  };
  window.addEventListener("resize", onResize);

  // --- Loop: ease towards the scroll position, and sleep once settled past the end.
  let shown = startAt();
  let last = 0;
  let raf = 0;
  let running = false;
  const start = performance.now();
  const frame = () => {
    const target = progress();
    // Trail the scroll, and cap how far one frame can move so a hard trackpad fling still plays
    // through the blast and the flight instead of skipping past them.
    // Timed by the clock, so it plays at the same speed on 60 and 144 Hz screens.
    const now = performance.now();
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const step = (target - shown) * (1 - Math.exp(-3.7 * dt));
    shown += Math.sign(step) * Math.min(Math.abs(step), 0.42 * dt);
    if (Math.abs(target - shown) < 0.0005) shown = target;
    const p = shown;
    const t = (performance.now() - start) / 1000;
    onProgress(p);

    renderer.clear();
    if (p < T.swapB) {
      pose(p);
      renderer.render(scene, camera);
    }
    const u = pMat.uniforms;
    u.uSwap.value = span(p, T.swapA, T.swapB);
    u.uBurst.value = span(p, T.burstA, T.burstB);
    u.uFly.value = span(p, T.flyA, T.flyB);
    u.uLand.value = span(p, T.landA, T.landB);
    u.uTime.value = t;
    if (u.uSwap.value > 0 && u.uLand.value < 1) renderer.render(pScene, camera);

    // Keep animating until the eased value settles.
    if (shown === target) {
      running = false;
      return;
    }
    raf = requestAnimationFrame(frame);
  };
  const wake = () => {
    if (running) return;
    running = true;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  };
  window.addEventListener("scroll", wake, { passive: true });
  wake();

  return {
    dispose() {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", wake);
      window.removeEventListener("resize", onResize);
      clearTimeout(resizeTimer);
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
        mats.forEach((mat) => mat.dispose());
      });
      points?.geometry.dispose();
      pMat.dispose();
      pieces.forEach(({ map }) => map.dispose());
      renderer.dispose();
    },
  };
}
