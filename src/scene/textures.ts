import * as THREE from 'three';

export type FacadeTheme = 'upbeat' | 'tet';

function configureColorTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

function configureDataTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates the signature 3D diamond-lattice (diagrid) louver cladding
 * seen on both the front wings and rear VinPalace flanking wings.
 */
export function createDiagridTextures(maxAnisotropy: number) {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  // Dark recessed backing behind louvers
  ctx.fillStyle = '#1b2634';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#141414';
  bCtx.fillRect(0, 0, size, size);

  const cols = 8;
  const rows = 4;
  const cellW = size / cols;
  const cellH = size / rows;

  for (let r = -1; r <= rows; r++) {
    for (let c = -1; c <= cols; c++) {
      const cx = c * cellW + (r % 2 === 0 ? 0 : cellW * 0.5);
      const cy = r * cellH;

      // Left-lit facet of champagne metallic diamond fin
      ctx.beginPath();
      ctx.moveTo(cx, cy - cellH * 0.5);
      ctx.lineTo(cx + cellW * 0.46, cy);
      ctx.lineTo(cx, cy + cellH * 0.5);
      ctx.lineTo(cx - cellW * 0.08, cy);
      ctx.closePath();
      const gradL = ctx.createLinearGradient(cx - cellW * 0.2, cy, cx + cellW * 0.45, cy);
      gradL.addColorStop(0, '#f3ecdf');
      gradL.addColorStop(0.5, '#d9c8ae');
      gradL.addColorStop(1, '#98866c');
      ctx.fillStyle = gradL;
      ctx.fill();

      // Shadowed inner louver pocket
      ctx.beginPath();
      ctx.moveTo(cx, cy - cellH * 0.42);
      ctx.lineTo(cx - cellW * 0.42, cy);
      ctx.lineTo(cx, cy + cellH * 0.42);
      ctx.lineTo(cx - cellW * 0.08, cy);
      ctx.closePath();
      ctx.fillStyle = '#252d3a';
      ctx.fill();

      // Bump height for diamond ribs
      bCtx.beginPath();
      bCtx.moveTo(cx, cy - cellH * 0.5);
      bCtx.lineTo(cx + cellW * 0.48, cy);
      bCtx.lineTo(cx, cy + cellH * 0.5);
      bCtx.lineTo(cx - cellW * 0.48, cy);
      bCtx.closePath();
      bCtx.strokeStyle = '#ffffff';
      bCtx.lineWidth = 6;
      bCtx.stroke();
    }
  }

  return {
    map: configureColorTexture(colorCanvas, maxAnisotropy, 5, 1.2),
    bumpMap: configureDataTexture(bumpCanvas, maxAnisotropy, 5, 1.2),
  };
}

/**
 * Generates the embossed wavy aluminum cladding texture for the side anchor blocks.
 */
export function createWaveCladdingTextures(maxAnisotropy: number) {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  ctx.fillStyle = '#b9c0c9';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#606060';
  bCtx.fillRect(0, 0, size, size);

  // Subtle vertical panel joints
  ctx.strokeStyle = 'rgba(70, 80, 92, 0.25)';
  ctx.lineWidth = 2;
  for (let x = 0; x < size; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, size);
    ctx.stroke();
  }

  // Embossed chevron/wave scales seen on Image 7 & Image 10
  const cols = 10;
  const rows = 12;
  const cw = size / cols;
  const ch = size / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c * cw + (r % 2) * (cw * 0.5);
      const y = r * ch + ch * 0.5;
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(x - cw * 0.28, y - ch * 0.2);
      ctx.quadraticCurveTo(x, y + ch * 0.12, x + cw * 0.28, y - ch * 0.2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(65,75,88,0.45)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(x - cw * 0.28, y - ch * 0.14);
      ctx.quadraticCurveTo(x, y + ch * 0.18, x + cw * 0.28, y - ch * 0.14);
      ctx.stroke();

      bCtx.strokeStyle = '#e8e8e8';
      bCtx.lineWidth = 5;
      bCtx.beginPath();
      bCtx.moveTo(x - cw * 0.28, y - ch * 0.2);
      bCtx.quadraticCurveTo(x, y + ch * 0.12, x + cw * 0.28, y - ch * 0.2);
      bCtx.stroke();
    }
  }

  return {
    map: configureColorTexture(colorCanvas, maxAnisotropy, 3, 1.5),
    bumpMap: configureDataTexture(bumpCanvas, maxAnisotropy, 3, 1.5),
  };
}

