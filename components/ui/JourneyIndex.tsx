"use client";
import Image from "next/image";
import { SPACES, ARTWORKS } from "@/data/rooms";
import { useGallery } from "@/lib/store";
import { IndexHero } from "@/components/ui/IndexHero";

// INDEX view: the reference-style page. Journey itself is untouched —
// this design lives only here, reached via the INDEX toggle.
export function JourneyIndex() {
  const mode = useGallery((s) => s.mode);
  const setMode = useGallery((s) => s.setMode);
  const requestJump = useGallery((s) => s.requestJump);
  const closeInspect = useGallery((s) => s.closeInspect);

  return (
    <>
      {mode === "journey" && (
      <div className="view-toggle" role="group" aria-label="View">
        <button type="button" aria-pressed={true} className="on" onClick={() => setMode("journey")}>JOURNEY</button>
        <button type="button" aria-pressed={false} className="" onClick={() => { closeInspect(); setMode("index"); }}>INDEX</button>
      </div>
      )}
      {mode === "index" && (
        <section id="rooms" className="index-view index-view--ref" aria-label="Gallery index">
          <IndexHero embedded />
          <div className="index-list-wrap">
            <h2 className="index-list-title">The Collection</h2>
            {SPACES.map((room, i) => (
              <section key={room.id} className="index-room">
                <h2>{String(i + 1).padStart(2, "0")} — {room.label}</h2>
                <ul>
                  {ARTWORKS.filter((a) => a.roomId === room.id).map((art) => (
                    <li key={art.id}>
                      <button
                        type="button"
                        className="index-art-btn"
                        onClick={() => {
                          requestJump(art.position[0] + Math.sin(art.rotationY) * 2.2, art.position[2] + Math.cos(art.rotationY) * 2.2);
                          setMode("journey");
                        }}
                      >
                        <span className="index-art-thumb">
                          <Image src={art.image} alt="" fill sizes="54px" />
                        </span>
                        <span>
                          <span className="index-art-title">{art.title}</span>
                          <span className="index-art-artist">{art.artist}</span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
