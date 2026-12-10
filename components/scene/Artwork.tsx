"use client";
import { useMemo } from "react";
import { useTexture } from "@react-three/drei";
import * as THREE from "three";
import type { Artwork as ArtworkType } from "@/data/rooms";
import { progressNearPoint } from "@/lib/route";
import { useGallery } from "@/lib/store";
import { makePanelGlowTexture } from "@/lib/textures";

export function Artwork({ art }: { art: ArtworkType }) {
  const texture = useTexture(art.image);
  const glow = useMemo(() => makePanelGlowTexture(), []);
  const inspect = useGallery((s) => s.inspect);
  const setHovered = useGallery((s) => s.setHovered);
  const inspectedId = useGallery((s) => s.inspectedId);
  const setDetailOpen = useGallery((s) => s.setDetailOpen);
  const anchor = useMemo(() => progressNearPoint(art.position[0], art.position[2]), [art.position]);
  const [w, h] = art.size;
  // Fixed architectural bay sizes — proportional to the setting, not the frame.
  // Alcoves/niches get a tall lit recess panel; curved partitions are bare linen.
  const bays =
    art.bay === "alcove" || art.bay === "niche"
      ? []
        : art.bay === "partition"
          ? []
          : [{ offset: 0, width: 2.7, height: 2.65, dy: 0 }];

  texture.colorSpace = "srgb";
  texture.anisotropy = 4;

  return (
    <group
      position={art.position}
      rotation={[0, art.rotationY, 0]}
      onPointerOver={(e) => {
        e.stopPropagation();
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
        if (inspectedId === art.id) setDetailOpen(true);
        else inspect(art.id, anchor, [art.position[0], art.position[1], art.position[2]]);
      }}
    >
      {/* Standard lit exhibition bays with concealed vertical LEDs. */}
      {bays.map((bay, bayIndex) => (
        <group key={bayIndex} position={[bay.offset, (bay as { dy?: number }).dy ?? 0, -0.055]}>
          <mesh position={[0.035, -0.035, -0.008]}>
            <planeGeometry args={[bay.width + 0.16, bay.height + 0.16]} />
            <meshBasicMaterial color="#000000" transparent opacity={0.07} depthWrite={false} />
          </mesh>
          <mesh>
            <planeGeometry args={[bay.width, bay.height]} />
            <meshBasicMaterial color="#d6cebe" toneMapped={false} />
          </mesh>
          {[-1, 1].map((side) => (
            <group key={side} position={[side * (bay.width / 2 - 0.045), 0, 0.006]}>
              <mesh>
                <planeGeometry args={[0.018, bay.height - 0.04]} />
                <meshBasicMaterial color="#ede4d2" toneMapped={false} />
              </mesh>
              <mesh position={[0, 0, 0.008]} rotation={[0, -side * 0.45, 0]}>
                <planeGeometry args={[0.1, bay.height - 0.12]} />
                <meshBasicMaterial
                  map={glow}
                  color="#ffd9ae"
                  transparent
                  opacity={0.1}
                  blending={THREE.AdditiveBlending}
                  depthWrite={false}
                  toneMapped={false}
                />
              </mesh>
            </group>
          ))}
        </group>
      ))}

      {/* soft cast shadow and slim dark frame */}
      <mesh position={[0.045, -0.045, -0.012]}>
        <planeGeometry args={[w + 0.2, h + 0.2]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.12} depthWrite={false} />
      </mesh>
      <mesh position={[0, 0, -0.03]}>
        <planeGeometry args={[w + 0.07, h + 0.07]} />
        <meshBasicMaterial color="#2b2926" toneMapped={false} />
      </mesh>
      <mesh>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>
    </group>
  );
}