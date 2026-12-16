"use client";
import { Canvas } from "@react-three/fiber";
import * as THREE from "three";
import { Suspense } from "react";
import { ARTWORKS, SPACES } from "@/data/rooms";
import { useGallery } from "@/lib/store";
import { FloorPlan } from "./FloorPlan";
import { Artwork } from "./Artwork";
import { LightPool } from "./LightPool";
import { HybridRig } from "./HybridRig";
import { EnvLighting, LightingRig, ShadowSetup, ZoneAmbient } from "./LightingRig";

export function GalleryCanvas() {
  const activeRoomId = useGallery((s) => s.activeRoomId);
  const room = SPACES.find((r) => r.id === activeRoomId) ?? SPACES[0];

  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      camera={{ fov: 62, near: 0.1, far: 140, position: [2, 2.2, 10] }}
      style={{ background: room.palette.bg, transition: "background 900ms ease" }}
      onCreated={({ gl }) => {
        // Filmic tone mapping rolls off the hot spots of real lights naturally;
        // PCF soft shadows give penumbra edges on floors and walls.
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.0;
        gl.shadowMap.enabled = true;
        gl.shadowMap.type = THREE.PCFShadowMap;
      }}
      onPointerMissed={() => {
        const s = useGallery.getState();
        if (performance.now() - s.lastLookAt > 300) s.closeInspect();
      }}
    >
      <EnvLighting />
      <ZoneAmbient />
      <LightingRig />
      <Suspense fallback={null}>
        <FloorPlan />
        {ARTWORKS.map((art) => (
          <group key={art.id}>
            <Artwork art={art} />
            <LightPool art={art} color={room.palette.lamp} />
          </group>
        ))}
      </Suspense>
      <ShadowSetup />
      <HybridRig />
    </Canvas>
  );
}
