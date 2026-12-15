"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useGallery } from "@/lib/store";
import { SITE } from "@/data/copy";

export function Header() {
  const menuOpen = useGallery((s) => s.menuOpen);
  const setMenuOpen = useGallery((s) => s.setMenuOpen);
  const mode = useGallery((s) => s.mode);
  const pathname = usePathname();
  if (pathname === "/" && mode === "index") return null;
  return (
    <header className="site-header">
      <button
        type="button"
        className="header-icon"
        aria-label="Open menu"
        aria-expanded={menuOpen}
        onClick={() => setMenuOpen(!menuOpen)}
      >
        <span className="burger" aria-hidden="true"><i /><i /><i /></span>
      </button>
      <Link href="/" className="brand" aria-label="EYETA home">{SITE.name}</Link>
      <Link href="/reservation" className="header-cta">{SITE.book}</Link>
    </header>
  );
}
