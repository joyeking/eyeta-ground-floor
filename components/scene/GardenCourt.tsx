"use client";
import { useMemo } from "react";
import * as THREE from "three";
import { GARDEN } from "@/data/rooms";
import { makeLimestoneTexture } from "@/lib/textures";

/** A low, planted stone enclosure hides the edge of the site from the gallery. */
export function GardenCourt() {
  const { stone, foliage, tree, sky } = useMemo(() => {
    const blocks = makeLimestoneTexture();
    blocks.repeat.set(3, 1);
    const stone = new THREE.MeshStandardMaterial({ map: blocks, color: "#D5C6AC", roughness: 0.95 });
    const tree = new THREE.SphereGeometry(1, 54, 72);
    const p = tree.getAttribute("position");
    const colors = [];
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const noise = Math.sin((x * 843 + y * 941 + z * 105) * 9.83);
      const radius = (1 - 0.45 * y) * (1 + noise * 0.065);
      p.setXYZ(i, x * radius, y, z * radius);
      const tone = 0.8 + 0.36 * y + 0.38 * noise;
      colors.push(0.085 * tone, 0.155 * tone, 0.082 * tone);
    }
    tree.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    tree.computeVertexNormals();
    const foliage = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
    const sky = new THREE.MeshBasicMaterial({ color: "#C5D7E1", fog: false, toneMapped: false, side: THREE.BackSide });
    return { stone, foliage, tree, sky };
  }, []);
  const [x, z] = GARDEN.max;
  return (
    <group>
      <mesh position={[63, 0, 10]} material={sky}><sphereGeometry args={[76, 32, 20]} /></mesh>
      {([ [x + 0.51, 10, 12, Math.PI / 2], [x - 3.65, z + 0.2, 9, 0], [x - 3.65, GARDEN.min[1] - 0.2, 9, 0] ] as const).map(([px, pz, width, rotation]) => (
        <group key={pz} position={[px, 0, pz]} rotation={[0, rotation, 0]}>
          <mesh position={[0, 1.23, 0]} material={stone}><boxGeometry args={[width, 2.48, 0.3]} /></mesh>
          <mesh position={[0, 2.51, 0]} material={stone}><boxGeometry args={[width, 0.1, 0.45]} /></mesh>
        </group>
      ))}
      {[6.3, 8.25, 11.75, 13.7].map((pz, i) => (
        <mesh key={pz} geometry={tree} material={foliage} position={[x - 0.03, 2.12, pz]}
          scale={[0.45, i === 0 || i === 3 ? 2.52 : 2.21, 0.51]} rotation={[0, pz, 0]} />
      ))}
      {[4.75, 15.25].flatMap(pz => [112.1, 116.3].map(px => (
        <mesh key={pz + "-" + px} geometry={tree} material={foliage}
          position={[px, 2.12, pz]} scale={[0.7, 2.12, 0.65]} />
      )))}
    </group>
  );
}
