import {
  ARTWORKS, BALLROOM, CORRIDOR, PROMENADE, ROTUNDA,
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

/** Number of spotlights in the reusable rig pool (max fixtures used by any zone). */
export const LIGHT_POOL_SIZE = 21;
/** First N pool lights render shadow maps; the rest are shadowless for speed. */
export const SHADOW_SLOTS = 6;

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
    return { kind: "arch", pos: [x + nx * 1.0, 4.55, z + nz * 1.0], target: [x, y - 0.04, z] };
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
  ballroom: { color: "#FFE3C2", ev: 2.8, pad: 0.85, penumbra: 0.94, distance: 7 },
  hall: { color: "#FFE9CC", ev: 2.6, pad: 1.0, penumbra: 0.95, distance: 10 },
  promenade: { color: "#FFD8AC", ev: 3.0, pad: 0.8, penumbra: 0.95, distance: 8.5 },
  rotunda: { color: "#FFDFB8", ev: 2.9, pad: 1.15, penumbra: 0.94, distance: 7.5 },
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

/** Complete, ordered fixture list for a zone. The first SHADOW_SLOTS entries cast real shadows. */
export function buildZoneLights(zone: ZoneKey): SpotSpec[] {
  if (zone === "ballroom") {
    const arts = ARTWORKS.filter((a) => artZone(a) === "ballroom");
    return [
      // Central oculus: cool daylight shaft into the middle of the hall.
      spot([15, 10.95, 10], [15, 0, 10], "#FFF4E4", 880, 17, 0.85, 15),
      // Two rectangular skylights, angled slightly inward so the shafts graze benches and columns.
      spot([3.3, 11.0, 10], [6.8, 0, 8.5], "#E9F1FF", 920, 19, 0.9, 17),
      spot([26.7, 11.0, 10], [23.2, 0, 11.4], "#E9F1FF", 920, 19, 0.9, 17),
      ...arts.map(artSpotSpec),
      ...EAST_PORTRAITS.map((p) =>
        spot([28.72, 7.3, p.z], [29.84, 2.12, p.z], "#FFE3C2", 330, 15, 0.85, 12)
      ),
      // Warm cove bounce grazing the barrel vault.
      spot([15, 9.5, 10], [15, 11.8, 10], "#FFD9AE", 24, 66, 1.0, 6),
    ];
  }

  if (zone === "hall") {
    const arts = ARTWORKS.filter((a) => artZone(a) === "hall");
    const downX = [32.75, 36.25, 39.75, 42.75];
    return [
      ...downX.map((x) => spot([x, 5.92, 10], [x, 0, 10], "#FFE2BA", 175, 35, 0.8, 9)),
      ...arts.map(artSpotSpec),
    ];
  }

  if (zone === "promenade") {
    const arts = ARTWORKS.filter((a) => artZone(a) === "promenade");
    // S-wall works first: they occupy the shadow slots, so their frames and the curved wall cast crisp shadows.
    const ordered = [...arts.filter((a) => a.bay === "partition"), ...arts.filter((a) => a.bay !== "partition")];
    return [
      ...ordered.map(artSpotSpec),
      // Three dim cove fills down the oval so the dark floor and midnight walls keep a faint gradient.
      spot([54, 5.15, 10], [54, 0, 10], "#FFC999", 55, 60, 1.0, 10),
      spot([66, 5.15, 10], [66, 0, 10], "#FFC999", 55, 60, 1.0, 10),
      spot([78, 5.15, 10], [78, 0, 10], "#FFC999", 55, 60, 1.0, 10),
    ];
  }

  if (zone === "rotunda") {
    const arts = ARTWORKS.filter((a) => artZone(a) === "rotunda");
    const [cx, cz] = ROTUNDA.centre;
    return [
      // Oculus shaft, a touch off-axis so the plinth and bronze sculpture cast a readable soft shadow.
      spot([cx - 0.7, 10.98, cz + 0.5], [cx + 0.15, 0.4, cz - 0.1], "#FFF3E0", 640, 25, 0.72, 16),
      ...arts.map(artSpotSpec),
      // Soft warm uplight grazing the coffered dome.
      spot([cx, 2.9, cz], [cx, 11.8, cz], "#FFDDB4", 36, 66, 1.0, 12),
    ];
  }

  // Garden: warm sun accents on the two sculptures (the sun itself is the directional light).
  return [
    spot([114.2, 5.0, 7.5], [113.9, 1.2, 7.5], "#FFF1DA", 90, 19, 0.8, 10),
    spot([114.2, 5.0, 12.5], [113.9, 1.4, 12.5], "#FFF1DA", 90, 19, 0.8, 10),
  ];
}
