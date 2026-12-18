"use client";
import { useMemo } from "react";
import * as THREE from "three";
import type { Artwork } from "@/data/rooms";
import { artLightPlacement, artZone } from "@/lib/lighting";

let glowTex: THREE.Texture | null = null;
function getGlow() {
  if (glowTex) return glowTex;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.18, "rgba(255,255,255,0.7)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  glowTex = new THREE.CanvasTexture(canvas);
  glowTex.needsUpdate = true;
  return glowTex;
}

const pendantMat = new THREE.MeshStandardMaterial({ color: "#232220", metalness: 0.6, roughness: 0.42 });
const housingMat = new THREE.MeshStandardMaterial({ color: "#2b2a28", metalness: 0.55, roughness: 0.38 });
const emitterMat = new THREE.MeshBasicMaterial({ color: "#FFE9C9", toneMapped: false });
const brassMat = new THREE.MeshStandardMaterial({ color: "#b08a4a", metalness: 0.78, roughness: 0.26 });
const brassEmitterMat = new THREE.MeshBasicMaterial({ color: "#FFE7C6", toneMapped: false });

/**
 * Slim brass picture light on the ballroom niche wall: horizontal tube on two
 * brackets with a warm emitter strip. Purely the fitting — the actual light
 * comes from the soffit spotlight co-located with the niche arch lamp.
 */
function BallroomPictureLight({ art, glow }: { art: Artwork; glow: THREE.Texture }) {
  const [x, y, z] = art.position;
  const [w, h] = art.size;
  const top = y + h / 2;
  const ix = Math.sin(art.rotationY);
  const iz = Math.cos(art.rotationY);
  const wallX = x - ix * 0.06;
  const wallZ = z - iz * 0.06;
  return (
    <group position={[wallX, top + 0.27, wallZ]} rotation={[0, art.rotationY, 0]}>
      {([-0.3, 0.3] as const).map((sx) => (
        <mesh key={sx} position={[sx * w, 0, 0.13]} material={brassMat}>
          <boxGeometry args={[0.024, 0.024, 0.28]} />
        </mesh>
      ))}
      <mesh position={[0, 0, 0.27]} rotation={[0, 0, Math.PI / 2]} material={brassMat}>
        <cylinderGeometry args={[0.022, 0.022, w * 0.82, 12]} />
      </mesh>
      {([-0.41, 0.41] as const).map((sx) => (
        <mesh key={sx} position={[sx * w, 0, 0.27]} material={brassMat}>
          <sphereGeometry args={[0.032, 10, 8]} />
        </mesh>
      ))}
      <mesh position={[0, -0.03, 0.27]} material={brassEmitterMat}>
        <boxGeometry args={[w * 0.76, 0.014, 0.036]} />
      </mesh>
      <sprite position={[0, -0.09, 0.3]} scale={[w * 0.9, 0.3, 1]}>
        <spriteMaterial
          map={glow}
          color="#FFD9AE"
          transparent
          opacity={0.22}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </sprite>
    </group>
  );
}

/**
 * Ceiling pendant gallery spot used in the long hall and the promenade:
 * canopy, slim stem and an angled cylindrical head whose lens sits exactly
 * where the zone spotlight is (lib/lighting.ts artLightPlacement).
 */
function PendantSpot({ place, glow, color }: { place: ReturnType<typeof artLightPlacement>; glow: THREE.Texture; color: string }) {
  const { pos, target, ceiling = 6 } = place;
  const quat = useMemo(() => {
    const dir = new THREE.Vector3(target[0] - pos[0], target[1] - pos[1], target[2] - pos[2]).normalize();
    return new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  }, [pos, target]);
  const stemLen = Math.max(0.05, ceiling - pos[1]);
  return (
    <group>
      {/* ceiling canopy + stem */}
      <mesh position={[pos[0], ceiling - 0.02, pos[2]]} material={pendantMat}>
        <cylinderGeometry args={[0.06, 0.075, 0.04, 14]} />
      </mesh>
      <mesh position={[pos[0], pos[1] + stemLen / 2 + 0.02, pos[2]]} material={pendantMat}>
        <cylinderGeometry args={[0.012, 0.012, stemLen, 8]} />
      </mesh>
      {/* angled lamp head; local +Y points along the beam toward the canvas */}
      <group position={pos} quaternion={quat}>
        <mesh material={housingMat}>
          <cylinderGeometry args={[0.058, 0.082, 0.2, 18]} />
        </mesh>
        <mesh position={[0, -0.1, 0]} material={pendantMat}>
          <sphereGeometry args={[0.05, 12, 8]} />
        </mesh>
        <mesh position={[0, 0.101, 0]} rotation={[-Math.PI / 2, 0, 0]} material={emitterMat}>
          <circleGeometry args={[0.05, 18]} />
        </mesh>
        <sprite position={[0, 0.14, 0]} scale={[0.42, 0.42, 1]}>
          <spriteMaterial
            map={glow}
            color={color}
            transparent
            opacity={0.34}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </sprite>
      </group>
    </group>
  );
}

/**
 * Visible light fittings for each artwork. All surface lighting and shadows
 * now come from the real spotlights in LightingRig — no additive wash planes.
 */
export function LightPool({ art, color }: { art: Artwork; color: string }) {
  const glow = useMemo(() => getGlow(), []);
  const zone = artZone(art);
  if (zone === "ballroom") return <BallroomPictureLight art={art} glow={glow} />;
  return <PendantSpot place={artLightPlacement(art)} glow={glow} color={color} />;
}

export function NicheSpot() {
  return <PendantSpot glow={getGlow()} color="#FFDFBE" place={{ kind: "arch", ceiling: 4.43, pos: [0, 4.2, -7.62], target: [0, 1.65, -8.02] }} />;
}
