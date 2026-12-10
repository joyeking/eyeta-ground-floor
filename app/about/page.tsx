import Image from "next/image";
import Link from "next/link";
import { ABOUT, SITE } from "@/data/copy";
import { EDITORIAL } from "@/data/rooms";
import { EditorialNav } from "@/components/ui/EditorialNav";
import { CollectionIndex } from "@/components/ui/CollectionIndex";
import { Reveal } from "@/components/ui/Reveal";

export default function AboutPage() {
  return (
    <main className="editorial-page">
      <EditorialNav crumb="ABOUT" />
      <Reveal>
        <section className="editorial-hero">
          <Image src={EDITORIAL.hero} alt="Figures and suns, EYETA collection" fill priority sizes="100vw" />
          <div className="editorial-shade" />
          <h1 className="display-title">{SITE.heroKicker}<br />{SITE.heroTitle}</h1>
          <Link href="/" className="hero-cta">ENTER THE JOURNEY →</Link>
        </section>
      </Reveal>
      <Reveal delay={80}>
        <section className="editorial-card">
          <p className="eyebrow centered">{ABOUT.title}</p>
          <h2 className="section-serif">{ABOUT.kicker}</h2>
          <p className="body-copy">{ABOUT.body}</p>
          <div className="badge-row">
            {ABOUT.badges.map((b) => <Link key={b} href="/menu" className="badge link-badge">{b} <span>↗</span></Link>)}
          </div>
          <div className="cta-row">
            <Link href="/reservation" className="pill">{ABOUT.ctas[0]}</Link>
            <Link href="/" className="pill ghost">{ABOUT.ctas[1]}</Link>
          </div>
        </section>
      </Reveal>
      <Reveal delay={120}>
        <section className="editorial-split">
          <Link href="/?art=entry-hero" className="split-image" aria-label="View Figures and Suns in the gallery">
            <Image src={EDITORIAL.about} alt="About the museum" fill sizes="(max-width: 800px) 100vw, 45vw" />
          </Link>
          <div className="split-copy">
            <p className="eyebrow">{ABOUT.storyTitle}</p>
            <p className="body-copy">{ABOUT.story}</p>
            <Link href="/reservation" className="text-link">START BOOKING →</Link>
            <Link href="/menu" className="text-link">EXPLORE THE COLLECTION →</Link>
          </div>
        </section>
      </Reveal>
      <Reveal delay={80}><CollectionIndex /></Reveal>
      <Reveal>
        <section className="editorial-card journey-cta">
          <p className="eyebrow centered">THE GALLERY</p>
          <p className="body-copy">Three connected zones — the Grand Entrance Hall, the Curved Promenade and the Domed Rotunda — and forty-one works. Walk through them from wherever you are.</p>
          <Link href="/" className="pill">ENTER THE JOURNEY →</Link>
        </section>
      </Reveal>
    </main>
  );
}