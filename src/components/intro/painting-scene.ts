import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { RunScene } from "./intro";
import { INK, MONO, SERIF, SIGNAL, disposeScene, easeInOut, easeOut, fontsReady, loop, makeRenderer, span } from "./shared";

// "The painting": Bronzino's Portrait of a Young Man (1530s, The Met, public domain / CC0) hangs in a
// gilded frame. The paint breaks into particles, which drift and re-form as the name, then the site appears.

const IMG = "/intro/bronzino.jpg";
const COLS = 150;
const PAINT_H = 1.55;

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

// Pixel positions of the name, set in Instrument Serif, as world-space targets.
function nameTargets(maxWidth: number, twoLines: boolean) {
  const c = document.createElement("canvas");
  const fs = 220;
  c.width = twoLines ? 1100 : 2000;
  c.height = twoLines ? 520 : 300;
  const g = c.getContext("2d")!;
  g.font = `${fs}px ${SERIF}`;
  g.textBaseline = "alphabetic";
  g.fillStyle = "#000";
  const lines = twoLines ? ["Amaan", "Shikalgar."] : ["Amaan Shikalgar."];
  let dotX0 = 0;
  let dotY0 = 0;
  lines.forEach((l, i) => {
    const w = g.measureText(l).width;
    const x = (c.width - w) / 2;
    const y = twoLines ? 220 + i * 230 : 210;
    g.fillText(l, x, y);
    if (l.endsWith(".")) {
      dotX0 = x + g.measureText(l.slice(0, -1)).width;
      dotY0 = y - fs;
    }
  });
  const data = g.getImageData(0, 0, c.width, c.height).data;
  const pts: number[] = [];
  const red: number[] = [];
  const step = 3;
  let minX = Infinity;
  let maxX = -Infinity;
  for (let y = 0; y < c.height; y += step) {
    for (let x = 0; x < c.width; x += step) {
      if (data[(y * c.width + x) * 4 + 3] > 140) {
        pts.push(x, y);
        red.push(x >= dotX0 && y >= dotY0 ? 1 : 0);
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
      }
    }
  }
  const scale = maxWidth / (maxX - minX);
  const out = new Float32Array((pts.length / 2) * 3);
  for (let i = 0; i < pts.length / 2; i++) {
    out[i * 3] = (pts[i * 2] - c.width / 2) * scale;
    out[i * 3 + 1] = -(pts[i * 2 + 1] - c.height / 2) * scale;
    out[i * 3 + 2] = 0;
  }
  return { pos: out, red, count: pts.length / 2, spacing: step * scale };
}

function ring(w: number, h: number, b: number, depth: number, bevel: number) {
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2 - b, -h / 2 - b);
  shape.lineTo(w / 2 + b, -h / 2 - b);
  shape.lineTo(w / 2 + b, h / 2 + b);
  shape.lineTo(-w / 2 - b, h / 2 + b);
  shape.closePath();
  const hole = new THREE.Path();
  hole.moveTo(-w / 2, -h / 2);
  hole.lineTo(-w / 2, h / 2);
  hole.lineTo(w / 2, h / 2);
  hole.lineTo(w / 2, -h / 2);
  hole.closePath();
  shape.holes.push(hole);
  return new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 5,
    curveSegments: 1,
  });
}

// Antique gilt moulding: a dark liner, a raised bright lip, then the wide outer frame.
function gildedFrame(w: number, h: number) {
  const group = new THREE.Group();
  const gilt = (color: string, roughness: number) =>
    new THREE.MeshStandardMaterial({ color, metalness: 0.92, roughness, envMapIntensity: 0.5, transparent: true });

  const liner = new THREE.Mesh(
    ring(w, h, 0.02, 0.01, 0),
    new THREE.MeshStandardMaterial({ color: "#2a2118", roughness: 0.8, transparent: true }),
  );
  liner.position.z = -0.005;
  const lip = new THREE.Mesh(ring(w + 0.04, h + 0.04, 0.035, 0.04, 0.012), gilt("#b8944c", 0.3));
  lip.position.z = -0.01;
  const outer = new THREE.Mesh(ring(w + 0.11, h + 0.11, 0.12, 0.03, 0.03), gilt("#7f6130", 0.45));
  outer.position.z = -0.045;
  const edge = new THREE.Mesh(ring(w + 0.36, h + 0.36, 0.03, 0.06, 0.012), gilt("#6a4f24", 0.5));
  edge.position.z = -0.06;
  group.add(liner, lip, outer, edge);
  return group;
}

