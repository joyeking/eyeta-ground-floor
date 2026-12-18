"use client";
import { ovalLightMap } from "@/lib/ovalLightMap";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import {
  CORRIDOR, GARDEN,
  PLAN_BOUNDS, PROMENADE, ROTUNDA, S_WALLS, promenadeArc, promenadeOutline, sWallPoints, sWallZ,
} from "@/data/rooms";
import {
  makeDarkMarbleTexture, makeHallInlaidMarbleTexture, makeLimestoneTexture,
  makeMicroCementTexture,
} from "@/lib/textures";
import {
  ArchRing, ArchSpandrel, CorniceRun, IonicColumn,
  type CorniceBand,
} from "./Classical";
import { AISLE_LIGHTS } from "@/lib/lighting";
import { Contact } from "./Contact";
import { GardenCourt } from "./GardenCourt";
import { Rotunda } from "./Rotunda";
import { Sculpture } from "./Sculpture";
import { Ballroom } from "./Ballroom";

type Pt = [number, number];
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

/** Recessed downlight fixture with a soft glow halo. Its light is a real spotlight in LightingRig. */
function HallDownlight({ x, z, mat, trim, sprite }: { x: number; z: number; mat: THREE.Material; trim: THREE.Material; sprite: THREE.SpriteMaterial }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 6.0 - 0.025, 0]} rotation={[Math.PI / 2, 0, 0]} material={mat}>
        <circleGeometry args={[0.11, 20]} />
      </mesh>
      <mesh position={[0, 6.0 - 0.03, 0]} rotation={[Math.PI / 2, 0, 0]} material={trim}>
        <torusGeometry args={[0.14, 0.03, 8, 20]} />
      </mesh>
      <sprite position={[0, 6.0 - 0.12, 0]} scale={[0.8, 0.8, 1]} material={sprite} />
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
    idx.push(0, b, a);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function RibbonWall({ pts, mat, baseMat, thickness, partition = false }: {
  pts: Pt[]; mat: THREE.MeshStandardMaterial; baseMat: THREE.Material; thickness: number; partition?: boolean;
}) {
  const faces = useMemo(() => [1, -1].map(side => {
    const geo = makeRibbonGeometry(pts, PROMENADE.ceiling, 0, -side * thickness / 2);
    const base = makeRibbonGeometry(pts, 0.12, 0, -side * (thickness / 2 + 0.03));
    const surface = mat.clone();
    surface.lightMap = ovalLightMap(geo, partition, side);
    surface.lightMapIntensity = 5.5;
    return { geo, base, surface };
  }), [pts, thickness, mat, partition]);
  useEffect(() => () => faces.forEach(f => f.surface.lightMap?.dispose()), [faces]);

  return faces.map(({ geo, base, surface }, i) => (
    <group key={i}>
      <mesh geometry={geo} material={surface} userData={{ noCastShadow: true }} />
      <mesh geometry={base} material={baseMat} userData={{ noCastShadow: true }} />
    </group>
  ));
}

function PlanSurface({ outline, mat, y = 0 }: { outline: Pt[]; mat: THREE.Material; y?: number }) {
  const geo = useMemo(() => makePlanFanGeometry(outline), [outline]);
  return <mesh geometry={geo} material={mat} position={[0, y, 0]} />;
}

/** Ionic portal in the plane x = const: two columns, impost blocks, arch ring and entablature
 *  above the arch so the whole reads as one continuous structural member. */
