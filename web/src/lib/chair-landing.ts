// The chair landing from SEATS_v05-20261117_DT_watercolor.blend (Chair_CTRL.FR rig), replayed in three.js.
// The chair drops in slightly above the grass, already tipped onto one leg-edge, slams down, then rocks
// from edge to edge: each leg is a pivot and the pivots are chained Front → Right → Back → Left, so the
// rotation centre swaps from leg to leg as it settles. The hat (if any) follows a few frames late as
// secondary motion: it lands after the chair and keeps wobbling a little longer.
import * as THREE from 'three';

type Ease = 'const' | 'quadIn' | 'quadOut' | 'sineIn' | 'sineInOut';
type Key = [frame: number, value: number, ease: Ease]; // ease = Blender interpolation + easing of the segment AFTER this key

const FPS = 24;
const F0 = 78; // first frame we play from (Blender frame numbers). Later = the chair appears lower on the same fall curve, same speed

// --- Blender keys, verbatim (values in metres / degrees) ---
// Chair_CTRL location Z. Blender falls over frames 77→80; on the site the fall starts 6 frames (0.25 s) earlier, so it
// takes 9 frames before the first impact at frame 80. Everything after the impact keeps Blender's timing.
const DROP: Key[] = [[64, 10.7, 'quadOut'], [80, 0, 'const']]; 
const YAW: Key[] = [[71, 23.5, 'const'], [80, 25.3, 'sineIn'], [82, 29.575, 'sineIn'], [86, 28.225, 'sineIn'], [88, 28, 'const']]; // Chair_CTRL rotation Z (rest 28)
const RIGHT: Key[] = [[71, 7, 'const'], [76, 7, 'quadIn'], [80, 0, 'sineIn'], [84, 0, 'sineIn'], [86, 1, 'sineIn'], [88, 0, 'const']];
const BACK: Key[] = [[86, 0, 'sineIn'], [88, 0.5, 'sineIn'], [90, 0, 'const']];
const LEFT: Key[] = [[80, 0, 'sineIn'], [82, 2.8, 'sineIn'], [84, 0, 'const']];
const YAW_REST = 28;

// --- the hat: secondary motion (not in the Blender file; follows the chair, lands late, settles later) ---
const HAT_LIFT: Key[] = [[77, 0.07, 'quadIn'], [82, 0, 'quadOut'], [84, 0.012, 'quadIn'], [86, 0, 'quadOut'], [88, 0.003, 'quadIn'], [89, 0, 'const']];
const HAT_TILT_X: Key[] = [[77, 9, 'sineInOut'], [82, -4, 'sineInOut'], [85, 2.2, 'sineInOut'], [88, -0.8, 'sineInOut'], [91, 0, 'const']];
const HAT_TILT_Z: Key[] = [[77, -6, 'sineInOut'], [83, 3, 'sineInOut'], [86, -1.4, 'sineInOut'], [89, 0.5, 'sineInOut'], [92, 0, 'const']];
const HAT_SPIN: Key[] = [[77, -12, 'sineInOut'], [84, 2, 'sineInOut'], [88, 0, 'const']];
// The hat falls off: it rides the seat until the impact knocks it loose, slides off the front edge, drops onto the
// grass beside the near front leg and settles there tipped on its brim, leaning on the leg (VACANT-SEAT 1175:3088).
const HAT_OFF = 81;    // leaves the seat (frame)
const HAT_LAND = 88;   // touches the grass
const HAT_REST = 95;   // done settling
const HAT_TILT = 16;   // degrees it rests tipped toward the leg
const END = 96;

function ease(e: Ease, t: number) {
  switch (e) {
    case 'const': return 0;
    case 'quadIn': return t * t;
    case 'quadOut': return t * (2 - t);
    case 'sineIn': return 1 - Math.cos((t * Math.PI) / 2);
    case 'sineInOut': return 0.5 - 0.5 * Math.cos(t * Math.PI);
  }
}
function sample(keys: Key[], f: number) {
  if (f <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [f0, v0, e] = keys[i], [f1, v1] = keys[i + 1];
    if (f < f1) return v0 + (v1 - v0) * ease(e, (f - f0) / (f1 - f0));
  }
  return keys[keys.length - 1][1];
}