function softShadow(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(128, 128, 30, 128, 128, 128);
  gr.addColorStop(0, "rgba(22,21,19,0.55)");
  gr.addColorStop(1, "rgba(22,21,19,0)");
  g.fillStyle = gr;
  g.fillRect(0, 0, 256, 256);
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }),
  );
  m.position.set(0.05, -0.08, -0.2);
  return m;
}

// The wall label, which also credits the painting.
function placard() {
  const c = document.createElement("canvas");
  c.width = 1200;
  c.height = 150;
  const g = c.getContext("2d")!;
  g.fillStyle = INK;
  g.font = `italic 56px ${SERIF}`;
  g.textAlign = "center";
  g.fillText("Bronzino, Portrait of a Young Man, 1530s", 600, 62);
  g.fillStyle = "#77726a";
  g.font = `26px ${MONO}`;
  g.fillText("THE METROPOLITAN MUSEUM OF ART · PUBLIC DOMAIN", 600, 122);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.15), new THREE.MeshBasicMaterial({ map: t, transparent: true }));
}

const vertex = /* glsl */ `
  attribute vec3 aEnd;
  attribute vec3 aColor;
  attribute float aRand;
  attribute float aRed;
  uniform float uProgress;
  uniform float uSize;
  uniform float uScale;
  uniform vec3 uInk;
  uniform vec3 uSignal;
  varying vec3 vColor;
  varying float vMix;
  void main() {
    float delay = aRand * 0.35;
    float p = clamp((uProgress - delay) / 0.65, 0.0, 1.0);
    float e = p < 0.5 ? 4.0 * p * p * p : 1.0 - pow(-2.0 * p + 2.0, 3.0) / 2.0;
    vec3 pos = mix(position, aEnd, e);
    // drift outwards and swirl while travelling
    float a = aRand * 6.2831;
    pos += vec3(cos(a + p * 3.0), sin(a * 1.7 + p * 2.0), sin(a) * 1.5) * sin(e * 3.14159) * (0.35 + aRand * 0.5);
    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * (1.0 + 0.6 * sin(e * 3.14159) - 0.2 * e) * uScale / -mv.z;
    vColor = mix(aColor, mix(uInk, uSignal, aRed), smoothstep(0.5, 1.0, e));
    vMix = e;
  }
`;

const fragment = /* glsl */ `
  varying vec3 vColor;
  varying float vMix;
  void main() {
    // squares while they are paint, round dots once they move
    vec2 d = gl_PointCoord - 0.5;
    float r = mix(0.75, 0.5, smoothstep(0.05, 0.4, vMix));
    if (length(d) > r) discard;
    gl_FragColor = vec4(vColor, 1.0);
    #include <colorspace_fragment>
  }
`;

