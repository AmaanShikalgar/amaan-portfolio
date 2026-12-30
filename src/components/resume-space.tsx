"use client";

import { useEffect, useRef, useState } from "react";
import type * as T from "three";
import { resumePassages } from "@/lib/content";
import { loadSpace } from "@/lib/semantic";

// The resume in meaning-space: each passage is a point (top 3 principal components of its embedding).
// A query appears among them, placed by how similar it is to each passage, with threads to its 3 best matches.

type Props = { query: string; scores: number[] | null; top: number[] };

export function ResumeSpace({ query, scores, top }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const labels = useRef<(HTMLSpanElement | null)[]>([]);
  const qLabel = useRef<HTMLSpanElement>(null);
  const api = useRef<{ update: (p: Props) => void } | null>(null);
  const props = useRef<Props>({ query, scores, top });
  const [ready, setReady] = useState(false);
  props.current = { query, scores, top };

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let dispose: (() => void) | undefined;
    let cancelled = false;

    const start = async () => {
      const [THREE, { passagePoints }] = await Promise.all([import("three"), loadSpace()]);
      if (cancelled) return;
      const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      el.prepend(renderer.domElement);
      renderer.domElement.style.display = "block";

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 20);
      camera.position.set(0, 0, 4);
      const world = new THREE.Group();
      scene.add(world);

      const n = passagePoints.length;
      const dotGeo = new THREE.SphereGeometry(0.035, 20, 12);
      const dots = passagePoints.map((p) => {
        const m = new THREE.Mesh(dotGeo, new THREE.MeshBasicMaterial({ color: "#3d3a35", transparent: true }));
        m.position.set(...p);
        world.add(m);
        return m;
      });
      // faint web between each passage and its two nearest neighbours, so the space reads as a structure
      const web: number[] = [];
      passagePoints.forEach((p, i) => {
        passagePoints
          .map((q, j) => ({ j, d: Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) }))
          .filter((x) => x.j !== i)
          .sort((a, b) => a.d - b.d)
          .slice(0, 2)
          .forEach(({ j }) => web.push(...p, ...passagePoints[j]));
      });
      const webGeo = new THREE.BufferGeometry();
      webGeo.setAttribute("position", new THREE.Float32BufferAttribute(web, 3));
      world.add(
        new THREE.LineSegments(webGeo, new THREE.LineBasicMaterial({ color: "#77726a", transparent: true, opacity: 0.18 })),
      );

      const qDot = new THREE.Mesh(
        new THREE.SphereGeometry(0.06, 24, 16),
        new THREE.MeshBasicMaterial({ color: "#2f5be0", transparent: true, opacity: 0 }),
      );
      world.add(qDot);
      const threadGeo = new THREE.BufferGeometry();
      threadGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(3 * 2 * 3), 3));
      const threads = new THREE.LineSegments(
        threadGeo,
        new THREE.LineBasicMaterial({ color: "#2f5be0", transparent: true, opacity: 0 }),
      );
      world.add(threads);

      const qTarget = new THREE.Vector3();
      let qVisible = 0;
      let topSet = new Set<number>();
      const ink = new THREE.Color("#3d3a35");
      const signal = new THREE.Color("#2f5be0");

      const update = ({ scores, top }: Props) => {
        topSet = new Set(top);
        if (scores) {
          // softmax over cosine similarity: the query sits nearest the passages it matches best
          const w = scores.map((s) => Math.exp(s * 9));
          const sum = w.reduce((a, b) => a + b, 0);
          qTarget.set(0, 0, 0);
          passagePoints.forEach((p, i) => qTarget.add(new THREE.Vector3(...p).multiplyScalar(w[i] / sum)));
          if (qVisible === 0) qDot.position.set(0, 0, 0);
          qVisible = 1;
        } else {
          qVisible = 0;
        }
      };
      update(props.current);
      api.current = { update };

      let w = 0;
      let h = 0;
      const resize = () => {
        w = el.clientWidth;
        h = el.clientHeight;
        renderer.setSize(w, h, false);
        renderer.domElement.style.width = w + "px";
        renderer.domElement.style.height = h + "px";
        camera.aspect = w / h;
        // fit the unit ball, wider than tall on desktop
        const vFov = THREE.MathUtils.degToRad(camera.fov);
        camera.position.z = Math.max(1.25 / Math.tan(vFov / 2), 1.25 / Math.tan(vFov / 2) / camera.aspect);
        camera.updateProjectionMatrix();
      };
      resize();
      const ro = new ResizeObserver(resize);
      ro.observe(el);
      let visible = true;
      const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
      io.observe(el);

      // drag to turn
      let drag: { x: number; y: number } | null = null;
      let spinY = 0;
      let spinX = 0.25;
      const down = (e: PointerEvent) => (drag = { x: e.clientX, y: e.clientY });
      const move = (e: PointerEvent) => {
        if (!drag) return;
        spinY += (e.clientX - drag.x) * 0.008;
        spinX = Math.max(-1, Math.min(1, spinX + (e.clientY - drag.y) * 0.006));
        drag = { x: e.clientX, y: e.clientY };
      };
      const up = () => (drag = null);
      renderer.domElement.addEventListener("pointerdown", down);
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
      renderer.domElement.style.cursor = "grab";
      renderer.domElement.style.touchAction = "pan-y";

      const v = new THREE.Vector3();
      let raf = 0;
      let last = performance.now();
      const tick = (now: number) => {
        raf = requestAnimationFrame(tick);
        if (!visible) return;
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        if (!drag && !reduce) spinY += dt * 0.12;
        world.rotation.set(spinX, spinY, 0);

        qDot.position.lerp(qTarget, 0.08);
        const qm = qDot.material as T.MeshBasicMaterial;
        qm.opacity += (qVisible - qm.opacity) * 0.1;
        const tm = threads.material as T.LineBasicMaterial;
        tm.opacity += (qVisible * 0.8 - tm.opacity) * 0.1;
        const tp = threadGeo.attributes.position as T.BufferAttribute;
        [...topSet].slice(0, 3).forEach((i, k) => {
          tp.setXYZ(k * 2, qDot.position.x, qDot.position.y, qDot.position.z);
          tp.setXYZ(k * 2 + 1, ...passagePoints[i]);
        });
        tp.needsUpdate = true;

        world.updateMatrixWorld();
        dots.forEach((d, i) => {
          const on = qVisible && topSet.has(i);
          const m = d.material as T.MeshBasicMaterial;
          m.color.lerp(on ? signal : ink, 0.12);
          m.opacity += ((qVisible && !on ? 0.35 : 1) - m.opacity) * 0.1;
          d.scale.setScalar(d.scale.x + ((on ? 1.6 : 1) - d.scale.x) * 0.12);
          // pin the HTML label to the point
          const lab = labels.current[i];
          if (lab) {
            v.copy(d.position).applyMatrix4(world.matrixWorld).project(camera);
            lab.style.transform = `translate(${((v.x + 1) / 2) * w + 8}px, ${((1 - v.y) / 2) * h - 7}px)`;
            lab.style.opacity = String(qVisible ? (on ? 1 : 0.25) : 0.6);
            lab.style.color = on ? "#2f5be0" : "";
            lab.style.zIndex = String(Math.round((1 - v.z) * 1000));
          }
        });
        if (qLabel.current) {
          v.copy(qDot.position).applyMatrix4(world.matrixWorld).project(camera);
          qLabel.current.style.transform = `translate(calc(${((v.x + 1) / 2) * w - 12}px - 100%), ${((1 - v.y) / 2) * h + 6}px)`;
          qLabel.current.style.opacity = String(qm.opacity);
        }
        renderer.render(scene, camera);
      };
      raf = requestAnimationFrame(tick);
      setReady(true);

      dispose = () => {
        cancelAnimationFrame(raf);
        ro.disconnect();
        io.disconnect();
        renderer.domElement.removeEventListener("pointerdown", down);
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", up);
        dotGeo.dispose();
        webGeo.dispose();
        threadGeo.dispose();
        renderer.dispose();
        renderer.domElement.remove();
      };
    };

    let begun = false;
    const near = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          near.disconnect();
          begun = true;
          start();
        }
      },
      { rootMargin: "300px" },
    );
    near.observe(el);
    // After the opening the page rests on the desk for a few scrolls. Get this ready then, a while after the desk has
    // faded in, so that loading it doesn't make the page stutter as it scrolls on.
    const html = document.documentElement;
    let early = 0;
    const opened = new MutationObserver(() => {
      if (!html.hasAttribute("data-hero-open")) return;
      opened.disconnect();
      early = window.setTimeout(() => {
        near.disconnect();
        if (!begun) start();
      }, 1100);
    });
    if (html.hasAttribute("data-hero")) opened.observe(html, { attributes: true, attributeFilter: ["data-hero-open"] });
    return () => {
      cancelled = true;
      near.disconnect();
      opened.disconnect();
      window.clearTimeout(early);
      dispose?.();
    };
  }, []);

  useEffect(() => {
    api.current?.update({ query, scores, top });
  }, [query, scores, top]);

  return (
    <figure className="no-print mt-8">
      <div ref={host} className="relative h-[300px] w-full overflow-hidden md:h-[340px]">
        {resumePassages.map((p, i) => (
          <span
            hidden={resumePassages.findIndex((x) => x.section === p.section) !== i && !top.includes(i)}
            key={i}
            ref={(e) => {
              labels.current[i] = e;
            }}
            className="pointer-events-none absolute left-0 top-0 whitespace-nowrap text-sm text-muted transition-colors"
            style={{ opacity: ready ? undefined : 0 }}
          >
            {p.section}
          </span>
        ))}
        <span
          ref={qLabel}
          className="pointer-events-none absolute left-0 top-0 max-w-[16rem] truncate font-serif text-lg text-signal"
          style={{ opacity: 0 }}
        >
          {query && `“${query}”`}
        </span>
      </div>
      <figcaption className="mt-2 flex flex-wrap justify-between gap-2 text-xs text-muted">
        <span>
          My resume in meaning-space: 20 passages, laid out by their embeddings. Your question lands near what it means.
        </span>
        <span className="text-sm">Drag to turn</span>
      </figcaption>
    </figure>
  );
}
