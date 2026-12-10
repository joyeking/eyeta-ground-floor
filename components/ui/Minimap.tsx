"use client";
import { ALCOVE_X, NICHE_ANGLES, PARTITIONS, ROTUNDA, ROUTE_POINTS, SPACES } from "@/data/rooms";
import { useGallery } from "@/lib/store";

const rad = (deg: number) => (deg * Math.PI) / 180;
function arcPath(cx: number, cz: number, r: number, from: number, to: number, step = 9) {
  const pts: string[] = [];
  for (let a = from; a <= to; a += step) {
    const x = cx + r * Math.cos(rad(a));
    const y = cz + r * Math.sin(rad(a));
    pts.push((pts.length ? "L" : "M") + x.toFixed(2) + " " + y.toFixed(2));
  }
  return pts.join(" ");
}
const routePath = ROUTE_POINTS.map(([x, z], i) => (i ? "L" : "M") + x + " " + z).join(" ");

export function Minimap() {
  const activeRoomId = useGallery((s) => s.activeRoomId);
  const visitorPos = useGallery((s) => s.visitorPos);
  const requestJump = useGallery((s) => s.requestJump);
  const [vx, vz] = visitorPos;
  const room = (id: string) => SPACES.find((s) => s.id === id)!;
  const jump = (id: string) => { const r = room(id); requestJump(r.viewPoint[0], r.viewPoint[1]); };

  return (
    <div className="minimap" aria-label="Gallery floor plan">
      <svg viewBox="-1.5 -0.5 100 21" role="img" aria-label="Floor plan: Grand Entrance Hall, Curved Promenade and Domed Rotunda">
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
        <rect x={30} y={6} width={6} height={8} className="room corridor" onClick={() => jump("promenade")} />
        <g className="room-zone" onClick={() => jump("promenade")} role="button" tabIndex={0} aria-label="Go to Curved Promenade"
           onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") jump("promenade"); }}>
          <rect x={36} y={1} width={30} height={18} rx={4} className={activeRoomId === "promenade" ? "room active" : "room"} />
          {PARTITIONS.map((p) => (
            <path key={p.id} d={arcPath(p.centre[0], p.centre[1], p.radius, p.from, p.to)} className="partition" fill="none" />
          ))}
        </g>
        <rect x={66} y={8} width={6} height={4} className="room corridor" onClick={() => jump("rotunda")} />
        <g className="room-zone" onClick={() => jump("rotunda")} role="button" tabIndex={0} aria-label="Go to Domed Rotunda"
           onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") jump("rotunda"); }}>
          <circle cx={ROTUNDA.centre[0]} cy={ROTUNDA.centre[1]} r={ROTUNDA.radius} className={activeRoomId === "rotunda" ? "room active" : "room"} />
          {NICHE_ANGLES.map((a) => (
            <circle key={a} cx={ROTUNDA.centre[0] + 8.4 * Math.cos(rad(a))} cy={ROTUNDA.centre[1] + 8.4 * Math.sin(rad(a))} r={0.55} className="niche-dot" />
          ))}
          <circle cx={ROTUNDA.centre[0]} cy={ROTUNDA.centre[1]} r={2.4} className="plinth" />
        </g>
        <rect x={89} y={5} width={8} height={10} className="room garden" rx={1} />
        {/* Doorway gaps */}
        <line x1={0} y1={8.2} x2={0} y2={11.8} className="doorway" />
        <line x1={30} y1={8.2} x2={30} y2={11.8} className="doorway" />
        <line x1={36} y1={8} x2={36} y2={12} className="doorway" />
        <line x1={66} y1={8} x2={66} y2={12} className="doorway" />
        <line x1={89} y1={8} x2={89} y2={12} className="doorway" />
        {/* Guided route + visitor */}
        <path d={routePath} className="route-line" fill="none" />
        <circle cx={vx} cy={vz} r={0.85} className="visitor" />
        <text x={15} y={9} className="minimap-text" textAnchor="middle">BALLROOM</text>
        <text x={51} y={9} className="minimap-text" textAnchor="middle">PROMENADE</text>
        <text x={80} y={9} className="minimap-text" textAnchor="middle">ROTUNDA</text>
      </svg>
      <span className="minimap-label">FLOOR PLAN</span>
    </div>
  );
}
