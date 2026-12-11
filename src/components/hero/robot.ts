import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

// A porcelain-and-brass robot arm, modelled from primitives. It reaches in from the right, palm down,
// index finger out, the way the hand reaches for Adam's in the fresco.
//
// Local frame: the index fingertip sits at the origin, +X runs from the fingertip back toward the
// shoulder, +Y is up and +Z points at the viewer.

const SIGNAL = "#d9441f";

export type RobotArm = {
  group: THREE.Group;
  /** 0 = relaxed and drawn back, 1 = index finger straight, reaching. */
  setReach: (r: number) => void;
};

function materials() {
  return {
    shell: new THREE.MeshPhysicalMaterial({
      color: "#efe9dd",
      roughness: 0.38,
      clearcoat: 0.9,
      clearcoatRoughness: 0.25,
      sheen: 0.3,
    }),
    brass: new THREE.MeshStandardMaterial({ color: "#b38b52", metalness: 1, roughness: 0.32 }),
    dark: new THREE.MeshStandardMaterial({ color: "#2a2723", metalness: 0.55, roughness: 0.5 }),
    glow: new THREE.MeshBasicMaterial({ color: SIGNAL, toneMapped: false }),
    core: new THREE.MeshStandardMaterial({
      color: "#3a2a22",
      emissive: SIGNAL,
      emissiveIntensity: 0.9,
      metalness: 0.3,
      roughness: 0.4,
    }),
  };
}
type Mats = ReturnType<typeof materials>;

// A capsule lying along -X, starting at the group's origin.
function segment(len: number, r: number, mat: THREE.Material) {
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, Math.max(len - 2 * r, 0.001), 6, 16), mat);
  m.rotation.z = Math.PI / 2;
  m.position.x = -len / 2;
  return m;
}

// A finger: a chain of segments that curls downward as the bend angles grow.
function finger(mats: Mats, lens: number[], r: number) {
  const root = new THREE.Group();
  const joints: THREE.Group[] = [];
  let parent: THREE.Object3D = root;
  lens.forEach((len, i) => {
    const j = new THREE.Group();
    parent.add(j);
    const knuckle = new THREE.Mesh(new THREE.SphereGeometry(r * 1.04, 16, 12), mats.brass);
    j.add(knuckle, segment(len, r * (1 - i * 0.07), mats.shell));
    joints.push(j);
    const next = new THREE.Group();
    next.position.x = -len;
    j.add(next);
    parent = next;
  });
  const tip = new THREE.Object3D();
  parent.add(tip);
  return { root, joints, tip, bend: (a: number[]) => joints.forEach((j, i) => (j.rotation.z = a[i] ?? 0)) };
}

