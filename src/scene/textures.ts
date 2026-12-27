import * as THREE from 'three';
import type { LaptopScreenMode } from '../types/multiverse';

export type WoodTone = 'walnut' | 'oak' | 'mahogany';
export type PlasterTheme = 'warm' | 'euro_grey' | 'hospital' | 'dark_loft';
export type PosterKind =
  | 'truck_art'
  | 'lahore_synth'
  | 'corkboard'
  | 'calendar'
  | 'whiteboard_startup'
  | 'degree_frame';

export interface WoodTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

export interface PlasterTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}

// ============================================================================
// Internal Utilities: Seeded PRNG, Periodic Seamless Noise, Canvas & LRU Cache
// ============================================================================

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function hashGrid(ix: number, iy: number, periodX: number, periodY: number, seed: number): number {
  const wx = ((ix % periodX) + periodX) % periodX;
  const wy = ((iy % periodY) + periodY) % periodY;
  let n = Math.imul(wx, 374761393) + Math.imul(wy, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function fade(t: number): number {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function periodicNoise2D(
  u: number,
  v: number,
  freqX: number,
  freqY: number,
  seed: number
): number {
  const x = u * freqX;
  const y = v * freqY;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = fade(x - ix);
  const fy = fade(y - iy);

  const a = hashGrid(ix, iy, freqX, freqY, seed);
  const b = hashGrid(ix + 1, iy, freqX, freqY, seed);
  const c = hashGrid(ix, iy + 1, freqX, freqY, seed);
  const d = hashGrid(ix + 1, iy + 1, freqX, freqY, seed);

  return lerp(lerp(a, b, fx), lerp(c, d, fx), fy);
}

function periodicFbm2D(
  u: number,
  v: number,
  baseFreqX: number,
  baseFreqY: number,
  octaves: number,
  seed: number
): number {
  let value = 0;
  let amp = 0.5;
  let norm = 0;
  let fx = baseFreqX;
  let fy = baseFreqY;
  for (let i = 0; i < octaves; i++) {
    value += amp * periodicNoise2D(u, v, fx, fy, seed + i * 97);
    norm += amp;
    amp *= 0.5;
    fx *= 2;
    fy *= 2;
  }
  return value / norm;
}

function createCanvas(width: number, height: number): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Failed to acquire 2D rendering context for procedural texture.');
  }
  return { canvas, ctx };
}

interface TextureOptions {
  isColor?: boolean;
  wrap?: THREE.Wrapping;
  repeatX?: number;
  repeatY?: number;
}

function makeCanvasTexture(
  canvas: HTMLCanvasElement,
  options: TextureOptions = {}
): THREE.CanvasTexture {
  const { isColor = true, wrap = THREE.RepeatWrapping, repeatX = 1, repeatY = 1 } = options;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  texture.wrapS = wrap;
  texture.wrapT = wrap;
  texture.repeat.set(repeatX, repeatY);
  texture.anisotropy = 8;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [128, 128, 128];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (c: number) => clamp(Math.round(c), 0, 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function shadeHex(hex: string, factor: number): string {
  const [r, g, b] = hexToRgb(hex);
  return rgbToHex(r * factor, g * factor, b * factor);
}

class BoundedTextureCache<T> {
  private map = new Map<string, T>();
  constructor(
    private maxEntries: number,
    private disposer: (value: T) => void
  ) {}

  get(key: string): T | undefined {
    const val = this.map.get(key);
    if (val !== undefined) {
      this.map.delete(key);
      this.map.set(key, val);
    }
    return val;
  }

  set(key: string, value: T): void {
    if (this.map.has(key)) {
      this.map.delete(key);
    }
    this.map.set(key, value);
    while (this.map.size > this.maxEntries) {
      const oldestKey = this.map.keys().next().value;
      if (oldestKey === undefined) break;
      const oldest = this.map.get(oldestKey);
      this.map.delete(oldestKey);
      if (oldest !== undefined) {
        this.disposer(oldest);
      }
    }
  }

  clear(): void {
    for (const value of this.map.values()) {
      this.disposer(value);
    }
    this.map.clear();
  }
}

// ============================================================================
// Caches
// ============================================================================

const woodCache = new Map<WoodTone, WoodTextureSet>();
const plasterCache = new Map<PlasterTheme, PlasterTextureSet>();
let rugCache: THREE.CanvasTexture | null = null;
const posterCache = new Map<PosterKind, THREE.CanvasTexture>();

const laptopCache = new BoundedTextureCache<THREE.CanvasTexture>(64, (t) => t.dispose());
const bookSpineCache = new BoundedTextureCache<THREE.CanvasTexture>(96, (t) => t.dispose());
const alarmClockCache = new BoundedTextureCache<THREE.CanvasTexture>(48, (t) => t.dispose());

export function disposeCachedTextures(): void {
  for (const set of woodCache.values()) {
    set.map.dispose();
    set.bumpMap.dispose();
    set.roughnessMap.dispose();
  }
  woodCache.clear();

  for (const set of plasterCache.values()) {
    set.map.dispose();
    set.bumpMap.dispose();
  }
  plasterCache.clear();

  if (rugCache) {
    rugCache.dispose();
    rugCache = null;
  }

  for (const tex of posterCache.values()) {
    tex.dispose();
  }
  posterCache.clear();

  laptopCache.clear();
  bookSpineCache.clear();
  alarmClockCache.clear();
}

// ============================================================================
// 1. Procedural Wood PBR Set (Albedo + Bump + Roughness)
// ============================================================================

interface WoodPalette {
  seed: number;
  base: [number, number, number];
  dark: [number, number, number];
  highlight: [number, number, number];
  pore: [number, number, number];
  roughBase: number;
  roughSpan: number;
}

const WOOD_PALETTES: Record<WoodTone, WoodPalette> = {
  walnut: {
    seed: 1031,
    base: [96, 61, 39],
    dark: [42, 24, 14],
    highlight: [136, 92, 60],
    pore: [26, 14, 9],
    roughBase: 0.42,
    roughSpan: 0.28,
  },
  oak: {
    seed: 2089,
    base: [176, 134, 88],
    dark: [118, 82, 46],
    highlight: [212, 174, 124],
    pore: [86, 56, 30],
    roughBase: 0.48,
    roughSpan: 0.26,
  },
  mahogany: {
    seed: 3187,
    base: [106, 39, 30],
    dark: [48, 14, 12],
    highlight: [148, 63, 44],
    pore: [30, 8, 7],
    roughBase: 0.28,
    roughSpan: 0.24,
  },
};

export function getWoodTextures(tone: WoodTone = 'walnut'): WoodTextureSet {
  const existing = woodCache.get(tone);
  if (existing) return existing;

  const palette = WOOD_PALETTES[tone];
  const size = 512; // 512px crisp pixel-synthesized PBR with rich pores & multi-plank joinery
  const colorTarget = createCanvas(size, size);
  const bumpTarget = createCanvas(size, size);
  const roughTarget = createCanvas(size, size);

  const colorImg = colorTarget.ctx.createImageData(size, size);
  const bumpImg = bumpTarget.ctx.createImageData(size, size);
  const roughImg = roughTarget.ctx.createImageData(size, size);

  const rand = mulberry32(palette.seed);
  const plankCount = 4;
  const plankOffsets: number[] = [];
  const plankJoints: number[] = [];
  const plankShade: number[] = [];
  for (let p = 0; p < plankCount; p++) {
    plankOffsets.push(rand() * 10);
    plankJoints.push((p * 0.37 + 0.19 + rand() * 0.14) % 1.0);
    plankShade.push(0.91 + rand() * 0.18);
  }

  // Subtle organic knots localized per plank
  const knots = [
    { u: 0.24, v: 0.13, rx: 0.055, ry: 0.022, strength: 0.85 },
    { u: 0.72, v: 0.38, rx: 0.048, ry: 0.019, strength: 0.75 },
    { u: 0.41, v: 0.64, rx: 0.06, ry: 0.024, strength: 0.9 },
    { u: 0.83, v: 0.87, rx: 0.045, ry: 0.018, strength: 0.68 },
  ];

  const cData = colorImg.data;
  const bData = bumpImg.data;
  const rData = roughImg.data;

  for (let y = 0; y < size; y++) {
    const v = y / size;
    const plankFloat = v * plankCount;
    const plankIdx = Math.floor(plankFloat) % plankCount;
    const localV = plankFloat - Math.floor(plankFloat);

    // Distance to horizontal plank bevel seam
    const seamDistY = Math.min(localV, 1 - localV) * (size / plankCount);
    const seedP = palette.seed + plankIdx * 173;
    const offsetU = plankOffsets[plankIdx];
    const jointU = plankJoints[plankIdx];
    const shadeP = plankShade[plankIdx];

    for (let x = 0; x < size; x++) {
      const u = x / size;
      const idx = (y * size + x) * 4;

      // Staggered vertical plank end-joint distance
      let duJoint = Math.abs(u - jointU);
      duJoint = Math.min(duJoint, 1 - duJoint);
      const seamDistX = duJoint * size;

      // Wrap-safe coordinates per plank
      const uSample = (u + offsetU) % 1.0;

      // Knot displacement & darkening
      let knotDeflect = 0;
      let knotCore = 0;
      for (let k = 0; k < knots.length; k++) {
        const kn = knots[k];
        let ku = u - kn.u;
        if (ku > 0.5) ku -= 1;
        if (ku < -0.5) ku += 1;
        let kv = v - kn.v;
        if (kv > 0.5) kv -= 1;
        if (kv < -0.5) kv += 1;
        const dx = ku / kn.rx;
        const dy = kv / kn.ry;
        const d2 = dx * dx + dy * dy;
        if (d2 < 6.0) {
          const falloff = Math.exp(-d2 * 0.72);
          knotDeflect += falloff * kn.strength * 0.24 * (dy >= 0 ? 1 : -1);
          if (d2 < 1.35) {
            knotCore = Math.max(knotCore, (1 - d2 / 1.35) * kn.strength);
          }
        }
      }

      // Multi-scale periodic grain warp
      const broadWarp = periodicFbm2D(uSample, v, 2, 6, 4, seedP);
      const fineWarp = periodicNoise2D(uSample, v, 8, 32, seedP + 41);

      // Elongated cathedral growth rings
      const ringCoord =
        (localV * 7.5 + broadWarp * 3.8 + knotDeflect * 6.0 + fineWarp * 0.32) * Math.PI * 2;
      const rawRing = 0.5 + 0.5 * Math.sin(ringCoord);
      const latewood = Math.pow(rawRing, 1.85);

      // Fine anisotropic wood fibers running along X
      const fiber = periodicFbm2D(uSample, v, 6, 64, 3, seedP + 89);
      const microStreak = periodicNoise2D(uSample, v, 16, 128, seedP + 131);

      // Open wood vessel pores (tiny elongated dark pits along grain)
      const poreNoise = periodicNoise2D(uSample, v, 32, 128, seedP + 211);
      const poreMask = poreNoise > 0.84 ? (poreNoise - 0.84) / 0.16 : 0;

      // Subtle chatoyancy / satin reflection shimmer across broad grain
      const sheenBand = periodicNoise2D(uSample, v, 4, 4, seedP + 307);

      // Combine albedo channels
      const grainMix = clamp(latewood * 0.68 + fiber * 0.32, 0, 1);
      let r = lerp(palette.dark[0], palette.base[0], grainMix);
      let g = lerp(palette.dark[1], palette.base[1], grainMix);
      let b = lerp(palette.dark[2], palette.base[2], grainMix);

      // Warm sapwood highlight streaks
      const hiAmt = clamp((fiber - 0.58) * 1.45 + (sheenBand - 0.5) * 0.22, 0, 0.55);
      r = lerp(r, palette.highlight[0], hiAmt);
      g = lerp(g, palette.highlight[1], hiAmt);
      b = lerp(b, palette.highlight[2], hiAmt);

      // Micro-fiber nuance
      const streakDelta = (microStreak - 0.5) * 14;
      r += streakDelta;
      g += streakDelta * 0.85;
      b += streakDelta * 0.7;

      // Dark resin knot core with concentric dark rings
      if (knotCore > 0) {
        const knotRing = 0.55 + 0.45 * Math.sin(knotCore * 18.0);
        const knotAmt = clamp(knotCore * 0.85 * knotRing, 0, 0.92);
        r = lerp(r, palette.pore[0] * 0.85, knotAmt);
        g = lerp(g, palette.pore[1] * 0.82, knotAmt);
        b = lerp(b, palette.pore[2] * 0.8, knotAmt);
      }

      // Open wood pores
      if (poreMask > 0) {
        const pAmt = poreMask * 0.65;
        r = lerp(r, palette.pore[0], pAmt);
        g = lerp(g, palette.pore[1], pAmt);
        b = lerp(b, palette.pore[2], pAmt);
      }

      // Per-plank tonal variety
      r *= shadeP;
      g *= shadeP;
      b *= shadeP;

      // Bump height (0..1) and roughness (0..1)
      let height = 0.55 + (grainMix - 0.5) * 0.28 + (microStreak - 0.5) * 0.14 - poreMask * 0.34;
      height -= knotCore * 0.16;

      let rough =
        palette.roughBase +
        (1 - grainMix) * palette.roughSpan * 0.65 +
        poreMask * 0.3 +
        (1 - sheenBand) * 0.08;
      rough += knotCore * 0.12;

      // Plank V-groove seams (beveled dark recess + crisp catchlight lip)
      const minSeam = Math.min(seamDistY, seamDistX * 1.15);
      if (minSeam < 3.2) {
        const t = minSeam / 3.2; // 0 at center of groove, 1 at flat surface
        const groove = 1 - t * t;
        r *= 1 - groove * 0.78;
        g *= 1 - groove * 0.8;
        b *= 1 - groove * 0.82;
        height = lerp(height, 0.04, groove);
        rough = lerp(rough, 0.94, groove);
      } else if (seamDistY >= 3.2 && seamDistY < 5.5 && localV < 0.5) {
        // Subtle chamfered specular lip on one plank edge
        const lip = 1 - (seamDistY - 3.2) / 2.3;
        r += lip * 10;
        g += lip * 8;
        b += lip * 6;
        height += lip * 0.05;
      }

      cData[idx] = clamp(Math.round(r), 0, 255);
      cData[idx + 1] = clamp(Math.round(g), 0, 255);
      cData[idx + 2] = clamp(Math.round(b), 0, 255);
      cData[idx + 3] = 255;

      const bVal = clamp(Math.round(height * 255), 0, 255);
      bData[idx] = bVal;
      bData[idx + 1] = bVal;
      bData[idx + 2] = bVal;
      bData[idx + 3] = 255;

      const rVal = clamp(Math.round(rough * 255), 0, 255);
      rData[idx] = rVal;
      rData[idx + 1] = rVal;
      rData[idx + 2] = rVal;
      rData[idx + 3] = 255;
    }
  }

  colorTarget.ctx.putImageData(colorImg, 0, 0);
  bumpTarget.ctx.putImageData(bumpImg, 0, 0);
  roughTarget.ctx.putImageData(roughImg, 0, 0);

  const set: WoodTextureSet = {
    map: makeCanvasTexture(colorTarget.canvas, { isColor: true, wrap: THREE.RepeatWrapping }),
    bumpMap: makeCanvasTexture(bumpTarget.canvas, { isColor: false, wrap: THREE.RepeatWrapping }),
    roughnessMap: makeCanvasTexture(roughTarget.canvas, {
      isColor: false,
      wrap: THREE.RepeatWrapping,
    }),
  };

  woodCache.set(tone, set);
  return set;
}

// ============================================================================
// 2. Procedural Lime-Plaster / Architectural Wall PBR Set (Albedo + Bump)
// ============================================================================

interface PlasterPalette {
  seed: number;
  base: [number, number, number];
  mottle: [number, number, number];
  grime: [number, number, number];
  trowelContrast: number;
  gritAmp: number;
  baseboardGrime: number;
}

const PLASTER_PALETTES: Record<PlasterTheme, PlasterPalette> = {
  warm: {
    seed: 4127,
    base: [232, 221, 200],
    mottle: [212, 198, 174],
    grime: [148, 132, 108],
    trowelContrast: 0.72,
    gritAmp: 0.55,
    baseboardGrime: 0.34,
  },
  euro_grey: {
    seed: 5233,
    base: [204, 208, 213],
    mottle: [184, 189, 196],
    grime: [134, 140, 148],
    trowelContrast: 0.52,
    gritAmp: 0.38,
    baseboardGrime: 0.16,
  },
  hospital: {
    seed: 6359,
    base: [212, 228, 222],
    mottle: [192, 212, 204],
    grime: [130, 152, 144],
    trowelContrast: 0.4,
    gritAmp: 0.35,
    baseboardGrime: 0.28,
  },
  dark_loft: {
    seed: 7477,
    base: [46, 50, 58],
    mottle: [31, 34, 41],
    grime: [18, 20, 25],
    trowelContrast: 0.9,
    gritAmp: 0.65,
    baseboardGrime: 0.25,
  },
};

export function getPlasterWallTextures(theme: PlasterTheme = 'warm'): PlasterTextureSet {
  const existing = plasterCache.get(theme);
  if (existing) return existing;

  const p = PLASTER_PALETTES[theme];
  const size = 512;

  // Step 1: Paint seamless overlapping plaster trowel arcs into an offscreen height buffer
  const trowelLayer = createCanvas(size, size);
  const tCtx = trowelLayer.ctx;
  tCtx.fillStyle = '#808080';
  tCtx.fillRect(0, 0, size, size);

  const rand = mulberry32(p.seed);
  for (let i = 0; i < 110; i++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const rad = 28 + rand() * 76;
    const startA = rand() * Math.PI * 2;
    const spanA = 0.65 + rand() * 1.4;
    const bright = Math.round(112 + rand() * 34);
    const alpha = 0.08 + rand() * 0.14;

    // Wrap across edges so trowel arcs tile seamlessly horizontally & vertically
    for (let ox = -size; ox <= size; ox += size) {
      for (let oy = -size; oy <= size; oy += size) {
        const px = cx + ox;
        const py = cy + oy;
        if (px + rad < -10 || px - rad > size + 10 || py + rad < -10 || py - rad > size + 10) {
          continue;
        }
        tCtx.beginPath();
        tCtx.arc(px, py, rad, startA, startA + spanA);
        tCtx.strokeStyle = `rgba(${bright}, ${bright}, ${bright}, ${alpha.toFixed(3)})`;
        tCtx.lineWidth = 4 + rand() * 12;
        tCtx.lineCap = 'round';
        tCtx.stroke();
      }
    }
  }

  // Add subtle hairline plaster micro-cracks (very delicate)
  tCtx.lineWidth = 0.8;
  for (let c = 0; c < 6; c++) {
    let px = rand() * size;
    let py = rand() * size;
    tCtx.beginPath();
    tCtx.moveTo(px, py);
    for (let s = 0; s < 14; s++) {
      px += (rand() - 0.5) * 14;
      py += (rand() - 0.35) * 12;
      tCtx.lineTo(px, py);
    }
    tCtx.strokeStyle = 'rgba(72, 72, 72, 0.24)';
    tCtx.stroke();
  }

  const trowelData = tCtx.getImageData(0, 0, size, size).data;

  // Step 2: Synthesize albedo + bump pixel buffers with periodic FBM, fine sand grain, and baseboard patina
  const colorTarget = createCanvas(size, size);
  const bumpTarget = createCanvas(size, size);
  const colorImg = colorTarget.ctx.createImageData(size, size);
  const bumpImg = bumpTarget.ctx.createImageData(size, size);
  const cData = colorImg.data;
  const bData = bumpImg.data;

  for (let y = 0; y < size; y++) {
    const v = y / size;
    // Gentle grime / humidity darkening near floor baseboard (bottom 18% of canvas)
    const floorProx = clamp((v - 0.8) / 0.2, 0, 1);
    const floorCurve = floorProx * floorProx;

    for (let x = 0; x < size; x++) {
      const u = x / size;
      const idx = (y * size + x) * 4;

      const broad = periodicFbm2D(u, v, 4, 4, 4, p.seed + 19);
      const medium = periodicFbm2D(u, v, 12, 12, 3, p.seed + 67);
      const microGrit = periodicNoise2D(u, v, 64, 64, p.seed + 149);
      const fineSpeck = periodicNoise2D(u, v, 128, 128, p.seed + 251);

      const trowelNorm = (trowelData[idx] / 255 - 0.5) * 2.0; // -1..1

      const wash = clamp(broad * 0.65 + medium * 0.35, 0, 1);
      let r = lerp(p.mottle[0], p.base[0], wash);
      let g = lerp(p.mottle[1], p.base[1], wash);
      let b = lerp(p.mottle[2], p.base[2], wash);

      // Trowel directional shading nuance
      const trowelShift = trowelNorm * 14 * p.trowelContrast;
      r += trowelShift;
      g += trowelShift * 0.98;
      b += trowelShift * 0.95;

      // Micro sand-lime grain
      const gritDelta = ((microGrit - 0.5) * 8 + (fineSpeck - 0.5) * 5) * p.gritAmp;
      r += gritDelta;
      g += gritDelta;
      b += gritDelta;

      // Delicate aged patina near baseboard, broken up organically by noise
      if (floorCurve > 0.001) {
        const grimeMod = floorCurve * p.baseboardGrime * (0.55 + medium * 0.9);
        r = lerp(r, p.grime[0], clamp(grimeMod, 0, 0.72));
        g = lerp(g, p.grime[1], clamp(grimeMod, 0, 0.72));
        b = lerp(b, p.grime[2], clamp(grimeMod, 0, 0.72));
      }

      // Subtle top ceiling shadow veil
      if (v < 0.06) {
        const topShade = (1 - v / 0.06) * 0.08;
        r *= 1 - topShade;
        g *= 1 - topShade;
        b *= 1 - topShade;
      }

      const bumpHeight = clamp(
        0.5 +
          trowelNorm * 0.28 * p.trowelContrast +
          (medium - 0.5) * 0.16 +
          (microGrit - 0.5) * 0.18 * p.gritAmp +
          (fineSpeck - 0.5) * 0.14 * p.gritAmp,
        0,
        1
      );

      cData[idx] = clamp(Math.round(r), 0, 255);
      cData[idx + 1] = clamp(Math.round(g), 0, 255);
      cData[idx + 2] = clamp(Math.round(b), 0, 255);
      cData[idx + 3] = 255;

      const bv = Math.round(bumpHeight * 255);
      bData[idx] = bv;
      bData[idx + 1] = bv;
      bData[idx + 2] = bv;
      bData[idx + 3] = 255;
    }
  }

  colorTarget.ctx.putImageData(colorImg, 0, 0);
  bumpTarget.ctx.putImageData(bumpImg, 0, 0);

  const set: PlasterTextureSet = {
    map: makeCanvasTexture(colorTarget.canvas, { isColor: true, wrap: THREE.RepeatWrapping }),
    bumpMap: makeCanvasTexture(bumpTarget.canvas, { isColor: false, wrap: THREE.RepeatWrapping }),
  };

  plasterCache.set(theme, set);
  return set;
}

// ============================================================================
// 3. Hand-Woven Pakistani Bokhara / Kilim Rug Texture (1024 x 1024)
// ============================================================================

export function getPakistaniRugTexture(): THREE.CanvasTexture {
  if (rugCache) return rugCache;

  const size = 1024;
  const { canvas, ctx } = createCanvas(size, size);
  const rand = mulberry32(90210);

  const crimson = '#7d1820';
  const crimsonDeep = '#580e14';
  const indigo = '#16213c';
  const gold = '#d4a348';
  const goldBright = '#e8c474';
  const cream = '#eee0c5';
  const emerald = '#1a4939';
  const rust = '#b4482a';

  // Background under fringe (subtle dark wool backing)
  ctx.fillStyle = '#241812';
  ctx.fillRect(0, 0, size, size);

  const fringeH = 38;
  const rugY = fringeH;
  const rugH = size - fringeH * 2;

  // Draw hand-tied cream cotton fringes at top & bottom
  const drawFringe = (yStart: number, goingUp: boolean) => {
    for (let x = 6; x < size - 6; x += 6) {
      const sway = (rand() - 0.5) * 4.5;
      const len = fringeH - 4 + rand() * 3.5;
      const yEnd = goingUp ? yStart - len : yStart + len;
      const tone = Math.round(218 + rand() * 26);

      ctx.strokeStyle = `rgb(${tone}, ${tone - 14}, ${tone - 36})`;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(x, yStart);
      ctx.quadraticCurveTo(x + sway * 0.6, (yStart + yEnd) * 0.5, x + sway, yEnd);
      ctx.stroke();

      // Tiny knot bead at selvedge
      ctx.fillStyle = '#d9c5a2';
      ctx.fillRect(x - 1.5, goingUp ? yStart - 4 : yStart, 3, 4);
    }
  };
  drawFringe(rugY, true);
  drawFringe(rugY + rugH, false);

  // Main rug body base (deep madder crimson with subtle abrash vegetable-dye bands)
  ctx.fillStyle = crimson;
  ctx.fillRect(0, rugY, size, rugH);

  for (let band = 0; band < 28; band++) {
    const by = rugY + (band / 28) * rugH;
    const bh = rugH / 28 + 1;
    const alpha = (rand() - 0.5) * 0.1;
    ctx.fillStyle = alpha > 0 ? `rgba(210, 62, 46, ${alpha})` : `rgba(38, 6, 12, ${-alpha})`;
    ctx.fillRect(0, by, size, bh);
  }

  // Woven Kilim end-skirt bands (top & bottom decorative zig-zag selvedge)
  const drawKilimSkirt = (yTop: number) => {
    ctx.fillStyle = indigo;
    ctx.fillRect(0, yTop, size, 20);
    ctx.fillStyle = gold;
    for (let x = 0; x < size; x += 24) {
      ctx.beginPath();
      ctx.moveTo(x, yTop + 18);
      ctx.lineTo(x + 12, yTop + 3);
      ctx.lineTo(x + 24, yTop + 18);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = cream;
      ctx.fillRect(x + 10, yTop + 10, 4, 4);
      ctx.fillStyle = gold;
    }
  };
  drawKilimSkirt(rugY);
  drawKilimSkirt(rugY + rugH - 20);

  // Outer multi-tiered frame borders
  const bx = 26;
  const by = rugY + 28;
  const bw = size - bx * 2;
  const bh = rugH - 56;

  // Outer crimson guard
  ctx.strokeStyle = gold;
  ctx.lineWidth = 6;
  ctx.strokeRect(bx, by, bw, bh);

  // Wide midnight indigo main border
  const mainPad = 18;
  const mx = bx + mainPad;
  const my = by + mainPad;
  const mw = bw - mainPad * 2;
  const mh = bh - mainPad * 2;

  ctx.strokeStyle = indigo;
  ctx.lineWidth = 66;
  ctx.strokeRect(mx + 33, my + 33, mw - 66, mh - 66);

  // Gold & cream inner/outer pin-stripes around main border
  ctx.strokeStyle = cream;
  ctx.lineWidth = 4;
  ctx.strokeRect(mx + 2, my + 2, mw - 4, mh - 4);
  ctx.strokeRect(mx + 64, my + 64, mw - 128, mh - 128);

  ctx.strokeStyle = gold;
  ctx.lineWidth = 3;
  ctx.strokeRect(mx + 8, my + 8, mw - 16, mh - 16);
  ctx.strokeRect(mx + 58, my + 58, mw - 116, mh - 116);

  // Repeating geometric star rosettes along the main indigo border
  const drawBorderMedallion = (cx: number, cy: number, r: number) => {
    ctx.save();
    ctx.translate(cx, cy);

    // Outer stepped diamond in gold
    ctx.fillStyle = gold;
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r * 0.92, 0);
    ctx.lineTo(0, r);
    ctx.lineTo(-r * 0.92, 0);
    ctx.closePath();
    ctx.fill();

    // Inner crimson octagon
    ctx.fillStyle = crimson;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 + Math.PI / 8;
      const px = Math.cos(a) * r * 0.58;
      const py = Math.sin(a) * r * 0.58;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();

    // Cream 4-point star
    ctx.fillStyle = cream;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const rad = i % 2 === 0 ? r * 0.36 : r * 0.14;
      const px = Math.cos(a) * rad;
      const py = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();

    // Emerald heart dot
    ctx.fillStyle = emerald;
    ctx.fillRect(-3, -3, 6, 6);
    ctx.restore();
  };

  const borderMidTop = my + 33;
  const borderMidBot = my + mh - 33;
  const borderMidLeft = mx + 33;
  const borderMidRight = mx + mw - 33;

  const hSteps = 12;
  for (let i = 0; i <= hSteps; i++) {
    const px = lerp(borderMidLeft, borderMidRight, i / hSteps);
    drawBorderMedallion(px, borderMidTop, 20);
    drawBorderMedallion(px, borderMidBot, 20);
  }
  const vSteps = 10;
  for (let j = 1; j < vSteps; j++) {
    const py = lerp(borderMidTop, borderMidBot, j / vSteps);
    drawBorderMedallion(borderMidLeft, py, 20);
    drawBorderMedallion(borderMidRight, py, 20);
  }

  // Secondary running-diamond inner guard band
  const ix = mx + 78;
  const iy = my + 78;
  const iw = mw - 156;
  const ih = mh - 156;

  ctx.fillStyle = crimsonDeep;
  ctx.fillRect(ix, iy, iw, ih);

  ctx.strokeStyle = goldBright;
  ctx.lineWidth = 3;
  ctx.strokeRect(ix, iy, iw, ih);

  // Reciprocal crenellation teeth around inner frame
  ctx.fillStyle = cream;
  for (let x = ix + 10; x < ix + iw - 10; x += 22) {
    ctx.fillRect(x, iy + 5, 9, 9);
    ctx.fillRect(x, iy + ih - 14, 9, 9);
  }
  for (let y = iy + 10; y < iy + ih - 10; y += 22) {
    ctx.fillRect(ix + 5, y, 9, 9);
    ctx.fillRect(ix + iw - 14, y, 9, 9);
  }

  // Inner scarlet field
  const fx = ix + 22;
  const fy = iy + 22;
  const fw = iw - 44;
  const fh = ih - 44;

  ctx.fillStyle = crimson;
  ctx.fillRect(fx, fy, fw, fh);
  ctx.strokeStyle = indigo;
  ctx.lineWidth = 5;
  ctx.strokeRect(fx, fy, fw, fh);

  // Delicate indigo lattice grid linking the Tekke Bokhara Güls
  const cols = 3;
  const rows = 4;
  ctx.strokeStyle = 'rgba(22, 33, 60, 0.72)';
  ctx.lineWidth = 3;
  for (let c = 0; c < cols; c++) {
    const gx = fx + ((c + 0.5) / cols) * fw;
    ctx.beginPath();
    ctx.moveTo(gx, fy + 6);
    ctx.lineTo(gx, fy + fh - 6);
    ctx.stroke();
  }
  for (let r = 0; r < rows; r++) {
    const gy = fy + ((r + 0.5) / rows) * fh;
    ctx.beginPath();
    ctx.moveTo(fx + 6, gy);
    ctx.lineTo(fx + fw - 6, gy);
    ctx.stroke();
  }

  // Draw Iconic Tekke Bokhara "Gül" (Elephant-foot Octagonal Medallion)
  const drawBokharaGul = (cx: number, cy: number, rx: number, ry: number) => {
    ctx.save();
    ctx.translate(cx, cy);

    const traceOct = (scaleX: number, scaleY: number) => {
      const x1 = scaleX * 0.48;
      const y1 = scaleY;
      const x2 = scaleX;
      const y2 = scaleY * 0.45;
      ctx.beginPath();
      ctx.moveTo(-x1, -y1);
      ctx.lineTo(x1, -y1);
      ctx.lineTo(x2, -y2);
      ctx.lineTo(x2, y2);
      ctx.lineTo(x1, y1);
      ctx.lineTo(-x1, y1);
      ctx.lineTo(-x2, y2);
      ctx.lineTo(-x2, -y2);
      ctx.closePath();
    };

    // Deep indigo notched outer border
    traceOct(rx, ry);
    ctx.fillStyle = indigo;
    ctx.fill();
    ctx.strokeStyle = gold;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Quartered classic cream / rust-gold inner field
    ctx.save();
    traceOct(rx * 0.82, ry * 0.82);
    ctx.clip();
    ctx.fillStyle = cream;
    ctx.fillRect(-rx, -ry, rx, ry);
    ctx.fillRect(0, 0, rx, ry);
    ctx.fillStyle = rust;
    ctx.fillRect(0, -ry, rx, ry);
    ctx.fillRect(-rx, 0, rx, ry);

    // Classic stepped corner motifs inside quarters
    ctx.fillStyle = indigo;
    ctx.fillRect(-rx * 0.56, -ry * 0.44, rx * 0.28, ry * 0.2);
    ctx.fillRect(rx * 0.28, ry * 0.24, rx * 0.28, ry * 0.2);
    ctx.fillStyle = gold;
    ctx.fillRect(rx * 0.28, -ry * 0.44, rx * 0.28, ry * 0.2);
    ctx.fillRect(-rx * 0.56, ry * 0.24, rx * 0.28, ry * 0.2);
    ctx.restore();

    // Central emerald & gold cross-medallion
    traceOct(rx * 0.44, ry * 0.44);
    ctx.fillStyle = emerald;
    ctx.fill();
    ctx.strokeStyle = cream;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    traceOct(rx * 0.22, ry * 0.22);
    ctx.fillStyle = goldBright;
    ctx.fill();

    ctx.fillStyle = crimsonDeep;
    ctx.fillRect(-5, -5, 10, 10);
    ctx.restore();
  };

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = fx + ((c + 0.5) / cols) * fw;
      const cy = fy + ((r + 0.5) / rows) * fh;
      drawBokharaGul(cx, cy, fw / (cols * 2.5), fh / (rows * 2.55));
    }
  }

  // Secondary stepped diamond "Chemche" ornaments between Güls
  for (let r = 0; r < rows - 1; r++) {
    for (let c = 0; c < cols - 1; c++) {
      const cx = fx + ((c + 1) / cols) * fw;
      const cy = fy + ((r + 1) / rows) * fh;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.fillStyle = gold;
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.lineTo(28, 0);
      ctx.lineTo(0, 24);
      ctx.lineTo(-28, 0);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = indigo;
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(16, 0);
      ctx.lineTo(0, 14);
      ctx.lineTo(-16, 0);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = cream;
      ctx.fillRect(-5, -5, 10, 10);
      ctx.restore();
    }
  }

  // Authentic hand-knotted wool warp & weft pixel texture pass
  const imgData = ctx.getImageData(0, 0, size, size);
  const d = imgData.data;
  for (let y = rugY; y < rugY + rugH; y++) {
    const weftRow = (y % 3 === 0 ? -12 : y % 3 === 1 ? 8 : 2);
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const warpCol = (x % 4 === 0 ? -10 : x % 4 === 2 ? 7 : 0);
      const fiberJitter = (hashGrid(x, y, 256, 256, 773) - 0.5) * 20;
      const delta = weftRow + warpCol + fiberJitter;
      d[idx] = clamp(d[idx] + delta, 0, 255);
      d[idx + 1] = clamp(d[idx + 1] + delta, 0, 255);
      d[idx + 2] = clamp(d[idx + 2] + delta, 0, 255);
    }
  }
  ctx.putImageData(imgData, 0, 0);

  // Subtle vintage pile vignette
  const vig = ctx.createRadialGradient(
    size * 0.5,
    size * 0.5,
    size * 0.25,
    size * 0.5,
    size * 0.5,
    size * 0.65
  );
  vig.addColorStop(0, 'rgba(255, 244, 220, 0.05)');
  vig.addColorStop(1, 'rgba(18, 8, 6, 0.22)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, rugY, size, rugH);

  rugCache = makeCanvasTexture(canvas, { isColor: true, wrap: THREE.ClampToEdgeWrapping });
  return rugCache;
}

