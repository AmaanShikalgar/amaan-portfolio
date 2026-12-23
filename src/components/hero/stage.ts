import * as THREE from "three";
import { SERIF, easeInOut, fontsReady, span } from "../intro/shared";

// The scroll-driven opening. Everything is a function of scroll progress p (0 → 1), so scrolling back
// up plays it in reverse:
//   Adam and the machines start far apart  →  scrolling brings their hands together  →  a spark at the
//   touch  →  the paint bursts into particles  →  they gather into the name  →  the name holds, then
//   shrinks into the nav bar  →  the page shows through.

// Big screens get the 3200px upscale; phones the lighter 1483px original.
// The painting comes in three WebP widths. Pick the smallest that covers how wide it is drawn:
// on tall screens the band is 1.8 screens wide; elsewhere it covers the screen (image aspect ~2.21).
// The boot script (../intro/boot.ts) makes the same choice early and preloads it as window.__heroImg.
export function heroImageUrl() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const need = (w / h < 0.9 ? 1.8 * w : Math.max(w, 2.21 * h)) * Math.min(window.devicePixelRatio || 1, 2);
  return `/hero/creation-machines-${need <= 1800 ? 1600 : need <= 2600 ? 2400 : 3200}.webp`;
}
const IMG_ASPECT = 1483 / 672;
const TOUCH = { u: 0.378, v: 0.446 }; // the gap between the two fingertips, as a fraction of the image

// The painting is cut in two along this line: straight down to the hands, then slanting right so the
// hill under Adam stays on his side.
const SPLIT = { top: 0.3765, bottom: 0.58 };

// Scroll timeline.
export const T = {
  touch: 0.26, // the two hands meet
  swapA: 0.265, // particles take over from the painting, at the spark
  swapB: 0.285,
  burstA: 0.27, // the paint bursts outward
  burstB: 0.42,
  formA: 0.38, // the particles gather into the name
  formB: 0.6,
  // 0.6 → 0.72: the name holds
  navA: 0.72, // the nav bar fades in
  navB: 0.85,
  logoA: 0.72, // the name flies into the nav bar
  logoB: 0.87,
  landA: 0.85, // the real logo takes over from the particles
  landB: 0.89,
  fadeA: 0.87, // the stage fades and the page shows through
  fadeB: 1,
};

export type StageHandle = { dispose: () => void };

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

const planeVert = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

// One half of the painting: uSide -1 keeps Adam's side of the cut, +1 the machines' side.
// The cut is sharp between the fingertips and softer above and below.
const halfFrag = /* glsl */ `
uniform sampler2D map;
uniform float uSide;
uniform float uFade;
varying vec2 vUv;
void main() {
  float v = 1.0 - vUv.y;
  float cut = ${SPLIT.top.toFixed(4)} + (${SPLIT.bottom.toFixed(4)} - ${SPLIT.top.toFixed(4)}) * max(0.0, (v - ${TOUCH.v.toFixed(4)}) / (1.0 - ${TOUCH.v.toFixed(4)}));
  float soft = 0.0018 + 0.03 * smoothstep(0.02, 0.15, abs(v - ${TOUCH.v.toFixed(4)}));
  float a = smoothstep(-soft, soft, (vUv.x - cut) * uSide);
  // On tall screens the top and bottom edges melt into the plaster that fills the rest of the screen.
  a *= mix(1.0, smoothstep(0.0, 0.07, vUv.y) * smoothstep(1.0, 0.94, vUv.y), uFade);
  if (a <= 0.0) discard;
  gl_FragColor = vec4(texture2D(map, vUv).rgb, a);
  #include <colorspace_fragment>
}`;

