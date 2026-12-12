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
   1 Grand Entrance Hall  x0-30 z3-17 h7.8 | 2 Corridor x30-36 z6-14 h4.2
   3 Curved Promenade x36-66 z1-19 h4.0 | 4 Rotunda centre(80,10) r9 h7.8
   5 Sculpture garden x89-97 z5-15
   Unified palette: walls #EAE6DF, floor #D8D4CB, base #2A2927, warm light. */

export const BALLROOM = { min: [0, 3] as [number, number], max: [30, 17] as [number, number], ceiling: 7.8 };
export const CORRIDOR = { min: [30, 6] as [number, number], max: [36, 14] as [number, number], ceiling: 6.67 };
export const PROMENADE = { min: [36, 1] as [number, number], max: [66, 19] as [number, number], cornerRadius: 4, ceiling: 6.67 };
export const ROTUNDA = { centre: [80, 10] as [number, number], radius: 9, ceiling: 7.8 };
export const GARDEN = { min: [89, 5] as [number, number], max: [97, 15] as [number, number] };
export const ALCOVE_X = [3, 9, 15, 21, 27];
export const ALCOVE_WIDTH = 3.6;
export const ALCOVE_DEPTH = 1.3;
export const NICHE_ANGLES = [30, 60, 90, 120, 150, 210, 240, 270, 300, 330];
export const PARTITIONS = [
  { id: "partition-north", centre: [51, 7] as [number, number], radius: 7.2, from: 55, to: 125, height: 3.4 },
  { id: "partition-south", centre: [51, 13] as [number, number], radius: 7.2, from: 235, to: 305, height: 3.4 },
] as const;
export const PLAN_BOUNDS = { minX: 0, maxX: 97, minZ: 1, maxZ: 19 };

const unified = { bg: "#C6BFB0", wall: "#CCC3B2", lamp: "#FFD9AE", accent: "#8C6A48" };

export const SPACES: Space[] = [
  { id: "ballroom", name: "Grand Entrance Hall", theme: "Ballroom", min: [0, 3], max: [30, 17], ceiling: 7.8, palette: unified, label: "GRAND ENTRANCE HALL", kicker: "NOW ENTERING", center: [15, 10], routeProgress: 0, viewPoint: [3.5, 10] },
  { id: "promenade", name: "Curved Exhibition Promenade", theme: "Exhibition Promenade", min: [36, 1], max: [66, 19], ceiling: 6.67, palette: unified, label: "CURVED PROMENADE", kicker: "NOW ENTERING", center: [51, 10], routeProgress: 0, viewPoint: [39.5, 10] },
  { id: "rotunda", name: "Circular Domed Rotunda", theme: "Domed Rotunda", min: [71, 1], max: [89, 19], ceiling: 7.8, palette: unified, label: "DOMED ROTUNDA", kicker: "NOW ENTERING", center: [80, 10], routeProgress: 0, viewPoint: [74, 10] },
];

export const DOORWAYS: Doorway[] = [
  { between: ["ballroom", "promenade"], at: [33, 10], width: 3 },
  { between: ["promenade", "rotunda"], at: [68.5, 10], width: 4 },
];

export const ROUTE_POINTS: Array<[number, number]> = [
  [2, 10], [10, 10], [20, 10], [28, 10], [33, 10], [38, 10],
  [43, 8.5], [47, 10], [51, 10], [56, 11.5], [61, 10], [68.5, 10],
  [74, 10], [76.5, 13.5], [80, 14.8], [83.5, 13.5], [87, 10], [93, 10],
];

const rad = (deg: number) => (deg * Math.PI) / 180;
const faceToward = (px: number, pz: number, tx: number, tz: number) => Math.atan2(tx - px, tz - pz);
const onCircle = (cx: number, cz: number, r: number, deg: number): [number, number] => [
  cx + r * Math.cos(rad(deg)),
  cz + r * Math.sin(rad(deg)),
];

function partitionArt(base: Omit<Artwork, "position" | "rotationY" | "bay" | "roomId">, partition: (typeof PARTITIONS)[number], angleDeg: number): Artwork {
  const [x, z] = onCircle(partition.centre[0], partition.centre[1], partition.radius - 0.15, angleDeg);
  return { ...base, roomId: "promenade", position: [x, 1.5, z], rotationY: faceToward(x, z, partition.centre[0], partition.centre[1]), bay: "partition", viewDistance: 3.0 };
}

