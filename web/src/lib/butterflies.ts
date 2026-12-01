import * as THREE from 'three';

/**
 * Butterflies fluttering round the seat. Each one is two flat wings (one drawn wing, mirrored) hinged on a thin
 * body: the wings flap with the odd glide, and the butterfly loops round the chair on a wandering path, bobbing up
 * and down with each beat. They cast a small shadow in the sun.
 */
export type ButterflyOptions = {
  count: number;          // how many
  size?: number;          // wingspan in metres (default 0.16)
  radius?: number;        // how far from the seat they loop (m, default 0.75)
  height?: [number, number]; // lowest / highest they fly (m, default [0.35, 1.1])
  speed?: number;         // how fast they go round (laps per ~10 s, default 1)
  flap?: number;          // wing beats per second (default 7)
  /** Per-butterfly paths, one entry each (missing fields fall back to the values above). When given, count = its length. */
  flies?: { centre?: [number, number]; radius?: number; height?: [number, number]; speed?: number; colour?: 'blue' | 'orange' }[];
};

// One right-hand wing (fore + hind), body on the left edge. Blue cells between black veins, a black border with
// white dots. Drawn here, in the spirit of the reference, not copied from it.
const WING_SVG_BLUE = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
<defs>
 <clipPath id="f"><path d="M14,250 C52,178 150,58 292,34 C392,18 452,52 450,118 C448,186 372,228 252,250 C162,264 74,262 14,256 Z"/></clipPath>
 <clipPath id="h"><path d="M14,262 C88,270 196,276 290,304 C372,330 398,398 362,440 C326,482 248,486 184,452 C112,414 50,338 14,262 Z"/></clipPath>
</defs>
<path d="M8,250 C40,168 146,40 296,16 C404,0 474,40 472,116 C470,198 382,244 256,266 C160,280 66,276 8,262 Z" fill="#0b0b0f"/>
<path d="M8,262 C84,272 200,276 300,300 C396,326 428,404 382,456 C338,506 246,510 176,472 C98,430 36,344 8,262 Z" fill="#0b0b0f"/>
<g clip-path="url(#f)">
 <rect x="0" y="0" width="512" height="300" fill="#3F9BEA"/>
 <g fill="#5FBDF3">
  <ellipse cx="120" cy="196" rx="70" ry="26" transform="rotate(-22 120 196)"/>
  <ellipse cx="210" cy="150" rx="66" ry="22" transform="rotate(-38 210 150)"/>
  <ellipse cx="300" cy="104" rx="56" ry="20" transform="rotate(-30 300 104)"/>
  <ellipse cx="370" cy="76" rx="40" ry="17" transform="rotate(-12 370 76)"/>
  <ellipse cx="360" cy="166" rx="54" ry="20" transform="rotate(-8 360 166)"/>
  <ellipse cx="250" cy="228" rx="66" ry="14" transform="rotate(-6 250 228)"/>
 </g>
 <g stroke="#0b0b0f" stroke-width="8" fill="none" stroke-linecap="round">
  <path d="M12,256 C120,190 230,110 330,30"/><path d="M12,256 C150,200 290,130 420,60"/>
  <path d="M12,256 C170,220 320,180 455,130"/><path d="M12,256 C190,240 330,220 430,200"/>
  <path d="M12,256 C120,250 220,246 330,236"/><path d="M12,256 C100,220 170,150 236,60"/>
 </g>
 <path d="M14,250 C52,178 150,58 292,34 C392,18 452,52 450,118 C448,186 372,228 252,250" fill="none" stroke="#0b0b0f" stroke-width="34"/>
</g>
<g clip-path="url(#h)">
 <rect x="0" y="250" width="512" height="262" fill="#4A86E0"/>
 <g fill="#6AA3EC">
  <ellipse cx="170" cy="330" rx="60" ry="22" transform="rotate(30 170 330)"/>
  <ellipse cx="250" cy="350" rx="58" ry="20" transform="rotate(18 250 350)"/>
  <ellipse cx="300" cy="400" rx="44" ry="18" transform="rotate(50 300 400)"/>
  <ellipse cx="220" cy="420" rx="40" ry="16" transform="rotate(70 220 420)"/>
 </g>
 <g stroke="#0b0b0f" stroke-width="8" fill="none" stroke-linecap="round">
  <path d="M12,264 C140,280 260,300 380,330"/><path d="M12,264 C150,300 280,350 370,420"/>
  <path d="M12,264 C130,320 230,400 300,480"/><path d="M12,264 C100,330 160,410 200,470"/>
  <path d="M12,264 C70,320 110,380 130,420"/>
 </g>
 <path d="M14,262 C88,270 196,276 290,304 C372,330 398,398 362,440 C326,482 248,486 184,452 C112,414 50,338 14,262" fill="none" stroke="#0b0b0f" stroke-width="30"/>
