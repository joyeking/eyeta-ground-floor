> **Live:** https://eyeta-ground-floor.pages.dev
> **Source:** https://github.com/joyeking/eyeta-ground-floor

# EYETA — Museum of Art in Addis Ababa

A full rebuild of the Framer design as a guided, scroll/drag 3D journey through a museum floor plan.

## Deploy

```bash
npm run build
npx wrangler pages deploy out --project-name eyeta-ground-floor --branch master
```

The site is a fully static export, so any static host works. Image files are served directly as WebP (`images.unoptimized`).

## Run

```bash
npm install
npm run dev     # http://localhost:3000
npm run build   # production build
```

Node 18.18+ required. All imagery is supplied from the user's original high-resolution files;
`scripts/prepare-images.mjs` regenerates the 2048px WebP textures in `public/artworks` and
editorial images in `public/images` from `D:\Media\download\Work\ET art`.

## Current walkthrough

Three main stops connect the Grand Entrance Hall, Oval Promenade and Domed Rotunda.
The floor plan also lets visitors stop in the Long Gallery Hall and Sculpture Garden.
The collection has 45 selectable works, using the original WebP aspect ratios.

- `data/rooms.ts` defines the hang and route. `lib/geometry.ts` and `lib/pathfind.ts`
  describe obstacles and plan glides to rooms and individual works.
- `components/scene/HybridRig.tsx` handles walking, turning, room jumps, and
  inspection. Close-up distance accounts for canvas size, viewport and stanchions.
- `lib/lighting.ts` positions the fixtures. Five daylight sources use fixed shadow
  maps, and a pool of 16 direct lights follows the visitor. In the oval,
  `lib/ovalLightMap.ts` bakes a diffuse wall wash and frame shadows in arc-length
  coordinates so distant displays stay lit.
- `components/scene/Rotunda.tsx` builds twelve deep bays and a coffered dome.
  `Sculpture.tsx` generates the cast forms for the central plinth, niche and garden.
- **INDEX** offers a collection list. Artist pages, About and Reservations remain
  available from the menu.

## Architecture notes

See `../AGENTS.md` for the complete build brief, the shutabug reference analysis and the GitHub
repo findings that informed the implementation. See `../Eyeta-Gallery-Analysis.md` for the research.

## Controls

- **WASD** to walk; **↑ ↓** to move forward and back; **← →** to turn.
- **Drag** to look around. Double-click the canvas for pointer lock; Escape releases it.
  **Page Up / Page Down** tilt the view. **Home** levels it.
- **Scroll up** to step forward, **down** to step back. On touchscreens, drag
  horizontally to turn and vertically to walk.
- **Click or tap a painting** to approach. Select it again or choose **VIEW ARTWORK**
  for the detail panel. **Escape** closes details, then returns to the previous view.
- **Floor plan** to choose a space; **INDEX** to find a particular work.
  Reduced motion skips camera glides.
