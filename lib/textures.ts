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

  ctx.fillStyle = "#d5d3cd";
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
      g.addColorStop(0, "#ffffff");
      g.addColorStop(1, "#f3f1ec");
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
  g.addColorStop(0, "rgba(255,214,205,0.9)");
  g.addColorStop(0.45, "rgba(255,214,205,0.28)");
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
  ctx.fillStyle = "#8f867a";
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