import type { Space, Doorway, WallSegment } from "@/data/rooms";
import { ALCOVE_X, ALCOVE_WIDTH, ALCOVE_DEPTH, BALLROOM, CORRIDOR, GARDEN, PARTITIONS, PROMENADE, ROTUNDA } from "@/data/rooms";

/** Generates wall segments from axis-aligned room volumes, carving doorways out of shared walls. (Legacy helper, kept for compatibility.) */
export function generateWalls(spaces: Space[], doorways: Doorway[]): WallSegment[] {
  const segments: WallSegment[] = [];
  const thickness = 0.18;
  for (const space of spaces) {
    const [x0, z0] = space.min;
    const [x1, z1] = space.max;
    const walls = [
      { side: "south" as const, axis: "x" as const, fixed: z0, from: x0, to: x1 },
      { side: "north" as const, axis: "x" as const, fixed: z1, from: x0, to: x1 },
      { side: "west" as const, axis: "z" as const, fixed: x0, from: z0, to: z1 },
      { side: "east" as const, axis: "z" as const, fixed: x1, from: z0, to: z1 },
    ];
    for (const wall of walls) {
      const cuts = doorways
        .filter((d) => d.between.includes(space.id))
        .map((d) => {
          const onXWall = Math.abs(d.at[0] - wall.fixed) < 0.01 && wall.axis === "z";
          const onZWall = Math.abs(d.at[1] - wall.fixed) < 0.01 && wall.axis === "x";
          return onXWall || onZWall ? { at: wall.axis === "x" ? d.at[0] : d.at[1], width: d.width } : null;
        })
        .filter((c): c is { at: number; width: number } => c !== null);
      const spans: Array<[number, number]> = [];
      let cursor = wall.from;
      for (const cut of cuts.sort((a, b) => a.at - b.at)) {
        const start = Math.max(wall.from, cut.at - cut.width / 2);
        const end = Math.min(wall.to, cut.at + cut.width / 2);
        if (start > cursor) spans.push([cursor, start]);
        cursor = Math.max(cursor, end);
      }
      if (cursor < wall.to) spans.push([cursor, wall.to]);
      for (const [a, b] of spans) {
        const length = b - a;
        if (length < 0.05) continue;
        segments.push({
          id: space.id + "-" + wall.side + "-" + a.toFixed(2),
          roomId: space.id,
          side: wall.side,
          x: wall.axis === "x" ? (a + b) / 2 : wall.fixed,
          z: wall.axis === "z" ? (a + b) / 2 : wall.fixed,
          width: wall.axis === "x" ? length : thickness,
          depth: wall.axis === "z" ? length : thickness,
          height: space.ceiling,
        });
      }
    }
  }
  return segments;
}

/** Converts the top-down plan (metres) to minimap SVG percentages. */
export function planBounds(spaces: Space[]) {
  const minX = Math.min(...spaces.map((s) => s.min[0]));
  const maxX = Math.max(...spaces.map((s) => s.max[0]));
  const minZ = Math.min(...spaces.map((s) => s.min[1]));
  const maxZ = Math.max(...spaces.map((s) => s.max[1]));
  return { minX, maxX, minZ, maxZ, w: maxX - minX, h: maxZ - minZ };
}

/* ------------------------------------------------------------------ */
/* Collision plan for the three-zone ground floor.                     */
/* Every wall the visitor can touch is a 2D segment; curved walls are  */
/* sampled into short chords. The camera is pushed out of any segment  */
/* closer than its body radius, so doorways stay the only way through. */
/* ------------------------------------------------------------------ */

export type Seg2D = { x1: number; z1: number; x2: number; z2: number };
export type CircleCollider = { x: number; z: number; r: number };

const rad = (deg: number) => (deg * Math.PI) / 180;
const onCircle = (cx: number, cz: number, r: number, deg: number): [number, number] => [
  cx + r * Math.cos(rad(deg)),
  cz + r * Math.sin(rad(deg)),
];

function arcSegments(out: Seg2D[], cx: number, cz: number, r: number, from: number, to: number, step = 7) {
  let prev = onCircle(cx, cz, r, from);
  for (let a = from + step; a <= to; a += step) {
    const p = onCircle(cx, cz, r, a);
    out.push({ x1: prev[0], z1: prev[1], x2: p[0], z2: p[1] });
    prev = p;
  }
}

/** Ballroom side wall with rectangular arched-alcove bumps, walked west to east. */
function ballroomSide(out: Seg2D[], wallZ: number, backZ: number) {
  let prev: [number, number] = [BALLROOM.min[0], wallZ];
  for (const cx of ALCOVE_X) {
    const a = cx - ALCOVE_WIDTH / 2;
    const b = cx + ALCOVE_WIDTH / 2;
    const pts: Array<[number, number]> = [[a, wallZ], [a, backZ], [b, backZ], [b, wallZ]];
    for (const p of pts) {
      out.push({ x1: prev[0], z1: prev[1], x2: p[0], z2: p[1] });
      prev = p;
    }
  }
  out.push({ x1: prev[0], z1: prev[1], x2: BALLROOM.max[0], z2: wallZ });
}

