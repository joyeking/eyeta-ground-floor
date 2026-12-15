"use client";
import { useMemo } from "react";
import * as THREE from "three";
import {
  ALCOVE_DEPTH, ALCOVE_WIDTH, ALCOVE_X, BALLROOM, BALLROOM_COLUMN_X, BALLROOM_COLUMN_Z,
  BALLROOM_PORTAL_COLUMNS, CORRIDOR, GARDEN, HALL_ARCH_COLUMNS, NICHE_ANGLES,
  PLAN_BOUNDS, PROMENADE, ROTUNDA, S_WALLS, promenadeArc, promenadeOutline, sWallPoints, sWallZ,
} from "@/data/rooms";
import {
  makeDarkMarbleTexture, makeHallInlaidMarbleTexture, makeHerringboneParquetTexture, makeLimestoneTexture,
  makeMicroCementTexture, makeOakTexture, makeSkylightTexture, makeStoneSlabTexture,
} from "@/lib/textures";
import {
  ArchRing, ArchRingZ, ArchSpandrel, ArchSpandrelZ, CLASSICAL_CORNICE, CorniceRun, IonicColumn,
  type CorniceBand,
} from "./Classical";

/*
 * Architecture for the ground floor (feedback pass 4 — reference-driven):
 *  1 Grand Entrance Hall (11.4 m) — deep slate-blue walls, engaged Ionic
 *    colonnade (fluted shaft, volute capital, Attic base), dentilled stone
 *    cornice, pale clerestory band with lunette windows, high pale ceiling
 *    with ribs and three round skylights. Arched alcoves keep their art.
 *  2 Long Gallery Hall (x 30–44.5, z 5.4–14.6, h 6.0) — warm cream
 *    limestone, near-black polished stone floor, coffered ceiling with a row
 *    of downlights, Ionic columns on pedestals framing both arched portals,
 *    upper-wall panelling + string course above 4 m rising into the cornice
 *    and ceiling beams.
 *  3 Oval Promenade (h 5.4) — deep midnight-blue walls, dark polished floor
 *    and ceiling, ONE centred full-height S-curved wall (75.1% of hall
 *    length) with artwork on both faces, warm spotlit art.
 *  4 Domed Rotunda — unchanged warm stone drum, niches and coffered dome.
 *  5 Sculpture garden glimpse to the east.
 */

type Pt = [number, number];
const rad = (deg: number) => (deg * Math.PI) / 180;
const onCircle = (cx: number, cz: number, r: number, deg: number): Pt => [
  cx + r * Math.cos(rad(deg)),
  cz + r * Math.sin(rad(deg)),
];

/** Smaller entablature profile used on the gallery hall walls (0.66 m tall). */
const HALL_CORNICE: CorniceBand[] = [
  { y: 0.0, h: 0.16, d: 0.50 },
  { y: 0.16, h: 0.20, d: 0.42 },
  { y: 0.36, h: 0.12, d: 0.56 },
  { y: 0.48, h: 0.13, d: 0.68 },
  { y: 0.61, h: 0.05, d: 0.58 },
];

/** One straight wall run between two plan points, with dark shadow-gap baseboard. */
function SegWall({ a, b, h, mat, baseMat, thickness = 0.24, yBase = 0, base = true }: {
  a: Pt; b: Pt; h: number; mat: THREE.Material; baseMat: THREE.Material;
  thickness?: number; yBase?: number; base?: boolean;
}) {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const len = Math.hypot(dx, dz);
  if (len < 0.02) return null;
  const angle = -Math.atan2(dz, dx);
  return (
    <group position={[(a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2]} rotation={[0, angle, 0]}>
      <mesh position={[0, yBase + h / 2, 0]} material={mat}>
        <boxGeometry args={[len + thickness * 0.5, h, thickness]} />
      </mesh>
      {base && (
        <mesh position={[0, 0.06, 0]} material={baseMat}>
          <boxGeometry args={[len + thickness * 0.5 + 0.02, 0.12, thickness + 0.03]} />
        </mesh>
      )}
    </group>
  );
}

function WallRun({ pts, h, mat, baseMat, thickness = 0.24 }: {
  pts: Pt[]; h: number; mat: THREE.Material; baseMat: THREE.Material; thickness?: number;
}) {
  return (
    <>
      {pts.slice(1).map((p, i) => (
        <SegWall key={i} a={pts[i]} b={p} h={h} mat={mat} baseMat={baseMat} thickness={thickness} />
      ))}
    </>
  );
}

function makeGlowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.2, "rgba(255,255,255,0.55)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/** Spot fixture hanging from the apex of an arch, aimed down at the work below. */
function ArchLamp({ position, tilt = 0, rodMat, headMat, bulbMat, spriteMat }: {
  position: [number, number, number]; tilt?: number;
  rodMat: THREE.Material; headMat: THREE.Material; bulbMat: THREE.Material; spriteMat: THREE.SpriteMaterial;
}) {
  return (
    <group position={position}>
      <mesh position={[0, -0.025, 0]} material={rodMat}>
        <cylinderGeometry args={[0.085, 0.1, 0.05, 16]} />
      </mesh>
      <mesh position={[0, -0.19, 0]} material={rodMat}>
        <cylinderGeometry args={[0.016, 0.016, 0.28, 8]} />
      </mesh>
      <group position={[0, -0.38, 0]} rotation={[tilt, 0, 0]}>
        <mesh material={headMat}>
          <cylinderGeometry args={[0.05, 0.085, 0.17, 16, 1, true]} />
        </mesh>
        <mesh position={[0, -0.07, 0]} material={bulbMat}>
          <sphereGeometry args={[0.034, 10, 10]} />
        </mesh>
        <sprite position={[0, -0.1, 0]} scale={[0.55, 0.55, 1]} material={spriteMat} />
      </group>
    </group>
  );
}

/** Downlight fixture with a visible warm beam and glow halo. */
function HallDownlight({ x, z, mat, trim, sprite }: { x: number; z: number; mat: THREE.Material; trim: THREE.Material; sprite: THREE.SpriteMaterial }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 6.0 - 0.025, 0]} rotation={[Math.PI / 2, 0, 0]} material={mat}>
        <circleGeometry args={[0.11, 20]} />
      </mesh>
      <mesh position={[0, 6.0 - 0.03, 0]} rotation={[Math.PI / 2, 0, 0]} material={trim}>
        <torusGeometry args={[0.14, 0.03, 8, 20]} />
      </mesh>
      <sprite position={[0, 6.0 - 0.12, 0]} scale={[1.1, 1.1, 1]} material={sprite} />
      {/* visible warm beam cone */}
      <mesh position={[0, 6.0 - 1.35, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[1.1, 2.7, 32, 1, true]} />
        <meshBasicMaterial color="#FFE9C9" transparent opacity={0.055} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
    </group>
  );
}

function FloorRect({ cx, cz, w, d, mat, y = 0 }: {
  cx: number; cz: number; w: number; d: number; mat: THREE.Material; y?: number;
}) {
  return (
    <mesh position={[cx, y, cz]} rotation={[-Math.PI / 2, 0, 0]} material={mat}>
      <planeGeometry args={[w, d]} />
    </mesh>
  );
}

