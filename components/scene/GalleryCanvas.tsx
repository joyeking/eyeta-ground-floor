"use client";
import { Canvas } from "@react-three/fiber";
import { Suspense } from "react";
import { SPACES, ARTWORKS } from "@/data/rooms";
import { useGallery } from "@/lib/store";
import { FloorPlan } from "./FloorPlan";
import { Artwork } from "./Artwork";
import { LightPool } from "./LightPool";
import { HybridRig } from "./HybridRig";

export function GalleryCanvas() {
  const activeRoomId = useGallery((s) => s.activeRoomId);
  const room = SPACES.find((r) => r.id === activeRoomId) ?? SPACES[0];

  return (
    <Canvas
      flat
      dpr={[1, 2]}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      camera={{ fov: 62, near: 0.1, far: 140, position: [2, 1.65, 10] }}
      style={{ background: room.palette.bg, transition: "background 900ms ease" }}
      onPointerMissed={() => {
        const s = useGallery.getState();
        if (performance.now() - s.lastLookAt > 300) s.closeInspect();
      }}
    >
      <color attach="background" args={[room.palette.bg]} />
      <fog attach="fog" args={[room.palette.bg, 24, 85]} />
      <ambientLight intensity={1.7} color="#ffeedc" />
      <hemisphereLight args={["#fff6e8", "#cfc8ba", 0.85]} />
      <directionalLight position={[10, 18, 6]} intensity={0.55} color="#ffeeda" />
      <Suspense fallback={null}>
        <FloorPlan />
        {ARTWORKS.map((art) => (
          <group key={art.id}>
            <Artwork art={art} />
            <LightPool art={art} color={room.palette.lamp} />
          </group>
        ))}
      </Suspense>
      <HybridRig />
    </Canvas>
  );
}