export const runPainting: RunScene = async (canvas, done) => {
  const [img] = await Promise.all([loadImage(IMG), fontsReady()]);

  const renderer = makeRenderer(canvas);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, window.innerWidth / window.innerHeight, 0.05, 50);

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.add(new THREE.AmbientLight("#ffffff", 0.6));
  const key = new THREE.DirectionalLight("#fff2dc", 1.4);
  key.position.set(-1.5, 2, 3);
  scene.add(key);

  const aspect = img.width / img.height;
  const pw = PAINT_H * aspect;
  const ph = PAINT_H;

  // The painting itself, sharp, for the first moment.
  const tex = new THREE.Texture(img);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  const canvasMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(pw, ph),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true }),
  );
  scene.add(canvasMesh);
  const frame = gildedFrame(pw, ph);
  const shadow = softShadow(pw + 1.1, ph + 1.1);
  const label = placard();
  label.position.y = -ph / 2 - 0.34;
  scene.add(shadow, frame, label);
  const fading = [shadow, label, ...frame.children] as THREE.Mesh[];

  // Sample the painting into particles.
  const rows = Math.round(COLS / aspect);
  const sc = document.createElement("canvas");
  sc.width = COLS;
  sc.height = rows;
  const sg = sc.getContext("2d")!;
  sg.drawImage(img, 0, 0, COLS, rows);
  const px = sg.getImageData(0, 0, COLS, rows).data;
  const n = COLS * rows;
  const start = new Float32Array(n * 3);
  const color = new Float32Array(n * 3);
  const rand = new Float32Array(n);
  const spacing = pw / COLS;
  const c = new THREE.Color();
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < COLS; x++) {
      const i = y * COLS + x;
      start[i * 3] = -pw / 2 + (x + 0.5) * spacing;
      start[i * 3 + 1] = ph / 2 - (y + 0.5) * spacing;
      start[i * 3 + 2] = 0.001;
      c.setRGB(px[i * 4] / 255, px[i * 4 + 1] / 255, px[i * 4 + 2] / 255, THREE.SRGBColorSpace);
      color[i * 3] = c.r;
      color[i * 3 + 1] = c.g;
      color[i * 3 + 2] = c.b;
      rand[i] = Math.random();
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(start, 3));
  geo.setAttribute("aColor", new THREE.BufferAttribute(color, 3));
  geo.setAttribute("aRand", new THREE.BufferAttribute(rand, 1));
  const end = new THREE.BufferAttribute(new Float32Array(n * 3), 3);
  const red = new THREE.BufferAttribute(new Float32Array(n), 1);
  geo.setAttribute("aEnd", end);
  geo.setAttribute("aRed", red);

  const uniforms = {
    uProgress: { value: 0 },
    uSize: { value: spacing * 1.08 },
    uScale: { value: 1 },
    uInk: { value: new THREE.Color(INK) },
    uSignal: { value: new THREE.Color(SIGNAL) },
  };
  const points = new THREE.Points(geo, new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, uniforms }));
  points.visible = false;
  scene.add(points);

  let dist = 3.4;
  const onResize = (w: number, h: number) => {
    const vFov = THREE.MathUtils.degToRad(camera.fov);
    uniforms.uScale.value = (h * renderer.getPixelRatio()) / 2 / Math.tan(vFov / 2);
    // Fit the framed painting, then lay the name out to fit the same view.
    const fh = ph + 1.0;
    const fw = pw + 0.6;
    dist = Math.max(fh / 0.82 / 2 / Math.tan(vFov / 2), fw / 0.82 / 2 / Math.tan(vFov / 2) / camera.aspect);
    const viewW = 2 * dist * Math.tan(vFov / 2) * camera.aspect;
    const two = w / h < 0.9;
    const t = nameTargets(Math.min(two ? viewW * 0.8 : viewW * 0.82, 3.2), two);
    for (let i = 0; i < n; i++) {
      const k = Math.floor(Math.random() * t.count);
      end.setXYZ(
        i,
        t.pos[k * 3] + (Math.random() - 0.5) * t.spacing,
        t.pos[k * 3 + 1] + (Math.random() - 0.5) * t.spacing,
        0,
      );
      red.setX(i, t.red[k]);
    }
    end.needsUpdate = true;
    red.needsUpdate = true;
  };

  let ended = false;
  const stop = loop(renderer, camera, onResize, (t) => {
    // 0–1.2 s: walk up to the painting.
    const walk = easeOut(span(t, 0, 1.2));
    camera.position.set(0.25 * (1 - walk), 0.05 * (1 - walk), dist * (1.35 - 0.35 * walk));
    camera.lookAt(0, 0, 0);

    // 1.1–1.3 s: the paint lifts off as particles.
    const lift = span(t, 1.1, 1.3);
    points.visible = lift > 0;
    (canvasMesh.material as THREE.MeshBasicMaterial).opacity = 1 - lift;

    // 1.2–3.0 s: particles travel to the name; the frame falls away.
    uniforms.uProgress.value = span(t, 1.2, 3.0);
    const fall = easeInOut(span(t, 1.2, 2.0));
    frame.position.set(0, -0.15 * fall, -0.6 * fall);
    frame.rotation.x = -0.25 * fall;
    for (const m of fading) (m.material as THREE.Material).opacity = 1 - fall;
    shadow.visible = label.visible = frame.visible = fall < 1;
    label.position.z = -0.6 * fall;

    renderer.render(scene, camera);
    if (t > 3.6 && !ended) {
      ended = true;
      done();
    }
  });

  return {
    dispose() {
      stop();
      pmrem.dispose();
      scene.environment?.dispose();
      disposeScene(scene, renderer);
    },
  };
};
