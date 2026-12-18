"use client";

import { useMemo } from "react";
import * as THREE from "three";

type Point = [number, number, number];

// Swept bronze with a broad, burnished inner face and a narrower patinated edge.
// The twist follows the spine so the silhouette changes as you walk around it.
function cast(points: Point[], breadth: number, twist: number) {
  const spine = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  const rows = 72, sides = 24;
  const frames = spine.computeFrenetFrames(rows, false);
  const vertices: number[] = [], colors: number[] = [], triangles: number[] = [];
  const patina = new THREE.Color("#366259");
  const bronze = new THREE.Color("#99603A");
  const gold = new THREE.Color("#EFBC76");
  for (let i = 0; i <= rows; i++) {
    const t = i / rows;
    const centre = spine.getPointAt(t);
    const width = breadth * (0.47 + 0.64 * Math.sin(Math.PI * t)) * (1 - 0.94 * t ** 5);
    for (let j = 0; j < sides; j++) {
      const a = 2 * Math.PI * j / sides;
      const roll = twist * t + 0.4;
      const u = width * Math.cos(a), v = width * 0.34 * Math.sin(a);
      const point = centre.clone()
        .addScaledVector(frames.normals[i], u * Math.cos(roll) - v * Math.sin(roll))
        .addScaledVector(frames.binormals[i], u * Math.sin(roll) + v * Math.cos(roll));
      const color = bronze.clone().lerp(patina, Math.max(0, -Math.sin(a)) ** 2)
        .lerp(gold, Math.max(0, Math.sin(a)) ** 2);
      vertices.push(...point.toArray());
      colors.push(...color.toArray());
      if (i < rows) {
        const k = i * sides + j, next = i * sides + (j + 1) % sides;
        triangles.push(k, next, k + sides, next, next + sides, k + sides);
      }
    }
  }
  for (let j = 1; j < sides - 1; j++) {
    const end = rows * sides;
    triangles.push(0, j + 1, j, end, end + j, end + j + 1);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(triangles);
  geometry.computeVertexNormals();
  return geometry;
}

const forms = {
  rise: [[-0.16, -0.025, 0.08], [-0.18, 0.3, 0.08], [-0.53, 1.04, 0.66],
    [-0.22, 1.82, 0.78], [0.28, 2.4, 0.27], [0.33, 2.83, -0.25], [0.08, 3.38, -0.42]],
  fold: [[0.16, -0.025, -0.06], [0.2, 0.31, -0.12], [0.41, 1.01, -0.68],
    [0.05, 1.58, -0.81], [-0.34, 2.04, -0.42], [-0.45, 2.29, 0.06], [-0.4, 2.74, 0.34]],
  arc: [[0, -0.02, 0], [0, 0.25, 0], [0.2, 0.92, -0.53], [0.07, 1.61, -0.27],
    [-0.22, 1.65, 0.34], [-0.34, 1.14, 0.52], [-0.22, 0.76, 0.16]],
} satisfies Record<string, Point[]>;

export function Sculpture({ form = "pair", scale = 1, rotation = 0 }: {
  form?: keyof typeof forms | "pair"; scale?: number; rotation?: number;
}) {
  const pieces = useMemo(() => {
    if (form === "arc") return [cast(forms.arc, 0.26, 3.1)];
    const parts = [];
    if (form !== "fold") parts.push(cast(forms.rise, 0.42, 3.9));
    if (form !== "rise") parts.push(cast(forms.fold, 0.35, -3.2));
    return parts;
  }, [form]);
  return (
    <group scale={scale} rotation={[0, rotation, 0]}>
      {pieces.map((geometry, i) => (
        <mesh key={i} geometry={geometry} castShadow receiveShadow>
          <meshStandardMaterial vertexColors roughness={0.34} metalness={0.66} />
        </mesh>
      ))}
    </group>
  );
}