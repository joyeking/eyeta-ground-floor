"use client";
import { useEffect, useLayoutEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { ARTWORKS, PLAN_BOUNDS, ROTUNDA, S_WALLS, sWallZ, promenadeHalfHeight, type Artwork } from "@/data/rooms";
import { EYE_HEIGHT, CAMERA_FOV, clamp } from "@/lib/camera";
import { CIRCLE_COLLIDERS, COLLISION_SEGMENTS, zoneAt } from "@/lib/geometry";
import { BODY_RADIUS as RADIUS, findPath } from "@/lib/pathfind";
import { progressNearPoint, routeLength } from "@/lib/route";
import { useGallery } from "@/lib/store";

const LOOK_SENSITIVITY = 0.0034;
const LOOK_SMOOTHING = 13;
const bounds = {
  minX: PLAN_BOUNDS.minX + 0.4,
  maxX: PLAN_BOUNDS.maxX - 0.4,
  minZ: PLAN_BOUNDS.minZ - 0.6,
  maxZ: PLAN_BOUNDS.maxZ + 0.6,
};
// Pose survives JOURNEY<->INDEX remounts so visitors keep their place.
const persistedPos = new THREE.Vector3(2, EYE_HEIGHT, 10); // mutated via .copy()
let persistedYaw = -Math.PI / 2;

type Travel = { pts: THREE.Vector3[]; cum: number[]; total: number; start: number; dur: number };
function buildTravel(from: THREE.Vector3, to: THREE.Vector3, start: number, speed: number, minMs: number, maxMs: number): Travel {
  const found = findPath([from.x, from.z], [to.x, to.z]);
  const pts = found.points.map(([x, z]) => new THREE.Vector3(x, EYE_HEIGHT, z));
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + pts[i].distanceTo(pts[i - 1]));
  const total = Math.max(cum[cum.length - 1], 0.001);
  return { pts, cum, total, start, dur: clamp((total / speed) * 1000, minMs, maxMs) };
}
function sampleTravel(tr: Travel, dist: number, out: THREE.Vector3) {
  const d = clamp(dist, 0, tr.total);
  let i = 1;
  while (i < tr.cum.length - 1 && tr.cum[i] < d) i++;
  const segLen = Math.max(tr.cum[i] - tr.cum[i - 1], 1e-6);
  const t = (d - tr.cum[i - 1]) / segLen;
  out.lerpVectors(tr.pts[i - 1], tr.pts[i], t);
  out.y = EYE_HEIGHT;
}
const forward = new THREE.Vector3();
const right = new THREE.Vector3();
const wish = new THREE.Vector3();

function resolveCollision(pos: THREE.Vector3) {
  for (let iter = 0; iter < 2; iter++) {
    pos.x = clamp(pos.x, bounds.minX, bounds.maxX);
    pos.z = clamp(pos.z, bounds.minZ, bounds.maxZ);
    for (const seg of COLLISION_SEGMENTS) {
      const dx = seg.x2 - seg.x1;
      const dz = seg.z2 - seg.z1;
      const len2 = dx * dx + dz * dz || 1e-6;
      const t = clamp(((pos.x - seg.x1) * dx + (pos.z - seg.z1) * dz) / len2, 0, 1);
      const cx = seg.x1 + dx * t;
      const cz = seg.z1 + dz * t;
      const ox = pos.x - cx;
      const oz = pos.z - cz;
      const d2 = ox * ox + oz * oz;
      if (d2 < RADIUS * RADIUS && d2 > 1e-9) {
        const d = Math.sqrt(d2);
        pos.x += (ox / d) * (RADIUS - d);
        pos.z += (oz / d) * (RADIUS - d);
      } else if (d2 <= 1e-9) {
        pos.x += RADIUS;
      }
    }
    for (const c of CIRCLE_COLLIDERS) {
      const ox = pos.x - c.x;
      const oz = pos.z - c.z;
      const minD = c.r + RADIUS;
      const d2 = ox * ox + oz * oz;
      if (d2 < minD * minD && d2 > 1e-9) {
        const d = Math.sqrt(d2);
        pos.x = c.x + (ox / d) * minD;
        pos.z = c.z + (oz / d) * minD;
      }
    }
  }
}

