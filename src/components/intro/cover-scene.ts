import * as THREE from "three";
import type { RunScene } from "./intro";
import {
  INK,
  INK_2,
  MONO,
  MUTED,
  PAPER,
  PAPER_2,
  SANS,
  SERIF,
  SIGNAL,
  disposeScene,
  easeInOut,
  easeOut,
  fitDistance,
  fontsReady,
  loop,
  makeRenderer,
  span,
} from "./shared";

// "The cover opens": a printed cover of the portfolio swings open on its spine,
// and the camera moves into the page beneath, which is the site's own first screen.

const W = 1;
const H = Math.SQRT2; // A4
const TEX_W = 1400;
const TEX_H = Math.round(TEX_W * H);

function coverTexture() {
  const c = document.createElement("canvas");
  c.width = TEX_W;
  c.height = TEX_H;
  const g = c.getContext("2d")!;
  const m = 90;
  g.fillStyle = PAPER;
  g.fillRect(0, 0, TEX_W, TEX_H);

  // Masthead
  g.fillStyle = INK;
  g.font = `500 30px ${MONO}`;
  g.textBaseline = "alphabetic";
  g.fillText("THE PORTFOLIO", m, m + 30);
  const month = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric" }).format(new Date()).toUpperCase();
  const right = `ISSUE 01 · ${month}`;
  g.fillText(right, TEX_W - m - g.measureText(right).width, m + 30);
  g.fillRect(m, m + 56, TEX_W - 2 * m, 3);

  // Name
  g.fillStyle = MUTED;
  g.font = `500 28px ${MONO}`;
  g.fillText("FULL-STACK & AI ENGINEER · PUNE, INDIA", m, 760);
  g.fillStyle = INK;
  g.font = `330px ${SERIF}`;
  g.fillText("Amaan", m - 8, 1080);
  g.fillText("Shikalgar", m - 8, 1370);
  const w = g.measureText("Shikalgar").width;
  g.fillStyle = SIGNAL;
  g.fillText(".", m - 8 + w, 1370);

  g.fillStyle = INK_2;
  g.font = `italic 64px ${SERIF}`;
  g.fillText("Web apps built end to end, and", m, 1500);
  g.fillText("the search that makes them useful.", m, 1580);

  // Contents strip
  g.fillStyle = INK;
  g.fillRect(m, TEX_H - 300, TEX_W - 2 * m, 3);
  g.font = `500 26px ${MONO}`;
  g.fillStyle = MUTED;
  g.fillText("IN THIS ISSUE", m, TEX_H - 250);
  g.fillStyle = INK;
  g.font = `48px ${SERIF}`;
  ["DocuMind", "Deus Clothing", "SyncChat", "Brainly", "StockFlow"].forEach((t, i) => {
    const x = m + (i % 3) * 400;
    const y = TEX_H - 180 + Math.floor(i / 3) * 70;
    g.fillText(t, x, y);
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// The page under the cover: the site's opening headline, set the same way as on the page.
function pageTexture() {
  const c = document.createElement("canvas");
  c.width = TEX_W;
  c.height = TEX_H;
  const g = c.getContext("2d")!;
  const m = 90;
  g.fillStyle = PAPER;
  g.fillRect(0, 0, TEX_W, TEX_H);
  // a soft gutter shadow along the spine
  const gr = g.createLinearGradient(0, 0, 120, 0);
  gr.addColorStop(0, "rgba(22,21,19,0.16)");
  gr.addColorStop(1, "rgba(22,21,19,0)");
  g.fillStyle = gr;
  g.fillRect(0, 0, 120, TEX_H);

  g.fillStyle = MUTED;
  g.font = `500 26px ${MONO}`;
  g.fillText("FULL-STACK & AI ENGINEER · PUNE, INDIA", m, 300);
  g.fillStyle = INK;
  g.font = `150px ${SERIF}`;
  ["I build web apps end", "to end, and the search", "that makes them"].forEach((l, i) => g.fillText(l, m, 480 + i * 150));
  g.fillStyle = SIGNAL;
  g.font = `italic 150px ${SERIF}`;
  g.fillText("useful.", m, 480 + 3 * 150);

  g.fillStyle = INK_2;
  g.font = `34px ${SANS}`;
  const cols = [
    ["NOW", "Associate Software Engineer Intern", "at CloudHub B.V."],
    ["BEFORE", "Freelance storefront for", "Deus Clothing."],
  ];
  cols.forEach(([h, a, b], i) => {
    const x = m + i * 600;
    g.fillStyle = MUTED;
    g.font = `500 24px ${MONO}`;
    g.fillText(h, x, 1360);
    g.fillStyle = INK_2;
    g.font = `34px ${SANS}`;
    g.fillText(a, x, 1420);
    g.fillText(b, x, 1468);
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export const runCover: RunScene = async (canvas, done) => {
  await fontsReady();

  const renderer = makeRenderer(canvas);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.05, 50);

  scene.add(new THREE.HemisphereLight("#ffffff", PAPER_2, 2.1));
  const sun = new THREE.DirectionalLight("#fff6e8", 1.6);
  sun.position.set(-1.6, 1.4, 2.4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 6;
  sun.shadow.bias = -0.0004;
  const sc = sun.shadow.camera as THREE.OrthographicCamera;
  sc.left = -2;
  sc.right = 2;
  sc.top = 2;
  sc.bottom = -2;
  scene.add(sun);

  // The table the issue lies on: only its shadow shows.
  const table = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.ShadowMaterial({ opacity: 0.12 }));
  table.position.z = -0.02;
  table.receiveShadow = true;
  scene.add(table);

  const book = new THREE.Group();
  scene.add(book);

  const page = new THREE.Mesh(
    new THREE.PlaneGeometry(W, H),
    new THREE.MeshStandardMaterial({ map: pageTexture(), roughness: 0.95 }),
  );
  page.receiveShadow = true;
  page.castShadow = true;
  book.add(page);

  // The cover hinges on its left edge (the spine).
  const hinge = new THREE.Group();
  hinge.position.set(-W / 2, 0, 0.004);
  book.add(hinge);
  const coverGeo = new THREE.PlaneGeometry(W, H, 48, 1);
  coverGeo.translate(W / 2, 0, 0);
  const flat = Float32Array.from(coverGeo.attributes.position.array);
  const front = new THREE.Mesh(coverGeo, new THREE.MeshStandardMaterial({ map: coverTexture(), roughness: 0.6 }));
  const back = new THREE.Mesh(
    coverGeo,
    new THREE.MeshStandardMaterial({ color: PAPER_2, roughness: 0.9, side: THREE.BackSide }),
  );
  front.castShadow = true;
  hinge.add(front, back);

  let dist = 3;
  const onResize = () => {
    dist = fitDistance(camera, W * 1.15, H * 1.12, 0.9);
  };

  const pos = coverGeo.attributes.position as THREE.BufferAttribute;
  const curl = (amount: number) => {
    // Paper bends most near the free edge while it turns.
    for (let i = 0; i < pos.count; i++) {
      const x = flat[i * 3];
      const u = x / W;
      pos.setZ(i, amount * u * u * 0.35);
    }
    pos.needsUpdate = true;
    coverGeo.computeVertexNormals();
  };

  let ended = false;
  const stop = loop(renderer, camera, onResize, (t) => {
    // 0–0.9 s: the issue settles in front of you.
    const settle = easeOut(span(t, 0, 0.9));
    book.rotation.set(-0.32 * (1 - settle), 0.22 * (1 - settle), 0.04 * (1 - settle));
    book.position.y = -0.08 * (1 - settle);

    // 0.9–2.4 s: the cover opens.
    const open = easeInOut(span(t, 0.9, 2.4));
    hinge.rotation.y = -Math.PI * 0.97 * open;
    curl(Math.sin(open * Math.PI));

    // light sweeps across the cover as it lifts
    sun.position.x = -1.6 + 2.4 * open;

    // 2.0–3.0 s: move into the page, which is the site's first screen.
    const dive = easeInOut(span(t, 2.0, 3.0));
    camera.position.set(0.08 * dive, 0.1 * dive, dist * (1 - 0.42 * dive));
    camera.lookAt(0, 0.1 * dive, 0);

    renderer.render(scene, camera);
    if (t > 2.75 && !ended) {
      ended = true;
      done();
    }
  });

  return {
    dispose() {
      stop();
      disposeScene(scene, renderer);
    },
  };
};
