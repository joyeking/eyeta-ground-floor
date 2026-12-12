import * as THREE from "three";

function toTexture(canvas: HTMLCanvasElement) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/** Grid of luminous skylight panels in a pale grey coffered ceiling. */
export function makeSkylightTexture(width: number, depth: number) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = Math.max(256, Math.round((1024 * depth) / width));
  const ctx = canvas.getContext("2d")!;
  const W = canvas.width;
  const H = canvas.height;

  ctx.fillStyle = "#eae6df";
  ctx.fillRect(0, 0, W, H);

  const cols = Math.max(2, Math.round(width / 3.1));
  const rows = Math.max(2, Math.round(depth / 3.1));
  const cw = W / cols;
  const ch = H / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c * cw + cw * 0.045;
      const y = r * ch + ch * 0.045;
      const w = cw * 0.91;
      const h = ch * 0.91;
      ctx.fillStyle = "#b9b7b1";
      ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
      const g = ctx.createLinearGradient(x, y, x, y + h);
      g.addColorStop(0, "#fffdf6");
      g.addColorStop(1, "#f8f1de");
      ctx.fillStyle = g;
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = "rgba(120,118,112,0.28)";
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, w, h);
    }
  }
  return toTexture(canvas);
}

/** Linear slatted ceiling with fine LED lines — used in the long hall. */
export function makeSlatTexture(width: number, depth: number) {
  const canvas = document.createElement("canvas");
  canvas.width = 2048;
  canvas.height = Math.max(160, Math.round((2048 * depth) / width));
  const ctx = canvas.getContext("2d")!;
  const W = canvas.width;
  const H = canvas.height;

  ctx.fillStyle = "#d7d4cd";
  ctx.fillRect(0, 0, W, H);
  const spacing = 46;
  for (let x = 0; x < W; x += spacing) {
    const g = ctx.createLinearGradient(x, 0, x + spacing, 0);
    g.addColorStop(0, "#e5e2db");
    g.addColorStop(0.45, "#f8f6f0");
    g.addColorStop(0.88, "#d9d6cf");
    g.addColorStop(1, "#8f8d87");
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, spacing - 2, H);
    ctx.fillStyle = "#fffdf7";
    ctx.fillRect(x + spacing - 4, 0, 2, H);
  }
  return toTexture(canvas);
}

/** Warm gradient used for the cove wash where wall meets ceiling. */
export function makeCoveTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 16;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, "rgba(255,228,192,0.95)");
  g.addColorStop(0.45, "rgba(255,228,192,0.30)");
  g.addColorStop(1, "rgba(255,214,205,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 16, 128);
  return toTexture(canvas);
}

/** Per-room floor finish: polished concrete with fine seams, oak planks in the long rooms. */
export function makeFloorPlanTexture(
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number },
  spaces: Array<{ id: string; min: [number, number]; max: [number, number] }>
) {
  const canvas = document.createElement("canvas");
  canvas.width = 2048;
  canvas.height = Math.max(
    512,
    Math.round((2048 * (bounds.maxZ - bounds.minZ)) / (bounds.maxX - bounds.minX))
  );
  const ctx = canvas.getContext("2d")!;
  const W = canvas.width;
  const H = canvas.height;
  const px = (x: number) => ((x - bounds.minX) / (bounds.maxX - bounds.minX)) * W;
  const pz = (z: number) => ((z - bounds.minZ) / (bounds.maxZ - bounds.minZ)) * H;
  const worldPx = px(1) - px(0);
  const worldPz = pz(1) - pz(0);

  ctx.fillStyle = "#c6bfb2";
  ctx.fillRect(0, 0, W, H);

  for (const s of spaces) {
    const x0 = px(s.min[0]);
    const x1 = px(s.max[0]);
    const z0 = pz(s.min[1]);
    const z1 = pz(s.max[1]);
    const w = x1 - x0;
    const d = z1 - z0;

    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, z0, w, d);
    ctx.clip();

    if (true) {
      // warm oak boards — used in every room, as in the reference gallery
      ctx.fillStyle = "#b29c7e";
      ctx.fillRect(x0, z0, w, d);
      const board = Math.max(3, 0.17 * worldPz);
      let row = 0;
      for (let y = z0; y < z1; y += board, row++) {
        ctx.fillStyle = row % 2 ? "rgba(255,240,215,0.045)" : "rgba(40,30,18,0.05)";
        ctx.fillRect(x0, y, w, board);
        ctx.strokeStyle = "rgba(58,42,26,0.18)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x0, y);
        ctx.lineTo(x1, y);
        ctx.stroke();
        const joint = 1.6 * worldPx + (row % 2) * 0.8 * worldPx;
        for (let x = x0 + joint; x < x1; x += 1.6 * worldPx) {
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x, y + board);
          ctx.stroke();
        }
        ctx.strokeStyle = "rgba(70,55,38,0.1)";
        for (let g = 0; g < 3; g++) {
          const gy = y + (board * (g + 1)) / 4;
          ctx.beginPath();
          ctx.moveTo(x0, gy);
          ctx.bezierCurveTo(x0 + w * 0.3, gy + 2, x0 + w * 0.6, gy - 2, x1, gy);
          ctx.stroke();
        }
      }
    } else {
      // pale polished concrete with large, faint tile seams
      ctx.fillStyle = "#d2ccbf";
      ctx.fillRect(x0, z0, w, d);
      const tile = 1.7 * worldPx;
      ctx.strokeStyle = "rgba(110,104,94,0.16)";
      ctx.lineWidth = 1.5;
      for (let x = x0; x <= x1; x += tile) {
        ctx.beginPath();
        ctx.moveTo(x, z0);
        ctx.lineTo(x, z1);
        ctx.stroke();
      }
      for (let y = z0; y <= z1; y += tile) {
        ctx.beginPath();
        ctx.moveTo(x0, y);
        ctx.lineTo(x1, y);
        ctx.stroke();
      }
      for (let i = 0; i < 1400; i++) {
        const rx = ((i * 9301 + 49297) % 233280) / 233280;
        const ry = ((i * 211 + 7919) % 104729) / 104729;
        ctx.fillStyle = i % 3 ? "rgba(255,255,255,0.09)" : "rgba(90,84,74,0.06)";
        ctx.fillRect(x0 + rx * w, z0 + ry * d, 1.5, 1.5);
      }
    }
    ctx.restore();
  }

  return toTexture(canvas);
}

