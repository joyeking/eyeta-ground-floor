"use client";
import Image from "next/image";
import Link from "next/link";
import { ARTWORKS, SPACES, CORRIDOR } from "@/data/rooms";
import { artistSlugFor } from "@/data/artistWorks";
import { useGallery } from "@/lib/store";

export function InspectOverlay() {
  const inspectedId = useGallery((s) => s.inspectedId);
  const detailOpen = useGallery((s) => s.detailOpen);
  const closeInspect = useGallery((s) => s.closeInspect);
  if (!inspectedId || !detailOpen) return null;
  const art = ARTWORKS.find((a) => a.id === inspectedId);
  if (!art) return null;
  const room = SPACES.find((r) => r.id === art.roomId);
  const inHall = art.position[0] > CORRIDOR.min[0] && art.position[0] < CORRIDOR.max[0];
  const slug = artistSlugFor(art.artist);

  return (
    <div className="detail-layer" role="dialog" aria-modal="false" aria-label={art.title}>
      <button type="button" className="detail-scrim" aria-label="Close artwork details" onClick={closeInspect} />
      <article className="detail-panel">
        <button type="button" className="detail-close" aria-label="Close artwork details" onClick={closeInspect}>×</button>
        <div className="detail-image">
          <Image src={art.image} alt={art.title} fill sizes="(max-width: 760px) 90vw, 340px" />
        </div>
        <div className="detail-copy">
          <p className="eyebrow">FROM THE COLLECTION</p>
          <h2>{art.title}</h2>
          <p className="detail-artist">{art.artist}</p>
          <p className="detail-caption">{art.caption}</p>
          <dl className="detail-meta">
            <div><dt>ROOM</dt><dd>{inHall ? "LONG GALLERY HALL" : room?.label ?? "THE GALLERY"}</dd></div>
            <div><dt>ARTIST</dt><dd>{art.artist}</dd></div>
            <div><dt>COLLECTION</dt><dd>EYETA, Addis Ababa</dd></div>
          </dl>
          <div className="detail-actions">
            {slug && <Link href={"/artists/" + slug} className="pill">VIEW ARTIST PAGE</Link>}
            <button type="button" className="pill ghost" onClick={closeInspect}>CONTINUE WALKING</button>
          </div>
          <p className="detail-hint">ESC OR CLICK AWAY TO STEP BACK</p>
        </div>
      </article>
    </div>
  );
}