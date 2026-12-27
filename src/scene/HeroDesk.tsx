import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { audioEngine } from '../audio/audioEngine';
import { getChaosLine } from '../audio/voiceScripts';
import { useMultiverseStore } from '../store/useMultiverseStore';
import type { CareerPathId, LaptopScreenMode, RoomTheme } from '../types/multiverse';
import { createChaiSteamMaterial } from './shaders';
import {
  getBookSpineTexture,
  getLaptopScreenTexture,
  getWoodTextures,
  type WoodTone,
} from './textures';

export interface HeroDeskProps {
  roomTheme: RoomTheme;
  laptopMode: LaptopScreenMode;
  age: number;
  incomeText: string;
  deskLampOn: boolean;
  isLoadShedding: boolean;
  yearProgress: number;
  activePath: CareerPathId | null;
  accentColor: string;
  chaiSips: number;
  interactive?: boolean;
}

interface BookSpec {
  title: string;
  bg: string;
  accent: string;
  width: number;
  height: number;
  depth: number;
  rotY: number;
  offsetX: number;
  offsetZ: number;
}

const BOOK_STACK_CATALOG: BookSpec[] = [
  {
    title: 'FSc Physics',
    bg: '#1b365d',
    accent: '#f6d365',
    width: 0.255,
    height: 0.04,
    depth: 0.185,
    rotY: 0.08,
    offsetX: 0,
    offsetZ: 0,
  },
  {
    title: 'CLRS Algorithms',
    bg: '#232734',
    accent: '#38bdf8',
    width: 0.245,
    height: 0.044,
    depth: 0.18,
    rotY: -0.05,
    offsetX: 0.008,
    offsetZ: -0.004,
  },
  {
    title: 'Zero to One',
    bg: '#0f4c5c',
    accent: '#f8fafc',
    width: 0.228,
    height: 0.032,
    depth: 0.165,
    rotY: 0.12,
    offsetX: -0.006,
    offsetZ: 0.005,
  },
  {
    title: 'IELTS 8.0',
    bg: '#7f1d1d',
    accent: '#fde68a',
    width: 0.232,
    height: 0.034,
    depth: 0.17,
    rotY: -0.09,
    offsetX: 0.004,
    offsetZ: -0.006,
  },
  {
    title: 'First Aid USMLE',
    bg: '#065f46',
    accent: '#fcd34d',
    width: 0.242,
    height: 0.042,
    depth: 0.176,
    rotY: 0.04,
    offsetX: -0.004,
    offsetZ: 0.003,
  },
  {
    title: 'Dawn Editorial',
    bg: '#3f2e21',
    accent: '#f59e0b',
    width: 0.226,
    height: 0.035,
    depth: 0.164,
    rotY: -0.14,
    offsetX: 0.006,
    offsetZ: 0.004,
  },
  {
    title: 'Robbins Pathology',
    bg: '#4c1d95',
    accent: '#f9a8d4',
    width: 0.238,
    height: 0.042,
    depth: 0.172,
    rotY: 0.07,
    offsetX: -0.005,
    offsetZ: -0.005,
  },
];

function createCurvedPanelGeometry(
  width: number,
  height: number,
  curveDepth: number,
  segments = 24
): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(width, height, segments, 1);
  const pos = geo.attributes.position;
  const halfW = width * 0.5;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const norm = x / halfW; // -1..+1
    pos.setZ(i, norm * norm * curveDepth);
  }
  geo.computeVertexNormals();
  return geo;
}

function createStickyNoteTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#fde047';
    ctx.fillRect(0, 0, 256, 256);

    // Subtle top adhesive strip shading
    const grad = ctx.createLinearGradient(0, 0, 0, 44);
    grad.addColorStop(0, 'rgba(180, 120, 10, 0.18)');
    grad.addColorStop(1, 'rgba(180, 120, 10, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 44);

    // Handwritten tasks
    ctx.fillStyle = '#1e293b';
    ctx.font = '700 26px "Comic Sans MS", cursive, sans-serif';
    ctx.fillText('2026 GOALS:', 20, 52);

    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(18, 62);
    ctx.lineTo(190, 60);
    ctx.stroke();

    ctx.fillStyle = '#334155';
    ctx.font = '600 21px "Comic Sans MS", cursive, sans-serif';
    ctx.fillText('• Fix sleep (lol)', 18, 102);
    ctx.fillText('• Drink chai', 18, 138);
    ctx.fillText('• Make $$$', 18, 174);
    ctx.fillText('• Beat Phuppo', 18, 210);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createPhoneScreenTexture(accentHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const bg = ctx.createLinearGradient(0, 0, 256, 512);
    bg.addColorStop(0, '#090d1b');
    bg.addColorStop(0.5, '#111936');
    bg.addColorStop(1, '#070a14');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 256, 512);

    // Subtle glowing wallpaper orb
    const orb = ctx.createRadialGradient(128, 180, 12, 128, 180, 125);
    orb.addColorStop(0, `${accentHex}88`);
    orb.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = orb;
    ctx.fillRect(0, 0, 256, 512);

    // Status bar & lockscreen clock
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '700 54px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('02:14', 128, 128);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 16px Inter, system-ui, sans-serif';
    ctx.fillText('FRI • LAHORE 31°C', 128, 158);

    // WhatsApp notification card 1
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.fillRect(18, 210, 220, 82);
    ctx.strokeStyle = 'rgba(34, 197, 94, 0.55)';
    ctx.lineWidth = 2;
    ctx.strokeRect(18, 210, 220, 82);
    ctx.fillStyle = '#4ade80';
    ctx.font = '700 15px Inter, system-ui, sans-serif';
    ctx.fillText('● Ammi (WhatsApp)', 30, 236);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '500 14px Inter, system-ui, sans-serif';
    ctx.fillText('So jao beta! Chai thandi', 30, 260);
    ctx.fillText('ho rahi hai...', 30, 279);

    // Notification card 2
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.fillRect(18, 308, 220, 74);
    ctx.strokeStyle = `${accentHex}88`;
    ctx.strokeRect(18, 308, 220, 74);
    ctx.fillStyle = accentHex;
    ctx.font = '700 15px Inter, system-ui, sans-serif';
    ctx.fillText('● Multiverse OS', 30, 334);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '500 14px Inter, system-ui, sans-serif';
    ctx.fillText('Timeline divergence +12%', 30, 358);

    // Bottom swipe bar
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.fillRect(88, 486, 80, 6);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// ============================================================================
// Subcomponent: Sculpted Mechanical 65% RGB Keyboard (Instanced Keycaps)
// ============================================================================

const MechanicalKeyboard: React.FC<{
  accentColor: string;
  isLoadShedding: boolean;
  interactive: boolean;
}> = ({ accentColor, isLoadShedding, interactive }) => {
  const keycapMeshRef = useRef<THREE.InstancedMesh>(null);
  const rgbStripMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const keyPulseRef = useRef(0);

  const keyLayout = useMemo(() => {
    const keys: Array<{
      x: number;
      z: number;
      w: number;
      color: string;
    }> = [];

    const rows = [
      { z: -0.048, count: 14, widths: Array(14).fill(1) },
      { z: -0.024, count: 14, widths: [1.35, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.35] },
      { z: 0.0, count: 13, widths: [1.65, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.05] },
      { z: 0.024, count: 12, widths: [2.1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.6, 1] },
      { z: 0.048, count: 8, widths: [1.25, 1.25, 1.25, 6.2, 1.15, 1.15, 1.15, 1.3] },
    ];

    const unit = 0.0235;
    rows.forEach((row, rIdx) => {
      const totalU = row.widths.reduce((a, b) => a + b, 0);
      let cursor = -(totalU * unit) / 2;
      row.widths.forEach((uWidth, kIdx) => {
        const w = uWidth * unit - 0.0028;
        const cx = cursor + (uWidth * unit) / 2;
        cursor += uWidth * unit;

        let color = '#1f2430';
        if (rIdx === 0 && kIdx === 0) color = '#ef4444'; // Esc keycap
        else if (rIdx === 2 && kIdx === row.widths.length - 1) color = accentColor; // Enter
        else if (rIdx === 4 && kIdx === 3) color = '#293040'; // Spacebar
        else if (kIdx === 0 || kIdx === row.widths.length - 1) color = '#161a24';

        keys.push({ x: cx, z: row.z, w, color });
      });
    });

    return keys;
  }, [accentColor]);

  const keycapGeo = useMemo(() => new THREE.BoxGeometry(1, 0.0095, 0.019), []);
  const keycapMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        roughness: 0.55,
        metalness: 0.08,
      }),
    []
  );

  useEffect(() => {
    return () => {
      keycapGeo.dispose();
      keycapMat.dispose();
    };
  }, [keycapGeo, keycapMat]);

  useEffect(() => {
    const mesh = keycapMeshRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    const tmpColor = new THREE.Color();

    keyLayout.forEach((k, i) => {
      dummy.position.set(k.x, 0.0165, k.z);
      dummy.scale.set(k.w, 1, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      tmpColor.set(k.color);
      mesh.setColorAt(i, tmpColor);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [keyLayout]);

  const coiledCableGeo = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    // Smooth coiled aviator segment + sweep to rear grommet
    for (let i = 0; i <= 40; i++) {
      const t = i / 40;
      const x = -0.15 + t * 0.14;
      const y = 0.008 + Math.sin(t * Math.PI * 16) * 0.0055;
      const z = -0.095 + Math.cos(t * Math.PI * 16) * 0.0055;
      pts.push(new THREE.Vector3(x, y, z));
    }
    pts.push(new THREE.Vector3(0.02, 0.006, -0.18));
    pts.push(new THREE.Vector3(0.06, 0.006, -0.44));
    pts.push(new THREE.Vector3(0.06, -0.01, -0.58));
    const curve = new THREE.CatmullRomCurve3(pts);
    return new THREE.TubeGeometry(curve, 64, 0.0032, 8, false);
  }, []);

  useEffect(() => {
    return () => {
      coiledCableGeo.dispose();
    };
  }, [coiledCableGeo]);

  const rgbColor = useMemo(() => new THREE.Color(), []);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    keyPulseRef.current = Math.max(0, keyPulseRef.current - delta * 4);
    if (rgbStripMatRef.current) {
      if (isLoadShedding) {
        rgbStripMatRef.current.emissiveIntensity = 0.12;
      } else {
        const hue = (t * 0.09) % 1;
        rgbColor.setHSL(hue, 0.85, 0.58);
        rgbStripMatRef.current.emissive.copy(rgbColor);
        rgbStripMatRef.current.emissiveIntensity = 1.45 + keyPulseRef.current * 1.4;
      }
    }
  });

  const handleKeyClick = (e: ThreeEvent<MouseEvent>) => {
    if (!interactive) return;
    e.stopPropagation();
    audioEngine.unlock();
    audioEngine.playSfx('key_clack');
    keyPulseRef.current = 1;
  };

  return (
    <group position={[-0.07, 0.005, 0.24]} rotation={[0.065, 0.02, 0]} onClick={handleKeyClick}>
      {/* CNC Anodized Aluminum Chassis */}
      <mesh position={[0, 0.008, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.376, 0.014, 0.142]} />
        <meshStandardMaterial color="#151821" roughness={0.32} metalness={0.78} />
      </mesh>

      {/* Recessed Backplate Glowing Diffuser */}
      <mesh position={[0, 0.014, 0]}>
        <boxGeometry args={[0.354, 0.004, 0.122]} />
        <meshStandardMaterial
          ref={rgbStripMatRef}
          color="#0d1017"
          emissive={accentColor}
          emissiveIntensity={1.45}
          roughness={0.4}
        />
      </mesh>

      {/* Perimeter RGB Underglow Rail */}
      <mesh position={[0, 0.002, 0]}>
        <boxGeometry args={[0.382, 0.0038, 0.148]} />
        <meshStandardMaterial
          color="#1e293b"
          emissive={accentColor}
          emissiveIntensity={isLoadShedding ? 0.1 : 1.35}
          toneMapped={false}
        />
      </mesh>

      {/* Staggered Sculpted Instanced Keycaps */}
      <instancedMesh
        ref={keycapMeshRef}
        args={[keycapGeo, keycapMat, keyLayout.length]}
        castShadow
        receiveShadow
      />

      {/* Coiled Aviator Cable */}
      <mesh geometry={coiledCableGeo} castShadow>
        <meshStandardMaterial color="#272c3a" roughness={0.62} metalness={0.2} />
      </mesh>
    </group>
  );
};

