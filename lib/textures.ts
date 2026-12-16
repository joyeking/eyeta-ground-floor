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

/** Near-black polished marble slabs with pale veins and fine joints (hall + promenade floors). */
export function makeDarkMarbleTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  let seed = 23;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  ctx.fillStyle = "#13171c";
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 80; i++) {
    const x = rnd() * 512, y = rnd() * 512, r = 24 + rnd() * 120;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rnd() > 0.5 ? "rgba(64,80,98,0.11)" : "rgba(4,6,8,0.16)");
    g.addColorStop(1, "rgba(19,23,28,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  for (let i = 0; i < 16; i++) {
    ctx.strokeStyle = `rgba(150,170,190,${0.05 + rnd() * 0.08})`;
    ctx.lineWidth = 0.6 + rnd() * 1.1;
    ctx.beginPath();
    let x = rnd() * 512, y = rnd() * 512;
    ctx.moveTo(x, y);
    for (let k = 0; k < 5; k++) {
      const nx = x + (rnd() - 0.35) * 96, ny = y + (rnd() - 0.35) * 96;
      ctx.quadraticCurveTo(x + (rnd() - 0.5) * 44, y + (rnd() - 0.5) * 44, nx, ny);
      x = nx; y = ny;
    }
    ctx.stroke();
  }
  // 2 x 2 large slabs per tile.
  for (const p of [0, 256, 512]) {
    ctx.strokeStyle = "rgba(0,0,0,0.6)";
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, 512); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(512, p); ctx.stroke();
    ctx.strokeStyle = "rgba(126,144,162,0.10)";
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(p + 3, 0); ctx.lineTo(p + 3, 512); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, p + 3); ctx.lineTo(512, p + 3); ctx.stroke();
  }
  const tex = toTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** Pale warm stone slabs for the grand hall floor (large format, fine joints, soft veining). */
export function makeStoneSlabTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  let seed = 41;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  ctx.fillStyle = "#cdc5b3";
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 90; i++) {
    const x = rnd() * 512, y = rnd() * 512, r = 26 + rnd() * 110;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rnd() > 0.5 ? "rgba(222,215,200,0.16)" : "rgba(170,160,140,0.13)");
    g.addColorStop(1, "rgba(205,197,179,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  for (let i = 0; i < 10; i++) {
    ctx.strokeStyle = `rgba(140,130,112,${0.06 + rnd() * 0.06})`;
    ctx.lineWidth = 0.8 + rnd() * 1.1;
    ctx.beginPath();
    let x = rnd() * 512, y = rnd() * 512;
    ctx.moveTo(x, y);
    for (let k = 0; k < 5; k++) {
      const nx = x + (rnd() - 0.4) * 110, ny = y + (rnd() - 0.5) * 80;
      ctx.quadraticCurveTo(x + (rnd() - 0.5) * 50, y + (rnd() - 0.5) * 50, nx, ny);
      x = nx; y = ny;
    }
    ctx.stroke();
  }
  for (const p of [0, 256, 512]) {
    ctx.strokeStyle = "rgba(120,112,96,0.34)";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, 512); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(512, p); ctx.stroke();
  }
  const tex = toTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** Warm cream limestone for the gallery hall walls (subtle mottling + faint ashlar courses). */
export function makeLimestoneTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  let seed = 59;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  ctx.fillStyle = "#d6cbb7";
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 100; i++) {
    const x = rnd() * 512, y = rnd() * 512, r = 20 + rnd() * 110;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rnd() > 0.5 ? "rgba(228,220,204,0.16)" : "rgba(176,164,144,0.12)");
    g.addColorStop(1, "rgba(214,203,183,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  for (let i = 0; i < 1800; i++) {
    ctx.fillStyle = rnd() > 0.5 ? "rgba(255,250,238,0.10)" : "rgba(140,128,108,0.07)";
    ctx.fillRect(rnd() * 512, rnd() * 512, 1.6, 1.6);
  }
  ctx.strokeStyle = "rgba(150,138,118,0.16)";
  ctx.lineWidth = 1.2;
  for (let row = 1; row < 4; row++) {
    const y = row * 128;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y); ctx.stroke();
    const off = row % 2 ? 128 : 0;
    for (let x = off; x <= 512; x += 256) {
      ctx.beginPath(); ctx.moveTo(x, y - 128); ctx.lineTo(x, y); ctx.stroke();
    }
  }
  const tex = toTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** Dark walnut herringbone parquet for the ballroom floor — clearly different from pale stone columns. */
