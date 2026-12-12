# EYETA — Ground Floor Plan (three-zone rebuild)

Fork of `eyeta/` redesigned from the provided ground-floor plan image.
Non-art rooms from that drawing (offices, art storage/prep, staff room,
restrooms, coat check, guard/reception clutter, gift shop/bookstore) are
**excluded**. Every space below exists to show art, and the visitor is
directed through the openings from zone to zone, then toward each artist.

## Zones (west → east, metres)

| # | Zone | Footprint | Ceiling |
|---|------|-----------|---------|
| 1 | Grand Entrance Hall (Ballroom) | x 0–30, z 3–17 (30 × 14) | 7.8 m |
| 2 | Exhibition transition corridor | x 30–36, z 6–14 | 4.2 m |
| 3 | Open-concept curved promenade | x 36–66, z 1–19 (rounded corners r 4) | 4.0 m |
| 4 | Circular domed rotunda | centre (80, 10), radius 9 | 7.8 m + dome |
| 5 | Sculpture garden terrace (glimpse east) | x 89–97, z 5–15 | open |

Route: entrance (west portal, z 10) → down the ballroom → corridor portal
(z 8.2–11.8) → promenade S-curve between the two curved partitions →
east portal → neck → rotunda west portal → around the central plinth →
east portal → garden.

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
- Corridor: one centred work per side wall.
- Promenade: perimeter works on a strict 4.5 m centre rhythm (≥ 2.4 m
  clear gap); two flanking the rotunda portal; three per curved linen
  partition (~3.5 m along the arc, centred angles worked out in code).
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

- `data/rooms.ts` — SPACES (3 zones), plan constants, PARTITIONS,
  ROUTE_POINTS, all 41 ARTWORKS with new proportional placements.
- `lib/geometry.ts` — COLLISION_SEGMENTS, CIRCLE_COLLIDERS, zoneAt().
- `components/scene/FloorPlan.tsx` — balls/alcoves, partitions, rotunda,
  dome, garden architecture.
- `components/ui/Minimap.tsx` — new long-format floor-plan SVG.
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
- Classical order pass: all box pilasters/jambs redesigned as Ionic
  columns (fluted shafts with entasis, necking, echinus, bolster with
  volute scrolls, abacus, torus bases; engaged half-columns at ballroom
  bays and rotunda pilasters; free columns with plinths at portals).
  Dentil courses under the ballroom entablature and rotunda cornice.
  Dome rebuilt with geometrical coffers (12 sectors x 3 rows, raised
  centre panels) following the shell, luminous oculus windows, and
  the layered cornice rings. No staircase, no reference text.
  Camera gains clamped vertical look (mouse drag / pointer-lock /
  PageUp/PageDown, +36 degrees max) so the dome and arch lamps are
  visible; touch vertical drag remains walking.
- Height/speed pass: exhibition zone (corridor, promenade, neck) raised
  from 4.0/4.2 m to 6.67 m (+2/3); all inter-hall doorways raised to
  5.5 m, matching the ballroom column height (portal columns re-shafted
  to suit, rotunda portal arches spring at 3.5 m under a 5.5 m head).
  Rotunda radial pilaster columns removed. Ballroom engaged columns
  extrude further from the wall face. Ballroom ceiling rib slabs
  removed. Wheel impulse and top walk speed increased.
- Screenshot feedback pass: caption box halved and walk hints no longer
  duplicated inside it (top pill is the single walk hint); ballroom
  entablature slab + dentils removed and pilasters extruded further;
  ballroom cove-wash planes removed (streak glitch through pilasters),
  lights themselves unchanged; JOURNEY/INDEX toggle moved to top-right.
- Dark marble floors: main walkways in all zones are now polished dark
  marble slabs (near-black, pale veining, faint bronze fleck, ~1.2 m
  slabs) matching the classical column era; alcove strips and promenade
  display bays are a lighter warm marble inlay. Supersedes the earlier
  micro-cement + oak flooring.
- Full-height columns + classical walls: ballroom pilasters now run from
  floor to ceiling (capital just under the ceiling, thicker shaft).
  Walls switch from flat paint to warm lime plaster (procedural trowel
  texture, #d9d0bf); skirting becomes dark marble to tie into the dark
  marble floor; dado rails on ballroom piers and promenade walls; upper
  panel mouldings on the tall promenade walls; rotunda dividing band
  and panels between niches above the arch line.
- Ballroom reference pass (structure only; colours, lighting and art
  arrangement untouched): flat ceiling replaced by a barrel vault
  (springline 5.6 m, crown 7.8 m) with transverse arch bands at bay
  lines and two curved glazed skylights in the crown. Pilasters now
  carry a layered entablature (architrave, frieze, dentil cornice) at
  the springline on side and end walls. Cove strips moved to the
  springline. West/east portals gain arched heads (shaped spandrel
  lintels, springs at 3.7 m, crown 5.5 m) and blind arches flank them
  on the end walls (west flank paintings hang in front of theirs).
- Ballroom detail pass (reference groin framework + small details,
  structure only, colours/lighting/art untouched): longitudinal crown
  bands tying the transverse arches, a lunette arch over every bay
  connecting springline cornice to crown bands, skylight edge strips,
  bead mouldings on the entablature, flat fluted pilasters with carved
  capitals (acanthus cones, volute scrolls, abacus) replacing the round
  engaged shafts in the ballroom only, archivolts with keystones and
  impost blocks on alcove and end-portal arches, panel mouldings on
  alcove back walls, and a radial fanlight in the far doorway head.
- Full-height pilasters + plaster wall treatment: ballroom pilasters now
  run floor-to-ceiling with capitals meeting the entablature raised to
  the ceiling line as a cornice (architrave/frieze/cornice at 7.1-7.6 m,
  cove lifted just under the ceiling). Walls deepened to warm sand
  plaster (#b3a48c texture) so the light grey-rose columns stand proud;
  darker dado band (#8E8071) with light chair rail at 1.15 m on the
  piers (promenade already has dado rails/panel mouldings), recess
  taupe deepened to #9C8C72. Hierarchy with dark marble floor: darkest
  floor, dark dado, mid plaster wall, lightest stone columns.
