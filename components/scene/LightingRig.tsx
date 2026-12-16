"use client";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { ATMOSPHERES, atmosphereAt } from "@/data/rooms";
import { useGallery } from "@/lib/store";
import { LIGHT_POOL_SIZE, SHADOW_SLOTS, buildZoneLights, type ZoneKey } from "@/lib/lighting";

const PARK: [number, number, number] = [0, 60, 0];
const PARK_TARGET: [number, number, number] = [0, 59, 0];

/**
 * Image-based lighting: a neutral studio probe prefiltered into a PMREM so
 * polished floors, brass picture lights, gilt frames and marble pick up
 * believable specular reflections. Strength follows the zone (ZoneAmbient).
 */
export function EnvLighting() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const rt = pmrem.fromScene(room, 0.04);
    scene.environment = rt.texture;
    room.dispose?.();
    return () => {
      scene.environment = null;
      rt.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);
  return null;
}

/**
 * Per-zone ambient fill (ambient + hemisphere + sun), background, fog,
 * exposure and environment strength. Values ease toward the target so
 * crossing a doorway feels like light changing, not a switch.
 */
export function ZoneAmbient() {
  const zone = useGallery((s) => atmosphereAt(s.visitorPos[0]).key) as ZoneKey;
  const { scene, gl } = useThree();
  const ambient = useRef<THREE.AmbientLight>(null);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const dir = useRef<THREE.DirectionalLight>(null);
  const atmo = ATMOSPHERES[zone] ?? ATMOSPHERES.ballroom;

  // Start at the current zone's values so the first frame is already correct.
  const cur = useRef({
    ambient: atmo.ambient,
    hemi: atmo.hemi,
    dir: atmo.dir,
    env: atmo.env,
    exposure: atmo.exposure,
  });

  useEffect(() => {
    // Light colours change with the zone; jump them (the intensities ease below).
    if (ambient.current) ambient.current.color.set(atmo.ambientColor);
    if (hemi.current) {
      hemi.current.color.set(atmo.sky);
      hemi.current.groundColor.set(atmo.ground);
    }
    if (dir.current) {
      dir.current.color.set(atmo.dirColor);
      dir.current.position.set(...atmo.dirPos);
    }
  }, [atmo]);

  useFrame((_, delta) => {
    const k = 1 - Math.exp(-3.2 * Math.min(delta, 0.05));
    const c = cur.current;
    c.ambient += (atmo.ambient - c.ambient) * k;
    c.hemi += (atmo.hemi - c.hemi) * k;
    c.dir += (atmo.dir - c.dir) * k;
    c.env += (atmo.env - c.env) * k;
    c.exposure += (atmo.exposure - c.exposure) * k;
    if (ambient.current) ambient.current.intensity = c.ambient;
    if (hemi.current) hemi.current.intensity = c.hemi;
    if (dir.current) dir.current.intensity = c.dir;
    scene.environmentIntensity = c.env;
    gl.toneMappingExposure = c.exposure;
  });

  return (
    <>
      <color attach="background" args={[atmo.bg]} />
      <fog attach="fog" args={[atmo.bg, atmo.fog[0], atmo.fog[1]]} />
      <ambientLight ref={ambient} color={atmo.ambientColor} intensity={atmo.ambient} />
      <hemisphereLight ref={hemi} color={atmo.sky} groundColor={atmo.ground} intensity={atmo.hemi} />
      <directionalLight ref={dir} position={atmo.dirPos} color={atmo.dirColor} intensity={atmo.dir} />
    </>
  );
}

/**
 * Real spotlights. A fixed pool of LIGHT_POOL_SIZE lights is always present
 * (so shaders never recompile); on each zone change every light is re-aimed
 * at that zone's fixtures from lib/lighting.ts. Shadow maps are rendered once
 * per change (static scene + static lights), so they cost nothing per frame.
 */
export function LightingRig() {
  const zone = useGallery((s) => atmosphereAt(s.visitorPos[0]).key) as ZoneKey;
  const gl = useThree((s) => s.gl);
  const specs = useMemo(() => buildZoneLights(zone), [zone]);
  const lights = useRef<Array<THREE.SpotLight | null>>([]);
  const targets = useMemo(
    () => Array.from({ length: LIGHT_POOL_SIZE }, () => new THREE.Object3D()),
    []
  );

  useLayoutEffect(() => {
    gl.shadowMap.enabled = true;
    gl.shadowMap.type = THREE.PCFShadowMap;
    gl.shadowMap.autoUpdate = false;

    for (let i = 0; i < LIGHT_POOL_SIZE; i++) {
      const light = lights.current[i];
      if (!light) continue;
      const s = specs[i];
      const tgt = targets[i];
      if (s) {
        light.position.set(s.pos[0], s.pos[1], s.pos[2]);
        tgt.position.set(s.target[0], s.target[1], s.target[2]);
        light.color.set(s.color);
        light.intensity = s.intensity;
        light.angle = s.angle;
        light.penumbra = s.penumbra;
        light.distance = s.distance;
        light.decay = 2;
      } else {
        light.position.set(PARK[0], PARK[1], PARK[2]);
        tgt.position.set(PARK_TARGET[0], PARK_TARGET[1], PARK_TARGET[2]);
        light.intensity = 0;
      }
      light.target = tgt;
      tgt.updateMatrixWorld();
      light.updateMatrixWorld();
      if (light.castShadow) {
        const cam = light.shadow.camera;
        cam.near = 0.25;
        cam.far = s ? Math.min(s.distance || 16, 18) : 1;
        cam.updateProjectionMatrix();
        // Soft penumbra edges on the shadow map (PCF radius, in texels).
        light.shadow.radius = i < 2 ? 4 : 3;
      }
    }
    // Static scene + static fixtures: render the shadow maps once for this cue.
    gl.shadowMap.needsUpdate = true;
  }, [specs, gl, targets]);

  return (
    <>
      {targets.map((t, i) => (
        <primitive key={i} object={t} />
      ))}
      {Array.from({ length: LIGHT_POOL_SIZE }, (_, i) => (
        <spotLight
          key={i}
          ref={(l) => {
            lights.current[i] = l;
          }}
          castShadow={i < SHADOW_SLOTS}
          intensity={0}
          angle={0.5}
          penumbra={0.8}
          decay={2}
          distance={12}
          color="#ffffff"
          shadow-mapSize-width={i < 2 ? 1024 : 512}
          shadow-mapSize-height={i < 2 ? 1024 : 512}
          shadow-bias={-0.0004}
          shadow-normalBias={0.035}
          shadow-camera-near={0.25}
          shadow-camera-far={16}
        />
      ))}
    </>
  );
}

/**
 * Turns on shadow casting/receiving for every lit surface in the scene.
 * Emissive fixtures (MeshBasicMaterial: skylights, lamps, glow sprites) are
 * skipped. Thin artwork planes get their flags explicitly in Artwork.tsx.
 */
export function ShadowSetup() {
  const scene = useThree((s) => s.scene);
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    scene.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const lit = mats.some((m) => (m as THREE.MeshStandardMaterial)?.isMeshStandardMaterial);
      if (!lit) return;
      mesh.receiveShadow = true;
      mesh.castShadow = !mesh.userData?.noCastShadow;
    });
    gl.shadowMap.needsUpdate = true;
  }, [scene, gl]);
  return null;
}