// ============================================================================
// 4. Razor-Sharp Live Laptop Display Texture (1024 x 640 — 2x Retina 16:10)
// ============================================================================

export function getLaptopScreenTexture(
  mode: LaptopScreenMode,
  age: number,
  incomeText: string
): THREE.CanvasTexture {
  const key = `${mode}|${age}|${incomeText}`;
  const cached = laptopCache.get(key);
  if (cached) return cached;

  const W = 1024;
  const H = 640;
  const { canvas, ctx } = createCanvas(W, H);

  // Clean OS base
  ctx.fillStyle = '#090c14';
  ctx.fillRect(0, 0, W, H);

  switch (mode) {
    case 'fsc_notes':
      drawFscNotesScreen(ctx, W, H, age, incomeText);
      break;
    case 'code_ide':
      drawCodeIdeScreen(ctx, W, H, age, incomeText);
      break;
    case 'ecg_monitor':
      drawEcgMonitorScreen(ctx, W, H, age, incomeText);
      break;
    case 'visa_tracker':
      drawVisaTrackerScreen(ctx, W, H, age, incomeText);
      break;
    case 'dawn_news':
      drawDawnNewsScreen(ctx, W, H, age, incomeText);
      break;
    case 'mrr_rocket':
      drawMrrRocketScreen(ctx, W, H, age, incomeText);
      break;
    case 'linkedin_envy':
      drawLinkedinEnvyScreen(ctx, W, H, age, incomeText);
      break;
  }

  // Subtle OLED anti-glare sheen & micro-vignette
  const sheen = ctx.createLinearGradient(0, 0, W, H);
  sheen.addColorStop(0, 'rgba(255, 255, 255, 0.04)');
  sheen.addColorStop(0.45, 'rgba(255, 255, 255, 0.0)');
  sheen.addColorStop(1, 'rgba(0, 0, 0, 0.16)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, W, H);

  const tex = makeCanvasTexture(canvas, { isColor: true, wrap: THREE.ClampToEdgeWrapping });
  laptopCache.set(key, tex);
  return tex;
}

function drawFscNotesScreen(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  age: number,
  incomeText: string
): void {
  // Chrome top bar packed with 14 chaotic open tabs
  ctx.fillStyle = '#151822';
  ctx.fillRect(0, 0, W, 38);

  const tabTitles = [
    'FSc Phys Ch12',
    'MDCAT Past',
    'PhysicsWall..',
    'YouTube (9)',
    'ChatGPT',
    'NUST Merit',
    'Calc PDF',
    'Lofi 3AM',
    'WhatsApp',
    'Marks %',
    'FAST Entry',
    'Chai Reci..',
    'Reddit pk',
    'Sleep??',
  ];
  const tabW = (W - 68) / tabTitles.length;
  for (let i = 0; i < tabTitles.length; i++) {
    const tx = 10 + i * tabW;
    const active = i === 0;
    roundRectPath(ctx, tx, 6, tabW - 2, 32, 6);
    ctx.fillStyle = active ? '#22283a' : '#1b202e';
    ctx.fill();
    ctx.fillStyle = active ? '#ffffff' : '#8a95b2';
    ctx.font = active ? '600 10px Inter, system-ui, sans-serif' : '500 9.5px Inter, system-ui, sans-serif';
    ctx.fillText(tabTitles[i].slice(0, 9), tx + 6, 25);
  }

  // Address bar
  ctx.fillStyle = '#22283a';
  ctx.fillRect(0, 38, W, 34);
  roundRectPath(ctx, 76, 44, W - 180, 22, 11);
  ctx.fillStyle = '#131724';
  ctx.fill();
  ctx.fillStyle = '#9aa7c7';
  ctx.font = '12px Consolas, monospace';
  ctx.fillText('file:///C:/Users/Student/Desktop/FSc_Part2_Physics_Electrostatics_FINAL_v4.pdf', 92, 59);

  // Left 65%: Dark PDF Reader
  const pdfW = 664;
  ctx.fillStyle = '#0e111b';
  ctx.fillRect(0, 72, pdfW, H - 102);

  // Dark paper sheet
  roundRectPath(ctx, 26, 90, pdfW - 52, H - 138, 8);
  ctx.fillStyle = '#161b29';
  ctx.fill();
  ctx.strokeStyle = '#2a334c';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#68d5ff';
  ctx.font = '700 13px Inter, system-ui, sans-serif';
  ctx.fillText('CHAPTER 12 · ELECTROSTATICS & GAUSS LAW (BOARD IMPORTANT)', 48, 122);

  // Yellow highlighter strip behind Coulomb's law
  ctx.fillStyle = 'rgba(250, 204, 21, 0.25)';
  ctx.fillRect(46, 140, 330, 38);
  ctx.fillStyle = '#fef08a';
  ctx.font = '700 24px Cambria, Georgia, serif';
  ctx.fillText('F  =  (1 / 4πε₀) · (q₁q₂ / r²)', 54, 168);

  // Handwritten crimson margin tag
  ctx.save();
  ctx.translate(454, 154);
  ctx.rotate(-0.08);
  ctx.strokeStyle = '#fb7185';
  ctx.lineWidth = 2;
  ctx.strokeRect(-8, -22, 146, 30);
  ctx.fillStyle = '#fda4af';
  ctx.font = '700 13px Inter, sans-serif';
  ctx.fillText('★ LONG QUES!!', 0, -2);
  ctx.restore();

  // Equations block
  ctx.fillStyle = '#dce5f7';
  ctx.font = '600 20px Cambria, Georgia, serif';
  ctx.fillText('∮ E · dA  =  Q_enclosed / ε₀', 54, 224);
  ctx.fillText('E  =  − dV / dr    ⇒    V = k · q / r', 54, 264);
  ctx.fillText('C  =  (A · ε₀ · εᵣ) / d     |    U = ½ C V²', 54, 304);

  // Highlighted pink bullet notes
  ctx.fillStyle = 'rgba(244, 114, 182, 0.2)';
  ctx.fillRect(48, 326, 286, 24);
  ctx.fillStyle = '#fbcfe8';
  ctx.font = '600 13px Inter, sans-serif';
  ctx.fillText('• Electric field inside hollow sphere = ZERO', 54, 343);

  ctx.fillStyle = '#9aa8c7';
  ctx.font = '13px Inter, sans-serif';
  ctx.fillText('• SI unit of Electric Flux: N·m²·C⁻¹ (MCQ 2024)', 54, 372);
  ctx.fillText('• Time constant τ = R·C  (charging 63.2%)', 54, 398);

  // Neon vector field diagram inside PDF
  roundRectPath(ctx, 412, 214, 198, 212, 8);
  ctx.fillStyle = '#0e1320';
  ctx.fill();
  ctx.strokeStyle = '#2d3a58';
  ctx.stroke();

  const dcx = 511;
  const dcy = 320;
  for (let a = 0; a < 12; a++) {
    const ang = (a / 12) * Math.PI * 2;
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(dcx + Math.cos(ang) * 24, dcy + Math.sin(ang) * 24);
    ctx.lineTo(dcx + Math.cos(ang) * 74, dcy + Math.sin(ang) * 74);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(dcx, dcy, 20, 0, Math.PI * 2);
  ctx.fillStyle = '#f43f5e';
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 18px Inter, sans-serif';
  ctx.fillText('+q', dcx - 11, dcy + 6);

  ctx.fillStyle = '#64748b';
  ctx.font = '11px Consolas, monospace';
  ctx.fillText('Page 14 / 86  ·  Zoom 125%  ·  02:47 AM', 48, 566);

  // Right 35%: YouTube Playlist Sidebar
  ctx.fillStyle = '#0f0f12';
  ctx.fillRect(pdfW, 72, W - pdfW, H - 102);
  ctx.strokeStyle = '#262936';
  ctx.beginPath();
  ctx.moveTo(pdfW, 72);
  ctx.lineTo(pdfW, H - 30);
  ctx.stroke();

  // Mini YouTube Header
  ctx.fillStyle = '#ef4444';
  roundRectPath(ctx, pdfW + 18, 86, 28, 20, 5);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(pdfW + 29, 91);
  ctx.lineTo(pdfW + 29, 101);
  ctx.lineTo(pdfW + 38, 96);
  ctx.closePath();
  ctx.fill();
  ctx.font = '700 15px Inter, sans-serif';
  ctx.fillText('YouTube · MDCAT Playlist', pdfW + 54, 101);

  const videos = [
    { title: 'Electromagnetism ONE SHOT', sub: 'Physics Sir · 6h 42m', accent: '#38bdf8' },
    { title: '2AM Lofi Beats to Survive FSc', sub: 'Chai & Chill · LIVE', accent: '#f59e0b' },
    { title: '100 Past Paper MCQs in 1 Hr', sub: 'PrepPK · 820K views', accent: '#34d399' },
    { title: 'Day in Life: NUST vs FAST', sub: 'LahoreVlogs · 214K', accent: '#c084fc' },
    { title: 'How to Not Fail Organic Chem', sub: 'BioWiz · 1.2M views', accent: '#fb7185' },
  ];

  videos.forEach((vid, i) => {
    const vy = 122 + i * 94;
    roundRectPath(ctx, pdfW + 16, vy, 126, 74, 7);
    ctx.fillStyle = '#1b2030';
    ctx.fill();
    ctx.fillStyle = vid.accent;
    ctx.fillRect(pdfW + 16, vy + 64, 126, 10);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 11px Inter, sans-serif';
    ctx.fillText('▶', pdfW + 72, vy + 40);

    ctx.fillStyle = '#f1f5f9';
    ctx.font = '600 12.5px Inter, sans-serif';
    ctx.fillText(vid.title, pdfW + 152, vy + 24);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px Inter, sans-serif';
    ctx.fillText(vid.sub, pdfW + 152, vy + 46);
  });

  // Bottom OS taskbar
  drawLaptopTaskbar(ctx, W, H, `AGE ${age} · STUDENT MODE`, `${incomeText} · 14 TABS OPEN · BAT 14%`);
}

function drawCodeIdeScreen(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  age: number,
  incomeText: string
): void {
  // VS Code Title Bar
  ctx.fillStyle = '#131622';
  ctx.fillRect(0, 0, W, 32);
  const dots = ['#ff5f56', '#ffbd2e', '#27c93f'];
  dots.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(20 + i * 18, 16, 5.5, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = '#8b97b8';
  ctx.font = '500 12px Inter, system-ui, sans-serif';
  ctx.fillText('multiverse-core — Visual Studio Code (Remote SSH · US-East)', 96, 20);

  // Activity bar + File Explorer
  ctx.fillStyle = '#11141f';
  ctx.fillRect(0, 32, 46, H - 62);
  ctx.fillStyle = '#161a28';
  ctx.fillRect(46, 32, 184, H - 62);

  ctx.fillStyle = '#64748b';
  ctx.font = '700 10px Inter, sans-serif';
  ctx.fillText('EXPLORER', 60, 54);

  const files = [
    { name: '▾ src', color: '#cbd5e1', indent: 0 },
    { name: '  TS payoutEngine.ts', color: '#38bdf8', indent: 1, active: true },
    { name: '  TS aiAgents.ts', color: '#94a3b8', indent: 1 },
    { name: '  TS stripeWebhook.ts', color: '#94a3b8', indent: 1 },
    { name: '  GL shaderCore.glsl', color: '#c084fc', indent: 1 },
    { name: '▸ prisma', color: '#cbd5e1', indent: 0 },
    { name: '  {} package.json', color: '#facc15', indent: 0 },
    { name: '  ⚙ .env.production', color: '#34d399', indent: 0 },
  ];
  files.forEach((f, i) => {
    const fy = 74 + i * 26;
    if (f.active) {
      ctx.fillStyle = '#242c44';
      ctx.fillRect(46, fy - 15, 184, 24);
    }
    ctx.fillStyle = f.color;
    ctx.font = '12.5px Consolas, monospace';
    ctx.fillText(f.name, 58, fy);
  });

  // Editor background + open tabs
  const edX = 230;
  ctx.fillStyle = '#0d1018';
  ctx.fillRect(edX, 32, W - edX, 412);
  ctx.fillStyle = '#141825';
  ctx.fillRect(edX, 32, W - edX, 34);
  ctx.fillStyle = '#0d1018';
  ctx.fillRect(edX, 32, 184, 34);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(edX, 32, 184, 2.5);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '12px Consolas, monospace';
  ctx.fillText('payoutEngine.ts  ×', edX + 16, 53);
  ctx.fillStyle = '#64748b';
  ctx.fillText('aiAgents.ts', edX + 206, 53);
  ctx.fillText('stripeWebhook.ts', edX + 324, 53);

  // Colored TypeScript code lines
  const codeLines: Array<Array<[string, string]>> = [
    [
      ['import ', '#c084fc'],
      ['{ WiseTransfer, USD } ', '#e2e8f0'],
      ['from ', '#c084fc'],
      ["'@remote/fx-bridge'", '#a3e635'],
      [';', '#94a3b8'],
    ],
    [
      ['// Remote Engineer · Lahore -> San Francisco · Age ', '#64748b'],
      [`${age}`, '#64748b'],
    ],
    [
      ['export async function ', '#c084fc'],
      ['settleInvoice', '#38bdf8'],
      ['(client: ', '#e2e8f0'],
      ['EnterpriseClient', '#fbbf24'],
      ['): ', '#e2e8f0'],
      ['Promise', '#fbbf24'],
      ['<', '#94a3b8'],
      ['Receipt', '#fbbf24'],
      ['> {', '#94a3b8'],
    ],
    [
      ['  const ', '#c084fc'],
      ['payout ', '#e2e8f0'],
      ['= ', '#38bdf8'],
      ['await ', '#c084fc'],
      ['WiseTransfer.', '#e2e8f0'],
      ['convert', '#38bdf8'],
      ['({ amountUsd: ', '#e2e8f0'],
      ['3200', '#fb923c'],
      [', taxRate: ', '#e2e8f0'],
      ['0.0025', '#fb923c'],
      [' });', '#94a3b8'],
    ],
    [
      ['  const ', '#c084fc'],
      ['localPkr ', '#e2e8f0'],
      ['= ', '#38bdf8'],
      [`'${incomeText}'`, '#a3e635'],
      [';', '#94a3b8'],
    ],
    [
      ['  if ', '#c084fc'],
      ['(payout.status === ', '#e2e8f0'],
      ["'CLEARED'", '#a3e635'],
      [') {', '#94a3b8'],
    ],
    [
      ['    await ', '#c084fc'],
      ['notifyFamily', '#38bdf8'],
      ['(', '#94a3b8'],
      ['"Yes Ammi, internet jobs are real!"', '#a3e635'],
      [');', '#94a3b8'],
    ],
    [
      ['    return ', '#c084fc'],
      ['{ ok: ', '#e2e8f0'],
      ['true', '#fb923c'],
      [', net: localPkr, sleep: ', '#e2e8f0'],
      ['7.5', '#fb923c'],
      [' };', '#94a3b8'],
    ],
    [['  }', '#94a3b8']],
    [['}', '#94a3b8']],
  ];

  ctx.font = '14px Consolas, monospace';
  codeLines.forEach((tokens, lineIdx) => {
    const y = 96 + lineIdx * 28;
    ctx.fillStyle = '#475569';
    ctx.fillText(String(lineIdx + 1).padStart(2, ' '), edX + 12, y);

    let cursorX = edX + 48;
    for (const [text, color] of tokens) {
      ctx.fillStyle = color;
      ctx.fillText(text, cursorX, y);
      cursorX += ctx.measureText(text).width;
    }
  });

  // Blinking cursor bar
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(edX + 66, 356, 2.5, 18);

  // Integrated Terminal
  const termY = 424;
  ctx.fillStyle = '#090b11';
  ctx.fillRect(edX, termY, W - edX, H - termY - 30);
  ctx.strokeStyle = '#242b3d';
  ctx.beginPath();
  ctx.moveTo(edX, termY);
  ctx.lineTo(W, termY);
  ctx.stroke();

  ctx.fillStyle = '#94a3b8';
  ctx.font = '700 11px Inter, sans-serif';
  ctx.fillText('TERMINAL   PROBLEMS (0)   OUTPUT   GIT BRANCH: main', edX + 18, termY + 22);

  ctx.font = '13.5px Consolas, monospace';
  ctx.fillStyle = '#38bdf8';
  ctx.fillText('~/multiverse-app $', edX + 18, termY + 52);
  ctx.fillStyle = '#f8fafc';
  ctx.fillText('npm run build', edX + 178, termY + 52);

  ctx.fillStyle = '#94a3b8';
  ctx.fillText('vite v6.0.5 building for production...', edX + 18, termY + 78);
  ctx.fillStyle = '#34d399';
  ctx.fillText('✓ 412 modules transformed. dist/index.js 142.4 kB │ gzip: 41.2 kB', edX + 18, termY + 104);
  ctx.fillStyle = '#4ade80';
  ctx.fillText('✓ built in 1.38s · Zero TypeScript errors · Deployed to Edge 🚀', edX + 18, termY + 130);

  // Glowing Green Upwork / Wise "$3,200 RECEIVED" Toast
  const toastW = 368;
  const toastX = W - toastW - 18;
  const toastY = 82;
  ctx.save();
  ctx.shadowColor = '#10b981';
  ctx.shadowBlur = 28;
  roundRectPath(ctx, toastX, toastY, toastW, 96, 14);
  const tGrad = ctx.createLinearGradient(toastX, toastY, toastX + toastW, toastY + 96);
  tGrad.addColorStop(0, '#072a20');
  tGrad.addColorStop(1, '#0b3d2e');
  ctx.fillStyle = tGrad;
  ctx.fill();
  ctx.strokeStyle = '#34d399';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = '#34d399';
  ctx.beginPath();
  ctx.arc(toastX + 28, toastY + 32, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#041f17';
  ctx.font = '800 14px Inter, sans-serif';
  ctx.fillText('$', toastX + 23.5, toastY + 37);

  ctx.fillStyle = '#6ee7b7';
  ctx.font = '700 11px Inter, sans-serif';
  ctx.fillText('WISE · UPWORK DIRECT DEPOSIT', toastX + 50, toastY + 26);

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 22px Inter, sans-serif';
  ctx.fillText('$3,200 RECEIVED', toastX + 50, toastY + 54);

  ctx.fillStyle = '#a7f3d0';
  ctx.font = '600 11.5px Consolas, monospace';
  const toastSub = `NET: ${incomeText} · 0.25% TAX`;
  ctx.fillText(toastSub.slice(0, 38), toastX + 50, toastY + 78);

  drawLaptopTaskbar(ctx, W, H, `VS CODE · AGE ${age}`, `USD/PKR LIVE · ${incomeText}`);
}

function drawEcgMonitorScreen(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  age: number,
  incomeText: string
): void {
  ctx.fillStyle = '#030a0e';
  ctx.fillRect(0, 0, W, H);

  // Fine medical telemetry grid
  ctx.strokeStyle = 'rgba(20, 88, 96, 0.26)';
  ctx.lineWidth = 1;
  for (let x = 0; x < W; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let y = 0; y < H; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  // Top clinical telemetry banner
  ctx.fillStyle = '#081b22';
  ctx.fillRect(0, 0, W, 56);
  ctx.fillStyle = '#ef4444';
  roundRectPath(ctx, 20, 12, 232, 32, 6);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 13px Inter, sans-serif';
  ctx.fillText('⚠  CALL SHIFT · 36 HRS AWAKE', 32, 33);

  ctx.fillStyle = '#5eead4';
  ctx.font = '700 15px Consolas, monospace';
  ctx.fillText(`BED 04 · EMERGENCY WARD · DR. AGE ${age}`, 276, 33);
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('03:18 AM', W - 110, 33);

  // Glowing Lead II ECG Trace
  const drawWave = (
    yBase: number,
    color: string,
    fn: (t: number) => number,
    glow: number
  ) => {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 3.2;
    ctx.shadowColor = color;
    ctx.shadowBlur = glow;
    ctx.beginPath();
    const maxX = 710;
    for (let x = 24; x <= maxX; x += 2) {
      const t = (x - 24) / 145;
      const y = yBase - fn(t);
      if (x === 24) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Bright leading phosphor dot
    const lastY = yBase - fn((maxX - 24) / 145);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(maxX, lastY, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  // Authentic P-QRS-T cardiac waveform
  drawWave(
    210,
    '#22ff88',
    (t) => {
      const p = t - Math.floor(t);
      const pWave = 12 * Math.exp(-Math.pow((p - 0.16) / 0.035, 2));
      const qDip = -16 * Math.exp(-Math.pow((p - 0.27) / 0.012, 2));
      const rSpike = 112 * Math.exp(-Math.pow((p - 0.305) / 0.014, 2));
      const sDip = -36 * Math.exp(-Math.pow((p - 0.34) / 0.013, 2));
      const tWave = 24 * Math.exp(-Math.pow((p - 0.52) / 0.055, 2));
      return pWave + qDip + rSpike + sDip + tWave;
    },
    18
  );

  // Cyan SpO2 plethysmograph wave
  drawWave(
    376,
    '#22d3ee',
    (t) => {
      const p = t - Math.floor(t);
      return (
        46 * Math.exp(-Math.pow((p - 0.25) / 0.09, 2)) +
        20 * Math.exp(-Math.pow((p - 0.45) / 0.12, 2)) -
        8
      );
    },
    14
  );

  // Amber respiration wave
  drawWave(510, '#fbbf24', (t) => Math.sin(t * Math.PI * 1.4) * 26, 10);

  ctx.fillStyle = '#34d399';
  ctx.font = '700 13px Consolas, monospace';
  ctx.fillText('II   x1.0   25mm/s', 28, 92);
  ctx.fillStyle = '#38bdf8';
  ctx.fillText('PLETH · SpO2', 28, 294);
  ctx.fillStyle = '#fbbf24';
  ctx.fillText('RESP · CO2', 28, 446);

  // Right numeric vital readouts panel
  ctx.fillStyle = '#06131a';
  ctx.fillRect(742, 56, W - 742, H - 96);
  ctx.strokeStyle = '#123845';
  ctx.beginPath();
  ctx.moveTo(742, 56);
  ctx.lineTo(742, H - 40);
  ctx.stroke();

  ctx.save();
  ctx.shadowColor = '#22ff88';
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#22ff88';
  ctx.font = '700 16px Consolas, monospace';
  ctx.fillText('HR  BPM', 768, 96);
  ctx.font = '800 94px Inter, sans-serif';
  ctx.fillText('118', 760, 192);
  ctx.restore();

  ctx.fillStyle = '#22d3ee';
  ctx.font = '700 16px Consolas, monospace';
  ctx.fillText('SpO2  %', 768, 266);
  ctx.font = '800 74px Inter, sans-serif';
  ctx.fillText('98', 768, 344);

  ctx.fillStyle = '#fbbf24';
  ctx.font = '700 16px Consolas, monospace';
  ctx.fillText('NIBP  mmHg', 768, 412);
  ctx.font = '800 44px Inter, sans-serif';
  ctx.fillText('118/74', 768, 466);

  ctx.fillStyle = '#f472b6';
  ctx.font = '600 13px Consolas, monospace';
  ctx.fillText('CAFFEINE: CRITICAL', 768, 520);
  ctx.fillStyle = '#94a3b8';
  ctx.fillText(`STIPEND: ${incomeText}`, 768, 548);

  // Bottom clinical marquee
  ctx.fillStyle = '#071c23';
  ctx.fillRect(0, H - 42, W, 42);
  ctx.fillStyle = '#4ade80';
  ctx.font = '700 14px Consolas, monospace';
  ctx.fillText(
    'HR 118 BPM · WARD NIGHT SHIFT · 36 HRS AWAKE · FCPS PREP TAB MINIMIZED',
    24,
    H - 15
  );
}

function drawVisaTrackerScreen(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  age: number,
  incomeText: string
): void {
  // Deep Nordic blue-glass portal backdrop
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#070f1f');
  bg.addColorStop(1, '#0e1b33');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Official portal top bar
  ctx.fillStyle = '#0a1428';
  ctx.fillRect(0, 0, W, 66);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(0, 64, W, 2);

  // EU/UK official emblem badge
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(44, 33, 18, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#fbbf24';
  ctx.font = '700 11px Inter, sans-serif';
  ctx.fillText('EU', 36, 37);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 18px Inter, sans-serif';
  ctx.fillText('UKVI / SCHENGEN NATIONAL VISA PORTAL', 78, 30);
  ctx.fillStyle = '#7dd3fc';
  ctx.font = '500 12px Consolas, monospace';
  ctx.fillText(`REF #PK-ISB-2029-8841  ·  APPLICANT AGE ${age}`, 78, 50);

  // Glowing Amber Status Hero Banner
  ctx.save();
  ctx.shadowColor = 'rgba(245, 158, 11, 0.35)';
  ctx.shadowBlur = 24;
  roundRectPath(ctx, 38, 92, W - 76, 108, 16);
  ctx.fillStyle = 'rgba(245, 158, 11, 0.14)';
  ctx.fill();
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = '#fcd34d';
  ctx.font = '700 13px Consolas, monospace';
  ctx.fillText('●  CURRENT APPLICATION STATUS · EMBASSY ISLAMABAD', 64, 126);

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 34px Inter, sans-serif';
  ctx.fillText('DECISION PENDING — 42 DAYS LEFT', 64, 174);

  // Progress Stepper
  const steps = ['VFS Biometrics ✓', 'Docs Verified ✓', 'Embassy Review ●', 'Passport Stamp'];
  steps.forEach((step, i) => {
    const sx = 64 + i * 232;
    const sy = 236;
    const done = i < 2;
    const current = i === 2;
    ctx.fillStyle = done ? '#10b981' : current ? '#f59e0b' : '#334155';
    ctx.beginPath();
    ctx.arc(sx, sy, 11, 0, Math.PI * 2);
    ctx.fill();
    if (i < steps.length - 1) {
      ctx.strokeStyle = done ? '#10b981' : '#334155';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(sx + 14, sy);
      ctx.lineTo(sx + 218, sy);
      ctx.stroke();
    }
    ctx.fillStyle = done ? '#6ee7b7' : current ? '#fde68a' : '#64748b';
    ctx.font = '600 13px Inter, sans-serif';
    ctx.fillText(step, sx - 12, sy + 30);
  });

  // Left Card: IELTS 7.5 Verified Badge
  roundRectPath(ctx, 38, 294, 456, 286, 16);
  ctx.fillStyle = 'rgba(15, 29, 56, 0.9)';
  ctx.fill();
  ctx.strokeStyle = '#1e3a5f';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#38bdf8';
  ctx.font = '700 13px Consolas, monospace';
  ctx.fillText('ENGLISH PROFICIENCY · BRITISH COUNCIL', 66, 330);

  roundRectPath(ctx, 66, 348, 178, 92, 12);
  ctx.fillStyle = 'rgba(16, 185, 129, 0.16)';
  ctx.fill();
  ctx.strokeStyle = '#10b981';
  ctx.stroke();

  ctx.fillStyle = '#34d399';
  ctx.font = '800 44px Inter, sans-serif';
  ctx.fillText('7.5', 96, 408);
  ctx.font = '700 12px Inter, sans-serif';
  ctx.fillText('IELTS OVERALL', 96, 428);

  const bands = [
    ['Listening', '8.5'],
    ['Reading', '7.5'],
    ['Writing', '7.0'],
    ['Speaking', '7.5'],
  ];
  bands.forEach(([label, score], idx) => {
    const by = 366 + idx * 24;
    ctx.fillStyle = '#94a3b8';
    ctx.font = '13px Inter, sans-serif';
    ctx.fillText(label, 272, by);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 14px Consolas, monospace';
    ctx.fillText(score, 412, by);
  });

  ctx.fillStyle = '#94a3b8';
  ctx.font = '13px Inter, sans-serif';
  ctx.fillText('University Offer: MSc Computer Science (Unconditional)', 66, 488);
  ctx.fillStyle = '#34d399';
  ctx.font = '600 13px Consolas, monospace';
  ctx.fillText('✓ CAS / ZULASSUNG UPLOADED  ·  HEC ATTESTED', 66, 522);
  ctx.fillStyle = '#cbd5e1';
  ctx.fillText(`MONTHLY BUDGET: ${incomeText}`, 66, 554);

  // Right Card: Blocked Account Circular Gauge
  roundRectPath(ctx, 526, 294, 460, 286, 16);
  ctx.fillStyle = 'rgba(15, 29, 56, 0.9)';
  ctx.fill();
  ctx.strokeStyle = '#1e3a5f';
  ctx.stroke();

  ctx.fillStyle = '#38bdf8';
  ctx.font = '700 13px Consolas, monospace';
  ctx.fillText('BLOCKED ACCOUNT (SPERRKONTO) GAUGE', 554, 330);

  const gcx = 656;
  const gcy = 446;
  ctx.lineWidth = 16;
  ctx.strokeStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(gcx, gcy, 74, 0, Math.PI * 2);
  ctx.stroke();

  ctx.save();
  ctx.shadowColor = '#22d3ee';
  ctx.shadowBlur = 16;
  ctx.strokeStyle = '#22d3ee';
  ctx.beginPath();
  ctx.arc(gcx, gcy, 74, -Math.PI * 0.5, Math.PI * 1.38);
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 28px Inter, sans-serif';
  ctx.fillText('94%', gcx - 28, gcy + 4);
  ctx.fillStyle = '#7dd3fc';
  ctx.font = '600 11px Consolas, monospace';
  ctx.fillText('FUNDED', gcx - 23, gcy + 24);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 22px Inter, sans-serif';
  ctx.fillText('€11,904', 768, 412);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '13px Inter, sans-serif';
  ctx.fillText('Expatrio Blocked Acct', 768, 438);
  ctx.fillStyle = '#fbbf24';
  ctx.font = '600 13px Consolas, monospace';
  ctx.fillText('≈ PKR 36.2 LAC', 768, 468);
  ctx.fillStyle = '#34d399';
  ctx.fillText('STATUS: VERIFIED ✓', 768, 502);

  drawLaptopTaskbar(ctx, W, H, `VISA PORTAL · AGE ${age}`, `FLIGHT TRACKER · ${incomeText}`);
}

function drawDawnNewsScreen(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  age: number,
  incomeText: string
): void {
  ctx.fillStyle = '#101218';
  ctx.fillRect(0, 0, W, H);

  // Left 62%: Classic DAWN Editorial Broadsheet Page
  const paperW = 612;
  roundRectPath(ctx, 20, 20, paperW, H - 70, 8);
  ctx.fillStyle = '#f6f2e9';
  ctx.fill();

  // Masthead
  ctx.fillStyle = '#111111';
  ctx.font = '900 42px Georgia, "Times New Roman", serif';
  ctx.fillText('DAWN', 250, 72);
  ctx.fillStyle = '#475569';
  ctx.font = '600 11px Georgia, serif';
  ctx.fillText('FOUNDED BY QUAID-I-AZAM  ·  EDITORIAL & OPINION  ·  ISLAMABAD', 112, 92);

  ctx.fillStyle = '#111111';
  ctx.fillRect(42, 102, paperW - 44, 3);
  ctx.fillRect(42, 108, paperW - 44, 1);

  // Editorial Headline
  ctx.font = '700 26px Georgia, serif';
  ctx.fillText('Reimagining Governance & Fiscal', 44, 148);
  ctx.fillText('Federalism in the 2030s', 44, 180);

  // Highlighted essay sentences
  ctx.fillStyle = 'rgba(250, 204, 21, 0.55)';
  ctx.fillRect(42, 206, 520, 22);
  ctx.fillStyle = 'rgba(244, 114, 182, 0.32)';
  ctx.fillRect(42, 290, 476, 22);
  ctx.fillStyle = 'rgba(56, 189, 248, 0.30)';
  ctx.fillRect(42, 376, 502, 22);

  ctx.fillStyle = '#1e293b';
  ctx.font = '14.5px Georgia, serif';
  const lines = [
    'Structural reform requires institutional continuity beyond electoral',
    'cycles. Economists argue that local government empowerment remains',
    'the single highest-leverage catalyst for urban productivity.',
    '',
    'Furthermore, energy circular debt and low tax-to-GDP ratios constrain',
    'public investment in human capital, digital exports, and climate',
    'resilience across the Indus basin.',
    '',
    'Key Essay Quote: "States prosper not by abundance of resources, but',
    'by the strength of inclusive institutions." — Acemoglu & Robinson',
    '',
    'VOCAB: Hegemony · Quagmire · Pragmatism · Panacea · Paradigm',
  ];
  lines.forEach((line, i) => {
    ctx.fillText(line, 46, 222 + i * 28);
  });

  // Right 38%: Dark CSS Prep & Mock Score Panel
  const rx = paperW + 38;
  const rw = W - rx - 20;
  roundRectPath(ctx, rx, 20, rw, H - 70, 10);
  ctx.fillStyle = '#161b26';
  ctx.fill();
  ctx.strokeStyle = '#334155';
  ctx.stroke();

  // Crimson/Gold Hero Mock Badge
  roundRectPath(ctx, rx + 18, 40, rw - 36, 98, 10);
  ctx.fillStyle = '#2d1219';
  ctx.fill();
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#fbbf24';
  ctx.font = '800 13px Consolas, monospace';
  ctx.fillText('FPSC COMPETITIVE EXAM', rx + 34, 68);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 21px Inter, sans-serif';
  ctx.fillText('CSS 2030 MOCK', rx + 34, 98);
  ctx.fillStyle = '#fb7185';
  ctx.font = '800 18px Consolas, monospace';
  ctx.fillText('2.1% PASS RATE', rx + 34, 124);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = '700 14px Inter, sans-serif';
  ctx.fillText('ESSAY OUTLINE · 3000 WORDS', rx + 20, 174);

  const notes = [
    '✓ Thesis Statement Polished',
    '✓ Current Affairs Timeline',
    '✓ Pak Affairs (1947–2030)',
    '● Precis & Composition Drill',
    '○ Islamiat Ayat References',
    '○ Foreign Policy Case Study',
  ];
  notes.forEach((n, i) => {
    ctx.fillStyle = n.startsWith('✓') ? '#4ade80' : n.startsWith('●') ? '#fbbf24' : '#94a3b8';
    ctx.font = '14px Inter, sans-serif';
    ctx.fillText(n, rx + 22, 210 + i * 36);
  });

  roundRectPath(ctx, rx + 18, 444, rw - 36, 102, 10);
  ctx.fillStyle = '#0e131d';
  ctx.fill();
  ctx.fillStyle = '#fbbf24';
  ctx.font = '700 12px Consolas, monospace';
  ctx.fillText(`CANDIDATE AGE: ${age}`, rx + 34, 474);
  ctx.fillStyle = '#cbd5e1';
  ctx.fillText(`ALLOWANCE: ${incomeText}`, rx + 34, 502);
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('STUDY STREAK: 148 DAYS', rx + 34, 530);

  drawLaptopTaskbar(ctx, W, H, 'DAWN EDITORIAL + CSS NOTES', `AGE ${age} · ${incomeText}`);
}

function drawMrrRocketScreen(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  age: number,
  incomeText: string
): void {
  ctx.fillStyle = '#06080f';
  ctx.fillRect(0, 0, W, H);

  // Subtle top neon ambient glow
  const glow = ctx.createRadialGradient(340, 260, 20, 340, 260, 420);
  glow.addColorStop(0, 'rgba(16, 185, 129, 0.16)');
  glow.addColorStop(1, 'rgba(6, 8, 15, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // Header
  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 22px Inter, sans-serif';
  ctx.fillText('⚡ HYPERION AI · STRIPE REVENUE', 32, 46);

  // Glowing +312% MoM pill
  ctx.save();
  ctx.shadowColor = '#10b981';
  ctx.shadowBlur = 18;
  roundRectPath(ctx, W - 208, 22, 176, 36, 18);
  ctx.fillStyle = 'rgba(16, 185, 129, 0.22)';
  ctx.fill();
  ctx.strokeStyle = '#34d399';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#6ee7b7';
  ctx.font = '800 16px Consolas, monospace';
  ctx.fillText('▲ +312% MoM', W - 182, 46);

  // 4 KPI Cards
  const kpis = [
    { label: 'MONTHLY RECURRING', val: incomeText, sub: '+$14.2K this wk', color: '#34d399' },
    { label: 'ACTIVE USERS', val: '14,820', sub: '1,240 online now', color: '#38bdf8' },
    { label: 'NET CHURN', val: '1.3%', sub: 'Top 2% SaaS', color: '#a78bfa' },
    { label: 'FOUNDER AGE', val: `${age} YRS`, sub: 'Runway 26 mos', color: '#fbbf24' },
  ];
  kpis.forEach((k, i) => {
    const kx = 32 + i * 244;
    roundRectPath(ctx, kx, 76, 228, 92, 12);
    ctx.fillStyle = '#0d1220';
    ctx.fill();
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#64748b';
    ctx.font = '700 10.5px Inter, sans-serif';
    ctx.fillText(k.label, kx + 16, 100);
    ctx.fillStyle = k.color;
    let kSize = 22;
    ctx.font = `800 ${kSize}px Inter, sans-serif`;
    while (ctx.measureText(k.val).width > 194 && kSize > 13) {
      kSize -= 1;
      ctx.font = `800 ${kSize}px Inter, sans-serif`;
    }
    ctx.fillText(k.val, kx + 16, 132);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11.5px Consolas, monospace';
    ctx.fillText(k.sub, kx + 16, 154);
  });

  // Main Exponential MRR Chart Card
  const cx = 32;
  const cy = 190;
  const cw = 640;
  const ch = 388;
  roundRectPath(ctx, cx, cy, cw, ch, 14);
  ctx.fillStyle = '#0b101d';
  ctx.fill();
  ctx.strokeStyle = '#1e293b';
  ctx.stroke();

  // Horizontal gridlines
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
  for (let g = 0; g < 5; g++) {
    const gy = cy + 56 + g * 72;
    ctx.beginPath();
    ctx.moveTo(cx + 24, gy);
    ctx.lineTo(cx + cw - 24, gy);
    ctx.stroke();
  }

  // Exponential hockey-stick points
  const pts: Array<[number, number]> = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    const x = cx + 32 + t * (cw - 68);
    const curve = Math.pow(t, 2.7) * 290 + Math.sin(t * 14) * 5;
    const y = cy + ch - 42 - curve;
    pts.push([x, y]);
  }

  // Area fill under curve
  const areaGrad = ctx.createLinearGradient(0, cy + 40, 0, cy + ch - 40);
  areaGrad.addColorStop(0, 'rgba(16, 185, 129, 0.45)');
  areaGrad.addColorStop(1, 'rgba(16, 185, 129, 0.0)');
  ctx.beginPath();
  ctx.moveTo(pts[0][0], cy + ch - 42);
  for (const [px, py] of pts) ctx.lineTo(px, py);
  ctx.lineTo(pts[pts.length - 1][0], cy + ch - 42);
  ctx.closePath();
  ctx.fillStyle = areaGrad;
  ctx.fill();

  // Neon curve stroke
  ctx.save();
  ctx.shadowColor = '#34d399';
  ctx.shadowBlur = 18;
  ctx.strokeStyle = '#34d399';
  ctx.lineWidth = 4;
  ctx.beginPath();
  pts.forEach(([px, py], i) => {
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.stroke();

  // Pulsing peak rocket node
  const [peakX, peakY] = pts[pts.length - 1];
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(peakX, peakY, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#6ee7b7';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(peakX, peakY, 15, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = '#e2e8f0';
  ctx.font = '700 14px Inter, sans-serif';
  ctx.fillText('MRR GROWTH TRAJECTORY · Q1–Q4', cx + 26, cy + 32);

  // Right Live User Pings Feed
  const fx = 694;
  roundRectPath(ctx, fx, cy, W - fx - 32, ch, 14);
  ctx.fillStyle = '#0b101d';
  ctx.fill();
  ctx.strokeStyle = '#1e293b';
  ctx.stroke();

  ctx.fillStyle = '#34d399';
  ctx.font = '700 13px Consolas, monospace';
  ctx.fillText('● LIVE STRIPE EVENTS', fx + 20, cy + 34);

  const pings = [
    ['+$490', 'Annual Pro · London', '2s ago'],
    ['+$99', 'Team Seat · Austin TX', '11s ago'],
    ['+$299', 'Scale Tier · Dubai', '28s ago'],
    ['+$49', 'Starter · Berlin', '44s ago'],
    ['+$1,200', 'Enterprise · NYC', '1m ago'],
    ['+$99', 'Pro Plan · Toronto', '2m ago'],
  ];
  pings.forEach(([amt, desc, time], idx) => {
    const py = cy + 72 + idx * 52;
    roundRectPath(ctx, fx + 16, py - 18, W - fx - 64, 42, 8);
    ctx.fillStyle = '#121a2d';
    ctx.fill();
    ctx.fillStyle = '#4ade80';
    ctx.font = '800 14px Consolas, monospace';
    ctx.fillText(amt, fx + 26, py + 7);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '12px Inter, sans-serif';
    ctx.fillText(desc, fx + 98, py + 7);
    ctx.fillStyle = '#64748b';
    ctx.font = '10.5px Consolas, monospace';
    ctx.fillText(time, W - 92, py + 7);
  });

  drawLaptopTaskbar(ctx, W, H, `FOUNDER DASHBOARD · AGE ${age}`, `MRR ROCKET · +312% MoM`);
}

function drawLinkedinEnvyScreen(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  age: number,
  incomeText: string
): void {
  ctx.fillStyle = '#0d1017';
  ctx.fillRect(0, 0, W, H);

  // LinkedIn Dark Nav Bar
  ctx.fillStyle = '#1b1f29';
  ctx.fillRect(0, 0, W, 56);

  roundRectPath(ctx, 28, 12, 34, 34, 6);
  ctx.fillStyle = '#0a66c2';
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 22px Inter, sans-serif';
  ctx.fillText('in', 36, 37);

  roundRectPath(ctx, 78, 14, 320, 30, 6);
  ctx.fillStyle = '#293040';
  ctx.fill();
  ctx.fillStyle = '#94a3b8';
  ctx.font = '13px Inter, sans-serif';
  ctx.fillText('🔍 Search "Humbled & Thrilled"...', 92, 34);

  // Red 99+ Notification Badge
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 13px Inter, sans-serif';
  ctx.fillText('Home   Network   Jobs   Messages   Notifications', 474, 34);
  roundRectPath(ctx, 816, 12, 36, 18, 9);
  ctx.fillStyle = '#ef4444';
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 10px Inter, sans-serif';
  ctx.fillText('99+', 824, 24);

  // Left Profile Card
  roundRectPath(ctx, 28, 78, 250, 290, 12);
  ctx.fillStyle = '#1b1f29';
  ctx.fill();
  ctx.fillStyle = '#1e3a5f';
  ctx.fillRect(28, 78, 250, 68);
  ctx.beginPath();
  ctx.arc(153, 146, 34, 0, Math.PI * 2);
  ctx.fillStyle = '#38bdf8';
  ctx.fill();
  ctx.fillStyle = '#0f172a';
  ctx.font = '800 20px Inter, sans-serif';
  ctx.fillText('YOU', 131, 153);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 16px Inter, sans-serif';
  ctx.fillText(`You (Age ${age})`, 104, 206);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '12px Inter, sans-serif';
  ctx.fillText('Surviving My 20s · Pakistan', 68, 228);
  ctx.fillStyle = '#38bdf8';
  ctx.font = '700 12.5px Consolas, monospace';
  const incW = ctx.measureText(incomeText).width;
  ctx.fillText(incomeText, 28 + Math.max(12, (250 - incW) * 0.5), 260);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '12px Inter, sans-serif';
  ctx.fillText('Profile views: 3', 48, 304);
  ctx.fillStyle = '#fb7185';
  ctx.fillText('(1 was your Phuppo)', 48, 324);

  // Center Feed Posts (Peak LinkedIn Envy)
  const posts = [
    {
      initials: 'BA',
      avatarColor: '#38bdf8',
      author: 'Bilal Ahmed · 1st',
      role: 'Incoming Staff AI Architect @ Google Zurich | Ex-Meta | Forbes 30u30',
      body1: 'Humbled & Thrilled to announce I am joining Google Zurich! 🇨🇭✨',
      body2: '3 years ago I only had a broken laptop and a dream in Lahore.',
      body3: 'Agree? Comment "HUSTLE" for my 14-page Notion roadmap! 🚀🔥',
      likes: '👏 ❤️ 💡 4,812  ·  389 comments',
    },
    {
      initials: 'AK',
      avatarColor: '#c084fc',
      author: 'Ayesha Khan · 2nd',
      role: 'Founder & CEO @ StealthAI ($4.2M Seed) | YC W28 | Keynote Speaker',
      body1: 'Excited & Grateful to share we closed our $4.2M Seed at age 23! 🎉',
      body2: 'Someone told me sleep is necessary. I blocked them and shipped v2.',
      body3: '#Grindset #Blessed #10xFounder #HumbledBeyondWords',
      likes: '👏 🔥 ❤️ 2,940  ·  214 comments',
    },
  ];

  posts.forEach((p, idx) => {
    const py = 78 + idx * 252;
    roundRectPath(ctx, 298, py, 694, 232, 12);
    ctx.fillStyle = '#1b1f29';
    ctx.fill();
    ctx.strokeStyle = '#2c3345';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(336, py + 38, 22, 0, Math.PI * 2);
    ctx.fillStyle = p.avatarColor;
    ctx.fill();
    ctx.fillStyle = '#0b101b';
    ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(p.initials, 325, py + 43);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 15px Inter, sans-serif';
    ctx.fillText(p.author, 372, py + 32);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px Inter, sans-serif';
    ctx.fillText(p.role, 372, py + 52);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 15px Inter, sans-serif';
    ctx.fillText(p.body1, 320, py + 98);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '14px Inter, sans-serif';
    ctx.fillText(p.body2, 320, py + 128);
    ctx.fillStyle = '#7dd3fc';
    ctx.fillText(p.body3, 320, py + 158);

    ctx.strokeStyle = '#2d3548';
    ctx.beginPath();
    ctx.moveTo(318, py + 186);
    ctx.lineTo(972, py + 186);
    ctx.stroke();

    ctx.fillStyle = '#94a3b8';
    ctx.font = '12.5px Inter, sans-serif';
    ctx.fillText(p.likes, 320, py + 212);
  });

  drawLaptopTaskbar(ctx, W, H, 'DOOMSCROLLING LINKEDIN · SANITY -5', `AGE ${age} · ${incomeText}`);
}

function drawLaptopTaskbar(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  leftText: string,
  rightText: string
): void {
  ctx.fillStyle = '#090c14';
  ctx.fillRect(0, H - 30, W, 30);
  ctx.strokeStyle = '#1e293b';
  ctx.beginPath();
  ctx.moveTo(0, H - 30);
  ctx.lineTo(W, H - 30);
  ctx.stroke();

  ctx.fillStyle = '#7dd3fc';
  ctx.font = '600 11.5px Consolas, monospace';
  ctx.fillText(`◆  ${leftText}`, 18, H - 10);

  ctx.fillStyle = '#94a3b8';
  const rw = ctx.measureText(rightText).width;
  ctx.fillText(rightText, W - rw - 18, H - 10);
}

// ============================================================================
// 5. Museum-Grade Wall Posters & Boards
// ============================================================================

export function getPosterTexture(kind: PosterKind): THREE.CanvasTexture {
  const cached = posterCache.get(kind);
  if (cached) return cached;

  const isWide = kind === 'corkboard' || kind === 'whiteboard_startup';
  const W = isWide ? 1024 : 768;
  const H = isWide ? 768 : 1024;
  const { canvas, ctx } = createCanvas(W, H);

  switch (kind) {
    case 'truck_art':
      drawTruckArtPoster(ctx, W, H);
      break;
    case 'lahore_synth':
      drawLahoreSynthPoster(ctx, W, H);
      break;
    case 'corkboard':
      drawCorkboardPoster(ctx, W, H);
      break;
    case 'calendar':
      drawCalendarPoster(ctx, W, H);
      break;
    case 'whiteboard_startup':
      drawWhiteboardStartupPoster(ctx, W, H);
      break;
    case 'degree_frame':
      drawDegreeFramePoster(ctx, W, H);
      break;
  }

  const tex = makeCanvasTexture(canvas, { isColor: true, wrap: THREE.ClampToEdgeWrapping });
  posterCache.set(kind, tex);
  return tex;
}

function drawTruckArtPoster(ctx: CanvasRenderingContext2D, W: number, H: number): void {
  // Deep lapis indigo base
  ctx.fillStyle = '#0c1c47';
  ctx.fillRect(0, 0, W, H);

  // Outer Chamak-Patti gold + magenta geometric border
  ctx.strokeStyle = '#f5c242';
  ctx.lineWidth = 22;
  ctx.strokeRect(18, 18, W - 36, H - 36);
  ctx.strokeStyle = '#e11d74';
  ctx.lineWidth = 8;
  ctx.strokeRect(36, 36, W - 72, H - 72);

  // Diamond reflective chamfer tiles along border
  const tileColors = ['#00f5d4', '#ff2a85', '#f5c242', '#38bdf8', '#22c55e'];
  for (let x = 58; x < W - 50; x += 46) {
    const col = tileColors[Math.floor(x / 46) % tileColors.length];
    for (const ty of [22, H - 22]) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(x, ty - 11);
      ctx.lineTo(x + 15, ty);
      ctx.lineTo(x, ty + 11);
      ctx.lineTo(x - 15, ty);
      ctx.closePath();
      ctx.fill();
    }
  }
  for (let y = 64; y < H - 56; y += 46) {
    const col = tileColors[Math.floor(y / 46) % tileColors.length];
    for (const tx of [22, W - 22]) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(tx, y - 14);
      ctx.lineTo(tx + 10, y);
      ctx.lineTo(tx, y + 14);
      ctx.lineTo(tx - 10, y);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Scalloped Mughal arch sky window
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(74, H - 154);
  ctx.lineTo(74, 240);
  ctx.quadraticCurveTo(74, 96, W * 0.5, 76);
  ctx.quadraticCurveTo(W - 74, 96, W - 74, 240);
  ctx.lineTo(W - 74, H - 154);
  ctx.closePath();
  ctx.clip();

  // Vibrant sunset sky gradient
  const sky = ctx.createLinearGradient(0, 76, 0, H - 154);
  sky.addColorStop(0, '#1e0b4b');
  sky.addColorStop(0.35, '#9d174d');
  sky.addColorStop(0.68, '#f97316');
  sky.addColorStop(1, '#fde047');
  ctx.fillStyle = sky;
  ctx.fillRect(60, 60, W - 120, H - 200);

  // Radiant sun halo behind mountains
  ctx.fillStyle = '#fff59d';
  ctx.beginPath();
  ctx.arc(W * 0.5, 420, 154, 0, Math.PI * 2);
  ctx.fill();

  // Stylized Karakoram peaks
  const drawMountain = (pts: Array<[number, number]>, color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.closePath();
    ctx.fill();
  };
  drawMountain(
    [
      [60, 680],
      [210, 390],
      [350, 560],
      [520, 355],
      [710, 680],
    ],
    '#1d3557'
  );
  drawMountain(
    [
      [160, 488],
      [210, 390],
      [256, 466],
      [224, 456],
      [204, 482],
    ],
    '#f8fafc'
  );
  drawMountain(
    [
      [464, 465],
      [520, 355],
      [576, 468],
      [540, 444],
      [512, 474],
    ],
    '#f8fafc'
  );

  // Lush emerald meadow band
  ctx.fillStyle = '#047857';
  ctx.fillRect(60, 650, W - 120, 230);

  // Stylized Neon Truck-Art Peacock centerpiece
  const pcx = W * 0.5;
  const pcy = 570;

  // Radiant fanned peacock plumage feathers
  for (let i = -7; i <= 7; i++) {
    const ang = -Math.PI * 0.5 + i * 0.175;
    const len = 248 - Math.abs(i) * 8;
    const ex = pcx + Math.cos(ang) * len;
    const ey = pcy + Math.sin(ang) * len;

    ctx.strokeStyle = '#00f5d4';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(pcx, pcy);
    ctx.lineTo(ex, ey);
    ctx.stroke();

    // Peacock eye-spot ("mor-pankh")
    ctx.fillStyle = '#f5c242';
    ctx.beginPath();
    ctx.ellipse(ex, ey, 22, 28, ang + Math.PI * 0.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0ea5e9';
    ctx.beginPath();
    ctx.ellipse(ex, ey, 14, 18, ang + Math.PI * 0.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1e1b4b';
    ctx.beginPath();
    ctx.arc(ex, ey, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  // Peacock cobalt body & graceful S-neck
  ctx.fillStyle = '#0284c7';
  ctx.beginPath();
  ctx.ellipse(pcx, pcy + 26, 62, 84, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f5c242';
  ctx.lineWidth = 5;
  ctx.stroke();

  ctx.strokeStyle = '#0369a1';
  ctx.lineWidth = 28;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(pcx, pcy - 20);
  ctx.bezierCurveTo(pcx - 16, pcy - 98, pcx + 32, pcy - 122, pcx + 8, pcy - 164);
  ctx.stroke();

  // Head, golden beak, crown plumes
  ctx.fillStyle = '#0284c7';
  ctx.beginPath();
  ctx.arc(pcx + 8, pcy - 168, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f5c242';
  ctx.beginPath();
  ctx.moveTo(pcx + 26, pcy - 172);
  ctx.lineTo(pcx + 54, pcy - 164);
  ctx.lineTo(pcx + 26, pcy - 156);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(pcx + 14, pcy - 172, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#090d16';
  ctx.beginPath();
  ctx.arc(pcx + 15, pcy - 172, 2.5, 0, Math.PI * 2);
  ctx.fill();

  for (let c = -1; c <= 1; c++) {
    ctx.strokeStyle = '#f5c242';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(pcx + 4, pcy - 188);
    ctx.lineTo(pcx - 8 + c * 14, pcy - 218);
    ctx.stroke();
    ctx.fillStyle = '#ff2a85';
    ctx.beginPath();
    ctx.arc(pcx - 8 + c * 14, pcy - 220, 5.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Stylized bright lotus & marigold floral corner clusters
  const drawFlower = (fx: number, fy: number, r: number, petalCol: string) => {
    for (let p = 0; p < 8; p++) {
      const a = (p / 8) * Math.PI * 2;
      ctx.fillStyle = petalCol;
      ctx.beginPath();
      ctx.ellipse(
        fx + Math.cos(a) * r * 0.55,
        fy + Math.sin(a) * r * 0.55,
        r * 0.45,
        r * 0.28,
        a,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(fx, fy, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
  };
  drawFlower(152, 764, 52, '#ff2a85');
  drawFlower(616, 764, 52, '#ff2a85');
  drawFlower(242, 816, 38, '#f97316');
  drawFlower(526, 816, 38, '#f97316');
  drawFlower(384, 822, 44, '#00f5d4');
  ctx.restore();

  // Crisp gold arch outline
  ctx.strokeStyle = '#f5c242';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(74, H - 154);
  ctx.lineTo(74, 240);
  ctx.quadraticCurveTo(74, 96, W * 0.5, 76);
  ctx.quadraticCurveTo(W - 74, 96, W - 74, 240);
  ctx.lineTo(W - 74, H - 154);
  ctx.closePath();
  ctx.stroke();

  // Ornate bottom truck-art ribbon banner
  roundRectPath(ctx, 88, H - 134, W - 176, 72, 16);
  ctx.fillStyle = '#b91c1c';
  ctx.fill();
  ctx.strokeStyle = '#f5c242';
  ctx.lineWidth = 5;
  ctx.stroke();

  ctx.fillStyle = '#fef08a';
  ctx.font = '900 32px Georgia, serif';
  const banner = '★  PAKISTAN ZINDABAD  ★';
  const bw = ctx.measureText(banner).width;
  ctx.fillText(banner, (W - bw) * 0.5, H - 88);
}

function drawLahoreSynthPoster(ctx: CanvasRenderingContext2D, W: number, H: number): void {
  // Deep synthwave twilight sky
  const sky = ctx.createLinearGradient(0, 0, 0, H * 0.72);
  sky.addColorStop(0, '#09031c');
  sky.addColorStop(0.38, '#230b4a');
  sky.addColorStop(0.72, '#8b1e68');
  sky.addColorStop(1, '#ff5f6d');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Pinpoint twinkling stars in upper sky
  const rand = mulberry32(2036);
  for (let s = 0; s < 140; s++) {
    const sx = rand() * W;
    const sy = rand() * H * 0.45;
    const sr = 0.8 + rand() * 2.1;
    ctx.fillStyle = s % 5 === 0 ? '#7dd3fc' : 'rgba(255, 255, 255, 0.85)';
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Giant glowing segmented retro cyberpunk sun
  const sunX = W * 0.5;
  const sunY = 474;
  const sunR = 236;
  ctx.save();
  ctx.shadowColor = '#ff2e93';
  ctx.shadowBlur = 54;
  const sunGrad = ctx.createLinearGradient(0, sunY - sunR, 0, sunY + sunR);
  sunGrad.addColorStop(0, '#fff07c');
  sunGrad.addColorStop(0.42, '#ff8e3c');
  sunGrad.addColorStop(0.78, '#ff2e93');
  sunGrad.addColorStop(1, '#9d174d');
  ctx.fillStyle = sunGrad;
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Classic outrun horizontal sun slice cutouts
  ctx.fillStyle = '#3a0e4d';
  for (let i = 0; i < 7; i++) {
    const sliceY = sunY + 38 + i * 27;
    const sliceH = 3.5 + i * 2.2;
    ctx.fillRect(sunX - sunR - 10, sliceY, sunR * 2 + 20, sliceH);
  }

  // Horizon floor base
  const horizonY = 696;
  const ground = ctx.createLinearGradient(0, horizonY, 0, H);
  ground.addColorStop(0, '#190633');
  ground.addColorStop(1, '#060212');
  ctx.fillStyle = ground;
  ctx.fillRect(0, horizonY, W, H - horizonY);

  // Glowing neon cyan laser perspective grid
  ctx.save();
  ctx.strokeStyle = 'rgba(0, 245, 255, 0.65)';
  ctx.shadowColor = '#00f5ff';
  ctx.shadowBlur = 8;
  ctx.lineWidth = 2;

  for (let i = 0; i < 12; i++) {
    const t = Math.pow(i / 11, 1.85);
    const y = horizonY + t * (H - horizonY);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }
  for (let v = -9; v <= 9; v++) {
    ctx.beginPath();
    ctx.moveTo(W * 0.5 + v * 28, horizonY);
    ctx.lineTo(W * 0.5 + v * 170, H);
    ctx.stroke();
  }
  ctx.restore();

  // Iconic Crisp Silhouette: Badshahi Mosque + Minar-e-Pakistan
  ctx.fillStyle = '#090418';
  ctx.strokeStyle = '#ff2e93';
  ctx.lineWidth = 2.2;

  // Badshahi Mosque left-wing silhouette (domes & minarets)
  const drawDome = (cx: number, baseY: number, w: number, h: number) => {
    ctx.beginPath();
    ctx.moveTo(cx - w, baseY);
    ctx.bezierCurveTo(cx - w, baseY - h * 0.72, cx - w * 0.25, baseY - h * 0.88, cx, baseY - h);
    ctx.bezierCurveTo(cx + w * 0.25, baseY - h * 0.88, cx + w, baseY - h * 0.72, cx + w, baseY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  };
  const drawMinaret = (cx: number, baseY: number, w: number, h: number) => {
    ctx.fillRect(cx - w * 0.5, baseY - h, w, h);
    ctx.strokeRect(cx - w * 0.5, baseY - h, w, h);
    drawDome(cx, baseY - h, w * 0.72, w * 1.15);
  };

  // Left Badshahi complex
  ctx.fillRect(30, horizonY - 76, 260, 76);
  drawDome(160, horizonY - 76, 56, 78);
  drawDome(92, horizonY - 76, 34, 48);
  drawDome(228, horizonY - 76, 34, 48);
  drawMinaret(46, horizonY, 20, 186);
  drawMinaret(274, horizonY, 20, 170);

  // Right Badshahi / Old City skyline
  ctx.fillRect(512, horizonY - 64, 232, 64);
  drawDome(628, horizonY - 64, 48, 66);
  drawMinaret(528, horizonY, 18, 162);
  drawMinaret(722, horizonY, 20, 184);

  // Centerpiece: Minar-e-Pakistan towering into the retro sun!
  const mx = W * 0.5;
  ctx.beginPath();
  // Petal base
  ctx.moveTo(mx - 88, horizonY);
  ctx.quadraticCurveTo(mx - 48, horizonY - 52, mx - 24, horizonY - 122);
  // Tapering fluted shaft
  ctx.lineTo(mx - 12, horizonY - 350);
  // Viewing gallery flare
  ctx.lineTo(mx - 22, horizonY - 364);
  ctx.lineTo(mx - 14, horizonY - 378);
  // Stainless steel dome top + spire
  ctx.quadraticCurveTo(mx, horizonY - 418, mx + 14, horizonY - 378);
  ctx.lineTo(mx + 22, horizonY - 364);
  ctx.lineTo(mx + 12, horizonY - 350);
  ctx.lineTo(mx + 24, horizonY - 122);
  ctx.quadraticCurveTo(mx + 48, horizonY - 52, mx + 88, horizonY);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#00f5ff';
  ctx.lineWidth = 2.6;
  ctx.stroke();

  // Spire needle
  ctx.beginPath();
  ctx.moveTo(mx, horizonY - 398);
  ctx.lineTo(mx, horizonY - 434);
  ctx.stroke();

  // Glowing horizon beam
  ctx.save();
  ctx.strokeStyle = '#ff2e93';
  ctx.shadowColor = '#ff2e93';
  ctx.shadowBlur = 18;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, horizonY);
  ctx.lineTo(W, horizonY);
  ctx.stroke();
  ctx.restore();

  // Retrofuturistic Typography
  ctx.save();
  ctx.shadowColor = '#00f5ff';
  ctx.shadowBlur = 22;
  ctx.fillStyle = '#e0faff';
  ctx.font = '900 58px Inter, system-ui, sans-serif';
  const title = 'LAHORE';
  ctx.fillText(title, (W - ctx.measureText(title).width) * 0.5, 134);
  ctx.restore();

  ctx.fillStyle = '#ff7eb6';
  ctx.font = '700 22px Consolas, monospace';
  const sub = 'M U L T I V E R S E  //  2 0 3 6';
  ctx.fillText(sub, (W - ctx.measureText(sub).width) * 0.5, 174);

  // Clean poster border
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = 6;
  ctx.strokeRect(20, 20, W - 40, H - 40);
}

function drawCorkboardPoster(ctx: CanvasRenderingContext2D, W: number, H: number): void {
  // Natural grained cork texture
  const rand = mulberry32(4242);
  ctx.fillStyle = '#a97448';
  ctx.fillRect(0, 0, W, H);

  for (let i = 0; i < 6500; i++) {
    const x = rand() * W;
    const y = rand() * H;
    const w = 2 + rand() * 8;
    const h = 2 + rand() * 6;
    const shade = rand();
    ctx.fillStyle =
      shade < 0.33
        ? 'rgba(78, 46, 22, 0.32)'
        : shade < 0.66
          ? 'rgba(196, 146, 98, 0.34)'
          : 'rgba(138, 88, 48, 0.28)';
    ctx.fillRect(x, y, w, h);
  }

  // Inner wood-frame bevel shadow
  ctx.strokeStyle = '#5c381c';
  ctx.lineWidth = 28;
  ctx.strokeRect(14, 14, W - 28, H - 28);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.lineWidth = 10;
  ctx.strokeRect(30, 30, W - 60, H - 60);

  // Polaroid photo cards
  const drawPolaroid = (
    x: number,
    y: number,
    rot: number,
    caption: string,
    skyCol: string,
    accentCol: string
  ) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.shadowColor = 'rgba(0, 0, 0, 0.42)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = '#f8f5ef';
    ctx.fillRect(-92, -108, 184, 218);
    ctx.shadowColor = 'transparent';

    // Mini photo artwork
    ctx.fillStyle = skyCol;
    ctx.fillRect(-78, -94, 156, 146);
    ctx.fillStyle = accentCol;
    ctx.beginPath();
    ctx.arc(0, -24, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-78, 8, 156, 44);

    ctx.fillStyle = '#334155';
    ctx.font = '700 15px "Comic Sans MS", cursive, sans-serif';
    ctx.fillText(caption, -66, 86);
    ctx.restore();
  };

  drawPolaroid(176, 198, -0.09, 'Quetta Chai 3AM', '#1e293b', '#f59e0b');
  drawPolaroid(836, 214, 0.08, 'Boarding Pass?', '#0c4a6e', '#38bdf8');
  drawPolaroid(512, 578, -0.04, 'Hostel Squad ♥', '#3b0764', '#f472b6');

  // Sticky Notes
  const notes = [
    {
      x: 422,
      y: 158,
      rot: 0.06,
      bg: '#fef08a',
      title: 'DSA!',
      body: '300 LeetCode\nTrees + DP\nNo excuses!',
      pin: '#ef4444',
    },
    {
      x: 636,
      y: 356,
      rot: -0.07,
      bg: '#bbf7d0',
      title: 'IELTS 8.0',
      body: 'Speaking mock\nBritish accent\nBand 7.5 min!',
      pin: '#2563eb',
    },
    {
      x: 214,
      y: 506,
      rot: 0.05,
      bg: '#fbcfe8',
      title: "Don't sell plot",
      body: "Abbu's #1 Rule\nDHA Phase 9\nHold till 2035",
      pin: '#f59e0b',
    },
    {
      x: 822,
      y: 526,
      rot: -0.06,
      bg: '#bae6fd',
      title: 'Sleep??',
      body: 'Error 404\nNot Found\nChai > Therapy',
      pin: '#dc2626',
    },
  ];

  // Red conspiracy yarn connecting pins
  const yarnPts: Array<[number, number]> = [
    [176, 102],
    [422, 84],
    [836, 118],
    [636, 282],
    [822, 452],
    [512, 480],
    [214, 432],
    [422, 84],
  ];

  notes.forEach((n) => {
    ctx.save();
    ctx.translate(n.x, n.y);
    ctx.rotate(n.rot);
    ctx.shadowColor = 'rgba(0, 0, 0, 0.36)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 7;
    ctx.fillStyle = n.bg;
    ctx.fillRect(-94, -84, 188, 174);
    ctx.shadowColor = 'transparent';

    ctx.fillStyle = '#0f172a';
    ctx.font = '800 24px Inter, sans-serif';
    ctx.fillText(n.title, -76, -34);

    ctx.fillStyle = '#334155';
    ctx.font = '600 17px Inter, sans-serif';
    n.body.split('\n').forEach((line, li) => {
      ctx.fillText(line, -76, 6 + li * 26);
    });
    ctx.restore();
  });

  // Draw red yarn with gentle catenary sag
  ctx.save();
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 3.5;
  ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 3;
  for (let i = 0; i < yarnPts.length - 1; i++) {
    const [x1, y1] = yarnPts[i];
    const [x2, y2] = yarnPts[i + 1];
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo((x1 + x2) * 0.5, (y1 + y2) * 0.5 + 18, x2, y2);
    ctx.stroke();
  }
  ctx.restore();

  // Glossy 3D Pushpins
  const pins: Array<[number, number, string]> = [
    [176, 102, '#ef4444'],
    [836, 118, '#ef4444'],
    [512, 480, '#22c55e'],
    [422, 84, '#ef4444'],
    [636, 282, '#2563eb'],
    [214, 432, '#f59e0b'],
    [822, 452, '#dc2626'],
  ];
  for (const [px, py, col] of pins) {
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 4;
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(px, py, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.beginPath();
    ctx.arc(px - 3, py - 3, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawCalendarPoster(ctx: CanvasRenderingContext2D, W: number, H: number): void {
  // Crisp off-white heavy paper stock
  ctx.fillStyle = '#f8f6f0';
  ctx.fillRect(0, 0, W, H);

  // Top bold crimson header
  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(0, 0, W, 212);

  // Metallic spiral wire rings along top
  for (let i = 0; i < 11; i++) {
    const rx = 64 + i * 64;
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(rx, 46, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(rx, 0);
    ctx.lineTo(rx, 46);
    ctx.stroke();
  }

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 72px Inter, system-ui, sans-serif';
  ctx.fillText('MAY 2026', 54, 152);
  ctx.fillStyle = '#fecaca';
  ctx.font = '700 20px Consolas, monospace';
  ctx.fillText('EXAMS  ·  DEADLINES  ·  SURVIVAL MODE', 56, 190);

  // Weekday headers
  const days = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
  const gx = 40;
  const gy = 256;
  const cellW = (W - 80) / 7;
  const cellH = 136;

  ctx.font = '800 18px Inter, sans-serif';
  days.forEach((d, i) => {
    ctx.fillStyle = i >= 5 ? '#b91c1c' : '#334155';
    ctx.fillText(d, gx + i * cellW + 24, gy - 14);
  });

  // Grid cells (May 1 starts on Friday -> index 4)
  const circled: Record<number, string> = {
    12: 'IELTS',
    18: 'MOCK',
    24: 'MDCAT',
    29: 'FINAL!',
  };

  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 7; col++) {
      const cx = gx + col * cellW;
      const cy = gy + row * cellH;
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2;
      ctx.strokeRect(cx, cy, cellW, cellH);

      const dayNum = row * 7 + col - 3;
      if (dayNum < 1 || dayNum > 31) {
        ctx.fillStyle = '#efede7';
        ctx.fillRect(cx + 1, cy + 1, cellW - 2, cellH - 2);
        continue;
      }

      ctx.fillStyle = col >= 5 ? '#991b1b' : '#1e293b';
      ctx.font = '700 28px Inter, sans-serif';
      ctx.fillText(String(dayNum), cx + 14, cy + 38);

      // Crossed-out past days 1..8
      if (dayNum <= 8) {
        ctx.strokeStyle = 'rgba(71, 85, 105, 0.55)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(cx + 16, cy + 16);
        ctx.lineTo(cx + cellW - 16, cy + cellH - 16);
        ctx.moveTo(cx + cellW - 16, cy + 16);
        ctx.lineTo(cx + 16, cy + cellH - 16);
        ctx.stroke();
      }

      // Hand-drawn red Sharpie circle on key exam dates
      const tag = circled[dayNum];
      if (tag) {
        ctx.save();
        ctx.strokeStyle = '#dc2626';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.ellipse(
          cx + cellW * 0.5,
          cy + cellH * 0.48,
          cellW * 0.4,
          cellH * 0.36,
          -0.12,
          0,
          Math.PI * 2.15
        );
        ctx.stroke();

        ctx.fillStyle = '#dc2626';
        ctx.font = '800 16px Inter, sans-serif';
        ctx.fillText(tag, cx + 16, cy + cellH - 18);
        ctx.restore();
      }
    }
  }

  // Footer note
  ctx.fillStyle = '#475569';
  ctx.font = '700 20px "Comic Sans MS", cursive, sans-serif';
  ctx.fillText('Note: Sleep after May 29th!!', 54, H - 34);
}

function drawWhiteboardStartupPoster(ctx: CanvasRenderingContext2D, W: number, H: number): void {
  // Glossy dry-erase porcelain white background
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#f8fafc');
  bg.addColorStop(0.5, '#f1f5f9');
  bg.addColorStop(1, '#e6ecf2');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle ghosted erased marker clouds
  ctx.fillStyle = 'rgba(100, 116, 139, 0.06)';
  ctx.beginPath();
  ctx.ellipse(320, 260, 180, 90, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(680, 460, 150, 70, -0.15, 0, Math.PI * 2);
  ctx.fill();

  // Aluminum frame border
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 22;
  ctx.strokeRect(11, 11, W - 22, H - 22);

  // Header
  ctx.fillStyle = '#0f172a';
  ctx.font = '800 34px "Comic Sans MS", Inter, sans-serif';
  ctx.fillText('MVP ARCHITECTURE  v0.3', 56, 84);
  ctx.strokeStyle = '#2563eb';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(56, 98);
  ctx.lineTo(498, 94);
  ctx.stroke();

  // Wireframe Boxes & Flow Arrows
  const drawWireBox = (x: number, y: number, w: number, h: number, title: string, color: string) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = 3.5;
    roundRectPath(ctx, x, y, w, h, 8);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.font = '700 18px Inter, sans-serif';
    ctx.fillText(title, x + 14, y + 32);
    ctx.strokeStyle = 'rgba(51, 65, 85, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 14, y + 54);
    ctx.lineTo(x + w - 18, y + 54);
    ctx.moveTo(x + 14, y + 76);
    ctx.lineTo(x + w - 42, y + 76);
    ctx.stroke();
  };

  drawWireBox(60, 156, 194, 128, '1. Landing Page', '#1e293b');
  drawWireBox(314, 156, 194, 128, '2. AI Agent Demo', '#2563eb');
  drawWireBox(184, 348, 224, 120, '3. Stripe $29/mo', '#059669');

  // Hand-drawn connector arrows
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(256, 220);
  ctx.lineTo(310, 220);
  ctx.lineTo(298, 210);
  ctx.moveTo(310, 220);
  ctx.lineTo(298, 230);

  ctx.moveTo(410, 286);
  ctx.quadraticCurveTo(426, 332, 344, 346);
  ctx.stroke();

  // Big Exponential "$10K MRR" Rocket Arrow in Emerald & Red
  ctx.strokeStyle = '#059669';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(568, 412);
  ctx.quadraticCurveTo(690, 396, 804, 174);
  ctx.stroke();
  // Arrowhead
  ctx.beginPath();
  ctx.moveTo(778, 182);
  ctx.lineTo(806, 170);
  ctx.lineTo(810, 200);
  ctx.stroke();

  // Circled "$10K MRR" goal
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(762, 114, 134, 48, -0.06, 0, Math.PI * 2.1);
  ctx.stroke();
  ctx.fillStyle = '#dc2626';
  ctx.font = '900 38px Inter, sans-serif';
  ctx.fillText('$10K MRR', 666, 126);

  // Unit economics scribble
  ctx.fillStyle = '#1e293b';
  ctx.font = '700 22px Consolas, monospace';
  ctx.fillText('350 users × $29 = $10,150/mo', 64, 548);
  ctx.fillStyle = '#059669';
  ctx.fillText('= FINANCIAL FREEDOM (NO 9-5!)', 64, 586);

  ctx.fillStyle = '#dc2626';
  ctx.font = '700 20px Inter, sans-serif';
  ctx.fillText('BURN RATE: 4 cups chai/day', 64, 646);

  // Sticky notes stuck to the right edge of whiteboard
  const stickies = [
    { y: 290, col: '#fef08a', text: 'Ship MVP\nby Friday!' },
    { y: 422, col: '#fbcfe8', text: 'Cold DM\n50 founders' },
    { y: 554, col: '#bae6fd', text: 'Fix OAuth\nbug asap' },
  ];
  stickies.forEach((s, i) => {
    ctx.save();
    ctx.translate(888, s.y);
    ctx.rotate(i % 2 === 0 ? 0.04 : -0.05);
    ctx.shadowColor = 'rgba(0, 0, 0, 0.22)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 5;
    ctx.fillStyle = s.col;
    ctx.fillRect(-62, -52, 124, 108);
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = '#0f172a';
    ctx.font = '700 16px Inter, sans-serif';
    s.text.split('\n').forEach((ln, li) => ctx.fillText(ln, -48, -8 + li * 24));
    ctx.restore();
  });

  // Marker tray at bottom
  ctx.fillStyle = '#64748b';
  ctx.fillRect(280, H - 30, 464, 14);
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(360, H - 36, 72, 9);
  ctx.fillStyle = '#2563eb';
  ctx.fillRect(460, H - 36, 76, 9);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(566, H - 36, 74, 9);
}

function drawDegreeFramePoster(ctx: CanvasRenderingContext2D, W: number, H: number): void {
  // Rich mahogany outer wood frame edge
  ctx.fillStyle = '#2b130e';
  ctx.fillRect(0, 0, W, H);

  // Inner metallic gold matte bevel
  ctx.strokeStyle = '#cfa042';
  ctx.lineWidth = 10;
  ctx.strokeRect(36, 36, W - 72, H - 72);

  // Textured warm ivory parchment
  const px = 48;
  const py = 48;
  const pw = W - 96;
  const ph = H - 96;
  const parch = ctx.createRadialGradient(W * 0.5, H * 0.45, 80, W * 0.5, H * 0.5, 580);
  parch.addColorStop(0, '#fbf6ea');
  parch.addColorStop(1, '#e9dcc0');
  ctx.fillStyle = parch;
  ctx.fillRect(px, py, pw, ph);

  // Ornate Guilloché double gold border
  ctx.strokeStyle = '#a87d28';
  ctx.lineWidth = 5;
  ctx.strokeRect(px + 24, py + 24, pw - 48, ph - 48);
  ctx.strokeStyle = '#c89b3c';
  ctx.lineWidth = 2;
  ctx.strokeRect(px + 36, py + 36, pw - 72, ph - 72);

  // Ornate gold corner medallions
  const corners: Array<[number, number]> = [
    [px + 36, py + 36],
    [px + pw - 36, py + 36],
    [px + 36, py + ph - 36],
    [px + pw - 36, py + ph - 36],
  ];
  for (const [cx, cy] of corners) {
    ctx.fillStyle = '#c89b3c';
    ctx.beginPath();
    ctx.arc(cx, cy, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fbf6ea';
    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath();
    ctx.arc(cx, cy, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Heraldic University Crest (Gold Laurel + Star)
  const ccx = W * 0.5;
  const ccy = 186;
  ctx.strokeStyle = '#b4862c';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(ccx, ccy, 52, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(ccx, ccy, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f5c242';
  ctx.font = '800 34px Georgia, serif';
  ctx.fillText('★', ccx - 16, ccy + 12);

  // Formal Degree Typography
  const centerText = (text: string, y: number, font: string, color: string) => {
    ctx.font = font;
    ctx.fillStyle = color;
    const w = ctx.measureText(text).width;
    ctx.fillText(text, (W - w) * 0.5, y);
  };

  centerText('NATIONAL UNIVERSITY OF HONORS', 298, '800 28px Georgia, serif', '#1c1917');
  centerText('ISLAMABAD · LAHORE · KARACHI', 332, '600 15px Georgia, serif', '#78716c');

  // Ornamental divider flourish
  ctx.strokeStyle = '#b4862c';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(190, 358);
  ctx.lineTo(W - 190, 358);
  ctx.stroke();

  centerText('Be it known that upon recommendation of the Senate', 412, 'italic 20px Georgia, serif', '#44403c');
  centerText('BACHELOR OF HONORS', 480, '800 38px Georgia, serif', '#7f1d1d');
  centerText('With Distinction & Dean’s Gold Medal', 528, 'italic 23px Georgia, serif', '#92400e');

  // Decorative calligraphy flourish swirl
  ctx.strokeStyle = '#b4862c';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(186, 586);
  ctx.bezierCurveTo(284, 548, 484, 624, W - 186, 586);
  ctx.stroke();

  centerText('Conferred with all Rights, Honors & Responsibilities', 642, '18px Georgia, serif', '#44403c');
  centerText('ANNO DOMINI  MMXXIX', 682, '700 17px Georgia, serif', '#78716c');

  // Signature lines
  ctx.strokeStyle = '#44403c';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(132, 810);
  ctx.lineTo(312, 810);
  ctx.moveTo(W - 312, 810);
  ctx.lineTo(W - 132, 810);
  ctx.stroke();

  // Flowing script signatures
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(152, 796);
  ctx.bezierCurveTo(184, 760, 214, 812, 246, 774);
  ctx.bezierCurveTo(264, 756, 282, 800, 298, 784);
  ctx.moveTo(W - 294, 796);
  ctx.bezierCurveTo(W - 262, 762, W - 228, 808, W - 196, 776);
  ctx.bezierCurveTo(W - 178, 762, W - 160, 796, W - 148, 782);
  ctx.stroke();

  ctx.fillStyle = '#57534e';
  ctx.font = '600 14px Georgia, serif';
  ctx.fillText('VICE CHANCELLOR', 158, 834);
  ctx.fillText('DEAN OF FACULTY', W - 284, 834);

  // Embossed Crimson Wax Seal + Gold Ribbon Tails
  const sx = W * 0.5;
  const sy = 804;

  // Gold ribbon tails
  ctx.fillStyle = '#b4862c';
  ctx.beginPath();
  ctx.moveTo(sx - 28, sy + 20);
  ctx.lineTo(sx - 44, sy + 110);
  ctx.lineTo(sx - 24, sy + 94);
  ctx.lineTo(sx - 6, sy + 114);
  ctx.lineTo(sx - 4, sy + 20);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(sx + 28, sy + 20);
  ctx.lineTo(sx + 44, sy + 110);
  ctx.lineTo(sx + 24, sy + 94);
  ctx.lineTo(sx + 6, sy + 114);
  ctx.lineTo(sx + 4, sy + 20);
  ctx.closePath();
  ctx.fill();

  // Scalloped wax seal disc
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 5;
  ctx.fillStyle = '#991b1b';
  ctx.beginPath();
  const teeth = 24;
  for (let i = 0; i < teeth * 2; i++) {
    const a = (i / (teeth * 2)) * Math.PI * 2;
    const r = i % 2 === 0 ? 48 : 42;
    const vx = sx + Math.cos(a) * r;
    const vy = sy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(vx, vy);
    else ctx.lineTo(vx, vy);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Embossed inner ring & wax specular catch
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(sx, sy, 32, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#fca5a5';
  ctx.font = '800 22px Georgia, serif';
  ctx.fillText('★', sx - 10, sy + 8);
}

// ============================================================================
// 6. Museum-Grade Book Spine Texture (256 x 512)
// ============================================================================

export function getBookSpineTexture(
  title: string,
  bgColor: string,
  accentColor: string
): THREE.CanvasTexture {
  const key = `${title}|${bgColor}|${accentColor}`;
  const cached = bookSpineCache.get(key);
  if (cached) return cached;

  const W = 256;
  const H = 512;
  const { canvas, ctx } = createCanvas(W, H);
  const rand = mulberry32(hashString(key));

  // Rounded spine leather/cloth base shading (brighter center, shadowed hinges)
  const spineGrad = ctx.createLinearGradient(0, 0, W, 0);
  spineGrad.addColorStop(0, shadeHex(bgColor, 0.55));
  spineGrad.addColorStop(0.16, shadeHex(bgColor, 0.92));
  spineGrad.addColorStop(0.45, shadeHex(bgColor, 1.12));
  spineGrad.addColorStop(0.84, shadeHex(bgColor, 0.9));
  spineGrad.addColorStop(1, shadeHex(bgColor, 0.52));
  ctx.fillStyle = spineGrad;
  ctx.fillRect(0, 0, W, H);

  // Buckram cloth woven linen micro-grain
  ctx.fillStyle = 'rgba(255, 255, 255, 0.035)';
  for (let y = 0; y < H; y += 3) {
    ctx.fillRect(0, y, W, 1);
  }
  ctx.fillStyle = 'rgba(0, 0, 0, 0.05)';
  for (let x = 0; x < W; x += 4) {
    ctx.fillRect(x, 0, 1, H);
  }
  for (let i = 0; i < 420; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(rand() * W, rand() * H, 2, 2);
  }

  // Raised gold/accent foil horizontal bands near top & bottom
  const drawFoilBand = (y: number, h: number) => {
    const fg = ctx.createLinearGradient(0, y, W, y);
    fg.addColorStop(0, shadeHex(accentColor, 0.65));
    fg.addColorStop(0.35, accentColor);
    fg.addColorStop(0.55, '#fff5cc');
    fg.addColorStop(0.8, accentColor);
    fg.addColorStop(1, shadeHex(accentColor, 0.6));
    ctx.fillStyle = fg;
    ctx.fillRect(10, y, W - 20, h);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
    ctx.fillRect(10, y + h, W - 20, 2.5);
  };

  drawFoilBand(38, 12);
  drawFoilBand(58, 4);
  drawFoilBand(H - 64, 4);
  drawFoilBand(H - 48, 12);

  // Small ornamental gold diamond at top & publisher mark at bottom
  ctx.fillStyle = accentColor;
  ctx.beginPath();
  ctx.moveTo(W * 0.5, 76);
  ctx.lineTo(W * 0.5 + 14, 90);
  ctx.lineTo(W * 0.5, 104);
  ctx.lineTo(W * 0.5 - 14, 90);
  ctx.closePath();
  ctx.fill();

  // Crisp vertical rotated book title running along spine
  ctx.save();
  ctx.translate(W * 0.5, H * 0.5);
  ctx.rotate(-Math.PI * 0.5);

  const cleanTitle = title.trim().toUpperCase() || 'VOLUME I';
  let fontSize = 36;
  const maxTextLen = H - 220;
  ctx.font = `800 ${fontSize}px Georgia, "Times New Roman", serif`;
  while (ctx.measureText(cleanTitle).width > maxTextLen && fontSize > 16) {
    fontSize -= 2;
    ctx.font = `800 ${fontSize}px Georgia, "Times New Roman", serif`;
  }

  const tw = ctx.measureText(cleanTitle).width;
  // Subtle debossed shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.fillText(cleanTitle, -tw * 0.5 + 2, fontSize * 0.34 + 2);

  // Metallic foil title ink
  ctx.fillStyle = accentColor;
  ctx.fillText(cleanTitle, -tw * 0.5, fontSize * 0.34);
  ctx.restore();

  // Publisher crest at bottom
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(W * 0.5 - 16, H - 102, 32, 24);
  ctx.fillStyle = accentColor;
  ctx.font = '700 13px Georgia, serif';
  ctx.fillText('ED', W * 0.5 - 10, H - 85);

  const tex = makeCanvasTexture(canvas, { isColor: true, wrap: THREE.ClampToEdgeWrapping });
  bookSpineCache.set(key, tex);
  return tex;
}

// ============================================================================
// 7. Glowing 7-Segment Retro Digital Alarm Clock Texture (512 x 256)
// ============================================================================

const SEVEN_SEG_MAP: Record<string, number[]> = {
  // Segments: [top, topRight, botRight, bot, botLeft, topLeft, mid]
  '0': [1, 1, 1, 1, 1, 1, 0],
  '1': [0, 1, 1, 0, 0, 0, 0],
  '2': [1, 1, 0, 1, 1, 0, 1],
  '3': [1, 1, 1, 1, 0, 0, 1],
  '4': [0, 1, 1, 0, 0, 1, 1],
  '5': [1, 0, 1, 1, 0, 1, 1],
  '6': [1, 0, 1, 1, 1, 1, 1],
  '7': [1, 1, 1, 0, 0, 0, 0],
  '8': [1, 1, 1, 1, 1, 1, 1],
  '9': [1, 1, 1, 1, 0, 1, 1],
  '-': [0, 0, 0, 0, 0, 0, 1],
  ' ': [0, 0, 0, 0, 0, 0, 0],
  A: [1, 1, 1, 0, 1, 1, 1],
  P: [1, 1, 0, 0, 1, 1, 1],
  E: [1, 0, 0, 1, 1, 1, 1],
  L: [0, 0, 0, 1, 1, 1, 0],
};

function drawSevenSegmentDigit(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  char: string,
  accentHex: string
): void {
  const active = SEVEN_SEG_MAP[char.toUpperCase()] ?? SEVEN_SEG_MAP[' '];
  const t = 13; // segment thickness
  const g = 3.5; // bevel gap
  const halfH = h * 0.5;

  const drawHSeg = (sx: number, sy: number, sw: number, on: boolean) => {
    ctx.beginPath();
    ctx.moveTo(sx + g + t * 0.5, sy);
    ctx.lineTo(sx + sw - g - t * 0.5, sy);
    ctx.lineTo(sx + sw - g, sy + t * 0.5);
    ctx.lineTo(sx + sw - g - t * 0.5, sy + t);
    ctx.lineTo(sx + g + t * 0.5, sy + t);
    ctx.lineTo(sx + g, sy + t * 0.5);
    ctx.closePath();
    if (on) {
      ctx.save();
      ctx.shadowColor = accentHex;
      ctx.shadowBlur = 22;
      ctx.fillStyle = accentHex;
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.fill();
      ctx.restore();
    } else {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.045)';
      ctx.fill();
    }
  };

  const drawVSeg = (sx: number, sy: number, sh: number, on: boolean) => {
    ctx.beginPath();
    ctx.moveTo(sx + t * 0.5, sy + g);
    ctx.lineTo(sx + t, sy + g + t * 0.5);
    ctx.lineTo(sx + t, sy + sh - g - t * 0.5);
    ctx.lineTo(sx + t * 0.5, sy + sh - g);
    ctx.lineTo(sx, sy + sh - g - t * 0.5);
    ctx.lineTo(sx, sy + g + t * 0.5);
    ctx.closePath();
    if (on) {
      ctx.save();
      ctx.shadowColor = accentHex;
      ctx.shadowBlur = 22;
      ctx.fillStyle = accentHex;
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.fill();
      ctx.restore();
    } else {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.045)';
      ctx.fill();
    }
  };

  // [0:top, 1:topRight, 2:botRight, 3:bot, 4:botLeft, 5:topLeft, 6:mid]
  drawHSeg(x, y, w, active[0] === 1);
  drawVSeg(x + w - t, y + t * 0.5, halfH - t * 0.5, active[1] === 1);
  drawVSeg(x + w - t, y + halfH, halfH - t * 0.5, active[2] === 1);
  drawHSeg(x, y + h - t, w, active[3] === 1);
  drawVSeg(x, y + halfH, halfH - t * 0.5, active[4] === 1);
  drawVSeg(x, y + t * 0.5, halfH - t * 0.5, active[5] === 1);
  drawHSeg(x, y + halfH - t * 0.5, w, active[6] === 1);
}

export function getAlarmClockTexture(
  timeText: string,
  accentHex: string = '#ff3b30'
): THREE.CanvasTexture {
  const key = `${timeText}|${accentHex}`;
  const cached = alarmClockCache.get(key);
  if (cached) return cached;

  const W = 512;
  const H = 256;
  const { canvas, ctx } = createCanvas(W, H);

  // Smoked black acrylic lens face
  ctx.fillStyle = '#050608';
  ctx.fillRect(0, 0, W, H);

  // Subtle ambient phosphor bleed behind digits
  const [ar, ag, ab] = hexToRgb(accentHex);
  const glow = ctx.createRadialGradient(W * 0.5, H * 0.52, 20, W * 0.5, H * 0.52, 230);
  glow.addColorStop(0, `rgba(${ar}, ${ag}, ${ab}, 0.16)`);
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // Parse optional AM / PM suffix
  const upper = timeText.trim().toUpperCase();
  const isPM = upper.includes('PM');
  const isAM = upper.includes('AM');
  const core = upper.replace(/AM|PM/g, '').trim();

  // Extract up to 4 digits around colon (e.g., "03:14" or "3:14")
  const parts = core.split(':');
  const leftPart = (parts[0] ?? '03').padStart(2, ' ').slice(-2);
  const rightPart = (parts[1] ?? '00').padStart(2, '0').slice(0, 2);

  const digitW = 76;
  const digitH = 148;
  const topY = 58;

  drawSevenSegmentDigit(ctx, 48, topY, digitW, digitH, leftPart[0], accentHex);
  drawSevenSegmentDigit(ctx, 144, topY, digitW, digitH, leftPart[1], accentHex);

  // Glowing LED colon dots
  ctx.save();
  ctx.shadowColor = accentHex;
  ctx.shadowBlur = 18;
  ctx.fillStyle = accentHex;
  ctx.beginPath();
  ctx.arc(248, topY + 46, 8, 0, Math.PI * 2);
  ctx.arc(248, topY + 104, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  drawSevenSegmentDigit(ctx, 276, topY, digitW, digitH, rightPart[0], accentHex);
  drawSevenSegmentDigit(ctx, 372, topY, digitW, digitH, rightPart[1], accentHex);

  // AM / PM & ALARM ON status LEDs
  ctx.font = '700 13px Consolas, monospace';
  ctx.fillStyle = isAM || (!isAM && !isPM) ? accentHex : 'rgba(255,255,255,0.12)';
  ctx.fillText('● AM', 20, 32);
  ctx.fillStyle = isPM ? accentHex : 'rgba(255,255,255,0.12)';
  ctx.fillText('● PM', 76, 32);

  ctx.fillStyle = accentHex;
  ctx.fillText('⏰ ALARM SET', W - 122, 32);

  // Subtle horizontal acrylic diffuser scanlines
  ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
  for (let y = 0; y < H; y += 4) {
    ctx.fillRect(0, y, W, 1.5);
  }

  // Diagonal smoked-glass specular reflection streak
  const refl = ctx.createLinearGradient(0, 0, W * 0.7, H);
  refl.addColorStop(0, 'rgba(255, 255, 255, 0.09)');
  refl.addColorStop(0.28, 'rgba(255, 255, 255, 0.02)');
  refl.addColorStop(0.32, 'rgba(255, 255, 255, 0.0)');
  refl.addColorStop(1, 'rgba(0, 0, 0, 0.15)');
  ctx.fillStyle = refl;
  ctx.fillRect(0, 0, W, H);

  const tex = makeCanvasTexture(canvas, { isColor: true, wrap: THREE.ClampToEdgeWrapping });
  alarmClockCache.set(key, tex);
  return tex;
}
