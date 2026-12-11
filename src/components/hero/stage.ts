import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { SERIF, easeInOut, easeOut, fontsReady, span } from "../intro/shared";
import { buildRobotArm } from "./robot";

// The scroll-driven opening. Everything is a function of scroll progress p (0 → 1), so scrolling back
// up plays it in reverse:
//   painting  →  (robot: the machine's hand reaches Adam's)  →  the paint breaks into particles
//   →  the particles form the name  →  the name shrinks into the nav bar  →  the page shows through.
//
// "painting": Michelangelo's Creation of Adam (c. 1512, public domain), standing in for a painting
//             generated later.
// "robot":    Adam from the same fresco, met by a robot arm modelled here in 3D.

export type Variant = "painting" | "robot";

const IMG = "/hero/creation-of-adam.jpg";
const IMG_ASPECT = 1920 / 871;
const ADAM_TIP = { u: 0.376, v: 0.465 }; // Adam's fingertip, as a fraction of the image (v from the top)
const FINGER_SLOPE = -0.3; // the reaching finger in the fresco runs right and slightly down
const ROBOT_SCALE = 1.9; // the arm next to Adam's

// Scroll timeline.
export const T = {
  touch: 0.26, // the robot's fingertip reaches Adam's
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

// The plaster colour of the fresco's sky, so the area where God was can be repainted to match.
function skyColor(img: HTMLImageElement) {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 30;
  const g = c.getContext("2d")!;
  g.drawImage(img, 0, 0, 64, 30);
  const d = g.getImageData(Math.round(0.28 * 64), 2, Math.round(0.08 * 64), 8).data;
  const s = [0, 0, 0];
  for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) s[k] += d[i + k];
  const n = d.length / 4;
  return new THREE.Color().setRGB(s[0] / n / 255, s[1] / n / 255, s[2] / n / 255, THREE.SRGBColorSpace);
}

const planeVert = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

