import type { FootstepOptions } from './footsteps';
import type { NewsprintOptions } from './newsprint';
// One chair + grass scene, rendered differently per page. Each page picks a preset and can override any
// value: <SeatScene preset="state" overrides={{ chair: { scale: 1 } }} />. All distances are world units.
import { CLEAN_LOOK, VHS_LOOK, type CRTLook } from './crt';
import type { Groove } from './groove';

export type SceneConfig = {
  /** How the ground reads on screen: height ÷ width of the ring and grass patch (1 = circle, 0.45 = flat oval). */
  oval: number;
  /** Camera elevation in degrees (lower = more face-on). */
  tilt: number;
  /** Radius of the walkers' ring; the grass patch is sized from it. */
  radius: number;
  /** Grass edge as a multiple of `radius`. */
  patchReach: number;
  /** Grass blades on desktop / on phones. */
  blades: { desktop: number; touch: number };
  /** Grass tone: brightness multiplier (1 = colours as set in grass.ts, lower = darker). */
  grass: { brightness: number; height?: number; width?: number; newsprint?: NewsprintOptions }; // height: blade height in world units (grass.ts default 0.09)
  chair: {
    scale: number;   // chair.glb is 0.88 units tall
    x: number;       // left/right
    z: number;       // depth: negative = further back (up the screen)
    turn: number;    // degrees; the 3/4 view
    style?: 'plain' | 'newsprint'; // newsprint = VACANT-SEAT ash + hatching look (lib/newsprint.ts)
    landing?: boolean; // drop in and rock from leg to leg on page load (lib/chair-landing.ts)
  };
  walkers: {
    count: number;   // 0 = none (their model and animation aren't even downloaded)
    printRecover?: number; // seconds for a footprint in the grass to grow back (default 5)
    hidden?: boolean;      // true = no body: only the footprints walking across the grass
    scale: number;   // the model is 2 units tall
    outfits: string[];
    motions: string[]; // clips the dancers play, cycled through in ring order; each one carries its own travel
    groove: Groove;    // Afrobeats bounce laid over the clip (src/lib/groove.ts); amount 0 = off
  };
  /** Framing. The view always fits `width` (in grass-patch widths, sand included); `minHeight` stops it getting
   *  too tight on wide screens; `lift` moves the scene down the frame (positive) or up (negative). */
  fit: { width: number; pad: number; minHeight: number; lift: number; height?: number }; // pad: extra world units of width; height: fixed view height (world units) — overrides the width fit
  /** Where the floating button (sound / +) attaches, in the chair's own space (× chair scale). */
  label: [number, number, number];
  /** A hat resting on the seat: url, size, seat height as a share of the chair's height, offset from the chair (m), turn/tilt (deg). */
  hat?: { url: string; scale: number; seat: number; x: number; z: number; turn?: number; tilt?: number };
  /** Footprints with no body: an unseen walker presses bare feet into the grass (see lib/footsteps.ts). */
  footsteps?: FootstepOptions | FootstepOptions[];
  /** Perspective camera copied from Blender (position in Blender metres, X/Z rotation in degrees, focal length + sensor width in mm).
   *  When set it replaces the ortho camera and `fit`. */
  persp?: { position: [number, number, number]; rotX: number; rotZ?: number; lens: number; sensor?: number };
  /** CRT / VHS post-process (src/lib/crt.ts). `look: CLEAN_LOOK` for the plain render. */
  look: CRTLook;
};