export const COLLISION_SEGMENTS: Seg2D[] = (() => {
  const out: Seg2D[] = [];
  // Ballroom sides with alcove recesses (north wall z=17 bumps to 18.3, south z=3 bumps to 1.7).
  ballroomSide(out, BALLROOM.max[1], BALLROOM.max[1] + ALCOVE_DEPTH);
  ballroomSide(out, BALLROOM.min[1], BALLROOM.min[1] - ALCOVE_DEPTH);
  // Ballroom end walls with the entrance (west) and hall portal (east) gaps.
  for (const x of [BALLROOM.min[0], BALLROOM.max[0]]) {
    out.push({ x1: x, z1: 3, x2: x, z2: 8.2 }, { x1: x, z1: 11.8, x2: x, z2: 17 });
  }
  // Transition corridor sides.
  out.push(
    { x1: CORRIDOR.min[0], z1: CORRIDOR.max[1], x2: CORRIDOR.max[0], z2: CORRIDOR.max[1] },
    { x1: CORRIDOR.min[0], z1: CORRIDOR.min[1], x2: CORRIDOR.max[0], z2: CORRIDOR.min[1] }
  );
  // Promenade rounded-rectangle perimeter (corner centres inset by the corner radius).
  const [px0, pz0] = PROMENADE.min;
  const [px1, pz1] = PROMENADE.max;
  const cr = PROMENADE.cornerRadius;
  out.push(
    { x1: px0 + cr, z1: pz1, x2: px1 - cr, z2: pz1 },
    { x1: px0 + cr, z1: pz0, x2: px1 - cr, z2: pz0 },
    { x1: px0, z1: pz0 + cr, x2: px0, z2: 8 },
    { x1: px0, z1: 12, x2: px0, z2: pz1 - cr },
    { x1: px1, z1: pz0 + cr, x2: px1, z2: 8 },
    { x1: px1, z1: 12, x2: px1, z2: pz1 - cr }
  );
  arcSegments(out, px1 - cr, pz1 - cr, cr, 0, 90, 11);
  arcSegments(out, px1 - cr, pz0 + cr, cr, -90, 0, 11);
  arcSegments(out, px0 + cr, pz0 + cr, cr, 180, 270, 11);
  arcSegments(out, px0 + cr, pz1 - cr, cr, 90, 180, 11);
  // Freestanding curved partitions.
  for (const p of PARTITIONS) arcSegments(out, p.centre[0], p.centre[1], p.radius, p.from, p.to, 6);
  // Neck from promenade into the rotunda.
  out.push({ x1: px1, z1: 8, x2: 71.3, z2: 8 }, { x1: px1, z1: 12, x2: 71.3, z2: 12 });
  // Rotunda circular wall, leaving west (180deg) and east (0deg) portal arcs open.
  const [rcx, rcz] = ROTUNDA.centre;
  for (let a = 0; a < 360; a += 5) {
    const mid = a + 2.5;
    const nearPortal = Math.min(Math.abs(((mid + 180) % 360) - 180), Math.abs(((mid - 180 + 540) % 360) - 180));
    const nearEast = Math.min(mid, 360 - mid);
    const nearWest = Math.abs(mid - 180);
    if (nearEast < 13 || nearWest < 13) continue;
    void nearPortal;
    const p1 = onCircle(rcx, rcz, ROTUNDA.radius, a);
    const p2 = onCircle(rcx, rcz, ROTUNDA.radius, a + 5);
    out.push({ x1: p1[0], z1: p1[1], x2: p2[0], z2: p2[1] });
  }
  // Sculpture garden hedge lines.
  out.push(
    { x1: GARDEN.min[0], z1: GARDEN.max[1], x2: GARDEN.max[0], z2: GARDEN.max[1] },
    { x1: GARDEN.min[0], z1: GARDEN.min[1], x2: GARDEN.max[0], z2: GARDEN.min[1] },
    { x1: GARDEN.max[0], z1: GARDEN.min[1], x2: GARDEN.max[0], z2: GARDEN.max[1] },
    { x1: GARDEN.min[0], z1: GARDEN.min[1], x2: GARDEN.min[0], z2: 8 },
    { x1: GARDEN.min[0], z1: 12, x2: GARDEN.min[0], z2: GARDEN.max[1] }
  );
  return out;
})();

/** Solid round objects the visitor walks around (centre plinth, garden pedestals). */
export const CIRCLE_COLLIDERS: CircleCollider[] = [
  { x: ROTUNDA.centre[0], z: ROTUNDA.centre[1], r: 2.45 },
  { x: 92, z: 7.5, r: 0.55 },
  { x: 92, z: 12.5, r: 0.55 },
];

/** Which of the three zones a world position belongs to (corridor counts as promenade). */
export function zoneAt(x: number): string {
  if (x < 30) return "ballroom";
  if (x < 71) return "promenade";
  return "rotunda";
}
