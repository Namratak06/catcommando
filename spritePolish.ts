import {CostumeId} from './gameTypes';

/**
 * Tight visible alpha bounds normalized to [0..1] of source image / frame dimensions.
 * Ensures bottom-center foot/base anchoring is pixel-accurate with zero floating gap.
 */
export interface NormalizedAlphaBounds {
  minX: number; // 0..1
  minY: number; // 0..1
  maxX: number; // 0..1
  maxY: number; // 0..1
  centerX: number; // 0..1 horizontal center of visible pixels
  bottomGap: number; // 1 - maxY (transparent padding below feet/base)
  visibleHeight: number; // maxY - minY
  visibleWidth: number; // maxX - minX
}

const DEFAULT_BOUNDS: NormalizedAlphaBounds = {
  minX: 0,
  minY: 0,
  maxX: 1,
  maxY: 1,
  centerX: 0.5,
  bottomGap: 0,
  visibleHeight: 1,
  visibleWidth: 1,
};

const staticBoundsCache = new WeakMap<HTMLImageElement, NormalizedAlphaBounds>();
const sheetBoundsCache = new Map<string, NormalizedAlphaBounds>();

let measureCanvas: HTMLCanvasElement | null = null;
let measureCtx: CanvasRenderingContext2D | null = null;

function getMeasureCtx(w: number, h: number): CanvasRenderingContext2D | null {
  if (typeof document === 'undefined') return null;
  if (!measureCanvas) {
    measureCanvas = document.createElement('canvas');
    measureCtx = measureCanvas.getContext('2d', {willReadFrequently: true});
  }
  if (!measureCtx) return null;
  if (measureCanvas.width !== w || measureCanvas.height !== h) {
    measureCanvas.width = w;
    measureCanvas.height = h;
  }
  return measureCtx;
}

/**
 * Measures tight non-transparent alpha bounds on a downscaled proxy canvas (fast, cached once).
 * Wrapped strictly in try/catch so cross-origin SecurityError NEVER crashes or drops a sprite.
 */
