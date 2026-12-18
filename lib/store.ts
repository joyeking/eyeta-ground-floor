"use client";
import { create } from "zustand";

export type Phase = "wait" | "run" | "done";
export type Mode = "journey" | "index";
export type Vec3 = [number, number, number];

type GalleryState = {
  progress: number;
  target: number;
  totalLength: number;
  userActed: boolean;
  reducedMotion: boolean;
  hoveredId: string | null;
  inspectedId: string | null;
  detailOpen: boolean;
  phase: Phase;
  mode: Mode;
  activeRoomId: string;
  visitorPos: [number, number];
  lastLookAt: number;
  menuOpen: boolean;
  landingOpen: boolean;
  setLandingOpen: (v: boolean) => void;
  inspectFrom: number;
  inspectTo: number;
  inspectStart: number;
  inspectStartPos: Vec3;
  returning: boolean;
  returnFrom: Vec3;
  returnStart: number;
  setTotalLength: (n: number) => void;
  setProgress: (n: number) => void;
  setTarget: (n: number, markActed?: boolean) => void;
  nudge: (delta: number) => void;
  step: (dir: 1 | -1) => void;
  setHovered: (id: string | null) => void;
  setDetailOpen: (v: boolean) => void;
  inspect: (id: string, anchorProgress: number, from?: Vec3) => void;
  setInspectStartPos: (v: Vec3) => void;
  closeInspect: () => void;
  exitInspect: (from: Vec3) => void;
  beginReturn: (from: Vec3) => void;
  endReturn: () => void;
  setPhase: (p: Phase) => void;
  setMode: (m: Mode) => void;
  setRoom: (id: string) => void;
  setVisitorPos: (p: [number, number]) => void;
  setLastLookAt: (n: number) => void;
  setMenuOpen: (v: boolean) => void;
  setReducedMotion: (v: boolean) => void;
  keys: Record<string, boolean>;
  setKey: (code: string, down: boolean) => void;
  yawDelta: number;
  rotate: (dir: 1 | -1) => void;
  setYawDelta: (n: number) => void;
  jumpTo: [number, number] | null;
  requestJump: (x: number, z: number) => void;
  clearJump: () => void;
};

export const useGallery = create<GalleryState>((set, get) => ({
  progress: 0,
  target: 0,
  totalLength: 1,
  userActed: false,
  reducedMotion: false,
  hoveredId: null,
  inspectedId: null,
  detailOpen: false,
  phase: "done",
  mode: "journey",
  activeRoomId: "ballroom",
  visitorPos: [2, 10] as [number, number],
  lastLookAt: 0,
  menuOpen: false,
  landingOpen: false,
  setLandingOpen: (v) => set({ landingOpen: v }),
  inspectFrom: 0,
  inspectTo: 0,
  inspectStart: 0,
  inspectStartPos: [2, 1.55, 10],
  returning: false,
  returnFrom: [2, 1.55, 10],
  returnStart: 0,
  setTotalLength: (n) => set({ totalLength: Math.max(1, n) }),
  setProgress: (n) => set({ progress: n }),
  setTarget: (n, markActed = true) =>
    set((s) => ({ target: Math.max(0, Math.min(s.totalLength, n)), userActed: markActed || s.userActed })),
  nudge: (delta) => {
    const s = get();
    if (s.inspectedId || s.returning) return;
    set({ target: Math.max(0, Math.min(s.totalLength, s.target + delta)), userActed: true });
  },
  step: (dir) => get().nudge(dir * 2.4),
  setHovered: (id) => set({ hoveredId: id }),
  setDetailOpen: (v) => set({ detailOpen: v }),
  inspect: (id, anchorProgress, from) => {
    const s = get();
    set({
      inspectedId: id,
      phase: "wait",
      detailOpen: false,
      userActed: true,
      inspectFrom: s.progress,
      inspectTo: anchorProgress,
      inspectStart: performance.now(),
      inspectStartPos: from ?? s.inspectStartPos,
      returning: false,
    });
  },
  setInspectStartPos: (v) => set({ inspectStartPos: v }),
  closeInspect: () => set({ inspectedId: null, phase: "done", hoveredId: null, detailOpen: false }),
  exitInspect: (from) => set({ inspectedId: null, phase: "done", returning: true, returnFrom: from, returnStart: performance.now() }),
  beginReturn: (from) => set({ returning: true, returnFrom: from, returnStart: performance.now() }),
  endReturn: () => set({ returning: false }),
  setPhase: (p) => set({ phase: p }),
  setMode: (m) => set({ mode: m }),
  setRoom: (id) => set({ activeRoomId: id }),
  setVisitorPos: (p) => set({ visitorPos: p }),
  setLastLookAt: (n) => set({ lastLookAt: n }),
  setMenuOpen: (v) => set({ menuOpen: v }),
  setReducedMotion: (v) => set({ reducedMotion: v }),
  keys: {},
  setKey: (code, down) => set((s) => ({ keys: { ...s.keys, [code]: down } })),
  yawDelta: 0,
  rotate: (dir) => set((s) => ({ yawDelta: s.yawDelta + dir * 0.38 })),
  setYawDelta: (n) => set({ yawDelta: n }),
  jumpTo: null,
  requestJump: (x, z) => set({ jumpTo: [x, z], inspectedId: null, detailOpen: false, returning: false, phase: 'done' }),
  clearJump: () => set({ jumpTo: null }),
}));