/** Lowest points of the four legs, in the chair's own (unscaled) space. Front pair = the wider pair. */
function legTips(chair: THREE.Object3D) {
  chair.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(chair.matrixWorld).invert();
  const pts: THREE.Vector3[] = [];
  const v = new THREE.Vector3();
  chair.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || !m.geometry?.attributes.position || (m.material as THREE.Material)?.side === THREE.BackSide) return;
    const pos = m.geometry.attributes.position, M = new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld);
    for (let i = 0; i < pos.count; i += 1) pts.push(v.fromBufferAttribute(pos, i).applyMatrix4(M).clone());
  });
  const minY = Math.min(...pts.map((p) => p.y)), maxY = Math.max(...pts.map((p) => p.y));
  const low = pts.filter((p) => p.y < minY + (maxY - minY) * 0.02);
  const cx = low.reduce((s, p) => s + p.x, 0) / low.length, cz = low.reduce((s, p) => s + p.z, 0) / low.length;
  const quad = [0, 1, 2, 3].map(() => new THREE.Vector3());
  const n = [0, 0, 0, 0];
  for (const p of low) { const q = (p.x > cx ? 1 : 0) + (p.z > cz ? 2 : 0); quad[q].add(p); n[q]++; }
  quad.forEach((q, i) => q.divideScalar(Math.max(n[i], 1)).setY(minY));
  // quad: 0 (-x,-z) 1 (+x,-z) 2 (-x,+z) 3 (+x,+z). Blender front legs are the wider pair.
  const widthNeg = quad[1].x - quad[0].x, widthPos = quad[3].x - quad[2].x;
  const frontPos = widthPos >= widthNeg; // front on +z?
  // chain walks the perimeter the same way as in Blender: Front(-x) → Right(+x) → Back(+x) → Left(-x)
  return frontPos
    ? { front: quad[2], right: quad[3], back: quad[1], left: quad[0] }
    : { front: quad[1], right: quad[0], back: quad[2], left: quad[3] }; // mirrored when the front faces -z
}

export type Landing = { update: (dt: number) => void; done: () => boolean; apply: () => void; hatHolder: THREE.Object3D;
  /** Hand the hat over: it is drawn in world space from here on so it can fall off the chair. */
  fallHat: (hat: THREE.Object3D, world: THREE.Object3D, radius: number, camera: THREE.Vector3) => void };

/**
 * Rigs `chair` (already scaled, unparented, at rest) into nested leg pivots and returns the rig root plus
 * an updater. `turnDeg` is the chair's resting turn on the site; the Blender yaw wobble is applied around it.
 */