export const scenes = {
  // Home page: the original crowd circling the presidential seat.
  home: {
    oval: 0.2226,   // with tilt: grass patch 3.37 × 2.86 m, as in ras_scene.blend
    tilt: 15.2,      // 'Camera Close Wide' looks down 15.2°
    radius: 1.15,
    patchReach: 1.465,
    blades: { desktop: 200_000, touch: 100_000 },
    grass: {
      brightness: 0.75, height: 0.045, width: 0.0045, // slim blades (default width 0.008): read as a grassy texture, not individual blades
      // newsprint greens: pale paper-green tips, forest mids, hatched dark roots
      newsprint: { paper: '#5A8A70', light: '#25603F', mid: '#0A3F27', dark: '#04341F', ink: '#012616', exposure: 2.6, bands: [0.18, 0.4, 0.68], tipLift: 1.1 }, // VACANT-SEAT 1160:575 deep pitch green
    },
    chair: { scale: 0.9, x: 0, z: -0.145, turn: -28, style: 'newsprint', landing: true },
    walkers: { count: 0, /* no downloaded figures; the footprints below walk on their own */ printRecover: 18, scale: 0.62, outfits: ['#e4ad7b'], motions: ['/models/walk-think.glb'], groove: { amount: 0, bpm: 112 } },
    fit: { width: 1, pad: 0.4, minHeight: 3.6, lift: 0.46, height: 1.9 }, // VACANT-SEAT 1112:2508: chair ~45% of the screen, grass running off the bottom and sides
    // VACANT-SEAT 536:32 render: ras_scene.blend › 'RAS 16:9 Close' › 'Camera Close Wide'
    persp: { position: [0.058, -2.377, 1.152], rotX: 74.8, lens: 55, sensor: 72 },
    hat: { url: '/models/hat-fedora.glb', scale: 1, seat: 0.5, x: 0, z: 0.05, turn: 20 }, // Wole's fedora (SEATS_v03-20261124_AD_cap)
    // two unseen people walking slowly round the seat, heavy and deliberate: each foot sinks in slowly (press)
    // and the prints linger before the grass recovers
    footsteps: [
      { speed: 0.32, step: 0.62, gauge: 0.11, footLen: 0.32, press: 0.7, loop: { a: 0.95, b: 0.8 }, centre: [0, -0.145] },
      { speed: 0.28, step: 0.58, gauge: 0.11, footLen: 0.31, press: 0.8, loop: { a: 1.25, b: 1.0 }, centre: [0.05, -0.2], start: 0.5, reverse: true },
    ],
    label: [0.3, 0.95, 0],
    look: CLEAN_LOOK, // TV effect paused; VHS_LOOK turns it back on
  },
  // State seat page (/seats/state/kogi): the chair alone on a small, flat patch, centred on it
  // (OVRA Figma 630:232, the red dashed ring).
  state: {
    oval: 0.34,
    tilt: 32,
    radius: 1.15,
    patchReach: 0.87,
    blades: { desktop: 45_000, touch: 28_000 },
    grass: { brightness: 0.75, height: 0.045 },
    chair: { scale: 0.9, x: 0, z: 0, turn: -28, style: 'newsprint' },
    walkers: { count: 0, scale: 0.62, outfits: [], motions: [], groove: { amount: 0, bpm: 112 } },
    fit: { width: 1.15, pad: 0, minHeight: 2.4, lift: 0.25 },
    label: [0.3, 0.95, 0],
    look: CLEAN_LOOK, // TV effect paused; VHS_LOOK turns it back on
  },
} satisfies Record<string, SceneConfig>;

export type ScenePreset = keyof typeof scenes;
export { CLEAN_LOOK, VHS_LOOK };

type DeepPartial<T> = { [K in keyof T]?: T[K] extends object ? (T[K] extends unknown[] ? T[K] : DeepPartial<T[K]>) : T[K] };
export type SceneOverrides = DeepPartial<SceneConfig>;

export function sceneConfig(preset: ScenePreset, overrides: SceneOverrides = {}): SceneConfig {
  const base: SceneConfig = structuredClone(scenes[preset]);
  for (const [k, v] of Object.entries(overrides) as [keyof SceneConfig, unknown][]) {
    if (v && typeof v === 'object' && !Array.isArray(v)) Object.assign(base[k] as object, v);
    else if (v !== undefined) (base as Record<string, unknown>)[k] = v;
  }
  return base;
}
