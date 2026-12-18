export type Palette = { bg: string; wall: string; lamp: string; accent: string };

export type Space = {
  id: string;
  name: string;
  theme: string;
  min: [number, number];
  max: [number, number];
  ceiling: number;
  palette: Palette;
  label: string;
  kicker: string;
  center: [number, number];
  routeProgress: number;
  viewPoint: [number, number];
};

export type Doorway = { between: [string, string]; at: [number, number]; width: number };

export type WallSegment = {
  id: string;
  roomId: string;
  side: "north" | "south" | "east" | "west";
  x: number;
  z: number;
  width: number;
  depth: number;
  height: number;
};

export type Artwork = {
  id: string;
  roomId: string;
  title: string;
  artist: string;
  caption: string;
  image: string;
  position: [number, number, number];
  rotationY: number;
  size: [number, number];
  viewDistance?: number;
  bay?: "alcove" | "niche" | "partition" | "wall";
};

/* Ground-floor plan — three connected art zones, west to east.
   Non-art rooms (offices, storage, staff, restrooms, coat check,
   guard post) are deliberately excluded: every space shows art.
   1 Grand Entrance Hall  x0-30 z3-17 h11.4  (dark slate-blue walls, Ionic
     colonnade, tall pale clerestory + skylit ceiling)
   2 Long gallery hall    x30-44.5 z5.4-14.6 h6.0  (cream limestone, dark
     polished stone floor, coffered ceiling, Ionic entrance arches)
   3 Oval Promenade       centre(66,10) rx22.5 rz9, flat-cut ends at x44.5 / 87.5, h5.4
     (deep midnight-blue gallery, dark polished floor, ONE centred
     full-height S-curved wall with art on both faces)
   4 Rotunda              centre(101.8,10) r9 h7.8
   5 Sculpture garden     x110.8-118.8 z5-15
   Feedback pass 4: per-zone palettes — see ATMOSPHERES below. */

export const BALLROOM = { min: [0, 3] as [number, number], max: [30, 17] as [number, number], ceiling: 11.4 };
export const CORRIDOR = { min: [30, 5.4] as [number, number], max: [44.5, 14.6] as [number, number], ceiling: 6.0 };
export const PROMENADE = {
  centre: [66, 10] as [number, number],
  rx: 22.5,
  rz: 9,
  flat: 1.0, // each oval tip is trimmed flat to receive a portal
  min: [44.5, 1] as [number, number],
  max: [87.5, 19] as [number, number],
  ceiling: 5.4,
};
export const ROTUNDA = { centre: [101.8, 10] as [number, number], radius: 9, ceiling: 7.8 };
export const GARDEN = { min: [110.8, 5] as [number, number], max: [118.8, 15] as [number, number] };
export const ALCOVE_X = [3, 9, 15, 21, 27];
export const ALCOVE_WIDTH = 3.6;
export const ALCOVE_DEPTH = 1.6;
export const NICHE_ANGLES = [30, 60, 90, 120, 150, 210, 240, 270, 300, 330];

/** Ballroom Ionic colonnade: six engaged columns per side wall (x positions and wall-side z lines). */
export const BALLROOM_COLUMN_X = [0.62, 6, 12, 18, 24, 29.38];
export const BALLROOM_COLUMN_Z = [3.44, 16.56];
/** Paired Corinthian columns of the ballroom's west entrance and east portal aedicules. */
export const BALLROOM_PORTAL_COLUMNS: Array<[number, number]> = [
  [0.54, 6.75], [0.54, 7.35], [0.54, 12.65], [0.54, 13.25],
  [29.46, 6.75], [29.46, 7.35], [29.46, 12.65], [29.46, 13.25],
];
/** Ionic columns framing the hall's entrance arch (x 30) and the promenade portal arch (x 44.5). */
export const HALL_ARCH_COLUMNS: Array<[number, number]> = [
  [30.55, 7.66], [30.55, 12.34], [43.95, 7.66], [43.95, 12.34],
];

/** Half-height of the oval promenade at a given world x. */
export function promenadeHalfHeight(x: number) {
  const dx = (x - PROMENADE.centre[0]) / PROMENADE.rx;
  return Math.abs(dx) >= 1 ? 0 : PROMENADE.rz * Math.sqrt(1 - dx * dx);
}

