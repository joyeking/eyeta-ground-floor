"use client";
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";

/*
 * Classical vocabulary for the ground floor:
 *  - IonicColumn: square plinth (+ optional pedestal), Attic base (torus /
 *    scotia / torus), fluted tapering shaft with slight entasis, astragal,
 *    echinus, paired volute scrolls with eyes, canalis and abacus.
 *  - CorniceRun: stepped entablature profile (architrave, frieze, dentil
 *    bed, corona, cyma) swept along a straight wall face, with instanced
 *    dentil blocks.
 *  - ArchSpandrel / ArchRing: wall infill above a semicircular arch opening
 *    and its moulded archivolt ring.
 *  - InstancedBoxes: unit-box batch used for dentils, mullions, beams.
 */

export type Pt = [number, number];

/** Unit-box instanced batch (scaled/rotated per item). */
export function InstancedBoxes({ items, mat }: {
  items: Array<{ pos: [number, number, number]; size: [number, number, number]; rotY?: number }>;
  mat: THREE.Material;
}) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const o = new THREE.Object3D();
    items.forEach((it, i) => {
      o.position.set(it.pos[0], it.pos[1], it.pos[2]);
      o.rotation.set(0, it.rotY ?? 0, 0);
      o.scale.set(it.size[0], it.size[1], it.size[2]);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [items]);
  if (!items.length) return null;
  return <instancedMesh ref={ref} args={[geo, mat, items.length]} frustumCulled={false} />;
}