// The bare plaster that shows between the two halves while they are apart: a patch of the painting's
// own empty sky (above the hands, below the machines' heads), mirror-tiled at the painting's scale.
const plasterVert = /* glsl */ `
varying vec2 vWorld;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xy;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const plasterFrag = /* glsl */ `
uniform sampler2D map;
uniform vec2 uScale;
varying vec2 vWorld;
float mirror(float x) { float f = mod(x, 2.0); return f < 1.0 ? f : 2.0 - f; }
void main() {
  vec2 q = vWorld * uScale;
  // Large tiles, pulled towards the average plaster colour so the mirrored repeats don't show.
  vec2 uv = vec2(0.24 + 0.28 * mirror(q.x / 0.28 + 0.3), 0.76 + 0.22 * mirror(q.y / 0.22 + 0.6));
  vec3 c = texture2D(map, uv).rgb;
  vec3 avg = texture2D(map, vec2(0.38, 0.87), 6.0).rgb;
  gl_FragColor = vec4(mix(avg, c, 0.45), 1.0);
  #include <colorspace_fragment>
}`;

const pointVert = /* glsl */ `
attribute vec3 aColor;
attribute vec2 aName;
attribute vec2 aLogo;
attribute vec4 aRand;
attribute float aRed;
uniform float uBurst;
uniform float uVmin;
uniform vec2 uCenter;
uniform float uForm;
uniform float uLogo;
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
  // The burst: every speck is thrown away from the touch point, the nearest ones hardest.
  vec2 p0 = position.xy;
  vec2 away = p0 - uCenter;
  float dist = length(away);
  vec2 dirOut = dist > 0.001 ? away / dist : vec2(1.0, 0.0);
  float ang = (aRand.z - 0.5) * 1.2;
  dirOut = vec2(dirOut.x * cos(ang) - dirOut.y * sin(ang), dirOut.x * sin(ang) + dirOut.y * cos(ang));
  float b = 1.0 - pow(1.0 - clamp((uBurst - aRand.w * 0.15) / 0.85, 0.0, 1.0), 3.0);
  float throwLen = (uVmin * 0.12 + 0.45 * dist + uVmin * 0.18 * exp(-dist / (uVmin * 0.2))) * (0.5 + aRand.y);
  vec2 drift = vec2(sin(uTime * 0.5 + aRand.x * 6.283), cos(uTime * 0.4 + aRand.z * 6.283)) * 10.0;
  vec2 p1 = p0 + dirOut * throwLen * b + drift * b;

  // Then they gather into the name.
  float e = clamp((uForm - aRand.x * 0.4) / 0.6, 0.0, 1.0);
  float ee = eio(e);
  vec2 dir = aName - p1;
  float arc = sin(3.14159 * e);
  vec2 p = mix(p1, aName, ee);
  p += vec2(-dir.y, dir.x) * (aRand.y - 0.5) * 0.45 * arc;
  p += vec2(sin(uTime * 0.7 + aRand.z * 6.283), cos(uTime * 0.6 + aRand.w * 6.283)) * 22.0 * arc;
  float l = eio(clamp((uLogo - aRand.y * 0.3) / 0.7, 0.0, 1.0));
  p = mix(p, aLogo, l);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 0.0, 1.0);
  float size = mix(uCell * 1.06, max(uDot, uCell * 0.5), b);
  size = mix(size, uDot, smoothstep(0.0, 0.5, e));
  gl_PointSize = mix(size, 1.25, l) * uDpr;
  vec3 ink = aRed > 0.5 ? vec3(0.184, 0.357, 0.878) : vec3(0.09, 0.094, 0.106);
  vColor = mix(aColor, ink, smoothstep(0.45, 1.0, e));
  vRound = max(smoothstep(0.0, 0.3, b), smoothstep(0.0, 0.25, e));
  vAlpha = (1.0 - uLand) * (1.0 - aRed * smoothstep(0.0, 0.5, l));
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

function sparkTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, "rgba(255,250,235,1)");
  gr.addColorStop(0.15, "rgba(255,215,160,0.8)");
  gr.addColorStop(0.45, "rgba(217,68,31,0.22)");
  gr.addColorStop(1, "rgba(217,68,31,0)");
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Sample text drawn in the site's serif into points (screen pixels).
function textPoints(lines: string[], fontPx: number, cx: number, cy: number, lineGap: number, step: number) {
  const g = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
  g.font = `${fontPx}px ${SERIF}`;
  const widths = lines.map((l) => g.measureText(l).width);
  const w = Math.ceil(Math.max(...widths)) + 8;
  const h = Math.ceil(fontPx * 1.25 + lineGap * (lines.length - 1));
  g.canvas.width = w;
  g.canvas.height = h;
  g.font = `${fontPx}px ${SERIF}`;
  g.textBaseline = "middle";
  g.fillStyle = "#000";
  let dot = { x: Infinity, y0: 0, y1: 0 };
  lines.forEach((l, i) => {
    const x = (w - widths[i]) / 2;
    const y = h / 2 + (i - (lines.length - 1) / 2) * lineGap;
    g.fillText(l, x, y);
    if (l.endsWith(".")) dot = { x: x + g.measureText(l.slice(0, -1)).width, y0: y - fontPx / 2, y1: y + fontPx / 2 };
  });
  const data = g.getImageData(0, 0, w, h).data;
  const pts: number[] = [];
  const red: number[] = [];
  for (let y = 0; y < h; y += step) {
    for (let x = 0; x < w; x += step) {
      if (data[(Math.floor(y) * w + Math.floor(x)) * 4 + 3] > 128) {
        pts.push(cx - w / 2 + x, cy - h / 2 + y);
        red.push(x >= dot.x && y >= dot.y0 && y <= dot.y1 ? 1 : 0);
      }
    }
  }
  return { pts, red, n: red.length };
}

