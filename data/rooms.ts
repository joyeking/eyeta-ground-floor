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
};

export const SPACES: Space[] = [
  { id: "entry", name: "The Collection", theme: "Entry Hall", min: [0, 0], max: [9, 9], ceiling: 3.6, palette: { bg: "#f8f6f1", wall: "#d3ccc0", lamp: "#f2704a", accent: "#c8723e" }, label: "THE COLLECTION", kicker: "NOW ENTERING", center: [4.5, 4.5], routeProgress: 0 },
  { id: "modernists", name: "Ethiopian Modernists", theme: "Ochre Room", min: [9, 0], max: [18, 9], ceiling: 3.6, palette: { bg: "#f8f6f1", wall: "#d3ccc0", lamp: "#f2704a", accent: "#a63c2a" }, label: "ETHIOPIAN MODERNISTS", kicker: "NOW ENTERING", center: [13.5, 4.5], routeProgress: 0 },
  { id: "contemporary", name: "Contemporary Voices", theme: "Light Room", min: [0, 9], max: [9, 18], ceiling: 3.6, palette: { bg: "#f8f6f1", wall: "#d3ccc0", lamp: "#f2704a", accent: "#3a756e" }, label: "CONTEMPORARY VOICES", kicker: "NOW ENTERING", center: [4.5, 13.5], routeProgress: 0 },
  { id: "story", name: "Story & Coffee", theme: "Sepia Room", min: [9, 9], max: [18, 18], ceiling: 3.6, palette: { bg: "#f8f6f1", wall: "#d3ccc0", lamp: "#f2704a", accent: "#8c5a34" }, label: "STORY & COFFEE", kicker: "NOW ENTERING", center: [13.5, 13.5], routeProgress: 0 },
  { id: "study", name: "The Print Study", theme: "Study Room", min: [18, 9], max: [27, 18], ceiling: 3.4, palette: { bg: "#f8f6f1", wall: "#d3ccc0", lamp: "#f2704a", accent: "#75523a" }, label: "THE PRINT STUDY", kicker: "NOW ENTERING", center: [22.5, 13.5], routeProgress: 0 },
  { id: "hall", name: "The Long Hall", theme: "Gallery Hall", min: [0, 18], max: [27, 21], ceiling: 3.2, palette: { bg: "#f8f6f1", wall: "#d3ccc0", lamp: "#f2704a", accent: "#9c6b45" }, label: "THE LONG HALL", kicker: "NOW ENTERING", center: [13.5, 19.5], routeProgress: 0 },
];

export const DOORWAYS: Doorway[] = [
  { between: ["entry", "modernists"], at: [9, 4.5], width: 2.4 },
  { between: ["entry", "contemporary"], at: [4.5, 9], width: 2.4 },
  { between: ["modernists", "story"], at: [13.5, 9], width: 2.4 },
  { between: ["contemporary", "story"], at: [9, 13.5], width: 2.4 },
  { between: ["story", "study"], at: [18, 13.5], width: 2.4 },
  { between: ["contemporary", "hall"], at: [4.5, 18], width: 2.4 },
  { between: ["story", "hall"], at: [13.5, 18], width: 2.4 },
  { between: ["study", "hall"], at: [22.5, 18], width: 2.4 },
];

export const ROUTE_POINTS: Array<[number, number]> = [
  [4.5, 7.8], [4.5, 4.5], [8.2, 4.5], [9.8, 4.5], [13.5, 4.5],
  [13.5, 8.2], [13.5, 9.8], [13.5, 13.5], [17.0, 13.5], [19.0, 13.5],
  [22.5, 13.5], [22.5, 15.8], [22.5, 17.2], [22.5, 19.5], [17.0, 19.5],
  [13.5, 19.5], [8.5, 19.5], [4.5, 19.5], [4.5, 17.5], [4.5, 13.5],
  [4.5, 10.0], [4.5, 9.2],
];