// ============================================================================
// Subcomponent: Clickable Steaming Chai Cup + Coaster + Extra Grind Mugs
// ============================================================================

const SteamingChaiStation: React.FC<{
  chaiSips: number;
  extraMugsCount: number;
  interactive: boolean;
}> = ({ chaiSips, extraMugsCount, interactive }) => {
  const cupGroupRef = useRef<THREE.Group>(null);
  const bounceRef = useRef(0);
  const [hovered, setHovered] = useState(false);

  const sipChai = useMultiverseStore((s) => s.sipChai);
  const setActiveSubtitle = useMultiverseStore((s) => s.setActiveSubtitle);

  const cupGeo = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.032, 0.0),
      new THREE.Vector2(0.036, 0.008),
      new THREE.Vector2(0.045, 0.044),
      new THREE.Vector2(0.047, 0.078),
      new THREE.Vector2(0.049, 0.095),
      new THREE.Vector2(0.044, 0.096),
      new THREE.Vector2(0.041, 0.076),
      new THREE.Vector2(0.037, 0.015),
      new THREE.Vector2(0.0, 0.014),
    ];
    return new THREE.LatheGeometry(pts, 28);
  }, []);

  const handleGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.044, 0.078, 0),
      new THREE.Vector3(0.072, 0.074, 0),
      new THREE.Vector3(0.075, 0.048, 0),
      new THREE.Vector3(0.066, 0.025, 0),
      new THREE.Vector3(0.039, 0.022, 0),
    ]);
    return new THREE.TubeGeometry(curve, 18, 0.0055, 10, false);
  }, []);

  const steamMat = useMemo(() => createChaiSteamMaterial(), []);

  useEffect(() => {
    return () => {
      cupGeo.dispose();
      handleGeo.dispose();
      steamMat.dispose();
    };
  }, [cupGeo, handleGeo, steamMat]);

  useEffect(() => {
    if (hovered && interactive) {
      document.body.style.cursor = 'pointer';
      return () => {
        document.body.style.cursor = 'auto';
      };
    }
    return undefined;
  }, [hovered, interactive]);

  useFrame(({ clock }, delta) => {
    steamMat.uniforms.uTime.value = clock.getElapsedTime();

    if (bounceRef.current > 0) {
      bounceRef.current = Math.max(0, bounceRef.current - delta * 1.9);
    }

    if (cupGroupRef.current) {
      const b = bounceRef.current;
      const lift = Math.sin(b * Math.PI) * 0.085;
      const tilt = Math.sin(b * Math.PI * 2) * 0.24 * b;
      const hoverLift = hovered && interactive ? 0.01 : 0;
      cupGroupRef.current.position.y = THREE.MathUtils.lerp(
        cupGroupRef.current.position.y,
        0.009 + lift + hoverLift,
        Math.min(1, delta * 14)
      );
      cupGroupRef.current.rotation.z = tilt;
    }
  });

  const handleChaiClick = (e: ThreeEvent<MouseEvent>) => {
    if (!interactive) return;
    e.stopPropagation();
    audioEngine.unlock();
    bounceRef.current = 1.0;
    audioEngine.playSfx('chai');
    sipChai();
    const cue = getChaosLine('chaiSip', chaiSips);
    audioEngine.speak(cue.text, cue.persona, (sub) => setActiveSubtitle(sub));
  };

  return (
    <group position={[0.83, 0, 0.22]}>
      {/* Turned Wooden Coaster */}
      <mesh position={[0, 0.0045, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.072, 0.075, 0.009, 28]} />
        <meshStandardMaterial color="#5c3a21" roughness={0.58} metalness={0.05} />
      </mesh>
      <mesh position={[0, 0.0092, 0]} receiveShadow>
        <ringGeometry args={[0.056, 0.066, 28]} />
        <meshStandardMaterial color="#c9974c" roughness={0.35} metalness={0.6} side={THREE.DoubleSide} />
      </mesh>

      {/* Main Clickable Chai Cup */}
      <group
        ref={cupGroupRef}
        position={[0, 0.009, 0]}
        rotation={[0, -0.55, 0]}
        onClick={handleChaiClick}
        onPointerOver={(e) => {
          if (!interactive) return;
          e.stopPropagation();
          setHovered(true);
          audioEngine.playSfx('hover');
        }}
        onPointerOut={() => setHovered(false)}
      >
        {/* Lathe Ceramic Glazed Cup */}
        <mesh geometry={cupGeo} castShadow receiveShadow>
          <meshStandardMaterial
            color={hovered ? '#f8efe0' : '#efe3ce'}
            roughness={0.28}
            metalness={0.04}
          />
        </mesh>

        {/* Indigo & Gold Pakistani Decorative Rim Band */}
        <mesh position={[0, 0.068, 0]}>
          <cylinderGeometry args={[0.0472, 0.0462, 0.015, 28, 1, true]} />
          <meshStandardMaterial color="#1e3a5f" roughness={0.34} metalness={0.18} />
        </mesh>
        <mesh position={[0, 0.077, 0]}>
          <cylinderGeometry args={[0.0477, 0.0474, 0.0032, 28, 1, true]} />
          <meshStandardMaterial color="#d4a348" roughness={0.25} metalness={0.78} />
        </mesh>

        {/* Sculpted Ceramic Handle */}
        <mesh geometry={handleGeo} castShadow>
          <meshStandardMaterial color="#eadbc3" roughness={0.28} metalness={0.05} />
        </mesh>

        {/* Glossy Doodh Patti Milk-Tea Meniscus */}
        <mesh position={[0, 0.079, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.0415, 24]} />
          <meshStandardMaterial
            color="#b96d36"
            emissive="#4a2108"
            emissiveIntensity={0.25}
            roughness={0.08}
            metalness={0.08}
          />
        </mesh>

        {/* Tiny Floating Elaichi (Cardamom) Pod */}
        <mesh position={[0.012, 0.0805, -0.008]} rotation={[0.2, 0.8, 0.1]}>
          <capsuleGeometry args={[0.0022, 0.005, 4, 6]} />
          <meshStandardMaterial color="#587a3d" roughness={0.65} />
        </mesh>

        {/* Crossed Volumetric GLSL Chai Steam Ribbons */}
        <mesh position={[0, 0.215, 0]} material={steamMat} renderOrder={4}>
          <planeGeometry args={[0.14, 0.26, 4, 10]} />
        </mesh>
        <mesh position={[0, 0.215, 0]} rotation={[0, Math.PI / 2, 0]} material={steamMat} renderOrder={4}>
          <planeGeometry args={[0.14, 0.26, 4, 10]} />
        </mesh>
      </group>

      {/* Extra Accumulated Empty Grind Mugs (Hospital / CSS / High-Grind Years) */}
      {extraMugsCount >= 1 && (
        <group position={[0.21, 0, -0.08]} rotation={[0, 1.35, 0]} scale={[0.92, 0.92, 0.92]}>
          <mesh geometry={cupGeo} castShadow receiveShadow>
            <meshStandardMaterial color="#273142" roughness={0.35} metalness={0.12} />
          </mesh>
          <mesh geometry={handleGeo} castShadow>
            <meshStandardMaterial color="#273142" roughness={0.35} metalness={0.12} />
          </mesh>
          {/* Dried chai stain ring at bottom */}
          <mesh position={[0, 0.018, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.035, 20]} />
            <meshStandardMaterial color="#5c351c" roughness={0.7} />
          </mesh>
          {/* Leftover stainless teaspoon leaning inside */}
          <mesh position={[-0.01, 0.068, 0]} rotation={[0, 0, 0.36]} castShadow>
            <cylinderGeometry args={[0.0022, 0.0018, 0.115, 8]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.2} metalness={0.9} />
          </mesh>
        </group>
      )}

      {extraMugsCount >= 2 && (
        <group position={[0.15, 0, 0.12]} rotation={[0, -2.1, 0]} scale={[0.88, 0.88, 0.88]}>
          {/* Takeaway Quetta-style paper coffee/chai cup */}
          <mesh position={[0, 0.052, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.04, 0.029, 0.104, 20]} />
            <meshStandardMaterial color="#d9c6a5" roughness={0.78} />
          </mesh>
          {/* Corrugated dark sleeve */}
          <mesh position={[0, 0.05, 0]}>
            <cylinderGeometry args={[0.0385, 0.0345, 0.042, 20]} />
            <meshStandardMaterial color="#3c2618" roughness={0.85} />
          </mesh>
          {/* Snapped lid */}
          <mesh position={[0, 0.106, 0]} castShadow>
            <cylinderGeometry args={[0.043, 0.042, 0.012, 20]} />
            <meshStandardMaterial color="#171923" roughness={0.45} />
          </mesh>
        </group>
      )}
    </group>
  );
};

