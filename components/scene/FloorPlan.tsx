"use client";
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import {
  ALCOVE_DEPTH, ALCOVE_WIDTH, ALCOVE_X, BALLROOM, CORRIDOR, NICHE_ANGLES,
  PARTITIONS, ROTUNDA,
} from "@/data/rooms";
import {
  makeCeilingPanelTexture, makeCoveTexture, makeMarbleTexture, makePlasterTexture, makeSkylightTexture,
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
        <mesh position={[0, 0.1, 0]} material={baseMat}>
          <boxGeometry args={[len + thickness * 0.5 + 0.02, 0.2, thickness + 0.03]} />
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

/** Transverse arch band following the barrel-vault profile at a given x. */
function VaultArch({ x, mat }: { x: number; mat: THREE.Material }) {
  const R = 12.19;
  const yc = -4.39;
  const pts: Array<[number, number]> = [];
  for (let z = 3; z <= 17.01; z += 1.4) pts.push([z, yc + Math.sqrt(R * R - (z - 10) * (z - 10))]);
  return (
    <group>
      {pts.slice(1).map(([z2, y2], i) => {
        const [z1, y1] = pts[i];
        const len = Math.hypot(z2 - z1, y2 - y1);
        const ang = Math.atan2(z2 - z1, y2 - y1);
        const mz = (z1 + z2) / 2;
        const my = (y1 + y2) / 2;
        const ny = (my - yc) / R;
        const nz = (mz - 10) / R;
        return (
          <mesh key={i} position={[x, my - ny * 0.1, mz - nz * 0.1]} rotation={[ang, 0, 0]} material={mat}>
            <boxGeometry args={[0.38, len + 0.12, 0.2]} />
          </mesh>
        );
      })}
    </group>
  );
}

/** Flat pilaster strip with vertical flutes carved into its front face. */
function makeFlutedPilasterGeo() {
  const w = 0.62;
  const h = 6.72;
  const d = 0.18;
  const geo = new THREE.BoxGeometry(w, h, d, 48, 1, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    if (z > 0.001) {
      const groove = Math.pow(Math.abs(Math.sin(((x / w) + 0.5) * Math.PI * 6)), 0.7);
      pos.setZ(i, z - 0.028 * (1 - groove));
    }
  }
  geo.computeVertexNormals();
  return geo;
}

/** Fluted Ionic shaft: tapered, slight entasis, 24 concave flutes. */
function makeFlutedShaft(rBottom: number, rTop: number, h: number, flutes = 24) {
  const geo = new THREE.CylinderGeometry(rTop, rBottom, h, 144, 10, true);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const rad0 = Math.hypot(x, z);
    if (rad0 < 1e-6) continue;
    const th = Math.atan2(z, x);
    const v = (pos.getY(i) + h / 2) / h;
    const baseR = rBottom + (rTop - rBottom) * v;
    const entasis = 1 + 0.018 * Math.sin(Math.PI * v);
    const groove = Math.pow(Math.abs(Math.sin((th * flutes) / 2)), 0.65);
    const desired = baseR * entasis * (1 - 0.05 * (1 - groove));
    const s = desired / rad0;
    pos.setX(i, x * s);
    pos.setZ(i, z * s);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Ionic capital: necking ring, echinus, bolster with volute scrolls, abacus. Origin at shaft top. */
function IonicCapital({ mat, width = 0.72, depth = 0.46, doubleFace = false }: {
  mat: THREE.Material; width?: number; depth?: number; doubleFace?: boolean;
}) {
  return (
    <group>
      <mesh position={[0, 0.03, 0]} rotation={[Math.PI / 2, 0, 0]} material={mat}>
        <torusGeometry args={[width * 0.3, 0.028, 8, 28]} />
      </mesh>
      <mesh position={[0, 0.15, 0]} material={mat}>
        <cylinderGeometry args={[width * 0.37, width * 0.29, 0.18, 24, 1, true]} />
      </mesh>
      <mesh position={[0, 0.32, depth * 0.18]} rotation={[0, 0, Math.PI / 2]} material={mat}>
        <cylinderGeometry args={[width * 0.115, width * 0.115, width * 0.94, 14]} />
      </mesh>
      {(doubleFace ? [1, -1] : [1]).map((sg) => (
        <group key={sg}>
          {[-1, 1].map((sd) => (
            <mesh key={sd} position={[sd * width * 0.32, 0.32, sg * (depth / 2 + 0.02)]} material={mat}>
              <torusGeometry args={[width * 0.125, 0.03, 8, 20]} />
            </mesh>
          ))}
          <mesh position={[0, 0.32, sg * (depth / 2 + 0.05)]} scale={[1, 1, 0.55]} material={mat}>
            <sphereGeometry args={[width * 0.095, 14, 10]} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0.5, depth * 0.16]} material={mat}>
        <boxGeometry args={[width + 0.14, 0.09, depth + 0.16]} />
      </mesh>
    </group>
  );
}

/** Free-standing Ionic column: plinth, torus base, fluted shaft, volute capital. Origin at floor centre. */
function IonicColumn({ shaftGeo, shaftR, shaftH, capitalWidth, capitalDepth, doubleFace = false, plinth = 0.72, mat }: {
  shaftGeo: THREE.BufferGeometry; shaftR: number; shaftH: number;
  capitalWidth: number; capitalDepth: number; doubleFace?: boolean; plinth?: number; mat: THREE.Material;
}) {
  const baseY = 0.18;
  return (
    <group>
      <mesh position={[0, 0.09, 0]} material={mat}>
        <boxGeometry args={[plinth, 0.18, plinth]} />
      </mesh>
      <mesh position={[0, baseY + 0.05, 0]} rotation={[Math.PI / 2, 0, 0]} material={mat}>
        <torusGeometry args={[shaftR * 1.08, 0.045, 10, 28]} />
      </mesh>
      <mesh position={[0, baseY + 0.08 + shaftH / 2, 0]} geometry={shaftGeo} material={mat} />
      <group position={[0, baseY + 0.08 + shaftH, 0]}>
        <IonicCapital mat={mat} width={capitalWidth} depth={capitalDepth} doubleFace={doubleFace} />
      </group>
    </group>
  );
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

function BallroomSide({ wallZ, backZ, h, wallMat, innerMat, lowerMat, dadoMat, baseMat }: {
  wallZ: number; backZ: number; h: number;
  wallMat: THREE.Material; innerMat: THREE.Material; lowerMat: THREE.Material; dadoMat: THREE.Material; baseMat: THREE.Material;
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
        <group key={i}>
          <SegWall a={s.a} b={s.b} h={h} mat={wallMat} baseMat={baseMat} />
          <SegWall a={s.a} b={s.b} h={1.15} mat={dadoMat} baseMat={baseMat} thickness={0.34} base={false} />
          <SegWall a={s.a} b={s.b} h={0.09} yBase={1.15} mat={innerMat} baseMat={baseMat} thickness={0.42} base={false} />
        </group>
      ))}
    </>
  );
}

/** Circular wall slice of the rotunda (theta mapping: x=cos a, z=sin a). */
function RotundaArc({ from, to, yBase = 0, h, mat, radius = ROTUNDA.radius }: {
  from: number; to: number; yBase?: number; h: number; mat: THREE.Material; radius?: number;
}) {
  const thetaStart = rad(90 - to);
  const thetaLength = rad(to - from);
  return (
    <mesh position={[ROTUNDA.centre[0], yBase + h / 2, ROTUNDA.centre[1]]} material={mat}>
      <cylinderGeometry args={[radius, radius, h, 48, 1, true, thetaStart, thetaLength]} />
    </mesh>
  );
}

export function FloorPlan() {
  const mats = useMemo(() => {
    const darkMarble = makeMarbleTexture("#262422", "#d8d2c4", "#8c7a5a");
    const lightMarble = makeMarbleTexture("#948b7a", "#e8e2d4", "#6e6455");
    const tiled = (tex: THREE.Texture, rx: number, ry: number) => {
      const t = tex.clone();
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(rx, ry);
      t.needsUpdate = true;
      return t;
    };
    const std = (opts: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(opts);
    const floor = (tex: THREE.Texture) => std({ map: tex, roughness: 0.34, metalness: 0.08, color: "#ffffff" });
    return {
      wall: std({ map: makePlasterTexture("#b3a48c"), color: "#ffffff", roughness: 0.96, metalness: 0, side: THREE.DoubleSide }),
      panel: std({ color: "#D8D0C2", roughness: 0.92, metalness: 0, side: THREE.DoubleSide }),
      trim: std({ color: "#E9DFDB", roughness: 0.9, metalness: 0, side: THREE.DoubleSide }), // columns/arches: light grey-rose
      archLower: std({ color: "#9C8C72", roughness: 0.95, metalness: 0, side: THREE.DoubleSide }), // recess below arch springline
      dado: std({ color: "#8E8071", roughness: 0.9, metalness: 0, side: THREE.DoubleSide }), // classical dado band
      linen: std({ color: "#DFD5BE", roughness: 1, metalness: 0, side: THREE.DoubleSide }),
      dome: std({ color: "#D3CBB9", roughness: 0.95, metalness: 0, side: THREE.DoubleSide }),
      dark: std({ map: tiled(darkMarble, 10, 1), roughness: 0.35, metalness: 0.06 }), // dark marble skirting/features
      woodDark: std({ color: "#4A3A2C", roughness: 0.55, metalness: 0.25 }),
      bronze: std({ color: "#8C6A48", roughness: 0.35, metalness: 0.85, side: THREE.DoubleSide }),
      bulb: new THREE.MeshBasicMaterial({ color: "#FFE9C9", toneMapped: false }),
      glowSprite: new THREE.SpriteMaterial({ map: makeGlowTexture(), color: "#FFD9AE", transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
      hedge: std({ color: "#66755C", roughness: 1, metalness: 0 }),
      lawn: std({ color: "#8A9A76", roughness: 1, metalness: 0 }),
      ground: std({ color: "#877F72", roughness: 1, metalness: 0 }),
      floorBallroom: floor(tiled(darkMarble, 12, 6)),
      floorCorridor: floor(tiled(darkMarble, 3, 3)),
      floorPromenade: floor(tiled(darkMarble, 12, 7)),
      floorRotunda: floor(tiled(darkMarble, 8, 8)),
      floorGarden: floor(tiled(darkMarble, 3, 4)),
      oakStrip: floor(tiled(lightMarble, 12, 1)),
      oakBay: floor(tiled(lightMarble, 10, 3)),
      ceilBallroom: new THREE.MeshBasicMaterial({ map: makeCeilingPanelTexture(30, 14), toneMapped: false, color: "#D8D2C2" }),
      ceilPromenade: new THREE.MeshBasicMaterial({ map: makeCeilingPanelTexture(30, 18), toneMapped: false, color: "#D8D2C2" }),
      ceilCorridor: new THREE.MeshBasicMaterial({ map: makeCeilingPanelTexture(6, 8), toneMapped: false, color: "#D8D2C2" }),
      skylight: new THREE.MeshBasicMaterial({ map: makeSkylightTexture(6.5, 4.2), toneMapped: false, color: "#FFFBEC", side: THREE.DoubleSide }),
      oculus: new THREE.MeshBasicMaterial({ map: makeSkylightTexture(6, 6), color: "#FFF6DE", toneMapped: false }),
      oculusPane: new THREE.MeshBasicMaterial({ color: "#FFF3DC", toneMapped: false }),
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

  const blindArchGeo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-1.1, 0);
    s.lineTo(-1.1, 2.85);
    s.absarc(0, 2.85, 1.1, Math.PI, 0, true);
    s.lineTo(1.1, 0);
    s.closePath();
    return new THREE.ShapeGeometry(s, 20);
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

  const flutedGeos = useMemo(() => ({
    ballroom: makeFlutedPilasterGeo(),
    west: makeFlutedShaft(0.27, 0.23, 4.7),
    east: makeFlutedShaft(0.27, 0.23, 4.7),
    prom: makeFlutedShaft(0.24, 0.205, 4.6),
    rotunda: makeFlutedShaft(0.34, 0.29, 6.1),
    niche: makeFlutedShaft(0.2, 0.17, 2.7),
  }), []);

  const dentilRef = useRef<THREE.InstancedMesh>(null);
  const dentilTransforms = useMemo(() => {
    const list: Array<{ p: [number, number, number]; rotY: number }> = [];
    for (let x = 0.35; x < 29.8; x += 0.27) {
      list.push({ p: [x, 5.8, 16.66], rotY: 0 });
      list.push({ p: [x, 5.8, 3.34], rotY: 0 });
    }
    for (let a = 0; a < 360; a += 1.75) {
      const [x, z] = onCircle(rcx, rcz, 8.82, a);
      list.push({ p: [x, 7.32, z], rotY: rad(90 - a) });
    }
    return list;
  }, []);
  useLayoutEffect(() => {
    const m = dentilRef.current;
    if (!m) return;
    const mat4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const eu = new THREE.Euler();
    const one = new THREE.Vector3(1, 1, 1);
    dentilTransforms.forEach((tr, i) => {
      q.setFromEuler(eu.set(0, tr.rotY, 0));
      mat4.compose(new THREE.Vector3(tr.p[0], tr.p[1], tr.p[2]), q, one);
      m.setMatrixAt(i, mat4);
    });
    m.instanceMatrix.needsUpdate = true;
  }, [dentilTransforms]);

  // Coffered dome specs: 12 sectors x 3 coffer rows + 12 oculus windows.
  const domePanels = (() => {
    const coffers: Array<{ pos: [number, number, number]; w: number; h: number; key: string }> = [];
    const windows: Array<{ pos: [number, number, number]; key: string }> = [];
    const surf = (theta: number, aDeg: number, inset: number): [number, number, number] => {
      const rho = 9.2 * Math.sin(theta);
      const [px, pz] = onCircle(rcx, rcz, rho, aDeg);
      return [rcx + (px - rcx) * inset, 6.82 + 4.784 * Math.cos(theta) * inset, rcz + (pz - rcz) * inset];
    };
    for (let s = 0; s < 12; s++) {
      const a = s * 30 + 15;
      windows.push({ pos: surf(0.42, a, 0.97), key: "win" + s });
      for (const theta of [0.62, 0.92, 1.2]) {
        const rho = 9.2 * Math.sin(theta);
        const slope = Math.hypot(9.2 * Math.cos(theta), 4.784 * Math.sin(theta));
        coffers.push({
          pos: surf(theta, a, 0.97),
          w: rho * (Math.PI / 6) * 0.8,
          h: slope * 0.3 * 0.78,
          key: "cof" + s + "-" + theta,
        });
      }
    }
    return { coffers, windows };
  })();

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

      <BallroomSide wallZ={17} backZ={17 + ALCOVE_DEPTH} h={H} wallMat={mats.wall} innerMat={mats.trim} lowerMat={mats.archLower} dadoMat={mats.dado} baseMat={mats.dark} />
      <BallroomSide wallZ={3} backZ={3 - ALCOVE_DEPTH} h={H} wallMat={mats.wall} innerMat={mats.trim} lowerMat={mats.archLower} dadoMat={mats.dado} baseMat={mats.dark} />
      {/* End walls with entrance (west) and portal (east) gaps; lintels above. */}
      <WallRun pts={[[0, 3], [0, 8.2]]} h={H} mat={mats.wall} baseMat={mats.dark} />
      <WallRun pts={[[0, 11.8], [0, 17]]} h={H} mat={mats.wall} baseMat={mats.dark} />
      <WallRun pts={[[30, 3], [30, 8.2]]} h={H} mat={mats.wall} baseMat={mats.dark} />
      <WallRun pts={[[30, 11.8], [30, 17]]} h={H} mat={mats.wall} baseMat={mats.dark} />
      <mesh position={[0.12, 3.7, 10]} rotation={[0, Math.PI / 2, 0]} geometry={spandrelGeos.alcove} material={mats.wall} />
      <mesh position={[0.19, 3.7, 10]} rotation={[0, Math.PI / 2, 0]} material={mats.trim}><torusGeometry args={[1.95, 0.11, 10, 32, Math.PI]} /></mesh>
      <mesh position={[0.19, 5.58, 10]} material={mats.trim}><boxGeometry args={[0.18, 0.46, 0.28]} /></mesh>
      <mesh position={[29.88, 3.7, 10]} rotation={[0, -Math.PI / 2, 0]} geometry={spandrelGeos.alcove} material={mats.wall} />
      <mesh position={[29.81, 3.7, 10]} rotation={[0, -Math.PI / 2, 0]} material={mats.trim}><torusGeometry args={[1.95, 0.11, 10, 32, Math.PI]} /></mesh>
      <mesh position={[29.81, 5.58, 10]} material={mats.trim}><boxGeometry args={[0.18, 0.46, 0.28]} /></mesh>
      <group position={[29.95, 3.7, 10]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh material={mats.oculusPane}><circleGeometry args={[1.78, 28, 0, Math.PI]} /></mesh>
        {[-1.05, -0.52, 0, 0.52, 1.05].map((a) => (
          <mesh key={a} position={[Math.cos(a) * 0.85, Math.sin(a) * 0.85, 0.02]} rotation={[0, 0, a - Math.PI / 2]} material={mats.woodDark}>
            <boxGeometry args={[0.05, 1.7, 0.03]} />
          </mesh>
        ))}
        <mesh position={[0, 0, 0.03]} material={mats.trim}><torusGeometry args={[1.8, 0.07, 8, 32, Math.PI]} /></mesh>
        <mesh position={[0, 0.02, 0.02]} material={mats.trim}><boxGeometry args={[3.6, 0.12, 0.08]} /></mesh>
      </group>
      {/* Portal columns in the light arch colour — the entrance colour play. */}
      {([8.05, 11.95] as const).map((z) => (
        <group key={z} position={[0, 0, z]}>
          <IonicColumn shaftGeo={flutedGeos.west} shaftR={0.27} shaftH={4.7} capitalWidth={0.74} capitalDepth={0.6} doubleFace plinth={0.74} mat={mats.trim} />
        </group>
      ))}
      {([29.78, 30.22] as const).map((x) => (
        <group key={x}>
          {([8.05, 11.95] as const).map((z) => (
            <group key={z} position={[x, 0, z]}>
              <IonicColumn shaftGeo={flutedGeos.east} shaftR={0.27} shaftH={4.7} capitalWidth={0.74} capitalDepth={0.6} doubleFace plinth={0.74} mat={mats.trim} />
            </group>
          ))}
        </group>
      ))}
      {/* Blind arches flanking the end portals, as in the reference end wall. */}
      {([5.6, 14.4] as const).map((z) => (
        <group key={z}>
          <mesh position={[0.16, 0.3, z]} rotation={[0, Math.PI / 2, 0]} geometry={blindArchGeo} material={mats.archLower} />
          <mesh position={[29.84, 0.3, z]} rotation={[0, -Math.PI / 2, 0]} geometry={blindArchGeo} material={mats.archLower} />
        </group>
      ))}
      {/* Entrance steps outside the west portal. */}
      <mesh position={[-0.8, 0.02, 10]} material={mats.floorCorridor}><boxGeometry args={[1.6, 0.08, 5]} /></mesh>

      {/* Pilasters between bays + entablature band. */}
      {[0.45, 6, 12, 18, 24, 29.55].map((x) => (
        <group key={x}>
          {([3.22, 16.78] as const).map((z) => (
            <group key={z} position={[x, 0, z]} rotation={[0, z > 10 ? Math.PI : 0, 0]}>
              <mesh position={[0, 0.13, 0.02]} material={mats.trim}><boxGeometry args={[0.8, 0.26, 0.26]} /></mesh>
              <mesh position={[0, 0.32, 0.03]} material={mats.trim}><boxGeometry args={[0.7, 0.12, 0.22]} /></mesh>
              <mesh position={[0, 3.74, 0]} geometry={flutedGeos.ballroom} material={mats.trim} />
              <group position={[0, 7.1, 0]}>
                <mesh position={[0, 0.17, 0.03]} rotation={[0, Math.PI / 4, 0]} scale={[1, 1, 0.55]} material={mats.trim}>
                  <cylinderGeometry args={[0.4, 0.27, 0.34, 4]} />
                </mesh>
                {[-0.9, -0.45, 0, 0.45, 0.9].map((a) => (
                  <mesh key={a} position={[Math.sin(a) * 0.3, 0.14, 0.03 + Math.cos(a) * 0.17]} rotation={[0.35 * Math.cos(a), 0, -0.45 * Math.sin(a)]} material={mats.trim}>
                    <coneGeometry args={[0.055, 0.26, 8]} />
                  </mesh>
                ))}
                {[-1, 1].map((sd) => (
                  <mesh key={sd} position={[sd * 0.32, 0.32, 0.2]} material={mats.trim}>
                    <torusGeometry args={[0.075, 0.028, 8, 18]} />
                  </mesh>
                ))}
                <mesh position={[0, 0.4, 0.03]} material={mats.trim}><boxGeometry args={[0.84, 0.09, 0.36]} /></mesh>
                <mesh position={[0, 0.48, 0.02]} material={mats.trim}><boxGeometry args={[0.72, 0.07, 0.3]} /></mesh>
              </group>
            </group>
          ))}
        </group>
      ))}
      {/* Classical entablature at the vault springline: architrave, frieze, cornice. */}
      <group>
        <mesh position={[15, 7.1, 16.62]} material={mats.trim}><boxGeometry args={[30, 0.22, 0.14]} /></mesh>
        <mesh position={[15, 7.34, 16.66]} material={mats.wall}><boxGeometry args={[30, 0.28, 0.1]} /></mesh>
        <mesh position={[15, 7.55, 16.66]} material={mats.trim}><boxGeometry args={[30, 0.14, 0.3]} /></mesh>
        <mesh position={[15, 7.1, 3.38]} material={mats.trim}><boxGeometry args={[30, 0.22, 0.14]} /></mesh>
        <mesh position={[15, 7.34, 3.34]} material={mats.wall}><boxGeometry args={[30, 0.28, 0.1]} /></mesh>
        <mesh position={[15, 7.55, 3.34]} material={mats.trim}><boxGeometry args={[30, 0.14, 0.3]} /></mesh>
        <mesh position={[0.19, 7.1, 10]} material={mats.trim}><boxGeometry args={[0.14, 0.22, 14]} /></mesh>
        <mesh position={[0.17, 7.34, 10]} material={mats.wall}><boxGeometry args={[0.1, 0.28, 14]} /></mesh>
        <mesh position={[0.21, 7.55, 10]} material={mats.trim}><boxGeometry args={[0.3, 0.14, 14]} /></mesh>
        <mesh position={[29.81, 7.1, 10]} material={mats.trim}><boxGeometry args={[0.14, 0.22, 14]} /></mesh>
        <mesh position={[29.83, 7.34, 10]} material={mats.wall}><boxGeometry args={[0.1, 0.28, 14]} /></mesh>
        <mesh position={[29.79, 7.55, 10]} material={mats.trim}><boxGeometry args={[0.3, 0.14, 14]} /></mesh>
        <mesh position={[15, 7.01, 16.55]} rotation={[0, 0, Math.PI / 2]} material={mats.trim}><cylinderGeometry args={[0.035, 0.035, 30, 10]} /></mesh>
        <mesh position={[15, 7.01, 3.45]} rotation={[0, 0, Math.PI / 2]} material={mats.trim}><cylinderGeometry args={[0.035, 0.035, 30, 10]} /></mesh>
        <mesh position={[15, 7.5, 16.53]} rotation={[0, 0, Math.PI / 2]} material={mats.trim}><cylinderGeometry args={[0.035, 0.035, 30, 10]} /></mesh>
        <mesh position={[15, 7.5, 3.47]} rotation={[0, 0, Math.PI / 2]} material={mats.trim}><cylinderGeometry args={[0.035, 0.035, 30, 10]} /></mesh>
      </group>
      {/* Dado band + rail are integrated in BallroomSide pier segments. */}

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
                <mesh position={[x, 3.15, faceZ]} material={mats.trim}><torusGeometry args={[1.95, 0.1, 10, 32, Math.PI]} /></mesh>
                <mesh position={[x, 3.15, faceZ]} material={mats.trim}><torusGeometry args={[1.82, 0.045, 8, 32, Math.PI]} /></mesh>
                <mesh position={[x, 5.02, faceZ]} material={mats.trim}><boxGeometry args={[0.26, 0.44, 0.18]} /></mesh>
                {[-1, 1].map((sd) => (
                  <mesh key={sd} position={[x + sd * 1.82, 3.15, faceZ]} material={mats.trim}><boxGeometry args={[0.34, 0.24, 0.2]} /></mesh>
                ))}
                <mesh position={[x, 3.15, wallZ + dir * 1.12]} material={mats.trim}><boxGeometry args={[2.6, 0.09, 0.06]} /></mesh>
                <mesh position={[x, 0.35, wallZ + dir * 1.12]} material={mats.trim}><boxGeometry args={[2.6, 0.09, 0.06]} /></mesh>
                {[-1, 1].map((sd) => (
                  <mesh key={sd} position={[x + sd * 1.3, 1.75, wallZ + dir * 1.12]} material={mats.trim}><boxGeometry args={[0.09, 2.8, 0.06]} /></mesh>
                ))}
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
      <mesh position={[15, -4.39, 10]} rotation={[0, 0, Math.PI / 2]} material={mats.wall}>
        <cylinderGeometry args={[12.19, 12.19, 30, 48, 1, true, 0.96, 1.22]} />
      </mesh>
      {[0.25, 6, 12, 18, 24, 29.75].map((x) => <VaultArch key={x} x={x} mat={mats.trim} />)}
      {[7.15, 12.85].map((z) => {
        const y = -4.39 + Math.sqrt(12.19 * 12.19 - (z - 10) * (z - 10));
        return (
          <mesh key={z} position={[15, y - 0.12, z]} material={mats.trim}>
            <boxGeometry args={[30, 0.14, 0.3]} />
          </mesh>
        );
      })}
      {ALCOVE_X.map((bx) => (
        <group key={bx}>
          {([17, 3] as const).map((wallZ) => {
            const pts: Array<[number, number, number]> = [];
            for (let k = 0; k <= 12; k++) {
              const ph = (k / 12) * Math.PI;
              const lx = bx + 2.3 * Math.cos(ph);
              const elev = Math.sin(ph);
              const lz = wallZ === 17 ? 16.9 - elev * 3.4 : 3.1 + elev * 3.4;
              const ly = -4.39 + Math.sqrt(12.19 * 12.19 - (lz - 10) * (lz - 10)) - 0.12;
              pts.push([lx, ly, lz]);
            }
            return (
              <group key={wallZ}>
                {pts.slice(1).map((p, i) => {
                  const q = pts[i];
                  const len = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
                  return (
                    <mesh key={i} position={[(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2]} onUpdate={(m) => m.lookAt(p[0], p[1], p[2])} material={mats.trim}>
                      <boxGeometry args={[0.28, 0.14, len + 0.06]} />
                    </mesh>
                  );
                })}
              </group>
            );
          })}
        </group>
      ))}
      {/* Ceiling rib slabs removed per feedback. */}
      {[9, 21].map((x) => (
        <group key={x}>
          <mesh position={[x, -4.39, 10]} rotation={[0, 0, Math.PI / 2]} material={mats.dark}>
            <cylinderGeometry args={[12.16, 12.16, 6.7, 24, 1, true, 1.35, 0.44]} />
          </mesh>
          <mesh position={[x, -4.39, 10]} rotation={[0, 0, Math.PI / 2]} material={mats.skylight}>
            <cylinderGeometry args={[12.1, 12.1, 6.5, 24, 1, true, 1.363, 0.415]} />
          </mesh>
        </group>
      ))}
      {[9, 21].map((bx) => (
        <group key={bx}>
          {([[7.25, -0.23], [12.75, 0.23]] as Array<[number, number]>).map(([z, tilt]) => (
            <mesh key={z} position={[bx, 7.4, z]} rotation={[tilt, 0, 0]} material={mats.trim}>
              <boxGeometry args={[6.7, 0.1, 0.2]} />
            </mesh>
          ))}
        </group>
      ))}
      {[3.32, 16.68].map((z) => (
        <mesh key={z} position={[15, 6.08, z]} material={mats.coveStrip}>
          <boxGeometry args={[29, 0.09, 0.09]} />
        </mesh>
      ))}
      {[0.32, 29.68].map((x) => (
        <mesh key={x} position={[x, 6.08, 10]} material={mats.coveStrip}>
          <boxGeometry args={[0.09, 0.09, 13.5]} />
        </mesh>
      ))}
      {/* Ballroom cove-wash planes removed (streak glitch where they sliced
          through pilasters/openings); cove strips and skylights unchanged. */}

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
        <group key={z} position={[36, 0, z]}>
          <IonicColumn shaftGeo={flutedGeos.prom} shaftR={0.24} shaftH={4.6} capitalWidth={0.66} capitalDepth={0.54} doubleFace plinth={0.64} mat={mats.trim} />
        </group>
      ))}
      <mesh position={[36, 5.35, 10]} material={mats.trim}><boxGeometry args={[0.34, 0.3, 4.5]} /></mesh>
      <mesh position={[36, 6.08, 10]} material={mats.wall}><boxGeometry args={[0.24, 1.18, 4]} /></mesh>

      {/* ============ 3. CURVED EXHIBITION PROMENADE ============ */}
      <FloorRect cx={51} cz={10} w={30} d={18} mat={mats.floorPromenade} />
      {/* Pale oak display bays behind the freestanding partitions. */}
      <FloorRect cx={51} cz={16} w={24} d={6} mat={mats.oakBay} y={0.005} />
      <FloorRect cx={51} cz={4} w={24} d={6} mat={mats.oakBay} y={0.005} />

      {/* Rounded-rectangle perimeter walls, h 4.0. */}
      <WallRun pts={[[40, 19], [62, 19]]} h={6.67} mat={mats.wall} baseMat={mats.dark} />
      <WallRun pts={[[40, 1], [62, 1]]} h={6.67} mat={mats.wall} baseMat={mats.dark} />
      <WallRun pts={[[36, 5], [36, 8]]} h={6.67} mat={mats.wall} baseMat={mats.dark} />
      <WallRun pts={[[36, 12], [36, 15]]} h={6.67} mat={mats.wall} baseMat={mats.dark} />
      <WallRun pts={[[66, 5], [66, 8]]} h={6.67} mat={mats.wall} baseMat={mats.dark} />
      <WallRun pts={[[66, 12], [66, 15]]} h={6.67} mat={mats.wall} baseMat={mats.dark} />
      <WallRun pts={arcPoints(62, 15, 4, 0, 90, 11)} h={6.67} mat={mats.wall} baseMat={mats.dark} />
      <WallRun pts={arcPoints(62, 5, 4, -90, 0, 11)} h={6.67} mat={mats.wall} baseMat={mats.dark} />
      <WallRun pts={arcPoints(40, 5, 4, 180, 270, 11)} h={6.67} mat={mats.wall} baseMat={mats.dark} />
      <WallRun pts={arcPoints(40, 15, 4, 90, 180, 11)} h={6.67} mat={mats.wall} baseMat={mats.dark} />
      {/* East portal lintel to the rotunda neck. */}
      <mesh position={[66, 6.08, 10]} material={mats.wall}><boxGeometry args={[0.24, 1.18, 4]} /></mesh>
      {([8, 12] as const).map((z) => (
        <group key={z} position={[66, 0, z]}>
          <IonicColumn shaftGeo={flutedGeos.prom} shaftR={0.24} shaftH={4.6} capitalWidth={0.66} capitalDepth={0.54} doubleFace plinth={0.64} mat={mats.trim} />
        </group>
      ))}
      <mesh position={[66, 5.35, 10]} material={mats.trim}><boxGeometry args={[0.34, 0.3, 4.5]} /></mesh>
      {/* Neck walls into the rotunda. */}
      <WallRun pts={[[66, 8], [71.3, 8]]} h={6.67} mat={mats.wall} baseMat={mats.dark} />
      <WallRun pts={[[66, 12], [71.3, 12]]} h={6.67} mat={mats.wall} baseMat={mats.dark} />
      <FloorRect cx={68.5} cz={10} w={5.5} d={4} mat={mats.floorPromenade} y={0.004} />
      <mesh position={[68.65, 6.67, 10]} rotation={[Math.PI / 2, 0, 0]} material={mats.ceilCorridor}>
        <planeGeometry args={[5.5, 4]} />
      </mesh>

      {/* Suspended ceiling + continuous curved-ribbon cove logic (straight runs + wash). */}
      <mesh position={[51, 6.67, 10]} rotation={[Math.PI / 2, 0, 0]} material={mats.ceilPromenade}>
        <planeGeometry args={[30, 18]} />
      </mesh>
      {[1.35, 18.65].map((z) => (
        <mesh key={z} position={[51, 6.42, z]} material={mats.coveStrip}>
          <boxGeometry args={[26, 0.07, 0.07]} />
        </mesh>
      ))}
      <mesh position={[51, 5.9, 1.14]} material={coveWash}><planeGeometry args={[26, 0.9]} /></mesh>
      <mesh position={[51, 5.9, 18.86]} rotation={[0, Math.PI, 0]} material={coveWash}><planeGeometry args={[26, 0.9]} /></mesh>

      {/* Bench-style display ledges along the long walls. */}
      {[1.4, 18.6].map((z) => (
        <mesh key={z} position={[51, 0.21, z]} material={mats.trim}>
          <boxGeometry args={[20, 0.42, 0.5]} />
        </mesh>
      ))}
      {/* Dado rails + upper panel mouldings dressing the taller promenade walls. */}
      {([18.84, 1.16] as const).map((z) => (
        <mesh key={z} position={[51, 1.15, z]} material={mats.trim}><boxGeometry args={[26, 0.09, 0.06]} /></mesh>
      ))}
      {[43.2, 47.8, 52.2, 56.8, 61.3].map((x) => (
        <group key={x}>
          {([18.84, 1.16] as const).map((z) => (
            <group key={z}>
              <mesh position={[x, 5.68, z]} material={mats.trim}><boxGeometry args={[1.5, 0.09, 0.06]} /></mesh>
              <mesh position={[x, 3.72, z]} material={mats.trim}><boxGeometry args={[1.5, 0.09, 0.06]} /></mesh>
              <mesh position={[x - 0.75, 4.7, z]} material={mats.trim}><boxGeometry args={[0.09, 1.96, 0.06]} /></mesh>
              <mesh position={[x + 0.75, 4.7, z]} material={mats.trim}><boxGeometry args={[0.09, 1.96, 0.06]} /></mesh>
            </group>
          ))}
        </group>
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
      <RotundaArc from={167} to={193} yBase={5.5} h={ROTUNDA.ceiling - 5.5} mat={mats.wall} />
      <RotundaArc from={-13} to={13} yBase={5.5} h={ROTUNDA.ceiling - 5.5} mat={mats.wall} />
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
      {/* Radial pilaster columns under the dome removed per feedback. In their place:
          a moulding band above the niches and panel mouldings between them. */}
      <mesh position={[rcx, 5.2, rcz]} rotation={[Math.PI / 2, 0, 0]} material={mats.trim}>
        <torusGeometry args={[8.94, 0.05, 8, 72]} />
      </mesh>
      {Array.from({ length: 12 }, (_, i) => i * 30 + 15).map((a) => {
        const [x, z] = onCircle(rcx, rcz, 8.93, a);
        const ry = Math.atan2(rcx - x, rcz - z);
        return (
          <group key={a} position={[x, 0, z]} rotation={[0, ry, 0]}>
            <mesh position={[0, 6.55, 0]} material={mats.trim}><boxGeometry args={[1.3, 0.09, 0.06]} /></mesh>
            <mesh position={[0, 5.25, 0]} material={mats.trim}><boxGeometry args={[1.3, 0.09, 0.06]} /></mesh>
            <mesh position={[-0.65, 5.9, 0]} material={mats.trim}><boxGeometry args={[0.09, 1.3, 0.06]} /></mesh>
            <mesh position={[0.65, 5.9, 0]} material={mats.trim}><boxGeometry args={[0.09, 1.3, 0.06]} /></mesh>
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
            <mesh position={[0, 3.5, 0]} material={mats.trim}>
              <torusGeometry args={[2.0, 0.14, 8, 28, Math.PI]} />
            </mesh>
            {[-2.0, 2.0].map((ox) => (
              <group key={ox} position={[ox, 0, 0.05]}>
                <IonicColumn shaftGeo={flutedGeos.niche} shaftR={0.2} shaftH={2.7} capitalWidth={0.52} capitalDepth={0.42} plinth={0.52} mat={mats.trim} />
              </group>
            ))}
          </group>
        );
      })}

      {/* Coffered dome with frosted oculus. */}
      <mesh position={[rcx, 6.82, rcz]} scale={[1, 0.52, 1]} material={mats.dome}>
        <sphereGeometry args={[9.2, 48, 20, 0, Math.PI * 2, 0, 1.38]} />
      </mesh>
      {/* Dentil course: ballroom entablature + rotunda cornice (one instanced mesh). */}
      <instancedMesh ref={dentilRef} args={[undefined as any, undefined as any, dentilTransforms.length]} material={mats.trim}>
        <boxGeometry args={[0.09, 0.11, 0.07]} />
      </instancedMesh>
      {/* Geometrical coffers following the dome surface: frame, recess, raised centre panel. */}
      {domePanels.coffers.map((c) => (
        <group key={c.key} position={c.pos} onUpdate={(g) => g.lookAt(rcx, 6.82, rcz)}>
          <mesh material={mats.trim}><boxGeometry args={[c.w, c.h, 0.07]} /></mesh>
          <mesh position={[0, 0, 0.045]} material={mats.panel}><boxGeometry args={[c.w * 0.72, c.h * 0.7, 0.05]} /></mesh>
          <mesh position={[0, 0, 0.075]} material={mats.trim}><boxGeometry args={[c.w * 0.38, c.h * 0.36, 0.04]} /></mesh>
        </group>
      ))}
      {/* Luminous windows ringing the oculus, as in the reference dome. */}
      {domePanels.windows.map((w) => (
        <group key={w.key} position={w.pos} onUpdate={(g) => g.lookAt(rcx, 6.82, rcz)}>
          <mesh material={mats.trim}><boxGeometry args={[0.92, 0.72, 0.06]} /></mesh>
          <mesh position={[0, 0, 0.045]} material={mats.oculusPane}><boxGeometry args={[0.68, 0.5, 0.05]} /></mesh>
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
