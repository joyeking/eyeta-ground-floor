import {
  ALCOVE_X, CORRIDOR, GARDEN, PROMENADE, ROTUNDA, ROUTE_POINTS, S_WALLS,
  promenadeOutline, sWallPoints,
} from "@/data/rooms";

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

/** Small data-driven floor-plan glyph used on the INDEX landing and Visit map. */
export function PlanGlyph({ className, label = "Floor plan: Grand Entrance Hall, Long Gallery Hall, Oval Promenade, Domed Rotunda and Sculpture Garden" }: {
  className?: string;
  label?: string;
}) {
  return (
    <svg viewBox={`-1.5 -0.5 ${viewW} 21`} role="img" aria-label={label} className={className}>
      <rect x={0} y={3} width={30} height={14} rx={1} className="lr-zone" />
      {ALCOVE_X.map((x) => (
        <g key={x}>
          <rect x={x - 1.8} y={1.7} width={3.6} height={1.3} className="lr-alcove" />
          <rect x={x - 1.8} y={17} width={3.6} height={1.3} className="lr-alcove" />
        </g>
      ))}
      <rect x={CORRIDOR.min[0]} y={CORRIDOR.min[1]} width={corridorW} height={corridorD} className="lr-zone" />
      <path d={ovalPath} className="lr-zone" />
      {sWallPaths.map((d, i) => (
        <path key={i} d={d} className="lr-wall" fill="none" />
      ))}
      <rect x={neckX0} y={8} width={neckX1 - neckX0} height={4} className="lr-zone" />
      <circle cx={ROTUNDA.centre[0]} cy={ROTUNDA.centre[1]} r={ROTUNDA.radius} className="lr-zone" />
      <circle cx={ROTUNDA.centre[0]} cy={ROTUNDA.centre[1]} r={2.2} className="lr-plinth" />
      <rect x={GARDEN.min[0]} y={GARDEN.min[1]} width={gardenW} height={gardenD} rx={1} className="lr-zone" />
      <path d={routePath} className="lr-path" fill="none" />
      <circle cx={4} cy={10} r={1} className="lr-dot" />
      <circle cx={PROMENADE.centre[0]} cy={10} r={1} className="lr-dot" />
      <circle cx={ROTUNDA.centre[0]} cy={10} r={1} className="lr-dot" />
      <text x={15} y={8.8} className="minimap-text plan-glyph-text" textAnchor="middle">BALLROOM</text>
      <text x={PROMENADE.centre[0]} y={10.1} className="minimap-text plan-glyph-text" textAnchor="middle">PROMENADE</text>
      <text x={ROTUNDA.centre[0]} y={8.8} className="minimap-text plan-glyph-text" textAnchor="middle">ROTUNDA</text>
      <text x={(GARDEN.min[0] + GARDEN.max[0]) / 2} y={8.8} className="minimap-text plan-glyph-text" textAnchor="middle">GARDEN</text>
    </svg>
  );
}
