"use client";
import { useEffect, useState } from "react";
import * as THREE from "three";

/**
 * Non-suspending artwork texture loader.
 *
 * drei's useTexture suspends, and because every canvas work sits inside one
 * Suspense boundary React resolves them one at a time – each retry throws the
 * whole scene away and regenerates the procedural textures. Loading through a
 * module cache keeps the first paint instant and fetches all works in parallel.
 */
const cache = new Map<string, THREE.Texture>();
const pending = new Map<string, Promise<THREE.Texture>>();
let loader: THREE.TextureLoader | null = null;

function request(url: string) {
  const ready = cache.get(url);
  if (ready) return Promise.resolve(ready);
  const inflight = pending.get(url);
  if (inflight) return inflight;
  loader = loader ?? new THREE.TextureLoader();
  const promise = loader
    .loadAsync(url)
    .then((tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      tex.needsUpdate = true;
      cache.set(url, tex);
      pending.delete(url);
      return tex;
    })
    .catch((err: unknown) => {
      pending.delete(url);
      throw err;
    });
  pending.set(url, promise);
  return promise;
}

export function useArtTexture(url: string) {
  const [texture, setTexture] = useState<THREE.Texture | null>(() => cache.get(url) ?? null);
  useEffect(() => {
    if (cache.has(url)) {
      setTexture(cache.get(url)!);
      return;
    }
    let alive = true;
    request(url).then((tex) => {
      if (alive) setTexture(tex);
    }).catch(() => {});
    return () => {
      alive = false;
    };
  }, [url]);
  return texture;
}