/** Closed outline of the flat-cut oval, sampled west→east along the bottom arc then back along the top arc. */
export function promenadeOutline(step = 0.5): Array<[number, number]> {
  const [, cz] = PROMENADE.centre;
  const [xW] = PROMENADE.min;
  const [xE] = PROMENADE.max;
  const n = Math.ceil((xE - xW) / step);
  const pts: Array<[number, number]> = [];
  for (let i = 0; i <= n; i++) {
    const x = xW + ((xE - xW) * i) / n;
    pts.push([x, cz - promenadeHalfHeight(x)]);
  }
  for (let i = n; i >= 0; i--) {
    const x = xW + ((xE - xW) * i) / n;
    pts.push([x, cz + promenadeHalfHeight(x)]);
  }
  return pts;
}

/** Boundary arc of the oval between two x positions on the north (+1) or south (-1) half. */
export function promenadeArc(side: 1 | -1, fromX: number, toX: number, step = 0.6): Array<[number, number]> {
  const [, cz] = PROMENADE.centre;
  const n = Math.max(2, Math.ceil(Math.abs(toX - fromX) / step));
  const pts: Array<[number, number]> = [];
  for (let i = 0; i <= n; i++) {
    const x = fromX + ((toX - fromX) * i) / n;
    pts.push([x, cz + side * promenadeHalfHeight(x)]);
  }
  return pts;
}

export type SCurveWall = {
  id: string;
  side: "centre" | "north" | "south";
  x0: number;
  x1: number;
  z0: number;
  amplitude: number;
  cycles: number;
  height: number;
  thickness: number;
  arcLength: number;
};

/** Centreline z of an S-curved promenade wall at world x. */
export function sWallZ(wall: Pick<SCurveWall, "x0" | "x1" | "z0" | "amplitude" | "cycles">, x: number) {
  const t = (x - wall.x0) / (wall.x1 - wall.x0);
  return wall.z0 + wall.amplitude * Math.sin(t * Math.PI * 2 * wall.cycles);
}

export function sWallPoints(wall: Pick<SCurveWall, "x0" | "x1" | "z0" | "amplitude" | "cycles">, step = 0.3): Array<[number, number]> {
  const n = Math.max(4, Math.ceil((wall.x1 - wall.x0) / step));
  const pts: Array<[number, number]> = [];
  for (let i = 0; i <= n; i++) {
    const x = wall.x0 + ((wall.x1 - wall.x0) * i) / n;
    pts.push([x, sWallZ(wall, x)]);
  }
  return pts;
}

function sWallArcLength(wall: Omit<SCurveWall, "arcLength">) {
  const pts = sWallPoints(wall, 0.05);
  let len = 0;
  for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return len;
}

const S_WALL_X0 = 50.35;
const S_WALL_X1 = 81.65;

function makeSWall(id: string, side: SCurveWall["side"], z0: number): SCurveWall {
  const wall = {
    id, side, x0: S_WALL_X0, x1: S_WALL_X1, z0, amplitude: 1.8, cycles: 1,
    height: PROMENADE.ceiling, thickness: 0.34, arcLength: 0,
  };
  wall.arcLength = sWallArcLength(wall);
  return wall;
}

/** Feedback pass 4: ONE S-curved wall, centred on the oval axis (z = 10). */
export const S_WALLS: SCurveWall[] = [
  makeSWall("s-wall-centre", "centre", PROMENADE.centre[1]),
];
export const S_WALL_LENGTH_RATIO = S_WALLS[0].arcLength / (PROMENADE.max[0] - PROMENADE.min[0]);
export const PLAN_BOUNDS = { minX: 0, maxX: GARDEN.max[0], minZ: 1, maxZ: 19 };

const ballroomPalette = { bg: "#222A33", wall: "#3B4B5C", lamp: "#FFD9AE", accent: "#C9A66B" };
const promenadePalette = { bg: "#091321", wall: "#16304F", lamp: "#FFD3A1", accent: "#C8A46A" };
const rotundaPalette = { bg: "#2A251F", wall: "#CCC3B2", lamp: "#FFD9AE", accent: "#8C6A48" };

