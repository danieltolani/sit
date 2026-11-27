// Footprints with no body: an unseen person walks a loop on the grass and each step presses a bare foot
// into it. A step is placed once and never moves (no sliding), presses in over a moment (heel, then the whole
// foot), and is left for the grass to grow back.
import * as THREE from 'three';
import type { GroundData, Print } from './grass';

export type FootstepOptions = {
  /** Walking speed, metres per second. */
  speed: number;
  /** Distance between one footprint and the next (left to right), metres. */
  step: number;
  /** How far each foot sits to the side of the walking line, metres. */
  gauge: number;
  /** Footprint length, metres (width is 0.42 of this). */
  footLen: number;
  /** Half-width and half-depth of the walking loop, metres, around `centre`. */
  loop: { a: number; b: number };
  centre?: [number, number];
  /** Seconds a foot takes to press fully in. */
  press?: number;
  /** Where on the loop this walker starts, 0–1 (so two walkers don't overlap). */
  start?: number;
  /** Walk the loop the other way round. */
  reverse?: boolean;
};

type Live = { print: Print; x: number; z: number; ang: number; age: number };

export class Footsteps {
  private pts: { x: number; z: number; d: number }[] = [];
  private total = 0;
  private dist = 0;
  private next = 0;
  private side: 1 | -1 = 1;
  private pool: Record<'1' | '-1', Print[]> = { '1': [], '-1': [] };
  private turn: Record<'1' | '-1', number> = { '1': 0, '-1': 0 };
  private live: Live[] = [];

  constructor(ground: GroundData, private o: FootstepOptions) {
    // Two prints per foot are enough: a print only has to stay on while it presses in; the grass keeps the mark.
    for (const s of [1, -1] as const) for (let i = 0; i < 2; i++) this.pool[s].push(ground.addPrint(s));
    // A wandering loop (a slightly lumpy oval) sampled into a polyline measured in metres.
    const [cx, cz] = o.centre ?? [0, 0];
    const N = 720;
    for (let i = 0; i <= N; i++) {
      const u = (i / N) * Math.PI * 2;
      const x = cx + o.loop.a * Math.cos(u) * (1 + 0.07 * Math.sin(3 * u + 0.6));
      const z = cz + o.loop.b * Math.sin(u) * (1 + 0.09 * Math.sin(2 * u + 1.3));
      const prev = this.pts[i - 1];
      const d = prev ? prev.d + Math.hypot(x - prev.x, z - prev.z) : 0;
      this.pts.push({ x, z, d });
    }
    this.total = this.pts[N].d;
    this.dist = this.next = (o.start ?? 0) * this.total;
  }

  private at(d: number) {
    if (this.o.reverse) d = -d;
    d = ((d % this.total) + this.total) % this.total;
    let lo = 0, hi = this.pts.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (this.pts[m].d <= d) lo = m; else hi = m; }
    const p = this.pts[lo], q = this.pts[hi];
    const k = (d - p.d) / Math.max(q.d - p.d, 1e-6);
    const r = this.o.reverse ? -1 : 1;
    return { x: p.x + (q.x - p.x) * k, z: p.z + (q.z - p.z) * k, tx: (q.x - p.x) * r, tz: (q.z - p.z) * r };
  }

  update(dt: number) {
    const press = this.o.press ?? 0.28;
    this.dist += this.o.speed * dt;
    while (this.dist >= this.next) {
      const p = this.at(this.next);
      const len = Math.hypot(p.tx, p.tz) || 1;
      const nx = p.tz / len, nz = -p.tx / len;                 // to the walker's right
      const s = this.side;
      const x = p.x + nx * this.o.gauge * s, z = p.z + nz * this.o.gauge * s;
      const ang = Math.atan2(p.tx, p.tz) + s * 0.12;            // a little toe-out, like a real walk
      const key = String(s) as '1' | '-1';
      const print = this.pool[key][this.turn[key]++ % 2];
      this.live = this.live.filter((l) => l.print !== print);
      this.live.push({ print, x, z, ang, age: 0 });
      this.side = (s === 1 ? -1 : 1);
      this.next += this.o.step;
    }
    for (const l of this.live) {
      l.age += dt;
      // heel strikes first, the rest of the foot rolls down onto the grass
      const k = THREE.MathUtils.smoothstep(l.age, 0, press);
      l.print.set(l.x, l.z, l.ang, this.o.footLen, this.o.footLen * 0.42, k);
    }
    this.live = this.live.filter((l) => {
      if (l.age < press + 0.15) return true;
      l.print.set(l.x, l.z, l.ang, this.o.footLen, this.o.footLen * 0.42, 0); // lift off: the mark stays, then grows back
      return false;
    });
  }
}