/** Round fluted shaft with taper and a touch of entasis. Origin at the shaft foot. */
function makeFlutedShaftGeometry(rBottom: number, rTop: number, h: number, flutes = 20, segsPerFlute = 5, depth = 0.085) {
  const cols = flutes * segsPerFlute;
  const rows = 8;
  const pos: number[] = [];
  const idx: number[] = [];
  for (let j = 0; j <= rows; j++) {
    const t = j / rows;
    const r = (rBottom + (rTop - rBottom) * t) * (1 + 0.02 * Math.sin(Math.PI * Math.min(1, t * 1.3)));
    for (let i = 0; i <= cols; i++) {
      const a = (i / cols) * Math.PI * 2;
      const groove = Math.pow(0.5 + 0.5 * Math.cos(a * flutes), 1.6);
      const rr = r * (1 - depth * groove);
      pos.push(Math.cos(a) * rr, t * h, Math.sin(a) * rr);
    }
  }
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const a = j * (cols + 1) + i;
      const b = a + cols + 1;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Spiral volute scroll lying in the XY plane (tube axis along Z). */
function makeVoluteGeometry(outerR: number, tubeR: number, turns: number, mirror: 1 | -1) {
  const pts: THREE.Vector3[] = [];
  const steps = 64;
  const total = turns * Math.PI * 2;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = t * total;
    const r = outerR * (1 - 0.84 * t);
    pts.push(new THREE.Vector3(mirror * Math.cos(a) * r, Math.sin(a) * r, 0));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.TubeGeometry(curve, 72, tubeR, 8, false);
}

/** Lathe from a (radius, y) profile in units of the shaft radius. */
function makeLathe(profile: Array<[number, number]>, r: number) {
  const pts = profile.map(([pr, py]) => new THREE.Vector2(pr * r, py * r));
  return new THREE.LatheGeometry(pts, 32);
}

const BASE_PROFILE: Array<[number, number]> = [
  [1.36, 0], [1.45, 0.10], [1.43, 0.19], [1.27, 0.26], [1.14, 0.34],
  [1.18, 0.44], [1.30, 0.52], [1.30, 0.59], [1.18, 0.65], [1.02, 0.66],
];
const ECHINUS_PROFILE: Array<[number, number]> = [
  [0.86, 0], [0.90, 0.10], [1.00, 0.22], [1.09, 0.34], [1.15, 0.45],
];

/**
 * Ionic column. `position` is the floor point under the column axis; `height`
 * is the total height from the floor (or pedestal foot) to the abacus top.
 * Volutes lie in the local X-Y plane, so viewers on local ±Z see the scrolls.
 */
export function IonicColumn({ position, height, radius, rotY = 0, material, pedestal = 0 }: {
  position: [number, number, number];
  height: number;
  radius: number;
  rotY?: number;
  material: THREE.Material;
  pedestal?: number;
}) {
  const r = radius;
  const plinthH = 1.0 * r;
  const plinthW = 3.0 * r;
  const baseH = 0.66 * r;
  const capH = 1.62 * r;
  const shaftH = Math.max(0.5, height - pedestal - plinthH - baseH - capH);
  const y0 = pedestal;
  const baseY = y0 + plinthH;
  const shaftY = baseY + baseH;
  const capY = shaftY + shaftH;

  const geos = useMemo(() => ({
    shaft: makeFlutedShaftGeometry(r, r * 0.86, shaftH),
    base: makeLathe(BASE_PROFILE, r),
    echinus: makeLathe(ECHINUS_PROFILE, r),
    voluteR: makeVoluteGeometry(0.46 * r, 0.16 * r, 1.85, 1),
    voluteL: makeVoluteGeometry(0.46 * r, 0.16 * r, 1.85, -1),
  }), [r, shaftH]);

  const voluteX = 1.06 * r;
  const voluteY = capY + 0.92 * r;

  return (
    <group position={position} rotation={[0, rotY, 0]}>
      {pedestal > 0 && (
        <>
          <mesh position={[0, 0.08, 0]} material={material}><boxGeometry args={[3.9 * r, 0.16, 3.9 * r]} /></mesh>
          <mesh position={[0, 0.16 + (pedestal - 0.28) / 2, 0]} material={material}><boxGeometry args={[3.45 * r, pedestal - 0.28, 3.45 * r]} /></mesh>
          <mesh position={[0, pedestal - 0.06, 0]} material={material}><boxGeometry args={[3.85 * r, 0.12, 3.85 * r]} /></mesh>
        </>
      )}
      {/* Plinth */}
      <mesh position={[0, y0 + plinthH * 0.31, 0]} material={material}><boxGeometry args={[plinthW, plinthH * 0.62, plinthW]} /></mesh>
      <mesh position={[0, y0 + plinthH * 0.81, 0]} material={material}><boxGeometry args={[plinthW * 0.94, plinthH * 0.38, plinthW * 0.94]} /></mesh>
      {/* Attic base */}
      <mesh position={[0, baseY, 0]} geometry={geos.base} material={material} />
      {/* Fluted shaft */}
      <mesh position={[0, shaftY, 0]} geometry={geos.shaft} material={material} />
      {/* Astragal + echinus */}
      <mesh position={[0, capY + 0.06 * r, 0]} rotation={[Math.PI / 2, 0, 0]} material={material}>
        <torusGeometry args={[0.9 * r, 0.065 * r, 8, 28]} />
      </mesh>
      <mesh position={[0, capY + 0.1 * r, 0]} geometry={geos.echinus} material={material} />
      {/* Volutes with eyes, canalis and abacus */}
      <mesh position={[-voluteX, voluteY, 0]} geometry={geos.voluteL} material={material} />
      <mesh position={[voluteX, voluteY, 0]} geometry={geos.voluteR} material={material} />
      <mesh position={[-voluteX, voluteY, 0]} material={material}><sphereGeometry args={[0.15 * r, 14, 12]} /></mesh>
      <mesh position={[voluteX, voluteY, 0]} material={material}><sphereGeometry args={[0.15 * r, 14, 12]} /></mesh>
      <mesh position={[0, capY + 1.12 * r, 0]} material={material}><boxGeometry args={[2.12 * r, 0.26 * r, 0.44 * r]} /></mesh>
      <mesh position={[0, capY + capH - 0.3 * r, 0]} material={material}><boxGeometry args={[3.0 * r, 0.09 * r, 2.05 * r]} /></mesh>
      <mesh position={[0, capY + capH - 0.13 * r, 0]} material={material}><boxGeometry args={[3.4 * r, 0.26 * r, 2.4 * r]} /></mesh>
    </group>
  );
}

export type CorniceBand = { y: number; h: number; d: number };

/** Stepped entablature: architrave, frieze, dentil bed, corona, cyma (metres, relative to run base y). */
export const CLASSICAL_CORNICE: CorniceBand[] = [
  { y: 0.0, h: 0.24, d: 0.78 },
  { y: 0.24, h: 0.34, d: 0.66 },
  { y: 0.58, h: 0.18, d: 0.86 },
  { y: 0.76, h: 0.20, d: 1.02 },
  { y: 0.96, h: 0.08, d: 0.90 },
];

/**
 * Sweeps a cornice profile along a straight wall face a→b (plan coords).
 * `inward` is the local-Z sign of the room side after the run rotation
 * (pass +1 for a run along +x on a south wall, -1 on a north wall, etc.).
 */
export function CorniceRun({ a, b, inward, y, mat, dentils = true, dentilSize = [0.13, 0.15, 0.15] as [number, number, number], spacing = 0.34, bands = CLASSICAL_CORNICE }: {
  a: Pt;
  b: Pt;
  inward: 1 | -1;
  y: number;
  mat: THREE.Material;
  dentils?: boolean;
  dentilSize?: [number, number, number];
  spacing?: number;
  bands?: CorniceBand[];
}) {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const len = Math.hypot(dx, dz);
  if (len < 0.05) return null;
  const angle = -Math.atan2(dz, dx);
  const bed = bands[2];
  const items: Array<{ pos: [number, number, number]; size: [number, number, number] }> = [];
  if (dentils) {
    const n = Math.floor(len / spacing);
    for (let i = 0; i < n; i++) {
      items.push({
        pos: [-len / 2 + spacing * (i + 0.5), y + bed.y + bed.h / 2, inward * (bed.d + dentilSize[2] / 2)],
        size: dentilSize,
      });
    }
  }
  return (
    <group position={[(a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2]} rotation={[0, angle, 0]}>
      {bands.map((band, i) => (
        <mesh key={i} position={[0, y + band.y + band.h / 2, inward * (band.d / 2)]} material={mat}>
          <boxGeometry args={[len, band.h, band.d]} />
        </mesh>
      ))}
      <InstancedBoxes items={items} mat={mat} />
    </group>
  );
}

/** Wall infill above a semicircular arch opening, in the plane x = const. `face` +1 faces +x. */
export function ArchSpandrel({ x, zc, radius, springY, topY, mat, face = 1 }: {
  x: number; zc: number; radius: number; springY: number; topY: number; mat: THREE.Material; face?: 1 | -1;
}) {
  const geo = useMemo(() => {
    const h = Math.max(radius + 0.01, topY - springY);
    const s = new THREE.Shape();
    s.moveTo(-radius, 0);
    s.lineTo(-radius, h);
    s.lineTo(radius, h);
    s.lineTo(radius, 0);
    s.absarc(0, 0, radius, 0, Math.PI, false);
    s.closePath();
    return new THREE.ShapeGeometry(s, 28);
  }, [radius, springY, topY]);
  return <mesh geometry={geo} material={mat} position={[x, springY, zc]} rotation={[0, (face * Math.PI) / 2, 0]} />;
}

/** Semicircular archivolt ring in the plane x = const (arch opening in a wall running along z). */
export function ArchRing({ x, zc, radius, springY, tube = 0.11, mat }: {
  x: number; zc: number; radius: number; springY: number; tube?: number; mat: THREE.Material;
}) {
  return (
    <group position={[x, springY, zc]} rotation={[0, Math.PI / 2, 0]}>
      <mesh material={mat}>
        <torusGeometry args={[radius, tube, 10, 40, Math.PI]} />
      </mesh>
    </group>
  );
}

/** Semicircular archivolt ring in the plane z = const (arch opening in a wall running along x). */
export function ArchRingZ({ z, xc, radius, springY, tube = 0.09, mat }: {
  z: number; xc: number; radius: number; springY: number; tube?: number; mat: THREE.Material;
}) {
  return (
    <mesh position={[xc, springY, z]} material={mat}>
      <torusGeometry args={[radius, tube, 10, 40, Math.PI]} />
    </mesh>
  );
}

/** Wall infill above a semicircular arch opening in a wall running along x (plane z = const). `face` +1 faces +z. */
export function ArchSpandrelZ({ z, xc, radius, springY, topY, mat, face = 1 }: {
  z: number; xc: number; radius: number; springY: number; topY: number; mat: THREE.Material; face?: 1 | -1;
}) {
  const geo = useMemo(() => {
    const h = Math.max(radius + 0.01, topY - springY);
    const s = new THREE.Shape();
    s.moveTo(-radius, 0);
    s.lineTo(-radius, h);
    s.lineTo(radius, h);
    s.lineTo(radius, 0);
    s.absarc(0, 0, radius, 0, Math.PI, false);
    s.closePath();
    return new THREE.ShapeGeometry(s, 28);
  }, [radius, springY, topY]);
  return (
    <mesh
      geometry={geo}
      material={mat}
      position={[xc, springY, z]}
      rotation={[0, face === 1 ? 0 : Math.PI, 0]}
    />
  );
}

/* ------------------------------------------------------------------ */
/* Geometry batching helpers (used by the ballroom architecture)        */
/* ------------------------------------------------------------------ */

export type GeoPart = {
  geo: THREE.BufferGeometry;
  pos?: [number, number, number];
  rot?: [number, number, number];
  scale?: number | [number, number, number];
};

/** Concatenate geometries into one non-indexed BufferGeometry (position / normal / uv). */
export function mergeGeometries(geoms: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const src = geoms.map((g) => {
    const c = g.index ? g.toNonIndexed() : g;
    if (!c.getAttribute("normal")) c.computeVertexNormals();
    return c;
  });
  let total = 0;
  for (const g of src) total += g.getAttribute("position").count;
  const pos = new Float32Array(total * 3);
  const nor = new Float32Array(total * 3);
  const uv = new Float32Array(total * 2);
  let o = 0;
  for (const g of src) {
    const p = g.getAttribute("position");
    const n = g.getAttribute("normal");
    const u = g.getAttribute("uv");
    const count = p.count;
    for (let i = 0; i < count; i++) {
      pos[(o + i) * 3] = p.getX(i);
      pos[(o + i) * 3 + 1] = p.getY(i);
      pos[(o + i) * 3 + 2] = p.getZ(i);
      nor[(o + i) * 3] = n.getX(i);
      nor[(o + i) * 3 + 1] = n.getY(i);
      nor[(o + i) * 3 + 2] = n.getZ(i);
      if (u) {
        uv[(o + i) * 2] = u.getX(i);
        uv[(o + i) * 2 + 1] = u.getY(i);
      }
    }
    o += count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  out.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  out.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  out.computeBoundingSphere();
  return out;
}

/** Simple box geometry part for mergeParts. */
export function boxPart(w: number, h: number, d: number, pos: [number, number, number], rot?: [number, number, number]): GeoPart {
  return { geo: new THREE.BoxGeometry(w, h, d), pos, rot };
}

/** Merge a list of transformed parts into a single geometry. */
export function mergeParts(parts: GeoPart[]): THREE.BufferGeometry {
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const v = new THREE.Vector3();
  const s = new THREE.Vector3();
  const geos = parts.map((p) => {
    const c = p.geo.index ? p.geo.toNonIndexed() : p.geo.clone();
    const pos = p.pos ?? [0, 0, 0];
    const rot = p.rot ?? [0, 0, 0];
    const sc = p.scale ?? 1;
    const sv: [number, number, number] = typeof sc === "number" ? [sc, sc, sc] : sc;
    e.set(rot[0], rot[1], rot[2]);
    q.setFromEuler(e);
    m.compose(v.set(pos[0], pos[1], pos[2]), q, s.set(sv[0], sv[1], sv[2]));
    c.applyMatrix4(m);
    return c;
  });
  return mergeGeometries(geos);
}

/** Instanced batch for an arbitrary shared geometry (rosettes, bespoke ornaments). */
export function InstancedGeometry({ geo, mat, items }: {
  geo: THREE.BufferGeometry;
  mat: THREE.Material;
  items: Array<{ pos: [number, number, number]; rot?: [number, number, number]; scale?: number | [number, number, number] }>;
}) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const o = new THREE.Object3D();
    items.forEach((it, i) => {
      o.position.set(it.pos[0], it.pos[1], it.pos[2]);
      const r = it.rot ?? [0, 0, 0];
      o.rotation.set(r[0], r[1], r[2]);
      const sc = it.scale ?? 1;
      if (typeof sc === "number") o.scale.setScalar(sc);
      else o.scale.set(sc[0], sc[1], sc[2]);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [items]);
  if (!items.length) return null;
  return <instancedMesh ref={ref} args={[geo, mat, items.length]} frustumCulled={false} />;
}

/* ------------------------------------------------------------------ */
/* Carved rosette (unit radius, lies in XY plane, facing +Z)           */
/* ------------------------------------------------------------------ */

let rosetteGeo: THREE.BufferGeometry | null = null;

export function makeRosetteGeometry(): THREE.BufferGeometry {
  if (rosetteGeo) return rosetteGeo;
  const parts: GeoPart[] = [];
  const petal = new THREE.SphereGeometry(0.5, 8, 6);
  // outer ring of 12 petals
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    parts.push({
      geo: petal,
      pos: [Math.cos(a) * 0.56, Math.sin(a) * 0.56, 0.09],
      rot: [0, 0, a - Math.PI / 2],
      scale: [0.27, 0.5, 0.15],
    });
  }
  // inner ring of 8 shorter petals, offset half a step
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
    parts.push({
      geo: petal,
      pos: [Math.cos(a) * 0.42, Math.sin(a) * 0.42, 0.17],
      rot: [0, 0, a - Math.PI / 2],
      scale: [0.25, 0.4, 0.17],
    });
  }
  // boss and centre button
  parts.push({ geo: new THREE.SphereGeometry(0.3, 14, 10), pos: [0, 0, 0.08], scale: [1, 1, 0.55] });
  parts.push({ geo: new THREE.SphereGeometry(0.14, 12, 8), pos: [0, 0, 0.26], scale: [1, 1, 0.8] });
  // rim and inner fillet rings
  parts.push({ geo: new THREE.TorusGeometry(0.95, 0.055, 6, 28), pos: [0, 0, 0.02] });
  parts.push({ geo: new THREE.TorusGeometry(0.44, 0.035, 6, 20), pos: [0, 0, 0.2] });
  rosetteGeo = mergeParts(parts);
  return rosetteGeo;
}

/* ------------------------------------------------------------------ */
/* Corinthian column                                                    */
/* ------------------------------------------------------------------ */

/** Curved, lobed acanthus leaf blade: X = width, Y = height, Z = outward curl. */
function makeAcanthusLeafGeometry(h = 1, w = 0.62, curl = 0.34, cup = 0.2) {
  const rows = 8;
  const cols = 5;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= rows; i++) {
    const u = i / rows;
    const width = (0.3 + 0.7 * Math.sin(Math.PI * Math.pow(u, 0.9))) * (0.8 + 0.2 * Math.cos(u * Math.PI * 4));
    for (let j = 0; j <= cols; j++) {
      const v = j / cols;
      const vv = (v - 0.5) * 2;
      const x = vv * 0.5 * w * width;
      const y = u * h;
      const z = curl * Math.pow(u, 2.2) - cup * vv * vv * width + 0.015;
      pos.push(x, y, z);
      uv.push(v, u);
    }
  }
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      const a = i * (cols + 1) + j;
      const b = a + 1;
      const c = a + (cols + 1);
      const d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

type CorinthianParts = {
  pedestal?: THREE.BufferGeometry;
  plinth: THREE.BufferGeometry;
  base: THREE.BufferGeometry;
  shaft: THREE.BufferGeometry;
  capital: THREE.BufferGeometry;
};
const corinthianCache = new Map<string, CorinthianParts>();

const CORINTHIAN_BELL: Array<[number, number]> = [
  [0.84, 0], [0.88, 0.3], [0.95, 0.72], [1.04, 1.12], [1.13, 1.48], [1.21, 1.76], [1.28, 1.98], [1.34, 2.05],
];

function makeCorinthianParts(radius: number, height: number, pedestal: number): CorinthianParts {
  const key = radius.toFixed(3) + "|" + height.toFixed(3) + "|" + pedestal.toFixed(3);
  const cached = corinthianCache.get(key);
  if (cached) return cached;
  const r = radius;
  const plinthH = 0.9 * r;
  const baseH = 0.66 * r;
  const capH = 2.7 * r;
  const y0 = pedestal;
  const shaftH = Math.max(0.5, height - y0 - plinthH - baseH - capH);
  const shaftY = y0 + plinthH + baseH;
  const capY = shaftY + shaftH;

  // --- square pedestal (optional) ---
  let pedGeo: THREE.BufferGeometry | undefined;
  if (pedestal > 0.05) {
    const pedParts: GeoPart[] = [
      boxPart(3.5 * r, 0.14, 3.5 * r, [0, 0.07, 0]),
      boxPart(3.12 * r, Math.max(0.1, pedestal - 0.27), 3.12 * r, [0, 0.14 + (pedestal - 0.27) / 2, 0]),
      boxPart(3.42 * r, 0.13, 3.42 * r, [0, pedestal - 0.065, 0]),
      boxPart(3.26 * r, 0.05, 3.26 * r, [0, pedestal - 0.15, 0]),
    ];
    pedGeo = mergeParts(pedParts);
  }

  // --- attic plinth on the pedestal ---
  const plinthGeo = mergeParts([
    boxPart(2.95 * r, plinthH * 0.62, 2.95 * r, [0, y0 + plinthH * 0.31, 0]),
    boxPart(2.78 * r, plinthH * 0.38, 2.78 * r, [0, y0 + plinthH * 0.81, 0]),
  ]);

  // --- attic base (torus / scotia / torus) ---
  const baseGeo = makeLathe(BASE_PROFILE, r).clone();
  baseGeo.translate(0, y0 + plinthH, 0);

  // --- fluted shaft with entasis ---
  const shaftGeo = makeFlutedShaftGeometry(r * 0.985, r * 0.84, shaftH, 24, 4, 0.105);
  shaftGeo.translate(0, shaftY, 0);

  // --- Corinthian capital: bell, two tiers of acanthus leaves, corner volutes, stepped abacus ---
  const bell = new THREE.LatheGeometry(CORINTHIAN_BELL.map(([pr, py]) => new THREE.Vector2(pr * r, py * r)), 24);
  const capParts: GeoPart[] = [
    { geo: bell, pos: [0, capY, 0] },
    { geo: new THREE.TorusGeometry(0.86 * r, 0.045 * r, 6, 20), pos: [0, capY + 0.02 * r, 0], rot: [Math.PI / 2, 0, 0] },
    boxPart(3.0 * r, 0.22 * r, 3.0 * r, [0, capY + 2.16 * r, 0]),
    boxPart(3.18 * r, 0.2 * r, 3.18 * r, [0, capY + 2.37 * r, 0]),
    boxPart(3.34 * r, 0.23 * r, 3.34 * r, [0, capY + 2.585 * r, 0]),
  ];
  const leafLower = makeAcanthusLeafGeometry(1.0, 0.64, 0.3, 0.2);
  const leafUpper = makeAcanthusLeafGeometry(1.42, 0.72, 0.36, 0.2);
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    capParts.push({
      geo: leafLower,
      pos: [Math.cos(a) * 0.86 * r, capY + 0.06 * r, Math.sin(a) * 0.86 * r],
      rot: [0, Math.PI / 2 - a, 0],
      scale: r,
    });
    const b = a + Math.PI / 8;
    capParts.push({
      geo: leafUpper,
      pos: [Math.cos(b) * 0.82 * r, capY + 0.6 * r, Math.sin(b) * 0.82 * r],
      rot: [0, Math.PI / 2 - b, 0],
      scale: r,
    });
  }
  // corner volutes just under the abacus
  const volute = new THREE.TorusGeometry(0.22 * r, 0.085 * r, 6, 14);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const ry = Math.atan2(sx, sz);
      capParts.push({ geo: volute, pos: [sx * 1.36 * r, capY + 1.98 * r, sz * 1.36 * r], rot: [0, ry, 0] });
      capParts.push({ geo: new THREE.SphereGeometry(0.12 * r, 8, 6), pos: [sx * 1.46 * r, capY + 1.98 * r, sz * 1.46 * r] });
    }
  }
  const capitalGeo = mergeParts(capParts);

  const parts: CorinthianParts = { pedestal: pedGeo, plinth: plinthGeo, base: baseGeo, shaft: shaftGeo, capital: capitalGeo };
  corinthianCache.set(key, parts);
  return parts;
}

/**
 * Giant-order fluted Corinthian column. position is the floor point under
 * the column axis; height is the total height from the floor (pedestal
 * foot) to the top of the abacus.
 */
export function CorinthianColumn({ position, height, radius, rotY = 0, material, pedestal = 0 }: {
  position: [number, number, number];
  height: number;
  radius: number;
  rotY?: number;
  material: THREE.Material;
  pedestal?: number;
}) {
  const parts = makeCorinthianParts(radius, height, pedestal);
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      {parts.pedestal && <mesh geometry={parts.pedestal} material={material} />}
      <mesh geometry={parts.plinth} material={material} />
      <mesh geometry={parts.base} material={material} />
      <mesh geometry={parts.shaft} material={material} />
      <mesh geometry={parts.capital} material={material} />
    </group>
  );
}

