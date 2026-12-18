import type { Space, Doorway, WallSegment } from "@/data/rooms";
import {
  ALCOVE_X, ALCOVE_WIDTH, ALCOVE_DEPTH, BALLROOM, BALLROOM_COLUMN_X, BALLROOM_COLUMN_Z,
  BALLROOM_PORTAL_COLUMNS, CORRIDOR, GARDEN, HALL_ARCH_COLUMNS,
  PROMENADE, ROTUNDA, S_WALLS, promenadeArc, sWallPoints,
} from "@/data/rooms";
import { BENCH_COLLIDER_OFFSETS, BENCH_COLLIDER_R, BENCH_POSITIONS } from "@/lib/ballroomLayout";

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
  for (let a = from; a < to; a += step) {
    const p = onCircle(cx, cz, r, Math.min(to, a + step));
    out.push({ x1: prev[0], z1: prev[1], x2: p[0], z2: p[1] });
    prev = p;
  }
}

function polylineSegments(out: Seg2D[], pts: Array<[number, number]>) {
  for (let i = 1; i < pts.length; i++) {
    out.push({ x1: pts[i - 1][0], z1: pts[i - 1][1], x2: pts[i][0], z2: pts[i][1] });
  }
}

/**
 * Ballroom side boundary: the continuous stylobate sets the walkable line,
 * while each arched niche opens into a deep rectangular recess. Walked west
 * to east.
 */
function ballroomSide(out: Seg2D[], frontZ: number, backZ: number) {
  let prev: [number, number] = [BALLROOM.min[0], frontZ];
  for (const cx of ALCOVE_X) {
    const a = cx - ALCOVE_WIDTH / 2;
    const b = cx + ALCOVE_WIDTH / 2;
    const pts: Array<[number, number]> = [[a, frontZ], [a, backZ], [b, backZ], [b, frontZ]];
    for (const p of pts) {
      out.push({ x1: prev[0], z1: prev[1], x2: p[0], z2: p[1] });
      prev = p;
    }
  }
  out.push({ x1: prev[0], z1: prev[1], x2: BALLROOM.max[0], z2: frontZ });
}

