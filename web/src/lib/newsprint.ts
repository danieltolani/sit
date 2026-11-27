// Newsprint chair look (VACANT-SEAT "N02 · F – cool ash + forest bounce", Nov 2026): a white plastic chair whose
// light falls off into ash greys, drawn with print marks instead of smooth shading:
//   light            -> paper white
//   light → mid      -> stippled dots (pointillism)
//   mid → shadow     -> single hatching, gently twisted (fingerprint flow)
//   deep shadow      -> cross-hatching over the darkest ash
// plus an ink contour (inverted hull). Marks are in screen space so they stay crisp at any zoom.
import * as THREE from 'three';

export type NewsprintOptions = {
  paper?: THREE.ColorRepresentation;   // lit base
  light?: THREE.ColorRepresentation;   // first ash step
  mid?: THREE.ColorRepresentation;
  dark?: THREE.ColorRepresentation;    // deepest ash
  ink?: THREE.ColorRepresentation;     // hatch lines + contour
  bounce?: THREE.ColorRepresentation;  // faint ground-bounce rim on the shadow side
  /** Hatch spacing in CSS pixels, dot cell size in CSS pixels, hatch angle in degrees. */
  hatch?: number; dots?: number; angle?: number;
  /** 0..1 how much the hatch lines wander (fingerprint twist). */
  twist?: number;
  /** Luminance thresholds (0..1 of the lit chair): where hatching starts, crosshatch starts, stipple ends. */
  bands?: [number, number, number];
  /** Grass only: how much lighter the blades get from root to tip (0 = flat, 0.5 = tips half again as bright). */
  tipLift?: number;
  /** Contour thickness in world units (chair space), 0 = none. */
  outline?: number;
  /** Scales the lit brightness before banding (scene lights are bright; lower = more ash and hatching). */
  exposure?: number;
};

const D: Required<NewsprintOptions> = {
  paper: '#F7F3EA', light: '#9EA8A3', mid: '#5E6B66', dark: '#1F2B27', ink: '#071817', bounce: '#006749',
  hatch: 4.5, dots: 4, angle: 49, twist: 0.6, bands: [0.18, 0.4, 0.72], outline: 0.012, exposure: 0.62, tipLift: 0,
};

export function newsprintMaterial(opts: NewsprintOptions = {}, pixelRatio = 1) {
  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  applyNewsprint(mat, opts, pixelRatio, 'ras-newsprint');
  return mat;
}

/** Adds the newsprint shading stack on top of a Lambert material, keeping any onBeforeCompile it already has
 *  (the grass uses this: its own blade colours and wind run first, then the tones and marks are laid over). */