export function makeHerringboneParquetTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1024;
  const ctx = canvas.getContext("2d")!;
  let seed = 71;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  ctx.fillStyle = "#54432f";
  ctx.fillRect(0, 0, 1024, 1024);
  const plankW = 48;
  const plankH = 12;
  const colors = ["#6b563f", "#634e39", "#5c4733", "#705a42", "#55412f"];
  for (let y = -plankH * 2; y < 1024 + plankH * 2; y += plankH) {
    for (let x = -plankW * 2; x < 1024 + plankW * 2; x += plankW) {
      const row = Math.round(y / plankH);
      const col = Math.round(x / plankW);
      const even = (row + col) % 2 === 0;
      ctx.save();
      ctx.translate(x + plankW / 2, y + plankH / 2);
      ctx.rotate(even ? -Math.PI / 4 : Math.PI / 4);
      ctx.fillStyle = colors[Math.floor(rnd() * colors.length)];
      ctx.fillRect(-plankW / 2, -plankH / 2, plankW - 1, plankH - 1);
      ctx.strokeStyle = "rgba(48,36,24,0.42)";
      ctx.lineWidth = 1;
      ctx.strokeRect(-plankW / 2, -plankH / 2, plankW - 1, plankH - 1);
      // subtle grain
      ctx.strokeStyle = "rgba(132,104,74,0.18)";
      for (let g = 0; g < 3; g++) {
        const gy = -plankH / 2 + 2 + rnd() * (plankH - 4);
        ctx.beginPath();
        ctx.moveTo(-plankW / 2 + 2, gy);
        ctx.quadraticCurveTo(0, gy + (rnd() - 0.5) * 2, plankW / 2 - 2, gy);
        ctx.stroke();
      }
      ctx.restore();
    }
  }
  const tex = toTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** Dark polished hall floor with a cream-stone inlaid border and central runner. */
export function makeHallInlaidMarbleTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1024;
  const ctx = canvas.getContext("2d")!;
  let seed = 83;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  ctx.fillStyle = "#14181d";
  ctx.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 110; i++) {
    const x = rnd() * 1024, y = rnd() * 1024, r = 30 + rnd() * 160;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rnd() > 0.5 ? "rgba(56,72,92,0.11)" : "rgba(4,6,8,0.18)");
    g.addColorStop(1, "rgba(20,24,29,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  for (let i = 0; i < 22; i++) {
    ctx.strokeStyle = `rgba(150,170,190,${0.04 + rnd() * 0.07})`;
    ctx.lineWidth = 0.6 + rnd() * 1.2;
    ctx.beginPath();
    let x = rnd() * 1024, y = rnd() * 1024;
    ctx.moveTo(x, y);
    for (let k = 0; k < 6; k++) {
      const nx = x + (rnd() - 0.35) * 180, ny = y + (rnd() - 0.35) * 180;
      ctx.quadraticCurveTo(x + (rnd() - 0.5) * 80, y + (rnd() - 0.5) * 80, nx, ny);
      x = nx; y = ny;
    }
    ctx.stroke();
  }
  // cream inlaid runner along Z (vertical in texture), plus border strips
  ctx.fillStyle = "rgba(205,192,168,0.55)";
  ctx.fillRect(420, 0, 184, 1024);
  ctx.strokeStyle = "rgba(205,192,168,0.85)";
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(40, 0); ctx.lineTo(40, 1024); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(984, 0); ctx.lineTo(984, 1024); ctx.stroke();
  ctx.strokeStyle = "rgba(205,192,168,0.45)";
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(70, 0); ctx.lineTo(70, 1024); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(954, 0); ctx.lineTo(954, 1024); ctx.stroke();
  // slab joints
  for (const p of [0, 256, 512, 768, 1024]) {
    ctx.strokeStyle = "rgba(0,0,0,0.55)";
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, 1024); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(1024, p); ctx.stroke();
  }
  const tex = toTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/* ================================================================== */
/* BALLROOM (Grand Entrance Hall) textures                             */
/* ================================================================== */

function toLinear(canvas: HTMLCanvasElement) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

/** Warm cream limestone (no joints) for columns, moldings and trims. Seamless 512. */
export function makeBallroomLimestoneTexture() {
  const S = 512;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = S;
  const ctx = canvas.getContext("2d")!;
  const rnd = seeded(101);
  ctx.fillStyle = "#e3d9c5";
  ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 70; i++) {
    const x = rnd() * S, y = rnd() * S, r = 30 + rnd() * 120;
    const warm = rnd() > 0.5;
    for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
      const g = ctx.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
      g.addColorStop(0, warm ? "rgba(240,232,214,0.20)" : "rgba(186,171,146,0.14)");
      g.addColorStop(1, "rgba(227,217,197,0)");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x + ox, y + oy, r, 0, Math.PI * 2); ctx.fill();
    }
  }
  for (let i = 0; i < 14; i++) {
    const x0 = rnd() * S, y0 = rnd() * S;
    ctx.strokeStyle = rnd() > 0.4 ? "rgba(168,152,128,0.16)" : "rgba(250,244,230,0.20)";
    ctx.lineWidth = 0.7 + rnd() * 1.2;
    for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
      let x = x0 + ox, y = y0 + oy;
      if (x < -40 || x > S + 40 || y < -40 || y > S + 40) continue;
      ctx.beginPath(); ctx.moveTo(x, y);
      for (let k = 0; k < 4; k++) {
        const nx = x + (rnd() - 0.35) * 60, ny = y + (rnd() - 0.5) * 38;
        ctx.quadraticCurveTo(x + (rnd() - 0.5) * 26, y + (rnd() - 0.5) * 26, nx, ny);
        x = nx; y = ny;
      }
      ctx.stroke();
    }
  }
  for (let i = 0; i < 1300; i++) {
    ctx.fillStyle = rnd() > 0.55 ? "rgba(255,250,236,0.14)" : "rgba(132,118,96,0.10)";
    ctx.fillRect(rnd() * S, rnd() * S, 1.2 + rnd(), 1.2 + rnd());
  }
  const tex = toTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** Matching bump map for the limestone (fine pores + veins). */
