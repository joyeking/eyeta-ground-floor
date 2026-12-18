"use client";
import { ARTWORKS, SPACES, CORRIDOR, GARDEN } from "@/data/rooms";
import { useGallery } from "@/lib/store";

export function RoomCaption() {
  const activeRoomId = useGallery(s => s.activeRoomId);
  const inspectedId = useGallery(s => s.inspectedId);
  const detailOpen = useGallery(s => s.detailOpen);
  const requestJump = useGallery(s => s.requestJump);
  const setMode = useGallery(s => s.setMode);
  const setDetailOpen = useGallery(s => s.setDetailOpen);
  const closeInspect = useGallery(s => s.closeInspect);
  const area = useGallery(s => {
    const x = s.visitorPos[0];
    if (x >= CORRIDOR.min[0] && x < CORRIDOR.max[0]) return "LONG GALLERY HALL";
    if (x > GARDEN.min[0]) return "SCULPTURE GARDEN";
  });

  const room = SPACES.find(r => r.id === activeRoomId) ?? SPACES[0];
  const art = ARTWORKS.find(a => a.id === inspectedId);
  const goRoom = (dir: 1 | -1) => {
    const index = SPACES.indexOf(room);
    const next = SPACES[(index + dir + SPACES.length) % SPACES.length];
    requestJump(...next.viewPoint);
  };
  if (detailOpen) return null;
  return (
    <div className="room-caption">
      <div className="room-copy" aria-live="polite">
        <p className="eyebrow">{art?.artist ?? room.kicker}</p>
        <h2 className="room-title">{art?.title ?? area ?? room.label}</h2>
        {art
          ? <button type="button" className="room-link" onClick={() => setDetailOpen(true)}>VIEW ARTWORK →</button>
          : <a className="room-link" href="#rooms" onClick={(e) => { e.preventDefault(); setMode("index"); }}>VIEW THE ROOM →</a>}
      </div>
      <div className="room-nav">
        {art ? (
          <button type="button" aria-label="Step back" onClick={closeInspect}>×</button>
        ) : (
          <>
            <button type="button" aria-label="Previous room" onClick={() => goRoom(-1)}>←</button>
            <button type="button" aria-label="Next room" onClick={() => goRoom(1)}>→</button>
          </>
        )}
      </div>
    </div>
  );
}
