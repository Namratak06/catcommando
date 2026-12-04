import {COSTUMES, getConfig, THEME, WEAPONS} from './constants';
import {
  CostumeId,
  DefeatPopSim,
  EnemySim,
  FloatingTextSim,
  LaserBeamSim,
  LightningArc,
  ParticleSim,
  PickupSim,
  PlayerSim,
  ProjectileSim,
  PropSim,
  ScorchMark,
  ShockwaveRing,
  TelegraphZone,
  WeaponId,
} from './gameTypes';
import {
  drawGroundedShadow,
  drawMaskedRegion,
  getCostumeMaskEffect,
  getPlayerWeaponWorldPoints,
  getSheetActionAlphaBounds,
  getSpriteAlphaBounds,
  HERO_VISUAL_SCALE,
  SpriteOverlayEffect,
} from './spritePolish';
import {SpriteRenderer} from './SpriteRenderer';
import {drawAsset} from './utils/helper';

export interface CityDistrictCache {
  tileSize: number;
  cols: number;
  rows: number;
  tiles: HTMLCanvasElement[];
  hasAsphaltTexture: boolean;
}

/**
 * Builds a unified 2200x2200 hand-painted Abandoned City District cached into
 * four 1100x1100 quadrant offscreen canvases (safe under mobile 2048px GPU texture limits)
 * for blazing 60 FPS rendering with rich urban structure and crisp combat readability.
 */
export function createAbandonedCityDistrict(
  arenaSize = 2200,
  asphaltImg?: HTMLImageElement | null,
): CityDistrictCache {
  const tileSize = Math.round(arenaSize / 2);
  const cols = 2;
  const rows = 2;
  const tiles: HTMLCanvasElement[] = [];
  const hasAsphaltTexture = Boolean(
    asphaltImg && asphaltImg.complete && asphaltImg.naturalWidth > 0,
  );

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const c = document.createElement('canvas');
      c.width = tileSize;
      c.height = tileSize;
      const ctx = c.getContext('2d');
      if (ctx) {
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.save();
        ctx.translate(-col * tileSize, -row * tileSize);
        paintUnifiedCityDistrict(
          ctx,
          arenaSize,
          hasAsphaltTexture ? asphaltImg! : null,
        );
        ctx.restore();
      }
      tiles.push(c);
    }
  }

  return {tileSize, cols, rows, tiles, hasAsphaltTexture};
}

