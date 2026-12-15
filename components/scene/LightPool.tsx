"use client";
import { useMemo } from "react";
import * as THREE from "three";
import type { Artwork } from "@/data/rooms";

function makeGlow() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.18, "rgba(255,255,255,0.7)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

const trackMat = new THREE.MeshStandardMaterial({ color: "#2d2d2b", metalness: 0.55, roughness: 0.45 });
const housingMat = new THREE.MeshStandardMaterial({ color: "#b8b6b0", metalness: 0.7, roughness: 0.32 });
const emitterMat = new THREE.MeshBasicMaterial({ color: "#ffe9c9", toneMapped: false });

export function LightPool({ art, color }: { art: Artwork; color: string }) {
  const glow = useMemo(() => makeGlow(), []);
  const [x, y, z] = art.position;
  const top = y + art.size[1] / 2;
  const inward = useMemo(
    () => new THREE.Vector3(Math.sin(art.rotationY), 0, Math.cos(art.rotationY)),
    [art.rotationY]
  );
  const count = art.size[0] > 1.75 ? 2 : 1;
  const offsets = count === 1 ? [0] : [-art.size[0] * 0.28, art.size[0] * 0.28];
  const trackY = top + 0.5;
  // In the dark midnight-blue promenade the spotlights read strongly: add a soft wall wash behind each frame.
  const dark = art.roomId === "promenade";
  const museum = art.roomId === "ballroom";
  const back = art.bay === "partition" ? 0.04 : 0.075;

  return (
    <group>
      {/* Slim black gallery track above each frame — in addition to the lamp
          mounted to the arch top in alcoves/niches. */}
      <group position={[x + inward.x * 0.36, trackY, z + inward.z * 0.36]} rotation={[0, art.rotationY, 0]}>
        <mesh>
          <boxGeometry args={[art.size[0] + 0.4, 0.035, 0.08]} />
          <primitive object={trackMat} attach="material" />
        </mesh>
        {offsets.map((offset) => (
          <group key={offset} position={[offset, 0, 0]}>
            <mesh position={[0, -0.1, 0]}>
              <cylinderGeometry args={[0.012, 0.012, 0.2, 8]} />
              <primitive object={trackMat} attach="material" />
            </mesh>
            <mesh position={[0, -0.26, -0.035]} rotation={[0.5, 0, 0]}>
              <cylinderGeometry args={[0.055, 0.075, 0.16, 16, 1, true]} />
              <primitive object={housingMat} attach="material" />
            </mesh>
            <mesh position={[0, -0.34, -0.07]}>
              <sphereGeometry args={[0.038, 10, 10]} />
              <primitive object={emitterMat} attach="material" />
            </mesh>
            <sprite position={[0, -0.35, -0.075]} scale={[0.32, 0.32, 1]}>
              <spriteMaterial
                map={glow}
                color={color}
                transparent
                opacity={0.3}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
                toneMapped={false}
              />
            </sprite>
          </group>
        ))}
      </group>

      {/* Warm-neutral light tucked just behind the top edge of the frame. */}
      <group position={[x + inward.x * 0.02, top + 0.035, z + inward.z * 0.02]} rotation={[0, art.rotationY, 0]}>
        <mesh>
          <planeGeometry args={[art.size[0] * 0.92, 0.012]} />
          <meshBasicMaterial color={color} transparent opacity={0.35} toneMapped={false} />
        </mesh>
        <sprite position={[0, 0.02, -0.01]} scale={[art.size[0] * 1.05, 0.28, 1]}>
          <spriteMaterial
            map={glow}
            color={color}
            transparent
            opacity={0.1}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </sprite>
      </group>

      {/* Soft warm wash on the wall around the frame. */}
      <mesh position={[x + inward.x * 0.05, top + 0.24, z + inward.z * 0.05]} rotation={[0, art.rotationY, 0]}>
        <planeGeometry args={[art.size[0] + 0.5, 0.62]} />
        <meshBasicMaterial
          map={glow}
          color={color}
          transparent
          opacity={dark ? 0.2 : museum ? 0.32 : 0.1}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      {/* Dark-room / museum spotlight pool on the wall behind the work. */}
      {(dark || museum) && (
        <mesh
          position={[x - inward.x * back, 0.2, z - inward.z * back]}
          rotation={[0, art.rotationY, 0]}
        >
          <planeGeometry args={[art.size[0] + (museum ? 2.2 : 2.7), art.size[1] + (museum ? 2.4 : 2.9)]} />
          <meshBasicMaterial
            map={glow}
            color={museum ? "#FFF4E3" : "#FFD7A2"}
            transparent
            opacity={museum ? 0.22 : 0.3}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      )}

      {/* Museum ceiling spot beam for ballroom works. */}
      {museum && (
        <mesh position={[x, top + 1.6, z]} rotation={[0, art.rotationY, 0]}>
          <coneGeometry args={[0.85, 3.2, 24, 1, true]} />
          <meshBasicMaterial color="#FFF6EA" transparent opacity={0.04} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
      )}

      {/* Faint warm reflection on the polished floor. */}
      <mesh position={[x + inward.x * 1.05, 0.012, z + inward.z * 1.05]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.6, 2]} />
        <meshBasicMaterial
          map={glow}
          color="#ffe3bb"
          transparent
          opacity={dark ? 0.17 : museum ? 0.12 : 0.09}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}