export function makeBallroomLimestoneBump() {
  const S = 512;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = S;
  const ctx = canvas.getContext("2d")!;
  const rnd = seeded(77);
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 55; i++) {
    const x = rnd() * S, y = rnd() * S, r = 24 + rnd() * 90;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rnd() > 0.5 ? "rgba(170,170,170,0.18)" : "rgba(96,96,96,0.18)");
    g.addColorStop(1, "rgba(128,128,128,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  for (let i = 0; i < 10; i++) {
    ctx.strokeStyle = "rgba(190,190,190,0.25)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    let x = rnd() * S, y = rnd() * S;
    ctx.moveTo(x, y);
    for (let k = 0; k < 4; k++) { const nx = x + (rnd() - 0.4) * 70, ny = y + (rnd() - 0.5) * 50; ctx.quadraticCurveTo(x + (rnd() - 0.5) * 30, y + (rnd() - 0.5) * 30, nx, ny); x = nx; y = ny; }
    ctx.stroke();
  }
  for (let i = 0; i < 2400; i++) {
    ctx.fillStyle = rnd() > 0.5 ? "rgba(190,190,190,0.16)" : "rgba(70,70,70,0.16)";
    ctx.fillRect(rnd() * S, rnd() * S, 1.5, 1.5);
  }
  const tex = toLinear(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** Limestone ashlar wall (4 courses per tile, staggered vertical joints, AO at joints). */
export function makeBallroomAshlarTexture() {
  const S = 512;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = S;
  const ctx = canvas.getContext("2d")!;
  const rnd = seeded(211);
  ctx.fillStyle = "#e0d5c0";
  ctx.fillRect(0, 0, S, S);
  const courses = 4;
  const ch = S / courses;
  for (let r = 0; r < courses; r++) {
    const y = r * ch;
    const off = (r % 2) * (S / 4);
    const cuts = [off % S, (off + S / 2) % S].sort((a, b) => a - b);
    const bounds = [0, ...cuts, S];
    for (let b = 0; b < bounds.length - 1; b++) {
      const x0 = bounds[b], x1 = bounds[b + 1];
      if (x1 - x0 < 4) continue;
      ctx.fillStyle = rnd() > 0.5 ? "rgba(255,248,232,0.10)" : "rgba(120,105,84,0.06)";
      ctx.fillRect(x0, y, x1 - x0, ch);
    }
    for (let i = 0; i < 8; i++) {
      const x = rnd() * S, yy = y + rnd() * ch, rr = 16 + rnd() * 60;
      const g = ctx.createRadialGradient(x, yy, 0, x, yy, rr);
      g.addColorStop(0, rnd() > 0.5 ? "rgba(244,237,222,0.16)" : "rgba(174,160,136,0.12)");
      g.addColorStop(1, "rgba(224,213,192,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, yy, rr, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = "rgba(112,98,78,0.42)";
    ctx.fillRect(0, y, S, 2.4);
    ctx.fillStyle = "rgba(255,250,240,0.30)";
    ctx.fillRect(0, y + 2.4, S, 1.4);
    for (const cxp of cuts) {
      ctx.fillStyle = "rgba(112,98,78,0.36)";
      ctx.fillRect(cxp - 1, y, 2.4, ch);
      ctx.fillStyle = "rgba(255,250,240,0.24)";
      ctx.fillRect(cxp + 1.4, y, 1.2, ch);
    }
  }
  for (let i = 0; i < 10; i++) {
    ctx.strokeStyle = "rgba(166,150,124,0.15)";
    ctx.lineWidth = 0.8 + rnd() * 0.9;
    ctx.beginPath();
    let x = rnd() * S, y = rnd() * S;
    ctx.moveTo(x, y);
    for (let k = 0; k < 4; k++) { const nx = x + (rnd() - 0.35) * 64, ny = y + (rnd() - 0.5) * 34; ctx.quadraticCurveTo(x + (rnd() - 0.5) * 26, y + (rnd() - 0.5) * 22, nx, ny); x = nx; y = ny; }
    ctx.stroke();
  }
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = rnd() > 0.55 ? "rgba(255,250,238,0.12)" : "rgba(130,116,94,0.09)";
    ctx.fillRect(rnd() * S, rnd() * S, 1.3, 1.3);
  }
  const tex = toTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** Matte slate-blue/charcoal plaster for the niche interiors and the end walls. Seamless 512. */
export function makeSlatePlasterTexture() {
  const S = 512;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = S;
  const ctx = canvas.getContext("2d")!;
  const rnd = seeded(313);
  ctx.fillStyle = "#3b4b5c";
  ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 150; i++) {
    const x = rnd() * S, y = rnd() * S, r = 18 + rnd() * 62;
    for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
      if (x + ox < -150 || x + ox > S + 150 || y + oy < -150 || y + oy > S + 150) continue;
      const g = ctx.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
      const light = rnd() > 0.5;
      g.addColorStop(0, light ? "rgba(92,112,134,0.055)" : "rgba(24,34,46,0.07)");
      g.addColorStop(1, "rgba(59,75,92,0)");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x + ox, y + oy, r, 0, Math.PI * 2); ctx.fill();
    }
  }
  for (let i = 0; i < 160; i++) {
    const x = rnd() * S, y = rnd() * S, len = 20 + rnd() * 90, a = rnd() * Math.PI;
    ctx.strokeStyle = rnd() > 0.5 ? "rgba(120,140,160,0.03)" : "rgba(18,26,36,0.035)";
    ctx.lineWidth = 1 + rnd() * 2;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); ctx.stroke();
  }
  for (let i = 0; i < 1500; i++) {
    ctx.fillStyle = rnd() > 0.5 ? "rgba(150,170,190,0.03)" : "rgba(12,18,26,0.035)";
    ctx.fillRect(rnd() * S, rnd() * S, 1.5, 1.5);
  }
  const tex = toTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/**
 * Rich medium-dark brown oak herringbone parquet, seamless 1024 tile.
 * H brick [i,i+4]x[j,j+1], V brick [i+4,i+5]x[j,j+4] for every (i,j) with
 * i+j = 0 (mod 8), mapped by (x,y) = ((u-v)k, (u+v)k), k = 64 -> periods
 * 256 x 512 px. One tile is intended to cover 1.2 m x 1.2 m of floor.
 */
