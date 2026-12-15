"use client";
import { useMemo } from "react";
import { useTexture } from "@react-three/drei";
import type { Artwork as ArtworkType } from "@/data/rooms";
import { progressNearPoint } from "@/lib/route";
import { useGallery } from "@/lib/store";

/** Gilt frame colours: antique gold in the blue grand hall, warm brass in the midnight promenade. */
function frameColorFor(roomId: string) {
  if (roomId === "ballroom") return "#A07E4E";
  if (roomId === "promenade") return "#B48D55";
  return "#2b2926";
}

export function Artwork({ art }: { art: ArtworkType }) {
  const texture = useTexture(art.image);
  const inspect = useGallery((s) => s.inspect);
  const setHovered = useGallery((s) => s.setHovered);
  const inspectedId = useGallery((s) => s.inspectedId);
  const setDetailOpen = useGallery((s) => s.setDetailOpen);
  const anchor = useMemo(() => progressNearPoint(art.position[0], art.position[2]), [art.position]);
  const [w, h] = art.size;
  const frame = frameColorFor(art.roomId);
  const gilt = frame !== "#2b2926";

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
      {/* soft cast shadow and frame: a slim dark outer bead + coloured moulding */}
      <mesh position={[0.045, -0.045, -0.016]}>
        <planeGeometry args={[w + 0.24, h + 0.24]} />
        <meshBasicMaterial color="#000000" transparent opacity={gilt ? 0.22 : 0.12} depthWrite={false} />
      </mesh>
      <mesh position={[0, 0, -0.04]}>
        <planeGeometry args={[w + (gilt ? 0.16 : 0.07), h + (gilt ? 0.16 : 0.07)]} />
        <meshBasicMaterial color={gilt ? "#3a2d1c" : "#2b2926"} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0, -0.03]}>
        <planeGeometry args={[w + (gilt ? 0.11 : 0.07), h + (gilt ? 0.11 : 0.07)]} />
        <meshBasicMaterial color={frame} toneMapped={false} />
      </mesh>
      {gilt && (
        <mesh position={[0, 0, -0.024]}>
          <planeGeometry args={[w + 0.05, h + 0.05]} />
          <meshBasicMaterial color="#6d5530" toneMapped={false} />
        </mesh>
      )}
      <mesh>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>
    </group>
  );
}
