"use client";
import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { ARTWORKS } from "@/data/rooms";
import { EYE_HEIGHT, clamp, easeOutCubic } from "@/lib/camera";
import { CIRCLE_COLLIDERS, COLLISION_SEGMENTS, zoneAt } from "@/lib/geometry";
import { findPath } from "@/lib/pathfind";
import { progressNearPoint, routeLength } from "@/lib/route";
import { useGallery } from "@/lib/store";

const ACCEL = 20;
const DAMPING = 7;
const MAX_SPEED = 3.2;
const RADIUS = 0.32;
const LOOK_SENSITIVITY = 0.0034;
const LOOK_SMOOTHING = 13;
const VIEW_DISTANCE = 3.4;
const CLOSE_DISTANCE = 2.1;
const GUIDE_RANGE = 7;

type Stop = { id: string; progress: number; view: THREE.Vector3; art: THREE.Vector3 };
const STOPS: Stop[] = ARTWORKS.map((art) => {
  const inward = new THREE.Vector3(Math.sin(art.rotationY), 0, Math.cos(art.rotationY));
  return {
    id: art.id,
    progress: progressNearPoint(art.position[0], art.position[2]),
    view: new THREE.Vector3(art.position[0] + inward.x * (art.viewDistance ?? VIEW_DISTANCE), EYE_HEIGHT, art.position[2] + inward.z * (art.viewDistance ?? VIEW_DISTANCE)),
    art: new THREE.Vector3(art.position[0], art.position[1], art.position[2]),
  };
}).sort((a, b) => a.progress - b.progress);

const bounds = { minX: 0.4, maxX: 96.6, minZ: 0.4, maxZ: 19.6 };
// Pose survives JOURNEY<->INDEX remounts so visitors keep their place.
let persistedPos = new THREE.Vector3(2, EYE_HEIGHT, 10);
let persistedYaw = -Math.PI / 2;
let persistedPitch = 0;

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