export function makeBallroomHerringboneTexture() {
  const T = 1024;
  const k = 64;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = T;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#2a1c12";
  ctx.fillRect(0, 0, T, T);
  const palette = ["#6d4f35", "#61462f", "#78573a", "#674a32", "#5b412b", "#7e5d3f", "#725238", "#553c28", "#6a4d34", "#835f3f"];
  ctx.setTransform(k, k, -k, k, 0, 0);
  const drawPlank = (u: number, v: number, w: number, h: number, horizontal: boolean, key: number) => {
    const pick = ((key * 2654435761) >>> 0) % palette.length;
    const base = palette[pick];
    const gap = 0.055;
    const x = u + gap, y = v + gap, ww = w - gap * 2, hh = h - gap * 2;
    const g = horizontal ? ctx.createLinearGradient(0, y, 0, y + hh) : ctx.createLinearGradient(x, 0, x + ww, 0);
    g.addColorStop(0, "rgba(255,226,180,0.20)");
    g.addColorStop(0.28, "rgba(255,226,180,0.05)");
    g.addColorStop(0.72, "rgba(22,12,4,0.06)");
    g.addColorStop(1, "rgba(22,12,4,0.30)");
    ctx.fillStyle = base;
    ctx.fillRect(x, y, ww, hh);
    ctx.fillStyle = g;
    ctx.fillRect(x, y, ww, hh);
    const n = seeded(17 + key * 13);
    ctx.strokeStyle = "rgba(40,25,12,0.20)";
    ctx.lineWidth = 0.03;
    for (let i = 0; i < 5; i++) {
      const t = (i + 0.5 + (n() - 0.5) * 0.5) / 5;
      ctx.beginPath();
      if (horizontal) {
        const yy = y + hh * t;
        ctx.moveTo(x + 0.12, yy);
        ctx.bezierCurveTo(x + ww * 0.33, yy + (n() - 0.5) * 0.09, x + ww * 0.66, yy + (n() - 0.5) * 0.09, x + ww - 0.12, yy);
      } else {
        const xx = x + ww * t;
        ctx.moveTo(xx, y + 0.12);
        ctx.bezierCurveTo(xx + (n() - 0.5) * 0.09, y + hh * 0.33, xx + (n() - 0.5) * 0.09, y + hh * 0.66, xx, y + hh - 0.12);
      }
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(255,235,200,0.14)";
    ctx.lineWidth = 0.035;
    ctx.strokeRect(x + 0.03, y + 0.03, ww - 0.06, hh - 0.06);
  };
  for (let n = -10; n <= 26; n++) {
    const sum = 8 * n;
    for (let j = -24; j <= 40; j++) {
      const i = sum - j;
      drawPlank(i, j, 4, 1, true, n * 131 + j * 17 + 5);
      drawPlank(i + 4, j, 1, 4, false, n * 197 + j * 29 + 11);
    }
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const tex = toTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  return tex;
}

/** Greek-key / meander frieze strip: seamless horizontally, cream carved relief. */
export function makeMeanderTexture() {
  const W = 512, H = 128;
  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#e2d7c2";
  ctx.fillRect(0, 0, W, H);
  const bead = (y: number) => {
    ctx.fillStyle = "rgba(255,248,234,0.55)";
    ctx.fillRect(0, y, W, 6);
    ctx.fillStyle = "rgba(120,104,82,0.35)";
    ctx.fillRect(0, y + 6, W, 3);
  };
  bead(4); bead(H - 12);
  const y0 = 28, bh = 72, unit = 64;
  for (let rep = 0; rep < 2; rep++) {
    const ox = rep * 256;
    const drawKey = (color: string, lw: number, dx: number, dy: number) => {
      ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineCap = "square"; ctx.lineJoin = "miter";
      for (let c = 0; c < 4; c++) {
        const x = ox + c * unit + dx, y = y0 + dy;
        const s = unit / 4;
        ctx.beginPath();
        ctx.moveTo(x, y + bh);
        ctx.lineTo(x + 4 * s, y + bh);
        ctx.lineTo(x + 4 * s, y + 1 * s);
        ctx.lineTo(x + 1 * s, y + 1 * s);
        ctx.lineTo(x + 1 * s, y + 3 * s);
        ctx.lineTo(x + 3 * s, y + 3 * s);
        ctx.lineTo(x + 3 * s, y + 2 * s);
        ctx.lineTo(x + 2 * s, y + 2 * s);
        ctx.stroke();
      }
    };
    drawKey("rgba(112,96,74,0.62)", 10, 2, 2);
    drawKey("rgba(255,250,238,0.85)", 10, -1, -1);
    drawKey("#d3c6ad", 8, 0, 0);
    drawKey("rgba(96,82,62,0.30)", 2, 0, 0);
  }
  const tex = toTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** Dark blue paneled wainscot (one niche back wall width, 3 raised panels + rails). */
export function makeWainscotTexture() {
  const W = 1024, H = 384;
  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#22313e";
  ctx.fillRect(0, 0, W, H);
  const rail = (y: number, h: number) => {
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, "#3a5065"); g.addColorStop(0.35, "#2c4052"); g.addColorStop(1, "#1a2733");
    ctx.fillStyle = g; ctx.fillRect(0, y, W, h);
  };
  rail(0, 34); rail(40, 12); rail(H - 44, 44);
  ctx.fillStyle = "rgba(6,12,18,0.65)"; ctx.fillRect(0, 34, W, 6);
  ctx.fillStyle = "rgba(6,12,18,0.55)"; ctx.fillRect(0, 52, W, 5);
  const n = 3, pad = 26, gap = 22;
  const pw = (W - pad * 2 - gap * (n - 1)) / n;
  const py = 82, ph = H - 44 - 16 - py;
  for (let i = 0; i < n; i++) {
    const x = pad + i * (pw + gap);
    ctx.fillStyle = "rgba(7,13,20,0.55)";
    ctx.fillRect(x - 8, py - 8, pw + 16, ph + 16);
    const g = ctx.createLinearGradient(x, py, x, py + ph);
    g.addColorStop(0, "#324959"); g.addColorStop(0.5, "#2a3e4f"); g.addColorStop(1, "#213341");
    ctx.fillStyle = g;
    ctx.fillRect(x, py, pw, ph);
    ctx.fillStyle = "rgba(128,156,180,0.35)";
    ctx.fillRect(x, py, pw, 5); ctx.fillRect(x, py, 5, ph);
    ctx.fillStyle = "rgba(5,10,16,0.55)";
    ctx.fillRect(x, py + ph - 6, pw, 6); ctx.fillRect(x + pw - 6, py, 6, ph);
    ctx.strokeStyle = "rgba(10,18,26,0.65)"; ctx.lineWidth = 5;
    ctx.strokeRect(x + 22, py + 22, pw - 44, ph - 44);
    ctx.strokeStyle = "rgba(110,138,164,0.28)"; ctx.lineWidth = 2;
    ctx.strokeRect(x + 27, py + 27, pw - 54, ph - 54);
  }
  const rnd = seeded(87);
  for (let i = 0; i < 30; i++) {
    ctx.strokeStyle = rnd() > 0.5 ? "rgba(120,150,180,0.05)" : "rgba(0,0,0,0.08)";
    ctx.lineWidth = 1 + rnd() * 2;
    const yy = rnd() * H;
    ctx.beginPath(); ctx.moveTo(0, yy); ctx.lineTo(W, yy + (rnd() - 0.5) * 14); ctx.stroke();
  }
  return toTexture(canvas);
}

/** Dark green-black marble with pale veins — niche baseboard trim. */
export function makeGreenMarbleTexture() {
  const S = 512;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = S;
  const ctx = canvas.getContext("2d")!;
  const rnd = seeded(419);
  ctx.fillStyle = "#111c18";
  ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 50; i++) {
    const x = rnd() * S, y = rnd() * S, r = 20 + rnd() * 100;
    for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
      if (x + ox < -120 || x + ox > S + 120 || y + oy < -120 || y + oy > S + 120) continue;
      const g = ctx.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
      g.addColorStop(0, rnd() > 0.5 ? "rgba(38,68,52,0.35)" : "rgba(4,10,8,0.4)");
      g.addColorStop(1, "rgba(17,28,24,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x + ox, y + oy, r, 0, Math.PI * 2); ctx.fill();
    }
  }
  for (let i = 0; i < 16; i++) {
    ctx.strokeStyle = rnd() > 0.4 ? "rgba(168,192,176,0.34)" : "rgba(110,150,126,0.22)";
    ctx.lineWidth = 0.6 + rnd() * 1.6;
    const kx = rnd() * S, ky = rnd() * S;
    for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
      if (kx + ox < -60 || kx + ox > S + 60 || ky + oy < -60 || ky + oy > S + 60) continue;
      let x = kx + ox, y = ky + oy;
      ctx.beginPath(); ctx.moveTo(x, y);
      for (let k = 0; k < 5; k++) { const nx = x + (rnd() - 0.35) * 56, ny = y + (rnd() - 0.4) * 44; ctx.quadraticCurveTo(x + (rnd() - 0.5) * 24, y + (rnd() - 0.5) * 24, nx, ny); x = nx; y = ny; }
      ctx.stroke();
    }
  }
  const tex = toTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** Dark brown tufted leather for bench cushions (repeat along the bench length). */
export function makeTuftedLeatherTexture() {
  const W = 512, H = 256;
  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  const rnd = seeded(523);
  ctx.fillStyle = "#3a2518";
  ctx.fillRect(0, 0, W, H);
  const cols = 4, rows = 2;
  const cw = W / cols, ch = H / rows;
  for (let r = -1; r <= rows; r++) {
    for (let c = -1; c <= cols; c++) {
      const cx = c * cw + (r % 2 ? cw / 2 : 0) + cw / 2;
      const cy = r * ch + ch / 2;
      const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, cw * 0.7);
      g.addColorStop(0, "rgba(118,82,54,0.65)");
      g.addColorStop(0.45, "rgba(84,55,34,0.35)");
      g.addColorStop(0.85, "rgba(28,16,9,0.35)");
      g.addColorStop(1, "rgba(10,6,3,0.55)");
      ctx.fillStyle = g;
      ctx.fillRect(cx - cw, cy - ch, cw * 2, ch * 2);
    }
  }
  ctx.strokeStyle = "rgba(16,9,5,0.5)";
  ctx.lineWidth = 2;
  for (let r = 0; r <= rows * 2; r++) {
    const y0 = (r * ch) / 2;
    ctx.beginPath(); ctx.moveTo(0, y0);
    for (let x = 0; x <= W; x += 32) ctx.lineTo(x, y0 + ((x / 32) % 2 ? 10 : -10));
    ctx.stroke();
  }
  for (let i = 0; i < 500; i++) {
    ctx.fillStyle = rnd() > 0.5 ? "rgba(140,100,68,0.08)" : "rgba(10,6,3,0.10)";
    ctx.fillRect(rnd() * W, rnd() * H, 2, 1.4);
  }
  const tex = toTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** Small white museum wall label (title / artist / collection). */
export function makeLabelTexture(title: string, artist: string) {
  const W = 256, H = 180;
  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#f3efe6";
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "rgba(120,112,98,0.35)"; ctx.lineWidth = 3;
  ctx.strokeRect(4, 4, W - 8, H - 8);
  ctx.fillStyle = "#26231f";
  ctx.textAlign = "center";
  ctx.font = "600 17px Georgia, 'Times New Roman', serif";
  const words = title.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    if ((line + " " + w).trim().length > 17) { lines.push(line.trim()); line = w; } else line += " " + w;
  }
  if (line.trim()) lines.push(line.trim());
  lines.slice(0, 2).forEach((l, i) => ctx.fillText(l, W / 2, 44 + i * 22));
  ctx.fillStyle = "#4a443c";
  ctx.font = "italic 14px Georgia, 'Times New Roman', serif";
  ctx.fillText(artist, W / 2, 106);
  ctx.fillStyle = "#777064";
  ctx.font = "11px Arial, sans-serif";
  ctx.fillText("EYETA COLLECTION", W / 2, 136);
  ctx.fillText("ADDIS ABABA", W / 2, 152);
  return toTexture(canvas);
}

