import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { RoomTheme, WeatherMode } from '../types/multiverse';
import {
  createEcgWaveformMaterial,
  createHologramBeamMaterial,
} from './shaders';
import { getBookSpineTexture, getWoodTextures } from './textures';

export interface MorphingPropsProps {
  roomTheme: RoomTheme;
  weather: WeatherMode;
  yearProgress: number;
  fanSpeed: number;
  isLoadShedding: boolean;
  accentColor: string;
  interactive?: boolean;
}

// ============================================================================
// Smooth Spring-Like Morphing Group Wrapper (Zero GPU Draw Calls When Hidden)
// ============================================================================

interface MorphGroupProps {
  active: boolean;
  children: React.ReactNode;
}

const MorphGroup: React.FC<MorphGroupProps> = ({ active, children }) => {
  const groupRef = useRef<THREE.Group>(null);
  const progressRef = useRef<number>(active ? 1 : 0);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const target = active ? 1 : 0;
    const speed = active ? 6.4 : 8.2;
    progressRef.current = THREE.MathUtils.lerp(
      progressRef.current,
      target,
      1 - Math.exp(-speed * dt)
    );

    const g = groupRef.current;
    if (!g) return;
    const p = progressRef.current;
    if (p < 0.008) {
      g.visible = false;
      g.scale.set(1, 0.001, 1);
      g.position.y = -0.06;
    } else {
      g.visible = true;
      const eased = p > 0.995 ? 1 : p;
      g.scale.set(1, eased, 1);
      g.position.y = (1 - eased) * -0.06;
    }
  });

  return (
    <group ref={groupRef} visible={active}>
      {children}
    </group>
  );
};

// ============================================================================
// Bespoke Procedural CanvasTextures (All Disposed Cleanly on Unmount)
// ============================================================================

function createDawnNewspaperTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#e7dfd0';
    ctx.fillRect(0, 0, 512, 512);

    // Subtle aged paper fibers
    ctx.fillStyle = 'rgba(110, 96, 76, 0.08)';
    for (let i = 0; i < 600; i++) {
      ctx.fillRect((i * 73) % 512, (i * 197) % 512, 3, 2);
    }

    // Masthead double rule
    ctx.fillStyle = '#18181b';
    ctx.fillRect(28, 26, 456, 4);
    ctx.fillRect(28, 34, 456, 1.5);
    ctx.font = '900 62px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.fillText('DAWN', 256, 96);
    ctx.font = '600 13px Georgia, serif';
    ctx.fillText(
      'FOUNDED BY QUAID-I-AZAM • ISLAMABAD • LAHORE • KARACHI',
      256,
      118
    );
    ctx.fillRect(28, 128, 456, 3);

    // Headline banner
    ctx.textAlign = 'left';
    ctx.font = '800 26px Georgia, serif';
    ctx.fillText('CSS EDITORIAL SPECIAL:', 32, 166);
    ctx.font = '700 20px Georgia, serif';
    ctx.fillText('Constitutional Reform & Monetary Policy', 32, 196);

    // 3 Newspaper text columns + photo halftone box
    ctx.fillStyle = '#3f3f46';
    ctx.fillRect(32, 214, 210, 120);
    ctx.fillStyle = '#a1a1aa';
    ctx.fillRect(38, 220, 198, 108);

    ctx.fillStyle = '#27272a';
    for (let row = 0; row < 20; row++) {
      const y = 224 + row * 13;
      if (y > 346) {
        ctx.fillRect(32, y, 132, 4);
        ctx.fillRect(184, y, 138, 4);
      }
      ctx.fillRect(262, y, 216, 4);
    }

    // Red CSS highlighter circle & margin notes
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 4;
    ctx.strokeRect(256, 212, 226, 78);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function createAntiqueGlobeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Vintage ocean parchment gradient
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#c9b389');
    grad.addColorStop(0.5, '#dec89b');
    grad.addColorStop(1, '#bfa678');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    // Subtle longitude / latitude cartography graticule
    ctx.strokeStyle = 'rgba(92, 66, 36, 0.25)';
    ctx.lineWidth = 1;
    for (let x = 0; x < 512; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 256);
      ctx.stroke();
    }
    for (let y = 0; y < 256; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }
    // Equator double brass line
    ctx.strokeStyle = 'rgba(138, 52, 24, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 128);
    ctx.lineTo(512, 128);
    ctx.stroke();

    // Stylized antique olive-ochre continents
    const drawContinent = (pts: Array<[number, number]>, col: string) => {
      ctx.fillStyle = col;
      ctx.strokeStyle = '#5c4326';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    };

    // Americas
    drawContinent(
      [
        [68, 42],
        [130, 48],
        [142, 95],
        [114, 118],
        [98, 92],
      ],
      '#9c8b58'
    );
    drawContinent(
      [
        [124, 128],
        [162, 146],
        [146, 212],
        [126, 198],
      ],
      '#8f7d4d'
    );
    // Europe & Africa
    drawContinent(
      [
        [238, 42],
        [292, 38],
        [296, 86],
        [244, 88],
      ],
      '#a68a52'
    );
    drawContinent(
      [
        [242, 96],
        [298, 102],
        [308, 152],
        [276, 202],
        [254, 168],
      ],
      '#927c4a'
    );
    // Asia & South Asia
    drawContinent(
      [
        [298, 36],
        [436, 48],
        [446, 108],
        [378, 126],
        [340, 118],
        [304, 92],
      ],
      '#887f52'
    );
    // Australia
    drawContinent(
      [
        [392, 162],
        [448, 168],
        [442, 204],
        [394, 198],
      ],
      '#a4854f'
    );
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createPakistanFlagTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 340;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // White hoist quarter
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 128, 340);

    // Authentic Pakistani Dark Emerald Green field (#01411C)
    ctx.fillStyle = '#01411c';
    ctx.fillRect(128, 0, 384, 340);

    // White Crescent (tilted cleanly toward upper fly)
    const cx = 320;
    const cy = 170;
    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx, cy, 82, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#01411c';
    ctx.beginPath();
    ctx.arc(cx + 26, cy - 22, 74, 0, Math.PI * 2);
    ctx.fill();

    // 5-Pointed White Star
    const sx = cx + 48;
    const sy = cy - 42;
    const outerR = 30;
    const innerR = 12;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = -Math.PI / 2 + (i * Math.PI) / 5 + 0.35;
      const px = sx + Math.cos(a) * r;
      const py = sy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Subtle fabric fold shading + ceremonial gold fringe border
    const fold = ctx.createLinearGradient(0, 0, 512, 0);
    fold.addColorStop(0, 'rgba(0,0,0,0.08)');
    fold.addColorStop(0.28, 'rgba(255,255,255,0.08)');
    fold.addColorStop(0.55, 'rgba(0,0,0,0.14)');
    fold.addColorStop(0.78, 'rgba(255,255,255,0.06)');
    fold.addColorStop(1, 'rgba(0,0,0,0.18)');
    ctx.fillStyle = fold;
    ctx.fillRect(0, 0, 512, 340);

    ctx.strokeStyle = '#d8a846';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 504, 332);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createVisaCountdownTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = 'rgba(20, 8, 6, 0.72)';
    ctx.fillRect(0, 0, 512, 256);

    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 5;
    ctx.strokeRect(8, 8, 496, 240);

    // Corner telemetry ticks
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(16, 16, 480, 32);
    ctx.fillStyle = '#fff7ed';
    ctx.font = '800 18px Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('⚠ VISA COUNTDOWN • SPONSORSHIP CLOCK', 256, 38);

    ctx.save();
    ctx.shadowColor = '#f59e0b';
    ctx.shadowBlur = 18;
    ctx.fillStyle = '#fde047';
    ctx.font = '900 58px Consolas, monospace';
    ctx.fillText('142D : 06H', 256, 134);
    ctx.restore();

    ctx.fillStyle = '#fb923c';
    ctx.font = '700 20px Consolas, monospace';
    ctx.fillText('GRADUATE VISA EXPIRY ALERT', 256, 184);

    ctx.fillStyle = '#fecaca';
    ctx.font = '600 14px Consolas, monospace';
    ctx.fillText('APPLICATIONS SENT: 387  |  OFFERS: PENDING', 256, 224);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createIcuSideReadoutTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#041016';
    ctx.fillRect(0, 0, 256, 384);

    ctx.fillStyle = '#34d399';
    ctx.font = '700 18px Consolas, monospace';
    ctx.fillText('HR  BPM', 16, 36);
    ctx.font = '900 58px Consolas, monospace';
    ctx.fillText('94', 16, 98);

    ctx.fillStyle = '#38bdf8';
    ctx.font = '700 18px Consolas, monospace';
    ctx.fillText('SpO2 %', 16, 152);
    ctx.font = '900 52px Consolas, monospace';
    ctx.fillText('98', 16, 208);

    ctx.fillStyle = '#fbbf24';
    ctx.font = '700 18px Consolas, monospace';
    ctx.fillText('NIBP mmHg', 16, 266);
    ctx.font = '800 38px Consolas, monospace';
    ctx.fillText('118/76', 16, 314);

    ctx.fillStyle = '#f43f5e';
    ctx.font = '700 15px Consolas, monospace';
    ctx.fillText('WARD CALL: 34H 12M', 16, 362);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// ============================================================================
// Book Specification Helper Data for Bookshelf & Medical Stack
// ============================================================================

const SHELF_BOOKS = [
  // Shelf 1 (bottom)
  { shelf: 0, x: -0.34, w: 0.065, h: 0.28, title: 'KIPS BIO', bg: '#1e3a5f', fg: '#facc15', tilt: 0 },
  { shelf: 0, x: -0.265, w: 0.06, h: 0.26, title: 'FSC CHEM', bg: '#7f1d1d', fg: '#fde68a', tilt: 0 },
  { shelf: 0, x: -0.195, w: 0.068, h: 0.29, title: 'PHYSICS', bg: '#14532d', fg: '#d1fae5', tilt: 0 },
  { shelf: 0, x: -0.12, w: 0.055, h: 0.25, title: 'URDU ADAB', bg: '#581c87', fg: '#f5d0fe', tilt: 0 },
  { shelf: 0, x: -0.04, w: 0.072, h: 0.3, title: 'ROBBINS', bg: '#881337', fg: '#fcd34d', tilt: -0.05 },
  { shelf: 0, x: 0.06, w: 0.06, h: 0.27, title: 'CLRS ALGO', bg: '#0f172a', fg: '#38bdf8', tilt: 0 },
  { shelf: 0, x: 0.135, w: 0.064, h: 0.28, title: 'CLEAN CODE', bg: '#1e293b', fg: '#22d3ee', tilt: 0 },
  { shelf: 0, x: 0.22, w: 0.07, h: 0.29, title: 'PAKISTAN', bg: '#065f46', fg: '#f8fafc', tilt: 0.08 },
  // Shelf 2 (middle-lower)
  { shelf: 1, x: -0.33, w: 0.062, h: 0.27, title: 'FIRST AID', bg: '#0f766e', fg: '#fef08a', tilt: 0 },
  { shelf: 1, x: -0.255, w: 0.07, h: 0.29, title: 'HARRISON', bg: '#1e1b4b', fg: '#93c5fd', tilt: 0 },
  { shelf: 1, x: -0.175, w: 0.058, h: 0.26, title: 'SYS DESIGN', bg: '#312e81', fg: '#67e8f9', tilt: 0 },
  { shelf: 1, x: -0.105, w: 0.06, h: 0.25, title: 'ZERO TO 1', bg: '#172554', fg: '#f8fafc', tilt: 0 },
  { shelf: 1, x: -0.02, w: 0.066, h: 0.28, title: 'DAWN ESSAY', bg: '#451a03', fg: '#fcd34d', tilt: -0.07 },
  { shelf: 1, x: 0.08, w: 0.058, h: 0.27, title: 'IQBAL', bg: '#064e3b', fg: '#fde047', tilt: 0 },
  { shelf: 1, x: 0.155, w: 0.068, h: 0.28, title: 'CONSTITUT', bg: '#4c0519', fg: '#fbbf24', tilt: 0 },
  // Shelf 3 (middle-upper)
  { shelf: 2, x: -0.33, w: 0.058, h: 0.26, title: 'RUST LANG', bg: '#7c2d12', fg: '#fed7aa', tilt: 0 },
  { shelf: 2, x: -0.26, w: 0.065, h: 0.28, title: 'DEEP LEARN', bg: '#0c4a6e', fg: '#7dd3fc', tilt: 0 },
  { shelf: 2, x: -0.185, w: 0.06, h: 0.25, title: 'IELTS PREP', bg: '#3f6212', fg: '#ecfccb', tilt: 0 },
  { shelf: 2, x: -0.11, w: 0.064, h: 0.27, title: 'ANATOMY', bg: '#701a75', fg: '#f5d0fe', tilt: 0.06 },
  { shelf: 2, x: 0.18, w: 0.062, h: 0.26, title: 'ECONOMICS', bg: '#1e3a8a', fg: '#fde047', tilt: -0.06 },
  { shelf: 2, x: 0.26, w: 0.068, h: 0.28, title: 'GEOPOLITIC', bg: '#3b0764', fg: '#e9d5ff', tilt: 0 },
];

