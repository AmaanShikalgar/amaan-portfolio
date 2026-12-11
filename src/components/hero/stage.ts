import * as THREE from "three";
import { SERIF, easeInOut, fontsReady, span } from "../intro/shared";

// The scroll-driven opening. Everything is a function of scroll progress p (0 → 1), so scrolling back
// up plays it in reverse: the painting  →  the paint breaks into particles  →  the particles form the
// name  →  the name shrinks into the nav bar  →  the page shows through.

const IMG = "/hero/creation-machines.jpg";
const IMG_ASPECT = 1483 / 672;
const ADAM_TIP = { u: 0.374, v: 0.446 }; // Adam's fingertip, as a fraction of the image (v from the top)

// Scroll timeline.
export const T = {
  swapA: 0.29, // particles fade in over the painting
  swapB: 0.34,
  formA: 0.31, // particles fly to the name
  formB: 0.66,
  navA: 0.7, // the nav bar fades in
  navB: 0.84,
  logoA: 0.7, // the name flies into the nav bar
  logoB: 0.86,
  landA: 0.84, // the real logo takes over from the particles
  landB: 0.88,
  fadeA: 0.86, // the stage fades and the page shows through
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

const planeFrag = /* glsl */ `
uniform sampler2D map;
varying vec2 vUv;
void main() {
  gl_FragColor = vec4(texture2D(map, vUv).rgb, 1.0);
  #include <colorspace_fragment>
}`;

const pointVert = /* glsl */ `
attribute vec3 aColor;
attribute vec2 aName;
attribute vec2 aLogo;
attribute vec4 aRand;
attribute float aRed;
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
  float e = clamp((uForm - aRand.x * 0.45) / 0.55, 0.0, 1.0);
  float ee = eio(e);
  vec2 p0 = position.xy;
  vec2 dir = aName - p0;
  float arc = sin(3.14159 * e);
  vec2 p = mix(p0, aName, ee);
  p += vec2(-dir.y, dir.x) * (aRand.y - 0.5) * 0.45 * arc;
  p += vec2(sin(uTime * 0.7 + aRand.z * 6.283), cos(uTime * 0.6 + aRand.w * 6.283)) * 22.0 * arc;
  float l = eio(clamp((uLogo - aRand.y * 0.3) / 0.7, 0.0, 1.0));
  p = mix(p, aLogo, l);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 0.0, 1.0);
  float size = mix(uCell * 1.06, uDot, smoothstep(0.0, 0.5, e));
  gl_PointSize = mix(size, 1.25, l) * uDpr;
  vec3 ink = aRed > 0.5 ? vec3(0.851, 0.267, 0.122) : vec3(0.086, 0.082, 0.075);
  vColor = mix(aColor, ink, smoothstep(0.45, 1.0, e));
  vRound = smoothstep(0.0, 0.25, e);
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
): Promise<StageHandle> {
  const [img] = await Promise.all([loadImage(IMG), fontsReady()]);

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
  tex.needsUpdate = true;
  const planeMat = new THREE.ShaderMaterial({
    vertexShader: planeVert,
    fragmentShader: planeFrag,
    uniforms: {
      map: { value: tex },
    },
  });
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), planeMat);
  scene.add(plane);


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

  function layoutPlane() {
    const halfW = viewW() / 2;
    const w = Math.max(2 * IMG_ASPECT, viewW() * 1.02);
    // Centre on the two hands; on narrow screens that is all that fits.
    const focus = vw < vh ? 0.385 : 0.44;
    const lim = Math.max(0, w / 2 - halfW);
    const x = Math.min(lim, Math.max(-lim, -(focus - 0.5) * w));
    const h = w / IMG_ASPECT;
    const ylim = Math.max(0, h / 2 - 1);
    const y = Math.min(ylim, Math.max(-ylim, -(0.5 - ADAM_TIP.v) * h + 0.04));
    base = { x, y, w, h };
  }

  // Pose everything for progress p. Returns nothing; the scene is ready to render.
  function pose(p: number) {
    // A slow push in towards the hands.
    const z = 1 + 0.1 * easeInOut(span(p, 0, T.swapA));
    const fx = base.x + (ADAM_TIP.u - 0.5) * base.w;
    const fy = base.y + (0.5 - ADAM_TIP.v) * base.h;
    plane.scale.set(base.w * z, base.h * z, 1);
    plane.position.set(fx + (base.x - fx) * z, fy + (base.y - fy) * z, 0);
  }

  // Build the particles: one per cell of a grid over the screen, coloured by rendering the scene at the
  // moment of the swap and reading the pixels back.
  function buildParticles() {
    const cols = vw < 700 ? 100 : 220;
    const rows = Math.round((cols * vh) / vw);
    const n = cols * rows;
    const rw = cols * 2;
    const rh = rows * 2;
    const rt = new THREE.WebGLRenderTarget(rw, rh);
    rt.texture.colorSpace = THREE.SRGBColorSpace;
    pose(T.swapA);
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

    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    const name = new Float32Array(n * 2);
    const logoT = new Float32Array(n * 2);
    const rand = new Float32Array(n * 4);
    const red = new Float32Array(n);
    let k = 0;
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++, k++) {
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
  let shown = progress();
  let raf = 0;
  let running = false;
  const start = performance.now();
  const frame = () => {
    const target = progress();
    shown += (target - shown) * 0.14;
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