function paintUnifiedCityDistrict(
  ctx: CanvasRenderingContext2D,
  arenaSize: number,
  asphaltImg: HTMLImageElement | null,
): void {
  const mid = arenaSize / 2; // 1100
  const blvdW = 360;
  const blvdStart = mid - blvdW / 2; // 920
  const blvdEnd = mid + blvdW / 2; // 1280
  const outerRoadPad = 104;
  const blockOuter = 248;
  const blockInner = blvdStart - 22; // 898
  const blockSize = blockInner - blockOuter; // 650

  // 1. Base seamless semi-realistic cracked asphalt ground texture
  if (asphaltImg) {
    const texSize = 550;
    for (let ty = 0; ty < arenaSize; ty += texSize) {
      for (let tx = 0; tx < arenaSize; tx += texSize) {
        ctx.drawImage(asphaltImg, tx, ty, texSize, texSize);
      }
    }
    // Cool twilight-slate unifying tint so warm amber lights & combat actors pop
    ctx.fillStyle = 'rgba(18, 26, 42, 0.36)';
    ctx.fillRect(0, 0, arenaSize, arenaSize);
  } else {
    ctx.fillStyle = THEME.colors.asphaltDark;
    ctx.fillRect(0, 0, arenaSize, arenaSize);
  }

  // 2. Darker worn roadway surfaces (Grand 4-way Boulevards + Outer Ring Avenue)
  ctx.fillStyle = 'rgba(18, 24, 34, 0.34)';
  ctx.fillRect(blvdStart, 0, blvdW, arenaSize);
  ctx.fillRect(0, blvdStart, arenaSize, blvdW);
  ctx.fillRect(
    outerRoadPad,
    outerRoadPad,
    arenaSize - outerRoadPad * 2,
    blockOuter - outerRoadPad,
  );
  ctx.fillRect(
    outerRoadPad,
    arenaSize - blockOuter,
    arenaSize - outerRoadPad * 2,
    blockOuter - outerRoadPad,
  );
  ctx.fillRect(
    outerRoadPad,
    outerRoadPad,
    blockOuter - outerRoadPad,
    arenaSize - outerRoadPad * 2,
  );
  ctx.fillRect(
    arenaSize - blockOuter,
    outerRoadPad,
    blockOuter - outerRoadPad,
    arenaSize - outerRoadPad * 2,
  );

  // Subtle dual tire-track wear along boulevards
  ctx.strokeStyle = 'rgba(12, 16, 24, 0.22)';
  ctx.lineWidth = 18;
  for (const offset of [-102, -62, 62, 102]) {
    ctx.beginPath();
    ctx.moveTo(mid + offset, outerRoadPad);
    ctx.lineTo(mid + offset, arenaSize - outerRoadPad);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(outerRoadPad, mid + offset);
    ctx.lineTo(arenaSize - outerRoadPad, mid + offset);
    ctx.stroke();
  }

  // 2b. Subtle roadside oil sheen & curb gravel streaks
  ctx.save();
  const oilPools: Array<[number, number, number, number, number]> = [
    [blvdStart + 42, 460, 44, 18, 0.14],
    [blvdEnd - 46, 1620, 52, 20, -0.18],
    [590, blvdEnd - 44, 48, 17, 0.08],
    [1640, blvdStart + 40, 46, 19, -0.12],
  ];
  for (const [ox, oy, orx, ory, orot] of oilPools) {
    ctx.save();
    ctx.translate(ox, oy);
    ctx.rotate(orot);
    const oGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, orx);
    oGrad.addColorStop(0, 'rgba(10, 14, 24, 0.45)');
    oGrad.addColorStop(0.55, 'rgba(34, 52, 74, 0.24)');
    oGrad.addColorStop(0.8, 'rgba(72, 46, 84, 0.14)');
    oGrad.addColorStop(1, 'rgba(10, 14, 24, 0)');
    ctx.fillStyle = oGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, orx, ory, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // 3. Four Raised City Block Sidewalks & Courtyard Plazas (with Curb AO, Mortar Grid & Debris)
  const drawCityBlock = (bx: number, by: number, bw: number, bh: number) => {
    const r = 24;
    // Soft ambient occlusion halo bleeding onto adjacent asphalt curb gutter
    ctx.save();
    ctx.strokeStyle = 'rgba(6, 10, 18, 0.34)';
    ctx.lineWidth = 24;
    roundRectPath(ctx, bx + 2, by + 3, bw, bh, r + 4);
    ctx.stroke();
    ctx.restore();

    // Directional twilight-cast curb drop shadow
    ctx.fillStyle = 'rgba(6, 9, 17, 0.56)';
    roundRectPath(ctx, bx + 9, by + 12, bw, bh, r);
    ctx.fill();

    // Raised concrete sidewalk base
    ctx.save();
    roundRectPath(ctx, bx, by, bw, bh, r);
    ctx.clip();

    ctx.fillStyle = '#485467';
    ctx.fillRect(bx, by, bw, bh);

    // Subtle per-slab concrete tone variation + mortar lines
    const step = 65;
    for (let ty = 0; ty * step < bh; ty++) {
      for (let tx = 0; tx * step < bw; tx++) {
        const hash = Math.sin((bx + tx * 37 + (by + ty * 53)) * 12.9898) * 43758.5453;
        const frac = hash - Math.floor(hash);
        ctx.fillStyle =
          frac > 0.65
            ? 'rgba(210, 224, 240, 0.06)'
            : frac < 0.32
              ? 'rgba(14, 20, 32, 0.09)'
              : 'rgba(120, 138, 160, 0.03)';
        ctx.fillRect(bx + tx * step, by + ty * step, step, step);
      }
    }

    // Blend subtle hand-painted stone texture onto the concrete sidewalk
    if (asphaltImg) {
      ctx.globalAlpha = 0.25;
      ctx.drawImage(asphaltImg, bx, by, bw, bh);
      ctx.globalAlpha = 1;
    }

    // Subtle cool-sky top-left bevel wash on sidewalk slab
    const slabGrad = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
    slabGrad.addColorStop(0, 'rgba(218, 232, 250, 0.11)');
    slabGrad.addColorStop(0.55, 'rgba(255, 255, 255, 0)');
    slabGrad.addColorStop(1, 'rgba(11, 16, 28, 0.26)');
    ctx.fillStyle = slabGrad;
    ctx.fillRect(bx, by, bw, bh);

    // Sidewalk concrete mortar seams (dark groove + subtle top highlight)
    ctx.lineWidth = 2;
    for (let gx = bx + step; gx < bx + bw; gx += step) {
      ctx.strokeStyle = 'rgba(15, 21, 32, 0.45)';
      ctx.beginPath();
      ctx.moveTo(gx, by);
      ctx.lineTo(gx, by + bh);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(186, 204, 226, 0.1)';
      ctx.beginPath();
      ctx.moveTo(gx + 1.5, by);
      ctx.lineTo(gx + 1.5, by + bh);
      ctx.stroke();
    }
    for (let gy = by + step; gy < by + bh; gy += step) {
      ctx.strokeStyle = 'rgba(15, 21, 32, 0.45)';
      ctx.beginPath();
      ctx.moveTo(bx, gy);
      ctx.lineTo(bx + bw, gy);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(186, 204, 226, 0.1)';
      ctx.beginPath();
      ctx.moveTo(bx, gy + 1.5);
      ctx.lineTo(bx + bw, gy + 1.5);
      ctx.stroke();
    }

    // Inner recessed stone courtyard deck
    const inset = 68;
    const cw = bw - inset * 2;
    const ch = bh - inset * 2;
    ctx.fillStyle = '#364152';
    roundRectPath(ctx, bx + inset, by + inset, cw, ch, 14);
    ctx.fill();
    ctx.strokeStyle = '#5E6E85';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Inner courtyard stone trim
    ctx.strokeStyle = 'rgba(255, 214, 150, 0.08)';
    ctx.lineWidth = 2;
    roundRectPath(ctx, bx + inset + 12, by + inset + 12, cw - 24, ch - 24, 8);
    ctx.stroke();

    // Sprouting green grass & weed tufts along cracked curb & mortar joints
    const weedSpots = [
      [bx + 24, by + 26, 9],
      [bx + bw - 32, by + 30, 8],
      [bx + 34, by + bh - 24, 10],
      [bx + bw - 26, by + bh - 32, 9],
      [bx + bw * 0.5, by + 18, 7],
      [bx + 20, by + bh * 0.52, 8],
      [bx + bw - 22, by + bh * 0.44, 7],
      [bx + step * 2, by + step, 6],
      [bx + bw - step * 2, by + bh - step, 6],
    ];
    for (const [mx, my, mr] of weedSpots) {
      ctx.fillStyle = 'rgba(10, 20, 14, 0.45)';
      ctx.beginPath();
      ctx.ellipse(mx + 2, my + 2, mr * 1.1, mr * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2B5B3B';
      ctx.beginPath();
      ctx.arc(mx, my, mr, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4A8C54';
      ctx.beginPath();
      ctx.arc(mx - 1.5, my - 1.5, mr * 0.65, 0, Math.PI * 2);
      ctx.fill();
      // Tiny grass blades fanning out
      ctx.strokeStyle = '#7DC36A';
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      for (let b = -1; b <= 1; b++) {
        ctx.beginPath();
        ctx.moveTo(mx, my);
        ctx.lineTo(mx + b * (mr * 0.9), my - mr * 0.95);
        ctx.stroke();
      }
    }

    // Scattered non-blocking urban debris (broken brick fragments & weathered flyers)
    const brickDebris: Array<[number, number, number]> = [
      [bx + 46, by + 84, 0.4],
      [bx + bw - 56, by + 112, -0.3],
      [bx + 96, by + bh - 44, 0.8],
      [bx + bw - 74, by + bh - 58, -0.6],
    ];
    for (const [dx, dy, drot] of brickDebris) {
      ctx.save();
      ctx.translate(dx, dy);
      ctx.rotate(drot);
      ctx.fillStyle = 'rgba(8, 11, 18, 0.4)';
      ctx.fillRect(-5, -2, 12, 7);
      ctx.fillStyle = '#924B38';
      ctx.fillRect(-6, -3.5, 11, 6);
      ctx.fillStyle = '#B8654E';
      ctx.fillRect(-6, -3.5, 11, 2);
      ctx.restore();
    }

    const flyers: Array<[number, number, number]> = [
      [bx + 124, by + 38, 0.32],
      [bx + bw - 134, by + bh - 34, -0.48],
      [bx + 36, by + bh * 0.68, 0.72],
    ];
    for (const [fx, fy, frot] of flyers) {
      ctx.save();
      ctx.translate(fx, fy);
      ctx.rotate(frot);
      ctx.fillStyle = 'rgba(10, 14, 22, 0.3)';
      ctx.fillRect(-6, -4, 15, 11);
      ctx.fillStyle = '#C9C4B4';
      ctx.fillRect(-7, -5, 14, 10);
      ctx.fillStyle = 'rgba(65, 74, 88, 0.45)';
      ctx.fillRect(-5, -3, 8, 1.5);
      ctx.fillRect(-5, 0, 10, 1.2);
      ctx.fillRect(-5, 2.5, 6, 1.2);
      ctx.restore();
    }

    ctx.restore();

    // Crisp beveled outer curb stone border with segmented curb joints
    ctx.save();
    roundRectPath(ctx, bx, by, bw, bh, r);
    ctx.strokeStyle = '#6D7D94';
    ctx.lineWidth = 6.5;
    ctx.stroke();
    roundRectPath(ctx, bx + 4, by + 4, bw - 8, bh - 8, Math.max(4, r - 4));
    ctx.strokeStyle = 'rgba(14, 20, 30, 0.56)';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.restore();
  };

  drawCityBlock(blockOuter, blockOuter, blockSize, blockSize);
  drawCityBlock(blvdEnd + 22, blockOuter, blockSize, blockSize);
  drawCityBlock(blockOuter, blvdEnd + 22, blockSize, blockSize);
  drawCityBlock(blvdEnd + 22, blvdEnd + 22, blockSize, blockSize);

  // 4. Road Markings: Damaged/Peeling Yellow Lane Markings & Worn Stop Bars
  ctx.save();
  const dashLen = 46;
  const dashGap = 38;
  const drawDashedSegment = (
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    thick: number,
  ) => {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 1) return;
    const nx = dx / len;
    const ny = dy / len;
    ctx.save();
    ctx.strokeStyle = 'rgba(228, 178, 72, 0.56)';
    ctx.lineWidth = thick;
    ctx.setLineDash([dashLen, dashGap]);
    ctx.beginPath();
    ctx.moveTo(x1 + nx * 12, y1 + ny * 12);
    ctx.lineTo(x2 - nx * 12, y2 - ny * 12);
    ctx.stroke();

    // Subtle weathered chipping / peeling asphalt patches over yellow paint
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(28, 36, 50, 0.62)';
    const steps = Math.floor(len / 92);
    for (let i = 1; i < steps; i++) {
      const dist = i * 92 + ((i * 19) % 24);
      const px = x1 + nx * dist;
      const py = y1 + ny * dist;
      ctx.beginPath();
      ctx.ellipse(px, py, thick * 0.72, thick * 0.45, i * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };

  drawDashedSegment(mid, outerRoadPad + 140, mid, mid - 335, 9);
  drawDashedSegment(mid, mid + 335, mid, arenaSize - outerRoadPad - 140, 9);
  drawDashedSegment(outerRoadPad + 140, mid, mid - 335, mid, 9);
  drawDashedSegment(mid + 335, mid, arenaSize - outerRoadPad - 140, mid, 9);

  const ringMid = (outerRoadPad + blockOuter) / 2;
  drawDashedSegment(blockOuter + 40, ringMid, blvdStart - 40, ringMid, 6);
  drawDashedSegment(
    blvdEnd + 40,
    ringMid,
    arenaSize - blockOuter - 40,
    ringMid,
    6,
  );
  drawDashedSegment(
    blockOuter + 40,
    arenaSize - ringMid,
    blvdStart - 40,
    arenaSize - ringMid,
    6,
  );
  drawDashedSegment(
    blvdEnd + 40,
    arenaSize - ringMid,
    arenaSize - blockOuter - 40,
    arenaSize - ringMid,
    6,
  );
  drawDashedSegment(ringMid, blockOuter + 40, ringMid, blvdStart - 40, 6);
  drawDashedSegment(
    ringMid,
    blvdEnd + 40,
    ringMid,
    arenaSize - blockOuter - 40,
    6,
  );
  drawDashedSegment(
    arenaSize - ringMid,
    blockOuter + 40,
    arenaSize - ringMid,
    blvdStart - 40,
    6,
  );
  drawDashedSegment(
    arenaSize - ringMid,
    blvdEnd + 40,
    arenaSize - ringMid,
    arenaSize - blockOuter - 40,
    6,
  );

  ctx.fillStyle = 'rgba(226, 232, 240, 0.24)';
  ctx.fillRect(blvdStart + 18, mid - 332, blvdW - 36, 8);
  ctx.fillRect(blvdStart + 18, mid + 324, blvdW - 36, 8);
  ctx.fillRect(mid - 332, blvdStart + 18, 8, blvdW - 36);
  ctx.fillRect(mid + 324, blvdStart + 18, 8, blvdW - 36);
  ctx.restore();

  // 5. Faded Worn Zebra Crosswalks (with tire-scuff wear breaks)
  ctx.save();
  const drawCrosswalkH = (cx: number, y: number, w: number, h: number) => {
    const count = 7;
    const stripeW = 24;
    const gap = (w - count * stripeW) / (count - 1);
    for (let i = 0; i < count; i++) {
      const sx = cx - w / 2 + i * (stripeW + gap);
      ctx.fillStyle = i % 3 === 1 ? 'rgba(220, 228, 240, 0.22)' : 'rgba(232, 238, 248, 0.30)';
      ctx.fillRect(sx, y - h / 2, stripeW, h);
      // Tire-wear scuff chipping across crosswalk stripe
      ctx.fillStyle = 'rgba(25, 33, 47, 0.45)';
      ctx.fillRect(sx + 4, y - h * 0.14 + (i % 2) * 8, stripeW - 7, 5);
    }
  };
  const drawCrosswalkV = (x: number, cy: number, w: number, h: number) => {
    const count = 7;
    const stripeH = 24;
    const gap = (h - count * stripeH) / (count - 1);
    for (let i = 0; i < count; i++) {
      const sy = cy - h / 2 + i * (stripeH + gap);
      ctx.fillStyle = i % 3 === 1 ? 'rgba(220, 228, 240, 0.22)' : 'rgba(232, 238, 248, 0.30)';
      ctx.fillRect(x - w / 2, sy, w, stripeH);
      ctx.fillStyle = 'rgba(25, 33, 47, 0.45)';
      ctx.fillRect(x - w * 0.14 + (i % 2) * 8, sy + 4, 5, stripeH - 7);
    }
  };
  drawCrosswalkH(mid, mid - 290, 310, 48);
  drawCrosswalkH(mid, mid + 290, 310, 48);
  drawCrosswalkV(mid - 290, mid, 48, 310);
  drawCrosswalkV(mid + 290, mid, 48, 310);

  drawCrosswalkH(mid, blockOuter + 28, 300, 40);
  drawCrosswalkH(mid, arenaSize - blockOuter - 28, 300, 40);
  drawCrosswalkV(blockOuter + 28, mid, 40, 300);
  drawCrosswalkV(arenaSize - blockOuter - 28, mid, 40, 300);
  ctx.restore();

  // 6. Redesigned Central Civic Roundabout with Layered Stone Paving, Raised Curb AO & Monument Planter Core
  ctx.save();
  const plazaR = 232;

  // Outer ambient occlusion ring grounding the roundabout into the surrounding asphalt
  const aoGrad = ctx.createRadialGradient(mid, mid, plazaR - 6, mid, mid, plazaR + 28);
  aoGrad.addColorStop(0, 'rgba(6, 10, 18, 0.56)');
  aoGrad.addColorStop(0.55, 'rgba(6, 10, 18, 0.22)');
  aoGrad.addColorStop(1, 'rgba(6, 10, 18, 0)');
  ctx.fillStyle = aoGrad;
  ctx.beginPath();
  ctx.arc(mid, mid, plazaR + 28, 0, Math.PI * 2);
  ctx.fill();

  // Directional drop-shadow for dimensional raised curb
  ctx.fillStyle = 'rgba(6, 9, 17, 0.52)';
  ctx.beginPath();
  ctx.arc(mid + 9, mid + 11, plazaR + 2, 0, Math.PI * 2);
  ctx.fill();

  // Raised dimensional circular stone curb border (segmented granite blocks)
  ctx.fillStyle = '#66758C';
  ctx.beginPath();
  ctx.arc(mid, mid, plazaR, 0, Math.PI * 2);
  ctx.fill();

  // Sunlit top-left curb highlight & shaded bottom-right rim
  ctx.strokeStyle = 'rgba(226, 236, 250, 0.32)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(mid, mid, plazaR - 2, Math.PI * 0.82, Math.PI * 1.82);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(10, 15, 25, 0.55)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(mid, mid, plazaR - 2, -Math.PI * 0.18, Math.PI * 0.82);
  ctx.stroke();

  // Segmented curb block joints around outer stone rim
  ctx.strokeStyle = 'rgba(15, 22, 34, 0.55)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 36; i++) {
    const a = (i * Math.PI * 2) / 36;
    ctx.beginPath();
    ctx.moveTo(mid + Math.cos(a) * (plazaR - 16), mid + Math.sin(a) * (plazaR - 16));
    ctx.lineTo(mid + Math.cos(a) * plazaR, mid + Math.sin(a) * plazaR);
    ctx.stroke();
  }

  // Outer stone paving apron clipped cleanly inside curb
  ctx.save();
  ctx.beginPath();
  ctx.arc(mid, mid, plazaR - 16, 0, Math.PI * 2);
  ctx.clip();

  ctx.fillStyle = '#475366';
  ctx.fillRect(mid - plazaR, mid - plazaR, plazaR * 2, plazaR * 2);

  if (asphaltImg) {
    ctx.globalAlpha = 0.24;
    ctx.drawImage(asphaltImg, mid - plazaR, mid - plazaR, plazaR * 2, plazaR * 2);
    ctx.globalAlpha = 1;
  }

  // Concentric radial stone slab rings with alternating weathered limestone/slate shading
  const ringRadii = [plazaR - 16, 178, 136];
  for (let rIdx = 0; rIdx < ringRadii.length - 1; rIdx++) {
    const rOut = ringRadii[rIdx];
    const rIn = ringRadii[rIdx + 1];
    const segs = rIdx === 0 ? 28 : 20;
    for (let i = 0; i < segs; i++) {
      const a0 = (i * Math.PI * 2) / segs;
      const a1 = ((i + 1) * Math.PI * 2) / segs;
      ctx.fillStyle =
        i % 3 === 0
          ? 'rgba(158, 174, 198, 0.14)'
          : i % 3 === 1
            ? 'rgba(16, 22, 34, 0.14)'
            : 'rgba(182, 138, 108, 0.08)';
      ctx.beginPath();
      ctx.arc(mid, mid, rOut, a0, a1);
      ctx.arc(mid, mid, rIn, a1, a0, true);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(14, 20, 30, 0.42)';
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }
  }

  // Radial weathered terracotta brick accent spokes (8 directions)
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    ctx.save();
    ctx.translate(mid, mid);
    ctx.rotate(a);
    ctx.fillStyle = 'rgba(138, 76, 62, 0.36)';
    ctx.fillRect(136, -9, 78, 18);
    ctx.strokeStyle = 'rgba(18, 24, 34, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(136, -9, 78, 18);
    ctx.restore();
  }

  ctx.restore();

  // Inner weathered limestone deck & inlaid compass star
  ctx.fillStyle = '#384354';
  ctx.beginPath();
  ctx.arc(mid, mid, 136, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#6B7A90';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(232, 188, 86, 0.36)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(mid, mid, 128, 0, Math.PI * 2);
  ctx.stroke();

  // Subtle 8-point bronze civic compass inlay
  ctx.fillStyle = 'rgba(222, 176, 84, 0.18)';
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8;
    const rad = i % 2 === 0 ? 112 : 46;
    const sx = mid + Math.cos(a) * rad;
    const sy = mid + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
  }
  ctx.closePath();
  ctx.fill();

  // Weathered central monument planter core (flat non-blocking architectural centerpiece!)
  ctx.fillStyle = 'rgba(8, 12, 20, 0.42)';
  ctx.beginPath();
  ctx.arc(mid + 3, mid + 4, 52, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#556378';
  ctx.beginPath();
  ctx.arc(mid, mid, 50, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#7E8FA8';
  ctx.lineWidth = 3.5;
  ctx.stroke();

  // Recessed soil/moss stone mosaic bed inside monument planter core
  ctx.fillStyle = '#2B3635';
  ctx.beginPath();
  ctx.arc(mid, mid, 36, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(12, 18, 26, 0.65)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Overgrown grass tufts & weathered cracked paving centerpiece
  const coreWeeds: Array<[number, number, number]> = [
    [-14, -10, 9],
    [13, -12, 8],
    [10, 14, 9],
    [-12, 13, 7],
    [0, 0, 11],
  ];
  for (const [wx, wy, wr] of coreWeeds) {
    ctx.fillStyle = '#295638';
    ctx.beginPath();
    ctx.arc(mid + wx, mid + wy, wr, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4B8E56';
    ctx.beginPath();
    ctx.arc(mid + wx - 2, mid + wy - 2, wr * 0.58, 0, Math.PI * 2);
    ctx.fill();
  }
  // Subtle bronze center medallion ring
  ctx.strokeStyle = 'rgba(232, 188, 86, 0.45)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(mid, mid, 20, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // 7. Subtle Reflective Street Puddles (golden-hour sky sheen, zero collision)
  const puddles: Array<[number, number, number, number, number]> = [
    [mid - 90, 560, 54, 24, 0.2],
    [mid + 96, 1610, 62, 26, -0.15],
    [540, mid + 86, 58, 22, 0.12],
    [1640, mid - 92, 64, 25, -0.22],
    [410, 174, 48, 20, 0.08],
    [1760, 2022, 56, 22, -0.1],
    [182, 1520, 24, 52, 0.05],
    [2018, 690, 22, 54, -0.06],
  ];
  for (const [px, py, rx, ry, rot] of puddles) {
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(rot);
    const pGrad = ctx.createLinearGradient(-rx, -ry, rx, ry);
    pGrad.addColorStop(0, 'rgba(92, 140, 185, 0.22)');
    pGrad.addColorStop(0.55, 'rgba(255, 196, 118, 0.16)');
    pGrad.addColorStop(1, 'rgba(42, 66, 98, 0.24)');
    ctx.fillStyle = pGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(180, 214, 245, 0.18)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 226, 175, 0.24)';
    ctx.beginPath();
    ctx.ellipse(-rx * 0.22, -ry * 0.2, rx * 0.36, ry * 0.18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 8. Detailed Sewer Manhole Covers & Storm Drain Grates
  const drawManhole = (mx: number, my: number) => {
    ctx.save();
    ctx.fillStyle = '#1E2532';
    ctx.strokeStyle = '#525F73';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(mx, my, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#374254';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(mx, my, 15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(mx, my, 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  };
  drawManhole(mid, 680);
  drawManhole(mid, 1520);
  drawManhole(680, mid);
  drawManhole(1520, mid);

  const drawStormGrate = (gx: number, gy: number, vertical = false) => {
    ctx.save();
    ctx.translate(gx, gy);
    if (vertical) ctx.rotate(Math.PI / 2);
    ctx.fillStyle = '#161C26';
    ctx.fillRect(-20, -11, 40, 22);
    ctx.strokeStyle = '#536073';
    ctx.lineWidth = 2;
    ctx.strokeRect(-20, -11, 40, 22);
    ctx.fillStyle = '#384354';
    for (let sx = -14; sx <= 14; sx += 7) {
      ctx.fillRect(sx - 1.5, -8, 3, 16);
    }
    ctx.restore();
  };
  drawStormGrate(blvdStart + 14, 520, true);
  drawStormGrate(blvdEnd - 14, 1680, true);
  drawStormGrate(520, blvdStart + 14, false);
  drawStormGrate(1680, blvdEnd - 14, false);

  // 9. Weathered Asphalt Potholes (shaded inner depth + gravel + subtle rainwater glint) & Road Cracks
  const potholes: Array<[number, number, number, number, number, boolean]> = [
    [972, 438, 28, 18, 0.25, true],
    [1224, 622, 22, 14, -0.35, false],
    [1188, 1742, 30, 19, -0.2, true],
    [445, 1136, 26, 16, 0.18, false],
    [1748, 1032, 29, 17, -0.28, true],
    [680, 174, 24, 14, 0.12, false],
    [1510, 2024, 27, 15, -0.15, true],
    [178, 740, 16, 26, 0.08, false],
    [2020, 1490, 15, 24, -0.1, false],
  ];
  for (const [hx, hy, hrx, hry, hrot, wet] of potholes) {
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(hrot);
    // Outer jagged fractured asphalt lip
    ctx.fillStyle = 'rgba(16, 22, 32, 0.72)';
    ctx.beginPath();
    ctx.ellipse(0, 0, hrx + 4, hry + 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Sunlit bottom-right broken edge bevel
    ctx.strokeStyle = 'rgba(130, 148, 172, 0.24)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, hrx + 2, hry + 2, 0, 0.15, Math.PI - 0.15);
    ctx.stroke();
    // Deep recessed inner cavity
    const bowlGrad = ctx.createRadialGradient(-hrx * 0.2, -hry * 0.2, 2, 0, 0, hrx);
    bowlGrad.addColorStop(0, 'rgba(8, 11, 18, 0.92)');
    bowlGrad.addColorStop(0.7, 'rgba(22, 29, 42, 0.85)');
    bowlGrad.addColorStop(1, 'rgba(38, 46, 62, 0.55)');
    ctx.fillStyle = bowlGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, hrx, hry, 0, 0, Math.PI * 2);
    ctx.fill();
    // Subtle rainwater glint in wet potholes
    if (wet) {
      ctx.fillStyle = 'rgba(92, 146, 198, 0.26)';
      ctx.beginPath();
      ctx.ellipse(2, 2, hrx * 0.68, hry * 0.58, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(210, 232, 255, 0.22)';
      ctx.beginPath();
      ctx.ellipse(-hrx * 0.2, -hry * 0.15, hrx * 0.28, hry * 0.16, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Tiny scattered gravel stones around rim
    ctx.fillStyle = '#64748B';
    ctx.fillRect(hrx * 0.65, -hry * 0.4, 3, 2.5);
    ctx.fillRect(-hrx * 0.8, hry * 0.35, 2.5, 2.5);
    ctx.fillRect(hrx * 0.2, hry * 0.78, 3, 2);
    ctx.restore();
  }

  ctx.save();
  ctx.strokeStyle = 'rgba(8, 12, 20, 0.62)';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  const cracks: Array<Array<[number, number]>> = [
    [
      [965, 420],
      [998, 444],
      [1028, 432],
      [1055, 464],
    ],
    [
      [1210, 1740],
      [1180, 1776],
      [1146, 1765],
    ],
    [
      [420, 1140],
      [458, 1118],
      [492, 1136],
    ],
    [
      [1720, 1020],
      [1756, 1044],
      [1784, 1026],
      [1812, 1054],
    ],
  ];
  for (const pts of cracks) {
    ctx.beginPath();
    pts.forEach(([cx, cy], idx) => {
      if (idx === 0) ctx.moveTo(cx, cy);
      else ctx.lineTo(cx, cy);
    });
    ctx.stroke();
  }
  ctx.restore();

  // 10. Tactical Yellow-Black Perimeter Hazard Stripes inside the building frame
  const hazPad = 78;
  ctx.save();
  ctx.strokeStyle = '#181E27';
  ctx.lineWidth = 14;
  ctx.strokeRect(
    hazPad,
    hazPad,
    arenaSize - hazPad * 2,
    arenaSize - hazPad * 2,
  );

  ctx.strokeStyle = 'rgba(245, 176, 48, 0.78)';
  ctx.lineWidth = 8;
  ctx.setLineDash([28, 22]);
  ctx.strokeRect(
    hazPad,
    hazPad,
    arenaSize - hazPad * 2,
    arenaSize - hazPad * 2,
  );
  ctx.restore();
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

/**
 * Draws a static sprite with pixel-accurate bottom-center alpha-bound anchoring
 * (zero floating gap, exact aspect ratio, optional offscreen silhouette effects).
 */
function drawFootAnchoredStaticSprite(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null | undefined,
  drawW: number,
  drawH: number,
  fallbackDraw: (c: CanvasRenderingContext2D) => void,
  effect?: SpriteOverlayEffect,
  baseAnchorY = 0,
): void {
  if (!img || !img.complete || img.naturalWidth === 0) {
    fallbackDraw(ctx);
    return;
  }
  const bounds = getSpriteAlphaBounds(img);
  const offsetX = -bounds.centerX * drawW;
  const offsetY = baseAnchorY - bounds.maxY * drawH;
  drawMaskedRegion(
    ctx,
    img,
    0,
    0,
    img.naturalWidth,
    img.naturalHeight,
    offsetX,
    offsetY,
    drawW,
    drawH,
    effect,
  );
}

/**
 * Draws the equipped weapon cleanly aligned along the barrel axis with proper
 * vertical flip when aiming left (never upside down) and exact grip anchoring.
 */
function drawAlignedWeapon(
  ctx: CanvasRenderingContext2D,
  weaponId: WeaponId,
  assets: Record<string, HTMLImageElement | null>,
  pivotX: number,
  pivotY: number,
  effectiveAim: number,
  aimLeft: boolean,
  recoilOffset: number,
  scale = 1,
): void {
  const weapon = WEAPONS[weaponId];
  let wWidth = getConfig('assetWeaponPistolWidth') * scale;
  let wHeight = getConfig('assetWeaponPistolHeight') * scale;
  if (weaponId === 'shotgun') {
    wWidth = getConfig('assetWeaponShotgunWidth') * scale;
    wHeight = getConfig('assetWeaponShotgunHeight') * scale;
  } else if (weaponId === 'machinegun') {
    wWidth = getConfig('assetWeaponMachinegunWidth') * scale;
    wHeight = getConfig('assetWeaponMachinegunHeight') * scale;
  }

  const pts = getPlayerWeaponWorldPoints(
    0,
    0,
    effectiveAim,
    recoilOffset,
    0,
    0,
    weaponId,
    scale,
  );
  const {ergo} = pts;

  ctx.save();
  ctx.translate(pivotX, pivotY);
  ctx.rotate(effectiveAim);
  if (aimLeft) {
    ctx.scale(1, -1);
  }
  // Recoil kicks strictly backward along the barrel (-X)
  ctx.translate((ergo.holdForward - recoilOffset) * scale, ergo.barrelLiftY * scale);
  // Counter-rotate so the illustrated barrel aligns dead-straight with +X
  ctx.rotate(-ergo.pitchRad);
  // Flip X so barrel points right (+X) while top sights remain up (-Y)
  ctx.scale(-1, 1);

  drawAsset(
    ctx,
    assets[weapon.assetKey],
    wWidth * ergo.gripOffsetX,
    wHeight * ergo.gripOffsetY,
    wWidth,
    wHeight,
    (c) => {
      c.fillStyle = '#334155';
      c.fillRect(-12 * scale, -4 * scale, 24 * scale, 8 * scale);
    },
  );
  ctx.restore();
}

/**
 * Draws the softly pulsing glowing golden-orange ground Selection Ring directly beneath
 * the Commando Cat's boots (#FF8C1A / #FFD275 warm gradient ellipse + restrained additive glow).
 */
function drawHeroSelectionRing(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  ringColor: string,
  timeSec: number,
  isDefaultCommando = true,
): void {
  const pulse = 1 + Math.sin(timeSec * 4.2) * 0.042;
  const rX = Math.max(6, rx * pulse);
  const rY = Math.max(3, ry * pulse);
  const outerCol = isDefaultCommando ? '#FF8C1A' : ringColor;
  const midCol = isDefaultCommando ? '#FFD275' : ringColor;
  const specCol = isDefaultCommando ? '#FFF3C4' : '#FFFFFF';

  ctx.save();

  // 1. Restrained additive warm golden-orange ground glow
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.translate(x, y);
  ctx.scale(1, rY / Math.max(1, rX));
  const glowR = rX * 1.48;
  const gGrad = ctx.createRadialGradient(0, 0, rX * 0.48, 0, 0, glowR);
  gGrad.addColorStop(
    0,
    isDefaultCommando ? 'rgba(255, 210, 117, 0.08)' : 'rgba(255, 255, 255, 0.06)',
  );
  gGrad.addColorStop(
    0.58,
    isDefaultCommando ? 'rgba(255, 140, 26, 0.34)' : `${ringColor}4D`,
  );
  gGrad.addColorStop(
    0.82,
    isDefaultCommando ? 'rgba(255, 115, 12, 0.14)' : `${ringColor}20`,
  );
  gGrad.addColorStop(1, 'rgba(255, 140, 26, 0)');
  ctx.fillStyle = gGrad;
  ctx.beginPath();
  ctx.arc(0, 0, glowR, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 2. Soft outer halo stroke for crisp figure-ground pop on dark twilight asphalt
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = outerCol;
  ctx.globalAlpha = 0.42;
  ctx.lineWidth = Math.max(4.5, rX * 0.22);
  ctx.beginPath();
  ctx.ellipse(x, y, rX, rY, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // 3. Crisp warm gradient ellipse body (#FFD275 -> #FF8C1A -> #FFD275)
  const ringGrad = ctx.createLinearGradient(x - rX, y - rY, x + rX, y + rY);
  ringGrad.addColorStop(0, midCol);
  ringGrad.addColorStop(0.5, outerCol);
  ringGrad.addColorStop(1, midCol);
  ctx.strokeStyle = ringGrad;
  ctx.globalAlpha = 0.92;
  ctx.lineWidth = Math.max(2.6, rX * 0.11);
  ctx.beginPath();
  ctx.ellipse(x, y, rX, rY, 0, 0, Math.PI * 2);
  ctx.stroke();

  // 4. Fine bright inner specular rim highlight
  ctx.strokeStyle = specCol;
  ctx.globalAlpha = 0.72;
  ctx.lineWidth = Math.max(1.2, rX * 0.042);
  ctx.beginPath();
  ctx.ellipse(
    x,
    y,
    Math.max(3, rX - 2.6),
    Math.max(1.5, rY - 1.1),
    0,
    0,
    Math.PI * 2,
  );
  ctx.stroke();

  // 5. Two subtle gliding specular accent arcs orbiting smoothly around the ellipse
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.translate(x, y);
  ctx.scale(1, rY / Math.max(1, rX));
  ctx.strokeStyle = specCol;
  ctx.globalAlpha = 0.8;
  ctx.lineWidth = Math.max(2.2, rX * 0.085);
  ctx.lineCap = 'round';
  const orbitA = timeSec * 1.45;
  ctx.beginPath();
  ctx.arc(0, 0, rX, orbitA, orbitA + 0.55);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, rX, orbitA + Math.PI, orbitA + Math.PI + 0.55);
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

/**
 * Draws a sleek, subtle split-tail crimson scarf extension trailing cleanly behind the neck
 * during movement so it complements the regenerated sprite's built-in split scarf without doubling up.
 */
function drawSplitScarfRibbon(
  ctx: CanvasRenderingContext2D,
  pts: Array<{x: number; y: number}>,
  scarfColor: string,
  scale = 1,
  opacity = 0.68,
): void {
  if (pts.length < 2 || opacity <= 0.02) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const drawTailStrand = (
    offsetYFn: (t: number) => number,
    widthScale: number,
    alphaScale: number,
  ) => {
    // Soft dark-crimson outline pass
    for (let i = 1; i < pts.length; i++) {
      const t0 = (i - 1) / (pts.length - 1);
      const t1 = i / (pts.length - 1);
      const taper = 1 - t1;
      ctx.strokeStyle = '#3B0A14';
      ctx.globalAlpha = Math.min(1, taper * 1.1) * opacity * alphaScale;
      ctx.lineWidth = Math.max(1.8 * scale, 6.8 * taper * scale * widthScale);
      ctx.beginPath();
      ctx.moveTo(pts[i - 1].x, pts[i - 1].y + offsetYFn(t0));
      ctx.lineTo(pts[i].x, pts[i].y + offsetYFn(t1));
      ctx.stroke();
    }

    // Crimson cloth core pass
    for (let i = 1; i < pts.length; i++) {
      const t0 = (i - 1) / (pts.length - 1);
      const t1 = i / (pts.length - 1);
      const taper = 1 - t1;
      ctx.strokeStyle = scarfColor;
      ctx.globalAlpha = Math.min(1, taper * 1.05) * opacity * alphaScale;
      ctx.lineWidth = Math.max(1.1 * scale, 4.4 * taper * scale * widthScale);
      ctx.beginPath();
      ctx.moveTo(pts[i - 1].x, pts[i - 1].y + offsetYFn(t0));
      ctx.lineTo(pts[i].x, pts[i].y + offsetYFn(t1));
      ctx.stroke();
    }
  };

  // Upper & lower split-tail strands fanning gently behind the collar in motion
  drawTailStrand((t) => -t * 5.2 * scale, 1.0, 1.0);
  drawTailStrand((t) => t * 5.8 * scale, 0.82, 0.85);
  ctx.restore();
}

/**
 * Soft volumetric sun shafts raking diagonally across the home backdrop.
 * Cheap additive wedges with painterly falloff; sells depth without assets.
 */
function drawHomeSunShafts(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  viewH: number,
  timeSec: number,
): void {
  const originX = viewW * 0.54;
  const originY = viewH * 0.4;
  const length = Math.hypot(viewW, viewH) * 0.92;
  const baseAngle = -0.62 + Math.sin(timeSec * 0.05) * 0.035;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 7; i++) {
    const angle = baseAngle + (i - 3) * 0.16 + Math.sin(timeSec * 0.09 + i) * 0.012;
    const spread = 0.028 + (i % 3) * 0.013;
    const alpha = (0.028 + (i % 2) * 0.016) * (0.72 + 0.28 * Math.sin(timeSec * 0.6 + i * 1.7));
    const x1 = originX;
    const y1 = originY;
    const x2 = originX + Math.cos(angle - spread) * length;
    const y2 = originY + Math.sin(angle - spread) * length;
    const x3 = originX + Math.cos(angle + spread) * length;
    const y3 = originY + Math.sin(angle + spread) * length;
    const g = ctx.createLinearGradient(x1, y1, (x2 + x3) * 0.5, (y2 + y3) * 0.5);
    g.addColorStop(0, `rgba(255, 236, 178, ${alpha * 1.7})`);
    g.addColorStop(0.45, `rgba(255, 196, 110, ${alpha})`);
    g.addColorStop(1, 'rgba(255, 160, 70, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.lineTo(x3, y3);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Renders the full-bleed Golden-Hour Sunset Abandoned City backdrop on the Home Screen
 * with crisp DPR resolution, grounded golden-hour shadow pedestal, animated scarf,
 * live costume preview, and exact equipped weapon ergonomics.
 */
export interface HomeBackdropParams {
  ctx: CanvasRenderingContext2D;
  viewW: number;
  viewH: number;
  assets: Record<string, HTMLImageElement | null>;
  playerRenderer: SpriteRenderer;
  player: PlayerSim;
  weaponId: WeaponId;
  costumeId: CostumeId;
  timeSec: number;
}

export function drawHomeBackdropScene(p: HomeBackdropParams): void {
  const {
    ctx,
    viewW,
    viewH,
    assets,
    playerRenderer,
    player,
    weaponId,
    costumeId,
    timeSec,
  } = p;

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const bg = assets['bg_home_city_backdrop'];
  if (bg && bg.complete && bg.naturalWidth > 0) {
    const imgAspect = bg.naturalWidth / bg.naturalHeight;
    const viewAspect = viewW / Math.max(1, viewH);
    let drawW = viewW;
    let drawH = viewH;
    let dx = 0;
    let dy = 0;
    if (viewAspect > imgAspect) {
      drawW = viewW;
      drawH = viewW / imgAspect;
      dy = (viewH - drawH) * 0.55;
    } else {
      drawH = viewH;
      drawW = viewH * imgAspect;
      dx = (viewW - drawW) * 0.5;
    }

    // Slow cinematic "breathing" parallax so the painted backdrop feels alive
    // and the hero showcase has subtle depth instead of a frozen postcard.
    const driftX = Math.sin(timeSec * 0.075) * 0.009 + Math.sin(timeSec * 0.031) * 0.004;
    const driftY = Math.cos(timeSec * 0.058) * 0.006;
    const zoom = 1.055;
    drawW *= zoom;
    drawH *= zoom;
    dx = dx * zoom - (drawW - viewW) * 0.5 + driftX * viewW;
    dy = dy * zoom - (drawH - viewH) * 0.5 + driftY * viewH;
    ctx.drawImage(bg, dx, dy, drawW, drawH);
  } else {
    const g = ctx.createLinearGradient(0, 0, 0, viewH);
    g.addColorStop(0, '#3D2B4C');
    g.addColorStop(0.55, '#D97736');
    g.addColorStop(1, '#1E2532');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, viewW, viewH);
  }

  // Warm sun shafts raking across the avenue for a painterly golden-hour feel.
  drawHomeSunShafts(ctx, viewW, viewH, timeSec);


  // Warm sunset horizon bloom
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const sunGlow = ctx.createRadialGradient(
    viewW * 0.5,
    viewH * 0.44,
    10,
    viewW * 0.5,
    viewH * 0.44,
    Math.max(viewW, viewH) * 0.48,
  );
  sunGlow.addColorStop(0, 'rgba(255, 210, 120, 0.22)');
  sunGlow.addColorStop(0.5, 'rgba(255, 145, 65, 0.08)');
  sunGlow.addColorStop(1, 'rgba(255, 145, 65, 0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, viewW, viewH);
  ctx.restore();

  // Animated Commando Cat Hero standing heroically on a grounded golden-hour shadow pedestal
  const isWide = viewW > viewH * 1.15;
  const heroX = isWide ? viewW * 0.165 : viewW * 0.5;
  const heroFeetY = isWide ? viewH * 0.81 : viewH * 0.90;
  const scale = isWide ? 1.62 : 1.28;
  const costume = COSTUMES[costumeId];
  const drawH = getConfig('assetPlayerDrawHeight') * scale;
  const drawW = drawH * getConfig('assetPlayerAspectRatio');
  const breathe = Math.sin(timeSec * 3.0) * 0.018;

  // Grounded golden-hour two-layer shadow + signature glowing golden-orange Selection Ring
  drawGroundedShadow(ctx, heroX, heroFeetY, 27 * scale, 10.5 * scale, {
    castScale: 1.32,
    contactAlpha: 0.58,
    castAlpha: 0.34,
  });

  drawHeroSelectionRing(
    ctx,
    heroX,
    heroFeetY,
    33 * scale,
    12.5 * scale,
    costume.ringColor,
    timeSec,
    costumeId === 'commando',
  );

  // Crisp foot-anchored Commando Cat sprite showcasing its built-in fluffy striped tail,
  // split crimson scarf, glossy blue goggles, camo uniform, and cyan backpack indicator
  const slice = playerRenderer.getFrameSlice(player.anim, assets);
  const costumeEffect = getCostumeMaskEffect(costumeId);
  ctx.save();
  ctx.translate(heroX, heroFeetY);
  ctx.scale(1 - breathe, 1 + breathe);
  if (slice) {
    const bounds = getSheetActionAlphaBounds(
      slice.actionKey,
      slice.img,
      slice.sw,
      slice.sh,
      slice.startFrame,
    );
    drawMaskedRegion(
      ctx,
      slice.img,
      slice.sx,
      slice.sy,
      slice.sw,
      slice.sh,
      -bounds.centerX * drawW,
      -bounds.maxY * drawH,
      drawW,
      drawH,
      costumeEffect,
    );
  } else {
    playerRenderer.draw(ctx, player.anim, -drawW / 2, -drawH, drawW, drawH, assets);
  }
  ctx.restore();

  // Equipped Armory weapon cleanly aligned at the chibi chest/grip pivot (never blocking the face!)
  const idleAim = 0.04 + Math.sin(timeSec * 1.9) * 0.04;
  const wPts = getPlayerWeaponWorldPoints(
    heroX,
    heroFeetY - 22 * scale,
    idleAim,
    0,
    0,
    Math.sin(timeSec * 3.0) * 1.4 * scale,
    weaponId,
    scale,
  );
  drawAlignedWeapon(
    ctx,
    weaponId,
    assets,
    wPts.pivotX,
    wPts.pivotY,
    wPts.effectiveAim,
    false,
    0,
    scale * 0.84,
  );

  // Ambient sunlit golden dust motes & gentle wind-blown leaves across Home backdrop
  drawAmbientAtmosphere(ctx, viewW, viewH, 0, 0, timeSec, true);

  // Subtle cinematic edge vignette + premium finishing grade/bloom/grain
  drawCinematicVignette(ctx, viewW, viewH, 0.32);
  applyCinematicPostProcess(ctx, viewW, viewH, timeSec, {
    bloom: 0.62,
    grade: 0.8,
    grain: 0.42,
    vignette: 0.1,
  });
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Cinematic post-processing helpers (soft bloom, split-tone grade, film grain,
// impact flash and danger vignette). All buffers are cached and reused so the
// extra pass stays cheap enough for 60 FPS on mobile hardware.
// ---------------------------------------------------------------------------
let postBloomCanvas: HTMLCanvasElement | null = null;
let postBloomCtx: CanvasRenderingContext2D | null = null;
let postGrainCanvas: HTMLCanvasElement | null = null;
let postGrainPattern: CanvasPattern | null = null;

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));

function ensureBloomTarget(w: number, h: number): CanvasRenderingContext2D | null {
  if (typeof document === 'undefined') return null;
  if (!postBloomCanvas) {
    postBloomCanvas = document.createElement('canvas');
    postBloomCtx = postBloomCanvas.getContext('2d');
  }
  if (!postBloomCtx) return null;
  if (postBloomCanvas.width !== w || postBloomCanvas.height !== h) {
    postBloomCanvas.width = w;
    postBloomCanvas.height = h;
  }
  postBloomCtx.setTransform(1, 0, 0, 1, 0, 0);
  postBloomCtx.clearRect(0, 0, w, h);
  postBloomCtx.imageSmoothingEnabled = true;
  postBloomCtx.imageSmoothingQuality = 'high';
  return postBloomCtx;
}

function ensureGrainPattern(ctx: CanvasRenderingContext2D): CanvasPattern | null {
  if (typeof document === 'undefined') return null;
  if (postGrainPattern) return postGrainPattern;
  if (!postGrainCanvas) {
    const size = 160;
    postGrainCanvas = document.createElement('canvas');
    postGrainCanvas.width = size;
    postGrainCanvas.height = size;
    const gctx = postGrainCanvas.getContext('2d');
    if (!gctx) return null;
    const image = gctx.createImageData(size, size);
    const data = image.data;
    for (let i = 0; i < data.length; i += 4) {
      const v = 96 + Math.floor(Math.random() * 160);
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = 255;
    }
    gctx.putImageData(image, 0, 0);
  }
  postGrainPattern = ctx.createPattern(postGrainCanvas, 'repeat');
  return postGrainPattern;
}

export interface CinematicPostOptions {
  /** 0..1 strength of the highlight bloom pass */
  bloom?: number;
  /** 0..1 strength of the teal/amber split-tone grade */
  grade?: number;
  /** 0..1 strength of animated film grain */
  grain?: number;
  /** 0..1 strength of a radial impact flash */
  flash?: number;
  /** Screen-space X of the flash source */
  flashX?: number;
  /** Screen-space Y of the flash source */
  flashY?: number;
  /** Tint for the impact flash */
  flashColor?: string;
  /** 0..1 pulsing red danger edge vignette (low HP) */
  danger?: number;
  /** 0..1 white-hot hurt vignette flash */
  hurt?: number;
  /** 0..1 extra cinematic corner vignette */
  vignette?: number;
}

/**
 * Applies a lightweight, cached cinematic finishing pass to the already-drawn
 * frame: contrast-gated screen bloom (muzzle flashes, crystals, lamps, blasts),
 * teal-shadow / amber-highlight split toning, animated film grain, impact flash
 * with anamorphic streak, and a low-HP danger vignette.
 */
export function applyCinematicPostProcess(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  viewH: number,
  timeSec: number,
  options: CinematicPostOptions = {},
): void {
  const bloom = clamp01(options.bloom ?? 0);
  const grade = clamp01(options.grade ?? 0);
  const grain = clamp01(options.grain ?? 0);
  const flash = clamp01(options.flash ?? 0);
  const danger = clamp01(options.danger ?? 0);
  const hurt = clamp01(options.hurt ?? 0);
  const vignette = clamp01(options.vignette ?? 0);

  // 1) Soft highlight bloom. A contrast boost before the blur crushes the dark
  //    asphalt so only genuinely bright pixels (lamps, muzzle fire, crystals,
  //    energy arcs) feed the glow.
  if (bloom > 0.01) {
    const bw = Math.max(72, Math.round(viewW * 0.3));
    const bh = Math.max(48, Math.round(viewH * 0.3));
    const bctx = ensureBloomTarget(bw, bh);
    const canvas = ctx.canvas;
    if (bctx && canvas.width > 0 && canvas.height > 0) {
      try {
        bctx.filter = 'brightness(1.18) contrast(1.7) blur(3px)';
        bctx.drawImage(canvas, 0, 0, bw, bh);
        bctx.filter = 'none';
      } catch {
        bctx.filter = 'none';
        bctx.drawImage(canvas, 0, 0, bw, bh);
      }
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.3 * bloom;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(postBloomCanvas!, 0, 0, canvas.width, canvas.height);
      // A second, softer and wider veil gives the glow a lens-like falloff.
      // Skipped on very large framebuffers to protect high-resolution frame rate.
      if (canvas.width * canvas.height < 3_200_000) {
        ctx.globalAlpha = 0.16 * bloom;
        ctx.drawImage(
          postBloomCanvas!,
          -canvas.width * 0.02,
          -canvas.height * 0.02,
          canvas.width * 1.04,
          canvas.height * 1.04,
        );
      }
      ctx.restore();
    }
  }

  // 2) Filmic teal-shadow / amber-highlight split tone.
  if (grade > 0.01) {
    ctx.save();
    ctx.globalCompositeOperation = 'soft-light';
    ctx.globalAlpha = 0.42 * grade;
    const tone = ctx.createLinearGradient(0, 0, viewW, viewH);
    tone.addColorStop(0, 'rgba(20, 62, 112, 0.9)');
    tone.addColorStop(0.48, 'rgba(26, 36, 54, 0.25)');
    tone.addColorStop(1, 'rgba(255, 158, 64, 0.82)');
    ctx.fillStyle = tone;
    ctx.fillRect(0, 0, viewW, viewH);
    ctx.restore();

    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = 0.03 * grade;
    ctx.fillStyle = '#FFD9A0';
    ctx.fillRect(0, 0, viewW, viewH);
    ctx.restore();
  }

  // 3) Animated film grain (very restrained, keeps the painted art intact).
  if (grain > 0.01) {
    const pattern = ensureGrainPattern(ctx);
    if (pattern) {
      const ox = (timeSec * 173) % 160;
      const oy = (timeSec * 131) % 160;
      ctx.save();
      ctx.globalCompositeOperation = 'overlay';
      ctx.globalAlpha = 0.11 * grain;
      ctx.translate(-ox, -oy);
      ctx.fillStyle = pattern;
      ctx.fillRect(0, 0, viewW + 180, viewH + 180);
      ctx.restore();
    }
  }

  // 4) Impact flash + anamorphic lens streak.
  if (flash > 0.01) {
    const fx = options.flashX ?? viewW * 0.5;
    const fy = options.flashY ?? viewH * 0.5;
    const radius = Math.hypot(viewW, viewH) * (0.45 + 0.18 * flash);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const burst = ctx.createRadialGradient(fx, fy, 2, fx, fy, radius);
    burst.addColorStop(0, `rgba(255, 255, 248, ${0.72 * flash})`);
    burst.addColorStop(0.22, `rgba(255, 226, 168, ${0.4 * flash})`);
    burst.addColorStop(
      0.55,
      options.flashColor
        ? options.flashColor.replace('ALPHA', `${0.16 * flash}`)
        : `rgba(255, 158, 64, ${0.16 * flash})`,
    );
    burst.addColorStop(1, 'rgba(255, 120, 24, 0)');
    ctx.fillStyle = burst;
    ctx.fillRect(0, 0, viewW, viewH);

    // Horizontal anamorphic light streak sells the "cinematic lens" impact.
    const streakH = 5 + flash * 16;
    const streak = ctx.createLinearGradient(0, fy, viewW, fy);
    streak.addColorStop(0, 'rgba(255, 210, 120, 0)');
    streak.addColorStop(0.3, `rgba(255, 236, 180, ${0.28 * flash})`);
    streak.addColorStop(0.5, `rgba(255, 255, 250, ${0.55 * flash})`);
    streak.addColorStop(0.7, `rgba(255, 236, 180, ${0.28 * flash})`);
    streak.addColorStop(1, 'rgba(255, 210, 120, 0)');
    ctx.fillStyle = streak;
    ctx.fillRect(0, fy - streakH / 2, viewW, streakH);
    ctx.restore();
  }

  // 5) Low-HP danger heartbeat and white-hot hurt rim.
  if (danger > 0.01) {
    const pulse = 0.72 + 0.28 * Math.sin(timeSec * 7.4);
    const cx = viewW * 0.5;
    const cy = viewH * 0.5;
    const innerR = Math.min(viewW, viewH) * 0.34;
    const outerR = Math.hypot(cx, cy) * 1.02;
    ctx.save();
    const g = ctx.createRadialGradient(cx, cy, innerR, cx, cy, outerR);
    g.addColorStop(0, 'rgba(150, 10, 28, 0)');
    g.addColorStop(0.68, `rgba(180, 18, 38, ${0.09 * danger * pulse})`);
    g.addColorStop(1, `rgba(220, 28, 52, ${0.4 * danger * pulse})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, viewW, viewH);
    ctx.restore();
  }

  if (hurt > 0.01) {
    ctx.save();
    const cx = viewW * 0.5;
    const cy = viewH * 0.5;
    const innerR = Math.min(viewW, viewH) * 0.4;
    const outerR = Math.hypot(cx, cy) * 1.02;
    const g = ctx.createRadialGradient(cx, cy, innerR, cx, cy, outerR);
    g.addColorStop(0, 'rgba(255, 80, 70, 0)');
    g.addColorStop(1, `rgba(255, 56, 40, ${0.34 * hurt})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, viewW, viewH);
    ctx.restore();
  }

  // 6) Optional extra cinematic vignette (kept additive with the scene's own).
  if (vignette > 0.01) {
    const cx = viewW * 0.5;
    const cy = viewH * 0.5;
    const innerR = Math.min(viewW, viewH) * 0.43;
    const outerR = Math.hypot(cx, cy) * 1.03;
    ctx.save();
    const v = ctx.createRadialGradient(cx, cy, innerR, cx, cy, outerR);
    v.addColorStop(0, 'rgba(4, 8, 16, 0)');
    v.addColorStop(1, `rgba(4, 8, 16, ${0.34 * vignette})`);
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, viewW, viewH);
    ctx.restore();
  }
}

export interface WorldDrawParams {
  ctx: CanvasRenderingContext2D;
  viewW: number;
  viewH: number;
  camX: number;
  camY: number;
  arenaSize: number;
  districtCache: CityDistrictCache | null;
  assets: Record<string, HTMLImageElement | null>;
  playerRenderer: SpriteRenderer;
  botRenderer: SpriteRenderer;
  player: PlayerSim;
  weaponId: WeaponId;
  costumeId: CostumeId;
  enemies: EnemySim[];
  defeatPops: DefeatPopSim[];
  props: PropSim[];
  pickups: PickupSim[];
  projectiles: ProjectileSim[];
  particles: ParticleSim[];
  rings: ShockwaveRing[];
  telegraphs: TelegraphZone[];
  scorchMarks: ScorchMark[];
  floatingTexts: FloatingTextSim[];
  lightningArcs: LightningArc[];
  laserBeams: LaserBeamSim[];
  timeSec: number;
}

export function drawArenaWorld(p: WorldDrawParams): void {
  const {
    ctx,
    viewW,
    viewH,
    camX,
    camY,
    arenaSize,
    districtCache,
    assets,
    playerRenderer,
    botRenderer,
    player,
    weaponId,
    costumeId,
    enemies,
    defeatPops,
    props,
    pickups,
    projectiles,
    particles,
    rings,
    telegraphs,
    scorchMarks,
    floatingTexts,
    lightningArcs,
    laserBeams,
    timeSec,
  } = p;

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = '#141922';
  ctx.fillRect(0, 0, viewW, viewH);

  ctx.translate(-camX, -camY);

  // 1. Cached Hand-Painted Abandoned City District Ground (1-4 fast blits)
  if (districtCache && districtCache.tiles.length > 0) {
    const ts = districtCache.tileSize;
    const startCol = Math.max(0, Math.floor(camX / ts));
    const endCol = Math.min(
      districtCache.cols - 1,
      Math.floor((camX + viewW) / ts),
    );
    const startRow = Math.max(0, Math.floor(camY / ts));
    const endRow = Math.min(
      districtCache.rows - 1,
      Math.floor((camY + viewH) / ts),
    );
    for (let r = startRow; r <= endRow; r++) {
      for (let c = startCol; c <= endCol; c++) {
        const tile = districtCache.tiles[r * districtCache.cols + c];
        if (tile) ctx.drawImage(tile, c * ts, r * ts);
      }
    }
  } else {
    ctx.fillStyle = THEME.colors.asphaltDark;
    ctx.fillRect(0, 0, arenaSize, arenaSize);
  }

  // 2. Persistent Cooling Scorch Decals & Ground Crack Ripples
  for (const sc of scorchMarks) {
    if (
      sc.x < camX - sc.radius - 24 ||
      sc.x > camX + viewW + sc.radius + 24 ||
      sc.y < camY - sc.radius - 24 ||
      sc.y > camY + viewH + sc.radius + 24
    ) {
      continue;
    }
    const alpha =
      Math.min(1, sc.ttl / Math.max(0.01, sc.maxTtl * 0.32)) * 0.68;
    const hotRatio = Math.max(0, sc.hotTtl / Math.max(0.01, sc.maxHotTtl));
    const r = Math.max(4, sc.radius);
    ctx.save();
    ctx.translate(sc.x, sc.y);
    ctx.rotate(sc.rotation);
    ctx.globalAlpha = alpha;

    const grad = ctx.createRadialGradient(0, 0, r * 0.08, 0, 0, r);
    grad.addColorStop(0, 'rgba(10, 12, 16, 0.94)');
    grad.addColorStop(0.58, 'rgba(22, 20, 24, 0.62)');
    grad.addColorStop(1, 'rgba(22, 20, 24, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    const crackCount = sc.kind === 'cracks' ? 8 : 6;
    ctx.strokeStyle = 'rgba(8, 10, 14, 0.72)';
    ctx.lineWidth = sc.kind === 'cracks' ? 3.4 : 2.6;
    ctx.lineCap = 'round';
    for (let i = 0; i < crackCount; i++) {
      const a = (i * Math.PI * 2) / crackCount;
      const midA = a + (i % 2 === 0 ? 0.14 : -0.14);
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.16, Math.sin(a) * r * 0.16);
      ctx.lineTo(Math.cos(midA) * r * 0.56, Math.sin(midA) * r * 0.56);
      ctx.lineTo(Math.cos(a) * r * 0.96, Math.sin(a) * r * 0.96);
      ctx.stroke();
    }

    if (hotRatio > 0.01) {
      const pulse = 0.72 + 0.28 * Math.sin(timeSec * 14 + sc.rotation);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = hotRatio * pulse * 0.82;
      const isCyanCrack = sc.kind === 'cracks';
      const emberGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 0.68);
      emberGrad.addColorStop(
        0,
        isCyanCrack ? 'rgba(180, 250, 255, 0.9)' : 'rgba(255, 224, 130, 0.9)',
      );
      emberGrad.addColorStop(
        0.45,
        isCyanCrack ? 'rgba(34, 229, 246, 0.5)' : 'rgba(255, 92, 32, 0.55)',
      );
      emberGrad.addColorStop(1, 'rgba(255, 60, 20, 0)');
      ctx.fillStyle = emberGrad;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.68, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = isCyanCrack ? '#67E8F9' : '#FB923C';
      ctx.lineWidth = 2.2 * hotRatio;
      for (let i = 0; i < crackCount; i++) {
        const a = (i * Math.PI * 2) / crackCount;
        const midA = a + (i % 2 === 0 ? 0.14 : -0.14);
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r * 0.14, Math.sin(a) * r * 0.14);
        ctx.lineTo(Math.cos(midA) * r * 0.54, Math.sin(midA) * r * 0.54);
        ctx.lineTo(Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.78);
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.restore();
  }

  // 3. Cinematic Warm Orange-Amber Streetlamp Multi-Stop Pools vs Cool Twilight Asphalt + Sparks
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const activeLampPools: Array<{x: number; y: number; rx: number; ry: number}> = [];
  for (const prop of props) {
    if (prop.destroyed || prop.kind !== 'lamp') continue;
    if (
      prop.x < camX - 280 ||
      prop.x > camX + viewW + 280 ||
      prop.y < camY - 280 ||
      prop.y > camY + viewH + 280
    ) {
      continue;
    }
    const flickerWave = Math.sin(timeSec * 3.6 + prop.x * 0.11);
    const sputter =
      (Math.floor(prop.x + prop.y) % 3 === 0) &&
      Math.sin(timeSec * 19 + prop.y * 0.05) > 0.94
        ? 0.72
        : 1.0;
    const breathe = (0.94 + 0.06 * flickerWave) * sputter;
    const poolX = prop.x + (prop.flipX ? -32 : 32);
    const poolY = prop.y + 14;
    const poolRx = 196 * breathe;
    const poolRy = 136 * breathe;
    activeLampPools.push({x: poolX, y: poolY, rx: poolRx, ry: poolRy});

    ctx.save();
    ctx.translate(poolX, poolY);
    ctx.scale(1, poolRy / Math.max(1, poolRx));
    const grad = ctx.createRadialGradient(0, 0, 8, 0, 0, poolRx);
    grad.addColorStop(0, 'rgba(255, 226, 140, 0.34)');
    grad.addColorStop(0.32, 'rgba(255, 168, 62, 0.21)');
    grad.addColorStop(0.68, 'rgba(245, 118, 34, 0.08)');
    grad.addColorStop(1, 'rgba(245, 110, 30, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, poolRx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Illuminated fluttering moths & warm dust motes drifting inside each lamp pool
    for (let m = 0; m < 4; m++) {
      const seed = prop.x * 0.13 + prop.y * 0.07 + m * 2.17;
      const mx =
        poolX +
        Math.cos(timeSec * (1.2 + m * 0.35) + seed) * (30 + m * 15);
      const my =
        poolY -
        12 +
        Math.sin(timeSec * (1.8 + m * 0.4) + seed * 1.4) * (18 + m * 8);
      const glint = 0.45 + 0.55 * Math.sin(timeSec * 8 + seed * 3);
      ctx.fillStyle = `rgba(255, 244, 196, ${0.52 * glint})`;
      ctx.beginPath();
      ctx.arc(mx, my, m === 0 ? 2.2 : 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Dynamic Muzzle Flash Surface Illumination (warm orange-gold radial light onto road & nearby props)
  if (player.muzzleFlashTimer > 0 && !player.dead) {
    const fRatio = Math.max(
      0,
      Math.min(1, player.muzzleFlashTimer / Math.max(0.01, player.muzzleFlashMax)),
    );
    const wPts = getPlayerWeaponWorldPoints(
      player.x,
      player.y,
      player.visualAimAngle,
      player.recoilOffset,
      player.recoilAngle,
      0,
      weaponId,
      HERO_VISUAL_SCALE,
    );
    const lightR = (weaponId === 'shotgun' ? 175 : 138) * (0.82 + 0.25 * fRatio);
    const mGrad = ctx.createRadialGradient(
      wPts.muzzleX,
      wPts.muzzleY + 18,
      4,
      wPts.muzzleX,
      wPts.muzzleY + 18,
      lightR,
    );
    mGrad.addColorStop(0, `rgba(255, 243, 196, ${0.56 * fRatio})`);
    mGrad.addColorStop(0.35, `rgba(255, 210, 117, ${0.34 * fRatio})`);
    mGrad.addColorStop(0.7, `rgba(255, 140, 26, ${0.14 * fRatio})`);
    mGrad.addColorStop(1, 'rgba(255, 110, 18, 0)');
    ctx.fillStyle = mGrad;
    ctx.beginPath();
    ctx.arc(wPts.muzzleX, wPts.muzzleY + 18, lightR, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 4. Animated Concentric Boss Danger Telegraphs
  for (const tz of telegraphs) {
    const progress = Math.max(
      0,
      Math.min(1, 1 - tz.ttl / Math.max(0.01, tz.maxTtl)),
    );
    const pulse = 0.5 + 0.5 * Math.sin(timeSec * 28);
    const isSummon = tz.variant === 'summon';
    const baseRgb = isSummon ? '192, 64, 245' : '239, 51, 64';
    const brightRgb = isSummon ? '236, 140, 255' : '255, 100, 110';
    ctx.save();
    if (tz.kind === 'circle') {
      const r = Math.max(4, tz.radius);
      ctx.fillStyle = `rgba(${baseRgb}, ${0.14 + progress * 0.2})`;
      ctx.beginPath();
      ctx.arc(tz.x, tz.y, r, 0, Math.PI * 2);
      ctx.fill();

      const echoR = Math.max(4, r * ((progress + 0.35) % 1));
      ctx.strokeStyle = `rgba(${brightRgb}, ${0.38 * (1 - ((progress + 0.35) % 1))})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(tz.x, tz.y, echoR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = `rgba(${baseRgb}, ${0.22 + progress * 0.32})`;
      ctx.beginPath();
      ctx.arc(tz.x, tz.y, Math.max(2, r * progress), 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = `rgba(255, 245, 200, ${0.7 + pulse * 0.3})`;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(
        tz.x,
        tz.y,
        Math.max(4, r - 6),
        -Math.PI / 2,
        -Math.PI / 2 + Math.PI * 2 * progress,
      );
      ctx.stroke();

      ctx.strokeStyle = `rgba(255, 225, 225, ${0.6 + pulse * 0.38})`;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(tz.x, tz.y, Math.max(2, r * progress), 0, Math.PI * 2);
      ctx.stroke();

      ctx.save();
      ctx.translate(tz.x, tz.y);
      ctx.strokeStyle = isSummon ? '#F0ABFC' : '#FDE047';
      ctx.lineWidth = 2.2;
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 + timeSec * (isSummon ? -2.4 : 2.1);
        const r1 = Math.max(4, r - 10);
        const r2 = r + 6 + Math.sin(timeSec * 36 + i * 2) * 5;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
        ctx.lineTo(
          Math.cos(a + 0.08) * (r1 + 8),
          Math.sin(a + 0.08) * (r1 + 8),
        );
        ctx.lineTo(Math.cos(a - 0.04) * r2, Math.sin(a - 0.04) * r2);
        ctx.stroke();
      }
      ctx.restore();

      ctx.translate(tz.x, tz.y);
      ctx.rotate(timeSec * 1.5);
      ctx.strokeStyle = `rgba(${brightRgb}, ${0.8 + pulse * 0.2})`;
      ctx.lineWidth = 4.5;
      ctx.setLineDash([14, 9]);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
    } else if (
      tz.kind === 'line' &&
      tz.endX !== undefined &&
      tz.endY !== undefined
    ) {
      const w = tz.width ?? 82;
      const dx = tz.endX - tz.x;
      const dy = tz.endY - tz.y;
      const len = Math.max(1, Math.hypot(dx, dy));
      const ang = Math.atan2(dy, dx);

      ctx.translate(tz.x, tz.y);
      ctx.rotate(ang);

      ctx.fillStyle = `rgba(239, 51, 64, ${0.16 + progress * 0.16})`;
      ctx.fillRect(0, -w / 2, len, w);

      ctx.fillStyle = `rgba(255, 70, 82, ${0.28 + progress * 0.32})`;
      ctx.fillRect(0, -w / 2, len * progress, w);

      ctx.fillStyle = `rgba(255, 240, 210, ${0.65 + pulse * 0.35})`;
      ctx.fillRect(Math.max(0, len * progress - 5), -w / 2, 6, w);

      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const chevronSpacing = 52;
      const scroll = (timeSec * 250) % chevronSpacing;
      for (let cx = scroll; cx < len - 18; cx += chevronSpacing) {
        ctx.strokeStyle = 'rgba(239, 51, 64, 0.75)';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(cx - 13, -w * 0.28);
        ctx.lineTo(cx + 9, 0);
        ctx.lineTo(cx - 13, w * 0.28);
        ctx.stroke();

        ctx.strokeStyle = `rgba(255, 238, 210, ${0.6 + pulse * 0.4})`;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(cx - 13, -w * 0.28);
        ctx.lineTo(cx + 9, 0);
        ctx.lineTo(cx - 13, w * 0.28);
        ctx.stroke();
      }

      ctx.strokeStyle = `rgba(255, 110, 120, ${0.8 + pulse * 0.2})`;
      ctx.lineWidth = 3.8;
      ctx.setLineDash([16, 10]);
      ctx.strokeRect(0, -w / 2, len, w);
    }
    ctx.restore();
  }

  // 5. Expanding Layered Cartoon Shockwave Rings
  for (const ring of rings) {
    const ratio = Math.max(0, ring.ttl / Math.max(0.01, ring.maxTtl));
    const radius = Math.max(1, ring.radius);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = ring.color;
    ctx.globalAlpha = ratio * 0.85;
    ctx.lineWidth = Math.max(1.5, ring.lineWidth * ratio);
    ctx.beginPath();
    ctx.arc(ring.x, ring.y, radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#FFFFFF';
    ctx.globalAlpha = ratio * 0.55;
    ctx.lineWidth = Math.max(1, ring.lineWidth * ratio * 0.38);
    ctx.beginPath();
    ctx.arc(ring.x, ring.y, Math.max(1, radius - 3), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 6. Auto-Aim Targeting Reticle beneath targeted enemy
  if (player.targetEnemyId && !player.dead) {
    const target = enemies.find((e) => e.id === player.targetEnemyId);
    if (target) {
      ctx.save();
      ctx.translate(target.x, target.y + target.radius * 0.45);
      ctx.scale(1, 0.55);
      const pulse = 1 + Math.sin(timeSec * 12) * 0.08;
      const rr = Math.max(16, (target.radius + 12) * pulse);
      ctx.strokeStyle = '#FF6B2B';
      ctx.lineWidth = 3.6;
      ctx.setLineDash([9, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, rr, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + timeSec * 1.8;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * (rr - 6), Math.sin(a) * (rr - 6));
        ctx.lineTo(Math.cos(a) * (rr + 8), Math.sin(a) * (rr + 8));
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // 7. Pickups: Crisp Proportional Hover, Inverse-Height Ground Shadow, Specular Shine & Color Halo
  for (const item of pickups) {
    if (
      item.x < camX - 60 ||
      item.x > camX + viewW + 60 ||
      item.y < camY - 60 ||
      item.y > camY + viewH + 60
    ) {
      continue;
    }
    const spawnLift = Math.max(0, item.spawnZ ?? 0);
    const hoverNorm = 0.5 + 0.5 * Math.sin(timeSec * 4.8 + item.bobPhase); // 0..1
    const hoverY = -3 - hoverNorm * 6.5 - spawnLift;
    const totalLift = hoverNorm * 6.5 + spawnLift;
    const shadowScale = Math.max(0.55, 1.08 - totalLift * 0.018);
    const haloPulse = 0.84 + 0.16 * Math.sin(timeSec * 6.2 + item.bobPhase);

    // Color-coded restrained pulsing bloom halo on ground
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const haloColor =
      item.kind === 'coin'
        ? 'rgba(255, 204, 64, 0.28)'
        : item.kind === 'medkit'
          ? 'rgba(46, 229, 139, 0.34)'
          : item.kind === 'magnet'
            ? 'rgba(56, 189, 248, 0.38)'
            : 'rgba(34, 229, 246, 0.32)';
    const hRad =
      (item.kind === 'medkit' || item.kind === 'magnet' ? 29 : 25) * haloPulse;
    const hGrad = ctx.createRadialGradient(
      item.x,
      item.y + 8,
      2,
      item.x,
      item.y + 8,
      hRad,
    );
    hGrad.addColorStop(0, haloColor);
    hGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = hGrad;
    ctx.beginPath();
    ctx.ellipse(item.x, item.y + 8, hRad, hRad * 0.56, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Two-layer ground shadow scaled inversely with hover & bounce height
    drawGroundedShadow(
      ctx,
      item.x,
      item.y + 10,
      11.5 * shadowScale,
      4.8 * shadowScale,
      {
        castScale: 1.2,
        contactAlpha: 0.44 * shadowScale,
        castAlpha: 0.22 * shadowScale,
        offsetScale: 0.7,
        aoAlpha: 0.14 * shadowScale,
      },
    );

    // Curving luminous magnetic attraction streak when magnetized
    if (item.magnetized && item.trail && item.trail.length > 1) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const trailColor =
        item.kind === 'coin'
          ? '#FFC93C'
          : item.kind === 'medkit'
            ? '#2EE58B'
            : '#22E5F6';
      for (let i = 1; i < item.trail.length; i++) {
        const p0 = item.trail[i - 1];
        const p1 = item.trail[i];
        const frac = 1 - i / item.trail.length;
        ctx.strokeStyle = trailColor;
        ctx.globalAlpha = frac * 0.76;
        ctx.lineWidth = Math.max(1.5, 6.4 * frac);
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
      }
      ctx.restore();
    }

    const drawPickupSprite = (
      imgKey: string,
      w: number,
      h: number,
      fallback: (c: CanvasRenderingContext2D) => void,
    ) => {
      ctx.save();
      ctx.translate(item.x, item.y + 8 + hoverY);
      const tilt = Math.sin(timeSec * 3.4 + item.bobPhase) * 0.08;
      ctx.rotate(tilt);
      drawFootAnchoredStaticSprite(ctx, assets[imgKey], w, h, fallback);

      // Sweeping diagonal specular shine glint across pickup every ~2.4s
      const glintCycle = (timeSec * 0.85 + item.bobPhase * 0.37) % 2.4;
      if (glintCycle < 0.42) {
        const gFrac = glintCycle / 0.42;
        const gx = (-0.5 + gFrac * 1.0) * w;
        const gy = -h * 0.55 + (-0.25 + gFrac * 0.5) * h * 0.4;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = Math.sin(gFrac * Math.PI) * 0.82;
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(gx, gy, Math.max(2, w * 0.13), 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(gx - 5, gy);
        ctx.lineTo(gx + 5, gy);
        ctx.moveTo(gx, gy - 5);
        ctx.lineTo(gx, gy + 5);
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    };

    if (item.kind === 'xp') {
      // Translucent faceted XP Crystal with restrained additive cyan core bloom & smooth float
      const cw = getConfig('assetXpCrystalWidth');
      const ch = getConfig('assetXpCrystalHeight');
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const crysR = 20 * haloPulse;
      const cGrad = ctx.createRadialGradient(
        item.x,
        item.y + 8 + hoverY - ch * 0.48,
        2,
        item.x,
        item.y + 8 + hoverY - ch * 0.48,
        crysR,
      );
      cGrad.addColorStop(0, 'rgba(140, 248, 255, 0.34)');
      cGrad.addColorStop(0.55, 'rgba(34, 229, 246, 0.14)');
      cGrad.addColorStop(1, 'rgba(34, 229, 246, 0)');
      ctx.fillStyle = cGrad;
      ctx.beginPath();
      ctx.arc(item.x, item.y + 8 + hoverY - ch * 0.48, crysR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      drawPickupSprite('item_xp_crystal', cw, ch, (c) => {
        c.fillStyle = THEME.colors.xpCyan;
        c.beginPath();
        c.moveTo(0, -24);
        c.lineTo(8, -12);
        c.lineTo(0, 0);
        c.lineTo(-8, -12);
        c.closePath();
        c.fill();
      });
    } else if (item.kind === 'coin') {
      // Metallic Brushed-Gold Coin with 3D horizontal cosine spin, rim edge & face-on specular gleam!
      const cw = getConfig('assetCoinWidth');
      const ch = getConfig('assetCoinHeight');
      const spinPhase = timeSec * 4.4 + item.bobPhase * 1.9;
      const spinCos = Math.cos(spinPhase);
      const absCos = Math.abs(spinCos);
      const spinScaleX = 0.2 + 0.8 * absCos;

      ctx.save();
      ctx.translate(item.x, item.y + 8 + hoverY);

      // Subtle golden milled-edge thickness strip when turning edge-on
      if (absCos < 0.72) {
        const edgeOff = (spinCos >= 0 ? -1 : 1) * (1 - absCos) * 2.8;
        ctx.fillStyle = '#B45309';
        ctx.strokeStyle = '#12161F';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(
          edgeOff,
          -ch * 0.5,
          Math.max(2.2, cw * 0.44 * spinScaleX),
          ch * 0.46,
          0,
          0,
          Math.PI * 2,
        );
        ctx.fill();
        ctx.stroke();
      }

      ctx.save();
      ctx.scale(spinScaleX, 1);
      drawFootAnchoredStaticSprite(ctx, assets['item_gold_coin'], cw, ch, (c) => {
        c.fillStyle = THEME.colors.goldCoin;
        c.beginPath();
        c.arc(0, -12, 10, 0, Math.PI * 2);
        c.fill();
      });
      ctx.restore();

      // Metallic specular gleam flash right at face-on rotation angle!
      if (absCos > 0.88) {
        const flashStrength = (absCos - 0.88) / 0.12;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = flashStrength * 0.78;
        const gx = spinCos > 0 ? -cw * 0.14 : cw * 0.14;
        const gy = -ch * 0.62;
        ctx.fillStyle = '#FEF9C3';
        ctx.beginPath();
        ctx.arc(gx, gy, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(gx - 6, gy);
        ctx.lineTo(gx + 6, gy);
        ctx.moveTo(gx, gy - 6);
        ctx.lineTo(gx, gy + 6);
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    } else if (item.kind === 'medkit') {
      drawPickupSprite(
        'item_medkit',
        getConfig('assetMedkitWidth'),
        getConfig('assetMedkitHeight'),
        (c) => {
          c.fillStyle = THEME.colors.healEmerald;
          c.fillRect(-12, -22, 24, 20);
        },
      );
    } else if (item.kind === 'magnet') {
      ctx.save();
      ctx.translate(item.x, item.y + hoverY);
      ctx.fillStyle = '#38BDF8';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0F172A';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('M', 0, 1);
      ctx.restore();
    }
  }

  // 8. Y-Sorted Renderables based on true foot/base Y coordinate
  type DrawItem = {y: number; draw: () => void};
  const yList: DrawItem[] = [];

  collectPerimeterBuildings(
    yList,
    ctx,
    assets,
    arenaSize,
    camX,
    camY,
    viewW,
    viewH,
  );

  for (const prop of props) {
    if (prop.destroyed) continue;
    if (
      prop.x < camX - 190 ||
      prop.x > camX + viewW + 190 ||
      prop.y < camY - 210 ||
      prop.y > camY + viewH + 210
    ) {
      continue;
    }
    const propBaseY =
      prop.kind === 'car'
        ? prop.y + 24
        : prop.kind === 'planter'
          ? prop.y + 26
          : prop.kind === 'lamp'
            ? prop.y + 8
            : prop.y + prop.radius * 0.65;
    yList.push({
      y: propBaseY,
      draw: () => drawProp(ctx, prop, propBaseY, assets, timeSec),
    });
  }

  const getLampWarmth = (wx: number, wy: number): number => {
    let warmth = 0;
    for (const lp of activeLampPools) {
      const dx = (wx - lp.x) / Math.max(1, lp.rx);
      const dy = (wy - lp.y) / Math.max(1, lp.ry);
      const d2 = dx * dx + dy * dy;
      if (d2 < 1) {
        warmth = Math.max(warmth, 1 - d2);
      }
    }
    return warmth;
  };

  for (const enemy of enemies) {
    if (
      enemy.x < camX - 210 ||
      enemy.x > camX + viewW + 210 ||
      enemy.y < camY - 210 ||
      enemy.y > camY + viewH + 210
    ) {
      continue;
    }
    const enemyFeetY = enemy.y + enemy.radius * 0.68;
    const lampWarmth = getLampWarmth(enemy.x, enemy.y);
    yList.push({
      y: enemyFeetY,
      draw: () =>
        drawEnemy(ctx, enemy, enemyFeetY, assets, botRenderer, timeSec, lampWarmth),
    });
  }

  for (const pop of defeatPops) {
    if (
      pop.x < camX - 180 ||
      pop.x > camX + viewW + 180 ||
      pop.y < camY - 180 ||
      pop.y > camY + viewH + 180
    ) {
      continue;
    }
    yList.push({
      y: pop.y + pop.radius * 0.68,
      draw: () => drawDefeatPop(ctx, pop, assets, botRenderer),
    });
  }

  const playerFeetY = player.y + 22;
  const playerLampWarmth = getLampWarmth(player.x, player.y);
  yList.push({
    y: playerFeetY,
    draw: () =>
      drawPlayer(
        ctx,
        player,
        playerFeetY,
        weaponId,
        costumeId,
        assets,
        playerRenderer,
        timeSec,
        playerLampWarmth,
      ),
  });

  // Companion Mini-Drone with tight alpha-bound anchoring & smooth hover bob
  const droneStacks = player.upgrades.companion_drone ?? 0;
  if (droneStacks > 0 && !player.dead) {
    const orbitR = 68;
    const dx = player.x + Math.cos(player.droneAngle) * orbitR;
    const dy = player.y + Math.sin(player.droneAngle) * orbitR - 18;
    const droneGroundY = dy + 28;
    yList.push({
      y: droneGroundY,
      draw: () => {
        const w = getConfig('assetCompanionDroneWidth');
        const h = getConfig('assetCompanionDroneHeight');
        const hoverNorm = 0.5 + 0.5 * Math.sin(timeSec * 6.8);
        const hover = -hoverNorm * 8;
        const tilt = Math.cos(player.droneAngle) * 0.14;
        const jetFlicker = 0.78 + 0.32 * Math.sin(timeSec * 42);
        const shadowS = 1.06 - hoverNorm * 0.2;

        drawGroundedShadow(
          ctx,
          dx,
          droneGroundY,
          15 * shadowS,
          6.2 * shadowS,
          {castAlpha: 0.24, contactAlpha: 0.36},
        );

        // Thruster jet flame beneath drone
        ctx.save();
        ctx.translate(dx, dy + hover + 10);
        ctx.rotate(tilt);
        ctx.globalCompositeOperation = 'lighter';
        const jetH = 12 * jetFlicker;
        const jetGrad = ctx.createLinearGradient(0, 0, 0, jetH + 6);
        jetGrad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
        jetGrad.addColorStop(0.45, 'rgba(34, 229, 246, 0.85)');
        jetGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = jetGrad;
        ctx.beginPath();
        ctx.moveTo(-5.5, 0);
        ctx.lineTo(5.5, 0);
        ctx.lineTo(0, jetH + 5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        ctx.save();
        ctx.translate(dx, dy + hover + 12);
        ctx.rotate(tilt);
        if (!player.facingRight) ctx.scale(-1, 1);
        drawFootAnchoredStaticSprite(
          ctx,
          assets['companion_drone'],
          w,
          h,
          (c) => {
            c.fillStyle = '#38BDF8';
            c.beginPath();
            c.arc(0, -16, 14, 0, Math.PI * 2);
            c.fill();
          },
          {rimColor: '#BAE6FD', rimAlpha: 0.32},
        );
        ctx.restore();
      },
    });
  }

  yList.sort((a, b) => a.y - b.y);
  for (const item of yList) {
    item.draw();
  }

  // 8b. Subtle Living City Atmosphere: Rising Smoke Curls from Wrecked Cars & Damaged Storefronts + Occasional Electrical Sparks
  drawWorldLivingAtmosphere(ctx, props, arenaSize, camX, camY, viewW, viewH, timeSec);

  // 9. Orbiting Sawblades with Luminous Curved Motion-Blur Slash Smears
  const bladeStacks = player.upgrades.orbiting_blades ?? 0;
  if (bladeStacks > 0 && !player.dead) {
    const bladeCount = bladeStacks * 2;
    const orbitR = 88;
    for (let i = 0; i < bladeCount; i++) {
      const a = player.bladeAngle + (i * Math.PI * 2) / bladeCount;
      const bx = player.x + Math.cos(a) * orbitR;
      const by = player.y + Math.sin(a) * orbitR;

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const smearArc = 0.72;
      const segs = 5;
      for (let s = 0; s < segs; s++) {
        const f0 = s / segs;
        const f1 = (s + 1) / segs;
        const ang0 = a - smearArc * (1 - f0);
        const ang1 = a - smearArc * (1 - f1);
        ctx.strokeStyle = s === segs - 1 ? '#FDF2F8' : '#EC4899';
        ctx.globalAlpha = 0.12 + f1 * 0.45;
        ctx.lineWidth = 4 + f1 * 12;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(player.x, player.y, orbitR, ang0, ang1);
        ctx.stroke();
      }
      ctx.restore();

      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(timeSec * 16);
      ctx.fillStyle = 'rgba(236, 72, 153, 0.36)';
      ctx.beginPath();
      ctx.arc(0, 0, 21, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F8FAFC';
      ctx.strokeStyle = '#EC4899';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      const teeth = 8;
      for (let t = 0; t < teeth * 2; t++) {
        const ang = (t * Math.PI) / teeth;
        const rad = t % 2 === 0 ? 15.5 : 9;
        const px = Math.cos(ang) * rad;
        const py = Math.sin(ang) * rad;
        if (t === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#EC4899';
      ctx.beginPath();
      ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // 9b. Crisp Laser Pulses & Piercing Streak Flashes
  for (const beam of laserBeams) {
    const ratio = Math.max(0, beam.ttl / Math.max(0.01, beam.maxTtl));
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    ctx.globalAlpha = ratio * 0.72;
    ctx.strokeStyle = beam.color;
    ctx.lineWidth = Math.max(2, beam.width * (0.6 + 0.6 * ratio));
    ctx.beginPath();
    ctx.moveTo(beam.x1, beam.y1);
    ctx.lineTo(beam.x2, beam.y2);
    ctx.stroke();

    ctx.globalAlpha = ratio * 0.95;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = Math.max(1, beam.width * 0.36 * ratio);
    ctx.stroke();
    ctx.restore();
  }

  // 10. Jagged Animated Chain Lightning & Tactical Blast Electric Tendrils
  for (const arc of lightningArcs) {
    if (arc.points.length < 2) continue;
    const alpha = Math.max(0, arc.ttl / Math.max(0.01, arc.maxTtl));
    const flicker = 0.72 + 0.28 * Math.sin(timeSec * 64 + arc.seed);
    const frameBucket = Math.floor(timeSec * 32);
    const arcColor = arc.color ?? '#38BDF8';

    const buildJaggedPath = (
      a: {x: number; y: number},
      b: {x: number; y: number},
      segOffset: number,
      amp: number,
    ) => {
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.max(1, Math.hypot(dx, dy));
      const nx = -dy / dist;
      const ny = dx / dist;
      const steps = Math.max(3, Math.min(7, Math.round(dist / 34)));
      const out: Array<{x: number; y: number}> = [a];
      for (let s = 1; s < steps; s++) {
        const t = s / steps;
        const hash = Math.sin(
          (arc.seed + segOffset * 17 + s * 31 + frameBucket * 13) * 12.9898,
        );
        const jitter = hash * amp;
        out.push({
          x: a.x + dx * t + nx * jitter,
          y: a.y + dy * t + ny * jitter,
        });
      }
      out.push(b);
      return out;
    };

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (let seg = 0; seg < arc.points.length - 1; seg++) {
      const jag = buildJaggedPath(arc.points[seg], arc.points[seg + 1], seg, 13);

      ctx.globalAlpha = alpha * flicker * 0.58;
      ctx.strokeStyle = arcColor;
      ctx.lineWidth = 9.5;
      ctx.beginPath();
      jag.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      ctx.stroke();

      ctx.globalAlpha = alpha * 0.95;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.8;
      ctx.stroke();

      if (jag.length >= 3) {
        const midPt = jag[Math.floor(jag.length / 2)];
        const bAng =
          Math.atan2(
            arc.points[seg + 1].y - arc.points[seg].y,
            arc.points[seg + 1].x - arc.points[seg].x,
          ) + (seg % 2 === 0 ? 0.65 : -0.65);
        const bLen = 28 + Math.abs(Math.sin(arc.seed + seg * 7)) * 22;
        const midFork = {
          x: midPt.x + Math.cos(bAng + 0.18) * (bLen * 0.55),
          y: midPt.y + Math.sin(bAng + 0.18) * (bLen * 0.55),
        };
        const endFork = {
          x: midPt.x + Math.cos(bAng) * bLen,
          y: midPt.y + Math.sin(bAng) * bLen,
        };
        ctx.globalAlpha = alpha * flicker * 0.72;
        ctx.strokeStyle = arcColor;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(midPt.x, midPt.y);
        ctx.lineTo(midFork.x, midFork.y);
        ctx.lineTo(endFork.x, endFork.y);
        ctx.stroke();

        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
    }

    if (arc.branches) {
      for (const br of arc.branches) {
        if (br.length < 2) continue;
        ctx.globalAlpha = alpha * flicker * 0.75;
        ctx.strokeStyle = arcColor;
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        br.forEach((pt, idx) => {
          if (idx === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        });
        ctx.stroke();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // 11. Projectiles: Tapered Glowing Bullet Tracers & Vivid Rim-Lit Enemy Orbs
  for (const proj of projectiles) {
    if (
      proj.x < camX - 80 ||
      proj.x > camX + viewW + 80 ||
      proj.y < camY - 80 ||
      proj.y > camY + viewH + 80
    ) {
      continue;
    }
    ctx.save();
    const spd = Math.max(1, Math.hypot(proj.vx, proj.vy));
    const dirX = proj.vx / spd;
    const dirY = proj.vy / spd;

    if (proj.fromPlayer) {
      const tailLen = proj.isCrit ? 44 : 32;
      const tailPt =
        proj.trail.length > 1
          ? proj.trail[proj.trail.length - 1]
          : {x: proj.x - dirX * tailLen, y: proj.y - dirY * tailLen};
      const tx =
        Math.hypot(proj.x - tailPt.x, proj.y - tailPt.y) > 8
          ? tailPt.x
          : proj.x - dirX * tailLen;
      const ty =
        Math.hypot(proj.x - tailPt.x, proj.y - tailPt.y) > 8
          ? tailPt.y
          : proj.y - dirY * tailLen;
      const perpX = -dirY;
      const perpY = dirX;
      const halfW = proj.isCrit ? 5.8 : 4.2;

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      if (proj.trail.length >= 2) {
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (let i = 1; i < proj.trail.length; i++) {
          const p0 = proj.trail[i - 1];
          const p1 = proj.trail[i];
          const frac = 1 - i / proj.trail.length;
          ctx.strokeStyle = proj.glowColor;
          ctx.globalAlpha = frac * 0.65;
          ctx.lineWidth = Math.max(1.5, halfW * 2.1 * frac);
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();
        }
      }
      const grad = ctx.createLinearGradient(tx, ty, proj.x, proj.y);
      grad.addColorStop(0, 'rgba(255, 140, 26, 0)');
      grad.addColorStop(0.42, proj.glowColor);
      grad.addColorStop(0.8, '#FFD275');
      grad.addColorStop(1, '#FFFBEB');
      ctx.globalAlpha = 0.95;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(proj.x + perpX * halfW, proj.y + perpY * halfW);
      ctx.lineTo(proj.x + dirX * 9, proj.y + dirY * 9);
      ctx.lineTo(proj.x - perpX * halfW, proj.y - perpY * halfW);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Warm tapered fiery gold bullet tip with crisp dark-umber comic outline
      ctx.save();
      ctx.translate(proj.x, proj.y);
      ctx.rotate(Math.atan2(dirY, dirX));
      const tipRx = Math.max(3.6, proj.radius * 1.38);
      const tipRy = Math.max(2.1, proj.radius * 0.78);
      ctx.fillStyle = proj.color;
      ctx.strokeStyle = '#3B1806';
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.ellipse(0, 0, tipRx, tipRy, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FFFBEB';
      ctx.beginPath();
      ctx.ellipse(tipRx * 0.22, 0, tipRx * 0.52, tipRy * 0.48, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else {
      const tailLen = 20;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const glowR = Math.max(6, proj.radius + 9);
      const g = ctx.createRadialGradient(proj.x, proj.y, 2, proj.x, proj.y, glowR);
      g.addColorStop(0, proj.glowColor);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(proj.x, proj.y, glowR, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = proj.glowColor;
      ctx.globalAlpha = 0.65;
      ctx.lineWidth = Math.max(3, proj.radius * 1.15);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(proj.x - dirX * tailLen, proj.y - dirY * tailLen);
      ctx.lineTo(proj.x, proj.y);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = proj.color;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(proj.x, proj.y, Math.max(3, proj.radius), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // 12. Particles
  for (const pt of particles) {
    if (
      pt.x < camX - 60 ||
      pt.x > camX + viewW + 60 ||
      pt.y < camY - 60 ||
      pt.y > camY + viewH + 60
    ) {
      continue;
    }
    const ratio = Math.max(0, pt.ttl / Math.max(0.01, pt.maxTtl));
    ctx.save();

    if (pt.shape === 'shell') {
      if (pt.groundY !== undefined) {
        ctx.fillStyle = `rgba(0, 0, 0, ${0.34 * ratio})`;
        ctx.beginPath();
        ctx.ellipse(pt.x, pt.groundY + 3, 4.8, 2.1, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = Math.min(1, ratio * 1.8) * pt.alpha;
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.rotation);
      // Rich two-tone tumbling golden brass casing with crisp rim & spinning glint
      ctx.fillStyle = '#D98218';
      ctx.fillRect(-4.5, -2.1, 9, 4.2);
      ctx.fillStyle = '#FFD275';
      ctx.fillRect(-4.5, -2.1, 9, 2.2);
      ctx.strokeStyle = '#5C2B08';
      ctx.lineWidth = 1.05;
      ctx.strokeRect(-4.5, -2.1, 9, 4.2);
      ctx.fillStyle = '#FFFBEB';
      ctx.fillRect(-2.8, -1.5, 4.8, 1.15);
      // Metallic golden glint flash at tumbling specular angles
      if (Math.abs(Math.sin(pt.rotation * 2)) > 0.88) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = '#FFFBEB';
        ctx.beginPath();
        ctx.arc(0, 0, 2.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else if (pt.shape === 'flash') {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = ratio * pt.alpha;
      const r = Math.max(2, pt.size * (1.25 - 0.55 * ratio));
      const g = ctx.createRadialGradient(pt.x, pt.y, 1, pt.x, pt.y, r);
      g.addColorStop(0, '#FFFFFF');
      g.addColorStop(0.45, pt.color);
      g.addColorStop(1, 'rgba(255, 140, 40, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
      ctx.fill();
    } else if (pt.shape === 'spark') {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = ratio * pt.alpha;
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = Math.max(1.5, pt.size * 0.45);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(pt.x, pt.y);
      ctx.lineTo(pt.x - pt.vx * 0.045, pt.y - pt.vy * 0.045);
      ctx.stroke();
    } else if (pt.shape === 'splinter') {
      ctx.globalAlpha = Math.min(1, ratio * 1.4) * pt.alpha;
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.rotation);
      const len = Math.max(4, pt.size * 1.8);
      const thick = Math.max(2, pt.size * 0.55);
      ctx.fillStyle = pt.color;
      ctx.strokeStyle = '#451A03';
      ctx.lineWidth = 1.2;
      ctx.fillRect(-len / 2, -thick / 2, len, thick);
      ctx.strokeRect(-len / 2, -thick / 2, len, thick);
    } else if (pt.shape === 'star') {
      ctx.globalAlpha = ratio * pt.alpha;
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.rotation);
      const r = Math.max(1, pt.size * (0.65 + 0.52 * ratio));
      ctx.fillStyle = pt.color;
      ctx.strokeStyle = pt.secondaryColor ?? '#12161F';
      ctx.lineWidth = pt.secondaryColor ? 2.1 : 1.6;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        const rad = i % 2 === 0 ? r : r * 0.42;
        const sx = Math.cos(a) * rad;
        const sy = Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Bright hot white-gold center pip on fiery impact starbursts
      if (pt.secondaryColor) {
        ctx.fillStyle = '#FFFBEB';
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(1, r * 0.28), 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (pt.shape === 'smoke') {
      const easeOut = 1 - Math.pow(1 - ratio, 2);
      ctx.globalAlpha = Math.min(1, easeOut * 1.15) * pt.alpha * 0.94;
      ctx.translate(pt.x, pt.y);
      const r = Math.max(1.5, pt.size * (1.52 - 0.55 * ratio));
      ctx.fillStyle = pt.color;
      ctx.strokeStyle = '#12161F';
      ctx.lineWidth = Math.max(1.4, Math.min(3, r * 0.14));
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = pt.secondaryColor ?? 'rgba(255, 248, 220, 0.34)';
      ctx.beginPath();
      ctx.arc(-r * 0.22, -r * 0.24, Math.max(0.8, r * 0.52), 0, Math.PI * 2);
      ctx.fill();
    } else if (pt.shape === 'dust') {
      ctx.globalAlpha = ratio * pt.alpha * 0.72;
      ctx.translate(pt.x, pt.y);
      const r = Math.max(1, pt.size * (1.35 - 0.4 * ratio));
      ctx.fillStyle = pt.color;
      ctx.strokeStyle = 'rgba(18, 22, 31, 0.28)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (pt.shape === 'ember') {
      ctx.globalCompositeOperation = 'lighter';
      const flicker = 0.65 + 0.35 * Math.sin(timeSec * 36 + pt.rotation);
      ctx.globalAlpha = ratio * pt.alpha * flicker;
      const r = Math.max(1.2, pt.size * (0.45 + 0.65 * ratio));
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, r * 1.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, r * 0.85, 0, Math.PI * 2);
      ctx.fill();
    } else if (pt.shape === 'snowflake') {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = ratio * pt.alpha;
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.rotation);
      const r = Math.max(2, pt.size * (0.7 + 0.4 * ratio));
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = 1.8;
      ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(-Math.cos(a) * r, -Math.sin(a) * r);
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        ctx.stroke();
      }
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(1, r * 0.28), 0, Math.PI * 2);
      ctx.fill();
    } else if (pt.shape === 'clip') {
      // Tiny dark-metal tactical magazine dropped between bursts (purely visual)
      if (pt.groundY !== undefined) {
        ctx.fillStyle = `rgba(0, 0, 0, ${0.3 * ratio})`;
        ctx.beginPath();
        ctx.ellipse(pt.x, pt.groundY + 3, 5.5, 2.2, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = Math.min(1, ratio * 1.8) * pt.alpha;
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.rotation);
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 1.2;
      ctx.fillRect(-5, -2.5, 10, 5);
      ctx.strokeRect(-5, -2.5, 10, 5);
      ctx.fillStyle = '#94A3B8';
      ctx.fillRect(-3.5, -1.6, 5, 1.4);
    } else if (pt.shape === 'debris') {
      // Directional concrete/metal debris chip from bullet hits on cover & walls
      ctx.globalAlpha = Math.min(1, ratio * 1.5) * pt.alpha;
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.rotation);
      const s = Math.max(2.5, pt.size);
      ctx.fillStyle = pt.color;
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-s, -s * 0.5);
      ctx.lineTo(s * 0.8, -s * 0.7);
      ctx.lineTo(s, s * 0.6);
      ctx.lineTo(-s * 0.6, s * 0.7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (pt.shape === 'confetti') {
      ctx.globalAlpha = Math.min(1, ratio * 1.6) * pt.alpha;
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.rotation);
      const flip = Math.cos(timeSec * 12 + pt.rotation);
      ctx.scale(1, Math.max(0.25, Math.abs(flip)));
      const w = Math.max(4, pt.size * 1.45);
      const h = Math.max(2.5, pt.size * 0.72);
      ctx.fillStyle = pt.color;
      ctx.strokeStyle = '#12161F';
      ctx.lineWidth = 1;
      ctx.fillRect(-w / 2, -h / 2, w, h);
      ctx.strokeRect(-w / 2, -h / 2, w, h);
    } else {
      ctx.globalAlpha = ratio * pt.alpha;
      const r = Math.max(1, pt.size * ratio);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 13. Springy Elastic Floating Damage & Heal Numbers
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const ft of floatingTexts) {
    const ratio = Math.max(0, ft.ttl / Math.max(0.01, ft.maxTtl));
    const age = 1 - ratio;
    let pop = 1;
    if (age < 0.22) {
      const t = age / 0.22;
      pop = 0.55 + Math.sin(t * Math.PI * 0.78) * 0.85;
    } else {
      pop = 1 + Math.max(0, (0.35 - age) * 0.6);
    }
    const alpha = Math.min(1, ratio * 1.6);
    const fontSize = Math.round(18 * ft.scale * pop);
    ctx.globalAlpha = alpha;

    if (ft.isCrit) {
      ctx.save();
      ctx.translate(ft.x, ft.y);
      ctx.rotate(age * 0.35);
      const starR = Math.max(14, fontSize * 0.92);
      ctx.fillStyle = '#F97316';
      ctx.strokeStyle = '#12161F';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        const rad = i % 2 === 0 ? starR : starR * 0.56;
        const sx = Math.cos(a) * rad;
        const sy = Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    ctx.font = `900 ${fontSize}px 'Fredoka', sans-serif`;
    ctx.strokeStyle = '#12161F';
    ctx.lineWidth = ft.isCrit ? 5 : 4.2;
    ctx.lineJoin = 'round';
    ctx.strokeText(ft.text, ft.x, ft.y);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
  }
  ctx.restore();

  ctx.restore(); // exit world camera transform

  // 14. Atmospheric Environmental Depth
  drawAmbientAtmosphere(ctx, viewW, viewH, camX, camY, timeSec, false);
  drawGoldenHourLightingAndVignette(ctx, viewW, viewH);

  // 15. Cinematic finishing pass: bloom, split-tone grade, grain, impact flash
  //     and a low-HP danger heartbeat. The blast flash timer was previously
  //     simulated but never rendered, so this finally connects that juice.
  const hpRatio = player.maxHp > 0 ? player.hp / player.maxHp : 1;
  const blastFlash = clamp01(player.blastFlashTimer / 0.45);
  const danger = player.dead
    ? 0.85
    : hpRatio < 0.34
      ? clamp01((0.34 - hpRatio) / 0.34)
      : 0;
  const hurtRatio =
    hpRatio > 0
      ? clamp01(player.invulnTimer / Math.max(0.05, getConfig('invulnDuration')))
      : 0;

  applyCinematicPostProcess(ctx, viewW, viewH, timeSec, {
    bloom: 0.78,
    grade: 0.9,
    grain: 0.55,
    flash: Math.max(blastFlash * 0.95, hurtRatio * 0.16),
    flashX: player.x - camX,
    flashY: player.y - camY,
    flashColor: `rgba(120, 240, 255, ALPHA)`,
    danger,
    hurt: hurtRatio * 0.7,
    vignette: 0.12,
  });

  // 16. Screen-space off-screen Boss & Elite warning arrows
  drawOffscreenIndicators(ctx, viewW, viewH, camX, camY, enemies, timeSec);
}

/**
 * Perimeter Ruined City Storefronts with deep angled 2.5D architectural cast shadows
 * grounding every building firmly onto the adjacent sidewalks and roadways.
 */
function collectPerimeterBuildings(
  yList: Array<{y: number; draw: () => void}>,
  ctx: CanvasRenderingContext2D,
  assets: Record<string, HTMLImageElement | null>,
  arenaSize: number,
  camX: number,
  camY: number,
  viewW: number,
  viewH: number,
): void {
  const bw = getConfig('assetBuildingRuinWidth');
  const bh = getConfig('assetBuildingRuinHeight');
  const step = 212;

  const pushBuilding = (x: number, y: number, flipX: boolean, sortY: number) => {
    if (
      x < camX - bw - 60 ||
      x > camX + viewW + bw + 60 ||
      y < camY - bh - 60 ||
      y > camY + viewH + bh + 60
    ) {
      return;
    }
    const viewCx = camX + viewW * 0.5;
    const viewCy = camY + viewH * 0.5;
    // Subtle 2.5D parallax shift on upper roof/parapet only (base stays 100% locked to curb!)
    const parX = Math.max(-12, Math.min(12, (x - viewCx) * 0.018));
    const parY = Math.max(-8, Math.min(8, (y - viewCy) * 0.012));

    yList.push({
      y: sortY,
      draw: () => {
        ctx.save();
        // Deep 2.5D angled architectural cast facade shadow onto surrounding pavement
        ctx.fillStyle = 'rgba(5, 9, 18, 0.4)';
        ctx.beginPath();
        ctx.moveTo(x - bw * 0.46, y - 4);
        ctx.lineTo(x + bw * 0.48, y - 10);
        ctx.lineTo(x + bw * 0.66, y + 40);
        ctx.lineTo(x - bw * 0.24, y + 46);
        ctx.closePath();
        ctx.fill();

        // Tight foundation contact shadow + ambient occlusion halo under brick base
        drawGroundedShadow(ctx, x, y + 4, bw * 0.48, 24, {
          castScale: 1.26,
          contactAlpha: 0.6,
          castAlpha: 0.32,
          aoAlpha: 0.34,
          aoScale: 1.56,
        });

        const img = assets['prop_city_building_ruin'];
        if (img && img.complete && img.naturalWidth > 0) {
          const bounds = getSpriteAlphaBounds(img);
          const drawLeft = -bounds.centerX * bw;
          const drawTop = -bounds.maxY * bh;
          const splitNorm = 0.46; // upper 46% parapet/roofline gets subtle 2.5D parallax lean
          const srcSplitY = Math.round(img.naturalHeight * splitNorm);
          const dstSplitY = drawTop + bh * splitNorm;

          // Lower ground-floor brick storefront locked firmly to foundation
          ctx.save();
          ctx.translate(x, y + 6);
          if (flipX) ctx.scale(-1, 1);
          ctx.drawImage(
            img,
            0,
            srcSplitY,
            img.naturalWidth,
            img.naturalHeight - srcSplitY,
            drawLeft,
            dstSplitY,
            bw,
            bh * (1 - splitNorm),
          );
          ctx.restore();

          // Upper damaged roofline/parapet shifted gently by camera-relative 2.5D parallax
          ctx.save();
          ctx.translate(x + parX, y + 6 + parY);
          if (flipX) ctx.scale(-1, 1);
          const overlapSrc = Math.min(img.naturalHeight - srcSplitY, 18);
          const overlapDst = (overlapSrc / img.naturalHeight) * bh;
          ctx.drawImage(
            img,
            0,
            0,
            img.naturalWidth,
            srcSplitY + overlapSrc,
            drawLeft,
            drawTop,
            bw,
            bh * splitNorm + overlapDst,
          );
          ctx.restore();
        } else {
          ctx.translate(x, y + 6);
          if (flipX) ctx.scale(-1, 1);
          ctx.fillStyle = '#523B35';
          ctx.fillRect(-bw / 2, -bh * 0.8, bw, bh * 0.8);
        }
        ctx.restore();
      },
    });
  };

  for (let x = 110; x <= arenaSize - 110; x += step) {
    if (Math.abs(x - arenaSize / 2) < 165) continue;
    pushBuilding(x, 82, Math.round(x / step) % 2 === 1, 78);
  }

  for (let x = 110; x <= arenaSize - 110; x += step) {
    if (Math.abs(x - arenaSize / 2) < 165) continue;
    pushBuilding(
      x,
      arenaSize + 86,
      Math.round(x / step) % 2 === 0,
      arenaSize + 92,
    );
  }

  for (let y = 260; y <= arenaSize - 180; y += step) {
    if (Math.abs(y - arenaSize / 2) < 165) continue;
    pushBuilding(6, y, false, y);
    pushBuilding(arenaSize - 6, y, true, y);
  }
}

function drawProp(
  ctx: CanvasRenderingContext2D,
  prop: PropSim,
  baseY: number,
  assets: Record<string, HTMLImageElement | null>,
  timeSec: number,
): void {
  ctx.save();

  const squash = prop.impactSquash > 0.005 ? prop.impactSquash : 0;
  const hitWobble =
    squash > 0 ? Math.sin(timeSec * 68 + prop.x) * squash * 3.5 : 0;

  // --- 1. ABANDONED CAR: Tire AO halo + directional shadow + animated windshield glint ---
  if (prop.kind === 'car') {
    const w = getConfig('assetAbandonedCarWidth');
    const h = getConfig('assetAbandonedCarHeight');
    drawGroundedShadow(ctx, prop.x, baseY - 2, w * 0.45, h * 0.22, {
      castScale: 1.28,
      contactAlpha: 0.62,
      castAlpha: 0.36,
      aoAlpha: 0.34,
      aoScale: 1.54,
    });

    ctx.translate(prop.x + hitWobble * 0.4, baseY);
    if (squash > 0) {
      ctx.scale(1 + squash * 0.04, 1 - squash * 0.03);
    }
    if (prop.flipX) ctx.scale(-1, 1);

    const img = assets['prop_abandoned_car'];
    drawFootAnchoredStaticSprite(
      ctx,
      img,
      w,
      h,
      (c) => {
        c.fillStyle = '#3E7A82';
        c.fillRect(-w * 0.42, -h * 0.65, w * 0.84, h * 0.65);
      },
      {rimColor: '#FEF3C7', rimAlpha: 0.16},
    );

    // Subtle animated sunset sun-glint sweeping across cracked car windshield
    const glintPhase = (timeSec * 0.45 + prop.x * 0.005) % 4.5;
    if (glintPhase < 0.65) {
      const f = glintPhase / 0.65;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = Math.sin(f * Math.PI) * 0.48;
      const gx = -w * 0.06 + f * w * 0.24;
      const gy = -h * 0.58 - f * h * 0.06;
      ctx.strokeStyle = '#FEF9C3';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(gx - 10, gy + 12);
      ctx.lineTo(gx + 10, gy - 12);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
    return;
  }

  // --- 2. OVERGROWN PLANTER TREE: 100% Rock-Solid Stone Planter + Swaying Canopy Only! ---
  if (prop.kind === 'planter') {
    const w = getConfig('assetPlanterTreeWidth');
    const h = getConfig('assetPlanterTreeHeight');

    // Stone planter grounding shadow + soft dappled leaf canopy shadows on pavement
    drawGroundedShadow(ctx, prop.x, baseY - 2, w * 0.44, h * 0.19, {
      castScale: 1.28,
      contactAlpha: 0.5,
      castAlpha: 0.3,
    });
    const canopyShift = Math.sin(timeSec * 1.85 + prop.x * 0.017) * 3.5;
    ctx.fillStyle = 'rgba(10, 22, 14, 0.24)';
    ctx.beginPath();
    ctx.ellipse(
      prop.x + 22 + canopyShift,
      baseY - 6,
      w * 0.36,
      h * 0.16,
      -0.08,
      0,
      Math.PI * 2,
    );
    ctx.fill();

    ctx.translate(prop.x, baseY);
    if (prop.flipX) ctx.scale(-1, 1);

    const img = assets['prop_city_planter_tree'];
    if (img && img.complete && img.naturalWidth > 0) {
      const bounds = getSpriteAlphaBounds(img);
      const drawLeft = -bounds.centerX * w;
      const drawTop = -bounds.maxY * h;
      const splitNorm = 0.57; // upper 57% is tree crown/branches, lower 43% is rock-solid stone planter
      const srcSplitY = Math.round(img.naturalHeight * splitNorm);
      const dstSplitY = drawTop + h * splitNorm;

      // Pass A: Upper tree canopy sways gently around the trunk-rim hinge (dstSplitY)
      const sway = Math.sin(timeSec * 1.85 + prop.x * 0.017) * 0.042;
      ctx.save();
      ctx.translate(0, dstSplitY);
      ctx.transform(1, 0, sway, 1, 0, 0);
      // Slight overlap (+3px) at seam so zero hairline gap appears while swaying
      const overlapSrc = Math.min(img.naturalHeight - srcSplitY, 18);
      const overlapDst = (overlapSrc / img.naturalHeight) * h;
      ctx.drawImage(
        img,
        0,
        0,
        img.naturalWidth,
        srcSplitY + overlapSrc,
        drawLeft,
        -h * splitNorm,
        w,
        h * splitNorm + overlapDst,
      );
      ctx.restore();

      // Pass B: Lower stone planter box rendered 100% locked to the pavement (ZERO sway!)
      ctx.drawImage(
        img,
        0,
        srcSplitY,
        img.naturalWidth,
        img.naturalHeight - srcSplitY,
        drawLeft,
        dstSplitY,
        w,
        h * (1 - splitNorm),
      );
    } else {
      ctx.fillStyle = '#64748B';
      ctx.fillRect(-34, -26, 68, 26);
      ctx.fillStyle = '#4B8E56';
      ctx.beginPath();
      ctx.arc(0, -68, 36, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
    return;
  }

  // --- 3. GLOWING STREETLAMP: Exact Curb Base Grounding + Breathing Amber Lantern Bloom ---
  if (prop.kind === 'lamp') {
    const w = getConfig('assetStreetLampWidth');
    const h = getConfig('assetStreetLampHeight');

    drawGroundedShadow(ctx, prop.x, baseY, 19, 7.2, {
      castScale: 1.4,
      contactAlpha: 0.56,
      castAlpha: 0.34,
    });

    ctx.translate(prop.x, baseY);
    if (prop.flipX) ctx.scale(-1, 1);

    const img = assets['prop_street_lamp'];
    if (img && img.complete && img.naturalWidth > 0) {
      const bounds = getSpriteAlphaBounds(img);
      // Iron post base sits at x ≈ 30% of image width; anchor pole directly at (0, 0)
      const poleAnchorX = -0.3 * w;
      const baseTopY = -bounds.maxY * h;
      ctx.drawImage(img, poleAnchorX, baseTopY, w, h);

      // Warm breathing amber lantern bloom centered accurately on the glass lantern housing
      const breathe = 0.92 + 0.08 * Math.sin(timeSec * 4.4 + prop.y * 0.09);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const lx = poleAnchorX + w * 0.76;
      const ly = baseTopY + h * 0.23;
      const bloomR = 40 * breathe;
      const lGrad = ctx.createRadialGradient(lx, ly, 2, lx, ly, bloomR);
      lGrad.addColorStop(0, 'rgba(255, 248, 200, 0.92)');
      lGrad.addColorStop(0.38, 'rgba(255, 192, 78, 0.48)');
      lGrad.addColorStop(1, 'rgba(255, 155, 38, 0)');
      ctx.fillStyle = lGrad;
      ctx.beginPath();
      ctx.arc(lx, ly, bloomR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else {
      ctx.fillStyle = '#334155';
      ctx.fillRect(-4, -h * 0.9, 8, h * 0.9);
      ctx.fillStyle = '#FBBF24';
      ctx.beginPath();
      ctx.arc(14, -h * 0.72, 10, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
    return;
  }

  // --- 4. CONCRETE BARRICADE, WOODEN CRATE & EXPLOSIVE BARREL ---
  const shadowRx =
    prop.kind === 'barricade' ? 40 : prop.kind === 'crate' ? 30 : 23;
  const shadowRy =
    prop.kind === 'barricade' ? 16 : prop.kind === 'crate' ? 13 : 10;
  drawGroundedShadow(ctx, prop.x, baseY, shadowRx, shadowRy, {
    castScale: 1.24,
    contactAlpha: 0.52,
    castAlpha: 0.32,
  });

  // Escalating danger wobble for damaged or fusing explosive barrels
  const hpRatio = Math.max(0, Math.min(1, prop.hp / Math.max(1, prop.maxHp)));
  const barrelDanger =
    prop.kind === 'barrel'
      ? prop.fuseTimer > 0
        ? 1.0
        : hpRatio < 0.98
          ? 1 - hpRatio
          : 0
      : 0;
  const barrelWobbleX =
    barrelDanger > 0
      ? Math.sin(timeSec * (28 + barrelDanger * 30) + prop.x) *
        (1.6 + barrelDanger * 3.4)
      : 0;
  const barrelTilt =
    barrelDanger > 0
      ? Math.sin(timeSec * (24 + barrelDanger * 26)) *
        (0.03 + barrelDanger * 0.075)
      : 0;

  ctx.translate(prop.x + hitWobble + barrelWobbleX, baseY);

  if (prop.kind === 'barricade') {
    const w = getConfig('assetBarricadeWidth');
    const h = getConfig('assetBarricadeHeight');
    if (squash > 0) {
      ctx.scale(1 + squash * 0.05, 1 - squash * 0.04);
    }
    drawFootAnchoredStaticSprite(
      ctx,
      assets['prop_concrete_barricade'],
      w,
      h,
      (c) => {
        c.fillStyle = '#94A3B8';
        c.fillRect(-w / 2, -h, w, h);
      },
      {
        rimColor: '#FEF3C7',
        rimAlpha: 0.16,
        flashColor: '#FFFFFF',
        flashAlpha: prop.hitFlashTimer > 0 ? 0.35 : 0,
      },
    );
  } else if (prop.kind === 'crate') {
    const w = getConfig('assetCrateWidth');
    const h = getConfig('assetCrateHeight');
    // Elastic squash-and-stretch impact wobble on bullet hit
    const sx = 1 + squash * 0.18;
    const sy = 1 - squash * 0.14;
    ctx.scale(sx, sy);

    drawFootAnchoredStaticSprite(
      ctx,
      assets['prop_wooden_crate'],
      w,
      h,
      (c) => {
        c.fillStyle = '#D97706';
        c.fillRect(-w / 2, -h, w, h);
      },
      {
        rimColor: '#FEF08A',
        rimAlpha: 0.18,
        flashColor: '#FFFFFF',
        flashAlpha: prop.hitFlashTimer > 0 ? 0.72 : 0,
      },
    );

    // Progressive dark wood-crack damage overlays + glowing golden loot hint at low HP!
    if (hpRatio < 0.82) {
      ctx.save();
      ctx.strokeStyle = '#1E130B';
      ctx.lineCap = 'round';
      ctx.lineWidth = 2.4;
      // First crack
      ctx.beginPath();
      ctx.moveTo(-14, -h * 0.62);
      ctx.lineTo(-4, -h * 0.48);
      ctx.lineTo(-10, -h * 0.34);
      ctx.stroke();

      if (hpRatio < 0.5) {
        // Deeper splintering crack + warm golden loot gleam seeping out!
        ctx.beginPath();
        ctx.moveTo(15, -h * 0.58);
        ctx.lineTo(4, -h * 0.44);
        ctx.lineTo(11, -h * 0.28);
        ctx.lineTo(1, -h * 0.18);
        ctx.stroke();

        const pulse = 0.55 + 0.45 * Math.sin(timeSec * 12 + prop.x);
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = `rgba(255, 224, 110, ${0.85 * pulse})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-4, -h * 0.48);
        ctx.lineTo(4, -h * 0.44);
        ctx.lineTo(11, -h * 0.28);
        ctx.stroke();

        const lootGlow = ctx.createRadialGradient(
          0,
          -h * 0.42,
          2,
          0,
          -h * 0.42,
          28,
        );
        lootGlow.addColorStop(0, `rgba(255, 220, 95, ${0.42 * pulse})`);
        lootGlow.addColorStop(1, 'rgba(255, 190, 50, 0)');
        ctx.fillStyle = lootGlow;
        ctx.beginPath();
        ctx.arc(0, -h * 0.42, 28, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  } else if (prop.kind === 'barrel') {
    const w = getConfig('assetBarrelWidth');
    const h = getConfig('assetBarrelHeight');

    // Blast radius warning ring when fusing
    if (prop.fuseTimer > 0) {
      const pulse = 0.5 + 0.5 * Math.sin(timeSec * 38);
      ctx.save();
      ctx.fillStyle = `rgba(239, 51, 64, ${0.14 + pulse * 0.2})`;
      ctx.strokeStyle = '#EF3340';
      ctx.lineWidth = 3.5;
      ctx.setLineDash([12, 8]);
      ctx.beginPath();
      ctx.arc(0, -14, 185, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Pulsing crimson-orange heat glow when damaged or fusing
    if (barrelDanger > 0.05) {
      const heatPulse = 0.55 + 0.45 * Math.sin(timeSec * (14 + barrelDanger * 22));
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const glowR = 26 + barrelDanger * 22;
      const g = ctx.createRadialGradient(0, -h * 0.52, 4, 0, -h * 0.52, glowR);
      g.addColorStop(
        0,
        `rgba(255, 145, 50, ${(0.3 + barrelDanger * 0.42) * heatPulse})`,
      );
      g.addColorStop(
        0.55,
        `rgba(239, 51, 64, ${(0.22 + barrelDanger * 0.34) * heatPulse})`,
      );
      g.addColorStop(1, 'rgba(239, 51, 64, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, -h * 0.52, glowR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    const pulseFlash =
      prop.fuseTimer > 0 ? 0.5 + 0.5 * Math.sin(timeSec * 38) : 0;
    const swell =
      (prop.fuseTimer > 0 ? 0.08 * pulseFlash : 0) + squash * 0.16;
    ctx.rotate(barrelTilt);
    ctx.scale(1 + swell, 1 - swell * 0.55);

    drawFootAnchoredStaticSprite(
      ctx,
      assets['prop_explosive_barrel'],
      w,
      h,
      (c) => {
        c.fillStyle = '#DC2626';
        c.fillRect(-w / 2, -h, w, h);
      },
      {
        rimColor: '#FECACA',
        rimAlpha: 0.22,
        tintColor: '#FF4500',
        tintAlpha: barrelDanger > 0.1 ? barrelDanger * 0.3 : 0,
        flashColor: '#FFFFFF',
        flashAlpha:
          prop.hitFlashTimer > 0 ? 0.78 : pulseFlash > 0.6 ? 0.65 : 0,
      },
    );

    // Subtle metallic specular gleam on upper barrel rim
    const gleam = 0.55 + 0.45 * Math.sin(timeSec * 2.6 + prop.x * 0.04);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = `rgba(255, 245, 225, ${0.32 * gleam})`;
    ctx.beginPath();
    ctx.ellipse(-w * 0.14, -h * 0.86, w * 0.16, 2.5, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

function drawPlayer(
  ctx: CanvasRenderingContext2D,
  player: PlayerSim,
  feetY: number,
  weaponId: WeaponId,
  costumeId: CostumeId,
  assets: Record<string, HTMLImageElement | null>,
  playerRenderer: SpriteRenderer,
  timeSec: number,
  lampWarmth = 0,
): void {
  const costume = COSTUMES[costumeId];
  const heroScale = HERO_VISUAL_SCALE;

  // Rising Golden-Cyan Level-Up Light Pillar
  if (player.levelUpPillarTimer > 0 && !player.dead) {
    const ratio = Math.max(0, Math.min(1, player.levelUpPillarTimer / 1.1));
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const pillarW = 48 + (1 - ratio) * 32;
    const pillarH = 280;
    const pGrad = ctx.createLinearGradient(
      player.x,
      feetY + 6,
      player.x,
      feetY - pillarH,
    );
    pGrad.addColorStop(0, `rgba(250, 204, 21, ${0.58 * ratio})`);
    pGrad.addColorStop(0.45, `rgba(34, 229, 246, ${0.42 * ratio})`);
    pGrad.addColorStop(1, 'rgba(34, 229, 246, 0)');
    ctx.fillStyle = pGrad;
    ctx.fillRect(
      player.x - pillarW / 2,
      feetY - pillarH,
      pillarW,
      pillarH + 6,
    );

    ctx.fillStyle = `rgba(255, 255, 235, ${0.55 * ratio})`;
    ctx.fillRect(
      player.x - pillarW * 0.16,
      feetY - pillarH * 0.78,
      pillarW * 0.32,
      pillarH * 0.78,
    );
    ctx.restore();
  }

  // Smooth motion metrics (stride bounce + spring start/stop squash + subtle ear-perk/firing shift)
  const speedRatio = Math.min(1, player.moveSpeedRatio);
  const runHop = speedRatio > 0.06 ? Math.abs(Math.sin(player.runCycle)) : 0;
  const celebrateHop =
    player.celebrateTimer > 0
      ? Math.abs(Math.sin(player.celebrateTimer * 16)) * 12
      : 0;
  const hopOffsetY = -(runHop * 4.8 * speedRatio + celebrateHop);

  // Subtle firing brace shift along weapon recoil axis & alert ear-perk lift
  const perkRatio = Math.max(0, Math.min(1, player.earPerkTimer / 0.14));
  const braceShiftX = -Math.cos(player.visualAimAngle) * (player.recoilOffset * 0.22);
  const braceShiftY = -Math.sin(player.visualAimAngle) * (player.recoilOffset * 0.12) - perkRatio * 1.4;

  // Tight two-layer grounded shadow + subtle AO directly beneath boots
  const shadowScale = Math.max(0.84, 1 - Math.abs(hopOffsetY) * 0.015);
  drawGroundedShadow(
    ctx,
    player.x,
    feetY,
    27 * shadowScale,
    11 * shadowScale,
    {
      castScale: 1.3,
      contactAlpha: 0.6,
      castAlpha: 0.34,
      aoAlpha: 0.28,
    },
  );

  // Signature glowing golden-orange ground Selection Ring (#FF8C1A / #FFD275) beneath boots
  if (!player.dead) {
    drawHeroSelectionRing(
      ctx,
      player.x,
      feetY,
      32.5,
      13.2,
      costume.ringColor,
      timeSec,
      costumeId === 'commando',
    );
  }

  // Directional wind-wisp speed wash: subtle additive ground streaks trailing
  // opposite the velocity vector. Reads as air displacement at high speed and
  // reinforces the sense of momentum without touching the sprite art.
  if (!player.dead && speedRatio > 0.5) {
    const sp = Math.hypot(player.vx, player.vy);
    if (sp > 40) {
      const intensity = Math.min(1, (speedRatio - 0.5) / 0.5);
      const nx = player.vx / sp;
      const ny = player.vy / sp;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      for (let i = 0; i < 5; i++) {
        const lateral = (i - 2) * 8;
        const back = 24 + (i % 3) * 15 + Math.sin(timeSec * 8 + i * 1.7) * 4;
        const sx = player.x - nx * back - ny * lateral;
        const sy = feetY - 4 - ny * back + nx * lateral * 0.3;
        const len = 18 + intensity * 24 + (i % 2) * 10;
        const ex = sx - nx * len;
        const ey = sy - ny * len;
        const g = ctx.createLinearGradient(sx, sy, ex, ey);
        g.addColorStop(0, `rgba(255, 248, 220, ${0.2 * intensity})`);
        g.addColorStop(0.5, `rgba(255, 210, 140, ${0.1 * intensity})`);
        g.addColorStop(1, 'rgba(255, 190, 90, 0)');
        ctx.strokeStyle = g;
        ctx.lineWidth = 1.3 + intensity * 1.5;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo(
          (sx + ex) * 0.5 - ny * Math.sin(timeSec * 9 + i) * 3,
          (sy + ey) * 0.5 + nx * Math.sin(timeSec * 9 + i) * 2,
          ex,
          ey,
        );
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // Subtle flowing crimson split-tail scarf extension ONLY while moving, anchored cleanly behind neck
  if (player.scarfTrail.length > 1 && !player.dead && speedRatio > 0.14) {
    const scarfMotionAlpha = Math.min(0.72, (speedRatio - 0.14) * 1.15);
    const pts = player.scarfTrail.map((pt, idx) => {
      const t = idx / Math.max(1, player.scarfTrail.length - 1);
      const flutter = Math.sin(timeSec * 14.5 - idx * 0.85) * (1.2 + t * 4.2);
      return {
        x: pt.x + braceShiftX * (1 - t * 0.5),
        y: pt.y + flutter + hopOffsetY * (1 - t * 0.6),
      };
    });
    drawSplitScarfRibbon(
      ctx,
      pts,
      costume.scarfColor,
      heroScale * 0.88,
      scarfMotionAlpha,
    );
  }

  // Compute equipped weapon pose first so upward aims sort cleanly BEHIND the expressive tabby face
  const reloadDipNorm =
    player.reloadDipTimer > 0
      ? Math.sin((player.reloadDipTimer / 0.24) * Math.PI)
      : 0;
  const dipAngle = reloadDipNorm * 0.34;
  const wPts = !player.dead
    ? getPlayerWeaponWorldPoints(
        player.x + braceShiftX,
        player.y + braceShiftY,
        player.visualAimAngle,
        player.recoilOffset,
        player.recoilAngle - dipAngle,
        hopOffsetY,
        weaponId,
        heroScale,
      )
    : null;
  const drawWeaponBehindHead = Boolean(wPts && Math.sin(wPts.effectiveAim) < -0.45);

  if (wPts && drawWeaponBehindHead) {
    drawAlignedWeapon(
      ctx,
      weaponId,
      assets,
      wPts.pivotX,
      wPts.pivotY,
      wPts.effectiveAim,
      wPts.aimLeft,
      player.recoilOffset,
      heroScale * 0.84,
    );
  }

  // Crisp Foot-Anchored Chibi-Heroic Commando Cat Sprite (built-in fluffy striped tail, split scarf & gear!)
  const drawH = getConfig('assetPlayerDrawHeight');
  const drawW = drawH * getConfig('assetPlayerAspectRatio');
  const idleBreathe = Math.sin(timeSec * 3.4) * 0.018 * (1 - speedRatio);
  const runSquash = Math.cos(player.runCycle * 2) * 0.036 * speedRatio;
  const celebrateSquash =
    player.celebrateTimer > 0 ? Math.sin(player.celebrateTimer * 24) * 0.08 : 0;
  const springSquash = Math.max(-0.14, Math.min(0.14, player.motionSquash));
  const perkStretch = perkRatio * 0.022;
  const squashX = 1 - idleBreathe + runSquash - celebrateSquash + springSquash - perkStretch * 0.5;
  const squashY = 1 + idleBreathe - runSquash + celebrateSquash - springSquash + perkStretch;

  // Subtle velocity-coupled stride lean strictly clamped to ±0.08 rad
  const runLean =
    !player.dead && speedRatio > 0.06
      ? Math.max(-0.08, Math.min(0.08, (player.vx / 320) * 0.075))
      : 0;

  const isHitFlash =
    player.invulnTimer > 0 &&
    Math.floor(timeSec * 22) % 2 === 0 &&
    !player.dead;
  const baseCostumeMask = getCostumeMaskEffect(costumeId);
  const muzzleRimBoost = player.muzzleFlashTimer > 0 ? 0.24 : 0;
  const maskEffect: SpriteOverlayEffect = {
    ...baseCostumeMask,
    rimColor:
      muzzleRimBoost > 0
        ? '#FFD275'
        : lampWarmth > 0.25
          ? '#FDBA74'
          : baseCostumeMask.rimColor,
    rimAlpha: Math.min(
      0.56,
      (baseCostumeMask.rimAlpha ?? 0.2) + lampWarmth * 0.22 + muzzleRimBoost,
    ),
    flashColor: '#FFFFFF',
    flashAlpha: isHitFlash ? 0.76 : 0,
  };

  ctx.save();
  ctx.translate(player.x + braceShiftX, feetY + hopOffsetY + braceShiftY);
  ctx.rotate(runLean);
  ctx.scale((player.facingRight ? 1 : -1) * squashX, squashY);

  const slice = playerRenderer.getFrameSlice(player.anim, assets);
  if (slice) {
    const bounds = getSheetActionAlphaBounds(
      slice.actionKey,
      slice.img,
      slice.sw,
      slice.sh,
      slice.startFrame,
    );
    drawMaskedRegion(
      ctx,
      slice.img,
      slice.sx,
      slice.sy,
      slice.sw,
      slice.sh,
      -bounds.centerX * drawW,
      -bounds.maxY * drawH,
      drawW,
      drawH,
      maskEffect,
    );
  } else {
    playerRenderer.draw(
      ctx,
      player.anim,
      -drawW / 2,
      -drawH,
      drawW,
      drawH,
      assets,
    );
  }
  ctx.restore();

  // Equipped Weapon cleanly aligned at chest/grip pivot (drawn in front unless aiming upward)
  if (wPts) {
    if (!drawWeaponBehindHead) {
      drawAlignedWeapon(
        ctx,
        weaponId,
        assets,
        wPts.pivotX,
        wPts.pivotY,
        wPts.effectiveAim,
        wPts.aimLeft,
        player.recoilOffset,
        heroScale * 0.84,
      );
    }

    if (player.muzzleFlashTimer > 0) {
      const flashRatio = Math.max(
        0,
        Math.min(
          1,
          player.muzzleFlashTimer / Math.max(0.01, player.muzzleFlashMax),
        ),
      );
      const mx = wPts.muzzleX;
      const my = wPts.muzzleY;

      // Warm fiery golden-orange additive radial muzzle bloom
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const bloomR =
        (weaponId === 'shotgun' ? 56 : weaponId === 'machinegun' ? 36 : 42) *
        (0.72 + 0.4 * flashRatio);
      const bloom = ctx.createRadialGradient(
        mx,
        my,
        2,
        mx,
        my,
        Math.max(4, bloomR),
      );
      bloom.addColorStop(0, 'rgba(255, 251, 235, 0.98)');
      bloom.addColorStop(0.35, 'rgba(255, 210, 117, 0.68)');
      bloom.addColorStop(
        0.65,
        weaponId === 'shotgun'
          ? 'rgba(255, 118, 22, 0.44)'
          : 'rgba(255, 140, 26, 0.36)',
      );
      bloom.addColorStop(1, 'rgba(255, 110, 16, 0)');
      ctx.fillStyle = bloom;
      ctx.beginPath();
      ctx.arc(mx, my, Math.max(4, bloomR), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Multi-frame fiery cartoon muzzle flash starburst anchored cleanly at barrel tip
      ctx.save();
      ctx.translate(mx, my);
      ctx.rotate(wPts.effectiveAim);
      const flipY = player.muzzleFlashSeed % 2 === 0 ? 1 : -1;
      const frameScale = 0.8 + 0.44 * flashRatio;
      ctx.scale(frameScale, frameScale * flipY);

      if (weaponId === 'shotgun') {
        ctx.fillStyle = '#FF8C1A';
        ctx.strokeStyle = '#9A2E06';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-2, 0);
        ctx.lineTo(14, -19);
        ctx.lineTo(12, -8);
        ctx.lineTo(34, -13);
        ctx.lineTo(22, -3);
        ctx.lineTo(40, 0);
        ctx.lineTo(22, 3);
        ctx.lineTo(31, 14);
        ctx.lineTo(12, 8);
        ctx.lineTo(15, 19);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FFD275';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(19, -9.5);
        ctx.lineTo(28, 0);
        ctx.lineTo(19, 9.5);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#FFFBEB';
        ctx.beginPath();
        ctx.ellipse(9, 0, 9.5, 4.6, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (weaponId === 'machinegun') {
        const rotAlt = (player.muzzleFlashSeed % 3) * 0.26;
        ctx.rotate(rotAlt);
        ctx.fillStyle = '#FF8C1A';
        ctx.strokeStyle = '#9A3412';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(28, 0);
        ctx.lineTo(9, 5.5);
        ctx.lineTo(14, 15);
        ctx.lineTo(2.5, 6);
        ctx.lineTo(-3, 9.5);
        ctx.lineTo(0, 0);
        ctx.lineTo(-3, -9.5);
        ctx.lineTo(2.5, -6);
        ctx.lineTo(14, -15);
        ctx.lineTo(9, -5.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FFD275';
        ctx.beginPath();
        ctx.moveTo(19, 0);
        ctx.lineTo(6, 4);
        ctx.lineTo(8, 9);
        ctx.lineTo(0, 3);
        ctx.lineTo(0, -3);
        ctx.lineTo(8, -9);
        ctx.lineTo(6, -4);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#FFFBEB';
        ctx.beginPath();
        ctx.ellipse(7, 0, 8, 3.2, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = '#FF8C1A';
        ctx.strokeStyle = '#9A3412';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(30, 0);
        ctx.lineTo(9, 6.2);
        ctx.lineTo(13, 16);
        ctx.lineTo(0, 5.2);
        ctx.lineTo(-3, 0);
        ctx.lineTo(0, -5.2);
        ctx.lineTo(13, -16);
        ctx.lineTo(9, -6.2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FFD275';
        ctx.beginPath();
        ctx.moveTo(21, 0);
        ctx.lineTo(6, 4.2);
        ctx.lineTo(8, 9.5);
        ctx.lineTo(0, 3);
        ctx.lineTo(0, -3);
        ctx.lineTo(8, -9.5);
        ctx.lineTo(6, -4.2);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#FFFBEB';
        ctx.beginPath();
        ctx.ellipse(7.5, 0, 8.2, 3.9, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // Tactical Blast Brief Charge-Ring Contraction Aura
  if (player.blastChargeTimer > 0 && !player.dead) {
    const ratio = Math.max(0, Math.min(1, player.blastChargeTimer / 0.14));
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const r = 16 + ratio * 74;
    ctx.strokeStyle = '#22E5F6';
    ctx.lineWidth = 4 + (1 - ratio) * 4;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.arc(player.x, player.y - 4, Math.max(4, r), 0, Math.PI * 2);
    ctx.stroke();

    const core = ctx.createRadialGradient(
      player.x,
      player.y - 4,
      2,
      player.x,
      player.y - 4,
      34,
    );
    core.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
    core.addColorStop(0.5, 'rgba(34, 229, 246, 0.5)');
    core.addColorStop(1, 'rgba(34, 229, 246, 0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(player.x, player.y - 4, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Rotating Segmented Hexagonal Energy Shield Forcefield Ring + Absorb Ripple
  if (player.shieldHp > 0 && !player.dead) {
    const pulse = 0.5 + 0.5 * Math.sin(timeSec * 7.5);
    const ripple = Math.max(0, player.shieldRippleTimer / 0.32);
    const baseR = 39 + pulse * 1.8 + ripple * 5;
    ctx.save();
    ctx.translate(player.x, player.y - 6);

    ctx.fillStyle = `rgba(56, 189, 248, ${0.11 + pulse * 0.06 + ripple * 0.18})`;
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(4, baseR), 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.rotate(timeSec * 1.35);
    ctx.strokeStyle = ripple > 0.05 ? '#E0F2FE' : '#38BDF8';
    ctx.lineWidth = 3 + ripple * 2.5;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const hx = Math.cos(a) * baseR;
      const hy = Math.sin(a) * baseR;
      if (i === 0) ctx.moveTo(hx, hy);
      else ctx.lineTo(hx, hy);
    }
    ctx.closePath();
    ctx.stroke();

    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = '#BAE6FD';
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * baseR, Math.sin(a) * baseR, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.save();
    ctx.rotate(-timeSec * 2.1);
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.72)';
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(4, baseR - 5), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    if (ripple > 0.02) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = '#FFFFFF';
      ctx.globalAlpha = ripple * 0.85;
      ctx.lineWidth = 3.5 * ripple;
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(4, baseR + (1 - ripple) * 18), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
}

/**
 * Draws 4 articulated multi-jointed dark-chitin spider legs for either the far side (behind body)
 * or near side (in front of lower body), driven by alternating tetrapod gait kinematics synced
 * to each spider's velocity and travel phase so legs genuinely step and grip the asphalt!
 */
function drawSpiderArticulatedLegs(
  ctx: CanvasRenderingContext2D,
  cx: number,
  feetY: number,
  bodyLiftY: number,
  facingRight: boolean,
  legCycle: number,
  scaleMult: number,
  side: 'far' | 'near',
  crouching: boolean,
  isHitFlash: boolean,
): void {
  const dir = facingRight ? 1 : -1;
  const s = scaleMult;
  const isNear = side === 'near';

  // 4 legs per side (front-to-back): anchored at cephalothorax sides, stepping out to asphalt
  const legSpecs = [
    // [hipX, hipY, footRestX, footRestY, kneeLift, strideAmp, phaseGroup]
    [13, -24, 34, 4, 24, 11.5, isNear ? 0 : Math.PI],
    [5, -22, 22, 8, 26, 12.5, isNear ? Math.PI : 0],
    [-4, -21, -8, 9, 25, 12.0, isNear ? 0 : Math.PI],
    [-13, -20, -30, 5, 22, 11.0, isNear ? Math.PI : 0],
  ];

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (let i = 0; i < legSpecs.length; i++) {
    const [hx, hy, fxRest, fyRest, kneeLift, strideAmp, groupOffset] = legSpecs[i];
    const phase = legCycle + groupOffset + i * 0.35;
    const swing = Math.sin(phase);
    const liftSin = Math.max(0, Math.cos(phase)); // >0 during swing-forward airborne phase
    const footLift = crouching ? 0 : liftSin * 9.5 * s;
    const strideX = crouching ? (i < 2 ? 4 : -4) * s : swing * strideAmp * s;

    const sideYShift = isNear ? 3 * s : -9.5 * s;
    const hipX = cx + dir * hx * s;
    const hipY = feetY + hy * s + bodyLiftY + (isNear ? 2 : -4) * s;

    const footX = cx + dir * (fxRest * s + strideX);
    const footY = feetY + (fyRest * s + sideYShift) - footLift;

    // Articulated upper knee joint arching dramatically up and outward
    const midX = (hipX + footX) * 0.5 + dir * (i < 2 ? 4 : -4) * s;
    const midY =
      Math.min(hipY, footY) -
      (crouching ? kneeLift * 0.65 : kneeLift * (0.78 + liftSin * 0.3)) * s;

    // Ground foot contact shadow dot when foot touches asphalt
    if (liftSin < 0.25) {
      ctx.fillStyle = 'rgba(4, 7, 14, 0.52)';
      ctx.beginPath();
      ctx.ellipse(footX, feetY + (fyRest * s + sideYShift) + 1.5, 4.2 * s, 2 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Dark outline pass (femur + tibia)
    ctx.strokeStyle = '#0B0B12';
    ctx.lineWidth = (isNear ? 5.8 : 4.8) * s;
    ctx.beginPath();
    ctx.moveTo(hipX, hipY);
    ctx.lineTo(midX, midY);
    ctx.lineTo(footX, footY);
    ctx.stroke();

    // Organic dark-chitin interior pass
    ctx.strokeStyle = isHitFlash
      ? '#FFFFFF'
      : isNear
        ? '#262235'
        : '#171522';
    ctx.lineWidth = (isNear ? 3.4 : 2.7) * s;
    ctx.beginPath();
    ctx.moveTo(hipX, hipY);
    ctx.lineTo(midX, midY);
    ctx.lineTo(footX, footY);
    ctx.stroke();

    // Subtle specular chitin ridge on femur + venomous green joint pip on near legs
    if (isNear && !isHitFlash) {
      ctx.strokeStyle = 'rgba(130, 122, 168, 0.45)';
      ctx.lineWidth = 1.2 * s;
      ctx.beginPath();
      ctx.moveTo(hipX, hipY - 0.8 * s);
      ctx.lineTo(midX, midY - 0.8 * s);
      ctx.stroke();

      ctx.fillStyle = 'rgba(134, 239, 172, 0.55)';
      ctx.beginPath();
      ctx.arc(midX, midY, 1.5 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawEnemy(
  ctx: CanvasRenderingContext2D,
  enemy: EnemySim,
  feetY: number,
  assets: Record<string, HTMLImageElement | null>,
  botRenderer: SpriteRenderer,
  timeSec: number,
  lampWarmth = 0,
): void {
  const isBoss = enemy.kind === 'boss_rat_king';
  const scaleMult = enemy.isElite && !isBoss ? 1.22 : 1.0;
  const moveSpd = Math.hypot(enemy.vx, enemy.vy);

  // Distinct Locomotion Nuances + Elastic Impact Squash-and-Stretch Wobble
  let bobY = 0;
  let tilt = 0;
  let locoScaleX = 1;
  let locoScaleY = 1;

  if (enemy.kind === 'fast_rat') {
    const scurry = Math.sin(timeSec * 24 + enemy.wobblePhase);
    bobY = Math.abs(scurry) * -4.2;
    // Sleek low-crouch forward sprint lean!
    tilt = (enemy.facingRight ? 0.14 : -0.14) + scurry * 0.08;
    locoScaleX = 1.12 + Math.abs(scurry) * 0.05;
    locoScaleY = 0.88 - Math.abs(scurry) * 0.04;
  } else if (enemy.kind === 'giant_spider') {
    if (enemy.state === 'spit_windup') {
      const coil = Math.sin(timeSec * 36) * 0.06;
      bobY = 4;
      locoScaleX = 1.14 + coil;
      locoScaleY = 0.84 - coil;
    } else {
      const stepBob = Math.sin(enemy.legCycle * 2);
      bobY = -4.5 + stepBob * 2.2;
      tilt = Math.sin(enemy.legCycle) * 0.05;
      locoScaleX = 1 + stepBob * 0.03;
      locoScaleY = 1 - stepBob * 0.03;
    }
  } else if (enemy.kind === 'armored_roach') {
    const stomp = Math.sin(timeSec * 8.5 + enemy.wobblePhase);
    const thump = stomp > 0.65 ? (stomp - 0.65) / 0.35 : 0;
    bobY = -Math.max(0, -stomp) * 4.2;
    locoScaleX = 1 + thump * 0.09;
    locoScaleY = 1 - thump * 0.08;
    tilt = stomp * 0.038;
  } else if (enemy.kind === 'attack_bot') {
    bobY = moveSpd > 10 ? Math.abs(Math.sin(timeSec * 9 + enemy.wobblePhase)) * -2.5 : 0;
    tilt =
      ((enemy.shootAnimTimer ?? 0) > 0 ? -0.07 : 0) *
      (enemy.facingRight ? 1 : -1);
  } else if (isBoss) {
    const scurry = Math.sin(timeSec * 10 + enemy.wobblePhase);
    bobY =
      enemy.state === 'charging'
        ? Math.abs(Math.sin(timeSec * 24)) * -7.5
        : Math.abs(scurry) * -5.8;
    tilt =
      enemy.state === 'telegraph_slam' || enemy.state === 'telegraph_summon'
        ? Math.sin(timeSec * 34) * 0.045
        : scurry * 0.04;
    if (enemy.state === 'charging') {
      locoScaleX = 1.1;
      locoScaleY = 0.92;
    }
  } else {
    const scurry = Math.sin(timeSec * 13 + enemy.wobblePhase);
    bobY = Math.abs(scurry) * -4;
    tilt = scurry * 0.08;
  }

  let hitSquashX = 1;
  let hitSquashY = 1;
  if (enemy.hitWobbleTimer > 0) {
    const wt = enemy.hitWobbleTimer / 0.22;
    const osc = Math.sin(wt * Math.PI * 3.5) * wt * 0.2;
    hitSquashX = 1 + osc;
    hitSquashY = 1 - osc;
  }

  // Unified two-layer grounded shadow + ambient occlusion directly under feet
  const shadowS = Math.max(0.84, 1 - Math.abs(bobY) * 0.014);
  drawGroundedShadow(
    ctx,
    enemy.x,
    feetY,
    enemy.radius * (enemy.kind === 'giant_spider' ? 1.12 : 0.96) * shadowS,
    enemy.radius * 0.42 * shadowS,
    {
      castScale: isBoss ? 1.36 : 1.24,
      contactAlpha: isBoss ? 0.64 : 0.52,
      castAlpha: isBoss ? 0.4 : 0.28,
      aoAlpha: isBoss ? 0.36 : 0.2,
    },
  );

  // Giant Rat King: Restrained dark-crimson threat aura pulsing beneath him
  if (isBoss) {
    const pulse = 0.78 + 0.22 * Math.sin(timeSec * 5.2);
    const isTelegraphing =
      enemy.state === 'telegraph_slam' ||
      enemy.state === 'telegraph_charge' ||
      enemy.state === 'telegraph_summon';
    const auraR = enemy.radius * (isTelegraphing ? 1.95 : 1.62) * pulse;
    ctx.save();
    const auraGrad = ctx.createRadialGradient(
      enemy.x,
      feetY - 6,
      enemy.radius * 0.35,
      enemy.x,
      feetY - 6,
      auraR,
    );
    auraGrad.addColorStop(
      0,
      isTelegraphing ? 'rgba(220, 38, 38, 0.36)' : 'rgba(153, 27, 27, 0.26)',
    );
    auraGrad.addColorStop(0.65, 'rgba(127, 29, 29, 0.12)');
    auraGrad.addColorStop(1, 'rgba(127, 29, 29, 0)');
    ctx.fillStyle = auraGrad;
    ctx.beginPath();
    ctx.ellipse(enemy.x, feetY - 4, auraR, auraR * 0.48, 0, 0, Math.PI * 2);
    ctx.fill();

    // Subtle dark-crimson ground ring
    ctx.strokeStyle = isTelegraphing
      ? 'rgba(248, 113, 113, 0.62)'
      : 'rgba(185, 28, 28, 0.44)';
    ctx.lineWidth = isTelegraphing ? 3.2 : 2.2;
    ctx.beginPath();
    ctx.ellipse(
      enemy.x,
      feetY,
      enemy.radius * 1.28,
      enemy.radius * 0.52,
      0,
      0,
      Math.PI * 2,
    );
    ctx.stroke();
    ctx.restore();
  }

  // Swift Dasher Rat: Subtle speed streaks trailing behind when sprinting
  if (enemy.kind === 'fast_rat' && moveSpd > 90) {
    const dirX = enemy.vx / Math.max(1, moveSpd);
    const dirY = enemy.vy / Math.max(1, moveSpd);
    ctx.save();
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.34)';
    ctx.lineCap = 'round';
    for (let s = 0; s < 3; s++) {
      const offY = -12 - s * 7;
      const len = 18 + s * 6;
      ctx.lineWidth = 2.2 - s * 0.45;
      ctx.beginPath();
      ctx.moveTo(enemy.x - dirX * 12, feetY + offY - dirY * 12);
      ctx.lineTo(enemy.x - dirX * (12 + len), feetY + offY - dirY * (12 + len));
      ctx.stroke();
    }
    ctx.restore();
  }

  // Elite distinct subtle tactical gold-amber aura & segmented ring
  if (enemy.isElite && !isBoss) {
    ctx.save();
    const ePulse = 0.85 + 0.15 * Math.sin(timeSec * 6.5 + enemy.wobblePhase);
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.78)';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([8, 5]);
    ctx.beginPath();
    ctx.ellipse(
      enemy.x,
      feetY,
      enemy.radius * 1.18 * ePulse,
      enemy.radius * 0.49 * ePulse,
      0,
      0,
      Math.PI * 2,
    );
    ctx.stroke();
    ctx.restore();
  }

  // Frost Slow: Shimmering rotating 6-point ice crystal ring beneath chilled enemy
  if (enemy.chillTimer > 0) {
    ctx.save();
    ctx.translate(enemy.x, feetY - 2);
    ctx.scale(1, 0.5);
    ctx.rotate(timeSec * 2.2 + enemy.wobblePhase);
    ctx.globalCompositeOperation = 'lighter';
    const iceR = Math.max(16, enemy.radius * 1.26);
    ctx.strokeStyle = 'rgba(103, 232, 249, 0.85)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      const rad = i % 2 === 0 ? iceR : iceR * 0.66;
      const ix = Math.cos(a) * rad;
      const iy = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(ix, iy);
      else ctx.lineTo(ix, iy);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }

  // Giant Spider spitting wind-up glow & Attack Bot cannon charge glow
  if (enemy.kind === 'giant_spider' && enemy.state === 'spit_windup') {
    const glowR = 26 + Math.sin(timeSec * 36) * 5;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const mx = enemy.x + (enemy.facingRight ? 16 : -16);
    const my = feetY - 22;
    const g = ctx.createRadialGradient(mx, my, 2, mx, my, Math.max(4, glowR));
    g.addColorStop(0, 'rgba(220, 255, 160, 0.95)');
    g.addColorStop(0.5, 'rgba(163, 230, 53, 0.55)');
    g.addColorStop(1, 'rgba(163, 230, 53, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(mx, my, Math.max(4, glowR), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (
    enemy.kind === 'attack_bot' &&
    ((enemy.chargeGlow ?? 0) > 0.05 || (enemy.shootAnimTimer ?? 0) > 0.15)
  ) {
    const cg = Math.max(enemy.chargeGlow ?? 0, (enemy.shootAnimTimer ?? 0) * 2);
    const glowR = 14 + Math.min(1, cg) * 18;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const mx = enemy.x + (enemy.facingRight ? 22 : -22);
    const my = feetY - 34 + bobY;
    const g = ctx.createRadialGradient(mx, my, 2, mx, my, Math.max(4, glowR));
    g.addColorStop(0, 'rgba(255, 235, 250, 0.95)');
    g.addColorStop(0.5, 'rgba(244, 63, 158, 0.65)');
    g.addColorStop(1, 'rgba(244, 63, 158, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(mx, my, Math.max(4, glowR), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Far-side articulated legs drawn BEHIND Giant Spider body
  if (enemy.kind === 'giant_spider') {
    drawSpiderArticulatedLegs(
      ctx,
      enemy.x,
      feetY,
      bobY,
      enemy.facingRight,
      enemy.legCycle,
      scaleMult,
      'far',
      enemy.state === 'spit_windup',
      enemy.hitFlashTimer > 0,
    );
  }

  // Crisp offscreen sprite-masked hit flash, frost glaze, armored metallic rim & warm lamp rim
  const isArmoredRoach = enemy.kind === 'armored_roach';
  const hasRim = enemy.isElite || isBoss || isArmoredRoach || lampWarmth > 0.22;
  const enemyEffect: SpriteOverlayEffect | undefined =
    enemy.hitFlashTimer > 0 || enemy.chillTimer > 0 || hasRim
      ? {
          flashColor: '#FFFFFF',
          flashAlpha: enemy.hitFlashTimer > 0 ? 0.82 : 0,
          tintColor: enemy.chillTimer > 0 ? '#38BDF8' : undefined,
          tintAlpha: enemy.chillTimer > 0 ? 0.42 : 0,
          rimColor: enemy.isElite
            ? '#FDE047'
            : isBoss
              ? '#FCA5A5'
              : isArmoredRoach
                ? '#CBD5E1'
                : '#FDBA74',
          rimAlpha: enemy.isElite
            ? 0.36
            : isBoss
              ? 0.26
              : isArmoredRoach
                ? 0.34
                : lampWarmth * 0.26,
        }
      : undefined;

  ctx.save();
  ctx.translate(enemy.x, feetY + bobY);
  ctx.rotate(tilt);
  ctx.scale(
    (enemy.facingRight ? 1 : -1) * locoScaleX * hitSquashX,
    locoScaleY * hitSquashY,
  );

  if (enemy.kind === 'attack_bot' && enemy.anim) {
    const h = getConfig('assetAttackBotDrawHeight') * scaleMult;
    const w = h * getConfig('assetAttackBotAspectRatio');
    const slice = botRenderer.getFrameSlice(enemy.anim, assets);
    if (slice) {
      const bounds = getSheetActionAlphaBounds(
        slice.actionKey,
        slice.img,
        slice.sw,
        slice.sh,
        0,
      );
      drawMaskedRegion(
        ctx,
        slice.img,
        slice.sx,
        slice.sy,
        slice.sw,
        slice.sh,
        -bounds.centerX * w,
        -bounds.maxY * h,
        w,
        h,
        enemyEffect,
      );
    } else {
      botRenderer.draw(ctx, enemy.anim, -w / 2, -h, w, h, assets);
    }
  } else {
    let key = 'enemy_mutant_rat';
    let w = getConfig('assetMutantRatWidth');
    let h = getConfig('assetMutantRatHeight');

    if (enemy.kind === 'fast_rat') {
      key = 'enemy_fast_rat';
      w = getConfig('assetFastRatWidth');
      h = getConfig('assetFastRatHeight');
    } else if (enemy.kind === 'giant_spider') {
      key = 'enemy_giant_spider';
      w = getConfig('assetGiantSpiderWidth');
      h = getConfig('assetGiantSpiderHeight');
    } else if (enemy.kind === 'armored_roach') {
      key = 'enemy_armored_roach';
      w = getConfig('assetArmoredRoachWidth');
      h = getConfig('assetArmoredRoachHeight');
    } else if (enemy.kind === 'boss_rat_king') {
      key = 'boss_rat_king';
      w = getConfig('assetBossRatKingWidth');
      h = getConfig('assetBossRatKingHeight');
    }

    w *= scaleMult;
    h *= scaleMult;

    drawFootAnchoredStaticSprite(
      ctx,
      assets[key],
      w,
      h,
      (c) => {
        c.fillStyle = isBoss ? '#9333EA' : '#EF4444';
        c.beginPath();
        c.arc(0, -enemy.radius, enemy.radius, 0, Math.PI * 2);
        c.fill();
      },
      enemyEffect,
    );
  }

  ctx.restore();

  // Near-side articulated legs drawn IN FRONT of lower Giant Spider body for real 3D crawling depth
  if (enemy.kind === 'giant_spider') {
    drawSpiderArticulatedLegs(
      ctx,
      enemy.x,
      feetY,
      bobY,
      enemy.facingRight,
      enemy.legCycle,
      scaleMult,
      'near',
      enemy.state === 'spit_windup',
      enemy.hitFlashTimer > 0,
    );
  }

  // Armored Cockroach subtle metallic dorsal sheen glint
  if (enemy.kind === 'armored_roach' && enemy.hitFlashTimer <= 0) {
    const glint = 0.45 + 0.55 * Math.sin(timeSec * 3.8 + enemy.wobblePhase);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = `rgba(226, 232, 240, ${0.32 * glint})`;
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    const gx = enemy.x + (enemy.facingRight ? -4 : 4);
    const gy = feetY - 36 * scaleMult + bobY;
    ctx.beginPath();
    ctx.arc(gx, gy, 14 * scaleMult, -Math.PI * 0.78, -Math.PI * 0.28);
    ctx.stroke();
    ctx.restore();
  }

  // Giant Rat King: Menacing glowing crimson eye streak & ground-stomp charge glow!
  if (isBoss && enemy.hitFlashTimer <= 0) {
    const dir = enemy.facingRight ? 1 : -1;
    const eyeX = enemy.x + dir * 48;
    const eyeY = feetY - 126 + bobY;
    const eyePulse = 0.75 + 0.25 * Math.sin(timeSec * 11);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const eGrad = ctx.createRadialGradient(eyeX, eyeY, 1, eyeX, eyeY, 18);
    eGrad.addColorStop(0, `rgba(255, 225, 225, ${0.95 * eyePulse})`);
    eGrad.addColorStop(0.35, `rgba(239, 51, 64, ${0.72 * eyePulse})`);
    eGrad.addColorStop(1, 'rgba(239, 51, 64, 0)');
    ctx.fillStyle = eGrad;
    ctx.beginPath();
    ctx.arc(eyeX, eyeY, 18, 0, Math.PI * 2);
    ctx.fill();

    // Subtle crimson eye flare streak
    ctx.strokeStyle = `rgba(255, 110, 120, ${0.78 * eyePulse})`;
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(eyeX - dir * 16, eyeY - 2);
    ctx.lineTo(eyeX + dir * 12, eyeY + 1);
    ctx.stroke();
    ctx.restore();
  }

  // Mini HP bar for damaged non-boss enemies
  if (!isBoss && enemy.hp < enemy.maxHp) {
    const barW = Math.max(30, enemy.radius * 1.65);
    const barH = 5.5;
    const bx = enemy.x - barW / 2;
    const by = feetY - enemy.radius * 2.1 - 14;
    const pct = Math.max(0, Math.min(1, enemy.hp / enemy.maxHp));
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.fillRect(bx - 1, by - 1, barW + 2, barH + 2);
    ctx.fillStyle = enemy.chillTimer > 0 ? '#38BDF8' : '#EF4444';
    ctx.fillRect(bx, by, barW * pct, barH);
  }
}

/**
 * Playful cartoon defeat shrink-pop animation using clean offscreen silhouette masking
 * (and fixing attack_bot so it renders its real spritesheet frame cleanly!).
 */
function drawDefeatPop(
  ctx: CanvasRenderingContext2D,
  pop: DefeatPopSim,
  assets: Record<string, HTMLImageElement | null>,
  botRenderer: SpriteRenderer,
): void {
  const ratio = Math.max(0, Math.min(1, pop.ttl / Math.max(0.01, pop.maxTtl)));
  const age = 1 - ratio;
  const scale =
    age < 0.25
      ? 1 + (age / 0.25) * 0.28
      : Math.max(0.02, 1.28 * Math.pow(ratio / 0.75, 1.5));
  const scaleMult = pop.isElite && pop.kind !== 'boss_rat_king' ? 1.22 : 1.0;

  ctx.save();
  ctx.translate(pop.x, pop.y);
  ctx.globalAlpha = ratio * 0.9;
  const starR = Math.max(6, pop.radius * 1.15 + age * 22);
  ctx.fillStyle = '#FEF08A';
  ctx.strokeStyle = '#12161F';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6 + age * 1.4;
    const rad = i % 2 === 0 ? starR : starR * 0.52;
    const sx = Math.cos(a) * rad;
    const sy = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.translate(pop.x, pop.y + pop.radius * 0.55 - age * 12);
  ctx.rotate(age * (pop.facingRight ? 0.5 : -0.5));
  ctx.globalAlpha = Math.min(1, ratio * 1.4);
  ctx.scale((pop.facingRight ? 1 : -1) * scale, scale);

  const popFlash: SpriteOverlayEffect = {
    flashColor: '#FFFFFF',
    flashAlpha: 0.78,
  };

  if (pop.kind === 'attack_bot') {
    const h = getConfig('assetAttackBotDrawHeight') * scaleMult;
    const w = h * getConfig('assetAttackBotAspectRatio');
    const slice = botRenderer.getFrameSlice(
      {currentAction: 'IDLE', currentFrame: 0, timer: 0},
      assets,
    );
    if (slice) {
      const bounds = getSheetActionAlphaBounds(
        slice.actionKey,
        slice.img,
        slice.sw,
        slice.sh,
        0,
      );
      drawMaskedRegion(
        ctx,
        slice.img,
        slice.sx,
        slice.sy,
        slice.sw,
        slice.sh,
        -bounds.centerX * w,
        -bounds.maxY * h,
        w,
        h,
        popFlash,
      );
    }
  } else {
    let key = 'enemy_mutant_rat';
    let w = getConfig('assetMutantRatWidth');
    let h = getConfig('assetMutantRatHeight');
    if (pop.kind === 'fast_rat') {
      key = 'enemy_fast_rat';
      w = getConfig('assetFastRatWidth');
      h = getConfig('assetFastRatHeight');
    } else if (pop.kind === 'giant_spider') {
      key = 'enemy_giant_spider';
      w = getConfig('assetGiantSpiderWidth');
      h = getConfig('assetGiantSpiderHeight');
    } else if (pop.kind === 'armored_roach') {
      key = 'enemy_armored_roach';
      w = getConfig('assetArmoredRoachWidth');
      h = getConfig('assetArmoredRoachHeight');
    } else if (pop.kind === 'boss_rat_king') {
      key = 'boss_rat_king';
      w = getConfig('assetBossRatKingWidth');
      h = getConfig('assetBossRatKingHeight');
    }

    w *= scaleMult;
    h *= scaleMult;

    drawFootAnchoredStaticSprite(
      ctx,
      assets[key],
      w,
      h,
      (c) => {
        c.fillStyle = '#FFFFFF';
        c.beginPath();
        c.arc(0, -pop.radius, Math.max(2, pop.radius), 0, Math.PI * 2);
        c.fill();
      },
      popFlash,
    );
  }
  ctx.restore();
}

function drawAmbientAtmosphere(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  viewH: number,
  camX: number,
  camY: number,
  timeSec: number,
  dense: boolean,
): void {
  const moteCount = dense ? 26 : 18;
  const leafCount = dense ? 9 : 7;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < moteCount; i++) {
    const seed = i * 197.3;
    const speedX = 14 + (i % 5) * 4;
    const speedY = 6 + (i % 4) * 3;
    const rawX = (seed * 13 - camX * 0.45 + timeSec * speedX) % (viewW + 40);
    const rawY =
      (seed * 29 -
        camY * 0.45 +
        timeSec * speedY +
        Math.sin(timeSec * 1.2 + i) * 14) %
      (viewH + 40);
    const x = ((rawX + viewW + 40) % (viewW + 40)) - 20;
    const y = ((rawY + viewH + 40) % (viewH + 40)) - 20;
    const pulse = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(timeSec * 2.2 + seed));
    const r = 1.6 + (i % 3) * 0.9;

    ctx.fillStyle = `rgba(255, 224, 150, ${0.32 * pulse})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.save();
  for (let i = 0; i < leafCount; i++) {
    const seed = i * 311.7 + 19;
    const rawX =
      (seed * 17 - camX * 0.72 + timeSec * (44 + (i % 3) * 12)) % (viewW + 80);
    const rawY =
      (seed * 23 -
        camY * 0.72 +
        timeSec * (18 + (i % 4) * 5) +
        Math.sin(timeSec * 2.4 + i) * 26) %
      (viewH + 80);
    const x = ((rawX + viewW + 80) % (viewW + 80)) - 40;
    const y = ((rawY + viewH + 80) % (viewH + 80)) - 40;
    const rot = timeSec * (1.8 + (i % 3) * 0.6) + seed;
    const flip = Math.cos(timeSec * 3.1 + i);

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(1, Math.max(0.35, Math.abs(flip)));
    ctx.fillStyle =
      i % 3 === 0 ? '#D97736' : i % 2 === 0 ? '#65A34E' : '#C89B3C';
    ctx.globalAlpha = 0.68;
    ctx.beginPath();
    ctx.ellipse(0, 0, 6.5, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // Slow banks of low-lying twilight haze rolling across the battlefield.
  // Broad, very low-alpha gradients add depth separation without obscuring combat.
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < 3; i++) {
    const drift = ((timeSec * (7 + i * 4) + i * 340 - camX * 0.16) % (viewW + 520)) - 260;
    const cx = drift;
    const cy =
      viewH * (0.42 + i * 0.19) +
      Math.sin(timeSec * 0.24 + i * 1.8) * viewH * 0.045;
    const rx = Math.max(220, viewW * (0.38 + i * 0.11));
    const ry = Math.max(52, viewH * 0.13);
    const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, rx);
    g.addColorStop(0, `rgba(128, 164, 204, ${0.032 + i * 0.008})`);
    g.addColorStop(0.6, 'rgba(104, 136, 176, 0.016)');
    g.addColorStop(1, 'rgba(84, 112, 150, 0)');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.translate(-cx, -cy);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

/**
 * Living post-apocalyptic city atmosphere rendered in world space:
 * - Slow rising wispy smoke curls drifting from wrecked abandoned cars & perimeter storefronts
 * - Occasional tiny blue-amber electrical sparks flickering near damaged streetlamps & cars
 */
function drawWorldLivingAtmosphere(
  ctx: CanvasRenderingContext2D,
  props: PropSim[],
  arenaSize: number,
  camX: number,
  camY: number,
  viewW: number,
  viewH: number,
  timeSec: number,
): void {
  const viewCx = camX + viewW * 0.5;
  const viewCy = camY + viewH * 0.5;

  const drawSmokeColumn = (
    ox: number,
    oy: number,
    seed: number,
    plumeHeight: number,
    puffCount: number,
  ) => {
    const parX = Math.max(-18, Math.min(18, (ox - viewCx) * 0.03));
    const parY = Math.max(-14, Math.min(14, (oy - viewCy) * 0.025));
    ctx.save();
    for (let i = 0; i < puffCount; i++) {
      const cycle = (timeSec * 0.24 + seed + i / puffCount) % 1;
      const sx =
        ox +
        parX * cycle +
        Math.sin(timeSec * 1.1 + seed * 7 + cycle * 4.5) * (8 + cycle * 18) +
        cycle * 16;
      const sy = oy + parY * cycle - cycle * plumeHeight;
      const rad = 7 + cycle * 17;
      const alpha = Math.sin(cycle * Math.PI) * 0.19;
      if (alpha <= 0.005) continue;
      const g = ctx.createRadialGradient(sx, sy, 1, sx, sy, rad);
      g.addColorStop(0, `rgba(176, 192, 214, ${alpha})`);
      g.addColorStop(0.55, `rgba(116, 134, 158, ${alpha * 0.6})`);
      g.addColorStop(1, 'rgba(84, 98, 120, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(sx, sy, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };

  for (const prop of props) {
    if (prop.destroyed) continue;
    if (
      prop.x < camX - 180 ||
      prop.x > camX + viewW + 180 ||
      prop.y < camY - 180 ||
      prop.y > camY + viewH + 180
    ) {
      continue;
    }

    if (prop.kind === 'car') {
      // Rising wispy hood smoke from scorched abandoned cars
      const hoodX = prop.x + (prop.flipX ? -24 : 24);
      const hoodY = prop.y - 26;
      drawSmokeColumn(hoodX, hoodY, (prop.x * 0.013) % 1, 88, 4);

      // Occasional tiny blue-amber electrical spark near car hood/battery
      const sparkSlot = (timeSec * 1.4 + prop.x * 0.019) % 5.6;
      if (sparkSlot < 0.22) {
        const sf = sparkSlot / 0.22;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = sf < 0.5 ? '#7DD3FC' : '#FDE047';
        ctx.lineWidth = 1.8;
        ctx.globalAlpha = (1 - sf) * 0.9;
        for (let k = 0; k < 3; k++) {
          const a = -Math.PI * 0.7 + k * 0.75 + Math.sin(prop.x + k) * 0.4;
          const d = 5 + sf * 16;
          ctx.beginPath();
          ctx.moveTo(hoodX, hoodY + 6);
          ctx.lineTo(hoodX + Math.cos(a) * d, hoodY + 6 + Math.sin(a) * d);
          ctx.stroke();
        }
        ctx.restore();
      }
    } else if (prop.kind === 'lamp') {
      // Occasional tiny blue-amber electrical short-circuit spark at damaged lamp head
      const sparkSlot = (timeSec * 1.15 + prop.y * 0.023 + prop.x * 0.011) % 6.8;
      if (sparkSlot < 0.2) {
        const sf = sparkSlot / 0.2;
        const lx = prop.x + (prop.flipX ? -24 : 24);
        const ly = prop.y - 104;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = sf < 0.55 ? '#38BDF8' : '#FBBF24';
        ctx.lineWidth = 1.6;
        ctx.globalAlpha = (1 - sf) * 0.92;
        for (let k = 0; k < 3; k++) {
          const a = Math.PI * 0.25 + k * 0.85;
          const d = 4 + sf * 15;
          ctx.beginPath();
          ctx.moveTo(lx, ly);
          ctx.lineTo(lx + Math.cos(a) * d, ly + Math.sin(a) * d);
          ctx.stroke();
        }
        ctx.restore();
      }
    }
  }

  // Distant rising wisps from select perimeter damaged storefronts
  const roofSmokePts: Array<[number, number]> = [
    [322, 24],
    [1594, 28],
    [18, 684],
    [arenaSize - 18, 1320],
  ];
  for (let i = 0; i < roofSmokePts.length; i++) {
    const [rx, ry] = roofSmokePts[i];
    if (
      rx < camX - 180 ||
      rx > camX + viewW + 180 ||
      ry < camY - 180 ||
      ry > camY + viewH + 180
    ) {
      continue;
    }
    drawSmokeColumn(rx, ry, i * 0.27, 110, 4);
  }
}

function drawGoldenHourLightingAndVignette(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  viewH: number,
): void {
  // Subtle cool twilight-blue environmental lighting mood contrasting warm streetlights
  ctx.save();
  const moodGrad = ctx.createLinearGradient(0, 0, viewW, viewH);
  moodGrad.addColorStop(0, 'rgba(30, 56, 98, 0.13)');
  moodGrad.addColorStop(0.5, 'rgba(18, 32, 58, 0.06)');
  moodGrad.addColorStop(1, 'rgba(12, 22, 44, 0.15)');
  ctx.fillStyle = moodGrad;
  ctx.fillRect(0, 0, viewW, viewH);
  ctx.restore();

  // Subtle cool-slate battlefield edge fog / vignette around outer perimeter
  ctx.save();
  const cx = viewW / 2;
  const cy = viewH / 2;
  const innerR = Math.min(viewW, viewH) * 0.44;
  const outerR = Math.hypot(cx, cy) * 1.06;
  const fog = ctx.createRadialGradient(cx, cy, innerR, cx, cy, outerR);
  fog.addColorStop(0, 'rgba(12, 20, 36, 0)');
  fog.addColorStop(0.75, 'rgba(14, 24, 42, 0.14)');
  fog.addColorStop(1, 'rgba(8, 14, 28, 0.36)');
  ctx.fillStyle = fog;
  ctx.fillRect(0, 0, viewW, viewH);
  ctx.restore();
}

function drawCinematicVignette(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  viewH: number,
  strength: number,
): void {
  ctx.save();
  const cx = viewW / 2;
  const cy = viewH / 2;
  const innerR = Math.min(viewW, viewH) * 0.42;
  const outerR = Math.hypot(cx, cy) * 1.05;
  const vig = ctx.createRadialGradient(cx, cy, innerR, cx, cy, outerR);
  vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vig.addColorStop(1, `rgba(8, 11, 18, ${strength})`);
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, viewW, viewH);
  ctx.restore();
}

function drawOffscreenIndicators(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  viewH: number,
  camX: number,
  camY: number,
  enemies: EnemySim[],
  timeSec: number,
): void {
  const margin = 34;
  for (const e of enemies) {
    if (e.kind !== 'boss_rat_king' && !e.isElite) continue;
    const sx = e.x - camX;
    const sy = e.y - camY;
    if (sx >= 20 && sx <= viewW - 20 && sy >= 20 && sy <= viewH - 20) continue;

    const cx = viewW / 2;
    const cy = viewH / 2;
    const angle = Math.atan2(sy - cy, sx - cx);
    const ix = Math.max(
      margin,
      Math.min(viewW - margin, cx + Math.cos(angle) * (viewW * 0.45)),
    );
    const iy = Math.max(
      margin,
      Math.min(viewH - margin, cy + Math.sin(angle) * (viewH * 0.43)),
    );
    const pulse = 1 + 0.14 * Math.sin(timeSec * 10);

    ctx.save();
    ctx.translate(ix, iy);
    ctx.rotate(angle);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = e.kind === 'boss_rat_king' ? '#EF3340' : '#FACC15';
    ctx.strokeStyle = '#12161F';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(15, 0);
    ctx.lineTo(-10, -10);
    ctx.lineTo(-5, 0);
    ctx.lineTo(-10, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}
