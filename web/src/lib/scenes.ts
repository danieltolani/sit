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
  fit: { width: number; pad: number; minHeight: number; lift: number; height?: number; mobile?: { height?: number; lift?: number; zoom?: number; shift?: number } }; // mobile (≤ 640 px wide): ortho view height + lift, or for a persp camera zoom (1 = as set) + shift down as a share of the screen height // pad: extra world units of width; height: fixed view height (world units) — overrides the width fit
  /** Where the floating button (sound / +) attaches, in the chair's own space (× chair scale). */
  label: [number, number, number];
  /** An unseen person standing to the left: only their cast shadow shows, across the grass and onto the chair.
   *  dist = how far from the chair they stand (m, towards the light), height = their height (m),
   *  from = the direction their light comes from (x left/right, y up, z towards the camera), light = its strength. */
  /** Butterflies looping round the seat: count, wingspan (m), loop radius (m), [low, high] flight height (m), speed, wing beats/s. */
  butterflies?: { count: number; size?: number; radius?: number; height?: [number, number]; speed?: number; flap?: number;
    flies?: { centre?: [number, number]; radius?: number; height?: [number, number]; speed?: number }[] };
  /** Daisies in the grass: count, stem height (m), head size (m), nearest/furthest from the seat (m), seed to rescatter. */
  flowers?: { count: number; height?: number; size?: number; inner?: number; outer?: number; seed?: number; at?: ([number, number] | [number, number, number])[] };
  shadowFigure?: { stopAt?: number; hold?: number; blur?: number; dist: number; height: number; from?: [number, number, number]; light?: number; reach?: number; walk?: string; creep?: number;
    /** 'approach' (default): walks up to the chair and backs off. 'sit': seated on it, stands, turns, walks away and back. */
    mode?: 'approach' | 'sit'; sitHold?: number; seatHeight?: number; sitFlip?: boolean; sitAxis?: number; seatBack?: number }; // reach: metres they walk in and back out; walk: the walk clip; creep: approach speed (m/s)
  /** A hat resting on the seat: url, size, seat height as a share of the chair's height, offset from the chair (m), turn/tilt (deg). */
  hat?: { url: string; scale: number; seat: number; x: number; z: number; turn?: number; tilt?: number;
    /** look: 'fedora' (straw + brown band) or 'cap' (red cap + white logo); fall: false keeps it on the seat when the chair lands */
    look?: 'fedora' | 'cap'; fall?: boolean };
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
      newsprint: { paper: '#A8CC7A', light: '#78AA52', mid: '#4E8A3A', dark: '#2F6A2A', ink: '#12401A', exposure: 2.3, bands: [0.18, 0.4, 0.68] }, // V10 'Meadow × pitch'; V07 'Rich lawn': paper #A9D36E, light #7DB548, mid #5A9A32, dark #3E7A22, ink #1F4A12; (grass variations board 1446:2), after VACANT-SEAT 1437:2577; meadow V01: paper #C6E28F, light #A3C96F, mid #80B44B, dark #6A9F3B, ink #3F7024, exposure 2.15; slim (Nov 23): paper #DCEBC6, light #9CC47F, mid #4C8A5C, dark #1E4D35, ink #0B2E21
    },
    chair: { scale: 0.9, x: 0, z: -0.145, turn: -28, style: 'newsprint', landing: true },
    walkers: { count: 0, /* no downloaded figures; the footprints below walk on their own */ printRecover: 18, scale: 0.62, outfits: ['#e4ad7b'], motions: ['/models/walk-think.glb'], groove: { amount: 0, bpm: 112 } },
    fit: { width: 1, pad: 0.4, minHeight: 3.6, lift: 0.46, height: 1.9, mobile: { zoom: 1.2, shift: 0.108 } }, // mobile: VACANT-SEAT 1332:1577, chair ~283 px tall from y 375 of 852 // VACANT-SEAT 1112:2508: chair ~45% of the screen, grass running off the bottom and sides
    // VACANT-SEAT 536:32 render: ras_scene.blend › 'RAS 16:9 Close' › 'Camera Close Wide'
    persp: { position: [0.058, -2.377, 1.152], rotX: 74.8, lens: 55, sensor: 72 },
    // cap taken off the seat (Nov 30); uncomment to bring it back
    // hat: { url: '/models/hat-tinubu-cap.glb', look: 'cap', fall: false, scale: 1, seat: 0.5, x: 0, z: 0.03, turn: -12 }, // Wole's red cap with the stitched logo (SIT/Apps/Blender/Scenes/SEATS_v05-20261117_DT_watercolor.blend, Style Explore → New_embroidery_WIP)
    // hat: { url: '/models/hat-fedora.glb', scale: 1, seat: 0.5, x: 0, z: 0.05, turn: 20 }, // Wole's fedora (SEATS_v03-20261124_AD_cap)
    // two unseen people walking slowly round the seat, heavy and deliberate: each foot sinks in slowly (press)
    // and the prints linger before the grass recovers
    // footprints in the grass taken out (Nov 30); uncomment to bring them back
    // footsteps: [
    //   { speed: 0.32, step: 0.62, gauge: 0.11, footLen: 0.32, press: 0.7, loop: { a: 0.95, b: 0.8 }, centre: [0, -0.145] },
    //   { speed: 0.28, step: 0.58, gauge: 0.11, footLen: 0.31, press: 0.8, loop: { a: 1.25, b: 1.0 }, centre: [0.05, -0.2], start: 0.5, reverse: true },
    // ],
    butterflies: { count: 4, size: 0.12, radius: 0.7, height: [0.15, 0.7], speed: 1, flap: 7, // blue butterflies (Nov 30)
      flies: [
        {},                                                                  // the two looping the seat, as before
        { colour: 'orange' },                                               // the monarch-style yellow-orange one
        { centre: [-0.95, -0.55], radius: 0.25, height: [0.05, 0.22], speed: 0.8 }, // low, off to the left behind the chair
        { centre: [1.15, -0.25], radius: 0.25, height: [0.05, 0.22], speed: 0.7 },  // low, out on the right
      ] },
    flowers: { count: 7, height: 0.16, size: 0.07, inner: 0.4, outer: 1.05, seed: 3,
      // exact spots (world x, z), placed from the marked-up frame VACANT-SEAT 1447:2581; none behind the headline
      at: [[0.953, 0.13], [0.189, 0.676],                        // two on the right, kept (the one by the SEATS bar removed)
           [-0.664, -0.533], [-0.125, -0.354, 0.1], [0.283, -0.172],  // left of the chair, just left of the back-left leg, under the seat, by the right leg
           [1.178, 0.452], [-0.104, 0.861]] },                   // right of ALL, bottom centre // little daisies (VACANT-SEAT 1437:2577)
    // stopAt 0.4: he creeps in only 40% of the way, stops, waits (hold, s), then backs away; blur = softness of his shadow's edge — his shadow never reaches the chair
    shadowFigure: { dist: 1.15, height: 1.75, from: [-0.6, 0.98, 1], light: 1.3, reach: 2.6, stopAt: 0.4, hold: 5, blur: 1.2 }, // someone standing off to the left: only their shadow shows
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