export const ARTWORKS: Artwork[] = [
  // Entry hall
  { id: "entry-hero", roomId: "entry", title: "Figures and Suns", artist: "EYETA Collection", caption: "The collection begins here.", image: "/artworks/entry-hero.webp", position: [3.0, 1.62, 0.3], rotationY: 0, size: [1.7, 2.1] },
  { id: "entry-city", roomId: "entry", title: "Addis Ababa", artist: "EYETA Collection", caption: "The city that holds the art.", image: "/artworks/entry-city.webp", position: [6.2, 1.62, 0.3], rotationY: 0, size: [1.9, 1.6] },
  { id: "entry-procession", roomId: "entry", title: "Procession", artist: "EYETA Collection", caption: "A movement of people and colour.", image: "/artworks/entry-procession.webp", position: [0.3, 1.62, 6.6], rotationY: Math.PI / 2, size: [1.8, 1.5] },
  { id: "entry-celebration", roomId: "entry", title: "Celebration", artist: "Mezgebu Tesema", caption: "Figures in a shared moment.", image: "/artworks/entry-celebration.webp", position: [8.7, 1.62, 1.8], rotationY: -Math.PI / 2, size: [1.9, 1.0] },
  { id: "entry-gold", roomId: "entry", title: "Gold Face", artist: "EYETA Collection", caption: "A portrait built from warm geometry.", image: "/artworks/extra-01.webp", position: [7.2, 1.62, 8.7], rotationY: Math.PI, size: [1.6, 1.6] },
  { id: "entry-gathering", roomId: "entry", title: "The Gathering", artist: "EYETA Collection", caption: "Figures together under the sun.", image: "/artworks/extra-02.webp", position: [1.8, 1.62, 8.7], rotationY: Math.PI, size: [1.6, 2.0] },
  // Ethiopian Modernists
  { id: "modern-rock", roomId: "modernists", title: "The Rock", artist: "Mezgebu Tesema", caption: "Landscape as memory.", image: "/artworks/modern-rock.webp", position: [10.5, 1.62, 8.7], rotationY: Math.PI, size: [2.1, 1.2] },
  { id: "modern-guardian", roomId: "modernists", title: "Guardian", artist: "Mezgebu Tesema", caption: "A figure keeps watch.", image: "/artworks/modern-guardian.webp", position: [16.3, 1.62, 8.7], rotationY: Math.PI, size: [1.9, 1.3] },
  { id: "modern-stained", roomId: "modernists", title: "Pillars of Light", artist: "Zerihun Yetmgeta", caption: "Pattern, colour and nation.", image: "/artworks/modern-stained.webp", position: [9.3, 1.62, 1.8], rotationY: Math.PI / 2, size: [1.6, 1.9] },
  { id: "modern-light", roomId: "modernists", title: "Golden Drapery", artist: "Mezgebu Tesema", caption: "Light falling across fabric.", image: "/artworks/modern-light.webp", position: [17.7, 1.62, 6.5], rotationY: -Math.PI / 2, size: [1.7, 1.2] },
  { id: "modern-threshold", roomId: "modernists", title: "Threshold", artist: "Mezgebu Tesema", caption: "An opening into another place.", image: "/artworks/extra-03.webp", position: [11.55, 1.62, 0.3], rotationY: 0, size: [1.9, 1.3] },
  { id: "modern-plain", roomId: "modernists", title: "Celebration of the Plain", artist: "Mezgebu Tesema", caption: "Figures beneath a wide sky.", image: "/artworks/extra-04.webp", position: [15.45, 1.62, 0.3], rotationY: 0, size: [1.9, 1.2] },
  // Contemporary Voices
  { id: "contemporary-vortex", roomId: "contemporary", title: "Vortex", artist: "Contemporary Collection", caption: "A green field in motion.", image: "/artworks/contemporary-vortex.webp", position: [1.8, 1.62, 9.3], rotationY: 0, size: [1.7, 1.7] },
  { id: "contemporary-fragment", roomId: "contemporary", title: "Fragment", artist: "Contemporary Collection", caption: "A face assembled from colour.", image: "/artworks/contemporary-fragment.webp", position: [7.1, 1.62, 9.3], rotationY: 0, size: [1.5, 1.9] },
  { id: "contemporary-ember", roomId: "contemporary", title: "Ember", artist: "Contemporary Collection", caption: "Red as a starting point.", image: "/artworks/contemporary-ember.webp", position: [0.3, 1.62, 11.5], rotationY: Math.PI / 2, size: [1.9, 1.0] },
  { id: "contemporary-cathedral", roomId: "contemporary", title: "Blue Cathedral", artist: "Tewodros Bekele", caption: "A church held in blue.", image: "/artworks/contemporary-cathedral.webp", position: [8.7, 1.62, 16.2], rotationY: -Math.PI / 2, size: [1.7, 1.7] },
  { id: "contemporary-stained", roomId: "contemporary", title: "Stained Light", artist: "Tewodros Bekele", caption: "Colour held in lead and glass.", image: "/artworks/extra-05.webp", position: [7.2, 1.62, 17.7], rotationY: Math.PI, size: [1.6, 1.6] },
  { id: "contemporary-fold", roomId: "contemporary", title: "Folded Cloth", artist: "Mezgebu Tesema", caption: "Fabric as a landscape.", image: "/artworks/extra-06.webp", position: [1.8, 1.62, 17.7], rotationY: Math.PI, size: [1.9, 1.2] },
  // Story & Coffee
  { id: "story-streets", roomId: "story", title: "Addis Streets", artist: "EYETA Collection", caption: "The city in everyday motion.", image: "/artworks/story-streets.webp", position: [10.6, 1.62, 9.3], rotationY: 0, size: [1.9, 1.6] },
  { id: "story-rhythms", roomId: "story", title: "Rhythms", artist: "EYETA Collection", caption: "A face built from geometry.", image: "/artworks/story-rhythms.webp", position: [16.0, 1.62, 9.3], rotationY: 0, size: [1.4, 2.0] },
  { id: "story-market", roomId: "story", title: "Market Day", artist: "EYETA Collection", caption: "Colour in the marketplace.", image: "/artworks/story-market.webp", position: [9.3, 1.62, 10.4], rotationY: Math.PI / 2, size: [2.0, 1.1] },
  { id: "story-cityscape", roomId: "story", title: "Cityscape", artist: "Mezgebu Tesema", caption: "Buildings, light and memory.", image: "/artworks/story-cityscape.webp", position: [17.7, 1.62, 16.5], rotationY: -Math.PI / 2, size: [1.9, 1.0] },
  { id: "story-night", roomId: "story", title: "Night City", artist: "Mezgebu Tesema", caption: "The city after dark.", image: "/artworks/extra-07.webp", position: [10.8, 1.62, 17.7], rotationY: Math.PI, size: [1.9, 1.6] },
  // The Print Study
  { id: "study-stone-1", roomId: "study", title: "Stone Study I", artist: "Mezgebu Tesema", caption: "Rock forms in the highlands.", image: "/artworks/extra-08.webp", position: [18.3, 1.62, 10.5], rotationY: Math.PI / 2, size: [1.9, 1.5] },
  { id: "study-stone-2", roomId: "study", title: "Stone Study II", artist: "Mezgebu Tesema", caption: "A quiet landscape in stone.", image: "/artworks/extra-09.webp", position: [18.3, 1.62, 16.4], rotationY: Math.PI / 2, size: [1.9, 1.4] },
  { id: "study-stone-3", roomId: "study", title: "Stone Study III", artist: "Mezgebu Tesema", caption: "Texture, weight and time.", image: "/artworks/extra-10.webp", position: [26.7, 1.62, 11.5], rotationY: -Math.PI / 2, size: [1.9, 1.3] },
  { id: "study-standing", roomId: "study", title: "Standing Stone", artist: "Mezgebu Tesema", caption: "A vertical mark in the land.", image: "/artworks/extra-14.webp", position: [19.8, 1.62, 17.7], rotationY: Math.PI, size: [1.5, 1.9] },
  { id: "study-street", roomId: "study", title: "Street Scene", artist: "EYETA Collection", caption: "A moment from the city.", image: "/artworks/extra-16.webp", position: [24.5, 1.62, 9.3], rotationY: 0, size: [1.9, 1.2] },
  { id: "entry-wall-2", roomId: "entry", title: "In the Market", artist: "Mezgebu Tesema", caption: "Colour and movement in the marketplace.", image: "/artworks/extra-17.webp", position: [0.3, 1.62, 2.4], rotationY: Math.PI / 2, size: [1.9, 0.9] },
  { id: "story-wall-2", roomId: "story", title: "Doorway", artist: "Mezgebu Tesema", caption: "A portal into a quieter room.", image: "/artworks/extra-18.webp", position: [17.7, 1.62, 10.6], rotationY: -Math.PI / 2, size: [1.7, 1.4] },
  { id: "study-wall-2", roomId: "study", title: "Rock Face", artist: "Mezgebu Tesema", caption: "A close reading of stone.", image: "/artworks/extra-19.webp", position: [26.7, 1.62, 15.0], rotationY: -Math.PI / 2, size: [1.9, 1.3] },
  { id: "study-wall-3", roomId: "study", title: "Highland Field", artist: "Mezgebu Tesema", caption: "Land held in layers of colour.", image: "/artworks/extra-20.webp", position: [20.5, 1.62, 9.3], rotationY: 0, size: [1.8, 1.6] },
  { id: "story-wall-3", roomId: "story", title: "Blue Figure", artist: "Mezgebu Tesema", caption: "A figure in evening light.", image: "/artworks/extra-21.webp", position: [16.5, 1.62, 17.7], rotationY: Math.PI, size: [1.5, 1.9] },
  { id: "hall-wall-3", roomId: "hall", title: "Stone Country", artist: "Mezgebu Tesema", caption: "A wide landscape in stone.", image: "/artworks/extra-22.webp", position: [25.35, 1.62, 18.2], rotationY: 0, size: [1.8, 1.3], viewDistance: 1.5 },  // The Long Hall
  { id: "hall-portrait", roomId: "hall", title: "Portrait in Colour", artist: "EYETA Collection", caption: "A face assembled from bright shapes.", image: "/artworks/extra-11.webp", position: [3.4, 1.62, 20.8], rotationY: Math.PI, size: [1.6, 2.0], viewDistance: 1.5 },
  { id: "hall-flag", roomId: "hall", title: "Flag", artist: "EYETA Collection", caption: "Colour as a statement.", image: "/artworks/extra-12.webp", position: [8.5, 1.62, 20.8], rotationY: Math.PI, size: [1.7, 1.7], viewDistance: 1.5 },
  { id: "hall-man", roomId: "hall", title: "Portrait of a Man", artist: "EYETA Collection", caption: "A quiet portrait in sepia.", image: "/artworks/extra-13.webp", position: [13.5, 1.62, 20.8], rotationY: Math.PI, size: [1.5, 1.9], viewDistance: 1.5 },
  { id: "hall-blue", roomId: "hall", title: "Blue Figure", artist: "Mezgebu Tesema", caption: "A figure held in blue light.", image: "/artworks/extra-15.webp", position: [18.5, 1.62, 20.8], rotationY: Math.PI, size: [1.5, 2.0], viewDistance: 1.5 },
  { id: "hall-study", roomId: "hall", title: "Study II", artist: "Zerihun Yetmgeta", caption: "A small study in pattern.", image: "/artworks/zerihun-02.webp", position: [23.6, 1.62, 20.8], rotationY: Math.PI, size: [1.6, 1.6], viewDistance: 1.5 },
  { id: "hall-stone-1", roomId: "hall", title: "Standing Stone", artist: "Mezgebu Tesema", caption: "Stone against a wide sky.", image: "/artworks/mezgebu-04.webp", position: [8.5, 1.62, 18.2], rotationY: 0, size: [1.8, 1.2], viewDistance: 1.5 },
  { id: "hall-stone-2", roomId: "hall", title: "In the Field", artist: "Mezgebu Tesema", caption: "Figures in an open field.", image: "/artworks/mezgebu-05.webp", position: [18.0, 1.62, 18.2], rotationY: 0, size: [1.8, 1.2], viewDistance: 1.5 },];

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