// ============================================================================
// Subcomponent: Clickable Articulated Brass Desk Lamp
// ============================================================================

const ArticulatedBrassLamp: React.FC<{
  deskLampOn: boolean;
  isLoadShedding: boolean;
  interactive: boolean;
}> = ({ deskLampOn, isLoadShedding, interactive }) => {
  const [hovered, setHovered] = useState(false);
  const toggleDeskLamp = useMultiverseStore((s) => s.toggleDeskLamp);
  const lightRef = useRef<THREE.PointLight>(null);

  const isLit = deskLampOn && !isLoadShedding;

  useEffect(() => {
    if (hovered && interactive) {
      document.body.style.cursor = 'pointer';
      return () => {
        document.body.style.cursor = 'auto';
      };
    }
    return undefined;
  }, [hovered, interactive]);

  const shadeGeo = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.024, 0.125),
      new THREE.Vector2(0.035, 0.115),
      new THREE.Vector2(0.052, 0.088),
      new THREE.Vector2(0.095, 0.012),
      new THREE.Vector2(0.102, 0.0),
      new THREE.Vector2(0.096, 0.0),
      new THREE.Vector2(0.048, 0.084),
      new THREE.Vector2(0.022, 0.118),
    ];
    return new THREE.LatheGeometry(pts, 28);
  }, []);

  useEffect(() => {
    return () => {
      shadeGeo.dispose();
    };
  }, [shadeGeo]);

  useFrame((_, delta) => {
    if (lightRef.current) {
      const target = isLit ? 3.2 : 0;
      lightRef.current.intensity = THREE.MathUtils.lerp(
        lightRef.current.intensity,
        target,
        Math.min(1, delta * 10)
      );
    }
  });

  const handleLampClick = (e: ThreeEvent<MouseEvent>) => {
    if (!interactive) return;
    e.stopPropagation();
    audioEngine.unlock();
    audioEngine.playSfx('click');
    toggleDeskLamp();
  };

  const brassColor = hovered ? '#e9c372' : '#cf9f48';

  return (
    <group
      position={[-0.97, 0, -0.24]}
      rotation={[0, 0.62, 0]}
      onClick={handleLampClick}
      onPointerOver={(e) => {
        if (!interactive) return;
        e.stopPropagation();
        setHovered(true);
        audioEngine.playSfx('hover');
      }}
      onPointerOut={() => setHovered(false)}
    >
      {/* Weighted Circular Stepped Base */}
      <mesh position={[0, 0.012, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.098, 0.106, 0.024, 32]} />
        <meshStandardMaterial color="#191c24" roughness={0.38} metalness={0.68} />
      </mesh>
      <mesh position={[0, 0.027, 0]} castShadow>
        <cylinderGeometry args={[0.072, 0.094, 0.008, 32]} />
        <meshStandardMaterial color={brassColor} roughness={0.24} metalness={0.88} />
      </mesh>

      {/* Tactile Toggle Switch Button on Base */}
      <mesh position={[0.062, 0.031, 0]} rotation={[0, 0, isLit ? -0.22 : 0.22]}>
        <cylinderGeometry args={[0.007, 0.008, 0.012, 12]} />
        <meshStandardMaterial
          color={isLit ? '#fbbf24' : '#64748b'}
          emissive={isLit ? '#f59e0b' : '#000000'}
          emissiveIntensity={isLit ? 0.6 : 0}
          roughness={0.3}
          metalness={0.7}
        />
      </mesh>

      {/* Base Pivot Turret */}
      <mesh position={[-0.02, 0.05, 0]} castShadow>
        <cylinderGeometry args={[0.02, 0.024, 0.044, 18]} />
        <meshStandardMaterial color={brassColor} roughness={0.22} metalness={0.88} />
      </mesh>

      {/* Dual Lower Angled Brass Arms */}
      <group position={[-0.02, 0.062, 0]} rotation={[0, 0, 0.34]}>
        <mesh position={[0, 0.145, 0.012]} castShadow>
          <cylinderGeometry args={[0.0065, 0.0075, 0.29, 12]} />
          <meshStandardMaterial color={brassColor} roughness={0.22} metalness={0.9} />
        </mesh>
        <mesh position={[0, 0.145, -0.012]} castShadow>
          <cylinderGeometry args={[0.0065, 0.0075, 0.29, 12]} />
          <meshStandardMaterial color={brassColor} roughness={0.22} metalness={0.9} />
        </mesh>

        {/* Machined Elbow Tension Joint */}
        <group position={[0, 0.29, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.018, 0.018, 0.044, 16]} />
            <meshStandardMaterial color="#1f232e" roughness={0.35} metalness={0.72} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.011, 0.011, 0.052, 16]} />
            <meshStandardMaterial color={brassColor} roughness={0.22} metalness={0.9} />
          </mesh>

          {/* Upper Forward Articulated Arm */}
          <group rotation={[0, 0, -1.28]}>
            <mesh position={[0, 0.155, 0]} castShadow>
              <cylinderGeometry args={[0.007, 0.0085, 0.31, 12]} />
              <meshStandardMaterial color={brassColor} roughness={0.22} metalness={0.9} />
            </mesh>

            {/* Swivel Lamp Head & Cone Shade (aims down & slightly over desktop) */}
            <group position={[0, 0.31, 0]} rotation={[0, 0, 1.22]}>
              {/* Shade Cap Vent */}
              <mesh position={[0, 0.032, 0]} castShadow>
                <cylinderGeometry args={[0.026, 0.03, 0.044, 20]} />
                <meshStandardMaterial color={brassColor} roughness={0.24} metalness={0.9} />
              </mesh>

              {/* Spun Cone Shade */}
              <mesh geometry={shadeGeo} position={[0, -0.095, 0]} castShadow>
                <meshStandardMaterial
                  color="#181c24"
                  roughness={0.34}
                  metalness={0.62}
                  side={THREE.DoubleSide}
                />
              </mesh>

              {/* Brass Rim Trim */}
              <mesh position={[0, -0.094, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.099, 0.0038, 10, 32]} />
                <meshStandardMaterial color={brassColor} roughness={0.2} metalness={0.92} />
              </mesh>

              {/* Glowing Warm Tungsten Bulb */}
              <mesh position={[0, -0.048, 0]}>
                <sphereGeometry args={[0.029, 18, 18]} />
                <meshStandardMaterial
                  color={isLit ? '#fff7e0' : '#94a3b8'}
                  emissive="#ffbd59"
                  emissiveIntensity={isLit ? 2.8 : 0.0}
                  roughness={0.18}
                  toneMapped={false}
                />
              </mesh>

              {/* Real Warm Point Light Pooling Across Desk */}
              <pointLight
                ref={lightRef}
                position={[0, -0.14, 0]}
                color="#ffbe6b"
                intensity={isLit ? 3.2 : 0}
                distance={4.2}
                decay={2}
              />
            </group>
          </group>
        </group>
      </group>
    </group>
  );
};

