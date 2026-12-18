"use client";
import * as THREE from "three";

// Shared soft contact under objects where skylight shadow maps only capture
// directional occlusion. Use a radial falloff with a dense core at the foot.
let contact: THREE.MeshBasicMaterial | undefined;
export function Contact({ position, width, depth = width }: {
  position: [number, number, number]; width: number; depth?: number;
}) {
  if (!contact) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 128;
    const c = canvas.getContext("2d")!;
    const gradient = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    gradient.addColorStop(0, "rgba(27,18,12,0.72)");
    gradient.addColorStop(0.54, "rgba(27,18,12,0.48)");
    gradient.addColorStop(0.76, "rgba(27,18,12,0.14)");
    gradient.addColorStop(1, "rgba(27,18,12,0)");
    c.fillStyle = gradient;
    c.fillRect(0, 0, 128, 128);
    contact = new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(canvas), transparent: true, depthWrite: false, toneMapped: false,
    });
  }
  return (
    <mesh position={position} rotation={[-Math.PI / 2, 0, 0]} material={contact}>
      <planeGeometry args={[width, depth]} />
    </mesh>
  );
}