function ColumnedArchX({ x, zc, colZ, springY, radius, colMat, ringMat, entMat, colRadius = 0.21, colPedestal = 0.9 }: {
  x: number; zc: number; colZ: [number, number]; springY: number; radius: number;
  colMat: THREE.Material; ringMat: THREE.Material; entMat: THREE.Material;
  colRadius?: number; colPedestal?: number;
}) {
  const apex = springY + radius;
  const colH = springY - 0.18;
  const span = Math.abs(colZ[1] - colZ[0]);
  const surround = useMemo(() => {
    const profile = new THREE.Shape();
    profile.absarc(0, 0, radius, 0, Math.PI, false);
    profile.absarc(0, 0, radius + 0.36, Math.PI, 0, true);
    profile.closePath();
    return new THREE.ExtrudeGeometry(profile, { depth: 0.4, bevelThickness: 0.025, bevelSize: 0.02, bevelSegments: 2 });
  }, [radius]);
  return (
    <group>
      {colZ.map((z) => (
        <group key={z}>
          <IonicColumn position={[x, 0, z]} height={colH} radius={colRadius} pedestal={colPedestal} rotY={Math.PI / 2} material={colMat} />
          <mesh position={[x, springY - 0.09, z]} material={colMat}><boxGeometry args={[0.71, 0.18, 0.8]} /></mesh>
        </group>
      ))}
      <mesh position={[x - 0.2, springY, zc]} rotation={[0, Math.PI / 2, 0]} geometry={surround} material={ringMat} />
      {[-0.21, 0.21].map(dx => (
        <ArchRing key={dx} x={x + dx} zc={zc} radius={radius + 0.29} springY={springY} tube={0.045} mat={ringMat} />
      ))}
      <mesh position={[x, apex + 0.195, zc]} material={colMat}><boxGeometry args={[0.54, 0.41, 0.34]} /></mesh>
      <mesh position={[x, apex + 0.48, zc]} material={entMat}><boxGeometry args={[0.54, 0.2, span + 0.5]} /></mesh>
      <mesh position={[x, apex + 0.64, zc]} material={entMat}><boxGeometry args={[0.71, 0.12, span + 0.72]} /></mesh>
    </group>
  );
}