/** Painted plaster finish for the barrel vault: soft daylight modelling, outer plain panels, coffer shadows. */
export function makeVaultTexture(
  coffers: Array<{ x: number; z: number; s: number }>,
  skylights: Array<{ x: number; z: number; w: number; d: number }>,
  oculus: { x: number; z: number; r: number }
) {
  const W = 2048, H = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  const px = (x: number) => ((x - 0.12) / 29.76) * W;
  const py = (z: number) => ((z - 4) / 12) * H;
  const mx = W / 29.76;
  const mz = H / 12;
  const rnd = seeded(631);
  const g0 = ctx.createLinearGradient(0, 0, 0, H);
  g0.addColorStop(0, "#d6cab2");
  g0.addColorStop(0.14, "#e5dac2");
  g0.addColorStop(0.5, "#f0e7d3");
  g0.addColorStop(0.86, "#e5dac2");
  g0.addColorStop(1, "#d6cab2");
  ctx.fillStyle = g0;
  ctx.fillRect(0, 0, W, H);
  const glowAt = (x: number, z: number, rx: number, rz: number, a: number) => {
    const cx = px(x), cy = py(z);
    ctx.save(); ctx.translate(cx, cy); ctx.scale(rx * mx, rz * mz);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, "rgba(255,250,236," + a + ")");
    g.addColorStop(1, "rgba(255,250,236,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 1, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  };
  for (const s of skylights) glowAt(s.x, s.z, 4.2, 5.2, 0.45);
  glowAt(oculus.x, oculus.z, 3.6, 4.2, 0.4);
  for (let i = 0; i < 220; i++) {
    const x = rnd() * W, y = rnd() * H, r = 30 + rnd() * 110;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rnd() > 0.5 ? "rgba(255,250,238,0.08)" : "rgba(160,142,112,0.06)");
    g.addColorStop(1, "rgba(233,223,202,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  for (const zLine of [5.2, 14.8]) {
    const y = py(zLine);
    ctx.strokeStyle = "rgba(132,116,92,0.42)"; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    ctx.strokeStyle = "rgba(255,250,238,0.55)"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, y + 5); ctx.lineTo(W, y + 5); ctx.stroke();
  }
  for (const xr of [6, 12, 18, 24]) {
    const x = px(xr);
    ctx.fillStyle = "rgba(110,94,72,0.22)"; ctx.fillRect(x - 26, 0, 52, H);
  }
  for (const c of coffers) {
    const cx = px(c.x), cy = py(c.z);
    const hw = (c.s * 0.5) * mx, hh = (c.s * 0.5) * mz;
    const grd = ctx.createLinearGradient(cx - hw, cy - hh, cx + hw, cy + hh);
    grd.addColorStop(0, "rgba(90,76,58,0.50)");
    grd.addColorStop(0.5, "rgba(180,164,138,0.25)");
    grd.addColorStop(1, "rgba(255,248,232,0.65)");
    ctx.strokeStyle = grd; ctx.lineWidth = 9;
    ctx.strokeRect(cx - hw, cy - hh, hw * 2, hh * 2);
    ctx.strokeStyle = "rgba(255,250,238,0.55)"; ctx.lineWidth = 4;
    ctx.strokeRect(cx - hw + 7, cy - hh + 7, hw * 2 - 14, hh * 2 - 14);
    ctx.fillStyle = "rgba(120,102,78,0.16)";
    ctx.fillRect(cx - hw + 12, cy - hh + 12, hw * 2 - 24, hh * 2 - 24);
    ctx.fillStyle = "rgba(255,250,236,0.22)";
    ctx.fillRect(cx - hw + 12, cy + hh - 26, hw * 2 - 24, 14);
  }
  const panel = (x0: number, x1: number, z0: number, z1: number) => {
    const a = px(x0), b = px(x1), c = py(z0), d = py(z1);
    ctx.strokeStyle = "rgba(120,104,82,0.32)"; ctx.lineWidth = 4;
    ctx.strokeRect(a, c, b - a, d - c);
    ctx.strokeStyle = "rgba(255,250,238,0.42)"; ctx.lineWidth = 2.5;
    ctx.strokeRect(a + 4, c + 4, b - a - 8, d - c - 8);
  };
  panel(1.0, 5.6, 5.5, 14.5);
  panel(24.4, 29.0, 5.5, 14.5);
  panel(6.45, 11.55, 5.4, 14.6);
  panel(18.45, 23.55, 5.4, 14.6);
  panel(12.45, 17.55, 5.4, 14.6);
  const aoS = ctx.createLinearGradient(0, 0, 0, 70);
  aoS.addColorStop(0, "rgba(86,72,56,0.34)"); aoS.addColorStop(1, "rgba(86,72,56,0)");
  ctx.fillStyle = aoS; ctx.fillRect(0, 0, W, 70);
  const aoN = ctx.createLinearGradient(0, H, 0, H - 70);
  aoN.addColorStop(0, "rgba(86,72,56,0.34)"); aoN.addColorStop(1, "rgba(86,72,56,0)");
  ctx.fillStyle = aoN; ctx.fillRect(0, H - 70, W, 70);
  const aoW = ctx.createLinearGradient(0, 0, 110, 0);
  aoW.addColorStop(0, "rgba(74,62,48,0.4)"); aoW.addColorStop(1, "rgba(74,62,48,0)");
  ctx.fillStyle = aoW; ctx.fillRect(0, 0, 110, H);
  const aoE = ctx.createLinearGradient(W, 0, W - 110, 0);
  aoE.addColorStop(0, "rgba(74,62,48,0.4)"); aoE.addColorStop(1, "rgba(74,62,48,0)");
  ctx.fillStyle = aoE; ctx.fillRect(W - 110, 0, 110, H);
  for (let i = 0; i < 3500; i++) {
    ctx.fillStyle = rnd() > 0.5 ? "rgba(255,252,242,0.07)" : "rgba(120,104,82,0.05)";
    ctx.fillRect(rnd() * W, rnd() * H, 2, 2);
  }
  const tex = toTexture(canvas);
  tex.anisotropy = 8;
  return tex;
}

