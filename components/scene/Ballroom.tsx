"use client";
import { useMemo } from "react";
import * as THREE from "three";
import { Contact } from "./Contact";
import { useArtTexture } from "@/lib/useArtTexture";
import { ALCOVE_X, ARTWORKS, BALLROOM_COLUMN_X, type Artwork as ArtworkType } from "@/data/rooms";
import {
  BALLROOM_DIMS, BENCH_POSITIONS, EAST_PORTRAITS, NICHE_XS,
  OCULUS, PORTRAIT_Y, RECT_SKYLIGHTS, VAULT, VAULT_COFFERS, VAULT_RIBS_X,
  vaultAngle, vaultPoint,
} from "@/lib/ballroomLayout";
import {
  CorinthianColumn, InstancedBoxes, InstancedGeometry, boxPart, makeRosetteGeometry, mergeParts, type GeoPart,
} from "./Classical";
import {
  makeBallroomAshlarTexture, makeBallroomHerringboneTexture, makeBallroomLimestoneBump,
  makeBallroomLimestoneTexture, makeGreenMarbleTexture, makeLabelTexture, makeMeanderTexture,
  makeOculusTexture, makeRectSkylightTexture, makeSlatePlasterTexture, makeTuftedLeatherTexture,
  makeVaultTexture, makeWainscotTexture,
} from "@/lib/textures";

/*
 * GRAND ENTRANCE HALL — reference-led classical ballroom rebuild.
 * Giant-order Corinthian colonnade on a continuous stylobate, continuous
 * meander-frieze entablature with dentils, five deep slate-blue arched
 * niches each side, barrel vault with rosette coffers, rectangular
 * skylights and a central oculus, end-wall aedicules with pediments, and
 * leather benches on herringbone oak. Lighting is fully real: oculus and
 * skylight spotlights, niche soffit spots and portrait spots from
 * lib/lighting.ts, with cast shadows and PBR materials.
 */

/* ------------------------------------------------------------------ */
/* Geometry helpers                                                    */
/* ------------------------------------------------------------------ */

/** Multiply existing UVs (ShapeGeometry stores metres) into texture tiles. */
function scaleUV(geo: THREE.BufferGeometry, s: number) {
  const uv = geo.getAttribute("uv");
  if (!uv) return geo;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * s, uv.getY(i) * s);
  uv.needsUpdate = true;
  return geo;
}

/** World-space box projection UVs (uniform stone texture density on merged boxes). */
function boxUV(geo: THREE.BufferGeometry, s: number) {
  const pos = geo.getAttribute("position");
  const nor = geo.getAttribute("normal");
  if (!pos || !nor) return geo;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const nx = Math.abs(nor.getX(i)), ny = Math.abs(nor.getY(i)), nz = Math.abs(nor.getZ(i));
    let u = 0, v = 0;
    if (nx >= ny && nx >= nz) { u = pos.getZ(i); v = pos.getY(i); }
    else if (ny >= nx && ny >= nz) { u = pos.getX(i); v = pos.getZ(i); }
    else { u = pos.getX(i); v = pos.getY(i); }
    uv[i * 2] = u * s;
    uv[i * 2 + 1] = v * s;
  }
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return geo;
}

/** Half-annulus shape (spring line at y = 0). */
function halfAnnulus(rIn: number, rOut: number) {
  const s = new THREE.Shape();
  s.absarc(0, 0, rOut, 0, Math.PI, false);
  s.lineTo(-rIn, 0);
  s.absarc(0, 0, rIn, Math.PI, 0, true);
  s.closePath();
  return s;
}

/** Extruded moulded arch band lying on a wall face, extruding towards +z. */
function archBand(rIn: number, rOut: number, depth: number) {
  const g = new THREE.ExtrudeGeometry(halfAnnulus(rIn, rOut), {
    depth,
    bevelEnabled: false,
    curveSegments: 40,
  });
  return g;
}

/**
 * Half-cylinder (barrel) surface above a spring line, normals facing the
 * axis, depth along -z (into the niche). UVs in metres.
 */