const MEDICAL_STACK_TOMES = [
  { y: 0.04, rot: 0.08, w: 0.34, h: 0.078, d: 0.26, title: 'BD CHAURASIA', bg: '#7f1d1d', fg: '#fde68a' },
  { y: 0.118, rot: -0.12, w: 0.33, h: 0.076, d: 0.25, title: 'ROBBINS PATH', bg: '#1e3a5f', fg: '#f8fafc' },
  { y: 0.194, rot: 0.05, w: 0.32, h: 0.074, d: 0.24, title: 'GUYTON PHYS', bg: '#065f46', fg: '#fef08a' },
  { y: 0.268, rot: -0.06, w: 0.3, h: 0.072, d: 0.23, title: 'FIRST AID', bg: '#0f766e', fg: '#ffffff' },
  { y: 0.338, rot: 0.14, w: 0.29, h: 0.068, d: 0.22, title: 'BAILEY SURG', bg: '#4c1d95', fg: '#e9d5ff' },
];

export const MorphingProps: React.FC<MorphingPropsProps> = ({
  roomTheme,
  yearProgress,
  fanSpeed,
  isLoadShedding,
  accentColor,
}) => {
  // Shared cached wood PBR textures (do NOT dispose cached originals)
  const walnutWood = useMemo(() => getWoodTextures('walnut'), []);
  const oakWood = useMemo(() => getWoodTextures('oak'), []);
  const mahoganyWood = useMemo(() => getWoodTextures('mahogany'), []);

  // Cached book spine textures
  const shelfBookTextures = useMemo(
    () => SHELF_BOOKS.map((b) => getBookSpineTexture(b.title, b.bg, b.fg)),
    []
  );
  const medTomeTextures = useMemo(
    () => MEDICAL_STACK_TOMES.map((b) => getBookSpineTexture(b.title, b.bg, b.fg)),
    []
  );

  // Bespoke ShaderMaterials + CanvasTextures + Custom Geometries (ALL disposed on unmount!)
  const assets = useMemo(() => {
    const ecgMat = createEcgWaveformMaterial('#34d399');
    const visaHoloMat = createHologramBeamMaterial('#f59e0b');
    const mrrHoloMat = createHologramBeamMaterial('#22d3ee');

    const dawnTex = createDawnNewspaperTexture();
    const globeTex = createAntiqueGlobeTexture();
    const flagTex = createPakistanFlagTexture();
    const visaHudTex = createVisaCountdownTexture();
    const icuSideTex = createIcuSideReadoutTexture();

    // 1. Acoustic Guitar Dreadnought Hourglass Body ExtrudeGeometry
    const gShape = new THREE.Shape();
    gShape.moveTo(0, -0.26);
    gShape.bezierCurveTo(0.18, -0.26, 0.21, -0.14, 0.18, -0.04);
    gShape.bezierCurveTo(0.15, 0.02, 0.11, 0.04, 0.12, 0.09);
    gShape.bezierCurveTo(0.15, 0.16, 0.14, 0.24, 0, 0.25);
    gShape.bezierCurveTo(-0.14, 0.24, -0.15, 0.16, -0.12, 0.09);
    gShape.bezierCurveTo(-0.11, 0.04, -0.15, 0.02, -0.18, -0.04);
    gShape.bezierCurveTo(-0.21, -0.14, -0.18, -0.26, 0, -0.26);

    const guitarBodyGeo = new THREE.ExtrudeGeometry(gShape, {
      depth: 0.095,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.006,
      bevelSegments: 2,
    });
    guitarBodyGeo.center();

    // 2. Sculpted Pakistani Cricket Bat Blade (curved profile with central spine)
    const batShape = new THREE.Shape();
    batShape.moveTo(-0.055, 0);
    batShape.lineTo(0.055, 0);
    batShape.lineTo(0.056, 0.52);
    batShape.lineTo(0.018, 0.59);
    batShape.lineTo(-0.018, 0.59);
    batShape.lineTo(-0.056, 0.52);
    batShape.closePath();

    const cricketBladeGeo = new THREE.ExtrudeGeometry(batShape, {
      depth: 0.036,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.006,
      bevelSegments: 2,
    });
    cricketBladeGeo.translate(0, 0, -0.018);

    // 3. Lathe Glass Hourglass Bulbs
    const hgPts = [
      new THREE.Vector2(0.068, -0.14),
      new THREE.Vector2(0.072, -0.09),
      new THREE.Vector2(0.042, -0.03),
      new THREE.Vector2(0.01, 0.0),
      new THREE.Vector2(0.042, 0.03),
      new THREE.Vector2(0.072, 0.09),
      new THREE.Vector2(0.068, 0.14),
    ];
    const hourglassGlassGeo = new THREE.LatheGeometry(hgPts, 24);

    // 4. Undulating Sculpted Pakistani Ceremonial Flag Plane
    const flagGeo = new THREE.PlaneGeometry(0.68, 0.96, 14, 18);
    const posAttr = flagGeo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i);
      const y = posAttr.getY(i);
      // Graceful ceremonial drape folds tapering slightly from hoist edge
      const distFromTop = (0.48 - y) / 0.96;
      const wave =
        Math.sin(x * 11.5 + distFromTop * 3.8) * 0.042 * (0.35 + distFromTop);
      posAttr.setZ(i, wave);
    }
    flagGeo.computeVertexNormals();

    return {
      ecgMat,
      visaHoloMat,
      mrrHoloMat,
      dawnTex,
      globeTex,
      flagTex,
      visaHudTex,
      icuSideTex,
      guitarBodyGeo,
      cricketBladeGeo,
      hourglassGlassGeo,
      flagGeo,
    };
  }, []);

  useEffect(() => {
    return () => {
      assets.ecgMat.dispose();
      assets.visaHoloMat.dispose();
      assets.mrrHoloMat.dispose();
      assets.dawnTex.dispose();
      assets.globeTex.dispose();
      assets.flagTex.dispose();
      assets.visaHudTex.dispose();
      assets.icuSideTex.dispose();
      assets.guitarBodyGeo.dispose();
      assets.cricketBladeGeo.dispose();
      assets.hourglassGlassGeo.dispose();
      assets.flagGeo.dispose();
    };
  }, [assets]);

  // Animation refs (zero allocations in useFrame)
  const plantGroupRef = useRef<THREE.Group>(null);
  const pcFanRefs = useRef<Array<THREE.Group | null>>([]);
  const usdCoinRefs = useRef<Array<THREE.Group | null>>([]);
  const visaGroupRef = useRef<THREE.Group>(null);
  const visaRing1Ref = useRef<THREE.Mesh>(null);
  const visaRing2Ref = useRef<THREE.Mesh>(null);
  const globeRef = useRef<THREE.Mesh>(null);
  const flagMeshRef = useRef<THREE.Mesh>(null);
  const mrrBarRefs = useRef<Array<THREE.Mesh | null>>([]);
  const mrrGroupRef = useRef<THREE.Group>(null);
  const sandStreamRef = useRef<THREE.Mesh>(null);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;

    // 1. Bookshelf Potted Monstera Plant gently sways with ceiling fan breeze!
    if (plantGroupRef.current) {
      const breeze =
        fanSpeed >= 99 ? 0.16 : fanSpeed > 0 ? 0.015 + fanSpeed * 0.008 : 0.005;
      const freq = fanSpeed >= 99 ? 16.0 : 1.6 + fanSpeed * 0.45;
      plantGroupRef.current.rotation.z = Math.sin(t * freq) * breeze;
      plantGroupRef.current.rotation.x = Math.cos(t * freq * 0.8) * breeze * 0.6;
    }

    // 2. Hospital ICU ECG Waveform Shader
    assets.ecgMat.uniforms.uTime.value = t;
    assets.ecgMat.uniforms.uHeartRate.value = isLoadShedding
      ? 112.0
      : 78.0 + Math.sin(t * 0.4) * 8.0;

    // 3. Tech Battlestation PC GPU/Case Fans & Rising USD Crystal Coins
    if (roomTheme === 'tech_battlestation') {
      const fanOmega = isLoadShedding ? 0.4 : 13.5;
      for (let i = 0; i < 3; i++) {
        const f = pcFanRefs.current[i];
        if (f) f.rotation.z -= fanOmega * dt;
      }
      for (let i = 0; i < 7; i++) {
        const coin = usdCoinRefs.current[i];
        if (!coin) continue;
        const cycle = (t * 0.24 + i / 7) % 1;
        const angle = t * 0.85 + i * 1.15;
        const r = 0.07 + Math.sin(cycle * Math.PI) * 0.09;
        coin.position.set(
          Math.cos(angle) * r,
          0.16 + cycle * 1.05,
          Math.sin(angle) * r
        );
        coin.rotation.y = t * 1.9 + i * 0.9;
        const s = Math.sin(cycle * Math.PI) * 0.95 + 0.05;
        coin.scale.setScalar(s);
      }
    }

    // 4. Euro Studio Holographic VISA Countdown Clock
    assets.visaHoloMat.uniforms.uTime.value = t;
    assets.visaHoloMat.uniforms.uGlitch.value =
      Math.sin(t * 2.1) > 0.86 ? 0.45 : 0.0;
    if (visaGroupRef.current) {
      visaGroupRef.current.position.y = 2.05 + Math.sin(t * 1.7) * 0.045;
    }
    if (visaRing1Ref.current) {
      visaRing1Ref.current.rotation.z = t * 0.65;
      visaRing1Ref.current.rotation.x = Math.sin(t * 0.5) * 0.25;
    }
    if (visaRing2Ref.current) {
      visaRing2Ref.current.rotation.z = -t * 0.9;
      visaRing2Ref.current.rotation.y = Math.cos(t * 0.6) * 0.35;
    }

    // 5. CSS Fortress Rotating Antique Brass Globe & Falling Golden Hourglass Sand
    if (globeRef.current && roomTheme === 'css_fortress') {
      globeRef.current.rotation.y += dt * 0.28;
    }
    if (sandStreamRef.current && roomTheme === 'css_fortress') {
      const shimmer = 0.72 + Math.sin(t * 18.0) * 0.28;
      sandStreamRef.current.scale.set(shimmer, 1, shimmer);
    }

    // 6. Commissioner Office Pakistani Flag subtle ceremonial ripple
    if (flagMeshRef.current && roomTheme === 'commissioner_office') {
      const sway = fanSpeed >= 99 ? 0.14 : 0.032;
      flagMeshRef.current.rotation.y =
        -0.42 + Math.sin(t * (fanSpeed >= 99 ? 11 : 1.6)) * sway;
    }

    // 7. Startup Loft Levitating 3D Holographic Growing MRR Bar Chart
    assets.mrrHoloMat.uniforms.uTime.value = t;
    if (mrrGroupRef.current && roomTheme === 'startup_loft') {
      mrrGroupRef.current.position.y = 1.65 + Math.sin(t * 1.55) * 0.04;
      const growthFactor = 0.32 + (Math.max(0, Math.min(10, yearProgress)) / 10) * 0.85;
      const baseHeights = [0.16, 0.24, 0.34, 0.48, 0.68, 0.92];
      for (let i = 0; i < baseHeights.length; i++) {
        const bar = mrrBarRefs.current[i];
        if (!bar) continue;
        const pulse = 1 + Math.sin(t * 2.4 - i * 0.55) * 0.06;
        const h = baseHeights[i] * growthFactor * pulse;
        bar.scale.y = THREE.MathUtils.lerp(bar.scale.y, h, 1 - Math.exp(-5 * dt));
        bar.position.y = bar.scale.y * 0.5 - 0.35;
      }
    }
  });

  const powerEmissiveMul = isLoadShedding ? 0.12 : 1.0;

  return (
    <group name="morphing-environmental-props">
      {/* ==================================================================== */}
      {/* 0. PERMANENT WALNUT BOOKSHELF + POTTED MONSTERA (X=+2.55, Z=-2.32)   */}
      {/* ==================================================================== */}
      <group position={[2.55, 0, -2.32]} name="permanent-bookshelf">
        {/* Left & Right Tall Side Panels */}
        <mesh position={[-0.45, 1.075, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.038, 2.15, 0.36]} />
          <meshStandardMaterial
            map={walnutWood.map}
            bumpMap={walnutWood.bumpMap}
            bumpScale={0.012}
            roughness={0.48}
          />
        </mesh>
        <mesh position={[0.45, 1.075, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.038, 2.15, 0.36]} />
          <meshStandardMaterial
            map={walnutWood.map}
            bumpMap={walnutWood.bumpMap}
            bumpScale={0.012}
            roughness={0.48}
          />
        </mesh>
        {/* Solid Slatted Walnut Back Panel */}
        <mesh position={[0, 1.075, -0.17]} receiveShadow>
          <boxGeometry args={[0.92, 2.13, 0.022]} />
          <meshStandardMaterial
            map={walnutWood.map}
            color="#724a30"
            roughness={0.58}
          />
        </mesh>
        {/* Base Plinth & 5 Horizontal Shelves (including top crown) */}
        {[0.08, 0.54, 1.0, 1.46, 1.92, 2.14].map((sy, idx) => (
          <mesh key={`shelf-${idx}`} position={[0, sy, 0]} castShadow receiveShadow>
            <boxGeometry
              args={[idx === 5 ? 0.98 : 0.88, idx === 5 ? 0.042 : 0.028, idx === 5 ? 0.39 : 0.34]}
            />
            <meshStandardMaterial
              map={walnutWood.map}
              roughness={0.44}
            />
          </mesh>
        ))}

        {/* Packed Individually Colored Books with Procedural Foil Spines */}
        {SHELF_BOOKS.map((b, idx) => {
          const shelfBaseY = [0.555, 1.015, 1.475][b.shelf] ?? 0.555;
          return (
            <group
              key={`shelf-book-${idx}`}
              position={[b.x, shelfBaseY + b.h * 0.5, 0.02]}
              rotation={[0, 0, b.tilt]}
            >
              {/* Book block */}
              <mesh castShadow receiveShadow>
                <boxGeometry args={[b.w, b.h, 0.24]} />
                <meshStandardMaterial color={b.bg} roughness={0.62} />
              </mesh>
              {/* Crisp procedural spine label facing +Z */}
              <mesh position={[0, 0, 0.122]}>
                <planeGeometry args={[b.w * 0.96, b.h * 0.96]} />
                <meshStandardMaterial
                  map={shelfBookTextures[idx]}
                  roughness={0.5}
                />
              </mesh>
            </group>
          );
        })}

        {/* Small Brass Crescent Trophy on Top Shelf Interior */}
        <group position={[0.02, 1.56, 0.03]}>
          <mesh position={[0, -0.06, 0]}>
            <cylinderGeometry args={[0.045, 0.052, 0.04, 16]} />
            <meshStandardMaterial color="#1e2430" roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.02, 0]}>
            <torusGeometry args={[0.055, 0.012, 10, 24, Math.PI * 1.45]} />
            <meshStandardMaterial color="#e0b24e" roughness={0.2} metalness={0.92} />
          </mesh>
        </group>

        {/* Sculpted Terracotta Potted Monstera / Succulent Plant on Top of Bookshelf */}
        <group position={[-0.18, 2.16, 0.02]}>
          {/* Ribbed Terracotta Pot */}
          <mesh position={[0, 0.11, 0]} castShadow>
            <cylinderGeometry args={[0.115, 0.082, 0.22, 20]} />
            <meshStandardMaterial color="#b85a3a" roughness={0.78} />
          </mesh>
          {/* Upper Terracotta Rim Collar */}
          <mesh position={[0, 0.215, 0]}>
            <cylinderGeometry args={[0.126, 0.12, 0.04, 20]} />
            <meshStandardMaterial color="#c66544" roughness={0.74} />
          </mesh>
          {/* Rich Dark Potting Soil */}
          <mesh position={[0, 0.225, 0]}>
            <cylinderGeometry args={[0.108, 0.108, 0.018, 16]} />
            <meshStandardMaterial color="#2b1e16" roughness={0.96} />
          </mesh>
          {/* Animated Tropical Leaves Cluster (sways with ceiling fan!) */}
          <group ref={plantGroupRef} position={[0, 0.23, 0]}>
            {[
              { rotY: 0.2, tilt: 0.55, len: 0.26, scale: 1.05 },
              { rotY: 1.15, tilt: 0.65, len: 0.23, scale: 0.95 },
              { rotY: 2.1, tilt: 0.48, len: 0.29, scale: 1.12 },
              { rotY: 3.2, tilt: 0.72, len: 0.22, scale: 0.9 },
              { rotY: 4.3, tilt: 0.52, len: 0.27, scale: 1.0 },
              { rotY: 5.3, tilt: 0.62, len: 0.24, scale: 0.92 },
              { rotY: 0.7, tilt: 0.24, len: 0.31, scale: 0.85 },
            ].map((leaf, i) => (
              <group key={`leaf-${i}`} rotation={[0, leaf.rotY, 0]}>
                {/* Curved stem */}
                <mesh
                  position={[0, leaf.len * 0.48, 0.05]}
                  rotation={[leaf.tilt * 0.5, 0, 0]}
                >
                  <cylinderGeometry args={[0.006, 0.008, leaf.len, 6]} />
                  <meshStandardMaterial color="#1c5433" roughness={0.55} />
                </mesh>
                {/* Broad glossy monstera leaf blade */}
                <mesh
                  position={[0, leaf.len * 0.92, 0.12]}
                  rotation={[leaf.tilt, 0, 0]}
                  scale={[leaf.scale, 1, leaf.scale * 1.25]}
                  castShadow
                >
                  <cylinderGeometry args={[0.075, 0.045, 0.008, 7]} />
                  <meshStandardMaterial
                    color={i % 2 === 0 ? '#1b6b3e' : '#24824d'}
                    roughness={0.36}
                    metalness={0.05}
                  />
                </mesh>
              </group>
            ))}
          </group>
        </group>
      </group>

      {/* ==================================================================== */}
      {/* 1. PAK_STUDENT: Cricket Bat + Red Ball, Acoustic Guitar, Beanbag     */}
      {/* ==================================================================== */}
      <MorphGroup active={roomTheme === 'pak_student'}>
        {/* Hand-Crafted Pakistani Kashmir-Willow Cricket Bat + Red Leather Ball */}
        <group position={[2.68, 0, -0.65]}>
          <group position={[0, 0.02, 0]} rotation={[0.14, -0.55, 0.16]}>
            {/* Sculpted Wooden Blade */}
            <mesh geometry={assets.cricketBladeGeo} castShadow receiveShadow>
              <meshStandardMaterial
                map={oakWood.map}
                color="#ead2a4"
                roughness={0.44}
              />
            </mesh>
            {/* Central Raised Spine Ridge on Back of Blade */}
            <mesh position={[0, 0.26, -0.024]} castShadow>
              <boxGeometry args={[0.028, 0.48, 0.022]} />
              <meshStandardMaterial color="#e0c38e" roughness={0.46} />
            </mesh>
            {/* Classic Pakistani Green & Gold Bat Sticker Decals */}
            <mesh position={[0, 0.34, 0.029]}>
              <planeGeometry args={[0.092, 0.16]} />
              <meshStandardMaterial color="#059669" roughness={0.32} />
            </mesh>
            <mesh position={[0, 0.34, 0.03]}>
              <planeGeometry args={[0.072, 0.032]} />
              <meshStandardMaterial color="#facc15" roughness={0.25} metalness={0.4} />
            </mesh>
            {/* Spliced Cane Handle with Chevron Rubber Grip */}
            <mesh position={[0, 0.72, 0]} castShadow>
              <cylinderGeometry args={[0.017, 0.019, 0.29, 14]} />
              <meshStandardMaterial color="#0d9488" roughness={0.85} />
            </mesh>
            {/* Alternating Grip Stripes */}
            {[0.63, 0.69, 0.75, 0.81].map((gy, i) => (
              <mesh key={`grip-${i}`} position={[0, gy, 0]}>
                <cylinderGeometry args={[0.0185, 0.0185, 0.016, 14]} />
                <meshStandardMaterial color="#facc15" roughness={0.82} />
              </mesh>
            ))}
          </group>

          {/* Glossy Crimson Leather Cricket Ball with Raised White Seam */}
          <group position={[-0.22, 0.044, 0.14]}>
            <mesh castShadow>
              <sphereGeometry args={[0.044, 20, 16]} />
              <meshStandardMaterial
                color="#991b1b"
                roughness={0.26}
                metalness={0.08}
              />
            </mesh>
            <mesh rotation={[0.45, 0.3, 0]}>
              <torusGeometry args={[0.0445, 0.0028, 8, 28]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.65} />
            </mesh>
          </group>
        </group>

        {/* Sculpted Acoustic Guitar Leaning on Matte-Black A-Frame Stand */}
        <group position={[2.72, 0, 0.55]} rotation={[0, -0.78, 0]}>
          {/* Matte-Black Rubberized A-Frame Floor Stand */}
          <mesh position={[-0.14, 0.21, -0.05]} rotation={[0.28, 0, -0.22]}>
            <cylinderGeometry args={[0.011, 0.011, 0.45, 8]} />
            <meshStandardMaterial color="#181c24" roughness={0.5} metalness={0.6} />
          </mesh>
          <mesh position={[0.14, 0.21, -0.05]} rotation={[0.28, 0, 0.22]}>
            <cylinderGeometry args={[0.011, 0.011, 0.45, 8]} />
            <meshStandardMaterial color="#181c24" roughness={0.5} metalness={0.6} />
          </mesh>
          <mesh position={[0, 0.05, 0.08]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.012, 0.012, 0.26, 8]} />
            <meshStandardMaterial color="#1f2530" roughness={0.65} />
          </mesh>

          {/* Acoustic Guitar Body & Neck Tilted Back Against Stand */}
          <group position={[0, 0.32, 0.02]} rotation={[-0.16, 0, 0]}>
            {/* Dreadnought Hourglass Body */}
            <mesh geometry={assets.guitarBodyGeo} castShadow receiveShadow>
              <meshStandardMaterial
                map={oakWood.map}
                color="#d89d5c"
                roughness={0.34}
                metalness={0.06}
              />
            </mesh>
            {/* Dark Sound Hole + Gold Rosette Ring */}
            <mesh position={[0, 0.04, 0.057]}>
              <circleGeometry args={[0.054, 24]} />
              <meshStandardMaterial color="#1a100a" roughness={0.9} />
            </mesh>
            <mesh position={[0, 0.04, 0.0575]}>
              <ringGeometry args={[0.056, 0.068, 28]} />
              <meshStandardMaterial color="#e0b24e" roughness={0.3} metalness={0.6} />
            </mesh>
            {/* Rosewood Bridge + Ivory Saddle */}
            <mesh position={[0, -0.115, 0.06]}>
              <boxGeometry args={[0.135, 0.032, 0.014]} />
              <meshStandardMaterial color="#3b1d12" roughness={0.45} />
            </mesh>
            <mesh position={[0, -0.112, 0.068]}>
              <boxGeometry args={[0.095, 0.006, 0.008]} />
              <meshStandardMaterial color="#faf6ee" roughness={0.35} />
            </mesh>
            {/* Rosewood Fretted Neck */}
            <mesh position={[0, 0.45, 0.036]} castShadow>
              <boxGeometry args={[0.056, 0.48, 0.028]} />
              <meshStandardMaterial color="#3f2217" roughness={0.46} />
            </mesh>
            {/* Angled Headstock */}
            <mesh position={[0, 0.74, 0.022]} rotation={[-0.18, 0, 0]} castShadow>
              <boxGeometry args={[0.082, 0.145, 0.022]} />
              <meshStandardMaterial color="#4a271a" roughness={0.38} />
            </mesh>
            {/* 6 Chrome Tuning Pegs */}
            {[-0.04, 0, 0.04].map((ty, i) => (
              <React.Fragment key={`peg-${i}`}>
                <mesh position={[-0.052, 0.74 + ty, 0.02]} rotation={[0, 0, Math.PI / 2]}>
                  <cylinderGeometry args={[0.007, 0.007, 0.024, 8]} />
                  <meshStandardMaterial color="#e2e8f0" roughness={0.2} metalness={0.92} />
                </mesh>
                <mesh position={[0.052, 0.74 + ty, 0.02]} rotation={[0, 0, Math.PI / 2]}>
                  <cylinderGeometry args={[0.007, 0.007, 0.024, 8]} />
                  <meshStandardMaterial color="#e2e8f0" roughness={0.2} metalness={0.92} />
                </mesh>
              </React.Fragment>
            ))}
            {/* 6 Thin Bronze Strings */}
            {[-0.02, -0.012, -0.004, 0.004, 0.012, 0.02].map((sx, i) => (
              <mesh key={`str-${i}`} position={[sx, 0.29, 0.059]}>
                <cylinderGeometry args={[0.0012, 0.0012, 0.82, 4]} />
                <meshStandardMaterial color="#e7c98f" roughness={0.25} metalness={0.85} />
              </mesh>
            ))}
          </group>
        </group>

        {/* Cozy Floor Cushion / Beanbag at X = +2.30, Z = +1.65 */}
        <group position={[2.3, 0, 1.65]}>
          {/* Plump Squashed Beanbag Body */}
          <mesh position={[0, 0.21, 0]} scale={[1.05, 0.62, 1.05]} castShadow receiveShadow>
            <sphereGeometry args={[0.42, 24, 18]} />
            <meshStandardMaterial color="#6b2737" roughness={0.92} />
          </mesh>
          {/* Seated Slouch Backrest Bulge */}
          <mesh position={[0.14, 0.34, 0.14]} scale={[0.85, 0.95, 0.85]} castShadow>
            <sphereGeometry args={[0.26, 20, 14]} />
            <meshStandardMaterial color="#7d3042" roughness={0.92} />
          </mesh>
          {/* Gold Piped Seam Ring */}
          <mesh position={[0, 0.2, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.435, 0.012, 8, 36]} />
            <meshStandardMaterial color="#d8a846" roughness={0.75} />
          </mesh>
        </group>
      </MorphGroup>

      {/* ==================================================================== */}
      {/* 2. HOSPITAL_GRIND: Rolling IV Pole + Glowing ICU Monitor + Tomes     */}
      {/* ==================================================================== */}
      <MorphGroup active={roomTheme === 'hospital_grind'}>
        {/* Glowing ICU Vital Signs Monitor Tower on Rolling Cart (X=+2.45, Z=-0.35) */}
        <group position={[2.45, 0, -0.35]} rotation={[0, -0.78, 0]}>
          {/* 4 Caster Wheels + Clinical Steel Cart Base */}
          {[
            [-0.18, -0.15],
            [0.18, -0.15],
            [-0.18, 0.15],
            [0.18, 0.15],
          ].map(([wx, wz], i) => (
            <mesh key={`icu-w-${i}`} position={[wx, 0.032, wz]}>
              <cylinderGeometry args={[0.032, 0.032, 0.022, 12]} />
              <meshStandardMaterial color="#1e293b" roughness={0.5} />
            </mesh>
          ))}
          <mesh position={[0, 0.085, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.46, 0.055, 0.4]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.35} metalness={0.5} />
          </mesh>
          {/* Telescoping Clinical Stand Column */}
          <mesh position={[0, 0.58, -0.04]} castShadow>
            <cylinderGeometry args={[0.032, 0.038, 0.96, 16]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.28} metalness={0.78} />
          </mesh>
          {/* Wire Utility Basket for Stethoscope/Cuffs */}
          <mesh position={[0, 0.52, 0.08]} castShadow>
            <boxGeometry args={[0.32, 0.14, 0.18]} />
            <meshStandardMaterial color="#94a3b8" roughness={0.38} metalness={0.7} />
          </mesh>

          {/* ICU Telemetry Monitor Head Unit */}
          <group position={[0, 1.18, 0.02]} rotation={[-0.1, 0, 0]}>
            <mesh castShadow>
              <boxGeometry args={[0.56, 0.38, 0.16]} />
              <meshStandardMaterial color="#e6edf3" roughness={0.32} metalness={0.18} />
            </mesh>
            {/* Recessed Dark Clinical Bezel */}
            <mesh position={[0, 0, 0.078]}>
              <boxGeometry args={[0.51, 0.33, 0.015]} />
              <meshStandardMaterial color="#0b131b" roughness={0.35} />
            </mesh>
            {/* Primary Real-Time Scrolling GLSL ECG Waveform Screen */}
            <mesh position={[-0.085, 0, 0.088]} material={assets.ecgMat}>
              <planeGeometry args={[0.31, 0.28]} />
            </mesh>
            {/* Side Clinical Numeric SpO2 / BP Readout */}
            <mesh position={[0.16, 0, 0.088]}>
              <planeGeometry args={[0.15, 0.28]} />
              <meshStandardMaterial
                map={assets.icuSideTex}
                emissiveMap={assets.icuSideTex}
                emissive="#34d399"
                emissiveIntensity={1.1 * powerEmissiveMul + 0.25}
              />
            </mesh>
            {/* Top Glowing ICU Alarm Beacon Bar */}
            <mesh position={[0, 0.205, 0.02]}>
              <boxGeometry args={[0.18, 0.028, 0.04]} />
              <meshStandardMaterial
                color={isLoadShedding ? '#ef4444' : '#34d399'}
                emissive={isLoadShedding ? '#ef4444' : '#34d399'}
                emissiveIntensity={isLoadShedding ? 2.4 : 1.3}
              />
            </mesh>
          </group>
        </group>

        {/* Detailed Rolling Stainless Medical IV Pole with Saline Bag (X=+2.64, Z=+0.72) */}
        <group position={[2.64, 0, 0.72]}>
          {/* 5-Spoke Wheeled Base */}
          {[0, 1, 2, 3, 4].map((i) => {
            const a = (i / 5) * Math.PI * 2;
            return (
              <group key={`iv-leg-${i}`} rotation={[0, a, 0]}>
                <mesh position={[0.13, 0.06, 0]} rotation={[0, 0, -0.15]}>
                  <boxGeometry args={[0.26, 0.022, 0.028]} />
                  <meshStandardMaterial color="#cbd5e1" roughness={0.25} metalness={0.85} />
                </mesh>
                <mesh position={[0.25, 0.025, 0]}>
                  <sphereGeometry args={[0.024, 10, 10]} />
                  <meshStandardMaterial color="#1e293b" roughness={0.5} />
                </mesh>
              </group>
            );
          })}
          {/* Chrome Telescoping Pole */}
          <mesh position={[0, 0.96, 0]} castShadow>
            <cylinderGeometry args={[0.015, 0.022, 1.88, 16]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.18} metalness={0.94} />
          </mesh>
          {/* Top Crossbar Hooks */}
          <mesh position={[0, 1.88, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.008, 0.008, 0.34, 10]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.18} metalness={0.94} />
          </mesh>
          {/* Translucent Hanging Saline Drip Bag + Liquid Level */}
          <group position={[-0.13, 1.66, 0]}>
            <mesh castShadow>
              <boxGeometry args={[0.12, 0.24, 0.048]} />
              <meshPhysicalMaterial
                color="#e0f2fe"
                transparent
                opacity={0.42}
                roughness={0.1}
                reflectivity={0.9}
              />
            </mesh>
            {/* Saline Liquid inside bag */}
            <mesh position={[0, -0.035, 0]}>
              <boxGeometry args={[0.105, 0.145, 0.036]} />
              <meshStandardMaterial
                color="#bae6fd"
                transparent
                opacity={0.55}
                roughness={0.15}
              />
            </mesh>
            {/* Drip chamber & clear IV tubing hanging down */}
            <mesh position={[0, -0.17, 0]}>
              <cylinderGeometry args={[0.012, 0.012, 0.08, 10]} />
              <meshStandardMaterial color="#f0f9ff" transparent opacity={0.65} />
            </mesh>
            <mesh position={[0.05, -0.48, 0.02]} rotation={[0, 0, 0.14]}>
              <cylinderGeometry args={[0.004, 0.004, 0.58, 6]} />
              <meshStandardMaterial color="#e0f2fe" transparent opacity={0.7} />
            </mesh>
          </group>
        </group>

        {/* Extra Stacked Heavy Medical Tomes at X = +2.38, Z = +1.62 */}
        <group position={[2.38, 0, 1.62]}>
          {MEDICAL_STACK_TOMES.map((tome, idx) => (
            <group
              key={`med-tome-${idx}`}
              position={[0, tome.y, 0]}
              rotation={[0, tome.rot, 0]}
            >
              <mesh castShadow receiveShadow>
                <boxGeometry args={[tome.w, tome.h, tome.d]} />
                <meshStandardMaterial color={tome.bg} roughness={0.58} />
              </mesh>
              {/* White page edges */}
              <mesh position={[0.008, 0, 0]}>
                <boxGeometry args={[tome.w - 0.02, tome.h - 0.014, tome.d - 0.018]} />
                <meshStandardMaterial color="#f5f0e2" roughness={0.85} />
              </mesh>
              {/* Foil spine facing -X / room center */}
              <mesh
                position={[-tome.w * 0.5 - 0.001, 0, 0]}
                rotation={[0, -Math.PI / 2, Math.PI / 2]}
              >
                <planeGeometry args={[tome.h * 0.94, tome.d * 0.94]} />
                <meshStandardMaterial map={medTomeTextures[idx]} roughness={0.45} />
              </mesh>
            </group>
          ))}
          {/* Neon Yellow Medical Study Highlighter Resting on Top */}
          <mesh position={[0.04, 0.39, 0.02]} rotation={[0, 0.65, Math.PI / 2]}>
            <cylinderGeometry args={[0.012, 0.012, 0.14, 10]} />
            <meshStandardMaterial
              color="#fde047"
              emissive="#facc15"
              emissiveIntensity={0.45}
            />
          </mesh>
        </group>
      </MorphGroup>

      {/* ==================================================================== */}
      {/* 3. TECH_BATTLESTATION: RGB Tubes, Glass PC Tower + Fans, USD Coins   */}
      {/* ==================================================================== */}
      <MorphGroup active={roomTheme === 'tech_battlestation'}>
        {/* Dual Glowing RGB Corner Light Tubes */}
        {[
          { pos: [2.92, 0, -1.25] as [number, number, number], col: '#22d3ee' },
          { pos: [2.92, 0, 1.85] as [number, number, number], col: '#c084fc' },
        ].map((tube, idx) => (
          <group key={`rgb-tube-${idx}`} position={tube.pos}>
            {/* Weighted Matte-Black Floor Base */}
            <mesh position={[0, 0.02, 0]} castShadow>
              <cylinderGeometry args={[0.13, 0.14, 0.04, 20]} />
              <meshStandardMaterial color="#11151e" roughness={0.4} metalness={0.75} />
            </mesh>
            {/* Aluminum Back Channel */}
            <mesh position={[0.015, 0.96, 0]}>
              <boxGeometry args={[0.026, 1.84, 0.036]} />
              <meshStandardMaterial color="#181c26" roughness={0.38} metalness={0.8} />
            </mesh>
            {/* Luminous Neon Diffuser Tube */}
            <mesh position={[-0.008, 0.96, 0]}>
              <cylinderGeometry args={[0.018, 0.018, 1.82, 14]} />
              <meshStandardMaterial
                color={tube.col}
                emissive={tube.col}
                emissiveIntensity={2.2 * powerEmissiveMul}
                roughness={0.2}
              />
            </mesh>
          </group>
        ))}

        {/* Detailed Tempered-Glass Custom PC Tower at X = +2.25, Z = -1.65 */}
        <group position={[2.25, 0, -1.65]} rotation={[0, -0.35, 0]}>
          {/* Low Dark Walnut Floor Riser Stand */}
          <mesh position={[0, 0.03, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.34, 0.06, 0.58]} />
            <meshStandardMaterial map={walnutWood.map} roughness={0.46} />
          </mesh>

          {/* Mid-Tower Aluminum Chassis Frame */}
          <group position={[0, 0.35, 0]}>
            {/* Back/Top/Bottom/Right Matte Black Panels (Left face open for tempered glass!) */}
            <mesh position={[0.125, 0, 0]} castShadow>
              <boxGeometry args={[0.02, 0.56, 0.52]} />
              <meshStandardMaterial color="#12161f" roughness={0.42} metalness={0.7} />
            </mesh>
            <mesh position={[0, 0.275, 0]} castShadow>
              <boxGeometry args={[0.27, 0.02, 0.52]} />
              <meshStandardMaterial color="#151a24" roughness={0.4} metalness={0.72} />
            </mesh>
            <mesh position={[0, -0.275, 0]}>
              <boxGeometry args={[0.27, 0.02, 0.52]} />
              <meshStandardMaterial color="#12161f" roughness={0.45} metalness={0.7} />
            </mesh>
            <mesh position={[0, 0, -0.255]}>
              <boxGeometry args={[0.27, 0.56, 0.02]} />
              <meshStandardMaterial color="#12161f" roughness={0.45} metalness={0.7} />
            </mesh>
            {/* Front Mesh Intake Bezel */}
            <mesh position={[0, 0, 0.255]}>
              <boxGeometry args={[0.27, 0.56, 0.024]} />
              <meshStandardMaterial color="#181e2a" roughness={0.55} metalness={0.6} />
            </mesh>

            {/* Interior Motherboard + Glowing RAM Sticks + RTX GPU Shroud */}
            <mesh position={[0.095, 0.02, -0.02]}>
              <boxGeometry args={[0.015, 0.42, 0.36]} />
              <meshStandardMaterial color="#0d1118" roughness={0.5} metalness={0.4} />
            </mesh>
            {/* AIO CPU Liquid Cooler Block with Glowing Cyan Ring */}
            <mesh position={[0.055, 0.11, -0.03]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.048, 0.048, 0.045, 18]} />
              <meshStandardMaterial
                color="#111827"
                emissive="#22d3ee"
                emissiveIntensity={1.6 * powerEmissiveMul}
              />
            </mesh>
            {/* 4 Glowing RGB RAM Sticks */}
            {[0.04, 0.06, 0.08, 0.1].map((rz, i) => (
              <mesh key={`ram-${i}`} position={[0.06, 0.11, rz]}>
                <boxGeometry args={[0.022, 0.13, 0.008]} />
                <meshStandardMaterial
                  color={i % 2 === 0 ? '#22d3ee' : '#e879f9'}
                  emissive={i % 2 === 0 ? '#22d3ee' : '#e879f9'}
                  emissiveIntensity={1.8 * powerEmissiveMul}
                />
              </mesh>
            ))}
            {/* Chunky Dual-Slot RTX GPU with Glowing Magenta Side Strip */}
            <mesh position={[0.015, -0.04, -0.01]}>
              <boxGeometry args={[0.15, 0.056, 0.32]} />
              <meshStandardMaterial color="#1f2533" roughness={0.35} metalness={0.78} />
            </mesh>
            <mesh position={[-0.062, -0.04, -0.01]}>
              <boxGeometry args={[0.006, 0.014, 0.24]} />
              <meshStandardMaterial
                color="#e879f9"
                emissive="#e879f9"
                emissiveIntensity={2.1 * powerEmissiveMul}
              />
            </mesh>

            {/* 3 Visible Spinning Cyan / Magenta RGB Cooling Fans Inside */}
            {[
              { pos: [0, 0.14, 0.225] as [number, number, number], col: '#22d3ee' },
              { pos: [0, -0.02, 0.225] as [number, number, number], col: '#a855f7' },
              { pos: [0, -0.18, 0.225] as [number, number, number], col: '#22d3ee' },
            ].map((fan, idx) => (
              <group key={`pc-fan-${idx}`} position={fan.pos}>
                {/* Glowing RGB Fan Shroud Ring */}
                <mesh>
                  <torusGeometry args={[0.062, 0.007, 10, 24]} />
                  <meshStandardMaterial
                    color={fan.col}
                    emissive={fan.col}
                    emissiveIntensity={2.0 * powerEmissiveMul}
                  />
                </mesh>
                {/* Spinning Rotor Blades */}
                <group
                  ref={(el) => {
                    pcFanRefs.current[idx] = el;
                  }}
                >
                  {[0, 1, 2, 3, 4].map((b) => (
                    <mesh
                      key={`fblade-${b}`}
                      rotation={[0, 0, (b / 5) * Math.PI * 2]}
                    >
                      <boxGeometry args={[0.11, 0.018, 0.006]} />
                      <meshStandardMaterial
                        color="#cbd5e1"
                        emissive={fan.col}
                        emissiveIntensity={0.45 * powerEmissiveMul}
                        roughness={0.3}
                      />
                    </mesh>
                  ))}
                </group>
              </group>
            ))}

            {/* Smoked Tempered-Glass Side Panel facing -X (into room) */}
            <mesh position={[-0.132, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
              <planeGeometry args={[0.5, 0.54]} />
              <meshPhysicalMaterial
                color="#0f172a"
                transparent
                opacity={0.26}
                roughness={0.07}
                metalness={0.18}
                reflectivity={0.95}
                depthWrite={false}
              />
            </mesh>
          </group>
        </group>

        {/* Gently Rising Translucent Glowing Green USD Crystal Coins (X=+2.42, Z=+0.75) */}
        <group position={[2.42, 0, 0.75]}>
          {/* Sleek Holographic Currency Emitter Base Pad */}
          <mesh position={[0, 0.03, 0]} castShadow>
            <cylinderGeometry args={[0.24, 0.27, 0.06, 28]} />
            <meshStandardMaterial color="#111827" roughness={0.35} metalness={0.8} />
          </mesh>
          <mesh position={[0, 0.062, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.21, 0.01, 10, 32]} />
            <meshStandardMaterial
              color="#10b981"
              emissive="#10b981"
              emissiveIntensity={2.2 * powerEmissiveMul}
            />
          </mesh>
          {/* 7 Levitating Faceted Emerald USD Crystal Coins */}
          {[0, 1, 2, 3, 4, 5, 6].map((idx) => (
            <group
              key={`usd-coin-${idx}`}
              ref={(el) => {
                usdCoinRefs.current[idx] = el;
              }}
              position={[0, 0.25 + idx * 0.14, 0]}
            >
              {/* Translucent Octagonal Crystal Coin Disc */}
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.078, 0.078, 0.018, 8]} />
                <meshStandardMaterial
                  color="#34d399"
                  emissive="#10b981"
                  emissiveIntensity={1.65 * powerEmissiveMul}
                  transparent
                  opacity={0.82}
                  roughness={0.15}
                  metalness={0.35}
                />
              </mesh>
              {/* Gold Rim Bevel Ring */}
              <mesh>
                <torusGeometry args={[0.078, 0.008, 8, 8]} />
                <meshStandardMaterial
                  color="#fde047"
                  emissive="#facc15"
                  emissiveIntensity={0.9 * powerEmissiveMul}
                  metalness={0.88}
                  roughness={0.2}
                />
              </mesh>
            </group>
          ))}
        </group>
      </MorphGroup>

      {/* ==================================================================== */}
      {/* 4. EURO_STUDIO: Wall Radiator, Delivery Bag + Bike Wheel, Noodles,   */}
      {/*                 Holographic VISA Countdown Clock                     */}
      {/* ==================================================================== */}
      <MorphGroup active={roomTheme === 'euro_studio'}>
        {/* Ribbed White European Cast-Iron Wall Radiator under Window (X=-0.75, Y=0.45, Z=-2.68) */}
        <group position={[-0.75, 0.45, -2.68]} name="euro-wall-radiator">
          {/* Top & Bottom Horizontal Manifold Pipes */}
          <mesh position={[0, 0.22, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.022, 0.022, 1.38, 12]} />
            <meshStandardMaterial color="#e8edf2" roughness={0.28} metalness={0.25} />
          </mesh>
          <mesh position={[0, -0.22, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.022, 0.022, 1.38, 12]} />
            <meshStandardMaterial color="#e8edf2" roughness={0.28} metalness={0.25} />
          </mesh>
          {/* 13 Sculpted Vertical Cast-Iron Radiator Fins */}
          {Array.from({ length: 13 }, (_, i) => {
            const rx = -0.6 + i * 0.1;
            return (
              <mesh key={`rad-fin-${i}`} position={[rx, 0, 0]} castShadow receiveShadow>
                <boxGeometry args={[0.056, 0.54, 0.095]} />
                <meshStandardMaterial
                  color="#eff3f7"
                  roughness={0.26}
                  metalness={0.18}
                />
              </mesh>
            );
          })}
          {/* Brass & White Thermostatic Radiator Valve (TRV) on Right Side */}
          <mesh position={[0.74, 0.22, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.028, 0.024, 0.09, 12]} />
            <meshStandardMaterial color="#d4a444" roughness={0.24} metalness={0.86} />
          </mesh>
          <mesh position={[0.81, 0.22, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.032, 0.032, 0.075, 14]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.35} />
          </mesh>
        </group>

        {/* Orange/Yellow Thermal Delivery Backpack + Spoked Commuter Bike Wheel (X=+2.52, Z=+0.95) */}
        <group position={[2.52, 0, 0.95]}>
          {/* Bright Insulated Courier Cube Backpack */}
          <group position={[-0.08, 0.24, 0.06]} rotation={[0, -0.62, 0]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[0.4, 0.46, 0.36]} />
              <meshStandardMaterial color="#ff6b00" roughness={0.55} />
            </mesh>
            {/* Bright Yellow Thermal Top Lid Flap */}
            <mesh position={[0, 0.22, 0]} castShadow>
              <boxGeometry args={[0.415, 0.07, 0.375]} />
              <meshStandardMaterial color="#facc15" roughness={0.5} />
            </mesh>
            {/* Silver Night-Safety Reflective Bands */}
            <mesh position={[0, 0.02, 0.184]}>
              <boxGeometry args={[0.38, 0.055, 0.006]} />
              <meshStandardMaterial
                color="#e2e8f0"
                emissive="#cbd5e1"
                emissiveIntensity={0.25}
                roughness={0.22}
                metalness={0.85}
              />
            </mesh>
            <mesh position={[0.204, 0.02, 0]}>
              <boxGeometry args={[0.006, 0.055, 0.34]} />
              <meshStandardMaterial
                color="#e2e8f0"
                roughness={0.22}
                metalness={0.85}
              />
            </mesh>
            {/* Padded Black Shoulder Straps */}
            {[-0.1, 0.1].map((sx, i) => (
              <mesh key={`strap-${i}`} position={[sx, 0, -0.19]}>
                <boxGeometry args={[0.055, 0.36, 0.028]} />
                <meshStandardMaterial color="#181c24" roughness={0.82} />
              </mesh>
            ))}
          </group>

          {/* Detailed Spoked Commuter Bicycle Wheel Leaning Beside Bag */}
          <group position={[0.2, 0.36, -0.18]} rotation={[0.16, -0.32, 0.18]}>
            {/* Black Rubber Tire */}
            <mesh castShadow>
              <torusGeometry args={[0.34, 0.028, 12, 36]} />
              <meshStandardMaterial color="#171a21" roughness={0.86} />
            </mesh>
            {/* Brushed Aluminum Inner Rim */}
            <mesh>
              <torusGeometry args={[0.308, 0.014, 10, 36]} />
              <meshStandardMaterial color="#cbd5e1" roughness={0.25} metalness={0.9} />
            </mesh>
            {/* Chrome Center Axle Hub & Disc Brake Rotor */}
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.028, 0.028, 0.09, 14]} />
              <meshStandardMaterial color="#94a3b8" roughness={0.22} metalness={0.92} />
            </mesh>
            <mesh position={[0, 0, 0.028]}>
              <ringGeometry args={[0.032, 0.088, 18]} />
              <meshStandardMaterial
                color="#cbd5e1"
                roughness={0.25}
                metalness={0.9}
                side={THREE.DoubleSide}
              />
            </mesh>
            {/* 12 Crisp Metallic Radial Spokes */}
            {Array.from({ length: 12 }, (_, i) => (
              <mesh key={`spoke-${i}`} rotation={[0, 0, (i / 12) * Math.PI]}>
                <cylinderGeometry args={[0.0025, 0.0025, 0.61, 4]} />
                <meshStandardMaterial color="#e2e8f0" roughness={0.2} metalness={0.95} />
              </mesh>
            ))}
          </group>
        </group>

        {/* Stacked Instant-Noodle Carton & Cups at X = +2.48, Z = -0.95 */}
        <group position={[2.48, 0, -0.95]} rotation={[0, -0.45, 0]}>
          {/* Bulk Ramen Cardboard Box */}
          <mesh position={[0, 0.13, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.38, 0.26, 0.28]} />
            <meshStandardMaterial color="#c49a6c" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.13, 0.142]}>
            <planeGeometry args={[0.26, 0.11]} />
            <meshStandardMaterial color="#dc2626" roughness={0.65} />
          </mesh>
          {/* 3 Colorful Instant-Noodle Cups Stacked on Top */}
          {[
            [-0.08, 0.32, 0.02, '#ef4444'],
            [0.08, 0.32, -0.02, '#f97316'],
            [0.0, 0.44, 0.0, '#eab308'],
          ].map(([nx, ny, nz, col], i) => (
            <group key={`noodle-${i}`} position={[nx as number, ny as number, nz as number]}>
              <mesh castShadow>
                <cylinderGeometry args={[0.056, 0.042, 0.12, 16]} />
                <meshStandardMaterial color={col as string} roughness={0.55} />
              </mesh>
              <mesh position={[0, 0.062, 0]}>
                <cylinderGeometry args={[0.058, 0.058, 0.006, 16]} />
                <meshStandardMaterial color="#f8fafc" roughness={0.45} />
              </mesh>
            </group>
          ))}
        </group>

        {/* Hovering Holographic Red/Amber VISA COUNTDOWN CLOCK (X=+2.15, Y=2.05, Z=-0.45) */}
        <group ref={visaGroupRef} position={[2.15, 2.05, -0.45]} rotation={[0, -0.68, 0]}>
          {/* Projected Hologram Cone Beam using createHologramBeamMaterial('#f59e0b') */}
          <mesh position={[0, -0.42, 0]} material={assets.visaHoloMat}>
            <cylinderGeometry args={[0.42, 0.06, 0.62, 24, 1, true]} />
          </mesh>
          {/* Counter-Rotating Amber/Red Holographic Reticle Rings */}
          <mesh ref={visaRing1Ref}>
            <torusGeometry args={[0.44, 0.008, 8, 42]} />
            <meshStandardMaterial
              color="#f59e0b"
              emissive="#f59e0b"
              emissiveIntensity={2.0 * powerEmissiveMul}
            />
          </mesh>
          <mesh ref={visaRing2Ref}>
            <torusGeometry args={[0.36, 0.006, 8, 36]} />
            <meshStandardMaterial
              color="#ef4444"
              emissive="#ef4444"
              emissiveIntensity={2.2 * powerEmissiveMul}
            />
          </mesh>
          {/* Glowing Floating VISA Countdown HUD Panel */}
          <mesh>
            <planeGeometry args={[0.68, 0.34]} />
            <meshStandardMaterial
              map={assets.visaHudTex}
              emissiveMap={assets.visaHudTex}
              emissive="#f59e0b"
              emissiveIntensity={1.5 * powerEmissiveMul + 0.25}
              transparent
              opacity={0.92}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      </MorphGroup>

      {/* ==================================================================== */}
      {/* 5. CSS_FORTRESS: Dawn Newspaper Stacks, Brass Globe, Sand Hourglass  */}
      {/* ==================================================================== */}
      <MorphGroup active={roomTheme === 'css_fortress'}>
        {/* Towering Stacks of Dawn Newspapers Tied with Red Ribbon */}
        {[
          { pos: [2.38, 0, -0.85] as [number, number, number], tiers: 6 },
          { pos: [2.68, 0, 1.55] as [number, number, number], tiers: 4 },
        ].map((stack, sIdx) => (
          <group key={`dawn-stack-${sIdx}`} position={stack.pos}>
            {Array.from({ length: stack.tiers }, (_, tIdx) => (
              <group
                key={`bundle-${tIdx}`}
                position={[0, 0.05 + tIdx * 0.1, 0]}
                rotation={[0, ((tIdx * 1.3 + sIdx) % 3 - 1) * 0.09, 0]}
              >
                <mesh castShadow receiveShadow>
                  <boxGeometry args={[0.36, 0.092, 0.28]} />
                  <meshStandardMaterial
                    color="#e4dccb"
                    roughness={0.88}
                  />
                </mesh>
                {/* Authentic DAWN Masthead Front Page on Top Sheet */}
                <mesh position={[0, 0.047, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                  <planeGeometry args={[0.34, 0.26]} />
                  <meshStandardMaterial map={assets.dawnTex} roughness={0.85} />
                </mesh>
              </group>
            ))}
            {/* Crimson Cotton Ribbon Cross-Tying the Towering Stack */}
            <mesh position={[0, stack.tiers * 0.05, 0]}>
              <boxGeometry args={[0.372, stack.tiers * 0.1 + 0.008, 0.022]} />
              <meshStandardMaterial color="#b91c1c" roughness={0.62} />
            </mesh>
            <mesh position={[0, stack.tiers * 0.05, 0]}>
              <boxGeometry args={[0.022, stack.tiers * 0.1 + 0.008, 0.292]} />
              <meshStandardMaterial color="#b91c1c" roughness={0.62} />
            </mesh>
          </group>
        ))}

        {/* Gleaming Antique Brass World Globe on Turned Pedestal (X=+2.45, Z=+0.55) */}
        <group position={[2.45, 0, 0.55]}>
          {/* Turned Walnut & Brass Floor Pedestal */}
          <mesh position={[0, 0.04, 0]} castShadow>
            <cylinderGeometry args={[0.2, 0.24, 0.08, 24]} />
            <meshStandardMaterial map={walnutWood.map} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.42, 0]} castShadow>
            <cylinderGeometry args={[0.042, 0.068, 0.72, 18]} />
            <meshStandardMaterial map={walnutWood.map} roughness={0.42} />
          </mesh>
          <mesh position={[0, 0.78, 0]}>
            <cylinderGeometry args={[0.14, 0.075, 0.07, 24]} />
            <meshStandardMaterial color="#cfa03e" roughness={0.24} metalness={0.88} />
          </mesh>
          {/* Tilted Antique Brass Meridian Arc + Slowly Rotating Vintage Globe */}
          <group position={[0, 1.12, 0]} rotation={[0, -0.5, 0.41]}>
            <mesh>
              <torusGeometry args={[0.275, 0.012, 10, 36, Math.PI]} />
              <meshStandardMaterial color="#d8a846" roughness={0.2} metalness={0.92} />
            </mesh>
            {/* Polar Axis Rod */}
            <mesh>
              <cylinderGeometry args={[0.008, 0.008, 0.56, 8]} />
              <meshStandardMaterial color="#d8a846" roughness={0.2} metalness={0.92} />
            </mesh>
            {/* Vintage Cartography Globe Sphere */}
            <mesh ref={globeRef} castShadow>
              <sphereGeometry args={[0.24, 28, 20]} />
              <meshStandardMaterial
                map={assets.globeTex}
                roughness={0.36}
                metalness={0.12}
              />
            </mesh>
          </group>
        </group>

        {/* Glowing Glass Sand Hourglass on Side Pedestal (X=+2.35, Z=-1.55) */}
        <group position={[2.35, 0, -1.55]}>
          {/* Compact Walnut Side Pedestal */}
          <mesh position={[0, 0.34, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.17, 0.19, 0.68, 20]} />
            <meshStandardMaterial map={walnutWood.map} roughness={0.45} />
          </mesh>
          {/* Antique Brass Hourglass Assembly */}
          <group position={[0, 0.85, 0]}>
            <mesh position={[0, -0.155, 0]} castShadow>
              <cylinderGeometry args={[0.115, 0.125, 0.024, 24]} />
              <meshStandardMaterial color="#cfa03e" roughness={0.22} metalness={0.9} />
            </mesh>
            <mesh position={[0, 0.155, 0]} castShadow>
              <cylinderGeometry args={[0.125, 0.115, 0.024, 24]} />
              <meshStandardMaterial color="#cfa03e" roughness={0.22} metalness={0.9} />
            </mesh>
            {/* 3 Brass Frame Pillars */}
            {[0, 1, 2].map((i) => {
              const a = (i / 3) * Math.PI * 2;
              return (
                <mesh
                  key={`hg-col-${i}`}
                  position={[Math.cos(a) * 0.095, 0, Math.sin(a) * 0.095]}
                >
                  <cylinderGeometry args={[0.008, 0.008, 0.31, 8]} />
                  <meshStandardMaterial color="#d8a846" roughness={0.22} metalness={0.9} />
                </mesh>
              );
            })}
            {/* Lathe-Turned Clear Glass Bulbs */}
            <mesh geometry={assets.hourglassGlassGeo}>
              <meshPhysicalMaterial
                color="#fffbeb"
                transparent
                opacity={0.34}
                roughness={0.08}
                reflectivity={0.92}
                depthWrite={false}
              />
            </mesh>
            {/* Glowing Upper & Lower Golden Sand Cones */}
            <mesh position={[0, 0.055, 0]} rotation={[Math.PI, 0, 0]}>
              <coneGeometry args={[0.055, 0.085, 16]} />
              <meshStandardMaterial
                color="#fbbf24"
                emissive="#f59e0b"
                emissiveIntensity={0.85 * powerEmissiveMul}
              />
            </mesh>
            <mesh position={[0, -0.092, 0]}>
              <coneGeometry args={[0.062, 0.095, 16]} />
              <meshStandardMaterial
                color="#fbbf24"
                emissive="#f59e0b"
                emissiveIntensity={0.95 * powerEmissiveMul}
              />
            </mesh>
            {/* Falling Golden Sand Stream */}
            <mesh ref={sandStreamRef} position={[0, -0.025, 0]}>
              <cylinderGeometry args={[0.0035, 0.0035, 0.12, 6]} />
              <meshStandardMaterial
                color="#fde047"
                emissive="#fbbf24"
                emissiveIntensity={1.6 * powerEmissiveMul}
              />
            </mesh>
          </group>
        </group>
      </MorphGroup>

      {/* ==================================================================== */}
      {/* 6. COMMISSIONER_OFFICE: Mahogany Credenza, Pakistani Flag,           */}
      {/*                         Warm Brass Banker's Lamp                     */}
      {/* ==================================================================== */}
      <MorphGroup active={roomTheme === 'commissioner_office'}>
        {/* Rich Mahogany Executive Credenza Cabinet (X=+2.62, Z=+0.65) */}
        <group position={[2.62, 0, 0.65]}>
          {/* Plinth Base */}
          <mesh position={[0, 0.045, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.5, 0.09, 1.44]} />
            <meshStandardMaterial map={mahoganyWood.map} roughness={0.34} />
          </mesh>
          {/* Main Cabinet Body */}
          <mesh position={[0, 0.43, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.52, 0.72, 1.48]} />
            <meshStandardMaterial
              map={mahoganyWood.map}
              bumpMap={mahoganyWood.bumpMap}
              bumpScale={0.012}
              roughness={0.28}
              metalness={0.08}
            />
          </mesh>
          {/* Overhanging Polished Beveled Top Surface (Y = 0.82) */}
          <mesh position={[0, 0.805, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.58, 0.036, 1.56]} />
            <meshStandardMaterial
              map={mahoganyWood.map}
              roughness={0.22}
              metalness={0.12}
            />
          </mesh>
          {/* 3 Recessed Paneled Doors Facing -X + Antique Brass Handles */}
          {[-0.46, 0, 0.46].map((dz, i) => (
            <group key={`cred-door-${i}`} position={[-0.265, 0.43, dz]}>
              <mesh castShadow>
                <boxGeometry args={[0.018, 0.56, 0.4]} />
                <meshStandardMaterial
                  map={mahoganyWood.map}
                  color="#7c2f24"
                  roughness={0.28}
                />
              </mesh>
              {/* Gold Fillet Border + Brass Knob */}
              <mesh position={[-0.012, 0, 0.12]}>
                <sphereGeometry args={[0.016, 10, 10]} />
                <meshStandardMaterial
                  color="#dfb14b"
                  roughness={0.2}
                  metalness={0.92}
                />
              </mesh>
            </group>
          ))}
        </group>

        {/* Warm Brass Banker's Lamp Atop Mahogany Credenza (X=+2.58, Y=0.82, Z=+0.65) */}
        <group position={[2.58, 0.822, 0.65]} rotation={[0, -Math.PI / 2, 0]}>
          {/* Stepped Heavy Brass Base */}
          <mesh position={[0, 0.022, 0]} castShadow>
            <cylinderGeometry args={[0.095, 0.115, 0.044, 24]} />
            <meshStandardMaterial color="#d4a444" roughness={0.22} metalness={0.92} />
          </mesh>
          {/* Curved Brass Stem */}
          <mesh position={[0, 0.18, -0.02]} rotation={[0.14, 0, 0]}>
            <cylinderGeometry args={[0.014, 0.018, 0.3, 14]} />
            <meshStandardMaterial color="#d8a846" roughness={0.22} metalness={0.92} />
          </mesh>
          {/* Classic Glowing Emerald-Green Cased Glass Banker's Shade */}
          <mesh
            position={[0, 0.34, 0.02]}
            rotation={[0, 0, Math.PI / 2]}
            castShadow
          >
            <cylinderGeometry
              args={[0.088, 0.088, 0.28, 18, 1, false, -Math.PI * 0.65, Math.PI * 1.3]}
            />
            <meshStandardMaterial
              color="#059669"
              emissive="#10b981"
              emissiveIntensity={1.15 * powerEmissiveMul}
              roughness={0.18}
              metalness={0.08}
              side={THREE.DoubleSide}
            />
          </mesh>
          {/* Warm Bulb Glow Underneath Shade */}
          <mesh position={[0, 0.31, 0.02]}>
            <sphereGeometry args={[0.032, 12, 10]} />
            <meshStandardMaterial
              color="#fff6d6"
              emissive="#ffcf70"
              emissiveIntensity={2.2 * powerEmissiveMul}
            />
          </mesh>
          <pointLight
            position={[0, 0.24, 0.06]}
            color="#ffcf78"
            intensity={isLoadShedding ? 0.05 : 1.1}
            distance={3.4}
            decay={2}
          />
        </group>

        {/* Tall Pakistani Green-and-White Flag on Brass Floor Stand (X=+2.55, Z=-0.55) */}
        <group position={[2.55, 0, -0.55]}>
          {/* Weighted Tiered Brass Ceremonial Floor Base */}
          <mesh position={[0, 0.035, 0]} castShadow>
            <cylinderGeometry args={[0.18, 0.22, 0.07, 28]} />
            <meshStandardMaterial color="#cfa03e" roughness={0.24} metalness={0.9} />
          </mesh>
          <mesh position={[0, 0.095, 0]}>
            <cylinderGeometry args={[0.09, 0.14, 0.06, 24]} />
            <meshStandardMaterial color="#dfb14b" roughness={0.22} metalness={0.92} />
          </mesh>
          {/* Tall Polished Brass Flagpole */}
          <mesh position={[0, 1.18, 0]} castShadow>
            <cylinderGeometry args={[0.018, 0.022, 2.24, 16]} />
            <meshStandardMaterial color="#e0b24e" roughness={0.18} metalness={0.94} />
          </mesh>
          {/* Brass Crescent & Star Finial Atop Pole */}
          <mesh position={[0, 2.34, 0]}>
            <sphereGeometry args={[0.032, 14, 12]} />
            <meshStandardMaterial color="#f4d078" roughness={0.18} metalness={0.95} />
          </mesh>
          <mesh position={[0, 2.41, 0]}>
            <torusGeometry args={[0.052, 0.011, 10, 24, Math.PI * 1.45]} />
            <meshStandardMaterial color="#f4d078" roughness={0.18} metalness={0.95} />
          </mesh>
          {/* Draped Rippling Pakistani Flag Mesh */}
          <mesh
            ref={flagMeshRef}
            geometry={assets.flagGeo}
            position={[-0.22, 1.72, 0.18]}
            rotation={[0.08, -0.42, -0.14]}
            castShadow
          >
            <meshStandardMaterial
              map={assets.flagTex}
              roughness={0.76}
              metalness={0.04}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      </MorphGroup>

      {/* ==================================================================== */}
      {/* 7. STARTUP_LOFT: Neon Wall Bar, Espresso Cart, Podcast Mic/Ring,     */}
      {/*                  Levitating 3D Holographic Growing MRR Bar Chart     */}
      {/* ==================================================================== */}
      <MorphGroup active={roomTheme === 'startup_loft'}>
        {/* Glowing Cyan/Magenta Neon Wall Accent Bar (Back Wall above Whiteboard) */}
        <group position={[1.75, 2.75, -2.76]}>
          <mesh>
            <boxGeometry args={[1.42, 0.042, 0.028]} />
            <meshStandardMaterial color="#111622" roughness={0.4} metalness={0.75} />
          </mesh>
          <mesh position={[-0.34, 0, 0.022]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.015, 0.015, 0.68, 12]} />
            <meshStandardMaterial
              color="#22d3ee"
              emissive="#22d3ee"
              emissiveIntensity={2.5 * powerEmissiveMul}
            />
          </mesh>
          <mesh position={[0.34, 0, 0.022]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.015, 0.015, 0.68, 12]} />
            <meshStandardMaterial
              color="#e879f9"
              emissive="#e879f9"
              emissiveIntensity={2.5 * powerEmissiveMul}
            />
          </mesh>
        </group>

        {/* Sleek Stainless Espresso Machine on Rolling Bar Cart (X=+2.48, Z=+0.25) */}
        <group position={[2.48, 0, 0.25]} rotation={[0, -0.45, 0]}>
          {/* Industrial Black-Steel Rolling Bar Cart */}
          {[
            [-0.22, -0.32],
            [0.22, -0.32],
            [-0.22, 0.32],
            [0.22, 0.32],
          ].map(([cx, cz], i) => (
            <group key={`cart-leg-${i}`}>
              <mesh position={[cx, 0.4, cz]} castShadow>
                <cylinderGeometry args={[0.015, 0.015, 0.76, 10]} />
                <meshStandardMaterial color="#181d27" roughness={0.4} metalness={0.82} />
              </mesh>
              <mesh position={[cx, 0.026, cz]}>
                <cylinderGeometry args={[0.026, 0.026, 0.02, 12]} />
                <meshStandardMaterial color="#0f131a" roughness={0.6} />
              </mesh>
            </group>
          ))}
          {/* Lower & Upper Walnut Cart Shelves */}
          <mesh position={[0, 0.2, 0]} receiveShadow>
            <boxGeometry args={[0.48, 0.028, 0.68]} />
            <meshStandardMaterial map={walnutWood.map} roughness={0.46} />
          </mesh>
          <mesh position={[0, 0.77, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.5, 0.032, 0.72]} />
            <meshStandardMaterial map={walnutWood.map} roughness={0.4} />
          </mesh>
          {/* Artisan Coffee Bean Bag on Bottom Shelf */}
          <mesh position={[0, 0.32, 0.14]} castShadow>
            <boxGeometry args={[0.14, 0.21, 0.09]} />
            <meshStandardMaterial color="#3b261d" roughness={0.78} />
          </mesh>

          {/* Italian Brushed Stainless Espresso Machine (Y = 0.786+) */}
          <group position={[0.02, 0.786, -0.04]}>
            {/* Stainless Main Chassis */}
            <mesh position={[0.04, 0.19, 0]} castShadow>
              <boxGeometry args={[0.26, 0.38, 0.34]} />
              <meshStandardMaterial color="#e2e8f0" roughness={0.18} metalness={0.94} />
            </mesh>
            {/* Upper Overhanging Group Head Hood */}
            <mesh position={[-0.08, 0.31, 0]} castShadow>
              <boxGeometry args={[0.14, 0.12, 0.32]} />
              <meshStandardMaterial color="#cbd5e1" roughness={0.2} metalness={0.92} />
            </mesh>
            {/* Slotted Drip Tray Base */}
            <mesh position={[-0.08, 0.03, 0]}>
              <boxGeometry args={[0.15, 0.055, 0.32]} />
              <meshStandardMaterial color="#334155" roughness={0.35} metalness={0.82} />
            </mesh>
            {/* Dual Chrome Pressure Gauges */}
            {[-0.07, 0.07].map((gz, i) => (
              <mesh
                key={`gauge-${i}`}
                position={[-0.152, 0.315, gz]}
                rotation={[0, 0, Math.PI / 2]}
              >
                <cylinderGeometry args={[0.028, 0.028, 0.012, 16]} />
                <meshStandardMaterial color="#f8fafc" roughness={0.22} />
              </mesh>
            ))}
            {/* Protruding Portafilter with Walnut Handle */}
            <mesh position={[-0.1, 0.22, 0]}>
              <cylinderGeometry args={[0.038, 0.034, 0.038, 16]} />
              <meshStandardMaterial color="#94a3b8" roughness={0.2} metalness={0.95} />
            </mesh>
            <mesh position={[-0.19, 0.215, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.013, 0.016, 0.14, 12]} />
              <meshStandardMaterial map={walnutWood.map} roughness={0.4} />
            </mesh>
            {/* Ceramic Espresso Cup Sitting on Drip Tray */}
            <mesh position={[-0.1, 0.095, 0]} castShadow>
              <cylinderGeometry args={[0.03, 0.024, 0.068, 16]} />
              <meshStandardMaterial color="#faf6ee" roughness={0.22} />
            </mesh>
            {/* Warming Ceramic Cup on Top Rail */}
            <mesh position={[0.04, 0.415, 0.08]}>
              <cylinderGeometry args={[0.03, 0.024, 0.065, 16]} />
              <meshStandardMaterial color="#1e293b" roughness={0.28} />
            </mesh>
          </group>
        </group>

        {/* Podcast Boom Mic + Glowing Ring Light on Tripod (X=+2.50, Z=+1.55) */}
        <group position={[2.5, 0, 1.55]} rotation={[0, -0.85, 0]}>
          {/* 3-Legged Matte-Black Studio Tripod */}
          {[0, 1, 2].map((i) => {
            const a = (i / 3) * Math.PI * 2;
            return (
              <mesh
                key={`tri-leg-${i}`}
                position={[Math.cos(a) * 0.16, 0.24, Math.sin(a) * 0.16]}
                rotation={[Math.sin(a) * -0.45, 0, Math.cos(a) * 0.45]}
              >
                <cylinderGeometry args={[0.011, 0.009, 0.56, 8]} />
                <meshStandardMaterial color="#181c24" roughness={0.45} metalness={0.75} />
              </mesh>
            );
          })}
          {/* Center Telescoping Tripod Pole */}
          <mesh position={[0, 0.96, 0]} castShadow>
            <cylinderGeometry args={[0.014, 0.018, 1.12, 12]} />
            <meshStandardMaterial color="#1c212c" roughness={0.4} metalness={0.82} />
          </mesh>
          {/* Glowing Studio LED Ring Light */}
          <group position={[0, 1.72, 0]}>
            <mesh>
              <torusGeometry args={[0.22, 0.022, 14, 42]} />
              <meshStandardMaterial
                color="#ffffff"
                emissive="#e0f7ff"
                emissiveIntensity={2.3 * powerEmissiveMul}
                roughness={0.18}
              />
            </mesh>
            {/* Smartphone Clamp Mount in Ring Center */}
            <mesh position={[0, -0.02, 0]}>
              <boxGeometry args={[0.065, 0.12, 0.018]} />
              <meshStandardMaterial color="#0f172a" roughness={0.3} metalness={0.6} />
            </mesh>
          </group>
          {/* Articulated Scissor Boom Arm + Broadcast Condenser Microphone */}
          <group position={[0, 1.18, 0]}>
            <mesh position={[-0.18, 0.14, 0.08]} rotation={[0.2, 0, 0.85]}>
              <boxGeometry args={[0.022, 0.48, 0.022]} />
              <meshStandardMaterial color="#1f2532" roughness={0.45} metalness={0.75} />
            </mesh>
            <group position={[-0.36, 0.26, 0.14]} rotation={[0.25, 0.3, -0.35]}>
              {/* Broadcast Mic Capsule (Shure SM7B style) */}
              <mesh castShadow>
                <cylinderGeometry args={[0.034, 0.032, 0.18, 16]} />
                <meshStandardMaterial color="#11151e" roughness={0.55} metalness={0.45} />
              </mesh>
              {/* Foam Pop Filter Cap */}
              <mesh position={[0, 0.095, 0]}>
                <sphereGeometry args={[0.036, 14, 12]} />
                <meshStandardMaterial color="#1f242e" roughness={0.95} />
              </mesh>
              {/* Glowing Red "ON AIR" Indicator Ring */}
              <mesh position={[0, -0.04, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.035, 0.004, 8, 20]} />
                <meshStandardMaterial
                  color="#f43f5e"
                  emissive="#f43f5e"
                  emissiveIntensity={2.2 * powerEmissiveMul}
                />
              </mesh>
            </group>
          </group>
        </group>

        {/* Levitating 3D Holographic Growing MRR Bar Chart (X=+2.25, Y=1.65, Z=-0.95) */}
        <group position={[2.25, 0, -0.95]}>
          {/* Sleek Minimalist Acrylic-and-Aluminum Floor Emitter Pedestal */}
          <mesh position={[0, 0.56, 0]}>
            <cylinderGeometry args={[0.025, 0.035, 1.12, 12]} />
            <meshStandardMaterial color="#1e2432" roughness={0.35} metalness={0.85} />
          </mesh>
          <mesh position={[0, 0.025, 0]}>
            <cylinderGeometry args={[0.16, 0.18, 0.05, 24]} />
            <meshStandardMaterial color="#111622" roughness={0.35} metalness={0.85} />
          </mesh>
          <mesh position={[0, 1.14, 0]}>
            <cylinderGeometry args={[0.19, 0.16, 0.045, 24]} />
            <meshStandardMaterial color="#141a28" roughness={0.3} metalness={0.85} />
          </mesh>
        </group>

        {/* Floating Animated Hologram Bar Chart Cluster */}
        <group ref={mrrGroupRef} position={[2.25, 1.65, -0.95]} rotation={[0, -0.62, 0]}>
          {/* Holographic Projection Beam using createHologramBeamMaterial('#22d3ee') */}
          <mesh position={[0, -0.34, 0]} material={assets.mrrHoloMat}>
            <cylinderGeometry args={[0.42, 0.16, 0.4, 24, 1, true]} />
          </mesh>
          {/* Floating Base Grid Disc */}
          <mesh position={[0, -0.36, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.28, 0.36, 32]} />
            <meshStandardMaterial
              color={accentColor}
              emissive={accentColor}
              emissiveIntensity={1.6 * powerEmissiveMul}
              side={THREE.DoubleSide}
            />
          </mesh>
          {/* 6 Growing Translucent Neon 3D MRR Bars */}
          {[-0.25, -0.15, -0.05, 0.05, 0.15, 0.25].map((bx, i) => {
            const barColor = i >= 4 ? '#34d399' : '#22d3ee';
            return (
              <mesh
                key={`mrr-bar-${i}`}
                ref={(el) => {
                  mrrBarRefs.current[i] = el;
                }}
                position={[bx, -0.22, 0]}
                scale={[1, 0.25, 1]}
              >
                <boxGeometry args={[0.068, 1.0, 0.068]} />
                <meshStandardMaterial
                  color={barColor}
                  emissive={barColor}
                  emissiveIntensity={1.7 * powerEmissiveMul}
                  transparent
                  opacity={0.78}
                  roughness={0.18}
                />
              </mesh>
            );
          })}
          {/* Ascending Luminous Rocket Trend Arrow Shaft & Head */}
          <mesh position={[0, 0.18, 0.08]} rotation={[0, 0, -0.68]}>
            <cylinderGeometry args={[0.008, 0.008, 0.62, 8]} />
            <meshStandardMaterial
              color="#fde047"
              emissive="#facc15"
              emissiveIntensity={2.2 * powerEmissiveMul}
            />
          </mesh>
          <mesh position={[0.25, 0.39, 0.08]} rotation={[0, 0, -0.68]}>
            <coneGeometry args={[0.032, 0.08, 10]} />
            <meshStandardMaterial
              color="#fde047"
              emissive="#facc15"
              emissiveIntensity={2.4 * powerEmissiveMul}
            />
          </mesh>
        </group>
      </MorphGroup>
    </group>
  );
};

export default MorphingProps;
