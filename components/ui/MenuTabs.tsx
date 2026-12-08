"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ABOUT, ARTISTS } from "@/data/copy";
import { ARTWORKS, SPACES } from "@/data/rooms";
import { ARTIST_PROFILES } from "@/data/artistWorks";

const TABS = ["ARTIST", "ABOUT", "ART WORK", "EXHIBITIONS"] as const;

function WorkLink({ art }: { art: (typeof ARTWORKS)[number] }) {
  return (
    <Link className="work-link" href={"/?art=" + art.id}>
      <span className="work-thumb"><Image src={art.image} alt={art.title} fill sizes="80px" /></span>
      <span className="work-text"><strong>{art.title}</strong><small>{art.artist}</small></span>
      <span className="work-arrow">↗</span>
    </Link>
  );
}

export function MenuTabs() {
  const [tab, setTab] = useState<(typeof TABS)[number]>("ARTIST");

  return (
    <section className="menu-tabs">
      <div className="menu-tab-row" role="tablist" aria-label="Menu sections">
        {TABS.map((t) => (
          <button key={t} type="button" role="tab" aria-selected={tab === t} className={tab === t ? "menu-tab active" : "menu-tab"} onClick={() => setTab(t)}>{t}</button>
        ))}
      </div>

      {tab === "ARTIST" && (
        <div className="artist-tab-grid">
          {ARTISTS.map((profile, i) => {
            const slug = ARTIST_PROFILES[i]?.slug ?? profile.name.toLowerCase().replace(/\s+/g, "-");
            const works = ARTWORKS.filter((a) => a.artist.toLowerCase() === profile.name.toLowerCase());
            const portrait = ARTIST_PROFILES[i]?.portrait ?? "/images/artist-mezgebu.webp";
            return (
              <article className="artist-panel" key={profile.name}>
                <Link href={"/artists/" + slug} className="artist-panel-image">
                  <Image src={portrait} alt={profile.name} fill sizes="(max-width: 760px) 100vw, 320px" />
                </Link>
                <div className="artist-panel-copy">
                  <p className="eyebrow">ARTIST</p>
                  <h2>{profile.name}</h2>
                  <p>{profile.bio}</p>
                  <div className="artist-works">
                    {works.slice(0, 6).map((art) => <WorkLink key={art.id} art={art} />)}
                  </div>
                  <div className="artist-panel-actions">
                    <Link href={"/artists/" + slug} className="pill ghost">ALL WORKS BY {profile.name.split(" ")[0]}</Link>
                    <Link href="/" className="text-link">ENTER THE JOURNEY →</Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}


      {tab === "ABOUT" && (
        <div className="editorial-card about-tab">
          <p className="eyebrow">{ABOUT.kicker}</p>
          <h2 className="section-serif">{ABOUT.title}</h2>
          <p className="body-copy">{ABOUT.body}</p>
          <div className="badge-row">
            {ABOUT.badges.map((badge) => <span className="badge" key={badge}>{badge}</span>)}
          </div>
          <div className="cta-row">
            <Link href="/reservation" className="pill">{ABOUT.ctas[0]}</Link>
            <Link href="/" className="text-link">{ABOUT.ctas[1]} →</Link>
          </div>
          <h3 className="section-serif about-story-title">{ABOUT.storyTitle}</h3>
          <p className="body-copy">{ABOUT.story}</p>
        </div>
      )}

      {tab === "ART WORK" && (
        <div className="artwork-tab">
          <p className="eyebrow">THE COLLECTION — {ARTWORKS.length} WORKS</p>
          <div className="artwork-tab-grid">
            {ARTWORKS.map((art) => (
              <Link key={art.id} href={"/?art=" + art.id} className="artwork-card">
                <span className="artwork-card-image"><Image src={art.image} alt={art.title} fill sizes="(max-width: 600px) 100vw, 260px" /></span>
                <strong>{art.title}</strong>
                <small>{art.artist}</small>
              </Link>
            ))}
          </div>
        </div>
      )}

      {tab === "EXHIBITIONS" && (
        <div className="exhibition-tab">
          <p className="eyebrow">CURRENT EXHIBITION — ETHIOPIAN ART AND ARTISTS RECOGINTION EXHIBITIONS</p>
          {SPACES.map((room) => {
            const works = ARTWORKS.filter((a) => a.roomId === room.id);
            return (
              <section className="exhibition-room" key={room.id}>
                <h2>{room.label}</h2>
                <div className="exhibition-list">
                  {works.map((art) => <WorkLink key={art.id} art={art} />)}
                </div>
              </section>
            );
          })}
          <Link href="/" className="pill">ENTER THE JOURNEY →</Link>
        </div>
      )}
    </section>
  );
}