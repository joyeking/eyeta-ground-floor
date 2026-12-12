"use client";
import { useEffect, useState } from "react";
import { SPACES } from "@/data/rooms";
import { HINTS } from "@/data/copy";
import { useGallery } from "@/lib/store";

export function RoomCaption() {
  const activeRoomId = useGallery((s) => s.activeRoomId);
  const inspectedId = useGallery((s) => s.inspectedId);
  const detailOpen = useGallery((s) => s.detailOpen);
  const requestJump = useGallery((s) => s.requestJump);
  const setMode = useGallery((s) => s.setMode);
  const [touch, setTouch] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(hover: none)");
    const update = () => setTouch(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const room = SPACES.find((r) => r.id === activeRoomId) ?? SPACES[0];
  const roomIndex = SPACES.findIndex((r) => r.id === room.id);
  const goRoom = (dir: 1 | -1) => {
    const next = SPACES[(roomIndex + dir + SPACES.length) % SPACES.length];
    requestJump(next.viewPoint[0], next.viewPoint[1]);
  };
  const hints = detailOpen
    ? ["CLICK A WORK TO SEE ITS DETAILS", "ESC OR CLICK AWAY TO STEP BACK"]
    : inspectedId
      ? ["CLICK THE ARTWORK AGAIN FOR DETAILS", "ESC OR CLICK AWAY TO STEP BACK"]
      : touch ? HINTS.walkTouch : HINTS.walk;

  return (
    <div className="room-caption">
      <div className="room-copy">
        <p className="eyebrow">{room.kicker}</p>
        <h2 className="room-title">{room.label}</h2>
      </div>
      <div className="room-controls">
        <a className="room-link" href="#rooms" onClick={(e) => { e.preventDefault(); setMode("index"); }}>VIEW THE ROOM →</a>
        <div className="room-nav">
          <button type="button" aria-label="Previous room" onClick={() => goRoom(-1)}>←</button>
          <button type="button" aria-label="Next room" onClick={() => goRoom(1)}>→</button>
        </div>
        {(inspectedId || detailOpen) && (
          <p className="walk-hint" aria-live="polite">
            {hints.map((h) => <span key={h}>{h}</span>)}
          </p>
        )}
      </div>
    </div>
  );
}