function measureRegionAlphaBounds(
  img: HTMLImageElement,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
): NormalizedAlphaBounds {
  if (!img.complete || img.naturalWidth <= 0 || sw <= 0 || sh <= 0) {
    return DEFAULT_BOUNDS;
  }
  const sampleW = Math.min(96, Math.max(16, Math.round(sw)));
  const sampleH = Math.min(96, Math.max(16, Math.round(sh)));
  const mctx = getMeasureCtx(sampleW, sampleH);
  if (!mctx) return DEFAULT_BOUNDS;

  try {
    mctx.clearRect(0, 0, sampleW, sampleH);
    mctx.drawImage(img, sx, sy, sw, sh, 0, 0, sampleW, sampleH);
    const data = mctx.getImageData(0, 0, sampleW, sampleH).data;

    let minX = sampleW;
    let minY = sampleH;
    let maxX = -1;
    let maxY = -1;

    for (let y = 0; y < sampleH; y++) {
      const rowOffset = y * sampleW * 4;
      for (let x = 0; x < sampleW; x++) {
        const alpha = data[rowOffset + x * 4 + 3];
        if (alpha > 18) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    if (maxX < minX || maxY < minY) {
      return DEFAULT_BOUNDS;
    }

    const nMinX = minX / sampleW;
    const nMinY = minY / sampleH;
    const nMaxX = (maxX + 1) / sampleW;
    const nMaxY = (maxY + 1) / sampleH;

    return {
      minX: nMinX,
      minY: nMinY,
      maxX: nMaxX,
      maxY: nMaxY,
      centerX: (nMinX + nMaxX) * 0.5,
      bottomGap: Math.max(0, 1 - nMaxY),
      visibleHeight: Math.max(0.05, nMaxY - nMinY),
      visibleWidth: Math.max(0.05, nMaxX - nMinX),
    };
  } catch {
    return DEFAULT_BOUNDS;
  }
}

export function getSpriteAlphaBounds(
  img: HTMLImageElement | null | undefined,
): NormalizedAlphaBounds {
  if (!img || !img.complete || img.naturalWidth === 0) {
    return DEFAULT_BOUNDS;
  }
  const cached = staticBoundsCache.get(img);
  if (cached) return cached;
  const bounds = measureRegionAlphaBounds(
    img,
    0,
    0,
    img.naturalWidth,
    img.naturalHeight,
  );
  staticBoundsCache.set(img, bounds);
  return bounds;
}

export function getSheetActionAlphaBounds(
  cacheKey: string,
  img: HTMLImageElement | null | undefined,
  frameWidth: number,
  frameHeight: number,
  sampleFrameIndex = 0,
): NormalizedAlphaBounds {
  if (!img || !img.complete || img.naturalWidth === 0) {
    return DEFAULT_BOUNDS;
  }
  const fullKey = `${cacheKey}_${frameWidth}x${frameHeight}_${sampleFrameIndex}`;
  const cached = sheetBoundsCache.get(fullKey);
  if (cached) return cached;

  const framesPerRow = Math.max(1, Math.floor(img.naturalWidth / frameWidth));
  const sx = (sampleFrameIndex % framesPerRow) * frameWidth;
  const sy = Math.floor(sampleFrameIndex / framesPerRow) * frameHeight;
  const bounds = measureRegionAlphaBounds(img, sx, sy, frameWidth, frameHeight);
  sheetBoundsCache.set(fullKey, bounds);
  return bounds;
}

// Reusable offscreen scratch canvas for crisp sprite-masked overlays (zero box artifacts!)
let scratchCanvas: HTMLCanvasElement | null = null;
let scratchCtx: CanvasRenderingContext2D | null = null;

function getScratchCtx(w: number, h: number): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} | null {
  if (typeof document === 'undefined') return null;
  const cw = Math.max(8, Math.ceil(w));
  const ch = Math.max(8, Math.ceil(h));
  if (!scratchCanvas) {
    scratchCanvas = document.createElement('canvas');
    scratchCtx = scratchCanvas.getContext('2d');
  }
  if (!scratchCtx) return null;
  if (scratchCanvas.width < cw || scratchCanvas.height < ch) {
    scratchCanvas.width = Math.max(scratchCanvas.width, cw);
    scratchCanvas.height = Math.max(scratchCanvas.height, ch);
  }
  scratchCtx.imageSmoothingEnabled = true;
  scratchCtx.imageSmoothingQuality = 'high';
  return {canvas: scratchCanvas, ctx: scratchCtx};
}

export interface SpriteOverlayEffect {
  /** Solid silhouette flash color (e.g. '#FFFFFF' on damage) */
  flashColor?: string;
  /** 0..1 flash blend strength */
  flashAlpha?: number;
  /** Subtle costume/status glaze color applied cleanly inside sprite alpha mask */
  tintColor?: string;
  tintAlpha?: number;
  tintComposite?: GlobalCompositeOperation;
  /** Warm golden rim highlight offset inside sprite silhouette */
  rimColor?: string;
  rimAlpha?: number;
}

/**
 * Draws a sprite or spritesheet sub-rect with crisp high-quality smoothing and optional
 * sprite-masked effects (hit flash, frost glaze, costume colorway, rim highlight) using
 * an offscreen alpha-masked scratch pass — NEVER produces square box artifacts!
 */
export function drawMaskedRegion(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  effect?: SpriteOverlayEffect,
): void {
  const hasEffect =
    effect &&
    ((effect.flashAlpha ?? 0) > 0.01 ||
      (effect.tintAlpha ?? 0) > 0.01 ||
      (effect.rimAlpha ?? 0) > 0.01);

  if (!hasEffect) {
    ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
    return;
  }

  // Render at 2x oversampled scratch resolution (capped at 256px) for razor-sharp edges
  const pad = 2;
  const ow = Math.min(256, Math.max(24, Math.ceil(dw * 2))) + pad * 2;
  const oh = Math.min(256, Math.max(24, Math.ceil(dh * 2))) + pad * 2;
  const scratch = getScratchCtx(ow, oh);
  if (!scratch) {
    ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
    return;
  }

  const {canvas: sc, ctx: sctx} = scratch;
  sctx.save();
  sctx.setTransform(1, 0, 0, 1, 0, 0);
  sctx.clearRect(0, 0, ow, oh);

  // 1. Base crisp sprite
  sctx.globalCompositeOperation = 'source-over';
  sctx.globalAlpha = 1;
  sctx.drawImage(img, sx, sy, sw, sh, pad, pad, ow - pad * 2, oh - pad * 2);

  // 2. Costume / status glaze masked strictly inside non-transparent sprite pixels
  if (effect.tintColor && (effect.tintAlpha ?? 0) > 0.01) {
    sctx.globalCompositeOperation = effect.tintComposite ?? 'source-atop';
    sctx.globalAlpha = Math.min(1, effect.tintAlpha ?? 0);
    sctx.fillStyle = effect.tintColor;
    sctx.fillRect(0, 0, ow, oh);
  }

  // 3. Subtle directional rim accent along sunlit top-left silhouette edge
  if (effect.rimColor && (effect.rimAlpha ?? 0) > 0.01) {
    sctx.globalCompositeOperation = 'source-atop';
    sctx.globalAlpha = Math.min(1, effect.rimAlpha ?? 0);
    const rGrad = sctx.createLinearGradient(0, 0, ow * 0.72, oh * 0.72);
    rGrad.addColorStop(0, effect.rimColor);
    rGrad.addColorStop(0.38, 'rgba(255, 255, 255, 0)');
    rGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    sctx.fillStyle = rGrad;
    sctx.fillRect(0, 0, ow, oh);
  }

  // 4. Crisp silhouette hit-flash masked strictly to sprite pixels
  if (effect.flashColor && (effect.flashAlpha ?? 0) > 0.01) {
    sctx.globalCompositeOperation = 'source-atop';
    sctx.globalAlpha = Math.min(1, effect.flashAlpha ?? 0);
    sctx.fillStyle = effect.flashColor;
    sctx.fillRect(0, 0, ow, oh);
  }

  sctx.restore();

  // Blit offscreen masked sprite cleanly onto main canvas
  ctx.drawImage(sc, pad, pad, ow - pad * 2, oh - pad * 2, dx, dy, dw, dh);
}

/**
 * Returns clean sprite-masked colorway & warm rim parameters for each Commando Cat costume,
 * keeping facial expression, goggles, and bold ink outlines crisp and readable.
 */
export function getCostumeMaskEffect(costumeId: CostumeId): SpriteOverlayEffect {
  switch (costumeId) {
    case 'arctic':
      return {
        tintColor: '#7DD3FC',
        tintAlpha: 0.34,
        tintComposite: 'source-atop',
        rimColor: '#E0F2FE',
        rimAlpha: 0.45,
      };
    case 'stealth':
      return {
        tintColor: '#6D28D9',
        tintAlpha: 0.38,
        tintComposite: 'source-atop',
        rimColor: '#C084FC',
        rimAlpha: 0.42,
      };
    case 'veteran':
      return {
        tintColor: '#F59E0B',
        tintAlpha: 0.3,
        tintComposite: 'source-atop',
        rimColor: '#FEF08A',
        rimAlpha: 0.52,
      };
    case 'commando':
    default:
      return {
        rimColor: '#FFD275',
        rimAlpha: 0.22,
      };
  }
}

/**
 * Consistent golden-hour two-layer ground shadow:
 * 1) Soft directional cast shadow aligned to the sunset sun vector (top-left -> bottom-right)
 * 2) Tight dark ambient-occlusion contact core directly underneath feet/tires/base
 */
export const HERO_VISUAL_SCALE = 1.25;

export function drawGroundedShadow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radiusX: number,
  radiusY: number,
  options?: {
    castScale?: number;
    contactAlpha?: number;
    castAlpha?: number;
    offsetScale?: number;
    aoAlpha?: number;
    aoScale?: number;
  },
): void {
  const rx = Math.max(2, radiusX);
  const ry = Math.max(1, radiusY);
  const castScale = options?.castScale ?? 1.24;
  const contactAlpha = options?.contactAlpha ?? 0.54;
  const castAlpha = options?.castAlpha ?? 0.3;
  const offsetScale = options?.offsetScale ?? 1.0;
  const aoAlpha = options?.aoAlpha ?? 0.24;
  const aoScale = options?.aoScale ?? 1.48;

  // Unified twilight-angle directional cast direction: top-left -> bottom-right
  const castOx = Math.max(4, rx * 0.36) * offsetScale;
  const castOy = Math.max(2, ry * 0.3) * offsetScale;

  ctx.save();
  // 1) Soft ambient occlusion halo grounding entity base into pavement
  if (aoAlpha > 0.01) {
    const aoRx = Math.max(3, rx * aoScale);
    const aoRy = Math.max(2, ry * aoScale);
    ctx.save();
    ctx.translate(x, y + 1);
    ctx.scale(1, aoRy / aoRx);
    const aoGrad = ctx.createRadialGradient(0, 0, aoRx * 0.2, 0, 0, aoRx);
    aoGrad.addColorStop(0, `rgba(4, 8, 16, ${aoAlpha})`);
    aoGrad.addColorStop(1, 'rgba(4, 8, 16, 0)');
    ctx.fillStyle = aoGrad;
    ctx.beginPath();
    ctx.arc(0, 0, aoRx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 2) Soft directional cast shadow
  ctx.fillStyle = `rgba(7, 11, 22, ${castAlpha})`;
  ctx.beginPath();
  ctx.ellipse(
    x + castOx,
    y + castOy,
    rx * castScale,
    ry * (castScale * 0.92),
    0.1,
    0,
    Math.PI * 2,
  );
  ctx.fill();

  // 3) Crisp dark contact shadow core directly under feet / tires / foundation
  ctx.fillStyle = `rgba(4, 7, 14, ${contactAlpha})`;
  ctx.beginPath();
  ctx.ellipse(x, y, rx * 0.86, ry * 0.78, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Shortest-angle interpolation helper so weapon aiming glides smoothly across +/-PI wrap.
 */
export function approachAngle(
  current: number,
  target: number,
  rate: number,
  dt: number,
): number {
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * (1 - Math.exp(-rate * dt));
}

export interface WeaponErgonomics {
  /** Counter-rotation (rad) to align the illustrated barrel straight along +X */
  pitchRad: number;
  /** Distance from cat torso pivot forward to weapon grip/receiver */
  holdForward: number;
  /** Draw center offset along image local space after horizontal flip */
  gripOffsetX: number;
  gripOffsetY: number;
  /** Distance from cat torso pivot to exact barrel tip (at 0 recoil) */
  muzzleReach: number;
  /** Distance from cat torso pivot to brass shell ejection breech */
  breechReach: number;
  /** Slight vertical barrel centerline offset relative to hand pivot */
  barrelLiftY: number;
}

export function getWeaponErgonomics(
  weaponId: 'pistol' | 'shotgun' | 'machinegun',
): WeaponErgonomics {
  if (weaponId === 'shotgun') {
    return {
      pitchRad: 0.35,
      holdForward: 18,
      gripOffsetX: -0.42,
      gripOffsetY: -0.48,
      muzzleReach: 41,
      breechReach: 15,
      barrelLiftY: -1.5,
    };
  }
  if (weaponId === 'machinegun') {
    return {
      pitchRad: 0.36,
      holdForward: 17,
      gripOffsetX: -0.44,
      gripOffsetY: -0.5,
      muzzleReach: 41,
      breechReach: 14,
      barrelLiftY: -1.5,
    };
  }
  return {
    pitchRad: 0.41,
    holdForward: 19,
    gripOffsetX: -0.46,
    gripOffsetY: -0.52,
    muzzleReach: 34,
    breechReach: 16,
    barrelLiftY: -2,
  };
}

/**
 * Exact chibi Commando Cat chest/grip pivot, barrel tip, and breech coordinates in world space.
 * Anchored cleanly at the lower-chest/hand grip well below the expressive tabby face & goggles.
 * Shared between App.tsx (bullet spawns, shells) and cityRenderer.ts (gun & muzzle flash).
 */
export function getPlayerWeaponWorldPoints(
  x: number,
  y: number,
  aimAngle: number,
  recoilOffset: number,
  recoilAngle: number,
  hopOffsetY: number,
  weaponId: 'pistol' | 'shotgun' | 'machinegun',
  scale = HERO_VISUAL_SCALE,
) {
  const ergo = getWeaponErgonomics(weaponId);
  const aimLeft = Math.cos(aimAngle) < 0;
  const kickAngle = (aimLeft ? 1 : -1) * recoilAngle;
  const effectiveAim = aimAngle + kickAngle;
  const pivotX = x + (aimLeft ? -5.0 : 5.0) * scale;
  const pivotY = y - 14.5 * scale + hopOffsetY * 0.78;

  const cosA = Math.cos(effectiveAim);
  const sinA = Math.sin(effectiveAim);
  const perpX = -sinA * (aimLeft ? -1 : 1);
  const perpY = cosA * (aimLeft ? -1 : 1);

  const muzzleDist = Math.max(12, (ergo.muzzleReach - recoilOffset) * scale);
  const breechDist = Math.max(8, (ergo.breechReach - recoilOffset) * scale);
  const lift = ergo.barrelLiftY * scale;

  return {
    pivotX,
    pivotY,
    aimLeft,
    effectiveAim,
    muzzleX: pivotX + cosA * muzzleDist + perpX * lift,
    muzzleY: pivotY + sinA * muzzleDist + perpY * lift,
    breechX: pivotX + cosA * breechDist + perpX * (lift - 3 * scale),
    breechY: pivotY + sinA * breechDist + perpY * (lift - 3 * scale),
    ergo,
  };
}

