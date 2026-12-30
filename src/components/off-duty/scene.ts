// @ts-nocheck: procedural drawing code; the typed surface is startScene below.
//
// The Off duty cabinet: a record player, a TV, records filed by genre and PlayStation cases.
// Everything is modelled here except the covers, which come from public/off-duty (see lib/off-duty.ts).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { games, genres } from "@/lib/off-duty";
export type SceneEvents = {
  progress: (done: number) => void;
  album: (i: number) => void;
  game: (i: number) => void;
};
export type Scene = {
  putOn: (album: number) => void;
  pick: (genre: number) => void;
  play: (game: number) => void;
  view: (half: 0 | 1) => void;
  dispose: () => void;
};
export const FIRST_GAME = 1;
const FONT = '"Anek Latin Variable"';
/** Builds the scene inside `host`. `still` keeps the record from spinning (reduced motion). */
export async function startScene(host: HTMLElement, on: SceneEvents, still: boolean): Promise<Scene> {
  await document.fonts.load(`700 40px ${FONT}`);
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, rr = (a, b) => a + rnd() * (b - a);
  const cv = (w, h, f) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    f(c.getContext('2d'), w, h);
    return c;
  };
  const tex = (c, srgb = true) => {
    const t = new THREE.CanvasTexture(c);
    if (srgb)
      t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 16;
    return t;
  };
  const grain = (g, w, h, a) => {
    const d = g.getImageData(0, 0, w, h), p = d.data;
    for (let i = 0; i < p.length; i += 4) {
      const n = (rnd() - .5) * a;
      p[i] += n;
      p[i + 1] += n;
      p[i + 2] += n;
    }
    g.putImageData(d, 0, 0);
  };
  // ---- wood
  const N = [...Array(65536)].map(rnd), vn = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), f = x - xi, g = y - yi, s = f * f * (3 - 2 * f), t = g * g * (3 - 2 * g), h = (a, b) => N[((a & 255) + (b & 255) * 256)];
    return (h(xi, yi) * (1 - s) + h(xi + 1, yi) * s) * (1 - t) + (h(xi, yi + 1) * (1 - s) + h(xi + 1, yi + 1) * s) * t;
  };
  const woodC = cv(1024, 512, (g, w, h) => {
    const d = g.createImageData(w, h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const wob = vn(x / 260, y / 90) * 2.6 + vn(x / 90, y / 40) * .5, ring = Math.sin((y / 34 + wob * 3.1) * 2.2) * .5 + .5, fib = vn(x / 60, y * 1.3), pore = vn(x / 22, y * .9 + 40) > .8 ? .78 : 1, v = (.42 + .33 * ring + .25 * fib) * pore, i = (y * w + x) * 4;
        d.data[i] = 50 + 92 * v;
        d.data[i + 1] = 31 + 66 * v;
        d.data[i + 2] = 18 + 42 * v;
        d.data[i + 3] = 255;
      }
    g.putImageData(d, 0, 0);
  });
  const wood = (rx, ry, rot) => {
    const t = tex(woodC);
    t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping;
    t.repeat.set(rx, ry);
    t.offset.set(rnd(), rnd());
    if (rot) {
      t.rotation = Math.PI / 2;
    }
    return new THREE.MeshPhysicalMaterial({ map: t, bumpMap: t, bumpScale: .6, roughness: .5, clearcoat: .25, clearcoatRoughness: .45 });
  };
  // ---- scene
  const W = () => host.clientWidth, H = () => host.clientHeight;
  const R = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  host.prepend(R.domElement);
  R.toneMapping = THREE.ACESFilmicToneMapping;
  R.toneMappingExposure = 1.12;
  R.shadowMap.enabled = true;
  R.shadowMap.type = THREE.PCFSoftShadowMap;
  R.shadowMap.autoUpdate = false;
  const S = new THREE.Scene();
  S.background = new THREE.Color('#15120f');
  S.environment = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(), .04).texture;
  S.environmentIntensity = .22;
  const cam = new THREE.PerspectiveCamera(30, 1, 1, 80);
  const add = (g, m, x, y, z, p = S) => {
    const o = new THREE.Mesh(g, m);
    o.position.set(x, y, z);
    o.castShadow = o.receiveShadow = true;
    p.add(o);
    return o;
  };
  const box = (w, h, d, r = .03) => new RoundedBoxGeometry(w, h, d, 3, r), std = (c, r = .6, m = 0, e = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: r, metalness: m, ...e });
  // wall and floor
  const plaster = cv(1024, 1024, (g, w, h) => {
    const d = g.createImageData(w, h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const v = 150 + 40 * vn(x / 120, y / 120) + 34 * vn(x / 22, y / 22) + 30 * vn(x / 5, y / 5), i = (y * w + x) * 4;
        d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
        d.data[i + 3] = 255;
      }
    g.putImageData(d, 0, 0);
  });
  const pt = tex(plaster, false);
  pt.wrapS = pt.wrapT = THREE.MirroredRepeatWrapping;
  pt.repeat.set(4, 2.4);
  add(new THREE.PlaneGeometry(60, 36), new THREE.MeshStandardMaterial({ color: '#5c6472', roughness: .95, bumpMap: pt, bumpScale: 1.6 }), 0, 6, -2.1);
  const fl = add(new THREE.PlaneGeometry(60, 30), (() => {
    const m = wood(7, 5);
    m.color.set('#8d8078');
    return m;
  })(), 0, -5.5, 10);
  fl.rotation.x = -Math.PI / 2;
  // ---- cabinet
  const T = .24, CW = 13, CH = 4.55, D = 3.7;
  add(box(CW, T, D), wood(1.6, .7), 0, -T / 2, 0);
  add(box(CW, T, D), wood(1.6, .7), 0, -CH + T / 2, 0);
  for (const x of [-CW / 2 + T / 2, CW / 2 - T / 2])
    add(box(T, CH, D), wood(.6, .8, 1), x, -CH / 2, 0);
  const DX = -.55;
  add(box(T * .8, CH - T, D - .1), wood(.6, .8, 1), DX, -CH / 2, -.03);
  const midY = -CH / 2 + .02;
  add(box(CW / 2 - DX - T, .16, D - .2), wood(1, .6), (CW / 2 + DX) / 2, midY, -.05);
  add(new THREE.BoxGeometry(CW - .2, CH - .2, .08), std('#1d120b', .9), 0, -CH / 2, -D / 2 + .06);
  for (const x of [-5.6, 5.6])
    for (const z of [-1.2, 1.3]) {
      const l = add(new THREE.CylinderGeometry(.17, .1, 1, 20), wood(.3, .3, 1), x, -CH - .45, z);
      l.rotation.z = x > 0 ? .12 : -.12;
    }
  // ---- printed things
  const F = (g, s, w = 700) => g.font = `${w} ${s}px ${FONT}`;
  const fit = (g, t, max, s, w) => {
    F(g, s, w);
    while (g.measureText(t).width > max && s > 8)
      F(g, --s, w);
    return s;
  };
  const wear = (g, w, h) => {
    g.save();
    g.globalCompositeOperation = 'screen';
    g.strokeStyle = 'rgba(255,240,220,.16)';
    g.lineWidth = 5;
    g.strokeRect(1, 1, w - 2, h - 2);
    for (let i = 0; i < 26; i++) {
      g.fillStyle = `rgba(255,240,225,${rr(.04, .2)})`;
      const e = rnd() < .5;
      g.fillRect(e ? rnd() * w : (rnd() < .5 ? 0 : w - 3), e ? (rnd() < .5 ? 0 : h - 3) : rnd() * h, e ? rr(4, 40) : 3, e ? 3 : rr(4, 40));
    }
    g.restore();
    grain(g, w, h, 20);
  };
  let act = 0;
  const wait = [], one = u => new Promise(r => {
    const i = new Image(), t = setTimeout(() => {
      i.src = '';
      r(null);
    }, 15000);
    i.onload = () => {
      clearTimeout(t);
      r(i);
    };
    i.onerror = () => {
      clearTimeout(t);
      r(null);
    };
    i.src = u;
  });
  const img = async (u) => {
    if (act >= 10)
      await new Promise(r => wait.push(r));
    act++;
    let i = null;
    for (let n = 0; n < 3 && !i; n++)
      i = await one(u);
    act--;
    wait.shift()?.();
    if (!i)
      console.error('cover failed', u);
    return i;
  };
  const mean = (im) => {
    const c = cv(24, 24, g => g.drawImage(im, 0, 0, 24, 24)), d = c.getContext('2d').getImageData(0, 0, 24, 24).data;
    let R = 0, G = 0, B = 0, W = 0;
    for (let i = 0; i < d.length; i += 4) {
      const mx = Math.max(d[i], d[i + 1], d[i + 2]), mn = Math.min(d[i], d[i + 1], d[i + 2]), w = (d[i + 3] / 255) * (.06 + (mx - mn) / 255);
      R += d[i] * w;
      G += d[i + 1] * w;
      B += d[i + 2] * w;
      W += w;
    }
    return [R / W, G / W, B / W].map(Math.round);
  };
  const lum = c => (c[0] * .3 + c[1] * .59 + c[2] * .11), css = (c, k = 1) => `rgb(${c.map(v => Math.round(v * k)).join()})`;
  const rich = (c, S = 1.35, a = .2, b = .62) => {
    const k = new THREE.Color(css(c)), h = k.getHSL({}, THREE.SRGBColorSpace);
    k.setHSL(h.h, Math.min(.85, h.s * S), Math.min(b, Math.max(a, h.l)), THREE.SRGBColorSpace);
    const q = k.getStyle(THREE.SRGBColorSpace).match(/[\d.]+/g).map(Number);
    return q.slice(0, 3);
  };
  const GEN = genres.map(g => [g.name, '#1d1a17']);
  const ALB = genres.flatMap((G, g) => G.albums.map(a => ({ t: a.title, a: a.artist, src: `/off-duty/albums/${a.slug}.webp`, g })));
  const GM = games.map(g => ({ ps: g.console, src: `/off-duty/games/${g.slug}` }));
  let got = 0;
  const count = () => on.progress(++got / (ALB.length + GM.length));
  await Promise.all([...ALB.map(async (a) => {
      a.im = await img(a.src);
      count();
      a.col = a.im ? mean(a.im) : [90, 80, 70];
      a.map = tex(cv(600, 600, (g, w, h) => { if (a.im)
        g.drawImage(a.im, 0, 0, w, h); }));
      a.lab = tex(cv(300, 300, (g, w) => {
        g.beginPath();
        g.arc(150, 150, 150, 0, 7);
        g.clip();
        if (a.im)
          g.drawImage(a.im, 0, 0, w, w);
      }));
    }), ...GM.map(async (q) => {
      [q.ci, q.si] = await Promise.all([img(q.src + '-cover.webp'), img(q.src + '-side.webp')]);
      count();
      q.col = q.ci ? mean(q.ci) : [70, 70, 80];
    })]);
  // records, filed by genre
  const recs = [];
  {
    let x = -CW / 2 + T + .12;
    const y0 = -CH + T;
    GEN.forEach((G, gi) => {
      const d = add(new THREE.BoxGeometry(.05, 3.55, 3.05), std('#efe6cf', .85), x + .02, y0 + 1.775, .12);
      const tab = add(new THREE.BoxGeometry(.05, .5, .02), std('#efe6cf', .85), x, y0 + 3.3, 1.66);
      tab.visible = false;
      const lab = cv(300, 84, (g, w, h) => {
        g.fillStyle = '#efe6cf';
        g.fillRect(0, 0, w, h);
        g.fillStyle = G[1];
        g.fillRect(0, 0, 16, h);
        g.fillStyle = '#1d1a17';
        fit(g, G[0], 256, 52, 700);
        g.fillText(G[0], 32, 59);
        grain(g, w, h, 14);
      });
      const L = add(new THREE.BoxGeometry(1.02, .29, .03), std('#ffffff', .8, 0, { map: tex(lab) }), x + .6, y0 + 3.66, 1.62);
      L.userData.g = gi;
      x += .1;
      ALB.forEach((al, ai) => {
        if (al.g !== gi)
          return;
        const t = .158, rc = rich(al.col), c = css(rc), s = cv(64, 1024, (g, w, h) => {
          g.fillStyle = c;
          g.fillRect(0, 0, w, h);
          grain(g, w, h, 16);
          const L = lum(rc) > 125;
          g.translate(w / 2, 26);
          g.rotate(Math.PI / 2);
          g.textBaseline = 'middle';
          g.fillStyle = L ? '#14110f' : '#fff';
          const ti = al.t, ar = al.a;
          fit(g, ti, 560, 43, 700);
          g.fillText(ti, 0, 3);
          g.textAlign = 'right';
          fit(g, ar, 360, 34, 500);
          g.fillText(ar, h - 52, 3);
        });
        const m = std(c, .72);
        const o = add(new THREE.BoxGeometry(t, rr(3.08, 3.14), 3.1), [m, m, std('#cfc4ad', .9), m, std('#fff', .7, 0, { map: tex(s) }), m], x + t / 2, 0, rr(.02, .13));
        o.position.y = y0 + o.geometry.parameters.height / 2;
        o.rotation.z = rr(-.006, .006);
        o.userData.a = ai;
        recs.push(o);
        x += t + .01;
      });
      x += .1;
    });
  }
  // games, in PlayStation cases
  const cases = [];
  const caseM = o => std('#fff', .35, 0, { clearcoat: 1, clearcoatRoughness: .16, ...o });
  const band = (g, w, h, n, b) => {
    g.fillStyle = n === 5 ? '#dfe1e4' : '#0a4ea8';
    g.fillRect(0, 0, w, h);
    const L = n === 5 ? PS5 : PS4;
    if (!L)
      return;
    if (b) {
      const k = h * .52 / L.height;
      g.drawImage(L, w * .05, (h - L.height * k) / 2, L.width * k, L.height * k);
    }
    else {
      const k = Math.min(h * .9 / L.width, w * .62 / L.height);
      g.save();
      g.translate(w / 2, h / 2);
      g.rotate(Math.PI / 2);
      g.drawImage(L, -L.width * k / 2, -L.height * k / 2, L.width * k, L.height * k);
      g.restore();
    }
  };
  const [PS5, PS4] = await Promise.all([img('/off-duty/ps5.svg'), img('/off-duty/ps4.svg')]);
  const spine = q => cv(168, 940, (g, w, h) => {
    band(g, w, 188, q.ps);
    if (q.si)
      g.drawImage(q.si, 0, 188, w, 752);
  });
  // the TV picture is only fetched when a game is picked
  const tune = async (i) => {
    const q = GM[i];
    if (q.asked)
      return;
    q.asked = 1;
    [q.hi, q.li] = await Promise.all([img(q.src + '-hero.webp'), img(q.src + '-logo.webp')]);
  };
  const front = q => cv(600, 900, (g, w, h) => {
    const c = q.ci;
    if (c)
      g.drawImage(c, 0, c.height * .02, c.width, c.height * .96, 0, 74, w, h - 74);
    band(g, w, 74, q.ps, 1);
  });
  [0, 1].forEach(row => {
    let x = DX + .3;
    const y0 = row ? -CH + T : midY + .08;
    for (let i = 0; i < 12; i++) {
      const q = GM[row * 12 + i], hgt = 1.78, w = .335;
      const side = caseM({ color: '#0f3f9e', emissive: '#06205c', emissiveIntensity: .35 });
      const o = add(box(w, hgt, 1.2, .025), side, x + w / 2, y0 + hgt / 2, 1.0 + rr(-.04, .04));
      const p = add(new THREE.PlaneGeometry(w - .035, hgt - .1), caseM({ map: tex(spine(q)) }), 0, -.03, .602, o);
      p.castShadow = false;
      const fp = add(new THREE.PlaneGeometry(1.12, hgt - .1), caseM({ map: tex(front(q)) }), w / 2 + .002, -.03, -.01, o);
      fp.rotation.y = Math.PI / 2;
      o.userData = { q, x: o.position.x, y: o.position.y, z: o.position.z };
      cases.push(o);
      x += w + .02;
    }
    // a bookend object at the end of each row
    if (row === 0) {
      const pad = new THREE.Group();
      pad.position.set(5.35, y0 + .36, 1);
      S.add(pad);
      const wm = std('#e8e6df', .45);
      const b = add(new THREE.CapsuleGeometry(.36, .62, 10, 24), wm, 0, 0, 0, pad);
      b.rotation.z = Math.PI / 2;
      b.scale.z = .6;
      for (const s of [-1, 1]) {
        const g = add(new THREE.CapsuleGeometry(.25, .42, 10, 24), wm, s * .55, -.13, .05, pad);
        g.rotation.z = s * .35;
        add(new THREE.CylinderGeometry(.115, .13, .14, 24), std('#1b1b1d', .7), s * .24, -.09, .26, pad).rotation.x = Math.PI / 2.1;
      }
      ['#e4434b', '#3c8f5a', '#3c6fa8', '#e0b23c'].forEach((c, i) => {
        const a = i * Math.PI / 2;
        add(new THREE.SphereGeometry(.05, 16, 12), std(c, .25), .52 + Math.cos(a) * .1, .1 + Math.sin(a) * .1, .23, pad);
      });
      add(box(.24, .075, .05, .01), std('#1b1b1d', .6), -.54, .09, .285, pad);
      add(box(.075, .24, .05, .01), std('#1b1b1d', .6), -.54, .09, .285, pad);
      pad.rotation.x = -.25;
    }
    else {
      const pot = add(new THREE.CylinderGeometry(.42, .32, .62, 40), std('#c96f4a', .85), 5.3, y0 + .31, .9);
      for (let i = 0; i < 16; i++) {
        const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, .25, 0), new THREE.Vector3(Math.cos(i * 2.4) * .2, .75 + rnd() * .2, Math.sin(i * 2.4) * .2), new THREE.Vector3(Math.cos(i * 2.4) * rr(.35, .62), rr(.5, 1.02), Math.sin(i * 2.4) * rr(.2, .5)));
        add(new THREE.TubeGeometry(c, 14, .028, 6), std(i % 3 ? '#3f7a4a' : '#6fa35a', .6), 0, 0, 0, pot);
      }
    }
  });
  // ---- upright turntable
  const tt = new THREE.Group();
  tt.position.set(-3.75, 0, .1);
  S.add(tt);
  const pm = wood(.8, .8);
  add(box(4.7, 3.85, .42, .1), pm, 0, 2.1, 0, tt).rotation.x = -.06;
  add(box(4.9, .28, 1.7, .06), std('#1c1c1e', .45), 0, .14, .2, tt);
  const face = new THREE.Group();
  face.position.set(0, 2.12, .235);
  face.rotation.x = -.06;
  tt.add(face);
  add(new THREE.CylinderGeometry(1.64, 1.64, .1, 128), std('#b9bbbd', .28, 1), -.36, .06, .04, face).rotation.x = Math.PI / 2;
  const disc = new THREE.Group();
  disc.position.set(-.36, .06, .12);
  face.add(disc);
  const gro = cv(1024, 1024, (g, w, h) => {
    g.fillStyle = '#808080';
    g.fillRect(0, 0, w, h);
    for (let r = 180; r < 506; r += 1.5) {
      const v = [230, 300, 372, 440].some(b => Math.abs(r - b) < 3) ? 150 : rr(70, 190);
      g.strokeStyle = `rgb(${v},${v},${v})`;
      g.lineWidth = 1.1;
      g.beginPath();
      g.arc(512, 512, r, 0, 7);
      g.stroke();
    }
  });
  const vin = new THREE.MeshPhysicalMaterial({ color: '#060607', roughness: .55, metalness: 0, bumpMap: tex(gro, false), bumpScale: .8, specularIntensity: .35, envMapIntensity: .25 });
  {
    const m = add(new THREE.CylinderGeometry(1.52, 1.52, .035, 160), [std('#0b0b0d', .4), vin, vin], 0, 0, 0, disc);
    m.rotation.x = Math.PI / 2;
  }
  // light catching the grooves: stays still while the record turns
  const shine = cv(512, 512, (g) => {
    const a = g.createConicGradient(-.55, 256, 256);
    [[0, 0], [.06, .34], [.13, 0], [.5, 0], [.56, .24], [.63, 0], [1, 0]].forEach(([p, o]) => a.addColorStop(p, `rgba(255,226,200,${o})`));
    g.fillStyle = a;
    g.beginPath();
    g.arc(256, 256, 252, 0, Math.PI * 2);
    g.moveTo(350, 256);
    g.arc(256, 256, 94, 0, Math.PI * 2, true);
    g.fill();
  });
  const sh = add(new THREE.CircleGeometry(1.5, 96), new THREE.MeshBasicMaterial({ map: tex(shine), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .5 }), -.36, .06, .142, face);
  sh.castShadow = false;
  const lb = add(new THREE.CircleGeometry(.52, 64), std('#fff', .75, 0, { map: ALB[0].lab }), 0, 0, .02, disc);
  add(new THREE.CylinderGeometry(.045, .045, .16, 20), std('#d6d6d6', .2, 1), 0, 0, .05, disc).rotation.x = Math.PI / 2;
  const chrome = std('#b9babd', .3, 1);
  const arm = new THREE.Group();
  arm.position.set(1.78, 1.35, .12);
  face.add(arm);
  add(new THREE.CylinderGeometry(.27, .31, .2, 48), std('#2a2a2c', .35, .6), 0, 0, 0, arm).rotation.x = Math.PI / 2;
  add(new THREE.CylinderGeometry(.17, .17, .34, 48), chrome, 0, 0, .12, arm).rotation.x = Math.PI / 2;
  {
    const c = new THREE.CatmullRomCurve3([[0, .42, .2], [0, 0, .24], [-.02, -.9, .22], [-.1, -1.55, .18], [-.26, -1.86, .13]].map(p => new THREE.Vector3(...p)));
    add(new THREE.TubeGeometry(c, 60, .042, 14), chrome, 0, 0, 0, arm);
    add(new THREE.CylinderGeometry(.13, .13, .3, 32), std('#1b1b1d', .4, .5), 0, .5, .2, arm);
    const hd = add(box(.16, .36, .11, .025), std('#1b1b1d', .4), -.33, -1.98, .12, arm);
    hd.rotation.z = -.42;
  }
  for (const [y, r] of [[-1.05, .17], [-1.5, .11]]) {
    add(new THREE.CylinderGeometry(r, r, .14, 40), chrome, 1.82, y, .05, face).rotation.x = Math.PI / 2;
  }
  const led = add(new THREE.SphereGeometry(.035, 12, 12), new THREE.MeshBasicMaterial({ color: '#ff7a4d' }), -1.95, -1.6, .03, face);
  // ---- now-playing sleeve leaning on the wall
  const slM = std('#fff', .6, 0, { map: ALB[0].map, envMapIntensity: .4, specularIntensity: .3 });
  const edge = std('#d9cdb5', .9);
  const sl = add(new THREE.BoxGeometry(2.95, 2.95, .06), [edge, edge, edge, edge, slM, edge], .42, 1.45, -.45);
  sl.rotation.set(-.17, .0, .0);
  // ---- small CRT
  const tv = new THREE.Group();
  tv.position.set(4.25, 0, .15);
  tv.rotation.y = -.1;
  S.add(tv);
  const pl = std('#d8d2c2', .5, 0, { clearcoat: .15 });
  add(box(3.5, 2.85, 1.5, .16), pl, 0, 1.52, .1, tv);
  add(box(2.7, 2.3, 1.3, .3), pl, 0, 1.5, -.9, tv);
  add(box(2.62, 2.2, .16, .12), std('#1a1a1b', .5), -.3, 1.62, .82, tv);
  const scC = document.createElement('canvas');
  scC.width = 640;
  scC.height = 512;
  const scT = tex(scC);
  const sg = new THREE.PlaneGeometry(2.3, 1.86, 24, 24);
  {
    const p = sg.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) / 1.15, y = p.getY(i) / .93;
      p.setZ(i, .13 * (1 - x * x * .55) * (1 - y * y * .55));
    }
    sg.computeVertexNormals();
  }
  const scr = add(sg, new THREE.MeshPhysicalMaterial({ color: '#050505', emissive: '#fff', emissiveMap: scT, emissiveIntensity: 1.5, roughness: .22, specularIntensity: .45, envMapIntensity: .9 }), -.3, 1.62, .86, tv);
  scr.castShadow = false;
  for (const y of [2.45, 1.95])
    add(new THREE.CylinderGeometry(.15, .17, .16, 32), std('#2a2a2c', .4), 1.36, y, .88, tv).rotation.x = Math.PI / 2;
  for (let i = 0; i < 6; i++)
    add(box(.42, .035, .03, .01), std('#6f6a5e', .8), 1.36, 1.45 - i * .11, .855, tv);
  for (const s of [-1, 1]) {
    const a = add(new THREE.CylinderGeometry(.015, .022, 1.5, 10), chrome, s * .5, 3.55, -.2, tv);
    a.rotation.z = -s * .6;
  }
  const drawTV = (q, t, since) => {
    const g = scC.getContext('2d'), w = 640, h = 512;
    g.fillStyle = '#000';
    g.fillRect(0, 0, w, h);
    if (q.hi) {
      const k = h / q.hi.height * 1.02, W2 = q.hi.width * k, p = .5 + .32 * Math.sin(t * .22);
      g.drawImage(q.hi, -(W2 - w) * p, -4, W2, h * 1.02);
    }
    if (!q.li && q.ci) {
      const ch = 430, cw = ch * q.ci.width / q.ci.height;
      g.fillStyle = 'rgba(0,0,0,.25)';
      g.fillRect(0, 0, w, h);
      g.drawImage(q.ci, (w - cw) / 2, (h - ch) / 2, cw, ch);
    }
    if (q.li) {
      const k = Math.min(460 / q.li.width, 190 / q.li.height), lw = q.li.width * k, lh = q.li.height * k;
      g.fillStyle = 'rgba(0,0,0,.25)';
      g.fillRect(0, 0, w, h);
      g.shadowColor = lum(q.lc ??= mean(q.li)) < 70 ? 'rgba(255,255,255,.9)' : 'rgba(0,0,0,.8)';
      g.shadowBlur = 22;
      g.drawImage(q.li, (w - lw) / 2, (h - lh) / 2, lw, lh);
      g.shadowBlur = 0;
    }
    if (since < .35) {
      for (let y = 0; y < h; y += 4)
        for (let x = 0; x < w; x += 8) {
          const v = rnd() * 210;
          g.fillStyle = `rgb(${v},${v},${v})`;
          g.fillRect(x, y, 8, 4);
        }
    }
    g.fillStyle = 'rgba(0,0,0,.24)';
    for (let y = 0; y < h; y += 5)
      g.fillRect(0, y, w, 2);
    const v = g.createRadialGradient(320, 256, 190, 320, 256, 430);
    v.addColorStop(0, 'rgba(0,0,0,0)');
    v.addColorStop(1, 'rgba(0,0,0,.8)');
    g.fillStyle = v;
    g.fillRect(0, 0, w, h);
    scT.needsUpdate = true;
  };
  // ---- light
  const key = new THREE.SpotLight('#ffd2a1', 900, 40, .62, .75, 2);
  key.position.set(-6, 12, 12);
  key.target.position.set(0, -1.2, 0);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.radius = 7;
  key.shadow.bias = -.0004;
  key.shadow.normalBias = .03;
  S.add(key, key.target);
  const fill = new THREE.DirectionalLight('#8fa9e8', .55);
  fill.position.set(10, 5, 12);
  S.add(fill);
  const glow = new THREE.PointLight('#ff7a4d', 60, 14, 1.7);
  glow.position.set(-3.7, 2.4, -1.25);
  S.add(glow);
  const glow2 = glow.clone();
  glow2.intensity = 26;
  glow2.position.set(.4, 1.6, -1.5);
  S.add(glow2);
  const tvl = new THREE.PointLight('#fff', 5, 6, 2);
  tvl.position.set(3.9, -.1, 2.6);
  S.add(tvl);
  const front2 = new THREE.SpotLight('#ffe2c4', 150, 30, .5, 1, 2);
  front2.position.set(3, 1.5, 15);
  front2.target.position.set(1, -2.6, 0);
  S.add(front2, front2.target);
  // ---- frame
  const rt = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, samples: 4 });
  const comp = new EffectComposer(R, rt);
  comp.addPass(new RenderPass(S, cam));
  const ao = new GTAOPass(S, cam, 8, 8);
  ao.updateGtaoMaterial({ radius: .55, distanceExponent: 1.4, thickness: 1, scale: 1, samples: 16 });
  ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, radiusExponent: 1, rings: 2, samples: 16 });
  ao.blendIntensity = .85;
  comp.addPass(ao);
  const bl = new UnrealBloomPass(new THREE.Vector2(8, 8), .1, .5, .96);
  comp.addPass(bl);
  comp.addPass(new OutputPass());
  let side = 0, camX = -3.1;
  const view = i => { side = i; };
  let tall = false, tier = matchMedia('(pointer: coarse)').matches ? 1 : 0;
  function size() {
    const w = W(), h = H(), dpr = Math.min(devicePixelRatio, [2, 1.5, 1, .8][tier]);
    R.setPixelRatio(dpr);
    R.setSize(w, h);
    comp.setPixelRatio(dpr);
    comp.setSize(w, h);
    cam.aspect = w / h;
    tall = cam.aspect <= 1;
    ao.enabled = tier === 0;
    const need = tall ? Math.max(5.9, 3.52 / cam.aspect) : Math.max(11.7 / 2, (14.4 / 2) / cam.aspect), cx = tall ? camX : 0;
    cam.position.set(cx, 2.1, need / Math.tan(15 * Math.PI / 180) + 1.6);
    cam.lookAt(cx, tall ? -.9 : -.42, 0);
    cam.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(size);
  ro.observe(host);
  size();
  let cur = 0, game = FIRST_GAME, sw = -9, gsw = -9, now = 0, prevGame = FIRST_GAME;
  const ease = x => x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x);
  const vivid = c => {
    const k = new THREE.Color(css(c)), h = k.getHSL({});
    return k.setHSL(h.h, Math.min(1, h.s * 1.5 + .12), .56);
  };
  const tint = vivid(ALB[0].col);
  const putOn = i => {
    if (i === cur)
      return;
    cur = i;
    sw = now;
    on.album(i);
  };
  const pick = g => putOn(ALB.findIndex(a => a.g === g));
  const play = i => {
    if (i === game)
      return;
    prevGame = game;
    game = i;
    gsw = now;
    tune(i);
    on.game(i);
  };
  let shown = 0;
  const frame = t => {
    now = t;
    const tx = side ? 3 : -3.1;
    if (tall && Math.abs(tx - camX) > .002) {
      camX += (tx - camX) * .12;
      cam.position.x = camX;
      cam.lookAt(camX, -.9, 0);
    }
    const a = t - sw;
    const lift = a < 2.2 ? ease(a / .45) * (1 - ease((a - 1.6) / .55)) : 0;
    if (a >= .75 && shown !== cur) {
      shown = cur;
      lb.material.map = ALB[cur].lab;
      slM.map = ALB[cur].map;
    }
    if (!still)
      disc.rotation.z = -t * 3.49;
    arm.rotation.z = -.17 - Math.sin(t * 3.49) * .004 + lift * .33;
    const flip = a < 1.5 ? ease(a / 1.5) : 1;
    sl.rotation.y = flip * Math.PI * 2;
    sl.position.y = 1.45 + Math.sin(flip * Math.PI) * .25;
    sl.position.z = -.45 + Math.sin(flip * Math.PI) * 1.3;
    tint.lerp(vivid(ALB[shown].col), .12);
    glow.color.copy(tint);
    glow2.color.copy(tint);
    led.material.color.copy(tint);
    recs.forEach(o => {
      const on = o.userData.a === cur ? 1 : 0;
      o.userData.p = (o.userData.p ?? 0) + (on - (o.userData.p ?? 0)) * .15;
      o.position.z = (o.userData.z ??= o.position.z) + o.userData.p * .42;
    });
    cases.forEach((o, i) => {
      const out = i === game ? ease((t - gsw) / .7) : i === prevGame ? 1 - ease((t - gsw) / .5) : 0;
      o.position.z = o.userData.z + ease(out * 1.6) * 2.1;
      o.position.y = o.userData.y + out * .06;
      o.rotation.y = -ease(out * 1.6 - .6) * 1.3;
      o.position.x = o.userData.x + out * .35;
    });
    drawTV(GM[t - gsw > .6 ? game : prevGame], t, t - gsw - .6);
    tvl.color.set(css(GM[game].col)).lerp(new THREE.Color('#fff'), .5);
    R.shadowMap.needsUpdate = t < 1 || t - sw < 3 || t - gsw < 1.5;
    comp.render();
  };
  const ray = new THREE.Raycaster(), m = new THREE.Vector2();
  const hit = e => {
    m.set(e.offsetX / W() * 2 - 1, 1 - e.offsetY / H() * 2);
    ray.setFromCamera(m, cam);
    const h = ray.intersectObjects(S.children, true)[0]?.object;
    if (!h)
      return;
    let o = h;
    while (o && o.parent !== S && !cases.includes(o))
      o = o.parent;
    if (cases.includes(o))
      return () => play(cases.indexOf(o));
    if (h.userData.a !== undefined)
      return () => putOn(h.userData.a);
    if (h.userData.g !== undefined)
      return () => pick(h.userData.g);
  };
  R.domElement.addEventListener('click', e => {
    const h = hit(e);
    h?.();
  });
  R.domElement.addEventListener('pointermove', e => R.domElement.style.cursor = hit(e) ? 'pointer' : '');
  tune(game);
  // Slow computers: after a moment, step down (no contact shadows, then fewer pixels) until it runs smoothly.
  const clock = new THREE.Clock();
  let n = 0, sum = 0, last = 0;
  R.setAnimationLoop(() => {
    const t = clock.getElapsedTime(), dt = t - last;
    last = t;
    if (t > 1.5) {
      sum += Math.min(dt, .2);
      if (++n === 24) {
        if (sum / n > (tier < 2 ? .025 : .036) && tier < 3) {
          tier++;
          size();
        }
        n = sum = 0;
      }
    }
    frame(t);
  });
  return { putOn, pick, play, view, dispose() {
      R.setAnimationLoop(null);
      ro.disconnect();
      S.traverse(o => {
        o.geometry?.dispose();
        [o.material].flat().forEach(k => {
          if (!k)
            return;
          for (const v of Object.values(k))
            if (v?.isTexture)
              v.dispose();
          k.dispose();
        });
      });
      comp.dispose();
      R.dispose();
      R.domElement.remove();
    } };
}