/** Vertical ribbon following a 2D plan polyline (used for the oval perimeter, cove and S-wall). */
function makeRibbonGeometry(pts: Pt[], h: number, yBase = 0, offset = 0) {
  const n = pts.length;
  const pos = new Float32Array(n * 2 * 3);
  const uv = new Float32Array(n * 2 * 2);
  const idx: number[] = [];
  let run = 0;
  let prevX = 0;
  let prevZ = 0;
  for (let i = 0; i < n; i++) {
    const p = pts[i];
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(n - 1, i + 1)];
    let tx = b[0] - a[0];
    let tz = b[1] - a[1];
    const tl = Math.hypot(tx, tz) || 1;
    tx /= tl;
    tz /= tl;
    const nx = tz;
    const nz = -tx;
    const x = p[0] + nx * offset;
    const z = p[1] + nz * offset;
    if (i > 0) run += Math.hypot(p[0] - prevX, p[1] - prevZ);
    prevX = p[0];
    prevZ = p[1];
    const v0 = i * 2;
    pos.set([x, yBase, z], v0 * 3);
    pos.set([x, yBase + h, z], (v0 + 1) * 3);
    uv.set([run, 0, run, h], v0 * 2);
    if (i < n - 1) idx.push(v0, v0 + 1, v0 + 2, v0 + 1, v0 + 3, v0 + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Horizontal filled surface from a closed convex plan outline (floor/ceiling of the oval). */
function makePlanFanGeometry(outline: Pt[]) {
  const n = outline.length;
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  let cx = 0, cz = 0;
  for (const [x, z] of outline) {
    minX = Math.min(minX, x); maxX = Math.max(maxX, x);
    minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z);
    cx += x; cz += z;
  }
  cx /= n; cz /= n;
  const pos: number[] = [cx, 0, cz];
  const uv: number[] = [(cx - minX) / (maxX - minX), (cz - minZ) / (maxZ - minZ)];
  const idx: number[] = [];
  for (let i = 0; i < n; i++) {
    const [x, z] = outline[i];
    pos.push(x, 0, z);
    uv.push((x - minX) / (maxX - minX), (z - minZ) / (maxZ - minZ));
    const a = 1 + i;
    const b = 1 + ((i + 1) % n);
    idx.push(0, a, b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function RibbonWall({ pts, h, mat, yBase = 0, offset = 0, baseMat, thickness = 0, baseHeight = 0.12, twoSided = false }: {
  pts: Pt[]; h: number; mat: THREE.Material; yBase?: number; offset?: number;
  baseMat?: THREE.Material; thickness?: number; baseHeight?: number; twoSided?: boolean;
}) {
  const geos = useMemo(() => {
    if (twoSided && thickness > 0) {
      return [
        makeRibbonGeometry(pts, h, yBase, thickness / 2),
        makeRibbonGeometry(pts, h, yBase, -thickness / 2),
      ];
    }
    return [makeRibbonGeometry(pts, h, yBase, offset)];
  }, [pts, h, yBase, offset, thickness, twoSided]);
  const baseGeos = useMemo(() => {
    if (!baseMat) return [];
    const o = thickness / 2 + 0.03;
    return [makeRibbonGeometry(pts, baseHeight, 0, o), makeRibbonGeometry(pts, baseHeight, 0, -o)];
  }, [pts, baseMat, thickness, baseHeight]);
  return (
    <>
      {geos.map((g, i) => <mesh key={`w${i}`} geometry={g} material={mat} />)}
      {baseMat && baseGeos.map((g, i) => <mesh key={`b${i}`} geometry={g} material={baseMat} />)}
    </>
  );
}

function PlanSurface({ outline, mat, y = 0 }: { outline: Pt[]; mat: THREE.Material; y?: number }) {
  const geo = useMemo(() => makePlanFanGeometry(outline), [outline]);
  return <mesh geometry={geo} material={mat} position={[0, y, 0]} />;
}

/** Ionic portal in the plane x = const: two columns, impost blocks, arch ring and entablature
 *  above the arch so the whole reads as one continuous structural member. */
function ColumnedArchX({ x, zc, colZ, springY, radius, colMat, ringMat, entMat, colRadius = 0.3, colPedestal = 0.9 }: {
  x: number; zc: number; colZ: [number, number]; springY: number; radius: number;
  colMat: THREE.Material; ringMat: THREE.Material; entMat: THREE.Material;
  colRadius?: number; colPedestal?: number;
}) {
  const apex = springY + radius;
  const colH = apex;
  const z0 = Math.min(...colZ);
  const z1 = Math.max(...colZ);
  const span = z1 - z0;
  return (
    <group>
      {colZ.map((z) => (
        <IonicColumn key={z} position={[x, 0, z]} height={colH} radius={colRadius} pedestal={colPedestal} rotY={Math.PI / 2} material={colMat} />
      ))}
      {/* Impost blocks on each capital that the arch springs from. */}
      {colZ.map((z) => (
        <group key={`imp-${z}`}>
          <mesh position={[x, apex - 0.05, z]} material={colMat}><boxGeometry args={[0.5, 0.1, 0.92]} /></mesh>
          <mesh position={[x, apex + 0.06, z + (z < zc ? 0.18 : -0.18)]} material={colMat}><boxGeometry args={[0.58, 0.22, 0.58]} /></mesh>
        </group>
      ))}
      {/* Arch ring and spandrel now in the same plane as the column centerline. */}
      <ArchRing x={x} zc={zc} radius={radius} springY={springY} tube={0.11} mat={ringMat} />
      <ArchRing x={x} zc={zc} radius={radius + 0.18} springY={springY} tube={0.075} mat={ringMat} />
      {/* Entablature carried by the two columns, spanning above the arch. */}
      <mesh position={[x, apex + 0.18, zc]} material={entMat}><boxGeometry args={[0.74, 0.26, span + 0.8]} /></mesh>
      <mesh position={[x, apex + 0.34, zc]} material={entMat}><boxGeometry args={[0.62, 0.18, span + 0.6]} /></mesh>
      <mesh position={[x, apex + 0.48, zc]} material={entMat}><boxGeometry args={[0.86, 0.16, span + 0.9]} /></mesh>
      {/* Keystone where the arch meets the entablature. */}
      <mesh position={[x, apex + 0.06, zc]} material={colMat}><boxGeometry args={[0.52, 0.34, 0.42]} /></mesh>
    </group>
  );
}

/** Decorative keystone + rosette detail above an arched opening. */
function ArchDetailZ({ z, xc, radius, springY, mat }: { z: number; xc: number; radius: number; springY: number; mat: THREE.Material }) {
  return (
    <group position={[xc, springY + radius, z]}>
      <mesh position={[0, 0.12, 0]} material={mat}><boxGeometry args={[0.46, 0.34, 0.14]} /></mesh>
      <mesh position={[0, 0.34, 0.02]} material={mat}><cylinderGeometry args={[0.18, 0.18, 0.06, 16]} /></mesh>
      <mesh position={[-radius * 0.62, 0.18, 0.02]} material={mat}><cylinderGeometry args={[0.1, 0.1, 0.05, 12]} /></mesh>
      <mesh position={[radius * 0.62, 0.18, 0.02]} material={mat}><cylinderGeometry args={[0.1, 0.1, 0.05, 12]} /></mesh>
    </group>
  );
}

/** Semicircular clerestory lunette window sitting on the cornice line. face +1 faces +z. */
function Lunette({ x, y, z, r, face, frame, glass }: {
  x: number; y: number; z: number; r: number; face: 1 | -1; frame: THREE.Material; glass: THREE.Material;
}) {
  const geo = useMemo(() => {
    const s = new THREE.Shape();
    s.absarc(0, 0, r, 0, Math.PI, false);
    s.lineTo(-r, 0);
    return new THREE.ShapeGeometry(s, 24);
  }, [r]);
  return (
    <group position={[x, y, z]} rotation={[0, face === 1 ? 0 : Math.PI, 0]}>
      <mesh geometry={geo} material={glass} position={[0, 0, 0.01]} />
      <mesh position={[0, 0, 0.035]} material={frame}>
        <torusGeometry args={[r, 0.075, 8, 30, Math.PI]} />
      </mesh>
      <mesh position={[0, r * 0.5, 0.035]} material={frame}><boxGeometry args={[0.07, r, 0.06]} /></mesh>
      <mesh position={[-r * 0.46, r * 0.46, 0.035]} material={frame}><boxGeometry args={[0.06, r * 0.92, 0.06]} /></mesh>
      <mesh position={[r * 0.46, r * 0.46, 0.035]} material={frame}><boxGeometry args={[0.06, r * 0.92, 0.06]} /></mesh>
      <mesh position={[0, r * 0.42, 0.035]} material={frame}><boxGeometry args={[r * 1.86, 0.07, 0.06]} /></mesh>
      <mesh position={[0, r * 0.76, 0.035]} material={frame}><boxGeometry args={[r * 1.2, 0.07, 0.06]} /></mesh>
    </group>
  );
}

/** Upper-wall panelling: pilaster strips + framed recessed panels between them. */
function UpperPaneling({ zFace, inward, pilasters, y0, y1, trim, panel }: {
  zFace: number; inward: 1 | -1; pilasters: number[]; y0: number; y1: number;
  trim: THREE.Material; panel: THREE.Material;
}) {
  const zOf = (d: number) => zFace + inward * d;
  const pilH = y1 - y0;
  const bays: Array<[number, number]> = [];
  for (let i = 0; i < pilasters.length - 1; i++) bays.push([pilasters[i], pilasters[i + 1]]);
  const ph = pilH - 0.34;
  const py = y0 + pilH / 2 + 0.02;
  return (
    <group>
      {pilasters.map((x) => (
        <group key={x}>
          <mesh position={[x, y0 + pilH / 2, zOf(0.08)]} material={trim}><boxGeometry args={[0.42, pilH, 0.16]} /></mesh>
          <mesh position={[x, y1 - 0.07, zOf(0.11)]} material={trim}><boxGeometry args={[0.54, 0.14, 0.22]} /></mesh>
          <mesh position={[x, y0 + 0.05, zOf(0.1)]} material={trim}><boxGeometry args={[0.5, 0.1, 0.2]} /></mesh>
        </group>
      ))}
      {bays.map(([a, b]) => {
        const w = b - a - 0.9;
        const cx = (a + b) / 2;
        return (
          <group key={`${a}-${b}`}>
            <mesh position={[cx, py, zOf(0.016)]} material={panel}><boxGeometry args={[w, ph, 0.02]} /></mesh>
            <mesh position={[cx, py + ph / 2 + 0.035, zOf(0.04)]} material={trim}><boxGeometry args={[w + 0.14, 0.07, 0.08]} /></mesh>
            <mesh position={[cx, py - ph / 2 - 0.035, zOf(0.04)]} material={trim}><boxGeometry args={[w + 0.14, 0.07, 0.08]} /></mesh>
            <mesh position={[cx - w / 2 - 0.035, py, zOf(0.04)]} material={trim}><boxGeometry args={[0.07, ph + 0.07, 0.08]} /></mesh>
            <mesh position={[cx + w / 2 + 0.035, py, zOf(0.04)]} material={trim}><boxGeometry args={[0.07, ph + 0.07, 0.08]} /></mesh>
          </group>
        );
      })}
    </group>
  );
}

function BallroomSide({ wallZ, backZ, h, wallMat, innerMat, lowerMat, baseMat }: {
  wallZ: number; backZ: number; h: number;
  wallMat: THREE.Material; innerMat: THREE.Material; lowerMat: THREE.Material; baseMat: THREE.Material;
}) {
  const segs: Array<{ a: Pt; b: Pt; inner: boolean }> = [];
  let prev: Pt = [0, wallZ];
  const push = (p: Pt, inner: boolean) => { segs.push({ a: prev, b: p, inner }); prev = p; };
  for (const cx of ALCOVE_X) {
    const a = cx - ALCOVE_WIDTH / 2;
    const b = cx + ALCOVE_WIDTH / 2;
    push([a, wallZ], false);
    push([a, backZ], true);
    push([b, backZ], true);
    push([b, wallZ], true);
  }
  push([30, wallZ], false);
  return (
    <>
      {segs.map((s, i) => s.inner ? (
        // Recess: alcove colour from floor through the arch curve (top at 4.95 m);
        // the part above the arch reverts to the wall colour up to the wall top.
        <group key={i}>
          <SegWall a={s.a} b={s.b} h={4.95} mat={lowerMat} baseMat={baseMat} />
          <SegWall a={s.a} b={s.b} h={h - 4.95} yBase={4.95} mat={innerMat} baseMat={baseMat} base={false} />
        </group>
      ) : (
        <SegWall key={i} a={s.a} b={s.b} h={h} mat={wallMat} baseMat={baseMat} />
      ))}
    </>
  );
}

/** Circular wall slice of the rotunda (theta mapping: x=cos a, z=sin a). */
function RotundaArc({ from, to, yBase = 0, h, mat }: {
  from: number; to: number; yBase?: number; h: number; mat: THREE.Material;
}) {
  const thetaStart = rad(90 - to);
  const thetaLength = rad(to - from);
  return (
    <mesh position={[ROTUNDA.centre[0], yBase + h / 2, ROTUNDA.centre[1]]} material={mat}>
      <cylinderGeometry args={[ROTUNDA.radius, ROTUNDA.radius, h, 48, 1, true, thetaStart, thetaLength]} />
    </mesh>
  );
}

export function FloorPlan() {
  const mats = useMemo(() => {
    const micro = makeMicroCementTexture();
    const oak = makeOakTexture();
    const marble = makeDarkMarbleTexture();
    const slab = makeStoneSlabTexture();
    const lime = makeLimestoneTexture();
    const tiled = (tex: THREE.Texture, rx: number, ry: number) => {
      const t = tex.clone();
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(rx, ry);
      t.needsUpdate = true;
      return t;
    };
    const std = (opts: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(opts);
    const floor = (tex: THREE.Texture, color = "#CFC9BB", roughness = 0.55, metalness = 0.05) =>
      std({ map: tex, roughness, metalness, color, side: THREE.DoubleSide });
    return {
      // shared stone / metal
      stone: std({ color: "#E3DCCD", roughness: 0.82, metalness: 0.02, side: THREE.DoubleSide }), // Ionic columns, cornices, arch trim
      dark: std({ color: "#2A2927", roughness: 0.85, metalness: 0.1 }),
      woodDark: std({ color: "#4A3A2C", roughness: 0.55, metalness: 0.25 }),
      bronze: std({ color: "#8C6A48", roughness: 0.35, metalness: 0.85, side: THREE.DoubleSide }),
      bulb: new THREE.MeshBasicMaterial({ color: "#FFE9C9", toneMapped: false }),
      glowSprite: new THREE.SpriteMaterial({ map: makeGlowTexture(), color: "#FFD9AE", transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
      hedge: std({ color: "#66755C", roughness: 1, metalness: 0 }),
      lawn: std({ color: "#8A9A76", roughness: 1, metalness: 0 }),
      ground: std({ color: "#877F72", roughness: 1, metalness: 0 }),

      // 1 ballroom — slate-blue walls, pale stone dressings, cool high ceiling
      ballroomWall: std({ color: "#3F4A57", roughness: 0.93, metalness: 0, side: THREE.DoubleSide }),
      ballroomAlcove: std({ color: "#36414E", roughness: 0.95, metalness: 0, side: THREE.DoubleSide }),
      ballroomUpper: std({ color: "#D5DDE1", roughness: 0.9, metalness: 0, side: THREE.DoubleSide }),
      ballroomCeil: std({ color: "#D0D9DE", roughness: 0.95, metalness: 0, side: THREE.DoubleSide }),
      ballroomSkirt: std({ color: "#232A33", roughness: 0.85 }),
      lunette: new THREE.MeshBasicMaterial({ color: "#F1F8FC", toneMapped: false, side: THREE.DoubleSide }),

      // 2 gallery hall — warm cream limestone, dark polished stone, coffered ceiling
      hallWall: std({ map: tiled(lime, 3, 1.5), color: "#FFF7E8", roughness: 0.9, metalness: 0, side: THREE.DoubleSide }),
      hallTrim: std({ color: "#EAE1CE", roughness: 0.84, metalness: 0, side: THREE.DoubleSide }),
      hallCeil: std({ color: "#E6DCC8", roughness: 0.95, metalness: 0, side: THREE.DoubleSide }),
      hallPanel: std({ color: "#CFC2A8", roughness: 0.9, metalness: 0, side: THREE.DoubleSide }),
      hallSkirt: std({ color: "#2A2722", roughness: 0.8 }),
      downlight: new THREE.MeshBasicMaterial({ color: "#FFF1D6", toneMapped: false }),

      // 3 promenade — deep midnight blue gallery
      promWall: std({ color: "#1B3A5E", roughness: 0.94, metalness: 0, side: THREE.DoubleSide }),
      promCeil: std({ color: "#12233A", roughness: 0.96, metalness: 0, side: THREE.DoubleSide }),
      promSkirt: std({ color: "#070D17", roughness: 0.8 }),
      coveDim: new THREE.MeshBasicMaterial({ color: "#FFD9A8", toneMapped: false, transparent: true, opacity: 0.4 }),

      // 4 rotunda — warm stone (unchanged)
      wall: std({ color: "#CCC3B2", roughness: 0.95, metalness: 0, side: THREE.DoubleSide }),
      panel: std({ color: "#D8D0C2", roughness: 0.92, metalness: 0, side: THREE.DoubleSide }),
      trim: std({ color: "#E9DFDB", roughness: 0.9, metalness: 0, side: THREE.DoubleSide }),
      archLower: std({ color: "#AC9E88", roughness: 0.95, metalness: 0, side: THREE.DoubleSide }),
      dome: std({ color: "#D3CBB9", roughness: 0.95, metalness: 0, side: THREE.DoubleSide }),

      // floors
      floorBallroom: floor(tiled(makeHerringboneParquetTexture(), 4, 2), "#FFFFFF", 0.35, 0.02),
      floorAlcove: floor(tiled(makeStoneSlabTexture(), 12, 0.52), "#FFFFFF", 0.42, 0.06),
      floorCorridor: floor(tiled(makeHallInlaidMarbleTexture(), 2.6, 2.6), "#FFFFFF", 0.18, 0.28),
      floorPromenade: floor(tiled(marble, 12, 5), "#C4CEE0", 0.2, 0.3),
      floorRotunda: floor(tiled(micro, 6, 6)),
      floorGarden: floor(tiled(micro, 3, 4)),
      oakStrip: floor(tiled(oak, 10, 1)),

      // luminous elements
      skylight: new THREE.MeshBasicMaterial({ map: makeSkylightTexture(6, 6), color: "#F2F8FB", toneMapped: false }),
      oculus: new THREE.MeshBasicMaterial({ map: makeSkylightTexture(6, 6), color: "#FFF6DE", toneMapped: false }),
      coveStrip: new THREE.MeshBasicMaterial({ color: "#FFE7C4", toneMapped: false }),
    };
  }, []);

  const spandrelGeos = useMemo(() => {
    const mk = (w: number, h: number) => {
      const s = new THREE.Shape();
      s.moveTo(-w, 0);
      s.lineTo(-w, h);
      s.lineTo(w, h);
      s.lineTo(w, 0);
      s.absarc(0, 0, w, 0, Math.PI, false);
      s.closePath();
      return new THREE.ShapeGeometry(s, 24);
    };
    return { alcove: mk(1.8, 4.65), niche: mk(1.65, 1.65) };
  }, []);

  const H = BALLROOM.ceiling; // 11.4
  const CORNICE_Y = 9.0; // top of the Ionic colonnade / underside of the entablature
  const UPPER_Y = 10.04; // top of the entablature — clerestory band springs here
  const hallMinZ = CORRIDOR.min[1];
  const hallMaxZ = CORRIDOR.max[1];
  const hallW = hallMaxZ - hallMinZ;
  const HC = CORRIDOR.ceiling; // 6.0
  const hallFaceS = hallMinZ + 0.12;
  const hallFaceN = hallMaxZ - 0.12;
  const HALL_PILASTERS = [31.0, 34.5, 38.0, 41.5, 44.0];
  const HALL_CORNICE_Y = HC - 0.66;
  const HALL_SPRING = 3.2; // arch springing shared by the ballroom portals and both hall arches
  const [rcx, rcz] = ROTUNDA.centre;
  const xW = PROMENADE.min[0];
  const xE = PROMENADE.max[0];
  const corridorCx = (CORRIDOR.min[0] + CORRIDOR.max[0]) / 2;
  const corridorW = CORRIDOR.max[0] - CORRIDOR.min[0];
  const neckX1 = ROTUNDA.centre[0] - ROTUNDA.radius;
  const neckCx = (xE + neckX1) / 2;
  const neckW = neckX1 - xE;
  const groundCx = (PLAN_BOUNDS.minX + PLAN_BOUNDS.maxX) / 2;
  const groundW = PLAN_BOUNDS.maxX - PLAN_BOUNDS.minX + 80;
  const [gx0, gz0] = GARDEN.min;
  const [gx1, gz1] = GARDEN.max;
  const gcx = (gx0 + gx1) / 2;
  const gcz = (gz0 + gz1) / 2;
  const gw = gx1 - gx0;
  const gd = gz1 - gz0;

  const ovalOutline = useMemo(() => promenadeOutline(0.6), []);
  const ovalTop = useMemo(() => promenadeArc(1, xW, xE, 0.6), [xW, xE]);
  const ovalBottom = useMemo(() => promenadeArc(-1, xW, xE, 0.6), [xW, xE]);
  const coveArcs = useMemo(() => {
    const [cx, cz] = PROMENADE.centre;
    const rx = PROMENADE.rx - 0.36;
    const rz = PROMENADE.rz - 0.36;
    const mk = (from: number, to: number) => {
      const pts: Pt[] = [];
      for (let a = from; a <= to + 0.001; a += 2) {
        pts.push([cx + rx * Math.cos(rad(a)), cz + rz * Math.sin(rad(a))]);
      }
      return pts;
    };
    return [mk(18, 162), mk(198, 342)];
  }, []);
  const sWallRuns = useMemo(() => S_WALLS.map((wall) => ({
    wall,
    pts: sWallPoints(wall, 0.3),
    ends: [0, 1].map((u) => {
      const x = wall.x0 + (wall.x1 - wall.x0) * u;
      const h = 0.05;
      const slope = (sWallZ(wall, x + h) - sWallZ(wall, x - h)) / (2 * h);
      return { x, z: sWallZ(wall, x), rot: -Math.atan2(slope, 1) };
    }),
  })), []);

  const hallDownlights = useMemo(() => {
    const xs: number[] = [];
    for (let i = 0; i < HALL_PILASTERS.length - 1; i++) xs.push((HALL_PILASTERS[i] + HALL_PILASTERS[i + 1]) / 2);
    return xs;
  }, []);

  return (
    <group>
      {/* Outside ground so doorways never open onto the void. */}
      <mesh position={[groundCx, -0.05, 10]} rotation={[-Math.PI / 2, 0, 0]} material={mats.ground}>
        <planeGeometry args={[groundW, 80]} />
      </mesh>

      {/* ============ 1. GRAND ENTRANCE HALL (BALLROOM) ============ */}
      <FloorRect cx={15} cz={10} w={30} d={14} mat={mats.floorBallroom} />
      <FloorRect cx={15} cz={BALLROOM.max[1] + ALCOVE_DEPTH / 2} w={30} d={ALCOVE_DEPTH} mat={mats.floorAlcove} y={0.005} />
      <FloorRect cx={15} cz={BALLROOM.min[1] - ALCOVE_DEPTH / 2} w={30} d={ALCOVE_DEPTH} mat={mats.floorAlcove} y={0.005} />

      {/* Deep slate-blue walls with five arched alcoves per side. */}
      <BallroomSide wallZ={17} backZ={17 + ALCOVE_DEPTH} h={H} wallMat={mats.ballroomWall} innerMat={mats.ballroomWall} lowerMat={mats.ballroomAlcove} baseMat={mats.ballroomSkirt} />
      <BallroomSide wallZ={3} backZ={3 - ALCOVE_DEPTH} h={H} wallMat={mats.ballroomWall} innerMat={mats.ballroomWall} lowerMat={mats.ballroomAlcove} baseMat={mats.ballroomSkirt} />

      {/* End walls: arched west entrance and arched east portal, both 4 m wide (z 8-12). */}
      <WallRun pts={[[0, 3], [0, 8]]} h={H} mat={mats.ballroomWall} baseMat={mats.ballroomSkirt} />
      <WallRun pts={[[0, 12], [0, 17]]} h={H} mat={mats.ballroomWall} baseMat={mats.ballroomSkirt} />
      <WallRun pts={[[30, 3], [30, 8]]} h={H} mat={mats.ballroomWall} baseMat={mats.ballroomSkirt} />
      <WallRun pts={[[30, 12], [30, 17]]} h={H} mat={mats.ballroomWall} baseMat={mats.ballroomSkirt} />
      <ArchSpandrel x={0.13} zc={10} radius={2.0} springY={HALL_SPRING} topY={H} mat={mats.ballroomWall} face={1} />
      <ArchSpandrel x={29.87} zc={10} radius={2.0} springY={HALL_SPRING} topY={H} mat={mats.ballroomWall} face={-1} />
      {([0.55, 29.45] as const).map((x) => (
        <ColumnedArchX
          key={x}
          x={x}
          zc={10}
          colZ={x < 15 ? [7.25, 12.75] as [number, number] : [7.25, 12.75] as [number, number]}
          springY={HALL_SPRING}
          radius={2.0}
          colMat={mats.stone}
          ringMat={mats.stone}
          entMat={mats.stone}
        />
      ))}
      {/* Entrance steps outside the west portal. */}
      <mesh position={[-0.8, 0.02, 10]} material={mats.floorCorridor}><boxGeometry args={[1.6, 0.08, 5.2]} /></mesh>

      {/* Engaged Ionic colonnade: six columns per side wall, floor to entablature (9 m). */}
      {BALLROOM_COLUMN_X.map((x) => BALLROOM_COLUMN_Z.map((z) => (
        <IonicColumn key={`${x}-${z}`} position={[x, 0, z]} height={CORNICE_Y} radius={0.4} material={mats.stone} />
      )))}

      {/* Dentilled stone entablature at 9.0–10.04 m, swept along all four walls. */}
      <CorniceRun a={[0, 3.12]} b={[30, 3.12]} inward={1} y={CORNICE_Y} mat={mats.stone} />
      <CorniceRun a={[0, 16.88]} b={[30, 16.88]} inward={-1} y={CORNICE_Y} mat={mats.stone} />
      <CorniceRun a={[0.12, 3.12]} b={[0.12, 16.88]} inward={-1} y={CORNICE_Y} mat={mats.stone} bands={CLASSICAL_CORNICE} />
      <CorniceRun a={[29.88, 3.12]} b={[29.88, 16.88]} inward={1} y={CORNICE_Y} mat={mats.stone} bands={CLASSICAL_CORNICE} />

      {/* Pale clerestory band above the cornice (10.04 → 11.4 m) on all four walls. */}
      <mesh position={[15, (UPPER_Y + H) / 2, 3.126]} material={mats.ballroomUpper}><planeGeometry args={[30, H - UPPER_Y]} /></mesh>
      <mesh position={[15, (UPPER_Y + H) / 2, 16.874]} rotation={[0, Math.PI, 0]} material={mats.ballroomUpper}><planeGeometry args={[30, H - UPPER_Y]} /></mesh>
      <mesh position={[0.126, (UPPER_Y + H) / 2, 10]} rotation={[0, Math.PI / 2, 0]} material={mats.ballroomUpper}><planeGeometry args={[14, H - UPPER_Y]} /></mesh>
      <mesh position={[29.874, (UPPER_Y + H) / 2, 10]} rotation={[0, -Math.PI / 2, 0]} material={mats.ballroomUpper}><planeGeometry args={[14, H - UPPER_Y]} /></mesh>

      {/* Arched alcoves: spandrel infill, vault soffit, pale stone surround, arch lamp. */}
      {ALCOVE_X.map((x) => (
        <group key={x}>
          {([17, 3] as const).map((wallZ) => {
            const dir = wallZ === 17 ? 1 : -1;
            const faceZ = wallZ - dir * 0.08;
            return (
              <group key={wallZ}>
                <mesh position={[x, 3.15, faceZ]} geometry={spandrelGeos.alcove} material={mats.ballroomWall} />
                <mesh position={[x, 3.15, wallZ + dir * (ALCOVE_DEPTH / 2)]} rotation={[Math.PI / 2, 0, 0]} material={mats.ballroomAlcove}>
                  <cylinderGeometry args={[1.8, 1.8, ALCOVE_DEPTH, 24, 1, true, Math.PI / 2, Math.PI]} />
                </mesh>
                {/* Pale stone archivolt + jambs framing the recess. */}
                <ArchRingZ z={wallZ - dir * 0.1} xc={x} radius={1.88} springY={3.15} tube={0.085} mat={mats.stone} />
                {([-1.88, 1.88] as const).map((ox) => (
                  <group key={ox}>
                    <mesh position={[x + ox, 1.575, wallZ - dir * 0.09]} material={mats.stone}><boxGeometry args={[0.17, 3.15, 0.12]} /></mesh>
                    <mesh position={[x + ox, 3.15, wallZ - dir * 0.11]} material={mats.stone}><boxGeometry args={[0.28, 0.15, 0.18]} /></mesh>
                  </group>
                ))}
                {/* Detail above the arch: keystone + rosettes. */}
                <ArchDetailZ z={wallZ - dir * 0.11} xc={x} radius={1.88} springY={3.15} mat={mats.stone} />
                <ArchLamp position={[x, 4.95, wallZ + dir * (ALCOVE_DEPTH / 2)]} tilt={-dir * 0.13} rodMat={mats.bronze} headMat={mats.bronze} bulbMat={mats.bulb} spriteMat={mats.glowSprite} />
              </group>
            );
          })}
        </group>
      ))}

      {/* Clerestory lunette windows — five per side wall above the cornice. */}
      {ALCOVE_X.map((x) => (
        <group key={`lun-${x}`}>
          <Lunette x={x} y={UPPER_Y + 0.08} z={3.14} r={1.12} face={1} frame={mats.stone} glass={mats.lunette} />
          <Lunette x={x} y={UPPER_Y + 0.08} z={16.86} r={1.12} face={-1} frame={mats.stone} glass={mats.lunette} />
        </group>
      ))}

      {/* High pale ceiling at 11.4 m: transverse ribs and three round skylights. */}
      <mesh position={[15, H, 10]} rotation={[Math.PI / 2, 0, 0]} material={mats.ballroomCeil}>
        <planeGeometry args={[30, 14]} />
      </mesh>
      {[10.5, 19.5].map((x) => (
        <mesh key={x} position={[x, H - 0.24, 10]} material={mats.stone}>
          <boxGeometry args={[0.46, 0.48, 14]} />
        </mesh>
      ))}
      {[5.25, 15, 24.75].map((x) => (
        <group key={`sky-${x}`}>
          <mesh position={[x, H - 0.03, 10]} rotation={[Math.PI / 2, 0, 0]} material={mats.skylight}>
            <circleGeometry args={[1.5, 40]} />
          </mesh>
          <mesh position={[x, H - 0.05, 10]} rotation={[Math.PI / 2, 0, 0]} material={mats.stone}>
            <torusGeometry args={[1.56, 0.075, 8, 48]} />
          </mesh>
        </group>
      ))}
      {[3.32, 16.68].map((z) => (
        <mesh key={z} position={[15, H - 0.1, z]} material={mats.coveStrip}>
          <boxGeometry args={[29.2, 0.07, 0.07]} />
        </mesh>
      ))}
      {[0.34, 29.66].map((x) => (
        <mesh key={x} position={[x, H - 0.1, 10]} material={mats.coveStrip}>
          <boxGeometry args={[0.07, 0.07, 13.2]} />
        </mesh>
      ))}

      {/* ============ 2. LONG GALLERY HALL (14.5 × 9.2 × 6.0 m) ============ */}
      <FloorRect cx={corridorCx} cz={10} w={corridorW} d={hallW} mat={mats.floorCorridor} />
      <WallRun pts={[[CORRIDOR.min[0], hallMaxZ], [CORRIDOR.max[0], hallMaxZ]]} h={HC} mat={mats.hallWall} baseMat={mats.hallSkirt} />
      <WallRun pts={[[CORRIDOR.min[0], hallMinZ], [CORRIDOR.max[0], hallMinZ]]} h={HC} mat={mats.hallWall} baseMat={mats.hallSkirt} />

      {/* Coffered ceiling: transverse beams spring from the upper pilasters, two longitudinal beams. */}
      <mesh position={[corridorCx, HC, 10]} rotation={[Math.PI / 2, 0, 0]} material={mats.hallCeil}>
        <planeGeometry args={[corridorW, hallW]} />
      </mesh>
      {HALL_PILASTERS.map((x) => (
        <mesh key={`beam-${x}`} position={[x, HC - 0.2, 10]} material={mats.hallTrim}>
          <boxGeometry args={[0.34, 0.4, hallW]} />
        </mesh>
      ))}
      {[hallMinZ + hallW / 3, hallMinZ + (2 * hallW) / 3].map((z) => (
        <mesh key={`lbeam-${z}`} position={[corridorCx, HC - 0.15, z]} material={mats.hallTrim}>
          <boxGeometry args={[corridorW, 0.3, 0.3]} />
        </mesh>
      ))}
      {/* Row of recessed downlights along the central coffer strip — now with visible warm beams. */}
      {hallDownlights.map((x) => (
        <HallDownlight key={`dl-${x}`} x={x} z={10} mat={mats.downlight} trim={mats.hallTrim} sprite={mats.glowSprite} />
      ))}

      {/* Wall design above 4 m: string course, pilasters + framed panels, cornice into the ceiling. */}
      {([{ z: hallFaceS, inward: 1 as const }, { z: hallFaceN, inward: -1 as const }]).map(({ z, inward }) => (
        <group key={`upper-${z}`}>
          <mesh position={[corridorCx, 4.03, z + inward * 0.06]} material={mats.hallTrim}>
            <boxGeometry args={[corridorW, 0.14, 0.12]} />
          </mesh>
          <UpperPaneling zFace={z} inward={inward} pilasters={HALL_PILASTERS} y0={4.12} y1={HALL_CORNICE_Y} trim={mats.hallTrim} panel={mats.hallPanel} />
          <CorniceRun
            a={[CORRIDOR.min[0], z]}
            b={[CORRIDOR.max[0], z]}
            inward={inward}
            y={HALL_CORNICE_Y}
            mat={mats.hallTrim}
            bands={HALL_CORNICE}
            dentilSize={[0.08, 0.1, 0.1]}
            spacing={0.22}
          />
        </group>
      ))}

      {/* West arch (hall entrance at x = 30): columns + impost + arch + entablature as one piece. */}
      <mesh position={[30.135, 3.0, 6.7]} material={mats.hallWall}><boxGeometry args={[0.07, HC, 2.6]} /></mesh>
      <mesh position={[30.135, 3.0, 13.3]} material={mats.hallWall}><boxGeometry args={[0.07, HC, 2.6]} /></mesh>
      <mesh position={[30.19, 0.07, 6.7]} material={mats.hallSkirt}><boxGeometry args={[0.05, 0.14, 2.6]} /></mesh>
      <mesh position={[30.19, 0.07, 13.3]} material={mats.hallSkirt}><boxGeometry args={[0.05, 0.14, 2.6]} /></mesh>
      <ArchSpandrel x={30.14} zc={10} radius={2.0} springY={HALL_SPRING} topY={HC} mat={mats.hallWall} face={1} />
      <ColumnedArchX x={30.55} zc={10} colZ={[7.25, 12.75]} springY={HALL_SPRING} radius={2.0} colMat={mats.stone} ringMat={mats.hallTrim} entMat={mats.hallTrim} colPedestal={0.9} />

      {/* East arch (promenade portal at x = 44.5): cream hall face + navy promenade face. */}
      <mesh position={[44.46, 3.0, 6.7]} material={mats.hallWall}><boxGeometry args={[0.08, HC, 2.6]} /></mesh>
      <mesh position={[44.46, 3.0, 13.3]} material={mats.hallWall}><boxGeometry args={[0.08, HC, 2.6]} /></mesh>
      <mesh position={[44.405, 0.07, 6.7]} material={mats.hallSkirt}><boxGeometry args={[0.05, 0.14, 2.6]} /></mesh>
      <mesh position={[44.405, 0.07, 13.3]} material={mats.hallSkirt}><boxGeometry args={[0.05, 0.14, 2.6]} /></mesh>
      <ArchSpandrel x={44.42} zc={10} radius={2.0} springY={HALL_SPRING} topY={HC} mat={mats.hallWall} face={-1} />
      <ArchSpandrel x={44.58} zc={10} radius={2.0} springY={HALL_SPRING} topY={PROMENADE.ceiling} mat={mats.promWall} face={1} />
      <ColumnedArchX x={43.95} zc={10} colZ={[7.25, 12.75]} springY={HALL_SPRING} radius={2.0} colMat={mats.stone} ringMat={mats.hallTrim} entMat={mats.hallTrim} colPedestal={0.9} />

      {/* ============ 3. OVAL EXHIBITION PROMENADE (midnight blue) ============ */}
      <PlanSurface outline={ovalOutline} mat={mats.floorPromenade} y={0.002} />
      <PlanSurface outline={ovalOutline} mat={mats.promCeil} y={PROMENADE.ceiling} />

      {/* Continuous oval perimeter wall (two-sided ribbon, flat-cut at both portals), h 5.4. */}
      <RibbonWall pts={ovalTop} h={PROMENADE.ceiling} mat={mats.promWall} baseMat={mats.promSkirt} thickness={0.26} twoSided />
      <RibbonWall pts={ovalBottom} h={PROMENADE.ceiling} mat={mats.promWall} baseMat={mats.promSkirt} thickness={0.26} twoSided />

      {/* Flat portal wall at xW — promenade face (navy); its hall face is built with the hall's east arch. */}
      <mesh position={[44.54, PROMENADE.ceiling / 2, 6.7]} material={mats.promWall}><boxGeometry args={[0.08, PROMENADE.ceiling, 2.6]} /></mesh>
      <mesh position={[44.54, PROMENADE.ceiling / 2, 13.3]} material={mats.promWall}><boxGeometry args={[0.08, PROMENADE.ceiling, 2.6]} /></mesh>
      <mesh position={[44.6, 0.06, 6.7]} material={mats.promSkirt}><boxGeometry args={[0.05, 0.12, 2.6]} /></mesh>
      <mesh position={[44.6, 0.06, 13.3]} material={mats.promSkirt}><boxGeometry args={[0.05, 0.12, 2.6]} /></mesh>

      {/* Flat end wall at xE with the arched neck portal (z 8-12, apex 5.4). */}
      {([6.7, 13.3] as const).map((z) => (
        <group key={`xE-${z}`}>
          <mesh position={[xE, PROMENADE.ceiling / 2, z]} material={mats.promWall}><boxGeometry args={[0.26, PROMENADE.ceiling, 2.6]} /></mesh>
          <mesh position={[xE - 0.17, 0.06, z]} material={mats.promSkirt}><boxGeometry args={[0.05, 0.12, 2.6]} /></mesh>
        </group>
      ))}
      <ArchSpandrel x={xE - 0.14} zc={10} radius={2.0} springY={PROMENADE.ceiling - 2.0} topY={PROMENADE.ceiling} mat={mats.promWall} face={-1} />
      <ArchSpandrel x={xE + 0.14} zc={10} radius={2.0} springY={PROMENADE.ceiling - 2.0} topY={PROMENADE.ceiling} mat={mats.promWall} face={1} />
      <ArchRing x={xE} zc={10} radius={2.03} springY={PROMENADE.ceiling - 2.0} tube={0.11} mat={mats.stone} />

      {/* Neck into the rotunda: navy walls, floor and ceiling. */}
      <WallRun pts={[[xE, 8], [neckX1, 8]]} h={PROMENADE.ceiling} mat={mats.promWall} baseMat={mats.promSkirt} />
      <WallRun pts={[[xE, 12], [neckX1, 12]]} h={PROMENADE.ceiling} mat={mats.promWall} baseMat={mats.promSkirt} />
      <FloorRect cx={neckCx} cz={10} w={neckW} d={4} mat={mats.floorPromenade} y={0.004} />
      <mesh position={[neckCx, PROMENADE.ceiling, 10]} rotation={[Math.PI / 2, 0, 0]} material={mats.promCeil}>
        <planeGeometry args={[neckW, 4]} />
      </mesh>

      {/* Dim warm ceiling slot following the oval. */}
      {coveArcs.map((pts, i) => (
        <RibbonWall key={i} pts={pts} h={0.06} yBase={PROMENADE.ceiling - 0.16} mat={mats.coveDim} />
      ))}

      {/* ONE centred full-height S-curved wall (32.30 m arc = 75.1% of the 43 m hall),
          real thickness 0.34 m, skirting both faces, art on both faces. */}
      {sWallRuns.map(({ wall, pts, ends }) => (
        <group key={wall.id}>
          <RibbonWall pts={pts} h={wall.height} mat={mats.promWall} baseMat={mats.promSkirt} thickness={wall.thickness} twoSided />
          {ends.map((e, i) => (
            <group key={i} position={[e.x, 0, e.z]} rotation={[0, e.rot, 0]}>
              <mesh position={[0, wall.height / 2, 0]} material={mats.promWall}><boxGeometry args={[0.56, wall.height, wall.thickness + 0.02]} /></mesh>
              <mesh position={[0, 0.07, 0]} material={mats.promSkirt}><boxGeometry args={[0.62, 0.14, wall.thickness + 0.07]} /></mesh>
            </group>
          ))}
        </group>
      ))}

      {/* ============ 4. CIRCULAR DOMED ROTUNDA (unchanged warm stone) ============ */}
      <mesh position={[rcx, 0.01, rcz]} rotation={[-Math.PI / 2, 0, 0]} material={mats.floorRotunda}>
        <circleGeometry args={[ROTUNDA.radius, 48]} />
      </mesh>
      <FloorRect cx={gx0 + 0.6} cz={10} w={1.2} d={4} mat={mats.floorRotunda} y={0.004} />

      <RotundaArc from={13} to={167} h={ROTUNDA.ceiling} mat={mats.wall} />
      <RotundaArc from={193} to={347} h={ROTUNDA.ceiling} mat={mats.wall} />
      <RotundaArc from={167} to={193} yBase={4.4} h={ROTUNDA.ceiling - 4.4} mat={mats.wall} />
      <RotundaArc from={-13} to={13} yBase={4.4} h={ROTUNDA.ceiling - 4.4} mat={mats.wall} />
      <RotundaArc from={13} to={167} h={0.12} mat={mats.dark} />
      <RotundaArc from={193} to={347} h={0.12} mat={mats.dark} />

      <mesh position={[rcx, 7.5, rcz]} rotation={[Math.PI / 2, 0, 0]} material={mats.trim}>
        <torusGeometry args={[8.9, 0.16, 10, 64]} />
      </mesh>
      <mesh position={[rcx, 7.22, rcz]} rotation={[Math.PI / 2, 0, 0]} material={mats.coveStrip}>
        <torusGeometry args={[8.78, 0.055, 8, 64]} />
      </mesh>

      {/* 12 radial fluted pilasters (boxes) with capitals. */}
      {Array.from({ length: 12 }, (_, i) => i * 30 + 15).map((a) => {
        const [x, z] = onCircle(rcx, rcz, 8.68, a);
        return (
          <group key={a} position={[x, 0, z]} rotation={[0, rad(90 - a), 0]}>
            <mesh position={[0, ROTUNDA.ceiling / 2, 0]} material={mats.trim}>
              <boxGeometry args={[0.75, ROTUNDA.ceiling, 0.5]} />
            </mesh>
            <mesh position={[0, 7.0, 0]} material={mats.trim}>
              <boxGeometry args={[1.0, 0.35, 0.64]} />
            </mesh>
          </group>
        );
      })}

      {/* Ten deep arched niches with uplight strips. */}
      {NICHE_ANGLES.map((a) => {
        const [x, z] = onCircle(rcx, rcz, ROTUNDA.radius - 0.18, a);
        const ry = Math.atan2(rcx - x, rcz - z);
        return (
          <group key={a} position={[x, 0, z]} rotation={[0, ry, 0]}>
            <mesh position={[0, 3.05, 0.3]} geometry={spandrelGeos.niche} material={mats.wall} />
            {[-1.65, 1.65].map((ox) => (
              <group key={ox}>
                <mesh position={[ox, 1.525, 0.16]} material={mats.archLower}>
                  <boxGeometry args={[0.18, 3.05, 0.55]} />
                </mesh>
              </group>
            ))}
            <mesh position={[0, 0.06, 0.12]} material={mats.dark}>
              <boxGeometry args={[3.5, 0.12, 0.5]} />
            </mesh>
            <mesh position={[0, 0.2, 0.38]} material={mats.coveStrip}>
              <boxGeometry args={[3.0, 0.05, 0.05]} />
            </mesh>
            <ArchLamp position={[0, 4.7, 0.02]} tilt={-0.06} rodMat={mats.bronze} headMat={mats.bronze} bulbMat={mats.bulb} spriteMat={mats.glowSprite} />
            {a === 300 && (
              <group position={[0, 0, 0.35]}>
                <mesh position={[0, 0.67, 0]} material={mats.panel}><cylinderGeometry args={[0.35, 0.42, 1.1, 20]} /></mesh>
                <mesh position={[0, 1.62, 0]} rotation={[0.4, 0.5, 0.15]} material={mats.bronze}><torusKnotGeometry args={[0.3, 0.11, 64, 10]} /></mesh>
              </group>
            )}
          </group>
        );
      })}

      {/* Portal arches west (from promenade) and east (to garden). */}
      {[180, 0].map((a) => {
        const [x, z] = onCircle(rcx, rcz, ROTUNDA.radius - 0.28, a);
        const ry = Math.atan2(rcx - x, rcz - z);
        return (
          <group key={a} position={[x, 0, z]} rotation={[0, ry, 0]}>
            <mesh position={[0, 2.4, 0]} material={mats.trim}>
              <torusGeometry args={[2.0, 0.14, 8, 28, Math.PI]} />
            </mesh>
            {[-2.0, 2.0].map((ox) => (
              <mesh key={ox} position={[ox, 1.2, 0]} material={mats.trim}>
                <boxGeometry args={[0.3, 2.4, 0.3]} />
              </mesh>
            ))}
          </group>
        );
      })}

      {/* Coffered dome with frosted oculus. */}
      <mesh position={[rcx, 6.82, rcz]} scale={[1, 0.52, 1]} material={mats.dome}>
        <sphereGeometry args={[9.2, 48, 20, 0, Math.PI * 2, 0, 1.38]} />
      </mesh>
      {[8.2, 6.4, 4.6].map((r, i) => (
        <mesh key={r} position={[rcx, 8.75 + i * 1.0, rcz]} rotation={[Math.PI / 2, 0, 0]} material={mats.trim}>
          <torusGeometry args={[r, 0.07, 8, 56]} />
        </mesh>
      ))}
      {Array.from({ length: 12 }, (_, i) => i * 30).map((a) => (
        <group key={a} position={[rcx, 0, rcz]} rotation={[0, rad(-a), 0]}>
          <mesh position={[6.0, 9.65, 0]} rotation={[0, 0, -0.45]} material={mats.trim}>
            <boxGeometry args={[5.8, 0.12, 0.18]} />
          </mesh>
        </group>
      ))}
      <mesh position={[rcx, 11.05, rcz]} rotation={[Math.PI / 2, 0, 0]} material={mats.oculus}>
        <circleGeometry args={[3.05, 40]} />
      </mesh>
      <mesh position={[rcx, 11.05, rcz]} rotation={[Math.PI / 2, 0, 0]} material={mats.trim}>
        <torusGeometry args={[3.05, 0.14, 8, 48]} />
      </mesh>

      {/* Central tiered display plinth with a bronze sculpture. */}
      <group position={[rcx, 0, rcz]}>
        <mesh position={[0, 0.02, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.dark}>
          <torusGeometry args={[2.55, 0.03, 8, 48]} />
        </mesh>
        <mesh position={[0, 0.08, 0]} material={mats.trim}><cylinderGeometry args={[2.4, 2.4, 0.16, 40]} /></mesh>
        <mesh position={[0, 0.25, 0]} material={mats.trim}><cylinderGeometry args={[1.8, 1.8, 0.18, 40]} /></mesh>
        <mesh position={[0, 0.82, 0]} material={mats.panel}><cylinderGeometry args={[0.62, 0.7, 0.96, 24]} /></mesh>
        <mesh position={[0, 1.34, 0]} material={mats.trim}><cylinderGeometry args={[0.8, 0.8, 0.08, 24]} /></mesh>
        <mesh position={[0, 1.95, 0]} rotation={[0.4, 0.6, 0.2]} material={mats.bronze}>
          <torusKnotGeometry args={[0.38, 0.14, 80, 12]} />
        </mesh>
      </group>

      {/* ============ 5. SCULPTURE GARDEN (east glimpse) ============ */}
      <FloorRect cx={gcx} cz={gcz} w={gw} d={gd} mat={mats.floorGarden} y={0.004} />
      <mesh position={[gx0 + 5.5, 0.02, gcz]} rotation={[-Math.PI / 2, 0, 0]} material={mats.lawn}>
        <circleGeometry args={[2.6, 32]} />
      </mesh>
      <mesh position={[gx1, 0.57, gcz]} material={mats.hedge}><boxGeometry args={[0.5, 1.15, gd]} /></mesh>
      <mesh position={[gcx, 0.57, gz1 - 0.25]} material={mats.hedge}><boxGeometry args={[gw, 1.15, 0.5]} /></mesh>
      <mesh position={[gcx, 0.57, gz0 + 0.25]} material={mats.hedge}><boxGeometry args={[gw, 1.15, 0.5]} /></mesh>
      <mesh position={[gx0, 0.57, gz0 + 1.5]} material={mats.hedge}><boxGeometry args={[0.5, 1.15, 3]} /></mesh>
      <mesh position={[gx0, 0.57, gz1 - 1.5]} material={mats.hedge}><boxGeometry args={[0.5, 1.15, 3]} /></mesh>
      {([7.5, 12.5] as const).map((z, i) => (
        <group key={z} position={[gx0 + 3, 0, z]}>
          <mesh position={[0, 0.52, 0]} material={mats.panel}><cylinderGeometry args={[0.42, 0.48, 1.05, 20]} /></mesh>
          {i === 0 ? (
            <mesh position={[0, 1.45, 0]} material={mats.bronze}><sphereGeometry args={[0.34, 20, 16]} /></mesh>
          ) : (
            <mesh position={[0, 1.5, 0]} rotation={[0.3, 0.5, 0.15]} material={mats.bronze}><torusGeometry args={[0.3, 0.11, 12, 24]} /></mesh>
          )}
        </group>
      ))}
    </group>
  );
}