/**
 * Generates the iconic curved teal-blue glass bow texture with mullions
 * and switchable graphic decals ("UPBEAT MALLIDAY / OCEAN CITY XIN CHAO" or "Happy New Year").
 */
export function createFrontBowGlassTexture(
  maxAnisotropy: number,
  theme: FacadeTheme
): THREE.CanvasTexture {
  const w = 1536;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Deep reflective ocean teal-blue curtain wall glass gradient
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#12546e');
  bg.addColorStop(0.45, '#0c3b52');
  bg.addColorStop(0.55, '#092e42');
  bg.addColorStop(1, '#072233');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle sky/cloud reflection sheen across upper glass
  const sheen = ctx.createLinearGradient(0, 0, w, h * 0.6);
  sheen.addColorStop(0, 'rgba(140, 210, 235, 0.16)');
  sheen.addColorStop(0.35, 'rgba(255, 255, 255, 0.24)');
  sheen.addColorStop(0.7, 'rgba(110, 190, 220, 0.10)');
  sheen.addColorStop(1, 'rgba(255, 255, 255, 0.18)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, w, h * 0.65);

  // Curtain-wall vertical & horizontal mullions
  ctx.strokeStyle = 'rgba(5, 20, 32, 0.72)';
  ctx.lineWidth = 3;
  const cols = 42;
  for (let i = 0; i <= cols; i++) {
    const x = (i / cols) * w;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  const rows = 8;
  for (let j = 0; j <= rows; j++) {
    const y = (j / rows) * h;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Interior warm shop glow behind lower glass bays
  const innerGlow = ctx.createRadialGradient(w * 0.5, h * 0.88, 20, w * 0.5, h * 0.88, w * 0.35);
  innerGlow.addColorStop(0, 'rgba(255, 215, 145, 0.28)');
  innerGlow.addColorStop(1, 'rgba(255, 215, 145, 0)');
  ctx.fillStyle = innerGlow;
  ctx.fillRect(0, h * 0.5, w, h * 0.5);

  if (theme === 'upbeat') {
    // Festive colorful "UPBEAT MALLIDAY" & "VINCOM MEGA MALL OCEAN CITY XIN CHAO" graphics (Image 2)
    // Pink ribbon swoosh left
    ctx.strokeStyle = '#f43f8e';
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.moveTo(140, 20);
    ctx.quadraticCurveTo(95, 210, 320, 290);
    ctx.stroke();

    // Left headline block: UPBEAT MALLIDAY
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 48px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('UPBEAT', 355, 145);
    ctx.fillStyle = '#86efac';
    ctx.font = 'bold 44px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('MALLIDAY', 355, 195);
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 20px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Vui không cần cớ', 355, 228);

    // Character & boombox stylized vector accents
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(575, 145, 36, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.fillRect(552, 182, 46, 55);
    ctx.fillStyle = '#ec4899';
    ctx.fillRect(685, 115, 74, 52);

    // Center-right Ocean City Xin Chao headline
    ctx.fillStyle = '#e0f2fe';
    ctx.font = 'bold 20px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('VINCOM MEGA MALL', 980, 112);
    ctx.fillStyle = '#a7f3d0';
    ctx.font = 'bold 52px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('OCEAN CITY', 965, 168);

    // Starburst "XIN CHÀO" badge on right
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.roundRect(1145, 92, 140, 88, 12);
    ctx.fill();
    ctx.fillStyle = '#dc2626';
    ctx.font = 'bold 30px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('XIN', 1215, 130);
    ctx.fillText('CHÀO', 1215, 164);

    ctx.fillStyle = '#fbbf24';
    ctx.font = '600 19px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Sống nghệ · Sắm đỉnh · Ăn đã · Chơi chất', 1020, 212);

    // Sunburst circle top right
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(1385, 95, 44, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Lunar New Year / Tet blossom theme (Images 1 & 4)
    const drawBlossom = (bx: number, by: number, radius: number, color: string) => {
      ctx.fillStyle = color;
      for (let k = 0; k < 5; k++) {
        const ang = (k / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(bx + Math.cos(ang) * radius * 0.55, by + Math.sin(ang) * radius * 0.55, radius * 0.42, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(bx, by, radius * 0.24, 0, Math.PI * 2);
      ctx.fill();
    };

    // Peach blossoms (hoa dao) on left & center
    const peachPts = [
      [250, 110, 26], [310, 165, 22], [390, 95, 28], [460, 180, 20],
      [540, 115, 24], [620, 220, 18], [420, 240, 22], [290, 235, 18],
    ];
    for (const [x, y, r] of peachPts) drawBlossom(x, y, r, '#f472b6');

    // Apricot blossoms (hoa mai) on right
    const maiPts = [
      [1040, 120, 25], [1120, 175, 22], [1190, 105, 28], [1260, 190, 20],
      [1310, 125, 24], [1160, 245, 20],
    ];
    for (const [x, y, r] of maiPts) drawBlossom(x, y, r, '#facc15');

    // Crimson "Happy New Year" banner lettering across center glass
    ctx.fillStyle = '#ef4444';
    ctx.font = 'bold 54px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Happy New Year', w * 0.5, 190);
    ctx.font = 'bold 34px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#fde047';
    ctx.fillText('CHÚC MỪNG NĂM MỚI', w * 0.5, 245);
  }

  return configureColorTexture(canvas, maxAnisotropy, 1, 1);
}

/**
 * Generates colorful 3-panel LED billboard texture (Images 7 & 10).
 */
export function createTriBillboardTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 768;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, w, h);

  // Panel 1: Warm gold / teal retail promo
  const g1 = ctx.createLinearGradient(0, 0, 256, 256);
  g1.addColorStop(0, '#0ea5e9');
  g1.addColorStop(1, '#0369a1');
  ctx.fillStyle = g1;
  ctx.fillRect(8, 8, 240, 240);
  ctx.fillStyle = '#fde047';
  ctx.fillRect(36, 128, 130, 42);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('GRAND OPEN', 44, 157);

  // Panel 2: Deep ocean blue Ocean City emblem
  const g2 = ctx.createLinearGradient(256, 0, 512, 256);
  g2.addColorStop(0, '#1d4ed8');
  g2.addColorStop(1, '#1e3a8a');
  ctx.fillStyle = g2;
  ctx.fillRect(264, 8, 240, 240);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('OCEAN', 384, 118);
  ctx.fillStyle = '#38bdf8';
  ctx.fillText('CITY', 384, 162);

  // Panel 3: Vibrant automotive / resort showcase
  const g3 = ctx.createLinearGradient(512, 0, 768, 256);
  g3.addColorStop(0, '#0f766e');
  g3.addColorStop(1, '#0284c7');
  ctx.fillStyle = g3;
  ctx.fillRect(520, 8, 240, 240);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 26px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('VINFAST', 640, 95);
  ctx.fillStyle = '#f43f5e';
  ctx.beginPath();
  ctx.roundRect(560, 128, 160, 62, 14);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('MEGA MALL', 640, 166);

  return configureColorTexture(canvas, maxAnisotropy, 1, 1);
}

/**
 * Generates the rainbow-striped pedestrian deck texture for the Red Wave Bridge.
 */
export function createRainbowDeckTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const palette = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#06b6d4', '#3b82f6', '#a855f7'];
  const stripeW = 28;
  for (let x = -h; x < w + h; x += stripeW) {
    const idx = Math.abs(Math.floor(x / stripeW)) % palette.length;
    ctx.fillStyle = palette[idx];
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + stripeW + 2, 0);
    ctx.lineTo(x + stripeW + 32, h);
    ctx.lineTo(x + 30, h);
    ctx.closePath();
    ctx.fill();
  }

  // Subtle side walkway borders
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(0, 0, w, 10);
  ctx.fillRect(0, h - 10, w, 10);

  return configureColorTexture(canvas, maxAnisotropy, 2, 1);
}

/**
 * Generates clean white/cream travertine plaza paving grid texture.
 */
export function createPlazaPavingTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#e5e2db';
  ctx.fillRect(0, 0, size, size);

  const tiles = 8;
  const step = size / tiles;
  for (let y = 0; y < tiles; y++) {
    for (let x = 0; x < tiles; x++) {
      const shade = 224 + ((x * 7 + y * 13) % 14);
      ctx.fillStyle = `rgb(${shade}, ${shade - 3}, ${shade - 9})`;
      ctx.fillRect(x * step + 1, y * step + 1, step - 2, step - 2);
    }
  }

  return configureColorTexture(canvas, maxAnisotropy, 18, 18);
}

/**
 * Generates multi-lane urban avenue asphalt texture with dashed lane dividers.
 */
export function createRoadAsphaltTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#3f4650';
  ctx.fillRect(0, 0, w, h);

  // Subtle asphalt grain
  for (let i = 0; i < 2400; i++) {
    const gx = (i * 73) % w;
    const gy = (i * 137) % h;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(gx, gy, 2, 2);
  }

  // Outer solid curbs
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(8, 0, 4, h);
  ctx.fillRect(w - 12, 0, 4, h);

  // Dashed lane lines (4 lanes)
  ctx.fillStyle = 'rgba(248, 250, 252, 0.72)';
  for (let y = 0; y < h; y += 64) {
    ctx.fillRect(w * 0.25 - 2, y + 8, 4, 34);
    ctx.fillRect(w * 0.5 - 2, y + 8, 4, 34);
    ctx.fillRect(w * 0.75 - 2, y + 8, 4, 34);
  }

  return configureColorTexture(canvas, maxAnisotropy, 1, 8);
}

