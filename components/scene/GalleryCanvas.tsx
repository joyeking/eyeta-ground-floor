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
      camera={{ fov: 62, near: 0.1, far: 80, position: [4.5, 1.55, 7.8] }}
      style={{ background: room.palette.bg, transition: "background 900ms ease" }}
      onPointerMissed={() => useGallery.getState().closeInspect()}
    >
      <color attach="background" args={[room.palette.bg]} />
      <fog attach="fog" args={[room.palette.bg, 20, 68]} />
      <ambientLight intensity={3.1} />
      <hemisphereLight args={["#ffffff", "#ded9cd", 1.3]} />
      <directionalLight position={[8, 14, 6]} intensity={0.75} />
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