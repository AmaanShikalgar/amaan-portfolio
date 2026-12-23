import * as THREE from "three";

export const PAPER = "#f4f4f0";
export const PAPER_2 = "#eaeae4";
export const INK = "#17181b";
export const INK_2 = "#3b3d43";
export const MUTED = "#62656d";
export const SIGNAL = "#2f5be0";

export const SERIF = '"Pixelify Sans", ui-monospace, monospace';
export const SANS = '"Anek Latin Variable", system-ui, sans-serif';
export const MONO = '"JetBrains Mono Variable", ui-monospace, monospace';

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const span = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
export const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
export const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);

export async function fontsReady() {
  await Promise.all([
    document.fonts.load(`120px ${SERIF}`),
    document.fonts.load(`italic 120px ${SERIF}`),
    document.fonts.load(`500 40px ${SANS}`),
    document.fonts.load(`40px ${MONO}`),
  ]).catch(() => {});
}

export function makeRenderer(canvas: HTMLCanvasElement) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(PAPER, 1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  return renderer;
}

// Runs `frame(seconds)` every animation frame and keeps the canvas sized to the window.
export function loop(
  renderer: THREE.WebGLRenderer,
  camera: THREE.PerspectiveCamera,
  onResize: (w: number, h: number) => void,
  frame: (t: number) => void,
) {
  let raf = 0;
  const start = performance.now();
  const resize = () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    onResize(w, h);
  };
  resize();
  window.addEventListener("resize", resize);
  // ?t=1.5 freezes the opening at that second (for screenshots and tuning).
  const freeze = Number(new URLSearchParams(location.search).get("t"));
  const tick = () => {
    frame(freeze > 0 ? freeze : (performance.now() - start) / 1000);
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener("resize", resize);
  };
}

export function disposeScene(scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
  scene.traverse((o) => {
    const m = o as THREE.Mesh;
    m.geometry?.dispose();
    const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
    for (const mat of mats) {
      for (const v of Object.values(mat)) if (v instanceof THREE.Texture) v.dispose();
      mat.dispose();
    }
  });
  renderer.dispose();
}

// Distance at which a w×h rectangle fills `fill` of the view.
export function fitDistance(camera: THREE.PerspectiveCamera, w: number, h: number, fill: number) {
  const vFov = THREE.MathUtils.degToRad(camera.fov);
  const byH = h / fill / 2 / Math.tan(vFov / 2);
  const byW = w / fill / 2 / Math.tan(vFov / 2) / camera.aspect;
  return Math.max(byH, byW);
}
