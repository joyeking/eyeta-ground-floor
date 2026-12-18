import { PLAN_BOUNDS } from "@/data/rooms";
import { CIRCLE_COLLIDERS, COLLISION_SEGMENTS } from "./geometry";

/**
 * Grid A* over the collision plan, used for every camera travel
 * (minimap/INDEX jumps and artwork inspect glides) so the camera
 * follows real openings — through portals, around partitions and
 * around the rotunda plinth — instead of cutting through walls.
 */

const CELL = 0.5;
export const BODY_RADIUS = 0.5;
const NX = Math.ceil((PLAN_BOUNDS.maxX + 3.2) / CELL);
const NZ = Math.ceil((PLAN_BOUNDS.maxZ - PLAN_BOUNDS.minZ + 3.4) / CELL);
const cellCentre = (i: number, j: number): [number, number] => [(i + 0.5) * CELL, (j + 0.5) * CELL];

function distToSeg(px: number, pz: number, s: (typeof COLLISION_SEGMENTS)[number]) {
  const dx = s.x2 - s.x1;
  const dz = s.z2 - s.z1;
  const len2 = dx * dx + dz * dz || 1e-9;
  const t = Math.min(1, Math.max(0, ((px - s.x1) * dx + (pz - s.z1) * dz) / len2));
  const cx = s.x1 + dx * t;
  const cz = s.z1 + dz * t;
  return Math.hypot(px - cx, pz - cz);
}

export function clearance(px: number, pz: number) {
  let d = Infinity;
  for (const s of COLLISION_SEGMENTS) {
    const sd = distToSeg(px, pz, s);
    if (sd < d) d = sd;
    if (d < 0.3) break;
  }
  for (const c of CIRCLE_COLLIDERS) {
    const cd = Math.hypot(px - c.x, pz - c.z) - c.r;
    if (cd < d) d = cd;
  }
  return d;
}

let gridCache: Uint8Array | null = null;
function blockedGrid() {
  if (gridCache) return gridCache;
  const g = new Uint8Array(NX * NZ);
  for (let j = 0; j < NZ; j++) {
    for (let i = 0; i < NX; i++) {
      const [x, z] = cellCentre(i, j);
      if (clearance(x, z) < BODY_RADIUS + 0.1) g[j * NX + i] = 1;
    }
  }
  gridCache = g;
  return g;
}

function nearestFreeCell(x: number, z: number, grid: Uint8Array): [number, number] | null {
  const ci = Math.min(NX - 1, Math.max(0, Math.floor(x / CELL)));
  const cj = Math.min(NZ - 1, Math.max(0, Math.floor(z / CELL)));

  for (let r = 0; r < 30; r++) {
    for (let dj = -r; dj <= r; dj++) {
      for (let di = -r; di <= r; di++) {
        if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue;
        const i = ci + di;
        const j = cj + dj;
        if (i >= 0 && j >= 0 && i < NX && j < NZ && !grid[j * NX + i] && segmentClear([x, z], cellCentre(i, j))) return [i, j];
      }
    }
  }
  return null;
}

/** Straight-line visibility at camera-body clearance (for path smoothing). */
function segmentClear(a: [number, number], b: [number, number]) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const steps = Math.max(1, Math.ceil(len / 0.25));
  for (let k = 1; k < steps; k++) {
    const t = k / steps;
    if (clearance(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t) < BODY_RADIUS - 0.005) return false;
  }
  return true;
}

export type FoundPath = { points: Array<[number, number]>; length: number };

export function findPath(from: [number, number], to: [number, number]): FoundPath {
  const direct = Math.hypot(to[0] - from[0], to[1] - from[1]);
  if (segmentClear(from, to)) return { points: [from, to], length: direct };

  const grid = blockedGrid();
  const source = nearestFreeCell(from[0], from[1], grid);
  const target = nearestFreeCell(to[0], to[1], grid);
  if (!source || !target) return { points: [from, from], length: 0 };
  const [si, sj] = source;
  const [ti, tj] = target;
  const start = sj * NX + si;
  const goal = tj * NX + ti;
  const gScore = new Float32Array(NX * NZ).fill(Infinity);
  const came = new Int32Array(NX * NZ).fill(-1);
  const closed = new Uint8Array(NX * NZ);
  const h = (i: number, j: number) => {
    const dx = Math.abs(i - ti) * CELL;
    const dz = Math.abs(j - tj) * CELL;
    return dx + dz + (Math.SQRT2 - 2) * Math.min(dx, dz);
  };
  // binary heap of cell indices keyed by f = g + h
  const heap: number[] = [];
  const fOf = (idx: number) => gScore[idx] + h(idx % NX, Math.floor(idx / NX));
  const push = (idx: number) => {
    heap.push(idx);
    let c = heap.length - 1;
    while (c > 0) {
      const p = (c - 1) >> 1;
      if (fOf(heap[p]) <= fOf(heap[c])) break;
      [heap[p], heap[c]] = [heap[c], heap[p]];
      c = p;
    }
  };
  const pop = () => {
    const top = heap[0];
    const last = heap.pop()!;
    if (heap.length) {
      heap[0] = last;
      let c = 0;
      for (;;) {
        const l = c * 2 + 1;
        const r = l + 1;
        let m = c;
        if (l < heap.length && fOf(heap[l]) < fOf(heap[m])) m = l;
        if (r < heap.length && fOf(heap[r]) < fOf(heap[m])) m = r;
        if (m === c) break;
        [heap[m], heap[c]] = [heap[c], heap[m]];
        c = m;
      }
    }
    return top;
  };
  gScore[start] = 0;
  push(start);
  let found = false;
  while (heap.length) {
    const cur = pop();
    if (cur === goal) { found = true; break; }
    if (closed[cur]) continue;
    closed[cur] = 1;
    const ci = cur % NX;
    const cj = Math.floor(cur / NX);
    for (let dj = -1; dj <= 1; dj++) {
      for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const i = ci + di;
        const j = cj + dj;
        if (i < 0 || j < 0 || i >= NX || j >= NZ) continue;
        const nIdx = j * NX + i;
        if (grid[nIdx] || closed[nIdx]) continue;
        if (di && dj) {
          if (grid[cj * NX + i] || grid[j * NX + ci]) continue;
        }
        const cost = gScore[cur] + Math.hypot(di * CELL, dj * CELL);
        if (cost < gScore[nIdx]) {
          gScore[nIdx] = cost;
          came[nIdx] = cur;
          push(nIdx);
        }
      }
    }
  }
  const raw: Array<[number, number]> = [from];
  if (found) {
    const cells: Array<[number, number]> = [];
    let cur: number = goal;
    while (cur !== -1) {
      cells.push(cellCentre(cur % NX, Math.floor(cur / NX)));
      cur = came[cur];
    }
    cells.reverse();
    for (const c of cells) raw.push(c);
  }
  // Never fall back to a straight flight through a solid wall.
  if (!found) return { points: [from, from], length: 0 };
  raw.push(to);

  // String-pulling: skip ahead wherever a straight line stays clear.
  const points: Array<[number, number]> = [raw[0]];
  let i = 0;
  while (i < raw.length - 1) {
    let j = raw.length - 1;
    while (j > i + 1 && !segmentClear(raw[i], raw[j])) j--;
    points.push(raw[j]);
    i = j;
  }
  let length = 0;
  for (let k = 1; k < points.length; k++) length += Math.hypot(points[k][0] - points[k - 1][0], points[k][1] - points[k - 1][1]);
  return { points, length: Math.max(length, direct) };
}