function angleTowards(current: number, target: number, amount: number) {
  let d = (target - current) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return current + d * amount;
}

// Help an axial walk clear the partition and the plinth. Side steps, deliberate
// turns and looking around remain manual; a stationary visitor stays put.
function guideWalk(p: THREE.Vector3, direction: THREE.Vector3) {
  if (Math.abs(direction.x) < 0.96) return;
  const sign = Math.sign(direction.x);
  const x = p.x + sign * 3;
  let centre: number;
  if (x >= 44 && x <= 88) {
    const wall = S_WALLS[0];
    const mid = sWallZ(wall, clamp(p.x, wall.x0, wall.x1));
    const side = p.z < mid - 0.15 ? -1 : 1;
    const blend = THREE.MathUtils.smoothstep(x, 45, 51) * (1 - THREE.MathUtils.smoothstep(x, 81, 87));
    centre = 10 + blend * (sWallZ(wall, x) - 10 + side * promenadeHalfHeight(x)) / 2;
  } else if (x > 91 && x < 112) {
    const dx = Math.abs(x - ROTUNDA.centre[0]);
    centre = 10 + (p.z < 9.85 ? -1 : 1) * 4.6 * (1 - THREE.MathUtils.smoothstep(dx, 2.5, 8.6));
  } else return;
  direction.z = direction.z * 0.25 + clamp((centre - p.z) / 2.5, -1.15, 1.15);
  direction.normalize();
}

const ahead = new THREE.Vector3();
const HOME = -Math.PI / 2;
const motion = (t: number) => t * t * (3 - 2 * t);

function closeView(art: Artwork, aspect: number) {
  const [x, y, z] = art.position;
  const halfFov = Math.tan(THREE.MathUtils.degToRad(CAMERA_FOV / 2));
  // Leave space for the frame and for the controls above and below it.
  const distance = clamp(Math.max((art.size[0] + 0.2) / (1.66 * aspect),
    (art.size[1] + 0.2) / 1.16) / halfFov, art.bay === "alcove" ? 2.95 : 2.1, 4.2);
  return {
    pos: new THREE.Vector3(x + Math.sin(art.rotationY) * distance, EYE_HEIGHT, z + Math.cos(art.rotationY) * distance),
    yaw: art.rotationY, pitch: Math.atan2(y - EYE_HEIGHT, distance),
  };
}

type Pose = ReturnType<typeof closeView>;
type Move = Travel & { fromYaw: number; fromPitch: number; goal: Pose; kind: "jump" | "inspect" | "return" };