function nicheArt(base: Omit<Artwork, "position" | "rotationY" | "bay" | "roomId">, angleDeg: number): Artwork {
  const [x, z] = onCircle(ROTUNDA.centre[0], ROTUNDA.centre[1], ROTUNDA.radius - 0.3, angleDeg);
  return { ...base, roomId: "rotunda", position: [x, 1.5, z], rotationY: faceToward(x, z, ROTUNDA.centre[0], ROTUNDA.centre[1]), bay: "niche", viewDistance: 3.2 };
}

/* All 41 works re-hung proportionally: ballroom one per 6m alcove bay,
   promenade perimeter on 4.5m centres + ~3.5m along partition arcs,
   rotunda one per 30-degree niche. Frame max width 2.1m throughout. */
export const ARTWORKS: Artwork[] = [
  { id: "entry-gold", roomId: "ballroom", title: "Gold Face", artist: "EYETA Collection", caption: "A portrait built from warm geometry.", image: "/artworks/extra-01.webp", position: [3, 1.5, 18.05], rotationY: Math.PI, size: [1.6, 1.6], bay: "alcove", viewDistance: 3.6 },
  { id: "modern-rock", roomId: "ballroom", title: "The Rock", artist: "Mezgebu Tesema", caption: "Landscape as memory.", image: "/artworks/modern-rock.webp", position: [9, 1.5, 18.05], rotationY: Math.PI, size: [2.1, 1.2], bay: "alcove", viewDistance: 3.6 },
  { id: "entry-hero", roomId: "ballroom", title: "Figures and Suns", artist: "EYETA Collection", caption: "The collection begins here.", image: "/artworks/entry-hero.webp", position: [15, 1.5, 18.05], rotationY: Math.PI, size: [1.7, 2.1], bay: "alcove", viewDistance: 3.6 },
  { id: "modern-guardian", roomId: "ballroom", title: "Guardian", artist: "Mezgebu Tesema", caption: "A figure keeps watch.", image: "/artworks/modern-guardian.webp", position: [21, 1.5, 18.05], rotationY: Math.PI, size: [1.9, 1.3], bay: "alcove", viewDistance: 3.6 },
  { id: "study-stone-3", roomId: "ballroom", title: "Stone Study III", artist: "Mezgebu Tesema", caption: "Texture, weight and time.", image: "/artworks/extra-10.webp", position: [27, 1.5, 18.05], rotationY: Math.PI, size: [1.9, 1.3], bay: "alcove", viewDistance: 3.6 },
  { id: "entry-city", roomId: "ballroom", title: "Addis Ababa", artist: "EYETA Collection", caption: "The city that holds the art.", image: "/artworks/entry-city.webp", position: [3, 1.5, 1.95], rotationY: 0, size: [1.9, 1.6], bay: "alcove", viewDistance: 3.6 },
  { id: "entry-procession", roomId: "ballroom", title: "Procession", artist: "EYETA Collection", caption: "A movement of people and colour.", image: "/artworks/entry-procession.webp", position: [9, 1.5, 1.95], rotationY: 0, size: [1.8, 1.5], bay: "alcove", viewDistance: 3.6 },
  { id: "entry-gathering", roomId: "ballroom", title: "The Gathering", artist: "EYETA Collection", caption: "Figures together under the sun.", image: "/artworks/extra-02.webp", position: [15, 1.5, 1.95], rotationY: 0, size: [1.6, 2.0], bay: "alcove", viewDistance: 3.6 },
  { id: "modern-light", roomId: "ballroom", title: "Golden Drapery", artist: "Mezgebu Tesema", caption: "Light falling across fabric.", image: "/artworks/modern-light.webp", position: [21, 1.5, 1.95], rotationY: 0, size: [1.7, 1.2], bay: "alcove", viewDistance: 3.6 },
  { id: "study-wall-2", roomId: "ballroom", title: "Rock Face", artist: "Mezgebu Tesema", caption: "A close reading of stone.", image: "/artworks/extra-19.webp", position: [27, 1.5, 1.95], rotationY: 0, size: [1.9, 1.3], bay: "alcove", viewDistance: 3.6 },
  { id: "entry-wall-2", roomId: "ballroom", title: "In the Market", artist: "Mezgebu Tesema", caption: "Colour and movement in the marketplace.", image: "/artworks/extra-17.webp", position: [0.28, 1.5, 5.6], rotationY: Math.PI / 2, size: [1.9, 1.3], bay: "wall", viewDistance: 3.6 },
  { id: "entry-celebration", roomId: "ballroom", title: "Celebration", artist: "Mezgebu Tesema", caption: "Figures in a shared moment.", image: "/artworks/entry-celebration.webp", position: [0.28, 1.5, 14.4], rotationY: Math.PI / 2, size: [1.9, 1.0], bay: "wall", viewDistance: 3.6 },
  { id: "modern-stained", roomId: "promenade", title: "Pillars of Light", artist: "Zerihun Yetmgeta", caption: "Pattern, colour and nation.", image: "/artworks/modern-stained.webp", position: [33, 1.5, 13.72], rotationY: Math.PI, size: [1.6, 1.9], bay: "wall" },
  { id: "contemporary-fold", roomId: "promenade", title: "Folded Cloth", artist: "Mezgebu Tesema", caption: "Fabric as a landscape.", image: "/artworks/extra-06.webp", position: [33, 1.5, 6.28], rotationY: 0, size: [1.9, 1.2], bay: "wall" },
  { id: "story-streets", roomId: "promenade", title: "Addis Streets", artist: "EYETA Collection", caption: "The city in everyday motion.", image: "/artworks/story-streets.webp", position: [41, 1.5, 18.72], rotationY: Math.PI, size: [1.9, 1.6], bay: "wall" },
  { id: "contemporary-vortex", roomId: "promenade", title: "Vortex", artist: "Contemporary Collection", caption: "A green field in motion.", image: "/artworks/contemporary-vortex.webp", position: [45.5, 1.5, 18.72], rotationY: Math.PI, size: [1.7, 1.7], bay: "wall" },
  { id: "modern-threshold", roomId: "promenade", title: "Threshold", artist: "Mezgebu Tesema", caption: "An opening into another place.", image: "/artworks/extra-03.webp", position: [50, 1.5, 18.72], rotationY: Math.PI, size: [1.9, 1.3], bay: "wall" },
  { id: "story-night", roomId: "promenade", title: "Night City", artist: "Mezgebu Tesema", caption: "The city after dark.", image: "/artworks/extra-07.webp", position: [54.5, 1.5, 18.72], rotationY: Math.PI, size: [1.9, 1.6], bay: "wall" },
  { id: "hall-wall-3", roomId: "promenade", title: "Stone Country", artist: "Mezgebu Tesema", caption: "A wide landscape in stone.", image: "/artworks/extra-22.webp", position: [59, 1.5, 18.72], rotationY: Math.PI, size: [1.8, 1.3], bay: "wall" },
  { id: "study-stone-1", roomId: "promenade", title: "Stone Study I", artist: "Mezgebu Tesema", caption: "Rock forms in the highlands.", image: "/artworks/extra-08.webp", position: [41, 1.5, 1.28], rotationY: 0, size: [1.9, 1.5], bay: "wall" },
  { id: "contemporary-ember", roomId: "promenade", title: "Ember", artist: "Contemporary Collection", caption: "Red as a starting point.", image: "/artworks/contemporary-ember.webp", position: [45.5, 1.5, 1.28], rotationY: 0, size: [1.9, 1.0], bay: "wall" },
  { id: "story-market", roomId: "promenade", title: "Market Day", artist: "EYETA Collection", caption: "Colour in the marketplace.", image: "/artworks/story-market.webp", position: [50, 1.5, 1.28], rotationY: 0, size: [2.0, 1.1], bay: "wall" },
  { id: "study-street", roomId: "promenade", title: "Street Scene", artist: "EYETA Collection", caption: "A moment from the city.", image: "/artworks/extra-16.webp", position: [54.5, 1.5, 1.28], rotationY: 0, size: [1.9, 1.2], bay: "wall" },
  { id: "hall-stone-2", roomId: "promenade", title: "In the Field", artist: "Mezgebu Tesema", caption: "Figures in an open field.", image: "/artworks/mezgebu-05.webp", position: [59, 1.5, 1.28], rotationY: 0, size: [1.8, 1.2], bay: "wall" },
  { id: "contemporary-cathedral", roomId: "promenade", title: "Blue Cathedral", artist: "Tewodros Bekele", caption: "A church held in blue.", image: "/artworks/contemporary-cathedral.webp", position: [65.72, 1.5, 5.2], rotationY: -Math.PI / 2, size: [1.7, 1.7], bay: "wall" },
  { id: "story-cityscape", roomId: "promenade", title: "Cityscape", artist: "Mezgebu Tesema", caption: "Buildings, light and memory.", image: "/artworks/story-cityscape.webp", position: [65.72, 1.5, 14.8], rotationY: -Math.PI / 2, size: [1.9, 1.0], bay: "wall" },
  partitionArt({ id: "contemporary-fragment", title: "Fragment", artist: "Contemporary Collection", caption: "A face assembled from colour.", image: "/artworks/contemporary-fragment.webp", size: [1.5, 1.9] }, PARTITIONS[0], 118),
  partitionArt({ id: "story-rhythms", title: "Rhythms", artist: "EYETA Collection", caption: "A face built from geometry.", image: "/artworks/story-rhythms.webp", size: [1.4, 2.0] }, PARTITIONS[0], 90),
  partitionArt({ id: "modern-plain", title: "Celebration of the Plain", artist: "Mezgebu Tesema", caption: "Figures beneath a wide sky.", image: "/artworks/extra-04.webp", size: [1.9, 1.2] }, PARTITIONS[0], 62),
  partitionArt({ id: "hall-portrait", title: "Portrait in Colour", artist: "EYETA Collection", caption: "A face assembled from bright shapes.", image: "/artworks/extra-11.webp", size: [1.6, 2.0] }, PARTITIONS[1], 242),
  partitionArt({ id: "hall-flag", title: "Flag", artist: "EYETA Collection", caption: "Colour as a statement.", image: "/artworks/extra-12.webp", size: [1.7, 1.7] }, PARTITIONS[1], 270),
  partitionArt({ id: "hall-man", title: "Portrait of a Man", artist: "EYETA Collection", caption: "A quiet portrait in sepia.", image: "/artworks/extra-13.webp", size: [1.5, 1.9] }, PARTITIONS[1], 298),
  nicheArt({ id: "hall-stone-1", title: "Standing Stone", artist: "Mezgebu Tesema", caption: "Stone against a wide sky.", image: "/artworks/mezgebu-04.webp", size: [1.8, 1.2] }, 30),
  nicheArt({ id: "study-stone-2", title: "Stone Study II", artist: "Mezgebu Tesema", caption: "A quiet landscape in stone.", image: "/artworks/extra-09.webp", size: [1.9, 1.4] }, 60),
  nicheArt({ id: "study-wall-3", title: "Highland Field", artist: "Mezgebu Tesema", caption: "Land held in layers of colour.", image: "/artworks/extra-20.webp", size: [1.8, 1.6] }, 90),
  nicheArt({ id: "study-standing", title: "Standing Stone", artist: "Mezgebu Tesema", caption: "A vertical mark in the land.", image: "/artworks/extra-14.webp", size: [1.5, 1.9] }, 120),
  nicheArt({ id: "hall-blue", title: "Blue Figure", artist: "Mezgebu Tesema", caption: "A figure held in blue light.", image: "/artworks/extra-15.webp", size: [1.5, 2.0] }, 150),
  nicheArt({ id: "contemporary-stained", title: "Stained Light", artist: "Tewodros Bekele", caption: "Colour held in lead and glass.", image: "/artworks/extra-05.webp", size: [1.6, 1.6] }, 210),
  nicheArt({ id: "story-wall-3", title: "Blue Figure", artist: "Mezgebu Tesema", caption: "A figure in evening light.", image: "/artworks/extra-21.webp", size: [1.5, 1.9] }, 240),
  nicheArt({ id: "hall-study", title: "Study II", artist: "Zerihun Yetmgeta", caption: "A small study in pattern.", image: "/artworks/zerihun-02.webp", size: [1.6, 1.6] }, 270),
  nicheArt({ id: "story-wall-2", title: "Doorway", artist: "Mezgebu Tesema", caption: "A portal into a quieter room.", image: "/artworks/extra-18.webp", size: [1.7, 1.4] }, 330),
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