export const SPACES: Space[] = [
  { id: "ballroom", name: "Grand Entrance Hall", theme: "Ballroom", min: [0, 3], max: [30, 17], ceiling: 11.4, palette: ballroomPalette, label: "GRAND ENTRANCE HALL", kicker: "NOW ENTERING", center: [15, 10], routeProgress: 0, viewPoint: [3.5, 10] },
  { id: "promenade", name: "Oval Exhibition Promenade", theme: "Oval Promenade", min: [44.5, 1], max: [87.5, 19], ceiling: 5.4, palette: promenadePalette, label: "OVAL PROMENADE", kicker: "NOW ENTERING", center: [66, 10], routeProgress: 0, viewPoint: [49.4, 12.85] },
  { id: "rotunda", name: "Circular Domed Rotunda", theme: "Domed Rotunda", min: [92.8, 1], max: [110.8, 19], ceiling: 7.8, palette: rotundaPalette, label: "DOMED ROTUNDA", kicker: "NOW ENTERING", center: [101.8, 10], routeProgress: 0, viewPoint: [95.6, 10.8] },
];

/** Per-zone ambient fill / mood. Picked from the visitor's x position.
 *  The real illumination comes from the zone's spotlights (lib/lighting.ts);
 *  these values only set the soft fill (ambient + hemisphere + image-based
 *  environment), exposure, fog and background for each room. */
export type Atmosphere = {
  key: string;
  bg: string;
  ambient: number;
  ambientColor: string;
  hemi: number;
  sky: string;
  ground: string;
  dir: number;
  dirColor: string;
  dirPos: [number, number, number];
  /** Image-based lighting strength (scene.environmentIntensity). */
  env: number;
  /** Tone-mapping exposure. */
  exposure: number;
  fog: [number, number];
};

export const ATMOSPHERES: Record<string, Atmosphere> = {
  ballroom: {
    key: "ballroom", bg: "#1B232C",
    ambient: 0.085, ambientColor: "#DDE8F5",
    hemi: 0.22, sky: "#DCE9F8", ground: "#5B4B3C",
    dir: 0, dirColor: "#FFF2DC", dirPos: [9, 27, 8],
    env: 0.24, exposure: 1.0,
    fog: [34, 130],
  },
  hall: {
    key: "hall", bg: "#14110D",
    ambient: 0.16, ambientColor: "#FFEBD2",
    hemi: 0.32, sky: "#FFEED8", ground: "#2E2519",
    dir: 0, dirColor: "#FFE7C4", dirPos: [38, 12, 18],
    env: 0.28, exposure: 1.0,
    fog: [30, 120],
  },
  promenade: {
    key: "promenade", bg: "#070D18",
    ambient: 0.14, ambientColor: "#93AAD6",
    hemi: 0.3, sky: "#3D5A86", ground: "#05080F",
    dir: 0, dirColor: "#FFD9B0", dirPos: [60, 16, 6],
    env: 0.21, exposure: 1.05,
    fog: [26, 108],
  },
  rotunda: {
    key: "rotunda", bg: "#221D17",
    ambient: 0.075, ambientColor: "#FFE3BE",
    hemi: 0.2, sky: "#FFE8CC", ground: "#2A2119",
    dir: 0, dirColor: "#FFE6C2", dirPos: [98, 16, 10],
    env: 0.22, exposure: 1.0,
    fog: [30, 120],
  },
  garden: {
    key: "garden", bg: "#B9CCD6",
    ambient: 0.27, ambientColor: "#FFFFFF",
    hemi: 0.62, sky: "#EAF4FB", ground: "#7F8B6E",
    dir: 0.52, dirColor: "#FFF3DC", dirPos: [124, 22, 6],
    env: 0.48, exposure: 0.9,
    fog: [40, 150],
  },
};

export function atmosphereAt(x: number): Atmosphere {
  if (x < BALLROOM.max[0]) return ATMOSPHERES.ballroom;
  if (x < PROMENADE.min[0]) return ATMOSPHERES.hall;
  if (x < ROTUNDA.centre[0] - ROTUNDA.radius) return ATMOSPHERES.promenade;
  if (x > ROTUNDA.centre[0] + ROTUNDA.radius) return ATMOSPHERES.garden;
  return ATMOSPHERES.rotunda;
}