export function applyNewsprint(mat: THREE.Material, opts: NewsprintOptions = {}, pixelRatio = 1, key = 'ras-newsprint', rim = true, mass = false) {
  const o = { ...D, ...opts };
  const u = {
    uPaper: { value: new THREE.Color(o.paper) }, uLight: { value: new THREE.Color(o.light) },
    uMid: { value: new THREE.Color(o.mid) }, uDark: { value: new THREE.Color(o.dark) },
    uInk: { value: new THREE.Color(o.ink) }, uBounce: { value: new THREE.Color(o.bounce) },
    uHatch: { value: o.hatch * pixelRatio }, uDots: { value: o.dots * pixelRatio },
    uAngle: { value: THREE.MathUtils.degToRad(o.angle) }, uTwist: { value: o.twist },
    uBands: { value: new THREE.Vector3(...o.bands) }, uExposure: { value: o.exposure },
  };
  const before = mat.onBeforeCompile.bind(mat);
  mat.customProgramCacheKey = () => key;
  mat.onBeforeCompile = (sh, r) => {
    before(sh, r);
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('void main() {', 'varying vec3 vNpN; varying vec3 vNpV;\nvoid main() {')
      .replace('#include <project_vertex>', '#include <project_vertex>\n  vNpN = normalize(normalMatrix * objectNormal); vNpV = normalize(-mvPosition.xyz);');
    sh.fragmentShader = sh.fragmentShader
      .replace('void main() {', /* glsl */ `
        uniform vec3 uPaper, uLight, uMid, uDark, uInk, uBounce, uBands;
        uniform float uHatch, uDots, uAngle, uTwist, uExposure;
        varying vec3 vNpN; varying vec3 vNpV;
        float npHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float npNoise(vec2 p) { vec2 i = floor(p), f = fract(p), w = f * f * (3.0 - 2.0 * f);
          return mix(mix(npHash(i), npHash(i + vec2(1, 0)), w.x), mix(npHash(i + vec2(0, 1)), npHash(i + vec2(1, 1)), w.x), w.y); }
        float npLines(vec2 p, float ang, float spacing) {
          float flow = (npNoise(p / (spacing * 14.0)) - 0.5) * 3.2 * uTwist;   // slow wander = fingerprint ridges
          float a = ang + flow;
          float d = dot(p, vec2(cos(a), sin(a))) + (npNoise(p / (spacing * 3.0)) - 0.5) * spacing * 0.8 * uTwist;
          return 0.5 + 0.5 * sin(d / spacing * 6.2831853);
        }
        float npDot(vec2 p, float cell) { vec2 g = floor(p / cell); vec2 c = (g + 0.5 + (vec2(npHash(g), npHash(g + 9.1)) - 0.5) * 0.6) * cell;
          return length(p - c) / (cell * 0.5); }
        void main() {`)
      .replace('#include <opaque_fragment>', /* glsl */ `
        {
          float lum = dot(outgoingLight, vec3(0.299, 0.587, 0.114));
          ${mass ? `// host shader set npMass (a smooth colour without per-blade noise): keep its lighting, drop the noise,
          // so the marks read as hatching over the mass instead of breaking up blade by blade
          float lit = lum / max(dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114)), 1e-3);
          lum = mix(lum, dot(npMass, vec3(0.299, 0.587, 0.114)) * lit, 0.8);
          lum *= 1.0 - 0.9 * npPress; // pressed grass (footprints) drops into the hatched darks, so the prints read in ink
          lum *= 1.0 + ${o.tipLift.toFixed(3)} * npTip * npTip * (1.0 - npPress); // gradient fill: blades lighten towards the tip` : ''}
          float L = clamp((lum * uExposure - 0.22) / 0.5, 0.0, 1.0);
          vec2 p = gl_FragCoord.xy;
          // tone ramp (soft steps, the marks carry the rest)
          vec3 base = mix(uDark, uMid, smoothstep(uBands.x * 0.6, uBands.x, L));
          base = mix(base, uLight, smoothstep(uBands.y - 0.05, uBands.y + 0.05, L));
          base = mix(base, uPaper, smoothstep(uBands.z - 0.06, uBands.z + 0.02, L));
          // stipple in the light -> mid transition
          float tS = 1.0 - smoothstep(uBands.y, uBands.z + 0.12, L);
          float dots = step(npDot(p, uDots), tS * 0.9) * step(uBands.y, L);
          base = mix(base, uMid, dots);
          // hatching: single in the mid tones, cross in the darks
          float t1 = 1.0 - smoothstep(0.0, uBands.y + 0.08, L);
          float t2 = 1.0 - smoothstep(0.0, uBands.x + 0.06, L);
          float h1 = step(npLines(p, uAngle, uHatch), t1 * 0.6);
          float h2 = step(npLines(p + 31.0, uAngle + 1.2, uHatch * 1.05), t2 * 0.65);
          vec3 col = mix(base, uInk, max(h1, h2));
          ${rim ? `// faint ground bounce on the shadow-side rim
          float rim = pow(1.0 - abs(dot(normalize(vNpN), normalize(vNpV))), 3.0);
          col = mix(col, uBounce, rim * (1.0 - smoothstep(0.1, uBands.y, L)) * 0.55 * step(0.5, npNoise(p / uDots)));` : ''}
          outgoingLight = col;
        }
        #include <opaque_fragment>`);
  };
}

/** Ink contour: a slightly fattened back-face shell around each mesh. */
export function addOutline(root: THREE.Object3D, thickness = D.outline, ink: THREE.ColorRepresentation = D.ink) {
  if (thickness <= 0) return;
  const mat = new THREE.ShaderMaterial({
    uniforms: { uInk: { value: new THREE.Color(ink) }, uT: { value: thickness } },
    vertexShader: /* glsl */ `uniform float uT; void main() { vec3 p = position + normal * uT; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    fragmentShader: /* glsl */ `uniform vec3 uInk; void main() { gl_FragColor = vec4(uInk, 1.0); }`,
    side: THREE.BackSide,
  });
  const meshes: THREE.Mesh[] = [];
  root.traverse((o) => { if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh); });
  for (const m of meshes) {
    const shell = new THREE.Mesh(m.geometry, mat);
    shell.frustumCulled = false;
    m.add(shell);
  }
}