/** Soft halo around a tall illuminated wall recess. */
export function makePanelGlowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createLinearGradient(0, 0, 128, 0);
  g.addColorStop(0, "rgba(255,255,255,0)");
  g.addColorStop(0.5, "rgba(255,255,255,1)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 256);
  const fade = ctx.createLinearGradient(0, 0, 0, 256);
  fade.addColorStop(0, "rgba(0,0,0,1)");
  fade.addColorStop(0.14, "rgba(0,0,0,0)");
  fade.addColorStop(0.86, "rgba(0,0,0,0)");
  fade.addColorStop(1, "rgba(0,0,0,1)");
  ctx.globalCompositeOperation = "destination-out";
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, 128, 256);
  return toTexture(canvas);
}
/** Large modular suspended-ceiling panels with fine, quiet seams. */
export function makeCeilingPanelTexture(width: number, depth: number) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = Math.max(256, Math.round((1024 * depth) / width));
  const ctx = canvas.getContext("2d")!;
  const W = canvas.width;
  const H = canvas.height;
  ctx.fillStyle = "#dcd5c6";
  ctx.fillRect(0, 0, W, H);

  const step = (3.4 / width) * W;
  ctx.lineWidth = 1.5;
  for (let x = step; x < W; x += step) {
    ctx.strokeStyle = "rgba(48,42,34,0.2)";
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,248,236,0.14)";
    ctx.beginPath();
    ctx.moveTo(x + 2, 0);
    ctx.lineTo(x + 2, H);
    ctx.stroke();
  }
  for (let y = step; y < H; y += step) {
    ctx.strokeStyle = "rgba(120,114,104,0.13)";
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.5)";
    ctx.beginPath();
    ctx.moveTo(0, y + 2);
    ctx.lineTo(W, y + 2);
    ctx.stroke();
  }
  return toTexture(canvas);
}

/** Seamless poured warm-greige micro-cement (#D8D4CB) — the unified floor. */
export function makeMicroCementTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#d8d4cb";
  ctx.fillRect(0, 0, 512, 512);
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 90; i++) {
    const x = rnd() * 512, y = rnd() * 512, r = 30 + rnd() * 110;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rnd() > 0.5 ? "rgba(196,188,172,0.10)" : "rgba(232,228,218,0.12)");
    g.addColorStop(1, "rgba(216,212,203,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  for (let i = 0; i < 2600; i++) {
    ctx.fillStyle = rnd() > 0.5 ? "rgba(255,252,244,0.10)" : "rgba(120,114,102,0.07)";
    ctx.fillRect(rnd() * 512, rnd() * 512, 1.6, 1.6);
  }
  ctx.strokeStyle = "rgba(150,142,128,0.16)";
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 7; i++) {
    ctx.beginPath();
    ctx.arc(rnd() * 512, rnd() * 512, 60 + rnd() * 130, rnd() * 3, rnd() * 3 + 1.2);
    ctx.stroke();
  }
  const tex = toTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** Pale white-washed oak planks for alcoves and display bays. */