export function HybridRig() {
  const { camera, gl } = useThree();
  const setTotalLength = useGallery((s) => s.setTotalLength);
  useEffect(() => setTotalLength(routeLength), [setTotalLength]);
  useEffect(() => () => { persistedPos.copy(pos.current); persistedYaw = yaw.current; persistedPitch = pitch.current; }, []);

  const pos = useRef(persistedPos.clone());
  const vel = useRef(new THREE.Vector3());
  const yaw = useRef(persistedYaw);
  const targetYaw = useRef(persistedYaw);
  const lookOffset = useRef(0);
  const pitch = useRef(persistedPitch);
  const targetPitch = useRef(persistedPitch);
  const pitchOffset = useRef(0);
  const lookVel = useRef(0);
  const drag = useRef<{ id: number; x: number; y: number; startY: number; touch: boolean; vx: number } | null>(null);
  const lastTurn = useRef(0);
  const lastMove = useRef(0);
  const lastInspected = useRef<string | null>(null);
  const saved = useRef({ pos: new THREE.Vector3(), yaw: 0, pitch: 0 });
  const jump = useRef<Travel | null>(null);
  const inspectTravel = useRef<Travel | null>(null);
  const returnTravel = useRef<Travel | null>(null);
  const lastUi = useRef(0);

  useEffect(() => {
    const el = gl.domElement;
    const onDown = (e: PointerEvent) => {
      if (document.pointerLockElement === el) return;
      drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, startY: e.clientY, touch: e.pointerType === "touch", vx: 0 };
    };
    const onMove = (e: PointerEvent) => {
      if (document.pointerLockElement === el) {
        const mx = e.movementX || 0;
        if (Math.abs(mx) > 0.5) {
          const turn = -mx * LOOK_SENSITIVITY;
          const st = useGallery.getState();
          if (st.inspectedId) lookOffset.current = clamp(lookOffset.current + turn, -0.65, 0.65);
          else targetYaw.current += turn;
          st.setLastLookAt(performance.now());
          lastTurn.current = performance.now();
          lastMove.current = performance.now();
        }
        const my = e.movementY || 0;
        if (Math.abs(my) > 0.5) {
          const st2 = useGallery.getState();
          if (st2.inspectedId) pitchOffset.current = clamp(pitchOffset.current - my * LOOK_SENSITIVITY, -0.3, 0.9);
          else targetPitch.current = clamp(targetPitch.current - my * LOOK_SENSITIVITY, -0.12, 0.62);
          st2.setLastLookAt(performance.now());
        }
        return;
      }
      const d = drag.current;
      if (!d || d.id !== e.pointerId) return;
      const dy = e.clientY - d.y;
      d.y = e.clientY;
      const dx = e.clientX - d.x;
      if (Math.abs(dx) > 1) {
        const turn = -dx * LOOK_SENSITIVITY;
        const st = useGallery.getState();
        if (st.inspectedId) lookOffset.current = clamp(lookOffset.current + turn, -0.65, 0.65);
        else targetYaw.current += turn;
        st.setLastLookAt(performance.now());
        d.vx = turn;
        lastTurn.current = performance.now();
        lastMove.current = performance.now();
        d.x = e.clientX;
      }
      if (!d.touch && Math.abs(dy) > 0.5) {
        const st3 = useGallery.getState();
        if (st3.inspectedId) pitchOffset.current = clamp(pitchOffset.current - dy * LOOK_SENSITIVITY, -0.3, 0.9);
        else targetPitch.current = clamp(targetPitch.current - dy * LOOK_SENSITIVITY, -0.12, 0.62);
        st3.setLastLookAt(performance.now());
      }
    };
    const onUp = () => { lookVel.current = (drag.current?.vx ?? 0) * 0.18; drag.current = null; };
    const onDouble = () => { if (!document.pointerLockElement) void el.requestPointerLock?.(); };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      forward.set(-Math.sin(yaw.current), 0, -Math.cos(yaw.current));
      // inverted: scrolling down steps backward, scrolling up steps forward
      lastMove.current = performance.now();
      vel.current.addScaledVector(forward, -clamp(e.deltaY + e.deltaX, -120, 120) * 0.025);
    };
    el.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("dblclick", onDouble);
    return () => {
      el.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("dblclick", onDouble);
    };
  }, [gl]);

  useFrame((_, delta) => {
    const s = useGallery.getState();
    const dt = Math.min(delta, 1 / 30);
    const now = performance.now();

    if (s.inspectedId !== lastInspected.current) {
      if (s.inspectedId) {
        saved.current.pos.copy(pos.current);
        saved.current.yaw = yaw.current;
        saved.current.pitch = pitch.current;
        lookOffset.current = 0;
        pitchOffset.current = 0;
        const artT = ARTWORKS.find((a) => a.id === s.inspectedId);
        if (artT) {
          const inw = new THREE.Vector3(Math.sin(artT.rotationY), 0, Math.cos(artT.rotationY));
          const closeT = Math.min(CLOSE_DISTANCE, (artT.viewDistance ?? VIEW_DISTANCE) * 0.75);
          const destT = new THREE.Vector3(artT.position[0] + inw.x * closeT, EYE_HEIGHT, artT.position[2] + inw.z * closeT);
          inspectTravel.current = buildTravel(pos.current, destT, now, 1.7, 1200, 5000);
        }
        useGallery.getState().setPhase("run");
      } else if (lastInspected.current && !s.returning) {
        returnTravel.current = null;
        useGallery.getState().beginReturn([pos.current.x, pos.current.y, pos.current.z]);
      }
      lastInspected.current = s.inspectedId;
    }

    if (s.jumpTo) {
      const [jx, jz] = s.jumpTo;
      jump.current = buildTravel(pos.current, new THREE.Vector3(jx, EYE_HEIGHT, jz), now, 9, 900, 6000);
      useGallery.getState().clearJump();
    }

    if (s.inspectedId) {
      const art = ARTWORKS.find((a) => a.id === s.inspectedId);
      if (art) {
        const inward = new THREE.Vector3(Math.sin(art.rotationY), 0, Math.cos(art.rotationY));
        const close = Math.min(CLOSE_DISTANCE, (art.viewDistance ?? VIEW_DISTANCE) * 0.75);
        const dest = new THREE.Vector3(art.position[0] + inward.x * close, EYE_HEIGHT, art.position[2] + inward.z * close);
        const tr = inspectTravel.current;
        const t = s.reducedMotion || !tr ? 1 : Math.min(1, (now - tr.start) / tr.dur);
        const e = easeOutCubic(t);
        if (tr) sampleTravel(tr, e * tr.total, pos.current);
        else pos.current.copy(dest);
        if (t >= 1) {
          yaw.current = angleTowards(yaw.current, art.rotationY + lookOffset.current, Math.min(1, 10 * dt));
          pitch.current = angleTowards(pitch.current, clamp(-0.05 + pitchOffset.current, -0.15, 0.65), Math.min(1, 10 * dt));
        } else {
          yaw.current = angleTowards(saved.current.yaw, art.rotationY, e);
          pitch.current = saved.current.pitch + (-0.05 - saved.current.pitch) * e;
        }
        targetYaw.current = yaw.current;
        targetPitch.current = pitch.current;
        vel.current.set(0, 0, 0);
        if (t >= 1 && s.phase !== "done") useGallery.getState().setPhase("done");
      }
    } else if (s.returning) {
      if (!returnTravel.current) returnTravel.current = buildTravel(pos.current, saved.current.pos, now, 1.7, 1200, 5000);
      const tr = returnTravel.current;
      const t = s.reducedMotion ? 1 : Math.min(1, (now - tr.start) / tr.dur);
      sampleTravel(tr, easeOutCubic(t) * tr.total, pos.current);
      yaw.current = angleTowards(yaw.current, saved.current.yaw, Math.min(1, 10 * dt));
      pitch.current = angleTowards(pitch.current, saved.current.pitch, Math.min(1, 10 * dt));
      targetYaw.current = yaw.current;
      targetPitch.current = pitch.current;
      if (t >= 1) { returnTravel.current = null; useGallery.getState().endReturn(); }
    } else if (jump.current) {
      const tr = jump.current;
      const t = s.reducedMotion ? 1 : Math.min(1, (now - tr.start) / tr.dur);
      const e = easeOutCubic(t);
      sampleTravel(tr, e * tr.total, pos.current);
      if (t < 1) {
        const ahead = new THREE.Vector3();
        sampleTravel(tr, Math.min(tr.total, e * tr.total + 0.6), ahead);
        const dx = ahead.x - pos.current.x;
        const dz = ahead.z - pos.current.z;
        if (Math.hypot(dx, dz) > 0.05) {
          yaw.current = angleTowards(yaw.current, Math.atan2(-dx, -dz), Math.min(1, 5 * dt));
          targetYaw.current = yaw.current;
        }
      }
      vel.current.set(0, 0, 0);
      targetPitch.current = pitch.current;
      if (t >= 1) jump.current = null;
    } else {
      // mouse/keyboard look is smoothed so it feels like the movement keys
      if (!drag.current) {
        targetYaw.current += lookVel.current;
        lookVel.current *= 0.35;
      }
      if (s.keys.PageUp) targetPitch.current = clamp(targetPitch.current + 1.1 * dt, -0.12, 0.62);
      if (s.keys.PageDown) targetPitch.current = clamp(targetPitch.current - 1.1 * dt, -0.12, 0.62);
      yaw.current += (targetYaw.current - yaw.current) * Math.min(1, LOOK_SMOOTHING * dt);
      pitch.current += (targetPitch.current - pitch.current) * Math.min(1, LOOK_SMOOTHING * dt);
      const keys = s.keys;
      forward.set(-Math.sin(yaw.current), 0, -Math.cos(yaw.current));
      right.set(Math.cos(yaw.current), 0, -Math.sin(yaw.current));
      wish.set(0, 0, 0);
      if (keys.KeyW) wish.add(forward);
      if (keys.KeyS) wish.sub(forward);
      if (keys.KeyD) wish.add(right);
      if (keys.KeyA) wish.sub(right);
      if (keys.ArrowUp) wish.add(forward);
      if (keys.ArrowDown) wish.sub(forward);
      if (keys.ArrowLeft) targetYaw.current += 1.7 * dt;
      if (keys.ArrowRight) targetYaw.current -= 1.7 * dt;
      const touchWalk = drag.current?.touch ? clamp((drag.current.startY - drag.current.y) / 90, -1, 1) : 0;
      const touchActive = Math.abs(touchWalk) > 0.08 && wish.lengthSq() === 0;
      const userMoving = wish.lengthSq() > 0 || keys.ArrowLeft || keys.ArrowRight || touchActive;
      if (wish.lengthSq() > 0) {
        wish.normalize();
        vel.current.addScaledVector(wish, ACCEL * dt);
        lastTurn.current = now;
        lastMove.current = now;
      } else if (touchActive) {
        vel.current.addScaledVector(forward, touchWalk * ACCEL * dt);
        lastMove.current = now;
      }

            // Guidance is a nudge only — it never pulls the camera back to a stop.
      // It stays off while the user is moving and for a while afterwards.
      let nearest: Stop | null = null;
      let best = Infinity;
      for (const stop of STOPS) {
        const d = (pos.current.x - stop.view.x) ** 2 + (pos.current.z - stop.view.z) ** 2;
        if (d < best) { best = d; nearest = stop; }
      }
      const idle = now - lastMove.current > 1800;
      if (nearest && idle && !userMoving && !s.reducedMotion) {
        const distance = Math.sqrt(best);
        if (distance > VIEW_DISTANCE + 1.5 && distance < GUIDE_RANGE) {
          wish.set(nearest.art.x - pos.current.x, 0, nearest.art.z - pos.current.z);
          if (wish.lengthSq() > 0) vel.current.addScaledVector(wish.normalize(), 0.35 * dt);
          const desired = Math.atan2(-(nearest.art.x - pos.current.x), -(nearest.art.z - pos.current.z));
          targetYaw.current = angleTowards(targetYaw.current, desired, Math.min(1, dt * 0.5));
        } else if (distance >= GUIDE_RANGE) {
          const idx = STOPS.indexOf(nearest);
          const next = STOPS[Math.min(STOPS.length - 1, idx + 1)];
          if (next) {
            wish.set(next.art.x - pos.current.x, 0, next.art.z - pos.current.z);
            if (wish.lengthSq() > 0) vel.current.addScaledVector(wish.normalize(), 0.3 * dt);
          }
        }
      }
      vel.current.multiplyScalar(Math.exp(-DAMPING * dt));
      const speed = vel.current.length();
      if (speed > MAX_SPEED) vel.current.multiplyScalar(MAX_SPEED / speed);
      pos.current.addScaledVector(vel.current, dt);
      resolveCollision(pos.current);
    }

    camera.position.copy(pos.current);
    camera.rotation.set(pitch.current, yaw.current, 0, "YXZ");

    if (now - lastUi.current > 120) {
      lastUi.current = now;
      useGallery.getState().setProgress(progressNearPoint(pos.current.x, pos.current.z));
      useGallery.getState().setVisitorPos([pos.current.x, pos.current.z]);
      persistedPos.copy(pos.current);
      persistedYaw = yaw.current;
      persistedPitch = pitch.current;
      const zone = zoneAt(pos.current.x);
      if (zone !== s.activeRoomId) useGallery.getState().setRoom(zone);
    }
  });

  return null;
}