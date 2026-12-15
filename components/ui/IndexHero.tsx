"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ARTWORKS, EDITORIAL, SPACES } from "@/data/rooms";
import { useGallery } from "@/lib/store";
import { progressNearPoint } from "@/lib/route";

const SAVE_KEY = "eyeta-saved-visit";
const WORKS = ARTWORKS;

export function IndexHero({ embedded = false }: { embedded?: boolean }) {
  const setLandingOpen = useGallery((s) => s.setLandingOpen);
  const setMode = useGallery((s) => s.setMode);
  const requestJump = useGallery((s) => s.requestJump);
  const activeRoomId = useGallery((s) => s.activeRoomId);
  const [active, setActive] = useState(0);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [showHours, setShowHours] = useState(false);
  const [saved, setSaved] = useState(false);
  const [captured, setCaptured] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const capturedRef = useRef(false);
  const activeRef = useRef(0);
  const lastStepRef = useRef(0);
  const dragXRef = useRef<number | null>(null);
  const suppressClickRef = useRef(false);

  useEffect(() => { activeRef.current = active; }, [active]);
  useEffect(() => { capturedRef.current = captured; }, [captured]);

  useEffect(() => {
    try { setSaved(window.localStorage.getItem(SAVE_KEY) === "1"); } catch { /* private mode */ }
  }, []);

  const clampIndex = (i: number) => Math.max(0, Math.min(WORKS.length - 1, i));
  const goTo = (i: number) => setActive(clampIndex(i));

  // Cylinder/coverflow property: while the cursor is inside the stage,
  // wheel scrolling rotates the ring — the next box moves into the fixed
  // centre slot and enlarges, the previous one recedes to the left.
  // Moving the cursor out releases the capture and the page scrolls again.
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (!capturedRef.current) return;
      const delta = e.deltaY + e.deltaX;
      if (Math.abs(delta) < 4) return;
      e.preventDefault();
      const now = performance.now();
      if (now - lastStepRef.current < 550) return;
      lastStepRef.current = now;
      const cur = activeRef.current;
      setActive(clampIndex(cur + (delta > 0 ? 1 : -1)));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  useEffect(() => {
    if (!detailId && !mapOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setDetailId(null); setMapOpen(false); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [detailId, mapOpen]);

  const enter = (zoneId?: string) => {
    setLandingOpen(false);
    setMode("journey");
    if (zoneId) {
      const room = SPACES.find((r) => r.id === zoneId);
      if (room) requestJump(room.viewPoint[0], room.viewPoint[1]);
    }
  };

  const viewInJourney = (id: string) => {
    const art = ARTWORKS.find((a) => a.id === id);
    if (!art) return;
    const s = useGallery.getState();
    setLandingOpen(false);
    setDetailId(null);
    s.setMode("journey");
    s.inspect(art.id, progressNearPoint(art.position[0], art.position[2]), [...art.position] as [number, number, number]);
    s.setDetailOpen(true);
  };

  const toggleSave = () => {
    const next = !saved;
    setSaved(next);
    try {
      if (next) window.localStorage.setItem(SAVE_KEY, "1");
      else window.localStorage.removeItem(SAVE_KEY);
    } catch { /* private mode */ }
  };

  const art = WORKS[active];
  const detail = detailId ? ARTWORKS.find((a) => a.id === detailId) : null;
  const detailRoom = detail ? SPACES.find((r) => r.id === detail.roomId) : null;
  const windowCards = WORKS.map((w, i) => ({ w, i, d: i - active })).filter(({ d }) => Math.abs(d) <= 3);

  const cardTransform = (d: number) => {
    const rot = Math.max(-72, Math.min(72, -d * 36));
    const scale = 1 - Math.min(Math.abs(d) * 0.14, 0.42);
    return "translate(-50%, -50%) translateX(" + d * 58 + "%) translateZ(" + -Math.abs(d) * 190 + "px) rotateY(" + rot + "deg) scale(" + scale + ")";
  };

  return (
    <section
      className={embedded ? "landing index-page" : "landing"}
      aria-label="EYETA — Museum of Art in Addis Ababa"
      style={{
        backgroundImage:
          "linear-gradient(180deg, rgba(10,11,10,.62), rgba(10,11,10,.38) 42%, rgba(10,11,10,.72)), url(" + EDITORIAL.city + ")",
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      {embedded && (
        <nav className="glass-card landing-nav index-topnav" aria-label="Museum">
          <button type="button" className="idx-brand" onClick={() => enter()} aria-label="EYETA — enter the journey">EYETA</button>
          <span className="idx-links">
            <button type="button" onClick={() => enter()}>Museum</button>
            <Link href="/about">About</Link>
            <Link href="/menu">Exhibitions</Link>
            <button type="button" onClick={() => setMapOpen(true)} aria-haspopup="dialog">Visit</button>
            <span className="idx-sep" aria-hidden="true" />
            <button type="button" className="idx-journey" onClick={() => enter()}>Journey</button>
          </span>
        </nav>
      )}
      <div className="landing-row">
        {/* Gallery route (left card) */}
        <div className="glass-card landing-route">
          <svg viewBox="0 0 100 24" role="img" aria-label="Floor plan: Grand Entrance Hall, Curved Promenade and Domed Rotunda" className="landing-route-svg">
            <rect x={1} y={7} width={27} height={11} rx={1} className="lr-zone" />
            <rect x={28} y={9.5} width={6} height={6} className="lr-zone" />
            <rect x={34} y={3} width={27} height={18} rx={4} className="lr-zone" />
            <rect x={61} y={10} width={5} height={4} className="lr-zone" />
            <circle cx={76} cy={12} r={8.5} className="lr-zone" />
            <circle cx={76} cy={12} r={2.2} className="lr-plinth" />
            <rect x={89} y={7} width={10} height={10} rx={1} className="lr-zone" />
            <path d="M4 12 L33 12 L40 10 L50 12 L60 12 L68 12 L74 15 L80 17 L86 12 L96 12" className="lr-path" fill="none" />
            <circle cx={4} cy={12} r={1} className="lr-dot" />
            <circle cx={50} cy={12} r={1} className="lr-dot" />
            <circle cx={76} cy={12} r={1} className="lr-dot" />
                      <text x={14} y={9.8} className="minimap-text" textAnchor="middle">BALLROOM</text>
            <text x={47} y={9.8} className="minimap-text" textAnchor="middle">PROMENADE</text>
            <text x={76} y={9.8} className="minimap-text" textAnchor="middle">ROTUNDA</text>
            <text x={94} y={9.8} className="minimap-text" textAnchor="middle">GARDEN</text>
            </svg>
          <p className="landing-route-title">Gallery Route</p>
          <div className="landing-route-list" role="group" aria-label="Enter a room">
            {SPACES.map((r, i) => (
              <button key={r.id} type="button" className={activeRoomId === r.id ? "on" : ""} onClick={() => enter(r.id)}>
                <span className="lr-num">{String(i + 1).padStart(2, "0")}</span>
                <span>{r.name}</span>
                <span className="lr-arrow" aria-hidden="true">→</span>
              </button>
            ))}
          </div>
        </div>

        {/* Cylinder/coverflow stage: centre slot is fixed; boxes rotate through it */}
        <div className="carousel-wrap">
          <div
            className={"carousel-stage" + (captured ? " captured" : "")}
            ref={stageRef}
            tabIndex={0}
            role="group"
            aria-roledescription="carousel"
            aria-label="Artworks cylinder. Hover to capture scroll, scroll to rotate, click a work for its description."
            onMouseEnter={() => setCaptured(true)}
            onMouseLeave={() => setCaptured(false)}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); goTo(active + 1); }
              if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); goTo(active - 1); }
              if (e.key === "Enter") setDetailId(art.id);
            }}
            onPointerDown={(e) => { dragXRef.current = e.clientX; }}
            onPointerUp={(e) => {
              if (dragXRef.current === null) return;
              const dx = e.clientX - dragXRef.current;
              dragXRef.current = null;
              if (Math.abs(dx) > 40) {
                suppressClickRef.current = true;
                goTo(active + (dx < 0 ? 1 : -1));
              }
            }}
            onClickCapture={(e) => {
              if (suppressClickRef.current) { e.preventDefault(); e.stopPropagation(); suppressClickRef.current = false; }
            }}
          >
            <div className="carousel-inner">
              {windowCards.map(({ w, i, d }) => {
                const isCentre = d === 0;
                const cardRoom = SPACES.find((r) => r.id === w.roomId);
                const Title = isCentre ? "h1" : "h2";
                return (
                  <article
                    key={w.id}
                    className={"glass-card carousel-card" + (isCentre ? " is-centre" : "")}
                    style={{ transform: cardTransform(d), opacity: Math.max(0, 1 - Math.max(0, Math.abs(d) - 1) * 0.3), zIndex: 20 - Math.abs(d) }}
                    onClick={() => (isCentre ? setDetailId(w.id) : goTo(i))}
                    aria-label={isCentre ? w.title + " — selected. Activate for description." : "Show " + w.title}
                  >
                    <span className="cc-img">
                      <Image src={w.image} alt={w.title + " by " + w.artist} fill priority={isCentre && active === 0} sizes="(max-width: 900px) 92vw, 500px" />
                    </span>
                    <span className="cc-shade" aria-hidden="true" />
                    <span className="landing-hero-chip">{cardRoom?.label ?? "EYETA Collection"}</span>
                    <div className="cc-copy">
                      <p className="landing-kicker">From the Collection</p>
                      <Title className="landing-title">{w.title}</Title>
                      <p className="landing-artist">{w.artist}</p>
                      <p className="landing-body carousel-extra">{w.caption}</p>
                      <div className="landing-ctas carousel-extra">
                        <button type="button" tabIndex={isCentre ? 0 : -1} className="landing-cta primary" onClick={(e) => { e.stopPropagation(); setDetailId(w.id); }}>View Artwork</button>
                        <button type="button" tabIndex={isCentre ? 0 : -1} className="landing-cta ghost" onClick={(e) => { e.stopPropagation(); enter(); }}>Explore Exhibition</button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>

          <div className="carousel-foot">
            <span className="carousel-count" aria-hidden="true">{String(active + 1).padStart(2, "0")} / {WORKS.length}</span>
            <p className="carousel-hint" aria-live="polite">
              <span className="sr-only">Now showing {art.title} by {art.artist}. </span>
              {captured ? "SCROLLING THE GALLERY — LEAVE TO SCROLL THE PAGE" : "HOVER, THEN SCROLL TO ROTATE THE GALLERY"}
            </p>
            <span className="carousel-arrows">
              <button type="button" aria-label="Previous artwork" disabled={active === 0} onClick={() => goTo(active - 1)}>←</button>
              <button type="button" aria-label="Next artwork" disabled={active === WORKS.length - 1} onClick={() => goTo(active + 1)}>→</button>
            </span>
          </div>
        </div>
      </div>

      {/* Status pill */}
      <div className="landing-status-wrap">
        {showHours && (
          <p className="landing-hours" role="status">Open today 09:00–18:00 · Ballroom, Promenade &amp; Rotunda</p>
        )}
        <div className="glass-card landing-status">
          <span className="landing-status-title">Open Today</span>
          <button type="button" aria-expanded={showHours} onClick={() => setShowHours((v) => !v)}><span aria-hidden="true">◷</span> Hours</button>
          <button type="button" onClick={() => enter("rotunda")}><span aria-hidden="true">◎</span> Map</button>
          <button type="button" aria-pressed={saved} onClick={toggleSave}><span aria-hidden="true">{saved ? "♥" : "♡"}</span> {saved ? "Saved" : "Save"}</button>
        </div>
      </div>

      {mapOpen && (
        <div className="index-detail-layer" role="dialog" aria-modal="true" aria-label="Museum location and gallery map">
          <button type="button" className="detail-scrim" aria-label="Close map" onClick={() => setMapOpen(false)} />
          <div className="glass-card map-panel">
            <button type="button" className="detail-close" autoFocus aria-label="Close map" onClick={() => setMapOpen(false)}>×</button>
            <p className="eyebrow">FIND US</p>
            <h2 className="map-title">Location &amp; Gallery Map</h2>
            <svg viewBox="0 0 100 24" role="img" aria-label="End to end floor plan: Grand Entrance Hall, Curved Promenade, Domed Rotunda and Sculpture Garden" className="map-svg">
              <rect x={1} y={7} width={27} height={11} rx={1} className="lr-zone" />
              <rect x={28} y={9.5} width={6} height={6} className="lr-zone" />
              <rect x={34} y={3} width={27} height={18} rx={4} className="lr-zone" />
              <rect x={61} y={10} width={5} height={4} className="lr-zone" />
              <circle cx={76} cy={12} r={8.5} className="lr-zone" />
              <circle cx={76} cy={12} r={2.2} className="lr-plinth" />
              <rect x={89} y={7} width={10} height={10} rx={1} className="lr-zone" />
              <path d="M4 12 L33 12 L40 10 L50 12 L60 12 L68 12 L74 15 L80 17 L86 12 L96 12" className="lr-path" fill="none" />
              <circle cx={4} cy={12} r={1} className="lr-dot" />
              <circle cx={50} cy={12} r={1} className="lr-dot" />
              <circle cx={76} cy={12} r={1} className="lr-dot" />
              <text x={14} y={9.6} className="minimap-text" textAnchor="middle">BALLROOM</text>
              <text x={47} y={9.6} className="minimap-text" textAnchor="middle">PROMENADE</text>
              <text x={76} y={9.6} className="minimap-text" textAnchor="middle">ROTUNDA</text>
              <text x={94} y={9.6} className="minimap-text" textAnchor="middle">GARDEN</text>
            </svg>
            <div className="landing-route-list map-zones" role="group" aria-label="Enter a room">
              {SPACES.map((r, i) => (
                <button key={r.id} type="button" onClick={() => { setMapOpen(false); enter(r.id); }}>
                  <span className="lr-num">{String(i + 1).padStart(2, "0")}</span>
                  <span>{r.name}</span>
                  <span className="lr-arrow" aria-hidden="true">→</span>
                </button>
              ))}
            </div>
            <div className="map-location">
              <p><strong>Museum of Art in Addis Ababa</strong><br />Addis Ababa, Ethiopia</p>
              <a className="pill" href="https://www.google.com/maps/search/?api=1&query=Museum+of+Art+Addis+Ababa" target="_blank" rel="noreferrer">OPEN IN GOOGLE MAPS</a>
            </div>
          </div>
        </div>
      )}

      {/* Artwork description — opens here on the index page */}
      {detail && (
        <div className="index-detail-layer" role="dialog" aria-modal="true" aria-label={detail.title}>
          <button type="button" className="detail-scrim" aria-label="Close artwork details" onClick={() => setDetailId(null)} />
          <article className="detail-panel index-detail-panel">
            <button type="button" className="detail-close" autoFocus aria-label="Close artwork details" onClick={() => setDetailId(null)}>×</button>
            <div className="detail-image">
              <Image src={detail.image} alt={detail.title} fill priority sizes="(max-width: 760px) 90vw, 400px" />
            </div>
            <div className="detail-copy">
              <p className="eyebrow">FROM THE COLLECTION</p>
              <h2>{detail.title}</h2>
              <p className="detail-artist">{detail.artist}</p>
              <p className="detail-caption">{detail.caption}</p>
              <dl className="detail-meta">
                <div><dt>ROOM</dt><dd>{detailRoom?.label ?? "THE GALLERY"}</dd></div>
                <div><dt>ARTIST</dt><dd>{detail.artist}</dd></div>
                <div><dt>COLLECTION</dt><dd>EYETA, Addis Ababa</dd></div>
              </dl>
              <div className="detail-actions">
                <button type="button" className="pill" onClick={() => viewInJourney(detail.id)}>VIEW IN THE JOURNEY</button>
                <button type="button" className="pill ghost" onClick={() => setDetailId(null)}>CONTINUE BROWSING</button>
              </div>
              <p className="detail-hint">ESC OR CLICK OUTSIDE TO CLOSE</p>
            </div>
          </article>
        </div>
      )}
    </section>
  );
}