export const COLLISION_SEGMENTS: Seg2D[] = (() => {
  const out: Seg2D[] = [];
  // Ballroom sides: stylobate line plus deep arched niche recesses.
  ballroomSide(out, BALLROOM.max[1] - 1.04, BALLROOM.max[1] + ALCOVE_DEPTH);
  ballroomSide(out, BALLROOM.min[1] + 1.04, BALLROOM.min[1] - ALCOVE_DEPTH);
  // Low brass stanchion ropes keep visitors a step back from every canvas.
  for (const cx of ALCOVE_X) {
    out.push(
      { x1: cx - 1.55, z1: BALLROOM.min[1] + 0.64, x2: cx + 1.55, z2: BALLROOM.min[1] + 0.64 },
      { x1: cx + 1.55, z1: BALLROOM.max[1] - 0.64, x2: cx - 1.55, z2: BALLROOM.max[1] - 0.64 }
    );
  }
  // Ballroom end walls with the arched entrance (west, z 8-12) and hall portal (east, z 8-12) gaps.
  for (const x of [BALLROOM.min[0], BALLROOM.max[0]]) {
    out.push({ x1: x, z1: 3, x2: x, z2: 8 }, { x1: x, z1: 12, x2: x, z2: 17 });
  }
  // Lengthened gallery hall sides.
  out.push(
    { x1: CORRIDOR.min[0], z1: CORRIDOR.max[1], x2: CORRIDOR.max[0], z2: CORRIDOR.max[1] },
    { x1: CORRIDOR.min[0], z1: CORRIDOR.min[1], x2: CORRIDOR.max[0], z2: CORRIDOR.min[1] }
  );
  // Flat end walls of the oval with the west/east portal gaps (z 8-12).
  for (const x of [PROMENADE.min[0], PROMENADE.max[0]]) {
    out.push(
      { x1: x, z1: CORRIDOR.min[1], x2: x, z2: 8 },
      { x1: x, z1: 12, x2: x, z2: CORRIDOR.max[1] }
    );
  }
  // Oval perimeter arcs (south and north halves).
  polylineSegments(out, promenadeArc(-1, PROMENADE.min[0], PROMENADE.max[0], 0.6));
  polylineSegments(out, promenadeArc(1, PROMENADE.min[0], PROMENADE.max[0], 0.6));
  // Full-height S-curved interior wall (single, centred on the oval axis).
  for (const wall of S_WALLS) polylineSegments(out, sWallPoints(wall, 0.35));
  // Neck from the oval into the rotunda.
  out.push(
    { x1: PROMENADE.max[0], z1: 8, x2: ROTUNDA.centre[0] - ROTUNDA.radius, z2: 8 },
    { x1: PROMENADE.max[0], z1: 12, x2: ROTUNDA.centre[0] - ROTUNDA.radius, z2: 12 }
  );
  // Follow the front of the piers, joining each portal to its passage.
  const [rcx, rcz] = ROTUNDA.centre;
  const opening = 1.83;
  const r = 8;
  const gap = Math.asin(opening / r) * 180 / Math.PI;
  arcSegments(out, rcx, rcz, r, gap, 180 - gap, 4);
  arcSegments(out, rcx, rcz, r, 180 + gap, 360 - gap, 4);
  for (const side of [-1, 1]) {
    for (const edge of [-1, 1]) {
      out.push({ x1: rcx + side * Math.sqrt(r * r - opening * opening), z1: rcz + edge * opening,
        x2: rcx + side * ROTUNDA.radius, z2: rcz + edge * 2 });
    }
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

/** Solid round objects the visitor walks around (columns, centre plinth, garden pedestals). */
export const CIRCLE_COLLIDERS: CircleCollider[] = [
  // Ballroom giant-order Corinthian colonnade (square plinth bases, two per bay line).
  ...BALLROOM_COLUMN_X.flatMap((x) => BALLROOM_COLUMN_Z.map((z) => ({ x, z, r: 0.62 }))),
  // Paired aedicule columns and their shared pedestals framing both portals.
  ...BALLROOM_PORTAL_COLUMNS.map(([x, z]) => ({ x, z, r: 0.42 })),
  ...[[0.54, 7.05], [0.54, 12.95], [29.46, 7.05], [29.46, 12.95]].map(([x, z]) => ({ x, z, r: 0.82 })),
  // Leather benches down the centre of the ballroom.
  ...BENCH_POSITIONS.flatMap(([x, z]) =>
    BENCH_COLLIDER_OFFSETS.map((dx) => ({ x: x + dx, z, r: BENCH_COLLIDER_R }))
  ),
  // Ionic columns on pedestals framing the hall's two arches.
  ...HALL_ARCH_COLUMNS.map(([x, z]) => ({ x, z, r: 0.62 })),
  ...S_WALLS.flatMap(wall => [wall.x0, wall.x1].map(x => ({ x, z: wall.z0, r: 0.28 }))),
  { x: ROTUNDA.centre[0] + 4.01, z: ROTUNDA.centre[1] - 6.95, r: 0.46 },
  { x: ROTUNDA.centre[0], z: ROTUNDA.centre[1], r: 2.45 },
  { x: GARDEN.min[0] + 3, z: 7.5, r: 0.55 },
  { x: GARDEN.min[0] + 3, z: 12.5, r: 0.55 },
];

/** Which of the three zones a world position belongs to (hall + neck count as promenade). */
export function zoneAt(x: number): string {
  if (x < BALLROOM.max[0]) return "ballroom";
  if (x < ROTUNDA.centre[0] - ROTUNDA.radius) return "promenade";
  return "rotunda";
}