// ============================================================================
// Subcomponent: Stacked Named Hardcover Books
// ============================================================================

const StackedBooks: React.FC<{ count: number }> = ({ count }) => {
  const books = useMemo(() => BOOK_STACK_CATALOG.slice(0, Math.max(4, Math.min(7, count))), [count]);

  const spineTextures = useMemo(
    () => books.map((b) => getBookSpineTexture(b.title, b.bg, b.accent)),
    [books]
  );

  const stackedY = useMemo(() => {
    const positions: number[] = [];
    let acc = 0;
    for (const b of books) {
      positions.push(acc + b.height * 0.5);
      acc += b.height + 0.001;
    }
    return positions;
  }, [books]);

  const topY =
    stackedY.length > 0 ? stackedY[stackedY.length - 1] + books[books.length - 1].height * 0.5 : 0.14;

  return (
    <group position={[-0.93, 0, 0.23]} rotation={[0, 0.34, 0]}>
      {books.map((book, idx) => (
        <group
          key={book.title}
          position={[book.offsetX, stackedY[idx], book.offsetZ]}
          rotation={[0, book.rotY, 0]}
        >
          {/* Top & Bottom Hardcover Boards */}
          <mesh position={[0, book.height * 0.5 - 0.0022, 0]} castShadow receiveShadow>
            <boxGeometry args={[book.width, 0.0044, book.depth]} />
            <meshStandardMaterial color={book.bg} roughness={0.62} metalness={0.08} />
          </mesh>
          <mesh position={[0, -book.height * 0.5 + 0.0022, 0]} castShadow receiveShadow>
            <boxGeometry args={[book.width, 0.0044, book.depth]} />
            <meshStandardMaterial color={book.bg} roughness={0.62} metalness={0.08} />
          </mesh>

          {/* Cream Paper Page Block (slightly recessed from boards) */}
          <mesh position={[0.002, 0, -0.004]} castShadow receiveShadow>
            <boxGeometry args={[book.width - 0.012, book.height - 0.009, book.depth - 0.01]} />
            <meshStandardMaterial color="#f2e9d4" roughness={0.86} metalness={0.0} />
          </mesh>

          {/* Readable Outward-Facing Spine (+Z face) */}
          <mesh position={[0, 0, book.depth * 0.5 - 0.002]} castShadow>
            <boxGeometry args={[book.width, book.height, 0.005]} />
            <meshStandardMaterial color={book.bg} roughness={0.55} />
          </mesh>
          <mesh position={[0, 0, book.depth * 0.5 + 0.0008]} rotation={[0, 0, -Math.PI / 2]}>
            <planeGeometry args={[book.height - 0.002, book.width - 0.004]} />
            <meshStandardMaterial map={spineTextures[idx]} roughness={0.52} metalness={0.14} />
          </mesh>
        </group>
      ))}

      {/* Satin Gold Bookmark Ribbon Peeking from Top Book */}
      <mesh position={[0.04, topY - 0.016, 0.105]} rotation={[0.42, 0.12, 0]}>
        <boxGeometry args={[0.014, 0.002, 0.055]} />
        <meshStandardMaterial color="#d4a348" roughness={0.35} metalness={0.45} />
      </mesh>
    </group>
  );
};

// ============================================================================
// Subcomponent: Morphing Study Chair (Classic / Ergonomic Mesh / Executive)
// ============================================================================

