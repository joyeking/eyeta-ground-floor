"use client";
import { useMemo } from "react";
import * as THREE from "three";
import { MeshReflectorMaterial } from "@react-three/drei";
import { SPACES, DOORWAYS, ARTWORKS } from "@/data/rooms";
import { generateWalls } from "@/lib/geometry";
import {
  makeCeilingPanelTexture,
  makeCoveTexture,
  makeFloorPlanTexture,
} from "@/lib/textures";

type Panel = { x: number; z: number; rotation: number };

export function FloorPlan() {
  const walls = useMemo(() => generateWalls(SPACES, DOORWAYS), []);

  const wallMaterials = useMemo(
    () =>
      new Map(
        SPACES.map((s) => [
          s.id,
          new THREE.MeshStandardMaterial({
            color: s.palette.wall,
            roughness: 0.94,
            metalness: 0,
            side: THREE.DoubleSide,
          }),
        ])
      ),
    []
  );

  const bounds = useMemo(
    () => ({
      minX: Math.min(...SPACES.map((s) => s.min[0])) - 0.6,
      maxX: Math.max(...SPACES.map((s) => s.max[0])) + 0.6,
      minZ: Math.min(...SPACES.map((s) => s.min[1])) - 0.6,
      maxZ: Math.max(...SPACES.map((s) => s.max[1])) + 0.6,
    }),
    []
  );

  const floorTexture = useMemo(() => makeFloorPlanTexture(bounds, SPACES), [bounds]);
  const ceilingTextures = useMemo(
    () =>
      new Map(
        SPACES.map((s) => [
          s.id,
          makeCeilingPanelTexture(s.max[0] - s.min[0], s.max[1] - s.min[1]),
        ])
      ),
    []
  );

  const coveTexture = useMemo(() => makeCoveTexture(), []);

  const baseboard = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#aaa79f", roughness: 0.85, metalness: 0 }),
    []
  );
  const trackMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#242423", metalness: 0.5, roughness: 0.5 }),
    []
  );
  const spotMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#b8b6b0", metalness: 0.7, roughness: 0.32 }),
    []
  );
  const bulbMat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: "#fff6e9", toneMapped: false }),
    []
  );
  const coveStrip = useMemo(
    () => new THREE.MeshBasicMaterial({ color: "#ffe2dc", toneMapped: false }),
    []
  );
  const coveWash = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: coveTexture,
        transparent: true,
        opacity: 0.5,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    [coveTexture]
  );

  return (
    <group>
      {/* Polished floor: pale concrete grids, oak boards in the long hall, faint reflections. */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[(bounds.minX + bounds.maxX) / 2, 0, (bounds.minZ + bounds.maxZ) / 2]}
      >
        <planeGeometry args={[bounds.maxX - bounds.minX, bounds.maxZ - bounds.minZ]} />
        <MeshReflectorMaterial
          map={floorTexture}
          resolution={512}
          blur={[180, 60]}
          mixBlur={1.1}
          mixStrength={2.5}
          mirror={0.12}
          depthScale={0.45}
          minDepthThreshold={0.6}
          maxDepthThreshold={1.5}
          color="#c4b096"
          metalness={0.12}
          roughness={0.6}
        />
      </mesh>

      {SPACES.map((space) => {
        const cx = (space.min[0] + space.max[0]) / 2;
        const cz = (space.min[1] + space.max[1]) / 2;
        const w = space.max[0] - space.min[0];
        const d = space.max[1] - space.min[1];
        const h = space.ceiling;

        return (
          <group key={space.id}>
            {/* Plain white ceiling with black track lighting. */}
            <mesh position={[cx, h, cz]} rotation={[Math.PI / 2, 0, 0]}>
              <planeGeometry args={[w, d]} />
              <meshBasicMaterial map={ceilingTextures.get(space.id)} toneMapped={false} />
            </mesh>

            {/* Long black ceiling tracks with small spots. */}
            {[0.32, 0.68].map((f, j) => {
                const tz = space.min[1] + d * f;
                return (
                  <group key={j}>
                    <mesh position={[cx, h - 0.05, tz]} material={trackMat}>
                      <boxGeometry args={[w - 0.5, 0.035, 0.055]} />
                    </mesh>
                    {[0.22, 0.5, 0.78].map((u, k) => (
                      <group key={k} position={[space.min[0] + w * u, h - 0.14, tz]}>
                        <mesh position={[0, -0.02, 0]} material={trackMat}>
                          <cylinderGeometry args={[0.012, 0.012, 0.14, 8]} />
                        </mesh>
                        <mesh position={[0, -0.12, 0]} rotation={[0.35, 0, 0]} material={spotMat}>
                          <cylinderGeometry args={[0.038, 0.052, 0.11, 12, 1, true]} />
                        </mesh>
                        <mesh position={[0, -0.18, 0]} material={bulbMat}>
                          <sphereGeometry args={[0.024, 8, 8]} />
                        </mesh>
                      </group>
                    ))}
                  </group>
                );
              })}

            {/* Cove light where each wall meets the ceiling. */}
            {[
              { pos: [cx, h - 0.075, space.min[1] + 0.07] as const, rot: 0, len: w },
              { pos: [cx, h - 0.075, space.max[1] - 0.07] as const, rot: Math.PI, len: w },
              { pos: [space.min[0] + 0.07, h - 0.075, cz] as const, rot: Math.PI / 2, len: d },
              { pos: [space.max[0] - 0.07, h - 0.075, cz] as const, rot: -Math.PI / 2, len: d },
            ].map(({ pos, rot, len }, i) => (
              <group key={i} position={[pos[0], pos[1], pos[2]]} rotation={[0, rot, 0]}>
                <mesh>
                  <planeGeometry args={[len, 0.055]} />
                  <primitive object={coveStrip} attach="material" />
                </mesh>
                <mesh position={[0, -0.42, 0.012]}>
                  <planeGeometry args={[len, 0.8]} />
                  <primitive object={coveWash} attach="material" />
                </mesh>
              </group>
            ))}
          </group>
        );
      })}

      {walls.map((seg) => (
        <group key={seg.id}>
          <mesh position={[seg.x, seg.height / 2, seg.z]} material={wallMaterials.get(seg.roomId)}>
            <boxGeometry args={[seg.width, seg.height, seg.depth]} />
          </mesh>
          <mesh position={[seg.x, 0.055, seg.z]} material={baseboard}>
            <boxGeometry args={[seg.width + 0.02, 0.11, seg.depth + 0.02]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}