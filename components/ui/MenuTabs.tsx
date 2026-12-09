"use client";
import { useState } from "react";
import { AboutSection, ArtistsSection, ArtworksSection, ExhibitionsSection } from "@/components/ui/MenuSections";

// ABOUT sits second, ART WORK is pushed down below it — the tab order inside
// the main menu (hamburger overlay), which is the only place tabs now live.
const TABS = ["ARTIST", "ABOUT", "ART WORK", "EXHIBITIONS"] as const;

export function MenuTabs({ onNavigate }: { onNavigate?: () => void }) {
  const [tab, setTab] = useState<(typeof TABS)[number]>("ARTIST");

  return (
    <section className="menu-tabs">
      <div className="menu-tab-row" role="tablist" aria-label="Menu sections">
        {TABS.map((t) => (
          <button key={t} type="button" role="tab" aria-selected={tab === t} className={tab === t ? "menu-tab active" : "menu-tab"} onClick={() => setTab(t)}>{t}</button>
        ))}
      </div>

      {tab === "ARTIST" && <ArtistsSection onNavigate={onNavigate} />}
      {tab === "ABOUT" && <AboutSection onNavigate={onNavigate} />}
      {tab === "ART WORK" && <ArtworksSection onNavigate={onNavigate} />}
      {tab === "EXHIBITIONS" && <ExhibitionsSection onNavigate={onNavigate} />}
    </section>
  );
}
