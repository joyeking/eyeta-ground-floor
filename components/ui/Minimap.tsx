"use client";
import {
  ALCOVE_X, CORRIDOR, GARDEN, NICHE_ANGLES, PROMENADE, ROTUNDA, ROUTE_POINTS,
  SPACES, S_WALLS, promenadeOutline, sWallPoints,
} from "@/data/rooms";
import { useGallery } from "@/lib/store";

const rad = (deg: number) => (deg * Math.PI) / 180;
const polyPath = (pts: Array<[number, number]>, close = false) =>
  pts.map(([x, z], i) => (i ? "L" : "M") + x.toFixed(2) + " " + z.toFixed(2)).join(" ") + (close ? " Z" : "");
const ovalPath = polyPath(promenadeOutline(1.2), true);
const sWallPaths = S_WALLS.map((w) => polyPath(sWallPoints(w, 0.6)));
const routePath = ROUTE_POINTS.map(([x, z], i) => (i ? "L" : "M") + x + " " + z).join(" ");
const neckX0 = PROMENADE.max[0];
const neckX1 = ROTUNDA.centre[0] - ROTUNDA.radius;
const corridorW = CORRIDOR.max[0] - CORRIDOR.min[0];
const corridorD = CORRIDOR.max[1] - CORRIDOR.min[1];
const gardenW = GARDEN.max[0] - GARDEN.min[0];
const gardenD = GARDEN.max[1] - GARDEN.min[1];
const viewW = GARDEN.max[0] + 3.2;

export function Minimap() {
  const activeRoomId = useGallery((s) => s.activeRoomId);
  const visitorPos = useGallery((s) => s.visitorPos);
  const requestJump = useGallery((s) => s.requestJump);
  // The rig publishes the camera position every frame; before its first tick
  // the store can hold a non-finite value, which makes the SVG dot vanish and
  // spams the console, so fall back to the spawn point.
  const vx = Number.isFinite(visitorPos[0]) ? visitorPos[0] : 2;
  const vz = Number.isFinite(visitorPos[1]) ? visitorPos[1] : 10;
  const room = (id: string) => SPACES.find((s) => s.id === id)!;
  const jump = (id: string) => { const r = room(id); requestJump(r.viewPoint[0], r.viewPoint[1]); };

  return (
    <div className="minimap" aria-label="Gallery floor plan">
      <svg viewBox={`-1.5 -0.5 ${viewW} 21`} role="group" aria-label="Floor plan: Grand Entrance Hall, Long Gallery Hall, Oval Promenade and Domed Rotunda">
        {/* Zone shapes */}
        <g className="room-zone" onClick={() => jump("ballroom")} role="button" tabIndex={0} aria-label="Go to Grand Entrance Hall"
           onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") jump("ballroom"); }}>
          <rect x={0} y={3} width={30} height={14} className={activeRoomId === "ballroom" ? "room active" : "room"} />
          {ALCOVE_X.map((x) => (
            <g key={x}>
              <rect x={x - 1.8} y={1.7} width={3.6} height={1.3} className="alcove" />
              <rect x={x - 1.8} y={17} width={3.6} height={1.3} className="alcove" />
            </g>
          ))}
        </g>
        <rect x={CORRIDOR.min[0]} y={CORRIDOR.min[1]} width={corridorW} height={corridorD} className={vx > CORRIDOR.min[0] && vx < CORRIDOR.max[0] ? "room corridor active" : "room corridor"} role="button" tabIndex={0} aria-label="Go to Long Gallery Hall" onClick={() => requestJump(33, 10)}
          onKeyDown={e => { if (e.key === "Enter" || e.key === " ") requestJump(33, 10); }} />
        <g className="room-zone" onClick={() => jump("promenade")} role="button" tabIndex={0} aria-label="Go to Oval Promenade"
           onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") jump("promenade"); }}>
          <path d={ovalPath} className={activeRoomId === "promenade" && vx >= PROMENADE.min[0] ? "room active" : "room"} />
          {sWallPaths.map((d, i) => (
            <path key={i} d={d} className="s-wall" fill="none" />
          ))}
        </g>
        <rect x={neckX0} y={8} width={neckX1 - neckX0} height={4} className="room corridor" onClick={() => jump("rotunda")} />
        <g className="room-zone" onClick={() => jump("rotunda")} role="button" tabIndex={0} aria-label="Go to Domed Rotunda"
           onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") jump("rotunda"); }}>
          <circle cx={ROTUNDA.centre[0]} cy={ROTUNDA.centre[1]} r={ROTUNDA.radius} className={activeRoomId === "rotunda" && vx <= GARDEN.min[0] ? "room active" : "room"} />
          {NICHE_ANGLES.map((a) => (
            <circle key={a} cx={Number((ROTUNDA.centre[0] + 8.4 * Math.cos(rad(a))).toFixed(3))} cy={Number((ROTUNDA.centre[1] + 8.4 * Math.sin(rad(a))).toFixed(3))} r={0.55} className="niche-dot" />
          ))}
          <circle cx={ROTUNDA.centre[0]} cy={ROTUNDA.centre[1]} r={2.4} className="plinth" />
        </g>
        <rect x={GARDEN.min[0]} y={GARDEN.min[1]} width={gardenW} height={gardenD} className={vx > GARDEN.min[0] ? "room garden active" : "room garden"} rx={1} role="button" tabIndex={0} aria-label="Go to Sculpture Garden" onClick={() => requestJump(111.8, 10)}
          onKeyDown={e => { if (e.key === "Enter" || e.key === " ") requestJump(111.8, 10); }} />
        {/* Doorway gaps */}
        <line x1={0} y1={8} x2={0} y2={12} className="doorway" />
        <line x1={30} y1={8} x2={30} y2={12} className="doorway" />
        <line x1={PROMENADE.min[0]} y1={8} x2={PROMENADE.min[0]} y2={12} className="doorway" />
        <line x1={PROMENADE.max[0]} y1={8} x2={PROMENADE.max[0]} y2={12} className="doorway" />
        <line x1={GARDEN.min[0]} y1={8} x2={GARDEN.min[0]} y2={12} className="doorway" />
        {/* Guided route + visitor */}
        <path d={routePath} className="route-line" fill="none" />
        <circle cx={vx} cy={vz} r={0.85} className="visitor" />
        <text x={15} y={9} className="minimap-text" textAnchor="middle">BALLROOM</text>
        <text x={PROMENADE.centre[0]} y={10.1} className="minimap-text" textAnchor="middle">PROMENADE</text>
        <text x={ROTUNDA.centre[0]} y={9} className="minimap-text" textAnchor="middle">ROTUNDA</text>
      </svg>
      <span className="minimap-label">FLOOR PLAN</span>
    </div>
  );
}