export const DOORWAYS: Doorway[] = [
  { between: ["ballroom", "promenade"], at: [37.25, 10], width: 4 },
  { between: ["promenade", "rotunda"], at: [90.15, 10], width: 4 },
];

export const ROUTE_POINTS: Array<[number, number]> = [
  [2, 10], [10, 10], [20, 10], [28, 10], [32, 10], [37.25, 10], [42, 10],
  [45.6, 10], [47.8, 11.1], [50.6, 13.3], [54.2, 14.2], [58.6, 14.7],
  [63, 13.9], [66.6, 12.8], [70.5, 13.4], [74.5, 13], [78.6, 12.7],
  [81.8, 11.3], [84.2, 10.4], [87.6, 10], [90.15, 10],
  [95.8, 10], [98.3, 13.5], [101.8, 14.8], [105.3, 13.5], [108.8, 10], [114.8, 10],
];

const rad = (deg: number) => (deg * Math.PI) / 180;
const faceToward = (px: number, pz: number, tx: number, tz: number) => Math.atan2(tx - px, tz - pz);
const onCircle = (cx: number, cz: number, r: number, deg: number): [number, number] => [
  cx + r * Math.cos(rad(deg)),
  cz + r * Math.sin(rad(deg)),
];

/** Artwork hung on one face of an S-curved wall at parameter u (0..1). face +1 = north (+z) face, -1 = south (-z) face. */
function sWallArt(base: Omit<Artwork, "position" | "rotationY" | "bay" | "roomId">, wall: SCurveWall, u: number, face: 1 | -1): Artwork {
  const x = wall.x0 + (wall.x1 - wall.x0) * u;
  const z = sWallZ(wall, x);
  const h = 0.05;
  const slope = (sWallZ(wall, x + h) - sWallZ(wall, x - h)) / (2 * h);
  // Wall tangent is (1, slope); the face normal is (-slope, 1) on the north face and (slope, -1) on the south face.
  let nx = -slope * face;
  let nz = face;
  const len = Math.hypot(nx, nz) || 1;
  nx /= len;
  nz /= len;
  // The S-wall is a two-sided ribbon with real thickness, so hang the frame clear of its face.
  const off = wall.thickness / 2 + 0.07;
  return {
    ...base,
    roomId: "promenade",
    position: [x + nx * off, 1.62, z + nz * off],
    rotationY: Math.atan2(nx, nz),
    bay: "partition",
    viewDistance: 2.8,
  };
}

/** Artwork hung on the curved oval perimeter at ellipse parameter theta (degrees). */
function ovalArt(base: Omit<Artwork, "position" | "rotationY" | "bay" | "roomId">, thetaDeg: number): Artwork {
  const t = rad(thetaDeg);
  const [cx, cz] = PROMENADE.centre;
  const px = cx + PROMENADE.rx * Math.cos(t);
  const pz = cz + PROMENADE.rz * Math.sin(t);
  // Inward normal of an ellipse.
  let nx = -Math.cos(t) / PROMENADE.rx;
  let nz = -Math.sin(t) / PROMENADE.rz;
  const len = Math.hypot(nx, nz) || 1;
  nx /= len;
  nz /= len;
  return {
    ...base,
    roomId: "promenade",
    position: [px + nx * 0.24, 1.62, pz + nz * 0.24],
    rotationY: Math.atan2(nx, nz),
    bay: "wall",
    viewDistance: 2.5,
  };
}

function nicheArt(base: Omit<Artwork, "position" | "rotationY" | "bay" | "roomId">, angleDeg: number): Artwork {
  const [x, z] = onCircle(ROTUNDA.centre[0], ROTUNDA.centre[1], ROTUNDA.radius - 0.38, angleDeg);
  return { ...base, roomId: "rotunda", position: [x, 1.62, z], rotationY: faceToward(x, z, ROTUNDA.centre[0], ROTUNDA.centre[1]), bay: "niche", viewDistance: 3.2 };
}

/* All works re-hung: ten in the ballroom alcoves, eight in the lengthened hall
   (four per side, clear of the portal columns), twelve on
   the oval perimeter, six on the single centred S-wall, nine in rotunda niches. */