</g>
<g fill="#ffffff">
 ${[[300,30],[340,24],[380,22],[418,30],[446,52],[460,80],[462,110],[456,140],[440,168],[414,192],[384,212]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 2 ? 4 : 6}"/>`).join('')}
 ${[[318,312],[350,330],[372,358],[382,390],[378,420],[360,446],[332,466],[300,478],[264,482],[230,476],[196,462]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 2 ? 4 : 6}"/>`).join('')}
</g>
</svg>`;

// The monarch-style yellow-orange version: same drawing, warm panels instead of blue.
const WING_SVG_ORANGE = WING_SVG_BLUE.replaceAll('#3F9BEA', '#F28A1C').replaceAll('#5FBDF3', '#FBB53A').replaceAll('#4A86E0', '#E8701A').replaceAll('#6AA3EC', '#F59A2C');

function wingTexture(svg: string): THREE.Texture {
  const tex = new THREE.Texture();
  const img = new Image();
  img.onload = () => { tex.image = img; tex.needsUpdate = true; };
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

type Fly = { group: THREE.Group; left: THREE.Object3D; right: THREE.Object3D; phase: number; dir: number; lap: number; seed: number; prev: THREE.Vector3;
  cx: number; cz: number; radius: number; height: [number, number]; speed: number };

export class Butterflies {
  readonly group = new THREE.Group();
  private flies: Fly[] = [];
  private o: Required<Omit<ButterflyOptions, 'flies'>> & Pick<ButterflyOptions, 'flies'>;

  constructor(private centre: THREE.Vector3, opts: ButterflyOptions) {
    this.o = { size: 0.16, radius: 0.75, height: [0.15, 0.7], speed: 1, flap: 7, ...opts };
    const s = this.o.size / 2; // one wing is half the span
    const looks: Record<string, { mat: THREE.Material; depth: THREE.Material }> = {};
    const look = (c: 'blue' | 'orange') => looks[c] ??= (() => {
      const map = wingTexture(c === 'orange' ? WING_SVG_ORANGE : WING_SVG_BLUE);
      return { mat: new THREE.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide }),
               depth: new THREE.MeshDepthMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide }) };
    })();
    const geo = new THREE.PlaneGeometry(s, s).translate(s / 2, 0, 0).rotateX(-Math.PI / 2); // flat, hinge on the body (x = 0), forewing towards −z
    const bodyGeo = new THREE.CapsuleGeometry(s * 0.035, s * 0.55, 4, 8).rotateX(Math.PI / 2);
    const bodyMat = new THREE.MeshBasicMaterial({ color: 0x0b0b0f });
    const n = this.o.flies?.length ?? this.o.count;
    for (let i = 0; i < n; i++) {
      const group = new THREE.Group();
      const { mat, depth } = look(this.o.flies?.[i]?.colour ?? 'blue');
      const mk = (mirror: boolean) => {
        const pivot = new THREE.Object3D();
        const w = new THREE.Mesh(geo, mat);
        w.customDepthMaterial = depth; w.castShadow = true; w.frustumCulled = false;
        if (mirror) w.scale.x = -1;
        pivot.add(w); group.add(pivot);
        return pivot;
      };
      const right = mk(false), left = mk(true);
      const body = new THREE.Mesh(bodyGeo, bodyMat); body.position.z = s * 0.02; group.add(body);
      this.group.add(group);
      const p = this.o.flies?.[i] ?? {};
      this.flies.push({ group, left, right, phase: i * 2.4 + 0.7, dir: i % 2 ? -1 : 1, lap: 1 + 0.17 * i, seed: 13.7 * (i + 1), prev: new THREE.Vector3(),
        cx: p.centre?.[0] ?? this.centre.x, cz: p.centre?.[1] ?? this.centre.z, radius: p.radius ?? this.o.radius, height: p.height ?? this.o.height, speed: p.speed ?? this.o.speed });
    }
  }

  /** Where butterfly f is at time t (a wandering loop round the seat). */
  private at(f: Fly, t: number, out: THREE.Vector3) {
    const w = (0.63 * f.speed * f.lap) * f.dir, a = w * t + f.phase, k = f.seed, j = Math.min(1, f.radius / 0.7); // wander scales with the loop
    const r = f.radius * (0.8 + 0.25 * Math.sin(0.37 * t + k) + 0.1 * Math.sin(1.3 * t + 2 * k));
    const [lo, hi] = f.height, mid = (lo + hi) / 2, amp = (hi - lo) / 2;
    out.set(
      f.cx + r * Math.cos(a) + 0.12 * j * Math.sin(2.1 * t + k),
      mid + amp * (0.7 * Math.sin(0.41 * t + k) + 0.3 * Math.sin(1.1 * t + 0.5 * k)),
      f.cz + r * 0.75 * Math.sin(a) + 0.1 * j * Math.cos(1.7 * t + k),
    );
    return out;
  }

  update(t: number) {
    const o = this.o, p = new THREE.Vector3(), q = new THREE.Vector3();
    for (const f of this.flies) {
      this.at(f, t, p); this.at(f, t + 0.05, q);
      // beat, with a short glide (wings held open, slightly raised) every few seconds
      const glide = THREE.MathUtils.smoothstep(Math.sin(0.9 * t + f.seed), 0.75, 0.95);
      const beat = Math.sin(2 * Math.PI * o.flap * t + f.seed);
      const flap = THREE.MathUtils.lerp(0.25 + 0.95 * (0.5 + 0.5 * beat), 0.35, glide); // radians up from flat
      f.right.rotation.z = flap; f.left.rotation.z = -flap;
      p.y += 0.012 * (1 - glide) * beat; // each downbeat lifts it a touch
      f.group.position.copy(p);
      const v = q.sub(p);
      f.group.rotation.set(0, Math.atan2(-v.x, -v.z), 0, 'YXZ');
      f.group.rotation.x = THREE.MathUtils.clamp(v.y * 8, -0.5, 0.5) + 0.25; // nose up a little, more when climbing
    }
  }
}
