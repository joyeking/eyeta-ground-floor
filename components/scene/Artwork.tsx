"use client";
import { useThree, type ThreeEvent } from "@react-three/fiber";
import { useMemo } from "react";
import * as THREE from "three";
import { useArtTexture } from "@/lib/useArtTexture";
import type { Artwork as ArtworkType } from "@/data/rooms";
import { artZone } from "@/lib/lighting";
import { progressNearPoint } from "@/lib/route";
import { useGallery } from "@/lib/store";

/** Gilt frame colours: antique gold in the blue grand hall, warm brass in the midnight promenade. */
function frameColorFor(roomId: string) {
  if (roomId === "ballroom") return "#B08A4A";
  if (roomId === "promenade") return "#B48D55";
  return "#997447";
}

type FrameSet = {
  bead: THREE.MeshStandardMaterial;
  moulding: THREE.MeshStandardMaterial;
  slip: THREE.MeshStandardMaterial | null;
};

const frameCache = new Map<string, FrameSet>();

/**
 * Physically-lit frame materials: real metalness so the spotlights produce
 * specular glints on gilt mouldings and the environment map gives them depth.
 * shadowSide DoubleSide lets the flat planes cast a real shadow onto the wall.
 */
function frameMaterials(color: string, gilt: boolean): FrameSet {
  const key = color + (gilt ? "-gilt" : "-dark");
  const cached = frameCache.get(key);
  if (cached) return cached;
  const set: FrameSet = {
    bead: new THREE.MeshStandardMaterial({
      color: gilt ? "#3a2d1c" : "#1c1a17",
      roughness: 0.42,
      metalness: 0.6,
      shadowSide: THREE.DoubleSide,
    }),
    moulding: new THREE.MeshStandardMaterial({
      color,
      roughness: gilt ? 0.3 : 0.52,
      metalness: gilt ? 0.82 : 0.35,
      envMapIntensity: gilt ? 1.25 : 0.7,
      shadowSide: THREE.DoubleSide,
    }),
    slip: gilt
      ? new THREE.MeshStandardMaterial({
          color: "#6d5530",
          roughness: 0.46,
          metalness: 0.6,
          shadowSide: THREE.DoubleSide,
        })
      : null,
  };
  frameCache.set(key, set);
  return set;
}

export function Artwork({ art }: { art: ArtworkType }) {
  const scene = useThree(s => s.scene);
  // Fiber only picks meshes with event handlers. Check actual intervening
  // geometry on hover entry and click, without raycasting the room every frame.
  const blocked = (e: ThreeEvent<MouseEvent | PointerEvent>) => {
    const room = scene.getObjectByName("architecture");
    if (!room) return false;
    const ray = new THREE.Raycaster(e.ray.origin, e.ray.direction, 0.05, e.distance - 0.01);
    ray.camera = e.camera;
    return ray.intersectObject(room, true).some(hit => (hit.object as THREE.Mesh).isMesh);
  };
  const texture = useArtTexture(art.image);
  const inspect = useGallery((s) => s.inspect);
  const setHovered = useGallery((s) => s.setHovered);
  const inspectedId = useGallery((s) => s.inspectedId);
  const setDetailOpen = useGallery((s) => s.setDetailOpen);
  const anchor = useMemo(() => progressNearPoint(art.position[0], art.position[2]), [art.position]);
  const [w, h] = art.size;
  const frame = frameColorFor(art.roomId);
  const gilt = art.roomId !== "rotunda";
  const mats = frameMaterials(frame, gilt);

  return (
    <group
      position={art.position}
      rotation={[0, art.rotationY, 0]}
      onPointerOver={(e) => {
        e.stopPropagation();
        if (blocked(e)) return;
        document.body.style.cursor = "pointer";
        setHovered(art.id);
      }}
      onPointerOut={() => {
        document.body.style.cursor = "";
        setHovered(null);
      }}
      onClick={(e) => {
        if (e.delta > 6) return;
        e.stopPropagation();
        if (blocked(e)) return;
        if (inspectedId === art.id) setDetailOpen(true);
        else inspect(art.id, anchor, [art.position[0], art.position[1], art.position[2]]);
      }}
    >
      {/* slim dark outer bead + coloured moulding; lit by the zone spotlights,
          they cast a real shadow onto the wall behind the frame */}
      <mesh position={[0, 0, -0.062]} material={mats.bead} castShadow receiveShadow>
        <boxGeometry args={[w + (gilt ? 0.16 : 0.115), h + (gilt ? 0.16 : 0.115), 0.084]} />
      </mesh>
      <mesh position={[0, 0, -0.019]} material={mats.moulding} castShadow receiveShadow>
        <boxGeometry args={[w + (gilt ? 0.11 : 0.07), h + (gilt ? 0.11 : 0.07), 0.021]} />
      </mesh>
      {gilt && mats.slip && (
        <mesh position={[0, 0, -0.005]} material={mats.slip} castShadow receiveShadow>
          <planeGeometry args={[w + 0.05, h + 0.05]} />
        </mesh>
      )}
      {/* Mount only once the texture exists: a material compiled without a map
          stays untextured when the map is attached later. */}
      {texture && (
        <mesh receiveShadow>
          <planeGeometry args={[w, h]} />
          <meshStandardMaterial
            map={texture}
            emissiveMap={texture}
            emissive="#FFFFFF"
            emissiveIntensity={artZone(art) === "promenade" ? 0.68 : 0.34}
            roughness={0.86}
            metalness={0.0}
            envMapIntensity={0.4}
          />
        </mesh>
      )}
    </group>
  );
}
