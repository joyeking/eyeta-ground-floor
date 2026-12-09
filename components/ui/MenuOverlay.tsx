"use client";
import { useEffect } from "react";
import Link from "next/link";
import { useGallery } from "@/lib/store";
import { MenuTabs } from "@/components/ui/MenuTabs";

// The main menu. The artist-and-works listing that used to sit behind tabs
// inside the /menu page now lives here, as the primary menu content:
// page links first, then ARTIST / ABOUT / ART WORK / EXHIBITIONS.
export function MenuOverlay() {
  const menuOpen = useGallery((s) => s.menuOpen);
  const setMenuOpen = useGallery((s) => s.setMenuOpen);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setMenuOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen, setMenuOpen]);

  if (!menuOpen) return null;
  const close = () => setMenuOpen(false);
  return (
    <div className="menu-overlay" role="dialog" aria-modal="true" aria-label="MENU">
      <button type="button" className="overlay-close" aria-label="Close menu" onClick={close}>×</button>
      <p className="eyebrow">MENU</p>
      <nav className="overlay-nav primary" aria-label="Pages">
        <Link href="/" onClick={close}>JOURNEY</Link>
        <Link href="/menu" onClick={close}>MENU</Link>
        <Link href="/about" onClick={close}>ABOUT</Link>
        <Link href="/reservation" onClick={close}>BOOK A TOUR</Link>
      </nav>
      <MenuTabs onNavigate={close} />
    </div>
  );
}