export function buildRobotArm(): RobotArm {
  const mats = materials();
  const arm = new THREE.Group(); // the whole arm, moved so the fingertip sits at the origin
  const hand = new THREE.Group(); // knuckle line at x = 0, wrist at x = 0.105
  arm.add(hand);

  // Palm.
  const palm = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.046, 0.09, 4, 0.016), mats.shell);
  palm.position.x = 0.05;
  const strip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.002, 0.004), mats.glow);
  strip.position.set(0.055, 0.0235, 0.012);
  const plate = new THREE.Mesh(new RoundedBoxGeometry(0.05, 0.006, 0.05, 2, 0.003), mats.dark);
  plate.position.set(0.06, 0.023, -0.012);
  hand.add(palm, strip, plate);

  // Fingers: index nearest the viewer, as on a right hand held palm down.
  const index = finger(mats, [0.044, 0.031, 0.027], 0.011);
  index.root.position.set(0, 0.002, 0.03);
  const middle = finger(mats, [0.047, 0.033, 0.027], 0.011);
  middle.root.position.set(0, 0.002, 0.01);
  const ring = finger(mats, [0.044, 0.031, 0.025], 0.0105);
  ring.root.position.set(0.002, 0.001, -0.01);
  const pinky = finger(mats, [0.035, 0.025, 0.021], 0.0092);
  pinky.root.position.set(0.006, 0, -0.03);
  middle.bend([0.85, 1.05, 0.8]);
  ring.bend([1.0, 1.15, 0.85]);
  pinky.bend([1.1, 1.2, 0.9]);
  const thumb = finger(mats, [0.036, 0.03], 0.012);
  thumb.root.position.set(0.07, -0.006, 0.045);
  thumb.root.rotation.y = 0.55;
  thumb.bend([0.45, 0.55]);
  hand.add(index.root, middle.root, ring.root, pinky.root, thumb.root);

  // A glowing ring near the index fingertip: where the spark jumps from.
  const tipRing = new THREE.Mesh(new THREE.TorusGeometry(0.0102, 0.0013, 8, 24), mats.glow);
  tipRing.rotation.y = Math.PI / 2;
  tipRing.position.x = 0.009;
  index.tip.parent!.add(tipRing);

  // Wrist.
  const wrist = new THREE.Group();
  wrist.position.x = 0.108;
  hand.add(wrist);
  const wristBall = new THREE.Mesh(new THREE.SphereGeometry(0.03, 24, 16), mats.brass);
  const wristRing = new THREE.Mesh(new THREE.TorusGeometry(0.031, 0.0018, 8, 40), mats.glow);
  wristRing.rotation.y = Math.PI / 2;
  wristRing.position.x = 0.022;
  wrist.add(wristBall, wristRing);

  // Forearm: two shell sections with a glowing mechanical core between them, rising to the right.
  const fore = new THREE.Group();
  fore.rotation.z = 0.47;
  wrist.add(fore);
  const shellAt = (x0: number, x1: number, r0: number, r1: number) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, x1 - x0, 32, 1), mats.shell);
    m.rotation.z = -Math.PI / 2; // cylinder's +Y now runs along +X
    m.position.x = (x0 + x1) / 2;
    return m;
  };
  const rAt = (x: number) => 0.032 + (0.046 - 0.032) * (x / 0.78);
  fore.add(shellAt(0.012, 0.33, rAt(0.012), rAt(0.33)), shellAt(0.405, 0.76, rAt(0.405), rAt(0.76)));
  for (const x of [0.16, 0.58]) {
    const seam = new THREE.Mesh(new THREE.TorusGeometry(rAt(x) + 0.0004, 0.0016, 6, 40), mats.dark);
    seam.rotation.y = Math.PI / 2;
    seam.position.x = x;
    fore.add(seam);
  }
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.09, 24), mats.core);
  core.rotation.z = -Math.PI / 2;
  core.position.x = 0.368;
  fore.add(core);
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2 + 0.4;
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.0042, 0.0042, 0.1, 10), mats.brass);
    rod.rotation.z = -Math.PI / 2;
    rod.position.set(0.368, Math.cos(a) * 0.033, Math.sin(a) * 0.033);
    fore.add(rod);
  }
  for (const x of [0.33, 0.405]) {
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(rAt(x) + 0.003, rAt(x) + 0.003, 0.01, 32), mats.brass);
    collar.rotation.z = -Math.PI / 2;
    collar.position.x = x;
    fore.add(collar);
  }

  // Elbow and upper arm, which runs off the edge of the picture.
  const elbow = new THREE.Group();
  elbow.position.x = 0.8;
  fore.add(elbow);
  elbow.add(new THREE.Mesh(new THREE.SphereGeometry(0.056, 28, 20), mats.brass));
  const elbowRing = new THREE.Mesh(new THREE.TorusGeometry(0.057, 0.0022, 8, 48), mats.glow);
  elbowRing.rotation.x = Math.PI / 2;
  elbow.add(elbowRing);
  const upper = new THREE.Group();
  upper.rotation.z = 0.3;
  elbow.add(upper);
  const upperShell = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.05, 2.6, 32), mats.shell);
  upperShell.rotation.z = -Math.PI / 2;
  upperShell.position.x = 1.34;
  upper.add(upperShell);
  for (const x of [0.32, 0.9]) {
    const seam = new THREE.Mesh(new THREE.TorusGeometry(0.0525 + x * 0.0046, 0.0018, 6, 40), mats.dark);
    seam.rotation.y = Math.PI / 2;
    seam.position.x = x;
    upper.add(seam);
  }

  const tipWorld = new THREE.Vector3();
  const setReach = (r: number) => {
    const slack = 1 - r;
    index.bend([0.04 + 0.32 * slack, 0.07 + 0.3 * slack, 0.05 + 0.22 * slack]);
    // Keep the index fingertip at the origin whatever the bend.
    hand.position.set(0, 0, 0);
    arm.updateMatrixWorld(true);
    index.tip.getWorldPosition(tipWorld);
    arm.worldToLocal(tipWorld);
    hand.position.set(-tipWorld.x, -tipWorld.y, -tipWorld.z);
  };
  setReach(1);

  // Turn the hand so the index finger points back along -X: its tip is to the left, the arm to the right.
  const group = new THREE.Group();
  group.add(arm);
  return { group, setReach };
}