/**
 * Generates standing-seam white architectural roof texture.
 */
export function createStandingSeamRoofTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#ebeff4';
  ctx.fillRect(0, 0, size, size);

  for (let x = 0; x < size; x += 16) {
    ctx.fillStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.fillRect(x, 0, 2, size);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.fillRect(x + 2, 0, 2, size);
  }

  return configureColorTexture(canvas, maxAnisotropy, 6, 4);
}

/**
 * Generates French Haussmann / Vinhomes Ocean Park townhouse facade texture.
 */
export function createShophouseFacadeTexture(
  maxAnisotropy: number,
  wallHex: string,
  accentHex = '#1e293b'
): THREE.CanvasTexture {
  const w = 256;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = wallHex;
  ctx.fillRect(0, 0, w, h);

  // Horizontal cornice bands
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.fillRect(0, 128, w, 8);
  ctx.fillRect(0, 256, w, 8);
  ctx.fillRect(0, 384, w, 10);

  // Upper 3 floors arched/tall windows
  const floors = [40, 165, 285];
  for (const fy of floors) {
    for (let c = 0; c < 3; c++) {
      const wx = 26 + c * 78;
      ctx.fillStyle = accentHex;
      ctx.beginPath();
      ctx.roundRect(wx, fy, 46, 74, [16, 16, 2, 2]);
      ctx.fill();

      // Glass tint
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.roundRect(wx + 4, fy + 4, 38, 66, [12, 12, 0, 0]);
      ctx.fill();
    }
  }

  // Ground floor storefront colonnade
  for (let c = 0; c < 3; c++) {
    const wx = 22 + c * 78;
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.roundRect(wx, 408, 54, 104, [20, 20, 0, 0]);
    ctx.fill();
    ctx.fillStyle = '#fcd34d';
    ctx.globalAlpha = 0.28;
    ctx.fillRect(wx + 6, 422, 42, 86);
    ctx.globalAlpha = 1;
  }

  return configureColorTexture(canvas, maxAnisotropy, 1, 1);
}