const MorphingStudyChair: React.FC<{
  roomTheme: RoomTheme;
  accentColor: string;
  isLoadShedding: boolean;
}> = ({ roomTheme, accentColor, isLoadShedding }) => {
  const chairRef = useRef<THREE.Group>(null);
  const style =
    roomTheme === 'tech_battlestation' || roomTheme === 'startup_loft'
      ? 'ergonomic'
      : roomTheme === 'commissioner_office'
        ? 'executive'
        : 'classic';

  const spokeAngles = [0, 1, 2, 3, 4].map((i) => (i / 5) * Math.PI * 2);

  useFrame(({ clock }) => {
    if (chairRef.current) {
      // Ultra-subtle ambient breathing swivel so room feels alive
      chairRef.current.rotation.y = Math.PI + 0.16 + Math.sin(clock.getElapsedTime() * 0.35) * 0.015;
    }
  });

  const baseMetalColor = style === 'executive' ? '#c89c49' : '#181c24';
  const baseMetalRough = style === 'executive' ? 0.24 : 0.38;
  const seatColor =
    style === 'executive' ? '#4e1919' : style === 'ergonomic' ? '#171a22' : '#2d4059';

  return (
    <group ref={chairRef} position={[0, 0, 1.02]} rotation={[0, Math.PI + 0.16, 0]}>
      {/* 5-Spoke Wheeled Base (All Styles) */}
      <group position={[0, 0.055, 0]}>
        <mesh position={[0, 0.02, 0]} castShadow>
          <cylinderGeometry args={[0.036, 0.044, 0.06, 18]} />
          <meshStandardMaterial color={baseMetalColor} roughness={baseMetalRough} metalness={0.82} />
        </mesh>

        {spokeAngles.map((ang, i) => (
          <group key={i} rotation={[0, ang, 0]}>
            <mesh position={[0, 0.008, 0.145]} rotation={[0.12, 0, 0]} castShadow>
              <boxGeometry args={[0.028, 0.022, 0.29]} />
              <meshStandardMaterial
                color={baseMetalColor}
                roughness={baseMetalRough}
                metalness={0.82}
              />
            </mesh>
            {/* Caster Fork & Dual Wheel */}
            <mesh position={[0, -0.026, 0.272]} rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.028, 0.028, 0.034, 14]} />
              <meshStandardMaterial color="#12141a" roughness={0.62} metalness={0.2} />
            </mesh>
          </group>
        ))}

        {/* Pneumatic Gas-Lift Cylinder */}
        <mesh position={[0, 0.21, 0]} castShadow>
          <cylinderGeometry args={[0.026, 0.028, 0.34, 16]} />
          <meshStandardMaterial color="#1f2430" roughness={0.28} metalness={0.85} />
        </mesh>
      </group>

      {/* Seat Pan & Sculpted Cushion */}
      <group position={[0, 0.45, 0]}>
        {/* Under-seat mechanism box */}
        <mesh position={[0, -0.03, -0.02]} castShadow>
          <boxGeometry args={[0.18, 0.05, 0.2]} />
          <meshStandardMaterial color="#14171f" roughness={0.45} metalness={0.7} />
        </mesh>

        {/* Main Sculpted Seat Cushion */}
        <mesh position={[0, 0.015, 0.01]} castShadow receiveShadow>
          <boxGeometry args={[0.49, 0.072, 0.47]} />
          <meshStandardMaterial
            color={seatColor}
            roughness={style === 'executive' ? 0.38 : 0.78}
            metalness={style === 'executive' ? 0.12 : 0.02}
          />
        </mesh>
        {/* Front Waterfall Cushion Bolster */}
        <mesh position={[0, 0.014, 0.245]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.036, 0.036, 0.49, 16]} />
          <meshStandardMaterial
            color={seatColor}
            roughness={style === 'executive' ? 0.38 : 0.78}
          />
        </mesh>

        {/* Armrests */}
        {[-0.275, 0.275].map((sideX, idx) => (
          <group key={idx} position={[sideX, 0.12, -0.02]}>
            {/* Vertical Support Stem */}
            <mesh position={[0, -0.055, 0]} castShadow>
              <boxGeometry args={[0.028, 0.17, 0.04]} />
              <meshStandardMaterial
                color={style === 'classic' ? '#5c3a21' : baseMetalColor}
                roughness={0.35}
                metalness={style === 'classic' ? 0.1 : 0.8}
              />
            </mesh>
            {/* Top Arm Pad */}
            <mesh position={[0, 0.035, 0.03]} castShadow>
              <boxGeometry args={[0.056, 0.026, 0.27]} />
              <meshStandardMaterial
                color={
                  style === 'executive' ? '#4a1b14' : style === 'classic' ? '#633c22' : '#1b1f29'
                }
                roughness={0.46}
              />
            </mesh>
          </group>
        ))}

        {/* STYLE 1: Classic Pakistani Study Chair Backrest */}
        {style === 'classic' && (
          <group position={[0, 0.29, -0.23]} rotation={[-0.12, 0, 0]}>
            {/* Curved Bentwood Spine Uprights */}
            {[-0.17, 0.17].map((x, i) => (
              <mesh key={i} position={[x, -0.04, 0]} castShadow>
                <boxGeometry args={[0.034, 0.48, 0.032]} />
                <meshStandardMaterial color="#653d24" roughness={0.44} metalness={0.08} />
              </mesh>
            ))}
            {/* Top Walnut Crown Rail */}
            <mesh position={[0, 0.2, 0.01]} castShadow>
              <boxGeometry args={[0.45, 0.052, 0.036]} />
              <meshStandardMaterial color="#653d24" roughness={0.42} metalness={0.08} />
            </mesh>
            {/* Padded Fabric Back Cushion */}
            <mesh position={[0, 0.02, 0.022]} castShadow receiveShadow>
              <boxGeometry args={[0.42, 0.32, 0.045]} />
              <meshStandardMaterial color="#2d4059" roughness={0.82} />
            </mesh>
          </group>
        )}

        {/* STYLE 2: Sleek Black & Cyan Ergonomic Mesh Chair */}
        {style === 'ergonomic' && (
          <group position={[0, 0.34, -0.24]} rotation={[-0.14, 0, 0]}>
            {/* Spine Exo-Frame */}
            <mesh position={[0, -0.14, -0.025]} castShadow>
              <boxGeometry args={[0.08, 0.42, 0.035]} />
              <meshStandardMaterial color="#161922" roughness={0.32} metalness={0.78} />
            </mesh>
            {/* Outer Contoured Polymer Rim */}
            <mesh position={[-0.22, 0.04, 0]} castShadow>
              <boxGeometry args={[0.035, 0.56, 0.038]} />
              <meshStandardMaterial color="#181d27" roughness={0.38} metalness={0.5} />
            </mesh>
            <mesh position={[0.22, 0.04, 0]} castShadow>
              <boxGeometry args={[0.035, 0.56, 0.038]} />
              <meshStandardMaterial color="#181d27" roughness={0.38} metalness={0.5} />
            </mesh>
            {/* Breathable Dark Mesh Back Panel */}
            <mesh position={[0, 0.04, 0.008]} castShadow>
              <boxGeometry args={[0.41, 0.52, 0.018]} />
              <meshStandardMaterial color="#11151e" roughness={0.86} metalness={0.12} />
            </mesh>
            {/* Luminous Cyan/Accent Lumbar Support Bar */}
            <mesh position={[0, -0.09, 0.022]}>
              <boxGeometry args={[0.37, 0.065, 0.026]} />
              <meshStandardMaterial
                color="#1c2331"
                emissive={accentColor}
                emissiveIntensity={isLoadShedding ? 0.1 : 1.1}
                roughness={0.3}
              />
            </mesh>
            {/* Side Accent Trim Piping */}
            {[-0.205, 0.205].map((x, i) => (
              <mesh key={i} position={[x, 0.06, 0.022]}>
                <boxGeometry args={[0.008, 0.42, 0.008]} />
                <meshStandardMaterial
                  color={accentColor}
                  emissive={accentColor}
                  emissiveIntensity={isLoadShedding ? 0.1 : 1.35}
                  toneMapped={false}
                />
              </mesh>
            ))}
            {/* Adjustable Ergonomic Headrest */}
            <mesh position={[0, 0.36, -0.005]} castShadow>
              <boxGeometry args={[0.06, 0.1, 0.024]} />
              <meshStandardMaterial color="#161922" roughness={0.35} metalness={0.75} />
            </mesh>
            <mesh position={[0, 0.42, 0.015]} castShadow>
              <boxGeometry args={[0.28, 0.12, 0.055]} />
              <meshStandardMaterial color="#181c26" roughness={0.68} />
            </mesh>
          </group>
        )}

        {/* STYLE 3: Tufted Leather Executive Commissioner Throne */}
        {style === 'executive' && (
          <group position={[0, 0.36, -0.23]} rotation={[-0.1, 0, 0]}>
            {/* Mahogany Outer Wood Frame */}
            <mesh position={[0, 0.05, -0.02]} castShadow>
              <boxGeometry args={[0.54, 0.66, 0.036]} />
              <meshStandardMaterial color="#4a1912" roughness={0.32} metalness={0.14} />
            </mesh>
            {/* Deep Oxblood Leather Cushion */}
            <mesh position={[0, 0.05, 0.016]} castShadow receiveShadow>
              <boxGeometry args={[0.48, 0.6, 0.068]} />
              <meshStandardMaterial color="#581a1a" roughness={0.36} metalness={0.14} />
            </mesh>
            {/* Brass Tufting Buttons Grid */}
            {[-0.12, 0, 0.12].map((bx) =>
              [-0.12, 0.04, 0.2].map((by) => (
                <mesh key={`${bx}-${by}`} position={[bx, by, 0.052]}>
                  <sphereGeometry args={[0.009, 10, 10]} />
                  <meshStandardMaterial color="#d4a348" roughness={0.22} metalness={0.9} />
                </mesh>
              ))
            )}
            {/* Brass Executive Crest Plaque at Top */}
            <mesh position={[0, 0.39, 0.005]} castShadow>
              <boxGeometry args={[0.38, 0.045, 0.045]} />
              <meshStandardMaterial color="#cf9f48" roughness={0.22} metalness={0.88} />
            </mesh>
          </group>
        )}
      </group>
    </group>
  );
};

// ============================================================================
// Main Component: HeroDesk
// ============================================================================

