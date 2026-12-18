"use client";
import { useEffect, useState } from "react";
import { GalleryCanvas } from "./scene/GalleryCanvas";
import { RoomCaption } from "./ui/RoomCaption";
import { InspectOverlay } from "./ui/InspectOverlay";
import { Minimap } from "./ui/Minimap";
import { JourneyIndex } from "./ui/JourneyIndex";
import { WebGLFallback } from "./WebGLFallback";
import { useGallery } from "@/lib/store";
import { ARTWORKS } from "@/data/rooms";
import { progressNearPoint } from "@/lib/route";
import { useReducedMotion } from "@/lib/useReducedMotion";

const MOVEMENT_KEYS = new Set(["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "PageUp", "PageDown", "Home"]);

export function GalleryExperience() {
  useReducedMotion();
  const [webgl, setWebgl] = useState<boolean | null>(null);
  const [touchHint, setTouchHint] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(hover: none)");
    const update = () => setTouchHint(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  const mode = useGallery((s) => s.mode);
  const inspecting = useGallery((s) => !!s.inspectedId);

  useEffect(() => {
    try {
      const c = document.createElement("canvas");
      setWebgl(!!(c.getContext("webgl2") || c.getContext("webgl")));
    } catch { setWebgl(false); }
    return () => {
      document.body.classList.remove("journey-mode");
    };
  }, []);

  useEffect(() => {
    document.body.classList.toggle("journey-mode", mode === "journey");
  }, [mode]);

  // Deep link: /?art=<id> opens the artwork in the journey with its details panel.
  useEffect(() => {
    if (webgl === false) return;
    const id = new URLSearchParams(window.location.search).get("art");
    if (!id) return;
    const art = ARTWORKS.find((a) => a.id === id);
    if (!art) return;
    const s = useGallery.getState();
    s.setLandingOpen(false);
    s.setMode("journey");
    s.inspect(art.id, progressNearPoint(art.position[0], art.position[2]), [art.position[0], art.position[1], art.position[2]]);
    s.setDetailOpen(true);
  }, [webgl]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const s = useGallery.getState();
      if ((s.landingOpen || s.menuOpen || s.detailOpen) && MOVEMENT_KEYS.has(e.code)) return;
      if (s.mode === "journey") {
        if (MOVEMENT_KEYS.has(e.code)) {
          e.preventDefault();
          s.setKey(e.code, true);
        }
      }
      if (e.key === "Escape") {
        if (document.pointerLockElement) { document.exitPointerLock?.(); return; }
        if (s.menuOpen) s.setMenuOpen(false);
        else if (s.detailOpen) s.setDetailOpen(false);
        else if (s.inspectedId) s.closeInspect();
      }
    };
    const up = (e: KeyboardEvent) => {
      if (MOVEMENT_KEYS.has(e.code)) useGallery.getState().setKey(e.code, false);
    };
    const blur = () => {
      for (const key of MOVEMENT_KEYS) useGallery.getState().setKey(key, false);
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
    };
  }, []);

  if (webgl === false) return <WebGLFallback />;

  return (
    <div className="experience">
      <JourneyIndex />
      {mode === "journey" && (
        <div className="stage">
          <GalleryCanvas />
          <RoomCaption />
          <InspectOverlay />
          <Minimap />
          {!inspecting && <p className="controls-hint" aria-live="polite">
            {touchHint
              ? "DRAG LEFT/RIGHT TO LOOK · DRAG UP/DOWN TO WALK · TAP ART TO VIEW"
              : "WASD OR SCROLL TO WALK · DRAG TO LOOK · CLICK ART TO VIEW"}
          </p>}
        </div>
      )}
    </div>
  );
}