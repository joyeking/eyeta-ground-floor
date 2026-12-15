"use client";
import { Canvas } from "@react-three/fiber";
import { Suspense } from "react";
import { ARTWORKS, SPACES, atmosphereAt } from "@/data/rooms";
import { useGallery } from "@/lib/store";
import { FloorPlan } from "./FloorPlan";
import { Artwork } from "./Artwork";
import { LightPool } from "./LightPool";
import { HybridRig } from "./HybridRig";

/** Lighting + background + fog follow the zone the visitor is standing in. */
function RoomAtmosphere() {
  const x = useGallery((s) => s.visitorPos[0]);
  const atmo = atmosphereAt(x);
  return (
    <>
      <color attach="background" args={[atmo.bg]} />
      <fog attach="fog" args={[atmo.bg, atmo.fog[0], atmo.fog[1]]} />
      <ambientLight intensity={atmo.ambient} color={atmo.ambientColor} />
      <hemisphereLight args={[atmo.sky, atmo.ground, atmo.hemi]} />
      <directionalLight position={atmo.dirPos} intensity={atmo.dir} color={atmo.dirColor} />
    </>
  );
}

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
      <RoomAtmosphere />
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