export const HeroDesk: React.FC<HeroDeskProps> = ({
  roomTheme,
  laptopMode,
  age,
  incomeText,
  deskLampOn,
  isLoadShedding,
  yearProgress,
  activePath,
  accentColor,
  chaiSips,
  interactive = true,
}) => {
  const isBattlestation = roomTheme === 'tech_battlestation' || roomTheme === 'startup_loft';

  const woodTone: WoodTone =
    roomTheme === 'euro_studio'
      ? 'oak'
      : roomTheme === 'commissioner_office'
        ? 'mahogany'
        : 'walnut';

  const woodTextures = useMemo(() => getWoodTextures(woodTone), [woodTone]);

  const roundedAge = Math.round(age);
  const mainScreenTex = useMemo(
    () => getLaptopScreenTexture(laptopMode, roundedAge, incomeText),
    [laptopMode, roundedAge, incomeText]
  );

  const secondaryMode: LaptopScreenMode =
    laptopMode === 'mrr_rocket' ? 'code_ide' : 'mrr_rocket';
  const secondaryScreenTex = useMemo(
    () => getLaptopScreenTexture(secondaryMode, roundedAge, incomeText),
    [secondaryMode, roundedAge, incomeText]
  );

  const stickyNoteTex = useMemo(() => createStickyNoteTexture(), []);
  const phoneScreenTex = useMemo(() => createPhoneScreenTexture(accentColor), [accentColor]);

  useEffect(() => {
    return () => {
      stickyNoteTex.dispose();
    };
  }, [stickyNoteTex]);

  useEffect(() => {
    return () => {
      phoneScreenTex.dispose();
    };
  }, [phoneScreenTex]);

  const penCupGeo = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.036, 0.0),
      new THREE.Vector2(0.041, 0.015),
      new THREE.Vector2(0.044, 0.098),
      new THREE.Vector2(0.042, 0.104),
      new THREE.Vector2(0.036, 0.104),
      new THREE.Vector2(0.034, 0.014),
      new THREE.Vector2(0.0, 0.014),
    ];
    return new THREE.LatheGeometry(pts, 24);
  }, []);

  const curvedBezelGeo = useMemo(() => createCurvedPanelGeometry(0.94, 0.37, 0.072, 28), []);
  const curvedScreenGeo = useMemo(() => createCurvedPanelGeometry(0.90, 0.34, 0.068, 28), []);

  useEffect(() => {
    return () => {
      penCupGeo.dispose();
      curvedBezelGeo.dispose();
      curvedScreenGeo.dispose();
    };
  }, [penCupGeo, curvedBezelGeo, curvedScreenGeo]);

  // Smoothly animated refs for battlestation reveal, laptop docking, & vibrating smartphone
  const battlestationRef = useRef<THREE.Group>(null);
  const laptopRigRef = useRef<THREE.Group>(null);
  const laptopStandRef = useRef<THREE.Mesh>(null);
  const phoneRef = useRef<THREE.Group>(null);
  const phoneScreenMatRef = useRef<THREE.MeshStandardMaterial>(null);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    const damp = Math.min(1, delta * 5.5);

    // Dual Curved Ultrawide Monitor smooth morph-in
    if (battlestationRef.current) {
      const targetScale = isBattlestation ? 1 : 0.0001;
      const next = THREE.MathUtils.lerp(battlestationRef.current.scale.y, targetScale, damp);
      battlestationRef.current.scale.set(next, next, next);
      battlestationRef.current.visible = next > 0.012;
    }

    // Laptop gracefully shifts onto side silver stand when Dual Monitors deploy
    if (laptopRigRef.current) {
      const targetX = isBattlestation ? -0.54 : -0.02;
      const targetY = isBattlestation ? 0.052 : 0.0;
      const targetZ = isBattlestation ? -0.14 : -0.17;
      const targetRotY = isBattlestation ? 0.34 : 0.0;

      laptopRigRef.current.position.x = THREE.MathUtils.lerp(
        laptopRigRef.current.position.x,
        targetX,
        damp
      );
      laptopRigRef.current.position.y = THREE.MathUtils.lerp(
        laptopRigRef.current.position.y,
        targetY,
        damp
      );
      laptopRigRef.current.position.z = THREE.MathUtils.lerp(
        laptopRigRef.current.position.z,
        targetZ,
        damp
      );
      laptopRigRef.current.rotation.y = THREE.MathUtils.lerp(
        laptopRigRef.current.rotation.y,
        targetRotY,
        damp
      );
    }

    if (laptopStandRef.current) {
      const s = THREE.MathUtils.lerp(
        laptopStandRef.current.scale.y,
        isBattlestation ? 1 : 0.001,
        damp
      );
      laptopStandRef.current.scale.set(s, s, s);
      laptopStandRef.current.visible = s > 0.02;
    }

    // Periodic gentle smartphone buzz every ~8.5 seconds for 0.48s
    if (phoneRef.current && phoneScreenMatRef.current) {
      const cycle = t % 8.5;
      const isBuzzing = cycle > 7.6 && cycle < 8.15;
      if (isBuzzing) {
        phoneRef.current.position.x = 0.57 + Math.sin(t * 78) * 0.0022;
        phoneRef.current.position.z = 0.28 + Math.cos(t * 92) * 0.0018;
        phoneScreenMatRef.current.emissiveIntensity = 1.35;
      } else {
        phoneRef.current.position.x = THREE.MathUtils.lerp(phoneRef.current.position.x, 0.57, damp * 2);
        phoneRef.current.position.z = THREE.MathUtils.lerp(phoneRef.current.position.z, 0.28, damp * 2);
        phoneScreenMatRef.current.emissiveIntensity = isLoadShedding ? 0.65 : 0.42;
      }
    }
  });

  const bookCount =
    activePath === 'mbbs' || activePath === 'css' || roomTheme === 'hospital_grind' || roomTheme === 'css_fortress'
      ? 7
      : Math.min(6, 4 + Math.floor(yearProgress / 4));

  const extraMugsCount =
    roomTheme === 'hospital_grind' || roomTheme === 'css_fortress'
      ? 2
      : yearProgress >= 4.5 || chaiSips >= 2
        ? 1
        : 0;

  const screenEmissive = isLoadShedding ? 0.85 : 1.08;

  return (
    <group position={[0.35, 0, -2.18]}>
      {/* ================================================================ */}
      {/* 1. BESPOKE WALNUT / MORPHING STUDY DESK STRUCTURE                */}
      {/* ================================================================ */}
      <group>
        {/* Main Thick Slab (Top surface EXACTLY at Y = 0.88) */}
        <mesh position={[0, 0.852, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.45, 0.056, 1.02]} />
          <meshStandardMaterial
            map={woodTextures.map}
            bumpMap={woodTextures.bumpMap}
            bumpScale={0.015}
            roughnessMap={woodTextures.roughnessMap}
            roughness={0.52}
            metalness={0.06}
          />
        </mesh>

        {/* Subtle Lower Beveled Shadow Apron */}
        <mesh position={[0, 0.816, 0]} castShadow>
          <boxGeometry args={[2.39, 0.016, 0.96]} />
          <meshStandardMaterial color="#1b1817" roughness={0.62} metalness={0.28} />
        </mesh>

        {/* Brass Inlay Front Edge Accent Line (Subtle Craftsmanship) */}
        <mesh position={[0, 0.852, 0.511]}>
          <boxGeometry args={[2.41, 0.005, 0.003]} />
          <meshStandardMaterial color="#c99a49" roughness={0.26} metalness={0.85} />
        </mesh>

        {/* Cable Management Grommet at Back-Center */}
        <mesh position={[0.04, 0.8808, -0.43]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.022, 0.032, 24]} />
          <meshStandardMaterial color="#1f232c" roughness={0.35} metalness={0.75} />
        </mesh>
        <mesh position={[0.04, 0.8804, -0.43]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.022, 20]} />
          <meshStandardMaterial color="#090b10" roughness={0.9} />
        </mesh>

        {/* Left Tapered Matte-Black Steel Legs + Brushed Brass Foot Caps */}
        {[
          [-1.12, -0.41],
          [-1.12, 0.41],
        ].map(([lx, lz], i) => (
          <group key={i} position={[lx, 0, lz]}>
            <mesh position={[0, 0.445, 0]} castShadow>
              <cylinderGeometry args={[0.022, 0.016, 0.74, 16]} />
              <meshStandardMaterial color="#161921" roughness={0.38} metalness={0.82} />
            </mesh>
            {/* Brass Foot Cap cleanly resting at Y = 0.0 */}
            <mesh position={[0, 0.042, 0]} castShadow>
              <cylinderGeometry args={[0.0165, 0.0145, 0.084, 16]} />
              <meshStandardMaterial color="#cf9f48" roughness={0.22} metalness={0.9} />
            </mesh>
          </group>
        ))}

        {/* Left Side Steel Stretcher Bar & Rear Modesty Rail */}
        <mesh position={[-1.12, 0.22, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.01, 0.01, 0.82, 12]} />
          <meshStandardMaterial color="#161921" roughness={0.4} metalness={0.8} />
        </mesh>
        <mesh position={[-0.28, 0.72, -0.42]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.014, 0.014, 1.68, 12]} />
          <meshStandardMaterial color="#161921" roughness={0.42} metalness={0.78} />
        </mesh>

        {/* Right-Side 3-Drawer Walnut Pedestal Cabinet */}
        <group position={[0.88, 0, -0.02]}>
          {/* Cabinet Carcass */}
          <mesh position={[0, 0.452, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.58, 0.72, 0.86]} />
            <meshStandardMaterial
              map={woodTextures.map}
              bumpMap={woodTextures.bumpMap}
              bumpScale={0.012}
              roughness={0.56}
            />
          </mesh>

          {/* 3 Recessed Drawer Fronts with Brushed Brass Bar Pulls */}
          {[0.67, 0.45, 0.23].map((dy, idx) => (
            <group key={idx} position={[0, dy, 0.436]}>
              <mesh castShadow receiveShadow>
                <boxGeometry args={[0.53, 0.195, 0.018]} />
                <meshStandardMaterial
                  map={woodTextures.map}
                  roughness={0.48}
                  metalness={0.05}
                />
              </mesh>
              {/* Brass Pull Bar */}
              <mesh position={[0, 0.015, 0.024]} castShadow>
                <boxGeometry args={[0.16, 0.012, 0.012]} />
                <meshStandardMaterial color="#d4a348" roughness={0.22} metalness={0.9} />
              </mesh>
              {/* Handle Posts */}
              {[-0.062, 0.062].map((px, pi) => (
                <mesh key={pi} position={[px, 0.015, 0.013]}>
                  <boxGeometry args={[0.01, 0.01, 0.018]} />
                  <meshStandardMaterial color="#b58634" roughness={0.26} metalness={0.88} />
                </mesh>
              ))}
            </group>
          ))}

          {/* 4 Pedestal Brass Plinth Feet Resting Flush at Y = 0.0 */}
          {[
            [-0.24, -0.37],
            [0.24, -0.37],
            [-0.24, 0.37],
            [0.24, 0.37],
          ].map(([fx, fz], fi) => (
            <mesh key={fi} position={[fx, 0.046, fz]} castShadow>
              <cylinderGeometry args={[0.017, 0.014, 0.092, 14]} />
              <meshStandardMaterial color="#cf9f48" roughness={0.24} metalness={0.9} />
            </mesh>
          ))}
        </group>

        {/* Subtle Glowing Under-Desk & Rear LED Bias Strip (Battlestation / Startup) */}
        {isBattlestation && (
          <group>
            <mesh position={[0, 0.822, -0.506]}>
              <boxGeometry args={[2.32, 0.012, 0.01]} />
              <meshStandardMaterial
                color={accentColor}
                emissive={accentColor}
                emissiveIntensity={isLoadShedding ? 0.05 : 2.1}
                toneMapped={false}
              />
            </mesh>
            <mesh position={[-0.3, 0.808, 0.44]}>
              <boxGeometry args={[1.55, 0.008, 0.008]} />
              <meshStandardMaterial
                color={accentColor}
                emissive={accentColor}
                emissiveIntensity={isLoadShedding ? 0.04 : 1.45}
                toneMapped={false}
              />
            </mesh>
            {!isLoadShedding && (
              <pointLight
                position={[0, 0.92, -0.58]}
                color={accentColor}
                intensity={1.35}
                distance={2.6}
                decay={2}
              />
            )}
          </group>
        )}
      </group>

      {/* ================================================================ */}
      {/* 2. MICRO-DETAILED DESKTOP WORKSPACE (Y = 0.88 EXACT SURFACE)     */}
      {/* ================================================================ */}
      <group position={[0, 0.88, 0]}>
        {/* Extended Stitched Charcoal Desk Mat */}
        <group position={[0.02, 0.0025, 0.22]}>
          <mesh receiveShadow>
            <boxGeometry args={[0.94, 0.005, 0.42]} />
            <meshStandardMaterial color="#14171f" roughness={0.88} metalness={0.04} />
          </mesh>
          {/* Fine Stitched Edge Trim */}
          <mesh position={[0, 0.0028, 0.208]}>
            <boxGeometry args={[0.936, 0.0012, 0.003]} />
            <meshStandardMaterial
              color={isBattlestation ? accentColor : '#475569'}
              emissive={isBattlestation && !isLoadShedding ? accentColor : '#000000'}
              emissiveIntensity={0.6}
            />
          </mesh>
          <mesh position={[0, 0.0028, -0.208]}>
            <boxGeometry args={[0.936, 0.0012, 0.003]} />
            <meshStandardMaterial
              color={isBattlestation ? accentColor : '#475569'}
              emissive={isBattlestation && !isLoadShedding ? accentColor : '#000000'}
              emissiveIntensity={0.6}
            />
          </mesh>
        </group>

        {/* Mechanical RGB 65% Keyboard */}
        <MechanicalKeyboard
          accentColor={accentColor}
          isLoadShedding={isLoadShedding}
          interactive={interactive}
        />

        {/* Ergonomic Wireless Mouse */}
        <group position={[0.31, 0.005, 0.25]} rotation={[0, -0.06, 0]}>
          {/* Flat Glide Base */}
          <mesh position={[0, 0.006, 0]} castShadow>
            <boxGeometry args={[0.062, 0.012, 0.106]} />
            <meshStandardMaterial color="#11141c" roughness={0.45} metalness={0.2} />
          </mesh>
          {/* Sculpted Contoured Top Shell */}
          <mesh position={[0, 0.015, 0.004]} scale={[1, 0.56, 1.72]} castShadow>
            <sphereGeometry args={[0.032, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
            <meshStandardMaterial color="#1e2330" roughness={0.34} metalness={0.28} />
          </mesh>
          {/* Recessed Metallic Scroll Wheel */}
          <mesh position={[0, 0.029, -0.025]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.007, 0.007, 0.008, 14]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.24} metalness={0.85} />
          </mesh>
          {/* Subtle Accent DPI LED */}
          <mesh position={[0, 0.032, -0.005]}>
            <boxGeometry args={[0.004, 0.002, 0.012]} />
            <meshStandardMaterial
              color={accentColor}
              emissive={accentColor}
              emissiveIntensity={isLoadShedding ? 0.1 : 1.5}
              toneMapped={false}
            />
          </mesh>
        </group>

        {/* Sleek Silver Laptop Wedge Stand (appears smoothly in Battlestation mode) */}
        <mesh
          ref={laptopStandRef}
          position={[-0.54, 0.026, -0.14]}
          rotation={[0, 0.34, 0]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[0.34, 0.052, 0.24]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.28} metalness={0.86} />
        </mesh>

        {/* Brushed-Aluminum Open Laptop */}
        <group ref={laptopRigRef} position={[-0.02, 0, -0.17]}>
          {/* Unibody Aluminum Base Chassis */}
          <mesh position={[0, 0.0075, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.45, 0.014, 0.305]} />
            <meshStandardMaterial color="#b4bcc8" roughness={0.28} metalness={0.84} />
          </mesh>
          {/* Recessed Dark Keyboard Well */}
          <mesh position={[0, 0.015, -0.026]}>
            <boxGeometry args={[0.385, 0.002, 0.145]} />
            <meshStandardMaterial color="#141821" roughness={0.62} />
          </mesh>
          {/* Backlit Keycap Strips Inside Laptop Deck */}
          {[-0.078, -0.052, -0.026, 0.0, 0.026].map((kz, ki) => (
            <mesh key={ki} position={[0, 0.0168, kz]}>
              <boxGeometry args={[0.365, 0.0022, 0.017]} />
              <meshStandardMaterial
                color="#1c212c"
                emissive={accentColor}
                emissiveIntensity={isLoadShedding ? 0.12 : 0.25}
                roughness={0.5}
              />
            </mesh>
          ))}
          {/* Precision Glass Trackpad */}
          <mesh position={[0, 0.0152, 0.092]}>
            <boxGeometry args={[0.138, 0.0014, 0.082]} />
            <meshStandardMaterial color="#9aa4b2" roughness={0.22} metalness={0.65} />
          </mesh>
          {/* Cylindrical Hinge */}
          <mesh position={[0, 0.017, -0.148]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.0075, 0.0075, 0.34, 14]} />
            <meshStandardMaterial color="#1f2430" roughness={0.35} metalness={0.78} />
          </mesh>

          {/* Hinged Thin-Bezel Display Lid */}
          <group position={[0, 0.017, -0.148]} rotation={[-0.22, 0, 0]}>
            {/* Aluminum Back Shell */}
            <mesh position={[0, 0.145, -0.004]} castShadow>
              <boxGeometry args={[0.45, 0.29, 0.007]} />
              <meshStandardMaterial color="#b4bcc8" roughness={0.26} metalness={0.86} />
            </mesh>
            {/* Subtle Glowing Emblem on Lid Back */}
            <mesh position={[0, 0.148, -0.0082]} rotation={[0, Math.PI, 0]}>
              <circleGeometry args={[0.018, 20]} />
              <meshStandardMaterial
                color="#ffffff"
                emissive={accentColor}
                emissiveIntensity={0.65}
              />
            </mesh>
            {/* Front Dark Glass Bezel */}
            <mesh position={[0, 0.145, 0.0005]}>
              <boxGeometry args={[0.442, 0.282, 0.002]} />
              <meshStandardMaterial color="#07090e" roughness={0.14} metalness={0.2} />
            </mesh>
            {/* Live Glowing OLED Screen Plane */}
            <mesh position={[0, 0.148, 0.0022]}>
              <planeGeometry args={[0.422, 0.258]} />
              <meshStandardMaterial
                map={mainScreenTex}
                emissiveMap={mainScreenTex}
                emissive="#ffffff"
                emissiveIntensity={screenEmissive}
                roughness={0.18}
                metalness={0.05}
              />
            </mesh>
            {/* Tiny Green Webcam Active Dot */}
            <mesh position={[0, 0.281, 0.0024]}>
              <circleGeometry args={[0.0024, 10]} />
              <meshStandardMaterial color="#4ade80" emissive="#22c55e" emissiveIntensity={1.6} />
            </mesh>

            {/* Handwritten Sticky Note Stuck to Top-Right Bezel Corner */}
            <mesh position={[0.205, 0.255, 0.0048]} rotation={[0.04, -0.08, -0.11]}>
              <planeGeometry args={[0.068, 0.068]} />
              <meshStandardMaterial map={stickyNoteTex} roughness={0.85} side={THREE.DoubleSide} />
            </mesh>
          </group>
        </group>

        {/* ============================================================== */}
        {/* DUAL CURVED ULTRAWIDE MONITOR BATTLESTATION (Tech / Startup)   */}
        {/* ============================================================== */}
        <group ref={battlestationRef} position={[0.04, 0, -0.34]}>
          {/* Heavy-Duty Articulated C-Clamp & Vertical Steel Pole */}
          <mesh position={[0, 0.014, -0.14]} castShadow>
            <boxGeometry args={[0.11, 0.028, 0.095]} />
            <meshStandardMaterial color="#141820" roughness={0.34} metalness={0.82} />
          </mesh>
          <mesh position={[0, 0.25, -0.13]} castShadow>
            <cylinderGeometry args={[0.019, 0.021, 0.48, 16]} />
            <meshStandardMaterial color="#1a1f2b" roughness={0.32} metalness={0.85} />
          </mesh>
          {/* Articulated Gas-Spring Monitor Arms */}
          <mesh position={[0, 0.41, -0.07]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.013, 0.013, 0.14, 12]} />
            <meshStandardMaterial color="#1f2532" roughness={0.34} metalness={0.82} />
          </mesh>
          <mesh position={[0.32, 0.39, -0.04]} rotation={[0, 0.35, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.011, 0.011, 0.62, 12]} />
            <meshStandardMaterial color="#1f2532" roughness={0.34} metalness={0.82} />
          </mesh>

          {/* Main Seamless Curved Ultrawide Monitor */}
          <group position={[0, 0.415, 0.01]}>
            {/* Curved Rear Metallic Shell */}
            <mesh geometry={curvedBezelGeo} position={[0, 0, -0.012]} castShadow>
              <meshStandardMaterial
                color="#141923"
                roughness={0.34}
                metalness={0.68}
                side={THREE.DoubleSide}
              />
            </mesh>
            {/* Curved Front Glossy Dark Bezel */}
            <mesh geometry={curvedBezelGeo} position={[0, 0, 0.0]} castShadow>
              <meshStandardMaterial
                color="#090c12"
                roughness={0.18}
                metalness={0.35}
                side={THREE.DoubleSide}
              />
            </mesh>
            {/* VESA Mount Spine Hub */}
            <mesh position={[0, 0, -0.022]} castShadow>
              <boxGeometry args={[0.14, 0.14, 0.024]} />
              <meshStandardMaterial color="#1a202c" roughness={0.36} metalness={0.78} />
            </mesh>

            {/* Seamless Curved Ultrawide Live OLED Screen Surface */}
            <mesh geometry={curvedScreenGeo} position={[0, 0.002, 0.004]}>
              <meshStandardMaterial
                map={mainScreenTex}
                emissiveMap={mainScreenTex}
                emissive="#ffffff"
                emissiveIntensity={screenEmissive * 1.05}
                roughness={0.16}
                metalness={0.05}
              />
            </mesh>

            {/* Bottom Chin Accent Power LED */}
            <mesh position={[0, -0.178, 0.005]}>
              <boxGeometry args={[0.06, 0.004, 0.004]} />
              <meshStandardMaterial
                color={accentColor}
                emissive={accentColor}
                emissiveIntensity={isLoadShedding ? 0.1 : 2.0}
                toneMapped={false}
              />
            </mesh>

            {/* Rear Monitor Ambient Glow Bar */}
            <mesh position={[0, 0, -0.026]}>
              <boxGeometry args={[0.64, 0.018, 0.006]} />
              <meshStandardMaterial
                color={accentColor}
                emissive={accentColor}
                emissiveIntensity={isLoadShedding ? 0.05 : 1.9}
                toneMapped={false}
              />
            </mesh>
          </group>

          {/* Secondary Angled Vertical Code/Telemetry Monitor */}
          <group position={[0.63, 0.41, 0.11]} rotation={[0, -0.44, 0]}>
            <mesh castShadow>
              <boxGeometry args={[0.295, 0.445, 0.02]} />
              <meshStandardMaterial color="#11151d" roughness={0.36} metalness={0.62} />
            </mesh>
            <mesh position={[0, 0, 0.0115]}>
              <planeGeometry args={[0.274, 0.422]} />
              <meshStandardMaterial
                map={secondaryScreenTex}
                emissiveMap={secondaryScreenTex}
                emissive="#ffffff"
                emissiveIntensity={screenEmissive * 0.96}
                roughness={0.18}
              />
            </mesh>
          </group>
        </group>

        {/* Articulated Clickable Brass Desk Lamp */}
        <ArticulatedBrassLamp
          deskLampOn={deskLampOn}
          isLoadShedding={isLoadShedding}
          interactive={interactive}
        />

        {/* Stacked Hardcover Named Books */}
        <StackedBooks count={bookCount} />

        {/* Steaming Clickable Chai Cup + Coaster + Accumulated Grind Mugs */}
        <SteamingChaiStation
          chaiSips={chaiSips}
          extraMugsCount={extraMugsCount}
          interactive={interactive}
        />

        {/* Periodically Vibrating Smartphone with Glowing Notifications */}
        <group ref={phoneRef} position={[0.57, 0.0045, 0.28]} rotation={[0, -0.22, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.078, 0.0085, 0.162]} />
            <meshStandardMaterial color="#1b202b" roughness={0.26} metalness={0.82} />
          </mesh>
          {/* Glowing OLED Screen */}
          <mesh position={[0, 0.0046, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.071, 0.152]} />
            <meshStandardMaterial
              ref={phoneScreenMatRef}
              map={phoneScreenTex}
              emissiveMap={phoneScreenTex}
              emissive="#ffffff"
              emissiveIntensity={0.48}
              roughness={0.14}
            />
          </mesh>
        </group>

        {/* Ceramic Ribbed Pen Cup Holding Colored Pens & Highlighter */}
        <group position={[0.98, 0, -0.26]}>
          <mesh geometry={penCupGeo} castShadow receiveShadow>
            <meshStandardMaterial color="#2b384c" roughness={0.42} metalness={0.14} />
          </mesh>
          {/* Decorative Brass Rim Ring */}
          <mesh position={[0, 0.102, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.04, 0.0028, 10, 24]} />
            <meshStandardMaterial color="#d4a348" roughness={0.24} metalness={0.88} />
          </mesh>

          {/* 5 Leaning Colored Pens & Neon Highlighter */}
          {[
            { pos: [0.012, 0.092, 0.008] as [number, number, number], rot: [0.18, 0, -0.14] as [number, number, number], col: '#ef4444', r: 0.0042, h: 0.165 },
            { pos: [-0.014, 0.095, -0.006] as [number, number, number], rot: [-0.14, 0, 0.22] as [number, number, number], col: '#22d3ee', r: 0.004, h: 0.17 },
            { pos: [0.002, 0.088, -0.014] as [number, number, number], rot: [-0.24, 0.2, 0.04] as [number, number, number], col: '#facc15', r: 0.0072, h: 0.145 },
            { pos: [-0.01, 0.098, 0.014] as [number, number, number], rot: [0.22, -0.1, 0.12] as [number, number, number], col: '#10b981', r: 0.0042, h: 0.168 },
            { pos: [0.016, 0.105, -0.004] as [number, number, number], rot: [-0.08, 0.3, -0.25] as [number, number, number], col: '#e2e8f0', r: 0.0038, h: 0.185 },
          ].map((pen, pi) => (
            <group key={pi} position={pen.pos} rotation={pen.rot}>
              <mesh castShadow>
                <cylinderGeometry args={[pen.r, pen.r * 0.9, pen.h, 10]} />
                <meshStandardMaterial color={pen.col} roughness={0.38} metalness={0.2} />
              </mesh>
              <mesh position={[0, pen.h * 0.5 + 0.007, 0]}>
                <coneGeometry args={[pen.r, 0.015, 10]} />
                <meshStandardMaterial color="#d4a348" roughness={0.25} metalness={0.85} />
              </mesh>
            </group>
          ))}
        </group>
      </group>

      {/* ================================================================ */}
      {/* 3. MORPHING STUDY CHAIR (World X=+0.35, Z=-1.16)                 */}
      {/* ================================================================ */}
      <MorphingStudyChair
        roomTheme={roomTheme}
        accentColor={accentColor}
        isLoadShedding={isLoadShedding}
      />
    </group>
  );
};