export async function runStage(
  canvas: HTMLCanvasElement,
  progress: () => number,
  onProgress: (p: number) => void,
  startAt: () => number,
): Promise<StageHandle> {
  const [img] = await Promise.all([loadImage((window as Window & { __heroImg?: string }).__heroImg ?? heroImageUrl()), fontsReady()]);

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

  // --- The painting, seen by a perspective camera framed so the picture plane is 2 units tall.
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.z = 1 / Math.tan(THREE.MathUtils.degToRad(15));

  const tex = new THREE.Texture(img);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.needsUpdate = true;
  const half = (side: number) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.ShaderMaterial({
        vertexShader: planeVert,
        fragmentShader: halfFrag,
        transparent: true,
        depthWrite: false,
        uniforms: { map: { value: tex }, uSide: { value: side }, uFade: { value: 0 } },
      }),
    );
    m.renderOrder = 1;
    scene.add(m);
    return m;
  };
  const plaster = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.ShaderMaterial({
      vertexShader: plasterVert,
      fragmentShader: plasterFrag,
      depthWrite: false,
      uniforms: { map: { value: tex }, uScale: { value: new THREE.Vector2(1, 1) } },
    }),
  );
  plaster.position.z = -0.01;
  scene.add(plaster);
  const adam = half(-1);
  const machines = half(1);

  // The spark where the fingertips meet.
  const spark = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: sparkTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
  spark.renderOrder = 2;
  scene.add(spark);


  // --- The particles, drawn in screen pixels by an orthographic camera.
  const pScene = new THREE.Scene();
  const pCam = new THREE.OrthographicCamera(0, 1, 0, -1, -10, 10);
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
      uForm: { value: 0 },
      uLogo: { value: 0 },
      uTime: { value: 0 },
      uCell: { value: 6 },
      uDot: { value: 2.5 },
      uDpr: { value: dpr },
      uLand: { value: 0 },
      uSwap: { value: 0 },
    },
  });
  let points: THREE.Points | null = null;

  // --- Layout: where the picture sits, and where Adam's fingertip lands on screen.
  let vw = 1;
  let vh = 1;
  let base = { x: 0, y: 0, w: 1, h: 1 };
  const viewW = () => 2 * (vw / vh);

  const tall = () => vw / vh < 0.9;
  function layoutPlane() {
    if (tall()) {
      // Tall screens: filling the height would zoom in on the hands alone, so the painting runs across
      // the middle, wide enough to show Adam's head and the machines' faces, and fades into plaster
      // above and below.
      const w = viewW() * 1.8;
      base = { x: -(0.35 - 0.5) * w, y: 0.06, w, h: w / IMG_ASPECT };
      return;
    }
    const halfW = viewW() / 2;
    const w = Math.max(2 * IMG_ASPECT, viewW() * 1.02);
    const lim = Math.max(0, w / 2 - halfW);
    const x = Math.min(lim, Math.max(-lim, -(0.44 - 0.5) * w));
    const h = w / IMG_ASPECT;
    const ylim = Math.max(0, h / 2 - 1);
    const y = Math.min(ylim, Math.max(-ylim, -(0.5 - TOUCH.v) * h + 0.04));
    base = { x, y, w, h };
  }

  // Pose everything for progress p. Returns nothing; the scene is ready to render.
  const touchWorld = new THREE.Vector2();
  function pose(p: number) {
    const meet = easeInOut(span(p, 0, T.touch));
    // A slow push in towards the hands while they close the gap.
    const z = 1 + 0.08 * meet;
    const fx = base.x + (TOUCH.u - 0.5) * base.w;
    const fy = base.y + (0.5 - TOUCH.v) * base.h;
    const cx = fx + (base.x - fx) * z;
    const cy = fy + (base.y - fy) * z;
    // How far apart they start: a clear gap, with both hands still on screen.
    const apart = (1 - meet) * viewW() * (tall() ? 0.1 : 0.13);
    for (const [m, side] of [[adam, -1], [machines, 1]] as const) {
      m.scale.set(base.w * z, base.h * z, 1);
      m.position.set(cx + side * apart, cy, 0);
    }
    // The plaster fills the whole screen, so on tall screens the painting continues into it.
    plaster.scale.set(viewW() * 1.2, 2.4, 1);
    for (const m of [adam, machines]) (m.material as THREE.ShaderMaterial).uniforms.uFade.value = tall() ? 1 : 0;
    (plaster.material as THREE.ShaderMaterial).uniforms.uScale.value.set(1 / (base.w * z), 1 / (base.h * z));
    touchWorld.set(fx, fy);
    const flash = Math.exp(-Math.pow((p - T.touch - 0.004) / 0.012, 2));
    spark.position.set(fx, fy, 0.02);
    spark.scale.setScalar(0.06 + 0.5 * flash);
    spark.material.opacity = p < T.touch - 0.03 ? 0 : 0.15 + 0.85 * flash;
  }

  // Build the particles: one per cell of a grid over the screen, coloured by rendering the scene at the
  // moment of the swap and reading the pixels back.
  function buildParticles() {
    const cols = vw < 700 ? 140 : 220;
    const rows = Math.round((cols * vh) / vw);
    const rw = cols * 2;
    const rh = rows * 2;
    const rt = new THREE.WebGLRenderTarget(rw, rh);
    rt.texture.colorSpace = THREE.SRGBColorSpace;
    pose(T.touch);
    // They are hidden once the particles take over; a resize after that must still sample the paint.
    adam.visible = machines.visible = plaster.visible = true;
    spark.material.opacity = 0; // sample the paint, not the spark
    renderer.setRenderTarget(rt);
    renderer.clear();
    renderer.render(scene, camera);
    const buf = new Uint8Array(rw * rh * 4);
    renderer.readRenderTargetPixels(rt, 0, 0, rw, rh, buf);
    renderer.setRenderTarget(null);
    rt.dispose();

    // The big name, centred; two lines on tall screens.
    const twoLines = vw / vh < 0.9;
    const lines = twoLines ? ["Amaan", "Shikalgar."] : ["Amaan Shikalgar."];
    const probe = document.createElement("canvas").getContext("2d")!;
    probe.font = `100px ${SERIF}`;
    const w100 = Math.max(...lines.map((l) => probe.measureText(l).width));
    const fontPx = Math.min((vw * (twoLines ? 0.84 : 0.8)) / w100, (vh * 0.3) / (twoLines ? 1.9 : 1)) * 100;
    const step = Math.max(2, Math.round(fontPx / 70));
    const big = textPoints(lines, fontPx, vw / 2, vh * 0.48, fontPx * 0.95, step);

    // The logo in the header, where the name ends up.
    const logo = document.querySelector<HTMLElement>('header a[href="#top"]');
    const r = logo?.getBoundingClientRect();
    const lf = logo ? parseFloat(getComputedStyle(logo).fontSize) : 20;
    const small = textPoints(
      ["Amaan Shikalgar"],
      lf,
      r ? r.left + r.width / 2 : 120,
      r ? r.top + r.height / 2 : 28,
      0,
      1,
    );

    // Only cells with paint in them (on tall screens the plate leaves paper above and below).
    const painted: number[] = [];
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const sx = x * 2;
        const sy = (rows - 1 - y) * 2;
        let a = 0;
        for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) a += buf[((sy + dy) * rw + sx + dx) * 4 + 3];
        if (a / 4 > 160) painted.push(y * cols + x);
      }
    }
    const n = painted.length;
    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    const name = new Float32Array(n * 2);
    const logoT = new Float32Array(n * 2);
    const rand = new Float32Array(n * 4);
    const red = new Float32Array(n);
    for (let k = 0; k < n; k++) {
      {
        const y = Math.floor(painted[k] / cols);
        const x = painted[k] % cols;
        pos[k * 3] = ((x + 0.5) / cols) * vw;
        pos[k * 3 + 1] = -((y + 0.5) / rows) * vh;
        // Average the 2×2 block (render target rows start at the bottom).
        const sx = x * 2;
        const sy = (rows - 1 - y) * 2;
        for (let c = 0; c < 3; c++) {
          let s = 0;
          for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) s += buf[((sy + dy) * rw + sx + dx) * 4 + c];
          col[k * 3 + c] = s / 4 / 255;
        }
        const j = Math.floor(Math.random() * big.n);
        name[k * 2] = big.pts[j * 2] + (Math.random() - 0.5) * step;
        name[k * 2 + 1] = -(big.pts[j * 2 + 1] + (Math.random() - 0.5) * step);
        red[k] = big.red[j];
        const m = Math.floor(Math.random() * small.n);
        logoT[k * 2] = small.pts[m * 2];
        logoT[k * 2 + 1] = -small.pts[m * 2 + 1];
        for (let c = 0; c < 4; c++) rand[k * 4 + c] = Math.random();
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
    geo.setAttribute("aName", new THREE.BufferAttribute(name, 2));
    geo.setAttribute("aLogo", new THREE.BufferAttribute(logoT, 2));
    geo.setAttribute("aRand", new THREE.BufferAttribute(rand, 4));
    geo.setAttribute("aRed", new THREE.BufferAttribute(red, 1));
    if (points) {
      points.geometry.dispose();
      pScene.remove(points);
    }
    points = new THREE.Points(geo, pMat);
    points.frustumCulled = false;
    pScene.add(points);
    pMat.uniforms.uCell.value = vw / cols;
    pMat.uniforms.uVmin.value = Math.min(vw, vh);
    pose(T.touch);
    pMat.uniforms.uCenter.value.set((touchWorld.x / viewW() + 0.5) * vw, -((0.5 - touchWorld.y / 2) * vh));
    pMat.uniforms.uDot.value = step * 1.15;
  }

  function resize() {
    vw = window.innerWidth;
    vh = window.innerHeight;
    renderer.setSize(vw, vh, false);
    camera.aspect = vw / vh;
    camera.updateProjectionMatrix();
    pCam.right = vw;
    pCam.bottom = -vh;
    pCam.updateProjectionMatrix();
    layoutPlane();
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
    // through the touch and the scatter instead of skipping past them.
    // Timed by the clock, so it plays at the same speed on 60 and 144 Hz screens.
    const now = performance.now();
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const step = (target - shown) * (1 - Math.exp(-3.7 * dt));
    shown += Math.sign(step) * Math.min(Math.abs(step), 0.38 * dt);
    if (Math.abs(target - shown) < 0.0005) shown = target;
    const p = shown;
    const t = (performance.now() - start) / 1000;
    onProgress(p);

    renderer.clear();
    if (p < T.swapB + 0.03) {
      pose(p);
      // Once the particles have taken over, keep only the fading spark.
      adam.visible = machines.visible = plaster.visible = p <= T.swapB;
      renderer.render(scene, camera);
    }
    const u = pMat.uniforms;
    u.uSwap.value = span(p, T.swapA, T.swapB);
    u.uBurst.value = span(p, T.burstA, T.burstB);
    u.uForm.value = span(p, T.formA, T.formB);
    u.uLogo.value = span(p, T.logoA, T.logoB);
    u.uLand.value = span(p, T.landA, T.landB);
    u.uTime.value = t;
    if (u.uSwap.value > 0 && u.uLand.value < 1) renderer.render(pScene, pCam);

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
      tex.dispose();
      scene.environment?.dispose();
      renderer.dispose();
    },
  };
}
