"use client";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { ATMOSPHERES, atmosphereAt } from "@/data/rooms";
import { LIGHT_POOL_SIZE, FILL_LIGHTS, KEY_LIGHTS, type SpotSpec } from "@/lib/lighting";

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
  const { scene, gl } = useThree();
  const ambient = useRef<THREE.AmbientLight>(null);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const dir = useRef<THREE.DirectionalLight>(null);
  const color = useMemo(() => new THREE.Color(), []);
  const initial = ATMOSPHERES.ballroom;
  useLayoutEffect(() => {
    scene.environmentIntensity = initial.env;
  }, [initial, scene]);

  useFrame(({ camera }, delta) => {
    const atmo = atmosphereAt(camera.position.x);
    const k = 1 - Math.exp(-4 * Math.min(delta, 0.08));
    const blend = (a: number, b: number) => THREE.MathUtils.lerp(a, b, k);
    const a = ambient.current!, h = hemi.current!, sun = dir.current!;
    a.color.lerp(color.set(atmo.ambientColor), k);
    h.color.lerp(color.set(atmo.sky), k);
    h.groundColor.lerp(color.set(atmo.ground), k);
    sun.color.lerp(color.set(atmo.dirColor), k);
    a.intensity = blend(a.intensity, atmo.ambient);
    h.intensity = blend(h.intensity, atmo.hemi);
    sun.intensity = blend(sun.intensity, atmo.dir);
    scene.environmentIntensity = blend(scene.environmentIntensity, atmo.env);
    gl.toneMappingExposure = blend(gl.toneMappingExposure, atmo.exposure);
    if (scene.fog instanceof THREE.Fog) {
      scene.fog.color.lerp(color.set(atmo.bg), k);
      scene.fog.near = blend(scene.fog.near, atmo.fog[0]);
      scene.fog.far = blend(scene.fog.far, atmo.fog[1]);
    }
  });

  return (
    <>
      <color attach="background" args={[initial.bg]} />
      <fog attach="fog" args={[initial.bg, ...initial.fog]} />
      <ambientLight ref={ambient} color={initial.ambientColor} intensity={initial.ambient} />
      <hemisphereLight ref={hemi} color={initial.sky} groundColor={initial.ground} intensity={initial.hemi} />
      <directionalLight ref={dir} position={[6, 16, -4]} color={initial.dirColor} intensity={0} />
    </>
  );
}

/**
 * Only the daylight apertures cast shadows. Fade nearby fittings in by distance
 * so a lit room remains visible through its doorway. The extra candidate sets
 * a continuous zero-weight boundary when more fixtures compete for the pool.
 */
export function LightingRig() {
  const gl = useThree(s => s.gl);
  const lights = useMemo(() => Array.from({ length: LIGHT_POOL_SIZE }, (_, i) => {
    const lamp = new THREE.SpotLight();
    lamp.intensity = 0;
    lamp.castShadow = i < KEY_LIGHTS.length;
    if (lamp.castShadow) {
      lamp.shadow.mapSize.set(1024, 1024);
      lamp.shadow.bias = -0.00035;
      lamp.shadow.normalBias = 0.018;
      lamp.shadow.radius = 3;
      lamp.shadow.camera.near = 0.35;
      aim(lamp, KEY_LIGHTS[i]);
    }
    return lamp;
  }), []);
  const candidates = useMemo(() => FILL_LIGHTS.map(spec => ({ spec, distance: 0 })), []);
  useLayoutEffect(() => {
    gl.shadowMap.autoUpdate = false;
    gl.shadowMap.needsUpdate = true;
    return () => lights.forEach(l => l.dispose());
  }, [gl, lights]);

  useFrame(({ camera }) => {
    for (const c of candidates) {
      const [x, , z] = c.spec.pos;
      c.distance = Math.hypot(x - camera.position.x, z - camera.position.z);
    }
    candidates.sort((a, b) => a.distance - b.distance);
    const n = lights.length - KEY_LIGHTS.length;
    const edge = Math.min(21, candidates[n].distance);
    for (let i = 0; i < n; i++) {
      const { spec, distance } = candidates[i];
      const lamp = lights[i + KEY_LIGHTS.length];
      aim(lamp, spec);
      lamp.intensity *= 1 - THREE.MathUtils.smoothstep(distance, edge - 3, edge);
    }
  });

  return <>{lights.map(lamp => <primitive key={lamp.uuid} object={lamp} />)}</>;
}

function aim(lamp: THREE.SpotLight, spec: SpotSpec) {
  lamp.position.set(...spec.pos);
  lamp.target.position.set(...spec.target);
  lamp.target.updateMatrixWorld();
  lamp.color.set(spec.color);
  lamp.intensity = spec.intensity;
  lamp.angle = spec.angle;
  lamp.penumbra = spec.penumbra;
  lamp.distance = spec.distance;
}

/**
 * Turns on shadow casting/receiving for every lit surface in the scene.
 * Emissive fixtures (MeshBasicMaterial: skylights, lamps, glow sprites) are
 * skipped. Thin artwork planes get their flags explicitly in Artwork.tsx.
 */
export function ShadowSetup() {
  const scene = useThree((s) => s.scene);
  const gl = useThree((s) => s.gl);
  useLayoutEffect(() => {
    scene.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const lit = mats.some((m) => (m as THREE.MeshStandardMaterial)?.isMeshStandardMaterial);
      if (!lit) return;
      mesh.receiveShadow = true;
      // Exclude trim, lenses and rails from the static depth pass.
      mesh.geometry.computeBoundingSphere();
      mesh.castShadow = !mesh.userData.noCastShadow && (mesh.geometry.boundingSphere?.radius ?? 0) > 0.13;
    });
    gl.shadowMap.needsUpdate = true;
  }, [scene, gl]);
  return null;
}
