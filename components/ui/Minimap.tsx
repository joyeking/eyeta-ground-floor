"use client";
import { SPACES, DOORWAYS } from "@/data/rooms";
import { planBounds } from "@/lib/geometry";
import { pointAtProgress } from "@/lib/route";
import { useGallery } from "@/lib/store";

export function Minimap() {
  const progress = useGallery((s) => s.progress);
  const activeRoomId = useGallery((s) => s.activeRoomId);
  const requestJump = useGallery((s) => s.requestJump);
  const bounds = planBounds(SPACES);
  const px = (x: number) => ((x - bounds.minX) / bounds.w) * 100;
  const py = (z: number) => ((z - bounds.minZ) / bounds.h) * 100;
  const pos = pointAtProgress(progress);

  return (
    <div className="minimap" aria-label="Gallery floor plan">
      <svg viewBox="-4 -4 108 108" role="img" aria-label="Floor plan with six rooms">
        {SPACES.map((room) => (
          <rect
            key={room.id}
            x={px(room.min[0])}
            y={py(room.min[1])}
            width={((room.max[0] - room.min[0]) / bounds.w) * 100}
            height={((room.max[1] - room.min[1]) / bounds.h) * 100}
            className={room.id === activeRoomId ? "room active" : "room"}
            onClick={() => requestJump(room.center[0], room.center[1])}
            tabIndex={0}
            role="button"
            aria-label={"Go to " + room.name}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") requestJump(room.center[0], room.center[1]);
            }}
          />
        ))}
        {DOORWAYS.map((d) => (
          <line
            key={d.between.join("-")}
            x1={px(d.at[0]) - 2}
            y1={py(d.at[1]) + 2}
            x2={px(d.at[0]) + 2}
            y2={py(d.at[1]) - 2}
            className="doorway"
          />
        ))}
        <circle cx={px(pos.x)} cy={py(pos.z)} r="3.2" className="visitor" />
      </svg>
      <span className="minimap-label">FLOOR PLAN</span>
    </div>
  );
}