export function HybridRig() {
  const { camera, gl, size } = useThree();
  const pos = useRef(persistedPos.clone());
  const vel = useRef(new THREE.Vector3());
  const yaw = useRef(persistedYaw);
  const pitch = useRef(0);
  const targetYaw = useRef(persistedYaw);
  const targetPitch = useRef(0);
  const drag = useRef<{ id: number; x: number; y: number; startY: number; touch: boolean } | null>(null);
  const wheel = useRef(0);
  const lastInspected = useRef<string | null>(null);
  const saved = useRef<Pose | null>(null);
  const move = useRef<Move | null>(null);
  const lastUi = useRef(0);
  const aspect = size.width / Math.max(1, size.height);
  // On tall phones the horizontal field can be narrower than a landscape
  // frame, even at the farthest safe viewing distance across the aisle.
  useLayoutEffect(() => {
    if (!(camera instanceof THREE.PerspectiveCamera) || aspect <= 0) return;
    camera.zoom = Math.min(1, aspect / 0.55);
    camera.updateProjectionMatrix();
  }, [aspect, camera]);


  useEffect(() => {
    useGallery.getState().setTotalLength(routeLength);
    const el = gl.domElement;
    const onDown = (e: PointerEvent) => {
      if (document.pointerLockElement === el || e.button !== 0) return;
      drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, startY: e.clientY, touch: e.pointerType === "touch" };
    };
    const onMove = (e: PointerEvent) => {
      const d = drag.current;
      const locked = document.pointerLockElement === el;
      if (!locked && (!d || e.pointerId !== d.id)) return;
      const dx = locked ? e.movementX : e.clientX - d!.x;
      const dy = locked ? e.movementY : e.clientY - d!.y;
      if (d) { d.x = e.clientX; d.y = e.clientY; }
      if (!dx && !dy) return;
      const s = useGallery.getState();
      if (s.menuOpen || s.detailOpen || s.inspectedId) return;
      if (move.current?.kind === "jump") move.current = null;
      targetYaw.current -= dx * LOOK_SENSITIVITY;
      if (!d?.touch) targetPitch.current = clamp(targetPitch.current - dy * LOOK_SENSITIVITY, -0.84, 1.42);
      s.setLastLookAt(performance.now());
    };
    const onUp = () => { drag.current = null; };
    const onDouble = () => {
      if (!document.pointerLockElement && !useGallery.getState().inspectedId) void el.requestPointerLock?.();
    };
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey) return;
      e.preventDefault();
      const s = useGallery.getState();
      if (s.inspectedId || s.returning || s.menuOpen) return;
      move.current = null;
      const units = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? el.clientHeight : 1;
      wheel.current = clamp(wheel.current - (e.deltaY + e.deltaX) * units * 0.009, -2.5, 2.5);
    };
    el.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    window.addEventListener("blur", onUp);
    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("dblclick", onDouble);
    return () => {
      el.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      window.removeEventListener("blur", onUp);
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("dblclick", onDouble);
    };
  }, [gl]);

  useFrame((_, delta) => {
    const s = useGallery.getState();
    const dt = Math.min(delta, 1 / 20);
    const now = performance.now();
    const start = (goal: Pose, kind: Move["kind"]) => {
      const jump = kind === "jump";
      const path = buildTravel(pos.current, goal.pos, now, jump ? 11 : 2.6, 850, jump ? 6800 : 5000);
      if (path.total <= 0.001 && goal.pos.distanceTo(pos.current) > 0.01) {
        // If a destination is obstructed, keep the current pose.
        move.current = null;
        if (kind === "inspect") s.closeInspect();
        if (kind === "return") s.endReturn();
        return;
      }
      move.current = {
        ...path,
        fromYaw: yaw.current, fromPitch: pitch.current, goal, kind,
      };
      vel.current.setScalar(0);
      wheel.current = 0;
    };

    if (s.jumpTo) {
      const [x, z] = s.jumpTo;
      const rotunda = x > 93 && x < 110;
      const oval = x > 44 && x < 88;
      start({ pos: new THREE.Vector3(x, EYE_HEIGHT, z),
        yaw: rotunda ? Math.atan2(x - ROTUNDA.centre[0], z - ROTUNDA.centre[1]) : HOME - (oval ? 0.13 : x > 110 ? 0.9 : 0),
        pitch: rotunda ? 0.16 : 0.045 }, "jump");
      saved.current = null;
      lastInspected.current = null;
      s.clearJump();
    } else if (s.inspectedId !== lastInspected.current) {
      const art = ARTWORKS.find(a => a.id === s.inspectedId);
      if (art) {
        saved.current ??= { pos: pos.current.clone(), yaw: yaw.current, pitch: pitch.current };
        start(closeView(art, aspect), "inspect");
        if (move.current) s.setPhase("run");
      } else if (saved.current) {
        start(saved.current, "return");
        if (move.current) s.beginReturn([pos.current.x, EYE_HEIGHT, pos.current.z]);
        saved.current = null;
      }
      lastInspected.current = s.inspectedId;
    }
    const keys = s.keys;
    if (move.current?.kind === "jump" && Object.values(keys).some(Boolean)) move.current = null;

    const tr = move.current;
    if (tr) {
      const t = s.reducedMotion ? 1 : clamp((now - tr.start) / tr.dur, 0, 1);
      const u = motion(t);
      const dist = u * tr.total;
      sampleTravel(tr, dist, pos.current);
      if (tr.total > 8 && t < 1) {
        sampleTravel(tr, Math.min(tr.total, dist + 3.6), ahead);
        const heading = Math.atan2(pos.current.x - ahead.x, pos.current.z - ahead.z);
        const end = THREE.MathUtils.smoothstep(t, 0.64, 0.98);
        const desired = angleTowards(heading, tr.goal.yaw, end);
        yaw.current = angleTowards(yaw.current, desired, Math.max(1 - Math.exp(-6 * dt), end));
      } else {
        yaw.current = angleTowards(tr.fromYaw, tr.goal.yaw, u);
      }
      pitch.current = THREE.MathUtils.lerp(tr.fromPitch, tr.goal.pitch, u);
      targetYaw.current = yaw.current;
      targetPitch.current = pitch.current;
      if (t === 1) {
        if (tr.kind === "return") s.endReturn();
        if (tr.kind === "inspect") s.setPhase("done");
        move.current = null;
      }
    } else if (s.inspectedId) {
      // Reframe on resize and after changing device orientation.
      const art = ARTWORKS.find(a => a.id === s.inspectedId);
      if (art) {
        const pose = closeView(art, aspect);
        pos.current.copy(pose.pos);
        pitch.current = pose.pitch;
        yaw.current = pose.yaw;
      }
    } else if (!s.menuOpen && !s.landingOpen) {
      if (keys.ArrowLeft) targetYaw.current += 1.7 * dt;
      if (keys.ArrowRight) targetYaw.current -= 1.7 * dt;
      if (keys.PageUp || keys.PageDown) targetPitch.current = clamp(targetPitch.current + (keys.PageUp ? 1 : -1) * dt, -0.84, 1.42);
      if (keys.Home) targetPitch.current = 0;
      const k = s.reducedMotion ? 1 : 1 - Math.exp(-LOOK_SMOOTHING * dt);
      yaw.current += (targetYaw.current - yaw.current) * k;
      pitch.current += (targetPitch.current - pitch.current) * k;

      forward.set(-Math.sin(yaw.current), 0, -Math.cos(yaw.current));
      right.set(Math.cos(yaw.current), 0, -Math.sin(yaw.current));
      const d = drag.current;
      const touch = d?.touch ? clamp((d.startY - d.y) / 90, -1, 1) : 0;
      const walk = Number(!!(keys.KeyW || keys.ArrowUp)) - Number(!!(keys.KeyS || keys.ArrowDown));
      const strafe = Number(!!keys.KeyD) - Number(!!keys.KeyA);
      const scroll = clamp(wheel.current * 7.5, -4.8, 4.8);
      wheel.current -= scroll * dt;
      const speed = pos.current.x > 44 ? 2.65 : 3.25;
      const intent = clamp(walk + (Math.abs(touch) > 0.08 ? touch : 0), -1, 1);
      const drive = clamp(intent * speed + scroll, -4.8, 4.8);
      wish.copy(forward).multiplyScalar(Math.sign(drive));
      if (drive && !strafe && !s.reducedMotion && now - s.lastLookAt > 900) guideWalk(pos.current, wish);
      wish.multiplyScalar(Math.abs(drive)).addScaledVector(right, strafe * speed);
      wish.clampLength(0, Math.max(speed, Math.abs(drive)));
      vel.current.lerp(wish, 1 - Math.exp(-11 * dt));
      pos.current.addScaledVector(vel.current, dt);
      resolveCollision(pos.current);
    }

    camera.position.copy(pos.current);
    camera.rotation.set(pitch.current, yaw.current, 0, "YXZ");
    if (now - lastUi.current > 90 && (!persistedPos.equals(pos.current) || persistedYaw !== yaw.current || tr)) {
      lastUi.current = now;
      persistedPos.copy(pos.current);
      persistedYaw = yaw.current;
      s.setProgress(progressNearPoint(pos.current.x, pos.current.z));
      s.setVisitorPos([pos.current.x, pos.current.z]);
      const zone = zoneAt(pos.current.x);
      if (zone !== s.activeRoomId) s.setRoom(zone);
    }
  });
  return null;
}
