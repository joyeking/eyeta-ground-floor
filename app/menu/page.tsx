import Image from "next/image";
import Link from "next/link";
import { SITE } from "@/data/copy";
import { EDITORIAL } from "@/data/rooms";
import { CollectionIndex } from "@/components/ui/CollectionIndex";
import { Reveal } from "@/components/ui/Reveal";
import { AboutSection, ArtistsSection, ArtworksSection, ExhibitionsSection } from "@/components/ui/MenuSections";

// Plain stacked page — no tabbed menu inside the menu page any more.
// Order: ABOUT first (in the place ART WORK used to occupy up top),
// then the artists with their works, ART WORK moved down below them,
// then exhibitions by room.
export default function MenuPage() {
  return (
    <main className="editorial-page">
      <Reveal>
        <section className="editorial-hero menu-hero">
          <Image src={EDITORIAL.menu} alt="Landscape of the Ethiopian highlands" fill priority sizes="100vw" />
          <div className="editorial-shade" />
          <h1 className="display-title">{SITE.menu}</h1>
          <Link href="/" className="hero-cta">ENTER THE JOURNEY →</Link>
        </section>
      </Reveal>
      <div className="menu-page-sections">
        <Reveal delay={60}>
          <section aria-label="About">
            <AboutSection />
          </section>
        </Reveal>
        <Reveal delay={80}>
          <section aria-label="Artists">
            <p className="eyebrow">ARTISTS</p>
            <ArtistsSection />
          </section>
        </Reveal>
        <Reveal delay={80}>
          <section aria-label="Art works">
            <h2 className="menu-section-title">ART WORK</h2>
            <ArtworksSection />
          </section>
        </Reveal>
        <Reveal delay={80}>
          <section aria-label="Exhibitions">
            <h2 className="menu-section-title">EXHIBITIONS</h2>
            <ExhibitionsSection />
          </section>
        </Reveal>
      </div>
      <Reveal delay={100}><CollectionIndex /></Reveal>
      <Reveal>
        <section className="editorial-card journey-cta">
          <p className="body-copy">Walk through the rooms, discover the works and stop in front of the art.</p>
          <Link href="/" className="pill">ENTER THE JOURNEY →</Link>
        </section>
      </Reveal>
    </main>
  );
}
