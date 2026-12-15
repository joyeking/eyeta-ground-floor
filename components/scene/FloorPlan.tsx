"use client";
import { useMemo } from "react";
import * as THREE from "three";
import {
  ALCOVE_DEPTH, ALCOVE_WIDTH, ALCOVE_X, BALLROOM, CORRIDOR, NICHE_ANGLES,
  PARTITIONS, ROTUNDA,
} from "@/data/rooms";
import {
  makeCeilingPanelTexture, makeCoveTexture, makeMicroCementTexture, makeOakTexture, makeSkylightTexture,
} from "@/lib/textures";

/*
 * Architecture for the three-zone ground floor (see FLOORPLAN.md):
 *  1 Grand Entrance Hall — 5 bays of arched alcoves, pilasters, skylit ceiling.
 *  2 Transition corridor — lowered ceiling, wide arched portals.
 *  3 Curved Promenade — rounded-rectangle perimeter, freestanding curved
 *    linen partitions, bench ledges, curved perimeter cove.
 *  4 Domed Rotunda — circular wall, 12 radial pilasters, 10 niches + 2
 *    portals, coffered dome with glowing oculus, central tiered plinth.
 *  5 Sculpture garden glimpse to the east.
 * Unified palette: walls #EAE6DF, micro-cement #D8D4CB, oak in bays only,
 * shadow-gap baseboards #2A2927, warm-neutral cove light.
 */