function archShell(r: number, y0: number, zNear: number, zFar: number, seg = 32) {
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= seg; i++) {
    const a = (i / seg) * Math.PI;
    const x = Math.cos(a) * r;
    const y = y0 + Math.sin(a) * r;
    for (const z of [zNear, zFar]) {
      pos.push(x, y, z);
      nor.push(-Math.cos(a), -Math.sin(a), 0);
      uv.push(a * r, -z);
    }
  }
  for (let i = 0; i < seg; i++) {
    const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

/** Barrel vault surface for the hall (open cylinder segment, normals inward). */
function makeVaultGeometry() {
  const segX = 72, segP = 48;
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= segX; i++) {
    const x = VAULT.x0 + ((VAULT.x1 - VAULT.x0) * i) / segX;
    for (let j = 0; j <= segP; j++) {
      const phi = -VAULT.phiMax + (2 * VAULT.phiMax * j) / segP;
      const y = VAULT.yc + VAULT.R * Math.cos(phi);
      const z = 10 + VAULT.R * Math.sin(phi);
      pos.push(x, y, z);
      nor.push(0, -Math.cos(phi), -Math.sin(phi));
      uv.push((x - VAULT.x0) / (VAULT.x1 - VAULT.x0), (z - VAULT.z0) / (VAULT.z1 - VAULT.z0));
    }
  }
  for (let i = 0; i < segX; i++) {
    for (let j = 0; j < segP; j++) {
      const a = i * (segP + 1) + j;
      const b = a + segP + 1;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

/** Transverse plaster rib following the vault (x = centre +/- halfW, radius R-d). */
function makeRibGeometry(xc: number, halfW = 0.15, d = 0.1) {
  const seg = 48;
  const pos: number[] = [], idx: number[] = [], nor: number[] = [];
  const R = VAULT.R - d;
  const push = (x: number, y: number, z: number, nx: number, ny: number, nz: number) => {
    pos.push(x, y, z); nor.push(nx, ny, nz);
    return pos.length / 3 - 1;
  };
  // inner face (two rows across width)
  const rows: number[][] = [];
  for (let i = 0; i <= seg; i++) {
    const phi = -VAULT.phiMax + (2 * VAULT.phiMax * i) / seg;
    const y = VAULT.yc + R * Math.cos(phi);
    const z = 10 + R * Math.sin(phi);
    rows.push([
      push(xc - halfW, y, z, 0, -Math.cos(phi), -Math.sin(phi)),
      push(xc + halfW, y, z, 0, -Math.cos(phi), -Math.sin(phi)),
    ]);
  }
  for (let i = 0; i < seg; i++) {
    const [a, b] = rows[i], [c, e] = rows[i + 1];
    idx.push(a, b, c, b, e, c);
  }
  // side strips down to the vault surface
  for (const side of [-1, 1]) {
    const xInner = xc + side * halfW;
    const xOuter = xc + side * halfW;
    const strip: number[] = [];
    for (let i = 0; i <= seg; i++) {
      const phi = -VAULT.phiMax + (2 * VAULT.phiMax * i) / seg;
      const yIn = VAULT.yc + R * Math.cos(phi);
      const zIn = 10 + R * Math.sin(phi);
      const yOut = VAULT.yc + VAULT.R * Math.cos(phi);
      const zOut = 10 + VAULT.R * Math.sin(phi);
      strip.push(push(xInner, yIn, zIn, side, 0, 0), push(xOuter, yOut, zOut, side, 0, 0));
    }
    for (let i = 0; i < seg; i++) {
      const a = strip[i * 2], b = strip[i * 2 + 1], c = strip[(i + 1) * 2], e = strip[(i + 1) * 2 + 1];
      if (side > 0) idx.push(a, b, c, b, e, c);
      else idx.push(a, c, b, b, c, e);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}

/** Lunette wall above the end cornice, bounded by the vault arc. */
function makeLunetteGeometry() {
  const g = new THREE.Shape();
  const { phiMax, R, yc, springY } = VAULT;
  const yTop = springY;
  const start = Math.PI / 2 + phiMax;
  const end = Math.PI / 2 - phiMax;
  // local coordinates: x = z-10, y = world y (absolute)
  const sx = R * Math.cos(start), sy = yc + R * Math.sin(start);
  g.moveTo(sx, sy);
  g.absarc(0, yc, R, start, end, true);
  g.lineTo(-sx, yTop);
  g.lineTo(sx, yTop);
  g.closePath();
  return new THREE.ShapeGeometry(g, 48);
}

/* local stone shapes reused by every niche */
function makeNicheStonePieces() {
  const parts: GeoPart[] = [];
  // keystone
  const ks = new THREE.Shape();
  ks.moveTo(-0.15, 0);
  ks.lineTo(0.15, 0);
  ks.lineTo(0.24, 0.52);
  ks.lineTo(-0.24, 0.52);
  ks.closePath();
  const key = new THREE.ExtrudeGeometry(ks, { depth: 0.2, bevelEnabled: false });
  parts.push({ geo: key, pos: [0, 5.0, 0] });
  parts.push(boxPart(0.36, 0.1, 0.22, [0, 4.96, 0.1]));
  // jamb strips + base + impost blocks
  for (const sx of [-1, 1]) {
    parts.push(boxPart(0.22, 3.35, 0.1, [sx * 1.91, 1.675, 0.05]));
    parts.push(boxPart(0.3, 0.42, 0.16, [sx * 1.91, 0.21, 0.08]));
    parts.push(boxPart(0.36, 0.14, 0.2, [sx * 1.91, 3.35, 0.1]));
    parts.push(boxPart(0.04, 3.35, 0.34, [sx * 1.78, 1.675, -0.17]));
  }
  // stone reveal barrel
  const reveal = archShell(1.795, 3.35, 0, -0.34, 32);
  parts.push({ geo: reveal });
  // bay panel frame
  const px = 1.78, py0 = 5.85, py1 = 7.75;
  parts.push(boxPart(0.08, py1 - py0, 0.06, [-px, (py0 + py1) / 2, 0.03]));
  parts.push(boxPart(0.08, py1 - py0, 0.06, [px, (py0 + py1) / 2, 0.03]));
  parts.push(boxPart(px * 2 + 0.08, 0.08, 0.06, [0, py1, 0.03]));
  parts.push(boxPart(px * 2 + 0.08, 0.08, 0.06, [0, py0, 0.03]));
  // molded pilasters framing every niche
  for (const sx of [-1, 1]) {
    const px = sx * 2.22;
    parts.push(boxPart(0.42, 7.95, 0.16, [px, 4.575, 0.08]));
    parts.push(boxPart(0.56, 0.6, 0.26, [px, 0.3, 0.13]));
    parts.push(boxPart(0.56, 0.3, 0.24, [px, 8.4, 0.12]));
    parts.push(boxPart(0.64, 0.1, 0.3, [px, 8.5, 0.15]));
  }
  const stone = mergeParts(parts);
  boxUV(stone, 1 / 2.2);
  return stone;
}


/* ------------------------------------------------------------------ */
/* Continuous entablature: architrave, meander frieze, dentils, cornice */
/* ------------------------------------------------------------------ */

const ENT_BASE = BALLROOM_DIMS.wallTop;
const ENT_BANDS: Array<{ y: number; h: number; d: number }> = [
  { y: 0.0, h: 0.15, d: 0.92 },
  { y: 0.15, h: 0.14, d: 0.98 },
  { y: 0.29, h: 0.14, d: 1.04 },
  { y: 0.43, h: 0.55, d: 0.98 },
  { y: 0.98, h: 0.12, d: 1.04 },
  { y: 1.1, h: 0.13, d: 1.14 },
  { y: 1.23, h: 0.11, d: 1.22 },
];

function Entablature({ a, b, stoneMat, meanderBase, coveMat, dy = 0 }: {
  a: [number, number];
  b: [number, number];
  stoneMat: THREE.Material;
  meanderBase: THREE.Texture;
  coveMat: THREE.Material;
  dy?: number;
}) {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const len = Math.hypot(dx, dz);
  const angle = -Math.atan2(dz, dx);
  const geo = useMemo(() => {
    const parts: GeoPart[] = ENT_BANDS.map((band) =>
      boxPart(len, band.h, band.d, [0, ENT_BASE + band.y + band.h / 2, band.d / 2])
    );
    return boxUV(mergeParts(parts), 1 / 2.2);
  }, [len]);
  const dentils = useMemo(() => {
    const out: Array<{ pos: [number, number, number]; size: [number, number, number] }> = [];
    const spacing = 0.36;
    const n = Math.max(1, Math.floor(len / spacing));
    for (let i = 0; i < n; i++) {
      out.push({
        pos: [-len / 2 + spacing * (i + 0.5), ENT_BASE + 1.04, 1.12],
        size: [0.12, 0.15, 0.16],
      });
    }
    return out;
  }, [len]);
  const meanderTex = useMemo(() => {
    const t = meanderBase.clone();
    t.needsUpdate = true;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(Math.max(1, len / 2.4), 1);
    return t;
  }, [meanderBase, len]);
  const meanderMat = useMemo(
    () => new THREE.MeshStandardMaterial({ map: meanderTex, roughness: 0.86, metalness: 0.0 }),
    [meanderTex]
  );
  if (len < 0.1) return null;
  return (
    <group position={[(a[0] + b[0]) / 2, dy, (a[1] + b[1]) / 2]} rotation={[0, angle, 0]}>
      <mesh geometry={geo} material={stoneMat} />
      <mesh position={[0, ENT_BASE + 0.7, 0.99]} material={meanderMat}>
        <planeGeometry args={[len, 0.52]} />
      </mesh>
      <InstancedBoxes items={dentils} mat={stoneMat} />
      <mesh position={[0, ENT_BASE + 1.31, 1.235]} material={coveMat}>
        <boxGeometry args={[len, 0.02, 0.012]} />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* One deep arched niche with slate interior and carved stone surround */
/* ------------------------------------------------------------------ */

function NicheGroup({ cx, north, art, label, stoneGeo, barrelGeo, rosetteGeo, stoneMat, stonePlain, slateMat, wainscotMat, baseMat, brassMat, ropeGeo, ropeMat }: {
  cx: number;
  north: boolean;
  art: ArtworkType;
  label: THREE.Texture;
  stoneGeo: THREE.BufferGeometry;
  barrelGeo: THREE.BufferGeometry;
  rosetteGeo: THREE.BufferGeometry;
  stoneMat: THREE.Material;
  stonePlain: THREE.Material;
  slateMat: THREE.Material;
  wainscotMat: THREE.Material;
  baseMat: THREE.Material;
  brassMat: THREE.Material;
  ropeGeo: THREE.BufferGeometry;
  ropeMat: THREE.Material;
}) {
  const faceZ = north ? BALLROOM_DIMS.faceZ1 : BALLROOM_DIMS.faceZ0;
  const rotY = north ? Math.PI : 0;
  const depth = BALLROOM_DIMS.nicheDepth;
  const labelY = art.position[1] - art.size[1] / 2 + 0.22;
  const labelX = Math.min(art.size[0] / 2 + 0.3, 1.46);
  return (
    <group position={[cx, 0, faceZ]} rotation={[0, rotY, 0]}>
      {/* slate-blue interior: back, sides, wainscot and green marble base */}
      <mesh position={[0, 2.6, -depth]} material={slateMat}>
        <planeGeometry args={[3.6, 5.2]} />
      </mesh>
      <mesh position={[-1.8, 2.6, -depth / 2]} rotation={[0, Math.PI / 2, 0]} material={slateMat}>
        <planeGeometry args={[depth, 5.2]} />
      </mesh>
      <mesh position={[1.8, 2.6, -depth / 2]} rotation={[0, -Math.PI / 2, 0]} material={slateMat}>
        <planeGeometry args={[depth, 5.2]} />
      </mesh>
      <mesh geometry={barrelGeo} material={stoneMat} />

      <mesh position={[0, 0.55, -depth + 0.012]} material={wainscotMat}>
        <planeGeometry args={[3.56, 1.0]} />
      </mesh>
      <mesh position={[-1.79, 0.55, -depth / 2]} rotation={[0, Math.PI / 2, 0]} material={wainscotMat}>
        <planeGeometry args={[depth - 0.04, 1.0]} />
      </mesh>
      <mesh position={[1.79, 0.55, -depth / 2]} rotation={[0, -Math.PI / 2, 0]} material={wainscotMat}>
        <planeGeometry args={[depth - 0.04, 1.0]} />
      </mesh>

      <mesh position={[0, 0.07, -depth + 0.03]} material={baseMat}>
        <boxGeometry args={[3.6, 0.14, 0.07]} />
      </mesh>
      <mesh position={[-1.79, 0.07, -depth / 2]} material={baseMat}>
        <boxGeometry args={[0.07, 0.14, depth]} />
      </mesh>
      <mesh position={[1.79, 0.07, -depth / 2]} material={baseMat}>
        <boxGeometry args={[0.07, 0.14, depth]} />
      </mesh>

      {/* carved limestone surround: archivolt, keystone, pilasters, bay panel */}
      <mesh geometry={stoneGeo} material={stoneMat} />
      <mesh geometry={rosetteGeo} material={stoneMat} position={[-1.72, 5.03, 0.07]} scale={0.3} />
      <mesh geometry={rosetteGeo} material={stoneMat} position={[1.72, 5.03, 0.07]} scale={0.3} />

      {/* arch-soffit spot aimed at the canvas */}
      <group position={[0, 4.9, -0.55]} rotation={[-2.76, 0, 0]}>
        <mesh position={[0, -0.16, 0]} material={brassMat}>
          <cylinderGeometry args={[0.012, 0.012, 0.32, 8]} />
        </mesh>
        <mesh>
          <cylinderGeometry args={[0.055, 0.075, 0.16, 12, 1, true]} />
          <meshBasicMaterial color="#171513" side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 0.081, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.058, 14]} />
          <meshBasicMaterial color="#FFD9A0" toneMapped={false} />
        </mesh>
      </group>

      {/* low brass stanchions with a sagging rope at the niche mouth */}
      <group position={[0, 0, 0.52]}>
        {([-1.45, 1.45] as const).map((x) => (
          <group key={x} position={[x, 0, 0]}>
            <mesh position={[0, 0.015, 0]} material={brassMat}>
              <cylinderGeometry args={[0.11, 0.13, 0.03, 20]} />
            </mesh>
            <mesh position={[0, 0.46, 0]} material={brassMat}>
              <cylinderGeometry args={[0.028, 0.028, 0.9, 12]} />
            </mesh>
            <mesh position={[0, 0.93, 0]} material={brassMat}>
              <sphereGeometry args={[0.045, 12, 10]} />
            </mesh>
          </group>
        ))}
        <mesh geometry={ropeGeo} material={ropeMat} />
      </group>

      {/* white collection label on the back wall beside the frame */}
      <group position={[labelX, labelY, -depth + 0.02]}>
        <mesh position={[0, 0, -0.006]} material={stonePlain}>
          <planeGeometry args={[0.29, 0.205]} />
        </mesh>
        <mesh>
          <planeGeometry args={[0.255, 0.175]} />
          <meshBasicMaterial map={label} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* End-wall aedicule: blue wall, stone frontispiece, paired columns    */
/* ------------------------------------------------------------------ */

function EndAedicule({ faceX, east, blueGeo, archGeo, archOuterGeo, pedimentGeo, tympanumGeo, stoneMat, stonePlain, slateMat }: {
  faceX: number;
  east: boolean;
  blueGeo: THREE.BufferGeometry;
  archGeo: THREE.BufferGeometry;
  archOuterGeo: THREE.BufferGeometry;
  pedimentGeo: THREE.BufferGeometry;
  tympanumGeo: THREE.BufferGeometry;
  stoneMat: THREE.Material;
  stonePlain: THREE.Material;
  slateMat: THREE.Material;
}) {
  const entGeo = useMemo(() => {
    const parts: GeoPart[] = [
      boxPart(7.84, 1.05, 0.9, [0, 6.525, 0.45]),
      boxPart(7.98, 0.17, 0.98, [0, 6.085, 0.49]),
      boxPart(8.06, 0.14, 1.02, [0, 6.98, 0.51]),
    ];
    for (let x = -3.84; x <= 3.84; x += 0.24) {
      parts.push(boxPart(0.09, 0.09, 0.14, [x, 6.855, 0.94]));
    }
    return boxUV(mergeParts(parts), 1 / 2.2);
  }, []);
  const pedGeo = useMemo(() => {
    const parts: GeoPart[] = [
      boxPart(8.12, 0.14, 1.08, [0, 7.0, 0.54]),
    ];
    return boxUV(mergeParts(parts), 1 / 2.2);
  }, []);
  const pedestalGeo = useMemo(() => {
    const parts: GeoPart[] = [];
    for (const sx of [-1, 1]) {
      const x = sx * 2.95;
      parts.push(boxPart(1.5, 1.55, 0.8, [x, 0.775, 0.45]));
      parts.push(boxPart(1.64, 0.12, 0.9, [x, 0.06, 0.45]));
      parts.push(boxPart(1.58, 0.12, 0.86, [x, 1.49, 0.45]));
    }
    return boxUV(mergeParts(parts), 1 / 2.2);
  }, []);
  const portalArch = useMemo(() => boxUV(archGeo.clone(), 1 / 2.2), [archGeo]);
  const portalArchOuter = useMemo(() => boxUV(archOuterGeo.clone(), 1 / 2.2), [archOuterGeo]);
  const columns: Array<[number, number]> = [
    [-3.25, 0.45], [-2.65, 0.45], [2.65, 0.45], [3.25, 0.45],
  ];
  return (
    <group position={[faceX, 0, 10]} rotation={[0, east ? -Math.PI / 2 : Math.PI / 2, 0]}>
      <mesh geometry={blueGeo} material={slateMat} />

      {/* stone portal surround on the blue field */}
      <mesh geometry={portalArch} material={stoneMat} position={[0, 3.2, 0.04]} />
      <mesh geometry={portalArchOuter} material={stoneMat} position={[0, 3.2, 0.03]} />
      {/* keystone sits inside the archivolt, not hanging into the opening */}
      <mesh position={[0, 5.33, 0.13]} material={stoneMat}>
        <boxGeometry args={[0.3, 0.52, 0.19]} />
      </mesh>
      <mesh position={[0, 5.62, 0.13]} material={stoneMat}>
        <boxGeometry args={[0.46, 0.1, 0.23]} />
      </mesh>
      {([-2.12, 2.12] as const).map((x) => (
        <mesh key={x} position={[x, 1.6, 0.06]} material={stoneMat}>
          <boxGeometry args={[0.26, 3.2, 0.12]} />
        </mesh>
      ))}

      {/* the west end is the visitor entrance: closed bronze doors in a dim
          vestibule, so the arch never opens onto empty space */}
      {!east && (
        <group position={[0, 0, -0.62]}>
          <mesh position={[0, 3.2, 0]}>
            <planeGeometry args={[5.2, 6.6]} />
            <meshStandardMaterial color="#15171a" roughness={0.95} side={THREE.DoubleSide} />
          </mesh>
          {([-1.02, 1.02] as const).map((x) => (
            <group key={x} position={[x, 0, 0.05]}>
              <mesh position={[0, 1.62, 0]}>
                <boxGeometry args={[1.96, 3.24, 0.12]} />
                <meshStandardMaterial color="#3b3126" roughness={0.62} metalness={0.18} />
              </mesh>
              {([-0.62, 0, 0.62] as const).map((ox) => (
                <mesh key={ox} position={[ox, 1.62, 0.07]}>
                  <boxGeometry args={[0.16, 2.72, 0.05]} />
                  <meshStandardMaterial color="#4a3d2f" roughness={0.6} metalness={0.2} />
                </mesh>
              ))}
              {([0.62, 2.2] as const).map((oy) => (
                <mesh key={oy} position={[0, oy, 0.07]}>
                  <boxGeometry args={[1.7, 0.14, 0.05]} />
                  <meshStandardMaterial color="#4a3d2f" roughness={0.6} metalness={0.2} />
                </mesh>
              ))}
              <mesh position={[x > 0 ? -0.12 : 0.12, 1.58, 0.12]}>
                <sphereGeometry args={[0.055, 12, 10]} />
                <meshStandardMaterial color="#b08a4a" roughness={0.3} metalness={0.75} />
              </mesh>
            </group>
          ))}
          <mesh position={[0, 3.62, 0.06]}>
            <boxGeometry args={[4.3, 0.34, 0.16]} />
            <meshStandardMaterial color="#3b3126" roughness={0.62} metalness={0.18} />
          </mesh>
        </group>
      )}

      {/* paired Corinthian columns on shared pedestals */}
      <mesh geometry={pedestalGeo} material={stoneMat} />
      {columns.map(([x, z]) => (
        <CorinthianColumn key={x} position={[x, 1.55, z]} height={4.45} radius={0.24} material={stonePlain} />
      ))}

      {/* aedicule entablature and pediment */}
      <mesh geometry={entGeo} material={stoneMat} />
      <mesh geometry={pedGeo} material={stoneMat} />
      <mesh geometry={pedimentGeo} material={stoneMat} position={[0, 7.05, 0]} />
      <mesh geometry={tympanumGeo} material={stonePlain} position={[0, 7.07, 0.905]} />
      {([-1, 1] as const).map((sx) => (
        <mesh key={sx} position={[sx * 1.96, 7.74, 0.47]} rotation={[0, 0, -sx * 0.339]} material={stonePlain}>
          <boxGeometry args={[4.18, 0.15, 1.0]} />
        </mesh>
      ))}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Leather bench                                                       */
/* ------------------------------------------------------------------ */

function Bench({ x, z, leatherMat, woodMat, buttonMat, buttonGeo }: {
  x: number;
  z: number;
  leatherMat: THREE.Material;
  woodMat: THREE.Material;
  buttonMat: THREE.Material;
  buttonGeo: THREE.BufferGeometry;
}) {
  const buttons = useMemo(() => {
    const out: Array<{ pos: [number, number, number]; scale: number }> = [];
    for (let ix = 0; ix < 4; ix++) {
      for (let iz = 0; iz < 2; iz++) {
        out.push({ pos: [-0.72 + ix * 0.48, 0.548, -0.13 + iz * 0.26], scale: 0.9 });
      }
    }
    return out;
  }, []);
  return (
    <group position={[x, 0, z]}>
      <Contact position={[0, 0.006, 0]} width={3.26} depth={1.42} />
      {([-0.22, 0.22] as const).map((oz) => (
        <mesh key={oz} position={[0, 0.36, oz]} material={woodMat}>
          <boxGeometry args={[2.02, 0.12, 0.1]} />
        </mesh>
      ))}
      {([-0.94, 0.94] as const).map((ox) => (
        <mesh key={ox} position={[ox, 0.36, 0]} material={woodMat}>
          <boxGeometry args={[0.1, 0.12, 0.58]} />
        </mesh>
      ))}
      {([[-0.94, -0.22], [-0.94, 0.22], [0.94, -0.22], [0.94, 0.22]] as const).map(([ox, oz]) => (
        <mesh key={ox + "-" + oz} position={[ox, 0.17, oz]} material={woodMat}>
          <boxGeometry args={[0.1, 0.34, 0.1]} />
        </mesh>
      ))}
      <mesh position={[0, 0.16, 0]} material={woodMat}>
        <boxGeometry args={[1.84, 0.06, 0.12]} />
      </mesh>
      <mesh position={[0, 0.46, 0]} material={leatherMat}>
        <boxGeometry args={[2.0, 0.16, 0.58]} />
      </mesh>
      <InstancedGeometry geo={buttonGeo} mat={buttonMat} items={buttons} />
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Small framed portraits on the east wall                             */
/* ------------------------------------------------------------------ */

const portraitBeadMat = new THREE.MeshStandardMaterial({ color: "#3a2d1c", roughness: 0.4, metalness: 0.65, shadowSide: THREE.DoubleSide });
const portraitGiltMat = new THREE.MeshStandardMaterial({ color: "#b08a4a", roughness: 0.3, metalness: 0.82, envMapIntensity: 1.25, shadowSide: THREE.DoubleSide });
const portraitSlipMat = new THREE.MeshStandardMaterial({ color: "#7c5f32", roughness: 0.45, metalness: 0.6, shadowSide: THREE.DoubleSide });
const portraitDarkMat = new THREE.MeshStandardMaterial({ color: "#20170f", roughness: 0.7, metalness: 0.1, shadowSide: THREE.DoubleSide });

function Portrait({ z, image, width, height, label, brassMat }: {
  z: number;
  image: string;
  width: number;
  height: number;
  label: THREE.Texture;
  brassMat: THREE.Material;
}) {
  const texture = useArtTexture(image);
  return (
    <group>
      <group position={[BALLROOM_DIMS.faceX1 - 0.05, PORTRAIT_Y, z]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh position={[0, 0, -0.035]} material={portraitBeadMat} castShadow receiveShadow>
          <planeGeometry args={[width + 0.18, height + 0.18]} />
        </mesh>
        <mesh position={[0, 0, -0.028]} material={portraitGiltMat} castShadow receiveShadow>
          <planeGeometry args={[width + 0.12, height + 0.12]} />
        </mesh>
        <mesh position={[0, 0, -0.022]} material={portraitSlipMat} castShadow receiveShadow>
          <planeGeometry args={[width + 0.05, height + 0.05]} />
        </mesh>
        {texture && (
          <mesh receiveShadow>
            <planeGeometry args={[width, height]} />
            <meshStandardMaterial map={texture} emissiveMap={texture} emissive="#ffffff" emissiveIntensity={0.28} roughness={0.78} metalness={0} envMapIntensity={0.4} />
          </mesh>
        )}
        <group position={[width / 2 + 0.28, -height / 2 + 0.14, 0.01]}>
          <mesh position={[0, 0, -0.006]} material={portraitDarkMat}>
            <planeGeometry args={[0.29, 0.205]} />
          </mesh>
          <mesh>
            <planeGeometry args={[0.255, 0.175]} />
            <meshBasicMaterial map={label} toneMapped={false} />
          </mesh>
        </group>
      </group>
      {/* slim brass picture light above the frame */}
      <mesh position={[BALLROOM_DIMS.faceX1 - 0.16, PORTRAIT_Y + height / 2 + 0.2, z]} rotation={[Math.PI / 2, 0, 0]} material={brassMat}>
        <cylinderGeometry args={[0.022, 0.022, width * 0.85, 10]} />
      </mesh>
      {([-0.32, 0.32] as const).map((oz) => (
        <mesh key={oz} position={[BALLROOM_DIMS.faceX1 - 0.1, PORTRAIT_Y + height / 2 + 0.2, z + oz]} rotation={[0, 0, Math.PI / 2]} material={brassMat}>
          <cylinderGeometry args={[0.012, 0.012, 0.16, 8]} />
        </mesh>
      ))}
    </group>
  );
}


/* ------------------------------------------------------------------ */
/* Large-scale plan geometry                                           */
/* ------------------------------------------------------------------ */

function makeSideWallFace() {
  const w = 29.76;
  const h = BALLROOM_DIMS.wallTop;
  const s = new THREE.Shape();
  s.moveTo(-w / 2, -0.2);
  s.lineTo(w / 2, -0.2);
  s.lineTo(w / 2, h);
  s.lineTo(-w / 2, h);
  s.closePath();
  for (const cx of ALCOVE_X) {
    const lx = cx - 15;
    const r = BALLROOM_DIMS.nicheR;
    const hole = new THREE.Path();
    hole.moveTo(lx - r, -0.19);
    hole.lineTo(lx - r, BALLROOM_DIMS.nicheSpring);
    hole.absarc(lx, BALLROOM_DIMS.nicheSpring, r, Math.PI, 0, true);
    hole.lineTo(lx + r, -0.19);
    hole.closePath();
    s.holes.push(hole);
  }
  return scaleUV(new THREE.ShapeGeometry(s, 48), 1 / 2.4);
}

function makePortalFaceGeo(width: number, height: number, r: number, springY: number, uv = 1 / 2.4) {
  const s = new THREE.Shape();
  s.moveTo(-width / 2, -0.2);
  s.lineTo(width / 2, -0.2);
  s.lineTo(width / 2, height);
  s.lineTo(-width / 2, height);
  s.closePath();
  const hole = new THREE.Path();
  hole.moveTo(-r, -0.19);
  hole.lineTo(-r, springY);
  hole.absarc(0, springY, r, Math.PI, 0, true);
  hole.lineTo(r, -0.19);
  hole.closePath();
  s.holes.push(hole);
  return scaleUV(new THREE.ShapeGeometry(s, 48), uv);
}

function makePedimentGeometry() {
  const s = new THREE.Shape();
  s.moveTo(-3.92, 0);
  s.lineTo(3.92, 0);
  s.lineTo(0, 1.38);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.9, bevelEnabled: false });
  return scaleUV(g, 1 / 2.2);
}

function makeTympanumGeometry() {
  const s = new THREE.Shape();
  s.moveTo(-3.3, 0);
  s.lineTo(3.3, 0);
  s.lineTo(0, 1.16);
  s.closePath();
  return new THREE.ShapeGeometry(s);
}

function makeLunetteTubeGeometry() {
  const pts: THREE.Vector3[] = [];
  const { phiMax, R, yc } = VAULT;
  for (let i = 0; i <= 32; i++) {
    const a = Math.PI / 2 + phiMax - (2 * phiMax * i) / 32;
    pts.push(new THREE.Vector3(R * Math.cos(a), yc + R * Math.sin(a), 0.05));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.055, 8, false);
}

/* ------------------------------------------------------------------ */
/* The ballroom                                                        */
/* ------------------------------------------------------------------ */

export function Ballroom() {
  const tex = useMemo(() => {
    const limestone = makeBallroomLimestoneTexture();
    limestone.colorSpace = THREE.SRGBColorSpace;
    limestone.anisotropy = 8;
    const bump = makeBallroomLimestoneBump();
    const ashlar = makeBallroomAshlarTexture();
    ashlar.colorSpace = THREE.SRGBColorSpace;
    ashlar.anisotropy = 8;
    const slate = makeSlatePlasterTexture();
    slate.colorSpace = THREE.SRGBColorSpace;
    slate.wrapS = slate.wrapT = THREE.RepeatWrapping;
    slate.repeat.set(1.4, 1.4);
    const floor = makeBallroomHerringboneTexture();
    floor.colorSpace = THREE.SRGBColorSpace;
    floor.repeat.set(25, 14.3333);
    const wainscot = makeWainscotTexture();
    wainscot.colorSpace = THREE.SRGBColorSpace;
    const base = makeGreenMarbleTexture();
    base.colorSpace = THREE.SRGBColorSpace;
    base.wrapS = base.wrapT = THREE.RepeatWrapping;
    base.repeat.set(2, 1);
    const leather = makeTuftedLeatherTexture();
    leather.colorSpace = THREE.SRGBColorSpace;
    leather.repeat.set(1.35, 1);
    const meander = makeMeanderTexture();
    meander.colorSpace = THREE.SRGBColorSpace;
    const rectSky = makeRectSkylightTexture();
    rectSky.colorSpace = THREE.SRGBColorSpace;
    const oculusSky = makeOculusTexture();
    oculusSky.colorSpace = THREE.SRGBColorSpace;
    const vault = makeVaultTexture(
      VAULT_COFFERS.map((c) => ({ x: c.x, z: c.z, s: c.s })),
      RECT_SKYLIGHTS.map((s) => ({ x: s.x, z: s.z, w: s.w, d: s.d })),
      { x: OCULUS.x, z: OCULUS.z, r: OCULUS.r }
    );
    vault.colorSpace = THREE.SRGBColorSpace;
    vault.anisotropy = 8;
    return { limestone, bump, ashlar, slate, floor, wainscot, base, leather, meander, rectSky, oculusSky, vault };
  }, []);

  const mats = useMemo(() => {
    const stone = new THREE.MeshStandardMaterial({
      map: tex.limestone, bumpMap: tex.bump, bumpScale: 0.012, roughness: 0.88, metalness: 0.02,
    });
    const stonePlain = new THREE.MeshStandardMaterial({ color: "#e3d8c4", roughness: 0.88, metalness: 0.02 });
    const ashlar = new THREE.MeshStandardMaterial({
      map: tex.ashlar, bumpMap: tex.bump, bumpScale: 0.014, roughness: 0.9, metalness: 0.02,
    });
    const slate = new THREE.MeshStandardMaterial({ map: tex.slate, roughness: 0.96, metalness: 0.0 });
    const wainscot = new THREE.MeshStandardMaterial({ map: tex.wainscot, roughness: 0.7, metalness: 0.03 });
    const base = new THREE.MeshStandardMaterial({ map: tex.base, roughness: 0.35, metalness: 0.12 });
    const floor = new THREE.MeshPhysicalMaterial({
      map: tex.floor, roughness: 0.52, metalness: 0.0,
      clearcoat: 0.55, clearcoatRoughness: 0.22, envMapIntensity: 0.7,
    });
    const vault = new THREE.MeshStandardMaterial({ map: tex.vault, roughness: 0.96, metalness: 0.0 });
    const cream = new THREE.MeshStandardMaterial({ color: "#e9dfca", roughness: 0.95, metalness: 0.0 });
    const creamDark = new THREE.MeshStandardMaterial({ color: "#d8cdb5", roughness: 0.95, metalness: 0.0 });
    const creamDouble = new THREE.MeshStandardMaterial({ color: "#e6dcc6", roughness: 0.95, side: THREE.DoubleSide });
    const leather = new THREE.MeshStandardMaterial({ map: tex.leather, roughness: 0.5, metalness: 0.02 });
    const wood = new THREE.MeshStandardMaterial({ color: "#2a1b12", roughness: 0.4, metalness: 0.04 });
    const brass = new THREE.MeshStandardMaterial({ color: "#b08a4a", roughness: 0.28, metalness: 0.78, envMapIntensity: 1.25 });
    const rope = new THREE.MeshStandardMaterial({ color: "#5a1f22", roughness: 0.85, metalness: 0.0 });
    const cove = new THREE.MeshBasicMaterial({ color: "#FFD9AE", toneMapped: false });
    const skyRect = new THREE.MeshBasicMaterial({ map: tex.rectSky, toneMapped: false });
    const skyOculus = new THREE.MeshBasicMaterial({ map: tex.oculusSky, toneMapped: false });
    return { stone, stonePlain, ashlar, slate, wainscot, base, floor, vault, cream, creamDark, creamDouble, leather, wood, brass, rope, cove, skyRect, skyOculus };
  }, [tex]);

  const geom = useMemo(() => {
    const sideFace = makeSideWallFace();
    const nicheStone = makeNicheStonePieces();
    const nicheBarrel = scaleUV(archShell(1.8, 3.35, -0.34, -BALLROOM_DIMS.nicheDepth, 32), 1 / 2.4);
    const blueEnd = makePortalFaceGeo(13.76, BALLROOM_DIMS.wallTop, 2.0, 3.2);
    const arch = boxUV(archBand(2.0, 2.34, 0.16), 1 / 2.2);
    const archOuter = boxUV(archBand(2.34, 2.48, 0.07), 1 / 2.2);
    const pediment = makePedimentGeometry();
    const tympanum = makeTympanumGeometry();
    const vault = makeVaultGeometry();
    const ribs = VAULT_RIBS_X.map((x) => makeRibGeometry(x));
    const lunette = makeLunetteGeometry();
    const lunetteTube = makeLunetteTubeGeometry();
    const rope = new THREE.TubeGeometry(
      new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(-1.45, 0.9, 0),
        new THREE.Vector3(0, 0.76, 0),
        new THREE.Vector3(1.45, 0.9, 0)
      ),
      28, 0.018, 6, false
    );
    const edges: number[] = [BALLROOM_DIMS.faceX0];
    for (const cx of NICHE_XS) {
      edges.push(cx - BALLROOM_DIMS.nicheR, cx + BALLROOM_DIMS.nicheR);
    }
    edges.push(BALLROOM_DIMS.faceX1);
    const stParts: GeoPart[] = [];
    for (let i = 0; i < edges.length; i += 2) {
      const x0 = edges[i], x1 = edges[i + 1];
      const len = x1 - x0;
      for (const z of [3.44, 16.56]) {
        stParts.push(boxPart(len, 0.6, 1.2, [(x0 + x1) / 2, 0.3, z]));
        stParts.push(boxPart(len, 0.06, 1.3, [(x0 + x1) / 2, 0.57, z]));
      }
    }
    const stylobate = boxUV(mergeParts(stParts), 1 / 2.2);
    return { sideFace, nicheStone, nicheBarrel, blueEnd, arch, archOuter, pediment, tympanum, vault, ribs, lunette, lunetteTube, rope, stylobate };
  }, []);

  const cofferGeo = useMemo(() => new THREE.TorusGeometry(0.43, 0.04, 4, 8), []);
  const rosetteGeo = useMemo(() => makeRosetteGeometry(), []);
  const buttonGeo = useMemo(() => new THREE.SphereGeometry(0.022, 8, 6), []);
  const cofferItems = useMemo(() => VAULT_COFFERS.map((c) => {
    const phi = vaultAngle(c.z);
    return {
      pos: [c.x, vaultPoint(c.x, c.z)[1] - 0.055 * Math.cos(phi), c.z - 0.055 * Math.sin(phi)] as [number, number, number],
      rot: [Math.PI / 2 + phi, 0, 0] as [number, number, number],
      scale: c.s,
    };
  }), []);
  const cofferRosettes = useMemo(
    () => cofferItems.map((it) => ({ ...it, scale: (it.scale as number) * 0.36 })),
    [cofferItems]
  );

  const labels = useMemo(() => {
    const m = new Map<string, THREE.Texture>();
    for (const a of ARTWORKS) {
      if (a.roomId !== "ballroom") continue;
      const t = makeLabelTexture(a.title, a.artist);
      t.colorSpace = THREE.SRGBColorSpace;
      m.set(a.id, t);
    }
    return m;
  }, []);
  const portraitLabels = useMemo(() => EAST_PORTRAITS.map((p) => {
    const t = makeLabelTexture(p.title, p.artist);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }), []);

  const arts = ARTWORKS.filter((a) => a.roomId === "ballroom");

  return (
    <group>
      {/* herringbone oak floor, carried into every niche */}
      <mesh position={[15, 0, 10]} rotation={[-Math.PI / 2, 0, 0]} material={mats.floor}>
        <planeGeometry args={[30, 17.2]} />
      </mesh>

      {/* ashlar side walls with five arched niche openings each */}
      <mesh geometry={geom.sideFace} material={mats.ashlar} position={[15, 0, BALLROOM_DIMS.faceZ0]} />
      <mesh geometry={geom.sideFace} material={mats.ashlar} position={[15, 0, BALLROOM_DIMS.faceZ1]} rotation={[0, Math.PI, 0]} />

      {NICHE_XS.map((cx) => {
        const north = arts.find((a) => Math.abs(a.position[0] - cx) < 0.01 && a.rotationY > 1);
        const south = arts.find((a) => Math.abs(a.position[0] - cx) < 0.01 && a.rotationY <= 1);
        return (
          <group key={cx}>
            {north && (
              <NicheGroup
                cx={cx} north art={north} label={labels.get(north.id)!}
                stoneGeo={geom.nicheStone} barrelGeo={geom.nicheBarrel} rosetteGeo={rosetteGeo}
                stoneMat={mats.stone} stonePlain={mats.stonePlain}
                slateMat={mats.slate} wainscotMat={mats.wainscot} baseMat={mats.base}
                brassMat={mats.brass} ropeGeo={geom.rope} ropeMat={mats.rope}
              />
            )}
            {south && (
              <NicheGroup
                cx={cx} north={false} art={south} label={labels.get(south.id)!}
                stoneGeo={geom.nicheStone} barrelGeo={geom.nicheBarrel} rosetteGeo={rosetteGeo}
                stoneMat={mats.stone} stonePlain={mats.stonePlain}
                slateMat={mats.slate} wainscotMat={mats.wainscot} baseMat={mats.base}
                brassMat={mats.brass} ropeGeo={geom.rope} ropeMat={mats.rope}
              />
            )}
          </group>
        );
      })}

      {/* continuous stylobate interrupted only by the niche openings */}
      <mesh geometry={geom.stylobate} material={mats.stone} />

      {/* giant-order Corinthian colonnade */}
      {[3.44, 16.56].map((z) => BALLROOM_COLUMN_X.map((x) => (
        <CorinthianColumn
          key={z + "-" + x}
          position={[x, BALLROOM_DIMS.colPedestal, z]}
          height={BALLROOM_DIMS.colTop - BALLROOM_DIMS.colPedestal}
          radius={0.36}
          material={mats.stonePlain}
        />
      )))}

      {/* continuous entablature on all four walls */}
      <Entablature a={[BALLROOM_DIMS.faceX0, BALLROOM_DIMS.faceZ0]} b={[BALLROOM_DIMS.faceX1, BALLROOM_DIMS.faceZ0]} stoneMat={mats.stone} meanderBase={tex.meander} coveMat={mats.cove} />
      <Entablature a={[BALLROOM_DIMS.faceX1, BALLROOM_DIMS.faceZ1]} b={[BALLROOM_DIMS.faceX0, BALLROOM_DIMS.faceZ1]} stoneMat={mats.stone} meanderBase={tex.meander} coveMat={mats.cove} />
      <Entablature a={[BALLROOM_DIMS.faceX0, BALLROOM_DIMS.faceZ1]} b={[BALLROOM_DIMS.faceX0, BALLROOM_DIMS.faceZ0]} stoneMat={mats.stone} meanderBase={tex.meander} coveMat={mats.cove} dy={0.004} />
      <Entablature a={[BALLROOM_DIMS.faceX1, BALLROOM_DIMS.faceZ0]} b={[BALLROOM_DIMS.faceX1, BALLROOM_DIMS.faceZ1]} stoneMat={mats.stone} meanderBase={tex.meander} coveMat={mats.cove} dy={0.004} />

      {/* west entrance and east portal aedicules */}
      <EndAedicule
        faceX={BALLROOM_DIMS.faceX0} east={false}
        blueGeo={geom.blueEnd} archGeo={geom.arch} archOuterGeo={geom.archOuter}
        pedimentGeo={geom.pediment} tympanumGeo={geom.tympanum}
        stoneMat={mats.stone} stonePlain={mats.stonePlain} slateMat={mats.slate}
      />
      <EndAedicule
        faceX={BALLROOM_DIMS.faceX1} east
        blueGeo={geom.blueEnd} archGeo={geom.arch} archOuterGeo={geom.archOuter}
        pedimentGeo={geom.pediment} tympanumGeo={geom.tympanum}
        stoneMat={mats.stone} stonePlain={mats.stonePlain} slateMat={mats.slate}
      />

      {/* flat plaster ceiling strips between cornice top and vault spring */}
      {([3.56, 16.44] as const).map((z) => (
        <mesh key={"ceil-strip-" + z} position={[15, 9.893, z]} rotation={[Math.PI / 2, 0, 0]} material={mats.cream}>
          <planeGeometry args={[29.76, 0.88]} />
        </mesh>
      ))}

      {/* cream clerestory returns closing the four upper corners */}
      {([BALLROOM_DIMS.faceX0, BALLROOM_DIMS.faceX1] as const).map((x) => (
        <group key={"corner-" + x}>
          {([3.56, 16.44] as const).map((z) => (
            <mesh
              key={z}
              position={[x, 10.645, z]}
              rotation={[0, x < 15 ? Math.PI / 2 : -Math.PI / 2, 0]}
              material={mats.cream}
            >
              <planeGeometry args={[0.88, 1.51]} />
            </mesh>
          ))}
        </group>
      ))}

      {/* two small portraits flanking the east portal */}
      {EAST_PORTRAITS.map((p, i) => (
        <Portrait
          key={p.id} z={p.z} image={p.image} width={p.size[0]} height={p.size[1]}
          label={portraitLabels[i]} brassMat={mats.brass}
        />
      ))}

      {/* coffered barrel vault */}
      <mesh geometry={geom.vault} material={mats.vault} />
      {geom.ribs.map((g, i) => (
        <mesh key={VAULT_RIBS_X[i]} geometry={g} material={mats.cream} />
      ))}
      <InstancedGeometry geo={rosetteGeo} mat={mats.stonePlain} items={cofferRosettes} />
      <InstancedGeometry geo={cofferGeo} mat={mats.stonePlain} items={cofferItems} />

      {/* rectangular coffered skylights */}
      {RECT_SKYLIGHTS.map((s) => (
        <group key={s.x} position={[s.x, 0, s.z]}>
          <mesh position={[0, 11.1, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.skyRect}>
            <planeGeometry args={[s.w, s.d]} />
          </mesh>
          <mesh position={[0, 11.22, -s.d / 2 - 0.08]} material={mats.cream}>
            <boxGeometry args={[s.w + 0.32, 0.36, 0.16]} />
          </mesh>
          <mesh position={[0, 11.22, s.d / 2 + 0.08]} material={mats.cream}>
            <boxGeometry args={[s.w + 0.32, 0.36, 0.16]} />
          </mesh>
          <mesh position={[-s.w / 2 - 0.08, 11.22, 0]} material={mats.cream}>
            <boxGeometry args={[0.16, 0.36, s.d + 0.3]} />
          </mesh>
          <mesh position={[s.w / 2 + 0.08, 11.22, 0]} material={mats.cream}>
            <boxGeometry args={[0.16, 0.36, s.d + 0.3]} />
          </mesh>
        </group>
      ))}

      {/* circular oculus at the crown */}
      <group position={[OCULUS.x, 0, OCULUS.z]}>
        <mesh position={[0, 11.08, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.skyOculus}>
          <circleGeometry args={[OCULUS.r, 48]} />
        </mesh>
        <mesh position={[0, 11.1, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.stonePlain}>
          <torusGeometry args={[1.37, 0.09, 8, 48]} />
        </mesh>
        <mesh position={[0, 11.24, 0]} material={mats.creamDouble}>
          <cylinderGeometry args={[1.44, 1.44, 0.34, 32, 1, true]} />
        </mesh>
      </group>

      {/* lunettes above the end cornices, each with an oval medallion */}
      {([BALLROOM_DIMS.faceX0, BALLROOM_DIMS.faceX1] as const).map((x, i) => (
        <group key={x} position={[x, 0, 10]} rotation={[0, i === 0 ? Math.PI / 2 : -Math.PI / 2, 0]}>
          <mesh geometry={geom.lunette} material={mats.cream} />
          <mesh geometry={geom.lunetteTube} material={mats.stonePlain} />
          <mesh position={[0, 10.52, 0.06]} scale={[1.6, 1, 1]} material={mats.creamDark}>
            <torusGeometry args={[0.56, 0.045, 8, 40]} />
          </mesh>
          <mesh position={[0, 10.52, 0.05]} scale={[1.6, 1, 1]} material={mats.creamDark}>
            <circleGeometry args={[0.47, 32]} />
          </mesh>
        </group>
      ))}

      {/* leather benches */}
      {BENCH_POSITIONS.map(([x, z]) => (
        <Bench key={x + "-" + z} x={x} z={z} leatherMat={mats.leather} woodMat={mats.wood} buttonMat={mats.wood} buttonGeo={buttonGeo} />
      ))}

    </group>
  );
}