export function makeOakTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#e6ddcb";
  ctx.fillRect(0, 0, 512, 512);
  const plankH = 64;
  let seed = 13;
  const rnd = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
  for (let row = 0; row < 512 / plankH; row++) {
    const y = row * plankH;
    ctx.fillStyle = row % 2 ? "rgba(214,198,172,0.35)" : "rgba(242,236,222,0.35)";
    ctx.fillRect(0, y, 512, plankH);
    ctx.strokeStyle = "rgba(150,132,108,0.10)";
    for (let gline = 0; gline < 4; gline++) {
      const gy = y + 10 + rnd() * (plankH - 20);
      ctx.beginPath(); ctx.moveTo(0, gy);
      ctx.bezierCurveTo(170, gy + 2, 340, gy - 2, 512, gy + 1);
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(120,105,84,0.45)";
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y); ctx.stroke();
    const joint = (row * 173) % 512;
    ctx.beginPath(); ctx.moveTo(joint, y); ctx.lineTo(joint, y + plankH); ctx.stroke();
    ctx.beginPath(); ctx.moveTo((joint + 256) % 512, y); ctx.lineTo((joint + 256) % 512, y + plankH); ctx.stroke();
  }
  const tex = toTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** Polished marble slabs (2x2 per tile) with wandering veins — dark or light variant. */
export function makeMarbleTexture(base: string, vein: string, accent: string) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  let seed = base.length * 977 + 41;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);
  // per-slab tone variation
  for (let qy = 0; qy < 2; qy++) {
    for (let qx = 0; qx < 2; qx++) {
      ctx.fillStyle = (qx + qy) % 2 ? "rgba(255,250,240,0.055)" : "rgba(0,0,0,0.07)";
      ctx.fillRect(qx * 256, qy * 256, 256, 256);
    }
  }
  // soft mineral mottling
  for (let i = 0; i < 70; i++) {
    const x = rnd() * 512, y = rnd() * 512, r = 40 + rnd() * 130;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rnd() > 0.5 ? vein : accent);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.globalAlpha = 0.05 + rnd() * 0.05;
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // wandering veins (cut at slab joints, as real book-matched slabs)
  for (let v = 0; v < 16; v++) {
    let x = rnd() * 512, y = rnd() * 512;
    let ang = rnd() * Math.PI * 2;
    ctx.strokeStyle = vein;
    ctx.globalAlpha = 0.16 + rnd() * 0.3;
    ctx.lineWidth = 0.8 + rnd() * 1.8;
    ctx.beginPath();
    ctx.moveTo(x, y);
    const steps = 6 + Math.floor(rnd() * 8);
    for (let s = 0; s < steps; s++) {
      ang += (rnd() - 0.5) * 0.9;
      x += Math.cos(ang) * (22 + rnd() * 38);
      y += Math.sin(ang) * (22 + rnd() * 38);
      ctx.lineTo(x, y);
    }
    ctx.stroke();
    if (rnd() > 0.5) {
      ctx.globalAlpha *= 0.55;
      ctx.lineWidth *= 0.55;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (rnd() - 0.5) * 90, y + (rnd() - 0.5) * 90);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
  // faint bronze flecks
  ctx.fillStyle = accent;
  for (let i = 0; i < 260; i++) {
    ctx.globalAlpha = 0.05 + rnd() * 0.12;
    ctx.fillRect(rnd() * 512, rnd() * 512, 1.6, 1.6);
  }
  ctx.globalAlpha = 1;
  // slab joints (tile edges + quadrant split)
  ctx.strokeStyle = "rgba(8,7,6,0.55)";
  ctx.lineWidth = 2.5;
  for (const p of [0, 256, 512]) {
    ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, 512); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(512, p); ctx.stroke();
  }
  ctx.strokeStyle = "rgba(255,255,255,0.07)";
  ctx.lineWidth = 1;
  for (const p of [2, 258]) {
    ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, 512); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(512, p); ctx.stroke();
  }
  const tex = toTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** Warm lime plaster: soft trowel mottling and fine grain for classical walls. */
export function makePlasterTexture(base: string) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  let seed = 29;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 130; i++) {
    const x = rnd() * 512, y = rnd() * 512, r = 30 + rnd() * 150;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rnd() > 0.5 ? "rgba(255,252,242,0.10)" : "rgba(122,110,92,0.08)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = "rgba(130,118,100,0.10)";
  ctx.lineWidth = 1.1;
  for (let i = 0; i < 9; i++) {
    ctx.beginPath();
    ctx.arc(rnd() * 512, rnd() * 512, 50 + rnd() * 130, rnd() * 3, rnd() * 3 + 1.1);
    ctx.stroke();
  }
  for (let i = 0; i < 3200; i++) {
    ctx.fillStyle = rnd() > 0.5 ? "rgba(255,253,246,0.09)" : "rgba(110,100,84,0.07)";
    ctx.fillRect(rnd() * 512, rnd() * 512, 1.5, 1.5);
  }
  const tex = toTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 2);
  return tex;
}