// The fresco. In the robot version everything right of Adam's hand is repainted as plain plaster sky,
// with faint construction lines, like a drawing, around where the machine comes in.
const planeFrag = /* glsl */ `
uniform sampler2D map;
uniform float uMask;
uniform vec3 uSky;
uniform vec2 uArc;
uniform float uAspect;
varying vec2 vUv;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * noise(p); p *= 2.03; a *= 0.5; } return s; }
void main() {
  vec4 c = texture2D(map, vUv);
  if (uMask > 0.0) {
    vec2 q = vec2(vUv.x * uAspect, vUv.y);
    // Tight against Adam's fingers at hand height; looser and wandering above and below.
    float away = smoothstep(0.03, 0.2, abs(vUv.y - 0.465));
    float edge = 0.38 + away * (0.02 + 0.04 * (fbm(vec2(vUv.y * 7.0, 3.0)) - 0.5));
    float m = smoothstep(edge - 0.002, edge + 0.01 + 0.06 * away, vUv.x);
    float n = fbm(q * 5.0);
    vec3 sky = uSky * (0.94 + 0.12 * n);
    sky = mix(sky, sky * vec3(0.93, 0.96, 1.03), smoothstep(0.4, 0.8, fbm(q * 1.6 + 7.0)));
    // A few hairline cracks, like the real plaster.
    float crack = smoothstep(0.012, 0.0, abs(fbm(q * vec2(2.0, 9.0) + 2.0) - 0.5)) * 0.08;
    sky *= 1.0 - crack;
    // Construction lines: arcs and rays around the shoulder of the arm, off to the right.
    vec2 d = q - uArc;
    float r = length(d);
    float arcs = smoothstep(0.003, 0.0, abs(fract(r * 6.0) - 0.5) / 6.0 - 0.0) ;
    float rays = smoothstep(0.004, 0.0, abs(fract(atan(d.y, d.x) * 1.9099) - 0.5) * r * 0.5);
    float lines = max(arcs, rays) * smoothstep(1.4, 0.3, r) * 0.055;
    sky = mix(sky, vec3(0.15, 0.09, 0.04), lines);
    c.rgb = mix(c.rgb, sky, m * uMask);
  }
  gl_FragColor = vec4(c.rgb, 1.0);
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
  variant: Variant,
  progress: () => number,
  onProgress: (p: number) => void,
): Promise<StageHandle> {
  const [img] = await Promise.all([loadImage(IMG), fontsReady()]);
  const isRobot = variant === "robot";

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
  renderer.toneMapping = isRobot ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping;
  renderer.toneMappingExposure = 1.05;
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
      uMask: { value: isRobot ? 1 : 0 },
      uSky: { value: skyColor(img) },
      uArc: { value: new THREE.Vector2(0.62 * IMG_ASPECT, 0.12) },
      uAspect: { value: IMG_ASPECT },
    },
  });
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), planeMat);
  scene.add(plane);

  // --- The robot, lit warm from the upper left like the fresco.
  const robot = isRobot ? buildRobotArm() : null;
  let spark: THREE.Sprite | null = null;
  if (robot) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.55;
    pmrem.dispose();
    const key = new THREE.DirectionalLight("#fff0d8", 2.4);
    key.position.set(-3, 3, 4);
    const rim = new THREE.DirectionalLight("#c9d6ff", 0.7);
    rim.position.set(3, -1, -2);
    scene.add(key, rim, new THREE.HemisphereLight("#efe6d4", "#5d4e3d", 0.5));
    scene.add(robot.group);

    const sc = document.createElement("canvas");
    sc.width = sc.height = 128;
    const g = sc.getContext("2d")!;
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, "rgba(255,248,230,1)");
    gr.addColorStop(0.18, "rgba(255,214,160,0.75)");
    gr.addColorStop(0.5, "rgba(217,68,31,0.18)");
    gr.addColorStop(1, "rgba(217,68,31,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
    const st = new THREE.CanvasTexture(sc);
    st.colorSpace = THREE.SRGBColorSpace;
    spark = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: st, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }),
    );
    scene.add(spark);
  }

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
  const tipWorld = new THREE.Vector2();
  const viewW = () => 2 * (vw / vh);

  function layoutPlane() {
    const halfW = viewW() / 2;
    let w = Math.max(2 * IMG_ASPECT, viewW());
    let x: number;
    if (isRobot) {
      // Adam's fingertip a little left of centre, leaving room for the machine.
      const targetX = -viewW() * (vw < vh ? 0.16 : 0.1);
      w = Math.max(w, (halfW + targetX) / ADAM_TIP.u);
      x = targetX - (ADAM_TIP.u - 0.5) * w;
    } else {
      w = Math.max(w, viewW() * 1.02);
      x = -(0.42 - 0.5) * w;
      const lim = Math.max(0, w / 2 - halfW);
      x = Math.min(lim, Math.max(-lim, x));
    }
    const h = w / IMG_ASPECT;
    const ylim = Math.max(0, h / 2 - 1);
    const y = Math.min(ylim, Math.max(-ylim, -(0.5 - ADAM_TIP.v) * h + 0.04));
    base = { x, y, w, h };
  }

  // Pose everything for progress p. Returns nothing; the scene is ready to render.
  function pose(p: number, t: number) {
    // A slow push in towards the hands.
    const z = 1 + (isRobot ? 0.05 : 0.1) * easeInOut(span(p, 0, T.swapA));
    const fx = base.x + (ADAM_TIP.u - 0.5) * base.w;
    const fy = base.y + (0.5 - ADAM_TIP.v) * base.h;
    plane.scale.set(base.w * z, base.h * z, 1);
    plane.position.set(fx + (base.x - fx) * z, fy + (base.y - fy) * z, 0);
    tipWorld.set(fx, fy);

    if (robot && spark) {
      const s = (base.h / 2) * z * ROBOT_SCALE;
      const reach = easeOut(span(p, 0, T.touch));
      const back = (1 - reach) * 0.3;
      const idle = (1 - reach) * 0.012;
      const gap = 0.006;
      const dir = new THREE.Vector2(Math.cos(FINGER_SLOPE), Math.sin(FINGER_SLOPE));
      robot.setReach(reach);
      robot.group.scale.setScalar(s);
      robot.group.rotation.z = FINGER_SLOPE;
      robot.group.position.set(
        fx + (dir.x * (gap + back) + Math.sin(t * 0.9) * idle * 0.4) * s,
        fy + (dir.y * (gap + back) + back * 0.18 + Math.sin(t * 1.3) * idle) * s,
        0.06,
      );
      const flash = Math.exp(-Math.pow((p - (T.touch + 0.02)) / 0.035, 2));
      spark.position.set(fx + dir.x * gap * 0.5 * s, fy + dir.y * gap * 0.5 * s, 0.08);
      spark.scale.setScalar(s * (0.03 + 0.12 * flash));
      (spark.material as THREE.SpriteMaterial).opacity = p < T.touch - 0.03 ? 0 : 0.25 + 0.75 * flash;
    }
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
    pose(T.swapA, 0);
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

    // Tone mapping suits the robot, but would tint the plain paper once the painting has gone.
    const tm = p < T.swapB && isRobot ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping;
    if (renderer.toneMapping !== tm) renderer.toneMapping = tm;
    renderer.clear();
    if (p < T.swapB) {
      pose(p, t);
      renderer.render(scene, camera);
    }
    const u = pMat.uniforms;
    u.uSwap.value = span(p, T.swapA, T.swapB);
    u.uForm.value = span(p, T.formA, T.formB);
    u.uLogo.value = span(p, T.logoA, T.logoB);
    u.uLand.value = span(p, T.landA, T.landB);
    u.uTime.value = t;
    if (u.uSwap.value > 0 && u.uLand.value < 1) renderer.render(pScene, pCam);

    // Keep animating while the robot idles before the touch, or until the eased value settles.
    const idle = isRobot && p < T.touch;
    if (shown === target && !idle && (p >= 1 || p <= 0 || p > T.swapB)) {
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
