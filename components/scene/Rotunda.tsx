"use client";

import { Contact } from "./Contact";
import { useMemo } from "react";
import * as THREE from "three";
import { ROTUNDA } from "@/data/rooms";
import { makeOculusTexture, makeStoneSlabTexture } from "@/lib/textures";
import { boxPart, mergeParts } from "./Classical";
import { NicheSpot } from "./LightPool";
import { Sculpture } from "./Sculpture";

const { centre: [cx, cz], radius, ceiling } = ROTUNDA;
const step = Math.PI / 6;
const face = 8.17;
const halfBay = face * Math.tan(step / 2);
const spring = 3.05;
const crown = 5.42;
const rise = 4.3;
const opening = 2.55;
const lip = Math.acos(opening / radius);
const glassY = ceiling + rise * Math.sin(lip);

// One continuous intrados. Each coffer steps back along the surface normal;
// the uncut strips between the recesses form the ribs, even at the crown.
function cofferedDome() {
  const pos: number[] = [], colors: number[] = [], indices: number[] = [];
  const bays = 24, courses = 5;
  const profile = [0, 0.065, 0.09, 0.135, 0.17, 0.33, 0.5, 0.67, 0.83, 0.865, 0.91, 0.935, 1];
  for (let row = 0; row < courses; row++) {
    for (let bay = 0; bay < bays; bay++) {
      for (const [i, v] of profile.entries()) {
        const t = lip * (row + v) / courses;
        const r = radius * Math.cos(t);
        const y = rise * Math.sin(t);
        const normal = new THREE.Vector2(Math.cos(t) / radius, Math.sin(t) / rise).normalize();
        for (const [j, u] of profile.entries()) {
          const angle = Math.PI * 2 * (bay + u) / bays;
          const edge = Math.min(i, j, profile.length - 1 - i, profile.length - 1 - j);
          const d = [0, 0, 0.065, 0.065, 0.15][Math.min(4, edge)];
          const ao = [1.1, 1.1, 0.76, 0.96, 0.6, 0.86, 0.91][edge];
          const k = pos.length / 3;
          pos.push((r + normal.x * d) * Math.cos(angle), ceiling + y + normal.y * d,
            (r + normal.x * d) * Math.sin(angle));
          colors.push(ao, ao, ao);
          if (i && j) {
            const p = k - profile.length;
            indices.push(p - 1, p, k, p - 1, k, k - 1);
          }
        }
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// A full depth cut through the drum, including jambs and soffit.
function archBay(r: number) {
  const shape = new THREE.Shape();
  shape.moveTo(-halfBay, 0);
  shape.lineTo(-r, 0);
  shape.lineTo(-r, spring);
  shape.absarc(0, spring, r, Math.PI, 0, true);
  shape.lineTo(r, 0);
  shape.lineTo(halfBay, 0);
  shape.lineTo(halfBay, crown);
  shape.lineTo(-halfBay, crown);
  shape.closePath();
  const band = new THREE.Shape();
  band.absarc(0, spring, r, 0, Math.PI, false);
  band.absarc(0, spring, r + 0.19, Math.PI, 0, true);
  band.closePath();
  const moulding = mergeParts([
    { geo: new THREE.ExtrudeGeometry(band, { depth: 0.09, bevelSize: 0.018, bevelThickness: 0.018, bevelSegments: 2 }) },
    ...[-1, 1].flatMap(s => [
      boxPart(0.19, spring, 0.1, [s * (r + 0.095), spring / 2, 0.04]),
      boxPart(0.29, 0.13, 0.18, [s * (r + 0.095), spring - 0.065, 0.06]),
    ]),
    boxPart(0.24, 0.29, 0.16, [0, spring + r + 0.115, 0.06]),
  ]);
  return {
    wall: new THREE.ExtrudeGeometry(shape, { depth: 0.53, bevelEnabled: false, curveSegments: 28 }).translate(0, 0, -0.53),
    moulding,
  };
}

export function Rotunda() {
  const m = useMemo(() => {
    const slabs = makeStoneSlabTexture();
    slabs.wrapS = slabs.wrapT = THREE.RepeatWrapping;
    slabs.repeat.set(5, 5);
    const stone = (color: string) => new THREE.MeshStandardMaterial({ color, roughness: 0.83, side: THREE.DoubleSide });
    const glass = makeOculusTexture();
    glass.colorSpace = THREE.SRGBColorSpace;
    return {
      trim: stone("#E4D7BE"), wall: stone("#BCAD95"), recess: stone("#9B8B76"),
      base: stone("#423F38"), marble: stone("#E3DAC9"),
      metal: new THREE.MeshStandardMaterial({ color: "#AA814A", metalness: 0.72, roughness: 0.32 }),
      floor: new THREE.MeshStandardMaterial({ map: slabs, color: "#E1D8C9", roughness: 0.43 }),
      glass: new THREE.MeshBasicMaterial({ map: glass, toneMapped: false }),
      cove: new THREE.MeshBasicMaterial({ color: "#FFE4BB", toneMapped: false }),
      dome: cofferedDome(), arch: archBay(1.61), portal: archBay(1.87),
      pier: mergeParts([
        boxPart(0.51, 0.26, 0.42, [0, 0.13, 0]),
        boxPart(0.41, 0.12, 0.38, [0, 0.32, 0]),
        boxPart(0.33, 4.68, 0.33, [0, 2.72, 0]),
        boxPart(0.4, 0.08, 0.4, [0, 5.1, 0]),
        boxPart(0.48, 0.16, 0.44, [0, 5.22, 0]),
        boxPart(0.59, 0.12, 0.5, [0, 5.36, 0]),
      ]),
    };
  }, []);
  return (
    <group position={[cx, 0, cz]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} material={m.floor}>
        <circleGeometry args={[radius, 120]} />
      </mesh>
      <Contact position={[0, 0.013, 0]} width={7.6} />
      <Contact position={[0, 0.298, 0]} width={3.24} />
      <Contact position={[0, 0.973, 0]} width={1.32} depth={0.95} />
      {[2.54, 2.64, 6.93, 7.04].map(r => (
        <mesh key={r} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.014, 0]} material={m.metal}>
          <ringGeometry args={[r, r + 0.035, 120]} />
        </mesh>
      ))}
      {Array.from({ length: 12 }, (_, i) => {
        const portal = i % 6 === 0;
        const arch = portal ? m.portal : m.arch;
        return (
          <group key={i} rotation={[0, -Math.PI / 2 - i * step, 0]}>
            <mesh geometry={arch.wall} position={[0, 0, -face]} material={m.wall} />
            <mesh geometry={arch.moulding} position={[0, 0, -face]} material={m.trim} />
            <group rotation={[0, -step / 2, 0]}>
              <mesh position={[0, 0, -8.36]} geometry={m.pier} material={m.trim} />
            </group>
            {!portal && (
              <>
                <mesh material={m.recess} position={[0, crown / 2, -8.72]}>
                  <boxGeometry args={[3.57, crown, 0.04]} />
                </mesh>
                <mesh material={m.base} position={[0, 0.08, -8.43]}>
                  <boxGeometry args={[3.24, 0.16, 0.55]} />
                </mesh>
                <mesh position={[0, 4.43, -7.96]} material={m.metal}>
                  <boxGeometry args={[0.044, 0.044, 0.83]} />
                </mesh>
                <mesh position={[0, 4.54, -8.31]} material={m.metal}>
                  <cylinderGeometry args={[0.03, 0.03, 0.24, 12]} />
                </mesh>
                {i === 10 && (
                  <>
                  <NicheSpot />
                  <group position={[0, 0, -8.02]}>
                    <mesh position={[0, 0.56, 0]} material={m.marble}>
                      <cylinderGeometry args={[0.42, 0.46, 1.12, 48]} />
                    </mesh>
                    <group position={[0, 1.12, 0]}><Sculpture form="arc" scale={0.92} rotation={1.48} /></group>
                  </group>
                  </>
                )}
              </>
            )}
          </group>
        );
      })}
      {/* Circular entablature and clerestory above the twelve flat bays. */}
      {([
        [8.04, 5.42, 0.13, m.trim], [7.92, 5.55, 0.1, m.trim], [8.12, 5.65, 0.38, m.wall],
        [8.02, 6.03, 0.08, m.metal], [7.88, 6.11, 0.16, m.trim], [8.0, 6.27, 0.048, m.cove],
        [8.49, 6.318, 1.16, m.wall], [8.4, 7.478, 0.12, m.trim], [8.27, 7.598, 0.202, m.trim],
        [opening - 0.06, glassY - 0.2, 0.22, m.trim], [opening - 0.08, glassY - 0.23, 0.035, m.metal],
      ] as const).map(([r, y, h, mat]) => (
        <mesh key={y} position={[0, y + h / 2, 0]} material={mat}>
          <latheGeometry args={[[[r, h / 2], [r, -h / 2], [r + (r < 3 ? 0.33 : 0.75), -h / 2], [r + (r < 3 ? 0.33 : 0.75), h / 2], [r, h / 2]].map(([x, z]) => new THREE.Vector2(x, z)), 120]} />
        </mesh>
      ))}
      <mesh geometry={m.dome}>
        <meshStandardMaterial color="#EDE0C7" vertexColors side={THREE.DoubleSide} roughness={0.94} />
      </mesh>
      <mesh position={[0, glassY, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.glass}>
        <circleGeometry args={[opening, 96]} />
      </mesh>
      {([
        [2.4, 0.01, 0.12, m.wall], [2.34, 0.13, 0.045, m.trim], [1.88, 0.175, 0.12, m.marble],
        [0.98, 0.295, 0.09, m.metal], [0.92, 0.385, 0.54, m.base], [0.94, 0.925, 0.045, m.metal],
      ] as const).map(([r, y, h, mat]) => (
        <mesh key={r} position={[0, y + h / 2, 0]} material={mat}>
          <cylinderGeometry args={[r, r, h, 96]} />
        </mesh>
      ))}
      <group position={[0, 0.97, 0]}><Sculpture /></group>
    </group>
  );
}