/**
 * Generates golden VinPalace / red Vincom Mega Mall signage banner texture.
 */
export function createSignageBannerTexture(
  maxAnisotropy: number,
  text: string,
  textColor: string,
  bgColor = 'rgba(0,0,0,0)'
): THREE.CanvasTexture {
  const w = 1024;
  const h = 192;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  if (bgColor !== 'rgba(0,0,0,0)') {
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, w, h);
  } else {
    ctx.clearRect(0, 0, w, h);
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 88px "Plus Jakarta Sans", sans-serif';

  // Crisp subtle drop shadow / depth edge
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillText(text, w / 2 + 3, h / 2 + 4);

  ctx.fillStyle = textColor;
  ctx.fillText(text, w / 2, h / 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates the signature dark-green Cat Linh Metro entrance canopy signboard:
 * #145A3B background, #0B3C29 border trim, #F2C94C yellow geometric emblem,
 * crisp white "METRO" + "CỬA XUỐNG · ENTRANCE".
 */
export function createMetroEntranceSignTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 1280;
  const h = 280;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Primary dark green field (#145A3B)
  ctx.fillStyle = '#145A3B';
  ctx.fillRect(0, 0, w, h);

  // Outer light trim hairline
  ctx.strokeStyle = '#d1fae5';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, w - 16, h - 16);

  // Inner dark emerald frame (#0B3C29)
  ctx.strokeStyle = '#0B3C29';
  ctx.lineWidth = 10;
  ctx.strokeRect(20, 20, w - 40, h - 40);

  // Yellow geometric Metro emblem on left (#F2C94C)
  const cx = 148;
  const cy = h * 0.5;
  ctx.fillStyle = '#F2C94C';
  ctx.beginPath();
  ctx.moveTo(cx - 58, cy + 48);
  ctx.lineTo(cx - 58, cy - 34);
  ctx.lineTo(cx - 26, cy - 58);
  ctx.lineTo(cx, cy - 12);
  ctx.lineTo(cx + 26, cy - 58);
  ctx.lineTo(cx + 58, cy - 34);
  ctx.lineTo(cx + 58, cy + 48);
  ctx.lineTo(cx + 30, cy + 48);
  ctx.lineTo(cx + 30, cy - 12);
  ctx.lineTo(cx, cy + 32);
  ctx.lineTo(cx - 30, cy - 12);
  ctx.lineTo(cx - 30, cy + 48);
  ctx.closePath();
  ctx.fill();

  // Geometric wing bar under emblem
  ctx.fillRect(cx - 64, cy + 56, 128, 12);

  // Large crisp white "METRO"
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = '800 96px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('METRO', 265, 108);

  // Accent yellow line + Vietnamese/English subtitle
  ctx.fillStyle = '#F2C94C';
  ctx.fillRect(268, 166, 92, 6);

  ctx.fillStyle = '#ecfdf5';
  ctx.font = '700 40px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('CỬA XUỐNG · ENTRANCE', 268, 212);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates deep-blue bilingual station wayfinding signage ("SẢNH VÉ · TICKET HALL", etc.).
 */
export function createMetroStationSignTexture(
  maxAnisotropy: number,
  primaryText: string,
  secondaryText?: string
): THREE.CanvasTexture {
  const w = 1024;
  const h = 224;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0c356a';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#93c5fd';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, w - 16, h - 16);

  // Emerald green line-1 accent bar on left
  ctx.fillStyle = '#22c55e';
  ctx.fillRect(24, 28, 18, h - 56);

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (secondaryText) {
    ctx.font = '800 54px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(primaryText, w * 0.5 + 10, 88);
    ctx.fillStyle = '#fde047';
    ctx.font = '700 32px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(secondaryText, w * 0.5 + 10, 158);
  } else {
    ctx.font = '800 58px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(primaryText, w * 0.5 + 10, h * 0.5);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates horizontally layered warm beige/grey stone cladding for the Metro headhouse kiosk.
 */
export function createHeadhouseStoneTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#cfc7ba';
  ctx.fillRect(0, 0, size, size);

  const courses = 8;
  const courseH = size / courses;
  const tones = ['#d7d0c3', '#c8bfb0', '#dfd9ce', '#bfb6a7'];

  for (let r = 0; r < courses; r++) {
    ctx.fillStyle = tones[r % tones.length];
    ctx.fillRect(0, r * courseH + 2, size, courseH - 6);

    // Subtle horizontal stone panel groove
    ctx.fillStyle = '#78716c';
    ctx.fillRect(0, (r + 1) * courseH - 4, size, 4);

    // Staggered vertical stone joints
    ctx.fillStyle = 'rgba(87, 83, 78, 0.35)';
    const offset = (r % 2) * 128;
    for (let x = offset; x < size; x += 256) {
      ctx.fillRect(x, r * courseH + 2, 3, courseH - 6);
    }
  }

  return configureColorTexture(canvas, maxAnisotropy, 1.5, 1);
}

/**
 * Generates Cat Linh green-and-silver Metro train car side livery texture.
 */
export function createMetroTrainTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Brushed light silver-white body
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(0, 0, w, h);

  // Dark slate roof trim
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 0, w, 24);

  // Signature Cat Linh emerald-green horizontal stripe
  ctx.fillStyle = '#15803d';
  ctx.fillRect(0, 152, w, 34);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 186, w, 6);

  // Lower dark skirt
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 212, w, 44);

  // Dark window band with 4 pairs of sliding doors & passenger windows
  for (let i = 0; i < 4; i++) {
    const bx = 40 + i * 246;
    // Passenger windows
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(bx, 58, 96, 76, 8);
    ctx.fill();
    ctx.fillStyle = 'rgba(254, 243, 199, 0.25)';
    ctx.fillRect(bx + 8, 66, 80, 60);

    // Double sliding doors
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(bx + 116, 48, 86, 158);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 4;
    ctx.strokeRect(bx + 116, 48, 86, 158);
    ctx.beginPath();
    ctx.moveTo(bx + 159, 48);
    ctx.lineTo(bx + 159, 206);
    ctx.stroke();

    // Door glass
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(bx + 124, 62, 26, 72);
    ctx.fillRect(bx + 168, 62, 26, 72);
  }

  return configureColorTexture(canvas, maxAnisotropy, 1, 1);
}