export function rigChairLanding(chair: THREE.Object3D, scale: number, turnDeg: number, play: boolean) {
  const tips = legTips(chair);
  const s = scale;
  const P = (v: THREE.Vector3) => v.clone().multiplyScalar(s);
  const order = [tips.front, tips.right, tips.back, tips.left].map(P);
  const root = new THREE.Group();        // world placement + yaw
  const lift = new THREE.Group();        // drop height
  root.add(lift);
  const pivots: THREE.Group[] = [];
  let parent: THREE.Object3D = lift, prev = new THREE.Vector3();
  order.forEach((p, i) => {
    const g = new THREE.Group();
    g.position.copy(p).sub(prev);
    g.userData.axis = order[(i + 1) % 4].clone().sub(p).setY(0).normalize(); // hinge along the edge to the next leg
    parent.add(g); pivots.push(g); parent = g; prev = p;
  });
  const holder = new THREE.Group();      // the chair itself, back at the rig origin
  holder.position.copy(prev).negate();
  parent.add(holder);
  holder.add(chair);
  chair.position.set(0, 0, 0); chair.rotation.set(0, 0, 0);

  const height = new THREE.Box3().setFromObject(chair).getSize(new THREE.Vector3()).y;
  const dropScale = height / 0.88;
  const yawSign = Math.sign(turnDeg) || 1;
  const hatAnim = new THREE.Group();
  holder.add(hatAnim);

  const q = new THREE.Quaternion();
  const D = THREE.MathUtils.degToRad;
  let f = play ? F0 : END;
  const apply = () => {
    lift.position.y = sample(DROP, f) * dropScale; // Blender chair is 0.88 m tall; the drop scales with the site chair
    root.rotation.y = D(turnDeg + yawSign * (sample(YAW, f) - YAW_REST));
    const ang = [0, sample(RIGHT, f), sample(BACK, f), sample(LEFT, f)];
    pivots.forEach((g, i) => g.quaternion.copy(q.setFromAxisAngle(g.userData.axis, D(ang[i]))));
    // hat: lifts in its own little hop and wobbles, inside the chair so it rides the rocking
    hatAnim.position.y = (hatAnim.userData.baseY ?? 0) + sample(HAT_LIFT, f) * dropScale;
    hatAnim.rotation.set(D(sample(HAT_TILT_X, f)), D(sample(HAT_SPIN, f)), D(sample(HAT_TILT_Z, f)));
    placeHat();
  };

  // --- hat falling off (world space) ---
  let hat: THREE.Object3D | undefined;
  const base = new THREE.Matrix4();                 // the hat's own scale/turn inside its holder
  const p0 = new THREE.Vector3(), q0 = new THREE.Quaternion(), s0 = new THREE.Vector3(); // pose when it leaves the seat
  const p1 = new THREE.Vector3(), q1 = new THREE.Quaternion();                           // resting pose on the grass
  const tiltAxis = new THREE.Vector3();
  let haveP0 = false;
  const m = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), wob = new THREE.Quaternion();
  function seatMatrix() { hatAnim.updateWorldMatrix(true, false); return m.multiplyMatrices(hatAnim.matrixWorld, base); }
  function placeHat() {
    if (!hat) return;
    if (f <= HAT_OFF) { hat.matrix.copy(seatMatrix()); haveP0 = false; return; }
    if (!haveP0) { seatMatrix().decompose(p0, q0, s0); haveP0 = true; }
    const t = Math.min(1, (f - HAT_OFF) / (HAT_LAND - HAT_OFF));
    const pos = new THREE.Vector3().lerpVectors(p0, p1, 1 - (1 - t) * (1 - t)); // slides off fast, then drops
    pos.y = THREE.MathUtils.lerp(p0.y, p1.y, t * t) + 0.05 * dropScale * 4 * t * (1 - t) * (1 - t); // little hop off the edge, then gravity
    tmpQ.slerpQuaternions(q0, q1, Math.min(1, t * 1.15));
    if (f > HAT_LAND) { // bounce and rock on the brim, dying away
      const u = (f - HAT_LAND) / (HAT_REST - HAT_LAND), damp = Math.max(0, 1 - u);
      pos.y += Math.abs(Math.sin(u * Math.PI * 2.5)) * 0.018 * dropScale * damp * damp;
      tmpQ.premultiply(wob.setFromAxisAngle(tiltAxis, D(7) * Math.sin(u * Math.PI * 3) * damp * damp));
    }
    hat.matrix.compose(pos, tmpQ, s0);
  }
  function fallHat(h: THREE.Object3D, world: THREE.Object3D, radius: number, camera: THREE.Vector3) {
    // where everything sits at rest
    const fNow = f; f = END; apply();
    root.updateWorldMatrix(true, true);
    const tipsW = pivots.map((g) => g.getWorldPosition(new THREE.Vector3()));
    const centre = new THREE.Vector3(); root.getWorldPosition(centre);
    const toCam = camera.clone().sub(centre).setY(0).normalize();
    const leg = tipsW.reduce((a, b) => (b.clone().sub(centre).dot(toCam) > a.clone().sub(centre).dot(toCam) ? b : a)); // nearest the camera
    const out = leg.clone().sub(centre).setY(0).normalize();
    const right = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), toCam).normalize(); // screen right
    // out through the side opening under the arm: beside the chair and BEHIND the front leg, so the leg overlaps it
    const side = right.clone().multiplyScalar(0.55).addScaledVector(toCam, -0.85).normalize();
    void out;
    // rest on the grass just outside the leg, its brim edge touching it
    p1.copy(leg).addScaledVector(side, radius * 0.95).setY(leg.y);
    const toLeg = leg.clone().sub(p1).setY(0).normalize();
    tiltAxis.crossVectors(toLeg, new THREE.Vector3(0, 1, 0)).normalize(); // lifts the leg-side brim up against the leg
    const spin = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), D(35));
    const baseQ = new THREE.Quaternion(); h.matrix.decompose(new THREE.Vector3(), baseQ, new THREE.Vector3());
    q1.copy(spin).multiply(baseQ).premultiply(new THREE.Quaternion().setFromAxisAngle(tiltAxis, D(HAT_TILT)));
    p1.y += radius * Math.sin(D(HAT_TILT)); // pivots on the far brim edge, so lift the centre
    // move the hat out of the chair rig into the world; it is posed by hand every frame from now on
    h.updateMatrix(); base.copy(h.matrix);
    h.removeFromParent(); world.add(h); h.matrixAutoUpdate = false;
    hat = h;
    f = fNow; apply();
  }
  apply();
  return {
    root,
    landing: {
      hatHolder: hatAnim, // put the hat in here at (0,0,0); set its .position x/z and userData.baseY to the rest spot
      apply,
      fallHat,
      update(dt: number) { if (f >= END) return; f = Math.min(END, f + dt * FPS); apply(); },
      done: () => f >= END,
    } as Landing,
  };
}