export const ARTWORKS: Artwork[] = [
  { id: "entry-gold", roomId: "ballroom", title: "Gold Face", artist: "EYETA Collection", caption: "A portrait built from warm geometry.", image: "/artworks/extra-01.webp", position: [3, 2.248, 18.52], rotationY: Math.PI, size: [1.27, 2.016], bay: "alcove", viewDistance: 3.6 },
  { id: "modern-rock", roomId: "ballroom", title: "The Rock", artist: "Mezgebu Tesema", caption: "Landscape as memory.", image: "/artworks/modern-rock.webp", position: [9, 1.769, 18.52], rotationY: Math.PI, size: [2.24, 1.059], bay: "alcove", viewDistance: 3.6 },
  { id: "entry-hero", roomId: "ballroom", title: "Figures and Suns", artist: "EYETA Collection", caption: "The collection begins here.", image: "/artworks/entry-hero.webp", position: [15, 2.283, 18.52], rotationY: Math.PI, size: [1.711, 2.086], bay: "alcove", viewDistance: 3.6 },
  { id: "modern-guardian", roomId: "ballroom", title: "Guardian", artist: "Mezgebu Tesema", caption: "A figure keeps watch.", image: "/artworks/modern-guardian.webp", position: [21, 1.875, 18.52], rotationY: Math.PI, size: [1.946, 1.269], bay: "alcove", viewDistance: 3.6 },
  { id: "study-stone-3", roomId: "ballroom", title: "Stone Study III", artist: "Mezgebu Tesema", caption: "Texture, weight and time.", image: "/artworks/extra-10.webp", position: [27, 1.88, 18.52], rotationY: Math.PI, size: [1.929, 1.281], bay: "alcove", viewDistance: 3.6 },
  { id: "entry-city", roomId: "ballroom", title: "Addis Ababa", artist: "EYETA Collection", caption: "The city that holds the art.", image: "/artworks/entry-city.webp", position: [3, 2.11, 1.48], rotationY: 0, size: [1.746, 1.741], bay: "alcove", viewDistance: 3.6 },
  { id: "entry-procession", roomId: "ballroom", title: "Procession", artist: "EYETA Collection", caption: "A movement of people and colour.", image: "/artworks/entry-procession.webp", position: [9, 1.97, 1.48], rotationY: 0, size: [1.849, 1.46], bay: "alcove", viewDistance: 3.6 },
  { id: "entry-gathering", roomId: "ballroom", title: "The Gathering", artist: "EYETA Collection", caption: "Figures together under the sun.", image: "/artworks/extra-02.webp", position: [15, 2.3, 1.48], rotationY: 0, size: [1.386, 2.12], bay: "alcove", viewDistance: 3.6 },
  { id: "modern-light", roomId: "ballroom", title: "Golden Drapery", artist: "Mezgebu Tesema", caption: "Light falling across fabric.", image: "/artworks/modern-light.webp", position: [21, 1.828, 1.48], rotationY: 0, size: [1.736, 1.175], bay: "alcove", viewDistance: 3.6 },
  { id: "study-wall-2", roomId: "ballroom", title: "Rock Face", artist: "Mezgebu Tesema", caption: "A close reading of stone.", image: "/artworks/extra-19.webp", position: [27, 1.882, 1.48], rotationY: 0, size: [1.925, 1.283], bay: "alcove", viewDistance: 3.6 },

  // Four pairs aligned with the coffer centres. Keep the last pair clear of the arch bases.
  { id: "entry-wall-2", roomId: "promenade", title: "In the Market", artist: "Mezgebu Tesema", caption: "Colour and movement in the marketplace.", image: "/artworks/extra-17.webp", position: [42.75, 1.6, 5.6], rotationY: 0, size: [2, 0.805], bay: "wall", viewDistance: 3.2 },
  { id: "entry-celebration", roomId: "promenade", title: "Celebration", artist: "Mezgebu Tesema", caption: "Figures in a shared moment.", image: "/artworks/entry-celebration.webp", position: [42.75, 1.6, 14.4], rotationY: Math.PI, size: [2, 0.805], bay: "wall", viewDistance: 3.2 },
  { id: "hall-n-1", roomId: "promenade", title: "Market Study", artist: "Mezgebu Tesema", caption: "A quiet study of trade and colour.", image: "/artworks/mezgebu-02.webp", position: [32.75, 1.6, 14.4], rotationY: Math.PI, size: [1.688, 1.28], bay: "wall", viewDistance: 2.8 },
  { id: "hall-n-2", roomId: "promenade", title: "Highland Village", artist: "Mezgebu Tesema", caption: "Houses held in the hills.", image: "/artworks/mezgebu-03.webp", position: [36.25, 1.6, 14.4], rotationY: Math.PI, size: [1.918, 1.288], bay: "wall", viewDistance: 2.8 },
  { id: "hall-n-3", roomId: "promenade", title: "Pillars of Light", artist: "Zerihun Yetmgeta", caption: "Pattern, colour and nation.", image: "/artworks/modern-stained.webp", position: [39.75, 1.6, 14.4], rotationY: Math.PI, size: [1.626, 1.87], bay: "wall", viewDistance: 2.8 },
  { id: "hall-s-1", roomId: "promenade", title: "Pattern Field", artist: "Zerihun Yetmgeta", caption: "Geometry borrowed from tradition.", image: "/artworks/zerihun-01.webp", position: [32.75, 1.6, 5.6], rotationY: 0, size: [1.592, 1.815], bay: "wall", viewDistance: 2.8 },
  { id: "hall-s-2", roomId: "promenade", title: "Ancient Script", artist: "Zerihun Yetmgeta", caption: "Signs passed between generations.", image: "/artworks/zerihun-03.webp", position: [36.25, 1.6, 5.6], rotationY: 0, size: [1.491, 1.932], bay: "wall", viewDistance: 2.8 },
  { id: "hall-s-3", roomId: "promenade", title: "Folded Cloth", artist: "Mezgebu Tesema", caption: "Fabric as a landscape.", image: "/artworks/extra-06.webp", position: [39.75, 1.6, 5.6], rotationY: 0, size: [1.833, 1.244], bay: "wall", viewDistance: 2.8 },

  ovalArt({ id: "story-streets", title: "Addis Streets", artist: "EYETA Collection", caption: "The city in everyday motion.", image: "/artworks/story-streets.webp", size: [1.933, 1.573] }, 156),
  ovalArt({ id: "contemporary-vortex", title: "Vortex", artist: "Contemporary Collection", caption: "A green field in motion.", image: "/artworks/contemporary-vortex.webp", size: [1.713, 1.687] }, 129),
  ovalArt({ id: "modern-threshold", title: "Threshold", artist: "Mezgebu Tesema", caption: "An opening into another place.", image: "/artworks/extra-03.webp", size: [2.004, 1.232] }, 102),
  ovalArt({ id: "story-night", title: "Night City", artist: "Mezgebu Tesema", caption: "The city after dark.", image: "/artworks/extra-07.webp", size: [1.917, 1.586] }, 78),
  ovalArt({ id: "hall-wall-3", title: "Stone Country", artist: "Mezgebu Tesema", caption: "A wide landscape in stone.", image: "/artworks/extra-22.webp", size: [1.689, 1.385] }, 51),
  ovalArt({ id: "contemporary-cathedral", title: "Blue Cathedral", artist: "Tewodros Bekele", caption: "A church held in blue.", image: "/artworks/contemporary-cathedral.webp", size: [1.731, 1.67] }, 24),
  ovalArt({ id: "study-stone-1", title: "Stone Study I", artist: "Mezgebu Tesema", caption: "Rock forms in the highlands.", image: "/artworks/extra-08.webp", size: [1.905, 1.496] }, 204),
  ovalArt({ id: "contemporary-ember", title: "Ember", artist: "Contemporary Collection", caption: "Red as a starting point.", image: "/artworks/contemporary-ember.webp", size: [1.889, 1.006] }, 231),
  ovalArt({ id: "story-market", title: "Market Day", artist: "EYETA Collection", caption: "Colour in the marketplace.", image: "/artworks/story-market.webp", size: [2.206, 0.997] }, 258),
  ovalArt({ id: "study-street", title: "Street Scene", artist: "EYETA Collection", caption: "A moment from the city.", image: "/artworks/extra-16.webp", size: [1.322, 1.725] }, 282),
  ovalArt({ id: "hall-stone-2", title: "In the Field", artist: "Mezgebu Tesema", caption: "Figures in an open field.", image: "/artworks/mezgebu-05.webp", size: [2.24, 0.955] }, 309),
  ovalArt({ id: "story-cityscape", title: "Cityscape", artist: "Mezgebu Tesema", caption: "Buildings, light and memory.", image: "/artworks/story-cityscape.webp", size: [2.045, 0.929] }, 336),
  sWallArt({ id: "contemporary-fragment", title: "Fragment", artist: "Contemporary Collection", caption: "A face assembled from colour.", image: "/artworks/contemporary-fragment.webp", size: [1.476, 1.931] }, S_WALLS[0], 0.2, 1),
  sWallArt({ id: "story-rhythms", title: "Rhythms", artist: "EYETA Collection", caption: "A face built from geometry.", image: "/artworks/story-rhythms.webp", size: [1.36, 2.04] }, S_WALLS[0], 0.5, 1),
  sWallArt({ id: "modern-plain", title: "Celebration of the Plain", artist: "Mezgebu Tesema", caption: "Figures beneath a wide sky.", image: "/artworks/extra-04.webp", size: [1.941, 1.174] }, S_WALLS[0], 0.8, 1),
  sWallArt({ id: "hall-portrait", title: "Portrait in Colour", artist: "EYETA Collection", caption: "A face assembled from bright shapes.", image: "/artworks/extra-11.webp", size: [1.648, 1.942] }, S_WALLS[0], 0.2, -1),
  sWallArt({ id: "hall-flag", title: "Flag", artist: "EYETA Collection", caption: "Colour as a statement.", image: "/artworks/extra-12.webp", size: [1.7, 1.7] }, S_WALLS[0], 0.5, -1),
  sWallArt({ id: "hall-man", title: "Portrait of a Man", artist: "EYETA Collection", caption: "A quiet portrait in sepia.", image: "/artworks/extra-13.webp", size: [1.51, 1.887] }, S_WALLS[0], 0.8, -1),
  nicheArt({ id: "rot-stone-1", title: "Standing Stone", artist: "Mezgebu Tesema", caption: "Stone against a wide sky.", image: "/artworks/mezgebu-04.webp", size: [1.562, 1.383] }, 30),
  nicheArt({ id: "rot-stone-2", title: "Stone Study II", artist: "Mezgebu Tesema", caption: "A quiet landscape in stone.", image: "/artworks/extra-09.webp", size: [2.05, 1.142] }, 60),
  nicheArt({ id: "rot-field", title: "Highland Field", artist: "Mezgebu Tesema", caption: "Land held in layers of colour.", image: "/artworks/extra-20.webp", size: [2.05, 1.305] }, 90),
  nicheArt({ id: "rot-standing", title: "Standing Stone", artist: "Mezgebu Tesema", caption: "A vertical mark in the land.", image: "/artworks/extra-14.webp", size: [1.092, 2.04] }, 120),
  nicheArt({ id: "rot-blue", title: "Blue Figure", artist: "Mezgebu Tesema", caption: "A figure held in blue light.", image: "/artworks/extra-15.webp", size: [1.24, 2.04] }, 150),
  nicheArt({ id: "rot-stained", title: "Stained Light", artist: "Tewodros Bekele", caption: "Colour held in lead and glass.", image: "/artworks/extra-05.webp", size: [1.6, 1.6] }, 210),
  nicheArt({ id: "rot-wall-3", title: "Blue Figure", artist: "Mezgebu Tesema", caption: "A figure in evening light.", image: "/artworks/extra-21.webp", size: [1.025, 2.04] }, 240),
  nicheArt({ id: "rot-study", title: "Study II", artist: "Zerihun Yetmgeta", caption: "A small study in pattern.", image: "/artworks/zerihun-02.webp", size: [1.398, 1.832] }, 270),
  nicheArt({ id: "rot-doorway", title: "Doorway", artist: "Mezgebu Tesema", caption: "A portal into a quieter room.", image: "/artworks/extra-18.webp", size: [1.716, 1.387] }, 330),
];

export const EDITORIAL = {
  hero: "/images/hero-painting.webp",
  city: "/images/addis-city.webp",
  reservation: "/images/cubist-face.webp",
  about: "/images/about-woman.webp",
  menu: "/images/menu-rock.webp",
  artistMezgebu: "/images/artist-mezgebu.webp",
  artistZerihun: "/images/artist-zerihun.webp",
  artistJulie: "/images/artist-julie.webp",
};
