export const EYE_HEIGHT = 2.2; // was 1.65 m (common adult eye level), raised by one third
export const STEP = 2.4;
export const METRES_PER_UNIT = 8;
export const WHEEL_FACTOR = 0.0009;
export const DRAG_FACTOR = 0.0022;
export const SMOOTHING = 2.4;
export const INSPECT_MS = 5000;

export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
export const easeOutCubic = (t: number) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);