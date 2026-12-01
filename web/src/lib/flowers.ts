import * as THREE from 'three';

/**
 * Little daisies standing up out of the grass (VACANT-SEAT 1437:2577): a thin curved stem with a white-petalled,
 * yellow-centred head tipped towards the camera. Each sways gently on its own rhythm.
 */
export type FlowerOptions = {
  count: number;          // how many daisies
  height?: number;        // stem height in metres (default 0.11)
  size?: number;          // flower head diameter in metres (default 0.04)
  inner?: number;         // nearest they grow to the seat (m, default 0.35)
  outer?: number;         // furthest they grow from the seat (m, default 1.0)
  seed?: number;          // change to scatter them differently
  at?: ([number, number] | [number, number, number])[]; // exact spots (world x, z, optional stem height m); when given, count/inner/outer are ignored
};

const HEAD_SVG = (() => {
  const petals = Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * 360 + (i % 2 ? 6 : 0), l = i % 2 ? 92 : 100;
    return `<ellipse cx="128" cy="${128 - l / 2 - 10}" rx="${i % 2 ? 13 : 15}" ry="${l / 2}" transform="rotate(${a} 128 128)"/>`;
  }).join('');
  const dots = Array.from({ length: 22 }, (_, i) => {
    const a = i * 2.39996, r = 5 * Math.sqrt(i + 0.5);
    return `<circle cx="${(128 + r * Math.cos(a)).toFixed(1)}" cy="${(128 + r * Math.sin(a)).toFixed(1)}" r="2.6"/>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">
<g fill="#FFFFFF" stroke="#D9DED0" stroke-width="2.5">${petals}</g>
<circle cx="128" cy="128" r="30" fill="#F4C21F" stroke="#D99A12" stroke-width="3"/>
<g fill="#E39A10">${dots}</g></svg>`;
})();

function headTexture(): THREE.Texture {
  const tex = new THREE.Texture();
  const img = new Image();
  img.onload = () => { tex.image = img; tex.needsUpdate = true; };
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(HEAD_SVG);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

type Daisy = { root: THREE.Group; phase: number; amp: number };

export class Flowers {
  readonly group = new THREE.Group();
  private daisies: Daisy[] = [];

  constructor(centre: THREE.Vector3, opts: FlowerOptions) {
    const o = { height: 0.11, size: 0.04, inner: 0.35, outer: 1.0, seed: 3, ...opts };
    let s = o.seed * 9301 + 49297;
    const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    const headMat = new THREE.MeshBasicMaterial({ map: headTexture(), transparent: true, alphaTest: 0.5, side: THREE.DoubleSide });
    const headDepth = new THREE.MeshDepthMaterial({ map: headMat.map, alphaTest: 0.5 });
    const stemMat = new THREE.MeshBasicMaterial({ color: 0x5f9a35 });
    const headGeo = new THREE.PlaneGeometry(o.size, o.size);
    const n = o.at?.length ?? o.count;
    for (let i = 0; i < n; i++) {
      // spread round the seat, evenly by angle with a little jitter, kept to the front half and sides (camera side, +z)
      const a = Math.PI * (0.05 + 0.9 * (i + 0.5) / o.count) + (rnd() - 0.5) * 0.4;
      const r = o.inner + (o.outer - o.inner) * rnd();
      const h0 = o.height * (0.75 + 0.5 * rnd());
      const h = o.at?.[i]?.[2] ?? h0;
      const lean = (rnd() - 0.5) * 0.06;
      const root = new THREE.Group();
      if (o.at) root.position.set(o.at[i][0], 0, o.at[i][1]);
      else root.position.set(centre.x + r * Math.cos(a), 0, centre.z + r * Math.sin(a) * 0.85);
      root.rotation.y = rnd() * Math.PI * 2;
      const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(lean * 0.3, h * 0.6, 0), new THREE.Vector3(lean, h, 0));
      const stem = new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.0016, 5, false), stemMat);
      stem.castShadow = true;
      root.add(stem);
      const head = new THREE.Mesh(headGeo, headMat);
      head.customDepthMaterial = headDepth; head.castShadow = true;
      head.position.copy(curve.getPoint(1));
      root.add(head);
      this.group.add(root);
      root.userData.head = head;
      this.daisies.push({ root, phase: rnd() * 6.28, amp: 0.06 + 0.05 * rnd() });
    }
  }

  /** Sway, and keep each head facing the camera, tipped back like a daisy turned to the sky. */
  update(t: number, camera: THREE.Camera) {
    const v = new THREE.Vector3();
    for (const d of this.daisies) {
      d.root.rotation.x = d.amp * Math.sin(1.3 * t + d.phase);
      d.root.rotation.z = d.amp * 0.7 * Math.sin(0.9 * t + 2 * d.phase);
      const head = d.root.userData.head as THREE.Mesh;
      d.root.updateMatrixWorld();
      head.getWorldPosition(v);
      // face the camera, then tilt 35° back towards the sky
      head.quaternion.copy(camera.quaternion).premultiply(d.root.getWorldQuaternion(new THREE.Quaternion()).invert());
      head.rotateX(-0.6);
    }
  }
}
