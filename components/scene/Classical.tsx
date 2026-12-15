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
