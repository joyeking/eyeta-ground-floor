import * as THREE from "three";
import { ARTWORKS, PROMENADE } from "@/data/rooms";
import { artSpotSpec, artZone } from "./lighting";

/** Bake the stationary track lights into each curved face in arc-length UVs.
 * A visitor at the portal can see the far end of the oval, long after those
 * lamps are outside the real-time pool. Each side of the S has its own map.
 */
export function ovalLightMap(geometry: THREE.BufferGeometry, partition: boolean, side: number) {
  const positions = geometry.getAttribute("position");
  const uv = geometry.getAttribute("uv");
  const length = uv.getX(uv.count - 1);
  const height = PROMENADE.ceiling;
  const width = 1024, rows = 128;
  const data = new Uint8Array(width * rows * 4);
  const smooth = THREE.MathUtils.smoothstep;
  const works = ARTWORKS.filter(a => artZone(a) === "promenade" &&
    (a.bay === "partition") === partition && Math.sign(Math.cos(a.rotationY)) === side);
  if (!works.length) return null;

  for (const art of works) {
    const light = artSpotSpec(art);
    const [x, y, z] = art.position;
    // Project the frame centre onto the nearest chord.
    const point = new THREE.Vector3(x, 0, z);
    const line = new THREE.Line3();
    const hit = new THREE.Vector3();
    let centre = 0, nearest = Infinity;
    for (let i = 2; i < positions.count; i += 2) {
      line.start.fromBufferAttribute(positions, i - 2);
      line.end.fromBufferAttribute(positions, i);
      const t = line.closestPointToPointParameter(point, true);
      const d = line.at(t, hit).distanceTo(point);
      if (d < nearest) {
        nearest = d;
        centre = THREE.MathUtils.lerp(uv.getX(i - 2), uv.getX(i), t);
      }
    }
    const wallDistance = Math.hypot(light.pos[0] - x, light.pos[2] - z) + nearest;
    const rise = light.pos[1] - light.target[1];
    const axis = Math.hypot(rise, wallDistance);
    const projection = wallDistance / (wallDistance - nearest);
    for (let col = 0; col < width; col++) {
      const dx = Math.abs((col + 0.5) * length / width - centre);
      if (dx > 4) continue;
      for (let row = 0; row < rows; row++) {
        const dy = light.pos[1] - (row + 0.5) * height / rows;
        const d = Math.hypot(wallDistance, dx, dy);
        const cosine = (wallDistance ** 2 + dy * rise) / (d * axis);
        const beam = smooth(cosine, Math.cos(light.angle), Math.cos(light.angle * 0.12));
        const shadow = Math.max(dx - (art.size[0] / 2 + 0.08) * projection,
          Math.abs(dy - (light.pos[1] - y) * projection) - (art.size[1] / 2 + 0.08) * projection);
        const transmission = 0.1 + 0.9 * smooth(shadow, -0.035, 0.055);
        const lux = beam * light.intensity * wallDistance / d ** 3 * transmission;
        const k = 4 * (row * width + col);
        data[k] = Math.min(255, lux * 33);
        data[k + 1] = Math.min(255, lux * 24);
        data[k + 2] = Math.min(255, lux * 17);
        data[k + 3] = 255;
      }
    }
  }
  const tex = new THREE.DataTexture(data, width, rows);
  tex.repeat.set(1 / length, 1 / height);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}
