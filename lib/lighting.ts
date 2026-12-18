import {
  ARTWORKS, BALLROOM, CORRIDOR, PROMENADE, ROTUNDA, S_WALLS, sWallZ, promenadeHalfHeight,
  type Artwork,
} from "@/data/rooms";
import { EAST_PORTRAITS } from "@/lib/ballroomLayout";

/*
 * Lighting plan for the ground floor.
 *
 * Every zone is lit by a fixed pool of real spotlights (see LightingRig):
 * light fixtures are modelled where they physically sit (arch soffits, ceiling
 * pendants, downlights, oculus), shine in candela with inverse-square decay
 * and a soft penumbra, and actually light the walls, frames, paintings,
 * columns and floors — casting real shadow maps on the way.
 *
 * This module is the single source of truth for where each light sits, what
 * it aims at and how strong it is; the fixture meshes (LightPool) read the
 * same placements so glass, lens and light beam always agree.
 */

export type ZoneKey = "ballroom" | "hall" | "promenade" | "rotunda" | "garden";

export type SpotSpec = {
  pos: [number, number, number];
  target: [number, number, number];
  color: string;
  /** Luminous intensity in candela (three.js physically-based units). */
  intensity: number;
  /** Cone half-angle in radians. */
  angle: number;
  penumbra: number;
  /** Cut-off distance in metres (keeps light from leaking across rooms). */
  distance: number;
};

/** Constant count avoids recompiling shaders when moving between rooms. */
export const LIGHT_POOL_SIZE = 21;

const DEG = Math.PI / 180;

/** Which architectural zone an artwork belongs to (by its world position, not its data tag). */
export function artZone(a: Artwork): ZoneKey {
  const x = a.position[0];
  if (x < BALLROOM.max[0]) return "ballroom";
  if (x < CORRIDOR.max[0]) return "hall";
  if (x < ROTUNDA.centre[0] - ROTUNDA.radius) return "promenade";
  return "rotunda";
}

export type FixturePlacement = {
  /** soffit = arch spot high in a ballroom niche; pendant = ceiling track spot; arch = rotunda niche lamp. */
  kind: "soffit" | "pendant" | "arch";
  pos: [number, number, number];
  target: [number, number, number];
  ceiling?: number;
};

/**
 * Where the light fixture for an artwork sits. The spotlight is co-located
 * with the visible fitting so the beam always comes from the lamp you see.
 */
export function artLightPlacement(art: Artwork): FixturePlacement {
  const [x, y, z] = art.position;
  const nx = Math.sin(art.rotationY);
  const nz = Math.cos(art.rotationY);
  const zone = artZone(art);
  if (zone === "ballroom") {
    // Spot tucked under the arch soffit, 1.09 m out from the canvas.
    return { kind: "soffit", pos: [x + nx * 1.09, 4.86, z + nz * 1.09], target: [x, y - 0.06, z] };
  }
  if (zone === "rotunda") {
    // Lamp at the niche mouth, high above the work.
    return { kind: "arch", ceiling: 4.43, pos: [x + nx * 1.0, 4.2, z + nz * 1.0], target: [x, y - 0.04, z] };
  }
  // Hall and promenade: slim pendant track spot just below the ceiling, out from the wall
  // (far enough that the beam meets the wall at a natural ~25-30° from vertical).
  const ceiling = zone === "hall" ? CORRIDOR.ceiling : PROMENADE.ceiling;
  const out = zone === "hall" ? 1.9 : 1.8;
  return {
    kind: "pendant",
    ceiling,
    pos: [x + nx * out, ceiling - 0.4, z + nz * out],
    target: [x, y - 0.04, z],
  };
}

type ArtTuning = { color: string; ev: number; pad: number; penumbra: number; distance: number };

/** Per-zone gallery spot tuning: colour temperature, target illuminance on the canvas (lux), cone padding. */
const ART_TUNING: Record<string, ArtTuning> = {
  ballroom: { color: "#FFE3C2", ev: 1.85, pad: 0.69, penumbra: 0.94, distance: 7 },
  hall: { color: "#FFE9CC", ev: 1.55, pad: 0.86, penumbra: 0.95, distance: 10 },
  promenade: { color: "#FFD8AC", ev: 2.45, pad: 0.95, penumbra: 0.95, distance: 8.5 },
  rotunda: { color: "#FFDFB8", ev: 1.52, pad: 0.7, penumbra: 0.94, distance: 7.5 },
};

