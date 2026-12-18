# EYETA — Ground Floor Plan (three-zone rebuild)

For the current layout, controls and lighting implementation, see [README.md](README.md#current-walkthrough).
The notes below record the earlier floor plans and design iterations in chronological order.

Fork of `eyeta/` redesigned from the provided ground-floor plan image.
Non-art rooms from that drawing (offices, art storage/prep, staff room,
restrooms, coat check, guard/reception clutter, gift shop/bookstore) are
**excluded**. Every space below exists to show art, and the visitor is
directed through the openings from zone to zone, then toward each artist.

## Zones (west → east, metres)

| # | Zone | Footprint | Ceiling |
|---|------|-----------|---------|
| 1 | Grand Entrance Hall (Ballroom) | x 0–30, z 3–17 (30 × 14) | 7.8 m |
| 2 | Long gallery hall (transition) | x 30–44.5, z 6–14 (14.5 × 8) | 4.2 m |
| 3 | Oval promenade | oval centre (66, 10), rx 22.5, rz 9, flat-cut portals at x 44.5 / 87.5 (43 × 18) | 4.0 m |
| 4 | Circular domed rotunda | centre (101.8, 10), radius 9 | 7.8 m + dome |
| 5 | Sculpture garden terrace (glimpse east) | x 110.8–118.8, z 5–15 | open |

Route: entrance (west portal, z 10) → down the ballroom → lengthened
gallery hall (14.5 m) → oval west portal → serpentine central walk
between the two S-curved walls → oval east portal → neck → rotunda west
portal → around the central plinth → east portal → garden.

## Promenade geometry (oval + S-walls)

- The hall perimeter is a true ellipse (rx 22.5, rz 9) with a 1 m flat
  cut at each tip to receive the 4 m portals; no rounded-rectangle sides.
  Floor, ceiling, perimeter wall, baseboard and ceiling cove all follow
  the same oval outline.
- Inside are **two full-height S-curved walls** (north and south of the
  central walk), not C-shaped partitions. Each wall runs x 50.35–81.65
  with one full sine period, amplitude 1.8 m, centre lines at z 12.7
  (north) and 7.3 (south), height 4.0 m, thickness 0.34 m.
- Arc length of each S-wall is **32.30 m = 75.1% of the 43 m flat-to-flat
  hall length** (`S_WALL_LENGTH_RATIO` in `data/rooms.ts`).
- The walls are plaster walls with shadow-gap skirting on both faces and
  trimmed full-height end posts; art hangs on their outer faces. The
  5.4 m clear central walk is a continuous S-curve.

## Unified palette (all three zones)

- Walls: warm putty-cream matte micro-plaster **#EAE6DF**, dark
  shadow-gap baseboards **#2A2927**.
- Floor: poured warm-greige micro-cement **#D8D4CB** on walkways; pale
  white-washed oak only inside ballroom alcoves and promenade display bays.
- Light: warm-neutral 3000–3200 K cove strips + soft wall-wash spots
  (faked with additive planes, as before — no per-artwork real lights).
  Ballroom: two frosted skylight panels. Promenade: perimeter cove ribbon.
  Rotunda: concealed cove ring + glowing oculus + niche uplights.

## Proportional hang (41 works, IDs unchanged from the previous site)

- Ballroom: 6 m bay rhythm, pilasters on bay lines, one work centred in
  each of 10 arched alcoves (frames ≤ 2.1 m ⇒ ≥ 3.9 m clear wall between
  frames); one eye-level work flanking each side of the entrance portal.
- Long gallery hall: one centred work on each side wall, framed by two
  pairs of shallow pilasters that divide the 14.5 m hall into three bays.
- Promenade: twelve perimeter works on the oval wall, six on each long
  arc at ellipse parameters 24°/51°/78°/102°/129°/156° and their
  southern mirrors; two flanking the east portal; three per S-curved
  wall on the outer face (u = 0.2 / 0.5 / 0.8 along the wall).
- Rotunda: one featured painting centred in 9 of the 12 radial niches
  (30° rhythm); the south-east niche (300°) holds a bronze sculpture on a
  pedestal; west = entry portal, east = garden portal. Centre: low
  tiered circular plinth with a bronze sculpture.

## Camera & controls (unchanged behaviour from the current site)

Guided-free hybrid rig (`HybridRig`): WASD walk, drag / double-click
pointer-lock / arrow keys to look, wheel to step forward/back, collision
against every wall, curved partition, rotunda circle, plinth and garden
hedges (segment + circle colliders in `lib/geometry.ts`). Clicking a
work glides in (5 s ease); clicking again opens its detail panel;
Esc/click-away returns. Idle guidance nudges toward the next work after
1.8 s without input, never pulling the visitor backwards. Minimap is a
true top-down SVG of the new plan with a live visitor dot; room arrows
and minimap clicks travel between zones. INDEX mode remains the
accessible non-3D fallback.

## Files

- `data/rooms.ts` — SPACES (3 zones), plan constants, S_WALLS,
  promenade outline/arc helpers, ROUTE_POINTS, all 41 ARTWORKS.
- `lib/geometry.ts` — COLLISION_SEGMENTS, CIRCLE_COLLIDERS, zoneAt().
- `components/scene/FloorPlan.tsx` — ballroom, long gallery hall, oval
  floor/ceiling/perimeter, S-walls, rotunda, dome, garden architecture.
- `components/ui/Minimap.tsx` — data-driven minimap SVG of the oval plan.
- `components/ui/PlanGlyph.tsx` — shared plan glyph for INDEX / Visit map.
- `lib/textures.ts` — micro-cement + bleached-oak procedural textures.

Intentional simplifications: ballroom ceiling is a flat coffered slab at
7.8 m with beams/skylights/coves (the vault reads through the arch bands
and tall proportions); rotunda dome coffers are rings + radial ribs.

## Feedback pass 1 (grand hall review)

- Rectangular slab panels behind/above the alcove arches removed; the arch
  now closes with a semicircular infill following its curve. Pilasters and
  entablature kept. Same treatment in the rotunda niches.
- Palette deepened site-wide: walls are now darker warm putty (#CCC3B2),
  columns/pilasters/arch trim are lighter grey-rose (#E0D8D6), floors and
  ceilings are tinted down, and scene lighting is roughly halved so the
  hall no longer washes out.
- Portal openings raised: ballroom west 4.6 m, ballroom→corridor 4.2 m,
  promenade portals 3.7 m (near its 4.0 m ceiling), rotunda portals 4.4 m.
- Camera eye level set to 1.65 m (common adult eye level); every artwork
  re-hung at the standard 1.5 m centreline.

## Feedback pass 2 (arch depth, ceiling light, entrance columns)

- The full depth of every arch now carries the light grey-rose arch colour:
  alcove back wall and side jambs, semicircular arch infill, and a curved
  vault soffit closing the recess top following the arch curve (no
  rectangular slab). Niche jambs/infills match. The thin arch band is the
  same colour as its surround, so it reads as a moulding relief.
- Skylight panels and the rotunda oculus restored to full luminous
  brightness; the ballroom cove strip now runs around all four ceiling
  edges.
- Entrance colour play restored: trim-coloured portal columns with
  capitals and bases at the main entrance, the ballroom→corridor portal
  (both faces), and both promenade portals; trim lightened to #E9DFDB
  against the darker walls.
- Arch colour pass: the entire arch area — recess back wall and jambs from
  floor to ceiling, the arch band, the semicircular infill and the curved
  vault soffit — now carries one deeper warm taupe (#AC9E88), distinct from
  both the darker wall piers and the light grey-rose portal columns.
- Arch colour correction: alcove arch band line removed entirely. Taupe
  (#AC9E88) now runs from the floor up through the middle arch part
  (semicircular infill + vault soffit, top at 4.95 m); above the arch the
  recess reverts to the light grey-rose trim colour up to the ceiling.
- Arch-top lamps: a bronze spot fixture (canopy, drop rod, tilted head,
  glowing bulb) is mounted at the apex of every ballroom alcove vault and
  rotunda niche arch, aimed down at the work — additional to the per-frame
  track spots, which remain in all settings.
- Spandrel correction: the wall face above each arch curve (spandrel
  corners + band up to the ceiling) is now a shaped wall-coloured panel
  following the curve; the solid semicircle disc is removed so the arch
  opening is genuinely open onto the taupe recess, vault and arch-top
  lamp. Same treatment in the rotunda niches.

## Feedback pass 3 (longer hall, oval promenade, S-curved walls)

- The gallery hall next to the ballroom is lengthened from 6 m to 14.5 m
  (x 30–44.5), with three shallow-pilaster bays, its two facing works
  recentred, and the promenade portal moved to x 44.5.
- The promenade is lengthened from 30 m to 43 m flat-to-flat (45 m overall)
  and rebuilt as a true oval (rx 22.5, rz 9, flat-cut portal ends) — floor,
  ceiling, perimeter wall, skirting and curved ceiling cove all follow the
  oval. The rotunda and garden shift east accordingly (rotunda centre
  101.8, garden 110.8–118.8).
- The two C-shaped linen partitions are removed. In their place are two
  full-height plaster S-curved walls (north and south of the central walk),
  each 32.30 m along its arc = 75.1% of the 43 m hall length, with dark
  shadow-gap skirting on both faces and trimmed end posts.
- All promenade works re-hung: 12 on the oval perimeter (6 per long arc,
  viewing distance 2.5 m so every view point clears the S-walls), 3 on the
  outer face of each S-wall, 2 in the lengthened hall. Rotunda works follow
  the shifted centre automatically.
- Minimap, INDEX route glyph and Visit map are now generated from the same
  plan data (new `PlanGlyph.tsx`), and collision/pathfinding bounds follow
  `PLAN_BOUNDS`.

## Feedback pass 4 (classical ballroom, cream arch hall, midnight promenade)

- Ballroom: room height raised to 11.4 m with the flat coffered ceiling
  removed — the upper walls now rise as a pale clerestory above a
  dentilled stone entablature (y 9.0 m) to a high pale ceiling with ribs,
  a perimeter cove and three round skylights (r 1.5 m). Ten semicircular
  lunette windows sit in the clerestory above the alcove arches. The
  walls are deep slate-blue (lower alcove and upper wall slightly
  different tones) with stone-skirted arches and stone end-wall portals.
- Columns redesigned as Ionic (new `components/scene/Classical.tsx`):
  plinth, Attic base, fluted tapering shaft, astragal, echinus with egg
  band, two volute scrolls with eyes, canalis and abacus. Twelve engaged
  columns (r 0.4, h 9.0) line the colonnade; four freestanding portal
  columns (r 0.3) on pedestals with stone entablature blocks frame the
  west entrance and the east portal.
- Hallway: widened to 9.2 m (z 5.4–14.6) and raised to 6.0 m. Cream
  limestone ashlar walls over a near-black polished marble floor, a
  beamed ceiling with downlights, and a design above 4 m: string course
  at 4.03 m, framed upper-wall panelling with pilasters (4.12–5.34 m),
  a dentilled cornice at 5.34 m, and transverse ceiling beams that spring
  from the pilasters so wall design and ceiling read as one composition.
  Both portals are cream arches with pedestal Ionic columns, arch rings
  and entablature blocks; the east face toward the promenade is navy.
- Promenade: one of the two S-walls removed; the remaining S-wall is
  centred on the oval (z 10, amplitude 1.8 m, 32.30 m arc = 75.1% of the
  43 m hall) and carries works on both faces — 3 on the north face, 3 on
  the south face. The hall works were moved to the new hall side walls.
  Finish follows the dark gallery references: midnight-blue perimeter
  and S-walls, near-black polished floor with soft reflection, dark
  ceiling with a dim cove, brass/gilt frames, and warm spotlight pools
  washing the wall behind each work (`LightPool.tsx`).
- New per-zone atmosphere system (`ATMOSPHERES` / `atmosphereAt(x)` in
  `data/rooms.ts`, rendered by `RoomAtmosphere` in `GalleryCanvas.tsx`)
  drives background, fog, ambient/hemisphere/directional lights and
  palettes from the visitor's x position: bright slate ballroom, warm
  cream hall, dim blue promenade, warm rotunda, garden.
- New textures in `lib/textures.ts`: dark marble slabs, pale stone slabs,
  cream limestone ashlar. New geometry helpers in `Classical.tsx`:
  `InstancedBoxes`, `CorniceRun`, `ArchSpandrel`/`ArchRing` (x- and
  z-plane variants).
- Collision updated: 12 ballroom columns, 4 ballroom portal columns,
  4 hall arch columns added as circle colliders; single S-wall segment.
  Route, minimap and plan glyph follow the new hall and portal positions.

## Feedback pass 5 (column-arch continuum, hall art, museum lighting, movement)

- Entrance and hall arches rebuilt as a structural continuum: Ionic
  columns now carry impost blocks directly, the arch ring springs from
  those imposts, and a short entablature sits above the arch. The rings
  are no longer offset in front of the columns. New `ColumnedArchX`
  helper in `components/scene/FloorPlan.tsx` covers the ballroom west
  entrance, ballroom east portal, hall west arch and hall east arch.
- Detail added above every arch: keystones and rosette discs above each
  ballroom alcove arch (`ArchDetailZ`), plus a keystone on each
  `ColumnedArchX` portal.
- Hall art expanded and relocated: the two ballroom entrance-wall works
  (`entry-wall-2`, `entry-celebration`) now hang on the hall west wall;
  eight new works fill the side-wall bays between pilasters (four north,
  four south). Unused `mezgebu-0[2-6]` and `zerihun-0[1-4]` images are
  now used in the hall.
- Ballroom museum lighting: the ballroom atmosphere is darker and more
  directional (`ambient 0.62`, `hemi 0.42`, `dir 0.55`), and each
  ballroom artwork receives a stronger wall wash, a warm spotlight pool
  behind the frame and a subtle ceiling spot beam (`LightPool.tsx`).
- Ballroom floor changed to a dark walnut herringbone parquet
  (`makeHerringboneParquetTexture`) so it no longer matches the pale
  stone columns.
- Hall floor given an inlaid design: dark polished marble with a cream
  central runner and side borders (`makeHallInlaidMarbleTexture`).
- Hall warm light source clarified: downlight fixtures now emit visible
  soft cone beams (`HallDownlight`) so the glow clearly comes from the
  ceiling row.
- Movement: mouse-wheel scroll is much faster (`SCROLL_IMPULSE 0.085`,
  max delta 260) and covers more distance. Continuous route-following
  guidance pulls the visitor toward upcoming `ROUTE_POINTS`, keeping them
  centred through curves, doorways and the S-wall. Idle art-facing nudge
  is also stronger.

### Camera-turning fix
- The pass-5 route guidance was steering `targetYaw` every frame, which
  prevented the visitor from turning around. Guidance is now a velocity-only
  nudge: it never touches camera yaw, only applies while actively moving
  roughly along the route, and is suppressed for 2.4 s after any look input.
  Looking (drag / pointer lock / arrow keys) is completely under user control.
