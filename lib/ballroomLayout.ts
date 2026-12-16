import { ALCOVE_X } from "@/data/rooms";

/**
 * Shared metric layout for the redesigned Grand Entrance Hall (ballroom).
 * Used by the 3D architecture (components/scene/Ballroom.tsx), the textures
 * and the collision plan so modelled ribs, skylights, rosettes, niches and
 * benches line up exactly.
 */

export const BALLROOM_DIMS = {
  x0: 0,
  x1: 30,
  z0: 3,
  z1: 17,
  halfT: 0.12,
  faceX0: 0.12,
  faceX1: 29.88,
  faceZ0: 3.12,
  faceZ1: 16.88,
  wallTop: 8.55,
  entTop: 9.89,
  ceiling: 11.4,
  nicheR: 1.8,
  nicheSpring: 3.35,
  nicheApex: 5.15,
  nicheBackZ0: 1.4,
  nicheBackZ1: 18.6,
  nicheDepth: 1.72,
  revealDepth: 0.34,
  artBottom: 1.24,
  colTop: 8.55,
  colRadius: 0.34,
  colPedestal: 0.6,
  pilasterOffset: 2.22,
  pilasterW: 0.42,
} as const;

export const NICHE_XS = ALCOVE_X;

/* ------------------------------------------------------------------ */
/* Barrel vault                                                        */
/* ------------------------------------------------------------------ */

export const VAULT = (() => {
  const x0 = BALLROOM_DIMS.faceX0;
  const x1 = BALLROOM_DIMS.faceX1;
  const z0 = 4.0;
  const z1 = 16.0;
  const halfChord = 6.0;
  const rise = 1.51;
  const springY = BALLROOM_DIMS.entTop;
  const crownY = BALLROOM_DIMS.ceiling;
  const R = (halfChord * halfChord + rise * rise) / (2 * rise);
  const yc = crownY - R;
  const phiMax = Math.asin(halfChord / R);
  return { x0, x1, z0, z1, halfChord, rise, springY, crownY, R, yc, phiMax };
})();

export function vaultY(z: number) {
  const dz = z - 10;
  return VAULT.yc + Math.sqrt(Math.max(0, VAULT.R * VAULT.R - dz * dz));
}

export function vaultAngle(z: number) {
  return Math.asin(Math.max(-1, Math.min(1, (z - 10) / VAULT.R)));
}

/** Inward (downward) unit normal of the vault surface at plan z. */
export function vaultNormal(z: number): [number, number, number] {
  const phi = vaultAngle(z);
  return [0, -Math.cos(phi), -Math.sin(phi)];
}

/** Position on the vault surface above plan point (x, z). */
export function vaultPoint(x: number, z: number): [number, number, number] {
  return [x, vaultY(z), z];
}

/* ------------------------------------------------------------------ */
/* Skylights, ribs and coffers                                         */
/* ------------------------------------------------------------------ */

export const RECT_SKYLIGHTS = [
  { x: 3.3, z: 10, w: 3.0, d: 3.4, y: 11.1 },
  { x: 26.7, z: 10, w: 3.0, d: 3.4, y: 11.1 },
] as const;

export const OCULUS = { x: 15, z: 10, r: 1.3, rim: 1.5, y: 11.06 } as const;

export const VAULT_RIBS_X = [6, 12, 18, 24];

export type VaultCoffer = { x: number; z: number; s: number };

export const VAULT_COFFERS: VaultCoffer[] = (() => {
  const out: VaultCoffer[] = [];
  const add = (x: number, z: number, s: number) => out.push({ x, z, s });
  // Skylight bays: two columns of three rosette coffers flanking each skylight.
  for (const x of [3.3, 26.7]) {
    for (const dx of [-1.85, 1.85]) {
      for (const z of [8.95, 10.0, 11.05]) add(x + dx, z, 0.78);
    }
  }
  // Coffered grid bays: 5 x 5 rosette coffers each (x 6-12 and 18-24).
  for (const cx of [9, 21]) {
    for (let i = 0; i < 5; i++) {
      for (let j = 0; j < 5; j++) {
        add(cx + (i - 2) * 1.05, 10 + (j - 2) * 1.8, 0.86);
      }
    }
  }
  // Oculus bay: 3 x 2 rosette coffers on each flank of the oculus.
  for (const dx of [-1.15, 0, 1.15]) {
    for (const z of [6.7, 7.85, 12.15, 13.3]) add(15 + dx, z, 0.9);
  }
  return out;
})();

/* ------------------------------------------------------------------ */
/* End-wall aedicules (east portal & west entrance)                    */
/* ------------------------------------------------------------------ */

export const AEDICULE = {
  openingR: 2.0,
  springY: 3.2,
  colR: 0.24,
  /** Column/triple pedestal foot height. */
  pedH: 1.55,
  /** Top of column shaft / underside of aedicule entablature. */
  colTop: 6.0,
  /** Paired columns: offsets from the room centreline z = 10. */
  colOffsets: [2.65, 3.25] as [number, number],
  /** Column axis distance in front of the end-wall inner face. */
  colDepth: 0.42,
  entY0: 6.0,
  entY1: 7.05,
  entHalfSpan: 3.92,
  pedApex: 8.43,
  /** Half span of the stone frontispiece plane. */
  frontHalfSpan: 3.46,
} as const;

/** Decorative flanking portraits on the east wall. */
export const EAST_PORTRAITS = [
  { id: "east-portrait-1", z: 5.0, image: "/artworks/extra-13.webp", title: "Portrait of a Man", artist: "EYETA Collection", size: [1.0, 1.26] as [number, number] },
  { id: "east-portrait-2", z: 15.0, image: "/artworks/extra-11.webp", title: "Portrait in Colour", artist: "EYETA Collection", size: [1.0, 1.26] as [number, number] },
];

export const PORTRAIT_Y = 2.08;

/* ------------------------------------------------------------------ */
/* Furniture                                                           */
/* ------------------------------------------------------------------ */

export const BENCH = { len: 2.1, depth: 0.62, height: 0.48 } as const;
export const BENCH_POSITIONS: Array<[number, number]> = [
  [8.6, 7.4], [8.6, 12.6], [21.4, 7.4], [21.4, 12.6],
];
export const BENCH_COLLIDER_OFFSETS = [-0.72, 0, 0.72];
export const BENCH_COLLIDER_R = 0.42;

/** Ballroom cross-section guide lines for texture painters. */
export const VAULT_BAY_EDGES = [BALLROOM_DIMS.faceX0, 6, 12, 18, 24, BALLROOM_DIMS.faceX1];