/**
 * One spotlight aimed at one artwork. Intensity is derived from the wanted
 * illuminance on the canvas (in lux, measured perpendicular to the canvas) and
 * compensates for the incidence angle, so every work gets the same apparent
 * brightness regardless of how steeply the beam falls on it.
 */
export function artSpotSpec(art: Artwork): SpotSpec {
  const zone = artZone(art);
  const tune = ART_TUNING[zone] ?? ART_TUNING.hall;
  const { pos, target } = artLightPlacement(art);
  const dx = target[0] - pos[0];
  const dy = target[1] - pos[1];
  const dz = target[2] - pos[2];
  const d = Math.hypot(dx, dy, dz);
  // Canvas normal = inward direction of the artwork; cosine of incidence from the light.
  const nDotL = Math.max(0.12, (-(dx * Math.sin(art.rotationY) + dz * Math.cos(art.rotationY))) / d);
  const radius = Math.hypot(art.size[0] / 2 + tune.pad, art.size[1] / 2 + tune.pad);
  const angle = Math.min(1.1, Math.max(0.18, Math.atan2(radius, d)));
  return {
    pos,
    target,
    color: tune.color,
    intensity: (tune.ev * d * d) / nDotL,
    angle,
    penumbra: tune.penumbra,
    distance: tune.distance,
  };
}

function spot(
  pos: [number, number, number],
  target: [number, number, number],
  color: string,
  intensity: number,
  angleDeg: number,
  penumbra: number,
  distance: number
): SpotSpec {
  return { pos, target, color, intensity, angle: angleDeg * DEG, penumbra, distance };
}

/** Fixed apertures keep the same shadow maps on both sides of a doorway. */
export const KEY_LIGHTS = [
  spot([15, 10.95, 10], [15, 0, 10], "#FFF4E4", 720, 26, 0.85, 17),
  spot([3.3, 11, 10], [7.8, 0, 9.2], "#EDF4FF", 890, 27, 0.84, 18),
  spot([26.7, 11, 10], [22.2, 0, 10.8], "#EDF4FF", 890, 27, 0.84, 18),
  spot([100.15, 11.55, 10.95], [102.2, 0, 9.8], "#FFF3DD", 520, 30, 0.76, 17),
  spot([117, 9, 6.8], [113.8, 0, 10], "#FFF2D9", 360, 33, 0.85, 15),
];

export const AISLE_LIGHTS = [51, 58, 66, 74, 81].flatMap(x =>
  [-1, 1].map(side => {
    const z = (sWallZ(S_WALLS[0], x) + 10 + side * promenadeHalfHeight(x)) / 2;
    return { x, z };
  })
);

export const FILL_LIGHTS = [
  ...ARTWORKS.map(art => {
    const spot = artSpotSpec(art);
    // Diffuse wall wash is baked in the oval. Keep a weaker direct beam
    // for the brass edges, canvas and specular response of the floor.
    if (artZone(art) === "promenade") spot.intensity *= 0.34;
    return spot;
  }),
  ...EAST_PORTRAITS.map(p => spot([28.72, 7.3, p.z], [29.84, 2.12, p.z], "#FFE3C2", 170, 16, 0.9, 10)),
  spot([15, 8.9, 10], [15, 11.8, 10], "#FFEBCE", 19, 73, 0.95, 9),
  ...[32.75, 36.25, 39.75, 42.75].map(x => spot([x, 5.92, 10], [x, 0, 10], "#FFE9C8", 110, 39, 0.91, 9)),
  ...AISLE_LIGHTS.map(({ x, z }) => spot([x, 5.3, z], [x, 0, z], "#D2E3FF", 37, 40, 1, 8)),
  spot([90.2, 5.3, 10], [90.2, 0, 10], "#FFE5C1", 48, 32, 1, 8),
  // Reflected light from the drum cornice and the smaller bronze in the tenth bay.
  spot([101.8, 5.6, 10], [101.8, 12, 10], "#FFE2B8", 116, 84, 0.75, 14),
  spot([105.61, 4.2, 3.4], [105.81, 1.65, 3.05], "#FFDFBE", 28, 34, 0.86, 6),
];