type Pt = [number, number];
const rad = (deg: number) => (deg * Math.PI) / 180;
const onCircle = (cx: number, cz: number, r: number, deg: number): Pt => [
  cx + r * Math.cos(rad(deg)),
  cz + r * Math.sin(rad(deg)),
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

function FloorRect({ cx, cz, w, d, mat, y = 0 }: {
  cx: number; cz: number; w: number; d: number; mat: THREE.Material; y?: number;
}) {
  return (
    <mesh position={[cx, y, cz]} rotation={[-Math.PI / 2, 0, 0]} material={mat}>
      <planeGeometry args={[w, d]} />
    </mesh>
  );
}

function arcPoints(cx: number, cz: number, r: number, from: number, to: number, step: number): Pt[] {
  const pts: Pt[] = [];
  for (let a = from; a <= to + 0.001; a += step) pts.push(onCircle(cx, cz, r, a));
  return pts;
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
        // Recess: arch colour from floor through the arch curve (top at 4.95 m);
        // the part above the arch reverts to the light trim colour up to the ceiling.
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
    const tiled = (tex: THREE.Texture, rx: number, ry: number) => {
      const t = tex.clone();
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(rx, ry);
      t.needsUpdate = true;
      return t;
    };
    const std = (opts: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(opts);
    const floor = (tex: THREE.Texture) => std({ map: tex, roughness: 0.55, metalness: 0.05, color: "#CFC9BB" });
    return {
      wall: std({ color: "#CCC3B2", roughness: 0.95, metalness: 0, side: THREE.DoubleSide }),
      panel: std({ color: "#D8D0C2", roughness: 0.92, metalness: 0, side: THREE.DoubleSide }),
      trim: std({ color: "#E9DFDB", roughness: 0.9, metalness: 0, side: THREE.DoubleSide }), // columns/arches: light grey-rose
      archLower: std({ color: "#AC9E88", roughness: 0.95, metalness: 0, side: THREE.DoubleSide }), // recess below arch springline
      linen: std({ color: "#DFD5BE", roughness: 1, metalness: 0, side: THREE.DoubleSide }),
      dome: std({ color: "#D3CBB9", roughness: 0.95, metalness: 0, side: THREE.DoubleSide }),
      dark: std({ color: "#2A2927", roughness: 0.85, metalness: 0.1 }),
      woodDark: std({ color: "#4A3A2C", roughness: 0.55, metalness: 0.25 }),
      bronze: std({ color: "#8C6A48", roughness: 0.35, metalness: 0.85, side: THREE.DoubleSide }),
      bulb: new THREE.MeshBasicMaterial({ color: "#FFE9C9", toneMapped: false }),
      glowSprite: new THREE.SpriteMaterial({ map: makeGlowTexture(), color: "#FFD9AE", transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
      hedge: std({ color: "#66755C", roughness: 1, metalness: 0 }),
      lawn: std({ color: "#8A9A76", roughness: 1, metalness: 0 }),
      ground: std({ color: "#877F72", roughness: 1, metalness: 0 }),
      floorBallroom: floor(tiled(micro, 10, 5)),
      floorCorridor: floor(tiled(micro, 2, 3)),
      floorPromenade: floor(tiled(micro, 10, 6)),
      floorRotunda: floor(tiled(micro, 6, 6)),
      floorGarden: floor(tiled(micro, 3, 4)),
      oakStrip: floor(tiled(oak, 10, 1)),
      oakBay: floor(tiled(oak, 8, 2)),
      ceilBallroom: new THREE.MeshBasicMaterial({ map: makeCeilingPanelTexture(30, 14), toneMapped: false, color: "#D8D2C2" }),
      ceilPromenade: new THREE.MeshBasicMaterial({ map: makeCeilingPanelTexture(30, 18), toneMapped: false, color: "#D8D2C2" }),
      ceilCorridor: new THREE.MeshBasicMaterial({ map: makeCeilingPanelTexture(6, 8), toneMapped: false, color: "#D8D2C2" }),
      skylight: new THREE.MeshBasicMaterial({ map: makeSkylightTexture(6.5, 4.2), toneMapped: false, color: "#FFFBEC" }),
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

  const coveWash = useMemo(() => {
    const tex = makeCoveTexture();
    return new THREE.MeshBasicMaterial({
      map: tex, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending,
      depthWrite: false, toneMapped: false, side: THREE.DoubleSide,
    });
  }, []);

  const H = BALLROOM.ceiling;
  const [rcx, rcz] = ROTUNDA.centre;

  return (
    <group>
      {/* Outside ground so doorways never open onto the void. */}
      <mesh position={[48, -0.05, 10]} rotation={[-Math.PI / 2, 0, 0]} material={mats.ground}>
        <planeGeometry args={[170, 80]} />
      </mesh>

      {/* ============ 1. GRAND ENTRANCE HALL (BALLROOM) ============ */}
      <FloorRect cx={15} cz={10} w={30} d={14} mat={mats.floorBallroom} />
      {/* Pale oak inside the arched alcoves (flush metal joint reads via the wall line). */}
      <FloorRect cx={15} cz={BALLROOM.max[1] + ALCOVE_DEPTH / 2} w={30} d={ALCOVE_DEPTH} mat={mats.oakStrip} y={0.005} />
      <FloorRect cx={15} cz={BALLROOM.min[1] - ALCOVE_DEPTH / 2} w={30} d={ALCOVE_DEPTH} mat={mats.oakStrip} y={0.005} />

      <BallroomSide wallZ={17} backZ={17 + ALCOVE_DEPTH} h={H} wallMat={mats.wall} innerMat={mats.trim} lowerMat={mats.archLower} baseMat={mats.dark} />
      <BallroomSide wallZ={3} backZ={3 - ALCOVE_DEPTH} h={H} wallMat={mats.wall} innerMat={mats.trim} lowerMat={mats.archLower} baseMat={mats.dark} />
      {/* End walls with entrance (west) and portal (east) gaps; lintels above. */}
      <WallRun pts={[[0, 3], [0, 8.2]]} h={H} mat={mats.wall} baseMat={mats.dark} />
      <WallRun pts={[[0, 11.8], [0, 17]]} h={H} mat={mats.wall} baseMat={mats.dark} />
      <WallRun pts={[[30, 3], [30, 8.2]]} h={H} mat={mats.wall} baseMat={mats.dark} />
      <WallRun pts={[[30, 11.8], [30, 17]]} h={H} mat={mats.wall} baseMat={mats.dark} />
      <mesh position={[0, 6.2, 10]} material={mats.wall}><boxGeometry args={[0.24, 3.2, 3.6]} /></mesh>
      <mesh position={[30, 6.0, 10]} material={mats.wall}><boxGeometry args={[0.24, 3.6, 3.6]} /></mesh>
      {/* Portal columns in the light arch colour — the entrance colour play. */}
      {([8.05, 11.95] as const).map((z) => (
        <group key={z}>
          <mesh position={[0.22, 2.3, z]} material={mats.trim}><boxGeometry args={[0.42, 4.6, 0.55]} /></mesh>
          <mesh position={[0.22, 4.32, z]} material={mats.trim}><boxGeometry args={[0.52, 0.3, 0.72]} /></mesh>
          <mesh position={[0.22, 0.18, z]} material={mats.trim}><boxGeometry args={[0.5, 0.36, 0.66]} /></mesh>
        </group>
      ))}
      {([29.78, 30.22] as const).map((x) => (
        <group key={x}>
          {([8.05, 11.95] as const).map((z) => (
            <group key={z}>
              <mesh position={[x, 2.1, z]} material={mats.trim}><boxGeometry args={[0.42, 4.2, 0.55]} /></mesh>
              <mesh position={[x, 3.92, z]} material={mats.trim}><boxGeometry args={[0.52, 0.3, 0.72]} /></mesh>
              <mesh position={[x, 0.18, z]} material={mats.trim}><boxGeometry args={[0.5, 0.36, 0.66]} /></mesh>
            </group>
          ))}
        </group>
      ))}
      {/* Entrance steps outside the west portal. */}
      <mesh position={[-0.8, 0.02, 10]} material={mats.floorCorridor}><boxGeometry args={[1.6, 0.08, 5]} /></mesh>

      {/* Pilasters between bays + entablature band. Shafts and capitals are pushed
          well proud of the wall face and the band sits directly on the capitals,
          recessed slightly behind their fronts — a clean stepped entablature. */}
      {[0.45, 6, 12, 18, 24, 29.55].map((x) => (
        <group key={x}>
          {[3.36, 16.64].map((z) => {
            const dir = z < 10 ? 1 : -1;
            return (
              <group key={z}>
                <mesh position={[x, H / 2, z]} material={mats.trim}><boxGeometry args={[0.8, H, 0.6]} /></mesh>
                <mesh position={[x, 6.94, z + dir * 0.02]} material={mats.trim}><boxGeometry args={[1.0, 0.34, 0.74]} /></mesh>
              </group>
            );
          })}
        </group>
      ))}
      {[3.36, 16.64].map((z) => {
        const dir = z < 10 ? 1 : -1;
        return (
          <mesh key={z} position={[15, 7.28, z - dir * 0.1]} material={mats.trim}><boxGeometry args={[30, 0.34, 0.4]} /></mesh>
        );
      })}

      {/* Arched alcoves: arch band on the face, soffit closing the recess at 4.9 m. */}
      {ALCOVE_X.map((x) => (
        <group key={x}>
          {([17, 3] as const).map((wallZ) => {
            const dir = wallZ === 17 ? 1 : -1;
            const faceZ = wallZ - dir * 0.08;
            return (
              <group key={wallZ}>
                {/* Semicircular infill following the arch curve — no rectangular slab. */}
                <mesh position={[x, 3.15, faceZ]} geometry={spandrelGeos.alcove} material={mats.wall} />
                {/* Curved vault soffit closing the recess top, following the arch curve. */}
                <mesh position={[x, 3.15, wallZ + dir * (ALCOVE_DEPTH / 2)]} rotation={[Math.PI / 2, 0, 0]} material={mats.archLower}>
                  <cylinderGeometry args={[1.8, 1.8, ALCOVE_DEPTH, 24, 1, true, Math.PI / 2, Math.PI]} />
                </mesh>
                {/* Lamp mounted to the arch top (vault apex), aimed down at the work. */}
                <ArchLamp position={[x, 4.95, wallZ + dir * (ALCOVE_DEPTH / 2)]} tilt={-dir * 0.13} rodMat={mats.bronze} headMat={mats.bronze} bulbMat={mats.bulb} spriteMat={mats.glowSprite} />
              </group>
            );
          })}
        </group>
      ))}

      {/* Coffered ceiling at 7.8 m, two frosted skylights, perimeter cove. */}
      <mesh position={[15, H, 10]} rotation={[Math.PI / 2, 0, 0]} material={mats.ceilBallroom}>
        <planeGeometry args={[30, 14]} />
      </mesh>
      {[6, 12, 18, 24].map((x) => (
        <mesh key={x} position={[x, H - 0.25, 10]} material={mats.trim}>
          <boxGeometry args={[0.4, 0.5, 14]} />
        </mesh>
      ))}
      {[9, 21].map((x) => (
        <group key={x}>
          <mesh position={[x, H - 0.005, 10]} rotation={[Math.PI / 2, 0, 0]} material={mats.dark}>
            <planeGeometry args={[6.7, 4.4]} />
          </mesh>
          <mesh position={[x, H - 0.02, 10]} rotation={[Math.PI / 2, 0, 0]} material={mats.skylight}>
            <planeGeometry args={[6.5, 4.2]} />
          </mesh>
        </group>
      ))}
      {[3.25, 16.75].map((z) => (
        <mesh key={z} position={[15, H - 0.35, z]} material={mats.coveStrip}>
          <boxGeometry args={[29, 0.09, 0.09]} />
        </mesh>
      ))}
      {[0.25, 29.75].map((x) => (
        <mesh key={x} position={[x, H - 0.35, 10]} material={mats.coveStrip}>
          <boxGeometry args={[0.09, 0.09, 13.5]} />
        </mesh>
      ))}
      <mesh position={[15, 6.9, 3.17]} material={coveWash}><planeGeometry args={[29, 1.1]} /></mesh>
      <mesh position={[15, 6.9, 16.83]} rotation={[0, Math.PI, 0]} material={coveWash}><planeGeometry args={[29, 1.1]} /></mesh>

      {/* ============ 2. TRANSITION CORRIDOR ============ */}
      <FloorRect cx={33} cz={10} w={6} d={8} mat={mats.floorCorridor} />
      <WallRun pts={[[30, 14], [36, 14]]} h={CORRIDOR.ceiling} mat={mats.wall} baseMat={mats.dark} />
      <WallRun pts={[[30, 6], [36, 6]]} h={CORRIDOR.ceiling} mat={mats.wall} baseMat={mats.dark} />
      <mesh position={[33, CORRIDOR.ceiling, 10]} rotation={[Math.PI / 2, 0, 0]} material={mats.ceilCorridor}>
        <planeGeometry args={[6, 8]} />
      </mesh>
      {[6.3, 13.7].map((z) => (
        <mesh key={z} position={[33, CORRIDOR.ceiling - 0.18, z]} material={mats.coveStrip}>
          <boxGeometry args={[5.6, 0.06, 0.06]} />
        </mesh>
      ))}
      {/* Portal trim at promenade entry: jambs + lintel band. */}
      {([8, 12] as const).map((z) => (
        <group key={z}>
          <mesh position={[36, 1.85, z]} material={mats.trim}><boxGeometry args={[0.5, 3.7, 0.52]} /></mesh>
          <mesh position={[36, 3.48, z]} material={mats.trim}><boxGeometry args={[0.6, 0.28, 0.64]} /></mesh>
          <mesh position={[36, 0.2, z]} material={mats.trim}><boxGeometry args={[0.58, 0.4, 0.62]} /></mesh>
        </group>
      ))}
      <mesh position={[36, 3.65, 10]} material={mats.trim}><boxGeometry args={[0.34, 0.3, 4.5]} /></mesh>
      <mesh position={[36, 3.85, 10]} material={mats.wall}><boxGeometry args={[0.24, 0.3, 4]} /></mesh>

      {/* ============ 3. CURVED EXHIBITION PROMENADE ============ */}
      <FloorRect cx={51} cz={10} w={30} d={18} mat={mats.floorPromenade} />
      {/* Pale oak display bays behind the freestanding partitions. */}
      <FloorRect cx={51} cz={16} w={24} d={6} mat={mats.oakBay} y={0.005} />
      <FloorRect cx={51} cz={4} w={24} d={6} mat={mats.oakBay} y={0.005} />

      {/* Rounded-rectangle perimeter walls, h 4.0. */}
      <WallRun pts={[[40, 19], [62, 19]]} h={4} mat={mats.wall} baseMat={mats.dark} />
      <WallRun pts={[[40, 1], [62, 1]]} h={4} mat={mats.wall} baseMat={mats.dark} />
      <WallRun pts={[[36, 5], [36, 8]]} h={4} mat={mats.wall} baseMat={mats.dark} />
      <WallRun pts={[[36, 12], [36, 15]]} h={4} mat={mats.wall} baseMat={mats.dark} />
      <WallRun pts={[[66, 5], [66, 8]]} h={4} mat={mats.wall} baseMat={mats.dark} />
      <WallRun pts={[[66, 12], [66, 15]]} h={4} mat={mats.wall} baseMat={mats.dark} />
      <WallRun pts={arcPoints(62, 15, 4, 0, 90, 11)} h={4} mat={mats.wall} baseMat={mats.dark} />
      <WallRun pts={arcPoints(62, 5, 4, -90, 0, 11)} h={4} mat={mats.wall} baseMat={mats.dark} />
      <WallRun pts={arcPoints(40, 5, 4, 180, 270, 11)} h={4} mat={mats.wall} baseMat={mats.dark} />
      <WallRun pts={arcPoints(40, 15, 4, 90, 180, 11)} h={4} mat={mats.wall} baseMat={mats.dark} />
      {/* East portal lintel to the rotunda neck. */}
      <mesh position={[66, 3.85, 10]} material={mats.wall}><boxGeometry args={[0.24, 0.3, 4]} /></mesh>
      {([8, 12] as const).map((z) => (
        <group key={z}>
          <mesh position={[66, 1.85, z]} material={mats.trim}><boxGeometry args={[0.5, 3.7, 0.52]} /></mesh>
          <mesh position={[66, 3.48, z]} material={mats.trim}><boxGeometry args={[0.6, 0.28, 0.64]} /></mesh>
          <mesh position={[66, 0.2, z]} material={mats.trim}><boxGeometry args={[0.58, 0.4, 0.62]} /></mesh>
        </group>
      ))}
      <mesh position={[66, 3.65, 10]} material={mats.trim}><boxGeometry args={[0.34, 0.3, 4.5]} /></mesh>
      {/* Neck walls into the rotunda. */}
      <WallRun pts={[[66, 8], [71.3, 8]]} h={4} mat={mats.wall} baseMat={mats.dark} />
      <WallRun pts={[[66, 12], [71.3, 12]]} h={4} mat={mats.wall} baseMat={mats.dark} />
      <FloorRect cx={68.5} cz={10} w={5.5} d={4} mat={mats.floorPromenade} y={0.004} />

      {/* Suspended ceiling + continuous curved-ribbon cove logic (straight runs + wash). */}
      <mesh position={[51, 4, 10]} rotation={[Math.PI / 2, 0, 0]} material={mats.ceilPromenade}>
        <planeGeometry args={[30, 18]} />
      </mesh>
      {[1.35, 18.65].map((z) => (
        <mesh key={z} position={[51, 3.82, z]} material={mats.coveStrip}>
          <boxGeometry args={[26, 0.07, 0.07]} />
        </mesh>
      ))}
      <mesh position={[51, 3.35, 1.2]} material={coveWash}><planeGeometry args={[26, 0.9]} /></mesh>
      <mesh position={[51, 3.35, 18.8]} rotation={[0, Math.PI, 0]} material={coveWash}><planeGeometry args={[26, 0.9]} /></mesh>

      {/* Bench-style display ledges along the long walls. */}
      {[1.4, 18.6].map((z) => (
        <mesh key={z} position={[51, 0.21, z]} material={mats.trim}>
          <boxGeometry args={[20, 0.42, 0.5]} />
        </mesh>
      ))}

      {/* Freestanding curved linen partitions on walnut rods. */}
      {PARTITIONS.map((p) => {
        const pts = arcPoints(p.centre[0], p.centre[1], p.radius, p.from, p.to, 6);
        const posts = [p.from, (p.from + p.to) / 2, p.to].map((a) => onCircle(p.centre[0], p.centre[1], p.radius, a));
        return (
          <group key={p.id}>
            <WallRun pts={pts} h={p.height} mat={mats.linen} baseMat={mats.dark} thickness={0.14} />
            {pts.slice(1).map((pt, i) => (
              <group key={i} position={[(pts[i][0] + pt[0]) / 2, 0, (pts[i][1] + pt[1]) / 2]} rotation={[0, -Math.atan2(pt[1] - pts[i][1], pt[0] - pts[i][0]), 0]}>
                <mesh position={[0, p.height + 0.03, 0]} material={mats.woodDark}><boxGeometry args={[Math.hypot(pt[0] - pts[i][0], pt[1] - pts[i][1]) + 0.1, 0.05, 0.2]} /></mesh>
                <mesh position={[0, 0.1, 0]} material={mats.woodDark}><boxGeometry args={[Math.hypot(pt[0] - pts[i][0], pt[1] - pts[i][1]) + 0.1, 0.05, 0.2]} /></mesh>
              </group>
            ))}
            {posts.map((pt, i) => (
              <group key={i} position={[pt[0], 0, pt[1]]}>
                <mesh position={[0, p.height / 2, 0]} material={mats.woodDark}>
                  <cylinderGeometry args={[0.045, 0.045, p.height + 0.3, 10]} />
                </mesh>
                <mesh position={[0, p.height + 0.22, 0]} material={mats.bronze}>
                  <sphereGeometry args={[0.07, 10, 10]} />
                </mesh>
              </group>
            ))}
          </group>
        );
      })}

      {/* ============ 4. CIRCULAR DOMED ROTUNDA ============ */}
      <mesh position={[rcx, 0.01, rcz]} rotation={[-Math.PI / 2, 0, 0]} material={mats.floorRotunda}>
        <circleGeometry args={[ROTUNDA.radius, 48]} />
      </mesh>
      <FloorRect cx={89.5} cz={10} w={2} d={4} mat={mats.floorRotunda} y={0.004} />

      <RotundaArc from={13} to={167} h={ROTUNDA.ceiling} mat={mats.wall} />
      <RotundaArc from={193} to={347} h={ROTUNDA.ceiling} mat={mats.wall} />
      <RotundaArc from={167} to={193} yBase={4.4} h={ROTUNDA.ceiling - 4.4} mat={mats.wall} />
      <RotundaArc from={-13} to={13} yBase={4.4} h={ROTUNDA.ceiling - 4.4} mat={mats.wall} />
      {/* Shadow-gap baseboard ring (two arcs the portals interrupt). */}
      <RotundaArc from={13} to={167} h={0.12} mat={mats.dark} />
      <RotundaArc from={193} to={347} h={0.12} mat={mats.dark} />

      {/* Entablature + concealed cove ring inside the drum. */}
      <mesh position={[rcx, 7.5, rcz]} rotation={[Math.PI / 2, 0, 0]} material={mats.trim}>
        <torusGeometry args={[8.9, 0.16, 10, 64]} />
      </mesh>
      <mesh position={[rcx, 7.22, rcz]} rotation={[Math.PI / 2, 0, 0]} material={mats.coveStrip}>
        <torusGeometry args={[8.78, 0.055, 8, 64]} />
      </mesh>

      {/*12 radial fluted pilasters (boxes) with capitals. */}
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
      <FloorRect cx={93} cz={10} w={8} d={10} mat={mats.floorGarden} y={0.004} />
      <mesh position={[94.5, 0.02, 10]} rotation={[-Math.PI / 2, 0, 0]} material={mats.lawn}>
        <circleGeometry args={[2.6, 32]} />
      </mesh>
      <mesh position={[97, 0.57, 10]} material={mats.hedge}><boxGeometry args={[0.5, 1.15, 10]} /></mesh>
      <mesh position={[93, 0.57, 14.75]} material={mats.hedge}><boxGeometry args={[8, 1.15, 0.5]} /></mesh>
      <mesh position={[93, 0.57, 5.25]} material={mats.hedge}><boxGeometry args={[8, 1.15, 0.5]} /></mesh>
      <mesh position={[89, 0.57, 6.5]} material={mats.hedge}><boxGeometry args={[0.5, 1.15, 3]} /></mesh>
      <mesh position={[89, 0.57, 13.5]} material={mats.hedge}><boxGeometry args={[0.5, 1.15, 3]} /></mesh>
      {([7.5, 12.5] as const).map((z, i) => (
        <group key={z} position={[92, 0, z]}>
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