/** Powder-coated ceiling track with an inset diffuser on its underside. */
function Track({ pts, offset, rail, lens }: {
  pts: Pt[]; offset: number; rail: THREE.Material; lens: THREE.Material;
}) {
  const curve = useMemo(() => new THREE.CatmullRomCurve3(pts.map(([x, z], i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
    return new THREE.Vector3(x - Math.sin(angle) * offset, PROMENADE.ceiling - 0.048, z + Math.cos(angle) * offset);
  })), [pts, offset]);
  return (
    <group>
      <mesh material={rail}><tubeGeometry args={[curve, 144, 0.055, 8]} /></mesh>
      <mesh material={lens} position={[0, -0.049, 0]}><tubeGeometry args={[curve, 144, 0.014, 6]} /></mesh>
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

export function FloorPlan() {
  const mats = useMemo(() => {
    const micro = makeMicroCementTexture();
    const marble = makeDarkMarbleTexture();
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
    /** Polished stone: a clear-coat layer gives real specular pools under each downlight / spot. */
    const polished = (tex: THREE.Texture, color: string, roughness: number, clearcoat: number, clearcoatRoughness: number) =>
      new THREE.MeshPhysicalMaterial({
        map: tex, color, roughness, metalness: 0.0, side: THREE.DoubleSide,
        clearcoat, clearcoatRoughness, envMapIntensity: 1.0,
      });
    return {
      // shared stone / metal
      stone: std({ color: "#E3DCCD", roughness: 0.82, metalness: 0.02, side: THREE.DoubleSide }), // Ionic columns, cornices, arch trim
      glowSprite: new THREE.SpriteMaterial({ map: makeGlowTexture(), color: "#FFD9AE", transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
      hedge: std({ color: "#66755C", roughness: 1, metalness: 0 }),
      lawn: std({ color: "#8A9A76", roughness: 1, metalness: 0 }),
      ground: std({ color: "#877F72", roughness: 1, metalness: 0 }),

      // 2 gallery hall — warm cream limestone, dark polished stone, coffered ceiling
      hallWall: std({ map: tiled(lime, 3, 1.5), color: "#FFF7E8", roughness: 0.9, metalness: 0, side: THREE.DoubleSide }),
      hallTrim: std({ color: "#EAE1CE", roughness: 0.84, metalness: 0, side: THREE.DoubleSide }),
      hallCeil: std({ color: "#E6DCC8", roughness: 0.95, metalness: 0, side: THREE.DoubleSide }),
      hallPanel: std({ color: "#CFC2A8", roughness: 0.9, metalness: 0, side: THREE.DoubleSide }),
      hallSkirt: std({ color: "#2A2722", roughness: 0.8 }),
      downlight: new THREE.MeshBasicMaterial({ color: "#FFF1D6", toneMapped: false }),

      // 3 promenade — deep midnight blue gallery
      promWall: std({ color: "#284C74", roughness: 0.94, metalness: 0, side: THREE.DoubleSide }),
      promCeil: std({ color: "#29394E", roughness: 0.96, metalness: 0, side: THREE.DoubleSide }),
      promSkirt: std({ color: "#070D17", roughness: 0.8 }),
      coveDim: new THREE.MeshBasicMaterial({ color: "#D7B992", toneMapped: false, side: THREE.DoubleSide }),

      floorCorridor: polished(tiled(makeHallInlaidMarbleTexture(), 2.6, 2.6), "#FFFFFF", 0.34, 0.46, 0.24),
      floorPromenade: polished(tiled(marble, 12, 5), "#C4CEE0", 0.34, 0.46, 0.22),
      floorGarden: floor(tiled(micro, 3, 4)),
    };
  }, []);

  const hallMinZ = CORRIDOR.min[1];
  const hallMaxZ = CORRIDOR.max[1];
  const hallW = hallMaxZ - hallMinZ;
  const HC = CORRIDOR.ceiling; // 6.0
  const hallFaceS = hallMinZ + 0.12;
  const hallFaceN = hallMaxZ - 0.12;
  const HALL_PILASTERS = useMemo(() => [31, 34.5, 38, 41.5, 44], []);
  const HALL_CORNICE_Y = HC - 0.66;
  const HALL_SPRING = 3.2; // arch springing shared by the ballroom portals and both hall arches
  const xW = PROMENADE.min[0];
  const xE = PROMENADE.max[0];
  const corridorCx = (CORRIDOR.min[0] + CORRIDOR.max[0]) / 2;
  const corridorW = CORRIDOR.max[0] - CORRIDOR.min[0];
  const neckX1 = ROTUNDA.centre[0] - 8.64;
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
  }, [HALL_PILASTERS]);

  return (
    <group name="architecture">
      {/* Outside ground so doorways never open onto the void. */}
      <mesh position={[groundCx, -0.05, 10]} rotation={[-Math.PI / 2, 0, 0]} material={mats.ground}>
        <planeGeometry args={[groundW, 80]} />
      </mesh>

      {/* ============ 1. GRAND ENTRANCE HALL (BALLROOM) ============ */}
      <Ballroom />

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
      {/* Recessed downlights along the central coffer strip. */}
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
      <ColumnedArchX x={30.55} zc={10} colZ={[7.66, 12.34]} springY={HALL_SPRING} radius={2.0} colMat={mats.stone} ringMat={mats.hallTrim} entMat={mats.hallTrim} colPedestal={0.45} />

      {/* East arch (promenade portal at x = 44.5): cream hall face + navy promenade face. */}
      <mesh position={[44.46, 3.0, 6.7]} material={mats.hallWall}><boxGeometry args={[0.08, HC, 2.6]} /></mesh>
      <mesh position={[44.46, 3.0, 13.3]} material={mats.hallWall}><boxGeometry args={[0.08, HC, 2.6]} /></mesh>
      <mesh position={[44.405, 0.07, 6.7]} material={mats.hallSkirt}><boxGeometry args={[0.05, 0.14, 2.6]} /></mesh>
      <mesh position={[44.405, 0.07, 13.3]} material={mats.hallSkirt}><boxGeometry args={[0.05, 0.14, 2.6]} /></mesh>
      <ArchSpandrel x={44.42} zc={10} radius={2.0} springY={HALL_SPRING} topY={HC} mat={mats.hallWall} face={-1} />
      <ArchSpandrel x={44.58} zc={10} radius={2.0} springY={HALL_SPRING} topY={PROMENADE.ceiling} mat={mats.promWall} face={1} />
      <ColumnedArchX x={43.95} zc={10} colZ={[7.66, 12.34]} springY={HALL_SPRING} radius={2.0} colMat={mats.stone} ringMat={mats.hallTrim} entMat={mats.hallTrim} colPedestal={0.45} />

      {/* ============ 3. OVAL EXHIBITION PROMENADE (midnight blue) ============ */}
      <PlanSurface outline={ovalOutline} mat={mats.floorPromenade} y={0.002} />
      <PlanSurface outline={ovalOutline} mat={mats.promCeil} y={PROMENADE.ceiling} />

      {/* Continuous oval perimeter wall (two-sided ribbon, flat-cut at both portals), h 5.4. */}
      <RibbonWall pts={ovalTop} mat={mats.promWall} baseMat={mats.promSkirt} thickness={0.26} />
      <RibbonWall pts={ovalBottom} mat={mats.promWall} baseMat={mats.promSkirt} thickness={0.26} />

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


      <group position={[0, PROMENADE.ceiling - CORRIDOR.ceiling, 0]}>
        {[...AISLE_LIGHTS, { x: 90.2, z: 10 }].map(({ x, z }) => (
          <HallDownlight key={x + "-" + z} x={x} z={z} mat={mats.downlight} trim={mats.promSkirt} sprite={mats.glowSprite} />
        ))}
      </group>
      {[ovalTop, ovalBottom].map((pts, i) => (
        <Track key={i} pts={pts} offset={i ? 2.04 : -2.04} rail={mats.promSkirt} lens={mats.coveDim} />
      ))}

      {/* ONE centred full-height S-curved wall (32.30 m arc = 75.1% of the 43 m hall),
          real thickness 0.34 m, skirting both faces, art on both faces. */}
      {sWallRuns.map(({ wall, pts, ends }) => (
        <group key={wall.id}>
          <RibbonWall pts={pts} mat={mats.promWall} baseMat={mats.promSkirt} thickness={wall.thickness} partition />
          {[-1.97, 1.97].map(d => <Track key={d} pts={pts} offset={d} rail={mats.promSkirt} lens={mats.coveDim} />)}
          {ends.map((e, i) => (
            <group key={i} position={[e.x, 0, e.z]} rotation={[0, e.rot, 0]}>
              <mesh position={[0, wall.height / 2, 0]} material={mats.promWall}><boxGeometry args={[0.56, wall.height, wall.thickness + 0.02]} /></mesh>
              <mesh position={[0, 0.07, 0]} material={mats.promSkirt}><boxGeometry args={[0.62, 0.14, wall.thickness + 0.07]} /></mesh>
            </group>
          ))}
        </group>
      ))}

      <Rotunda />

      {/* ============ 5. SCULPTURE GARDEN (east glimpse) ============ */}
      <GardenCourt />
      <FloorRect cx={gcx - 0.2} cz={gcz} w={gw + 0.4} d={gd} mat={mats.floorGarden} y={0.004} />
      <mesh position={[gx0 + 5.3, 0.02, gcz]} rotation={[-Math.PI / 2, 0, 0]} material={mats.lawn}>
        <circleGeometry args={[2.34, 64]} />
      </mesh>
      <mesh position={[gx1, 0.57, gcz]} material={mats.hedge}><boxGeometry args={[0.5, 1.15, gd]} /></mesh>
      <mesh position={[gcx, 0.57, gz1 - 0.25]} material={mats.hedge}><boxGeometry args={[gw, 1.15, 0.5]} /></mesh>
      <mesh position={[gcx, 0.57, gz0 + 0.25]} material={mats.hedge}><boxGeometry args={[gw, 1.15, 0.5]} /></mesh>
      <mesh position={[gx0, 0.57, gz0 + 1.5]} material={mats.hedge}><boxGeometry args={[0.5, 1.15, 3]} /></mesh>
      <mesh position={[gx0, 0.57, gz1 - 1.5]} material={mats.hedge}><boxGeometry args={[0.5, 1.15, 3]} /></mesh>
      {([7.5, 12.5] as const).map((z, i) => (
        <group key={z} position={[gx0 + 3, 0, z]}>
          <Contact position={[0, 0.008, 0]} width={1.72} />
          <mesh position={[0, 0.525, 0]} material={mats.stone}><cylinderGeometry args={[0.42, 0.48, 1.05, 20]} /></mesh>
          <group position={[0, 1.045, 0]}>
            <Sculpture form={i === 0 ? "rise" : "fold"} scale={0.61} rotation={i === 0 ? 0.38 : -0.4} />
          </group>
        </group>
      ))}
    </group>
  );
}