/** Luminous rectangular skylight: grid of bright panes with pale glazing bars. */
export function makeRectSkylightTexture() {
  const W = 384, H = 448;
  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  const cols = 4, rows = 5;
  const bar = 14;
  const cw = W / cols, ch = H / rows;
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#ffffff"); g.addColorStop(0.45, "#fdfaf0"); g.addColorStop(1, "#f3ecdc");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c * cw + bar / 2, y = r * ch + bar / 2, w = cw - bar, h = ch - bar;
      const pg = ctx.createRadialGradient(x + w / 2, y + h * 0.42, 2, x + w / 2, y + h / 2, Math.max(w, h) * 0.7);
      pg.addColorStop(0, "rgba(255,255,255,1)");
      pg.addColorStop(0.7, "rgba(250,248,240,0.9)");
      pg.addColorStop(1, "rgba(226,230,232,0.85)");
      ctx.fillStyle = pg;
      ctx.fillRect(x, y, w, h);
    }
  }
  for (let c = 0; c <= cols; c++) {
    const x = c * cw;
    ctx.fillStyle = "#b9b4a6"; ctx.fillRect(x - bar / 2, 0, bar, H);
    ctx.fillStyle = "rgba(255,255,255,0.75)"; ctx.fillRect(x - bar / 2 + 2, 0, 3, H);
  }
  for (let r = 0; r <= rows; r++) {
    const y = r * ch;
    ctx.fillStyle = "#b9b4a6"; ctx.fillRect(0, y - bar / 2, W, bar);
    ctx.fillStyle = "rgba(255,255,255,0.75)"; ctx.fillRect(0, y - bar / 2 + 2, W, 3);
  }
  ctx.strokeStyle = "#a8a292"; ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, W - 14, H - 14);
  return toTexture(canvas);
}

