"use client";
import Image from "next/image";
import Link from "next/link";
import { ABOUT, ARTISTS } from "@/data/copy";
import { ARTWORKS, SPACES, type Artwork } from "@/data/rooms";
import { ARTIST_PROFILES } from "@/data/artistWorks";

type SectionProps = { onNavigate?: () => void };

function WorkLink({ art, onNavigate }: { art: Artwork; onNavigate?: () => void }) {
  return (
    <Link className="work-link" href={"/?art=" + art.id} onClick={onNavigate}>
      <span className="work-thumb"><Image src={art.image} alt={art.title} fill sizes="80px" /></span>
      <span className="work-text"><strong>{art.title}</strong><small>{art.artist}</small></span>
      <span className="work-arrow">↗</span>
    </Link>
  );
}

export function ArtistsSection({ onNavigate }: SectionProps) {
  return (
    <div className="artist-tab-grid">
      {ARTISTS.map((profile, i) => {
        const slug = ARTIST_PROFILES[i]?.slug ?? profile.name.toLowerCase().replace(/\s+/g, "-");
        const works = ARTWORKS.filter((a) => a.artist.toLowerCase() === profile.name.toLowerCase());
        const portrait = ARTIST_PROFILES[i]?.portrait ?? "/images/artist-mezgebu.webp";
        return (
          <article className="artist-panel" key={profile.name}>
            <Link href={"/artists/" + slug} className="artist-panel-image" onClick={onNavigate}>
              <Image src={portrait} alt={profile.name} fill sizes="(max-width: 760px) 100vw, 320px" />
            </Link>
            <div className="artist-panel-copy">
              <p className="eyebrow">ARTIST</p>
              <h2>{profile.name}</h2>
              <p>{profile.bio}</p>
              <div className="artist-works">
                {works.slice(0, 6).map((art) => <WorkLink key={art.id} art={art} onNavigate={onNavigate} />)}
              </div>
              <div className="artist-panel-actions">
                <Link href={"/artists/" + slug} className="pill ghost" onClick={onNavigate}>ALL WORKS BY {profile.name.split(" ")[0]}</Link>
                <Link href="/" className="text-link" onClick={onNavigate}>ENTER THE JOURNEY →</Link>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}

export function AboutSection({ onNavigate }: SectionProps) {
  return (
    <div className="editorial-card about-tab">
      <p className="eyebrow">{ABOUT.kicker}</p>
      <h2 className="section-serif">{ABOUT.title}</h2>
      <p className="body-copy">{ABOUT.body}</p>
      <div className="badge-row">
        {ABOUT.badges.map((badge) => <span className="badge" key={badge}>{badge}</span>)}
      </div>
      <div className="cta-row">
        <Link href="/reservation" className="pill" onClick={onNavigate}>{ABOUT.ctas[0]}</Link>
        <Link href="/" className="text-link" onClick={onNavigate}>{ABOUT.ctas[1]} →</Link>
      </div>
      <h3 className="section-serif about-story-title">{ABOUT.storyTitle}</h3>
      <p className="body-copy">{ABOUT.story}</p>
      <div className="cta-row">
        <Link href="/about" className="text-link" onClick={onNavigate}>MORE ABOUT EYETA →</Link>
      </div>
    </div>
  );
}

export function ArtworksSection({ onNavigate }: SectionProps) {
  return (
    <div className="artwork-tab">
      <p className="eyebrow">THE COLLECTION — {ARTWORKS.length} WORKS</p>
      <div className="artwork-tab-grid">
        {ARTWORKS.map((art) => (
          <Link key={art.id} href={"/?art=" + art.id} className="artwork-card" onClick={onNavigate}>
            <span className="artwork-card-image"><Image src={art.image} alt={art.title} fill sizes="(max-width: 600px) 100vw, 260px" /></span>
            <strong>{art.title}</strong>
            <small>{art.artist}</small>
          </Link>
        ))}
      </div>
    </div>
  );
}

export function ExhibitionsSection({ onNavigate }: SectionProps) {
  return (
    <div className="exhibition-tab">
      <p className="eyebrow">CURRENT EXHIBITION — ETHIOPIAN ART AND ARTISTS RECOGINTION EXHIBITIONS</p>
      {SPACES.map((room) => {
        const works = ARTWORKS.filter((a) => a.roomId === room.id);
        return (
          <section className="exhibition-room" key={room.id}>
            <h2>{room.label}</h2>
            <div className="exhibition-list">
              {works.map((art) => <WorkLink key={art.id} art={art} onNavigate={onNavigate} />)}
            </div>
          </section>
        );
      })}
      <Link href="/" className="pill" onClick={onNavigate}>ENTER THE JOURNEY →</Link>
    </div>
  );
}
