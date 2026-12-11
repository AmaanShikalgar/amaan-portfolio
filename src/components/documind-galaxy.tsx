"use client";

import { useEffect, useRef, useState } from "react";
import type * as T from "three";
import galaxy from "@/data/documind-galaxy.json";
import walk from "@/data/documind-walkthrough.json";

// DocuMind's whole library in meaning-space: each of the 695 chunks is a point, placed by a 3D t-SNE of
// its MiniLM embedding (scripts/documind-galaxy.mjs). Pick a question to see where it lands and what it pulls in.
// Three.js loads only when this scrolls near the screen.

type Chunk = { doc: string; page: number; section: string; text: string };
const chunkText = walk.chunks as Record<string, Chunk>;
const docColours = ["#8f887b", "#5b6b8c", "#a3794a"];

export function DocuMindGalaxy() {
  const host = useRef<HTMLDivElement>(null);
  const api = useRef<{ select: (q: number) => void } | null>(null);
  const [qi, setQi] = useState(0);
  const [hover, setHover] = useState<{ i: number; x: number; y: number } | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let dispose: (() => void) | undefined;
    let cancelled = false;

    const start = async () => {
      const THREE = await import("three");
      const { OrbitControls } = await import("three/examples/jsm/controls/OrbitControls.js");
      if (cancelled) return;

      const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      el.appendChild(renderer.domElement);
      renderer.domElement.style.display = "block";
      renderer.domElement.style.touchAction = "pan-y";

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 50);
      camera.position.set(0.4, 0.6, 3.6);

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableZoom = false; // never hijack the page's scroll
      controls.enablePan = false;
      controls.enableDamping = true;
      controls.autoRotate = !reduce;
      controls.autoRotateSpeed = 0.6;

      const n = galaxy.points.length;
      const pos = new Float32Array(n * 3);
      const base = new Float32Array(n * 3);
      const col = new Float32Array(n * 3);
      const size = new Float32Array(n);
      const alpha = new Float32Array(n);
      const c = new THREE.Color();
      galaxy.points.forEach((p, i) => {
        pos.set([p[0], p[1], p[2]], i * 3);
        c.set(docColours[p[3]]);
        base.set([c.r, c.g, c.b], i * 3);
      });
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      geo.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
      geo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
      geo.setAttribute("aAlpha", new THREE.BufferAttribute(alpha, 1));
      const uniforms = { uScale: { value: 1 }, uTime: { value: 0 } };
      const points = new THREE.Points(
        geo,
        new THREE.ShaderMaterial({
          uniforms,
          transparent: true,
          depthWrite: false,
          vertexShader: /* glsl */ `
            attribute vec3 aColor; attribute float aSize; attribute float aAlpha;
            uniform float uScale; varying vec3 vColor; varying float vAlpha;
            void main() {
              vec4 mv = modelViewMatrix * vec4(position, 1.0);
              gl_Position = projectionMatrix * mv;
              gl_PointSize = aSize * uScale / -mv.z;
              vColor = aColor; vAlpha = aAlpha;
            }`,
          fragmentShader: /* glsl */ `
            varying vec3 vColor; varying float vAlpha;
            void main() {
              float d = length(gl_PointCoord - 0.5);
              if (d > 0.5) discard;
              gl_FragColor = vec4(vColor, vAlpha * smoothstep(0.5, 0.38, d));
              #include <colorspace_fragment>
            }`,
        }),
      );
      scene.add(points);

      // The question: a ring that faces the camera, plus threads to the five passages it keeps.
      const qMarker = new THREE.Mesh(
        new THREE.RingGeometry(0.045, 0.06, 40),
        new THREE.MeshBasicMaterial({ color: "#d9441f", side: THREE.DoubleSide, transparent: true }),
      );
      const qDot = new THREE.Mesh(new THREE.CircleGeometry(0.02, 24), new THREE.MeshBasicMaterial({ color: "#d9441f" }));
      scene.add(qMarker, qDot);
      const lineGeo = new THREE.BufferGeometry();
      lineGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(5 * 2 * 3), 3));
      const lines = new THREE.LineSegments(
        lineGeo,
        new THREE.LineBasicMaterial({ color: "#d9441f", transparent: true, opacity: 0.55 }),
      );
      scene.add(lines);

      const ink = new THREE.Color("#161513");
      const signal = new THREE.Color("#d9441f");
      let target = { size: new Float32Array(n), alpha: new Float32Array(n), col: new Float32Array(n * 3) };

      const select = (k: number) => {
        const q = galaxy.questions[k];
        const cand = new Set(q.candidates);
        const top = new Set(q.top);
        const t = { size: new Float32Array(n), alpha: new Float32Array(n), col: new Float32Array(n * 3) };
        for (let i = 0; i < n; i++) {
          const isTop = top.has(i);
          const isCand = cand.has(i);
          t.size[i] = isTop ? 0.095 : isCand ? 0.055 : 0.036;
          t.alpha[i] = isTop || isCand ? 1 : 0.5;
          const cc = isTop ? signal : isCand ? ink : null;
          if (cc) t.col.set([cc.r, cc.g, cc.b], i * 3);
          else t.col.set(base.subarray(i * 3, i * 3 + 3), i * 3);
        }
        target = t;
        qDot.position.set(q.at[0], q.at[1], q.at[2]);
        qMarker.position.copy(qDot.position);
        const lp = lineGeo.attributes.position as T.BufferAttribute;
        q.top.forEach((i, m) => {
          lp.setXYZ(m * 2, q.at[0], q.at[1], q.at[2]);
          lp.setXYZ(m * 2 + 1, galaxy.points[i][0], galaxy.points[i][1], galaxy.points[i][2]);
        });
        lp.needsUpdate = true;
        // swing the orbit centre toward the question
        controls.target.set(q.at[0] * 0.5, q.at[1] * 0.5, q.at[2] * 0.5);
      };
      // start everything at its resting look, then ease toward the selection
      for (let i = 0; i < n; i++) {
        size[i] = 0.036;
        alpha[i] = 0.6;
        col.set(base.subarray(i * 3, i * 3 + 3), i * 3);
      }
      select(0);
      api.current = { select };

      // hover: find the nearest highlighted point under the cursor
      const v = new THREE.Vector3();
      let pointer: { x: number; y: number } | null = null;
      const onMove = (e: PointerEvent) => {
        const r = renderer.domElement.getBoundingClientRect();
        pointer = { x: e.clientX - r.left, y: e.clientY - r.top };
      };
      const onLeave = () => {
        pointer = null;
        setHover(null);
      };
      renderer.domElement.addEventListener("pointermove", onMove);
      renderer.domElement.addEventListener("pointerleave", onLeave);

      let w = 0;
      let h = 0;
      const resize = () => {
        w = el.clientWidth;
        h = el.clientHeight;
        renderer.setSize(w, h, false);
        renderer.domElement.style.width = w + "px";
        renderer.domElement.style.height = h + "px";
        camera.aspect = w / h;
        camera.position.setLength(w < 640 ? 3.9 : 3.0);
        camera.updateProjectionMatrix();
        uniforms.uScale.value = (h * renderer.getPixelRatio()) / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      };
      resize();
      const ro = new ResizeObserver(resize);
      ro.observe(el);

      // Only draw while on screen.
      let visible = true;
      const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
      io.observe(el);

      let raf = 0;
      let lastHover = -1;
      const tick = (now: number) => {
        raf = requestAnimationFrame(tick);
        if (!visible) return;
        const k = 0.12;
        for (let i = 0; i < n; i++) {
          size[i] += (target.size[i] - size[i]) * k;
          alpha[i] += (target.alpha[i] - alpha[i]) * k;
          for (let d = 0; d < 3; d++) col[i * 3 + d] += (target.col[i * 3 + d] - col[i * 3 + d]) * k;
        }
        geo.attributes.aSize.needsUpdate = true;
        geo.attributes.aAlpha.needsUpdate = true;
        geo.attributes.aColor.needsUpdate = true;
        const pulse = 1 + 0.25 * Math.sin(now / 300);
        qMarker.scale.setScalar(pulse);
        qMarker.quaternion.copy(camera.quaternion);
        qDot.quaternion.copy(camera.quaternion);
        controls.update();

        if (pointer) {
          let best = -1;
          let bestD = 14 * 14;
          for (let i = 0; i < n; i++) {
            if (target.alpha[i] < 1) continue;
            v.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]).project(camera);
            const sx = ((v.x + 1) / 2) * w;
            const sy = ((1 - v.y) / 2) * h;
            const dd = (sx - pointer.x) ** 2 + (sy - pointer.y) ** 2;
            if (dd < bestD) {
              bestD = dd;
              best = i;
            }
          }
          if (best !== lastHover || best >= 0) {
            lastHover = best;
            setHover(best >= 0 ? { i: best, x: pointer.x, y: pointer.y } : null);
          }
          renderer.domElement.style.cursor = best >= 0 ? "pointer" : "grab";
        }
        renderer.render(scene, camera);
      };
      raf = requestAnimationFrame(tick);
      setReady(true);

      dispose = () => {
        cancelAnimationFrame(raf);
        ro.disconnect();
        io.disconnect();
        renderer.domElement.removeEventListener("pointermove", onMove);
        renderer.domElement.removeEventListener("pointerleave", onLeave);
        controls.dispose();
        geo.dispose();
        lineGeo.dispose();
        renderer.dispose();
        renderer.domElement.remove();
      };
    };

    // Load Three.js only when the figure is about to scroll into view.
    const near = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          near.disconnect();
          start();
        }
      },
      { rootMargin: "400px" },
    );
    near.observe(el);
    return () => {
      cancelled = true;
      near.disconnect();
      dispose?.();
    };
  }, []);

  const pick = (k: number) => {
    setQi(k);
    api.current?.select(k);
  };

  const q = galaxy.questions[qi];
  const hovered = hover ? chunkText[String(hover.i)] : null;

  return (
    <div className="no-print border-t border-rule pt-6">
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
        <span className="font-serif text-2xl">The library in meaning-space</span>
        <span className="label">695 chunks · MiniLM embeddings · 3D t-SNE</span>
      </div>
      <div className="mb-4 flex flex-wrap gap-2">
        {galaxy.questions.map((x, i) => (
          <button
            key={x.q}
            type="button"
            onClick={() => pick(i)}
            className={`rounded-full border px-3 py-1 text-left text-sm transition ${
              i === qi ? "border-ink bg-ink text-paper" : "border-rule text-ink-2 hover:border-ink"
            }`}
          >
            {x.q}
          </button>
        ))}
      </div>

      <div ref={host} className="relative h-[420px] w-full overflow-hidden rounded bg-paper-2/60 md:h-[520px]">
        {!ready && (
          <div className="absolute inset-0 grid place-items-center font-mono text-[11px] uppercase tracking-wider text-muted">
            Loading the library…
          </div>
        )}
        {hover && hovered && (
          <div
            className="pointer-events-none absolute z-10 max-w-[280px] rounded border border-rule bg-paper/95 p-3 text-xs shadow-sm backdrop-blur"
            style={{
              left: Math.min(hover.x + 14, (host.current?.clientWidth ?? 400) - 290),
              top: hover.y + 14,
            }}
          >
            <p className="font-medium">{hovered.section || "Untitled section"}</p>
            <p className="mb-1 text-muted">
              {hovered.doc.split(" (")[0]} · p.{hovered.page}
            </p>
            <p className="leading-relaxed text-ink-2">{hovered.text.slice(0, 160)}</p>
          </div>
        )}
        <p className="pointer-events-none absolute bottom-3 left-3 font-mono text-[10px] uppercase tracking-wider text-muted">
          Drag to turn
        </p>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-muted">
        <span className="flex flex-wrap gap-x-4 gap-y-1">
          {galaxy.docs.map((d, i) => (
            <span key={d.title} className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full" style={{ background: docColours[i] }} />
              {d.title}
            </span>
          ))}
        </span>
        <span className="flex items-center gap-3">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-ink" /> 20 candidates
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-signal" /> top 5 after rerank
          </span>
        </span>
      </div>
      <p className="mt-3 max-w-2xl text-xs leading-relaxed text-muted">
        Chunks that mean similar things sit close together, so each PDF forms its own region. The red ring is “
        {q.q}” placed in the same space: the passages DocuMind keeps are the ones around it.
      </p>
    </div>
  );
}