/** Luminous circular oculus with radial mullions and two rings. */
export function makeOculusTexture() {
  const S = 512;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = S;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#c9c3b4";
  ctx.fillRect(0, 0, S, S);
  const cx = S / 2, cy = S / 2, R = S / 2 - 14;
  const g = ctx.createRadialGradient(cx, cy, 10, cx, cy, R);
  g.addColorStop(0, "#ffffff"); g.addColorStop(0.55, "#fbf8ee"); g.addColorStop(0.85, "#eef0ee"); g.addColorStop(1, "#dfe3e4");
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#b7b2a4";
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + Math.PI / 12;
    ctx.lineWidth = i % 2 === 0 ? 13 : 8;
    ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * R * 0.36, cy + Math.sin(a) * R * 0.36);
    ctx.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); ctx.stroke();
  }
  ctx.strokeStyle = "#b3aea0";
  ctx.lineWidth = 16; ctx.beginPath(); ctx.arc(cx, cy, R * 0.36, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(cx, cy, R * 0.72, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = "#9c9686"; ctx.lineWidth = 22;
  ctx.beginPath(); ctx.arc(cx, cy, R - 4, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = "rgba(255,252,242,0.85)"; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(cx, cy, R - 38, 0, Math.PI * 2); ctx.stroke();
  return toTexture(canvas);
}
