import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ThreeEvent, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { audioEngine } from '../audio/audioEngine';
import { getChaosLine } from '../audio/voiceScripts';
import { useMultiverseStore } from '../store/useMultiverseStore';
import type { RoomTheme, WeatherMode } from '../types/multiverse';

export interface CeilingFanProps {
  roomTheme: RoomTheme;
  weather: WeatherMode;
  yearProgress: number;
  fanSpeed: number;
  isLoadShedding: boolean;
  accentColor: string;
  interactive?: boolean;
}

const SPARK_COUNT = 38;
const PAPER_COUNT = 14;

const BLUR_DISC_VERTEX = /* glsl */ `
precision highp float;
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const BLUR_DISC_FRAGMENT = /* glsl */ `
precision highp float;
uniform float uTime;
uniform float uOpacity;
uniform vec3 uColorA;
uniform vec3 uColorB;
varying vec2 vUv;

void main() {
  vec2 p = (vUv - 0.5) * 2.0;
  float r = length(p);
  if (r > 1.0 || r < 0.2) discard;

  float angle = atan(p.y, p.x);
  float streak1 = 0.5 + 0.5 * sin(angle * 6.0 - uTime * 34.0 + r * 4.5);
  float streak2 = 0.5 + 0.5 * sin(angle * 12.0 - uTime * 52.0 - r * 7.0);
  float streaks = pow(streak1 * 0.65 + streak2 * 0.35, 1.5);

  // Outer swept tip energy ring + inner blade hub taper
  float innerMask = smoothstep(0.20, 0.34, r);
  float outerMask = 1.0 - smoothstep(0.86, 1.0, r);
  float tipArc = exp(-abs(r - 0.91) * 24.0) * 1.45;

  vec3 col = mix(uColorA, uColorB, smoothstep(0.32, 0.94, r));
  col += vec3(1.0, 0.95, 0.85) * tipArc * 0.55;

  float alpha = (streaks * 0.42 + tipArc * 0.52) * innerMask * outerMask * uOpacity;
  if (alpha < 0.004) discard;
  gl_FragColor = vec4(col * 1.35, alpha);
}
`;

interface SparkState {
  angle: number;
  radius: number;
  y: number;
  vr: number;
  vy: number;
  life: number;
  maxLife: number;
  isCyan: boolean;
}

interface PaperState {
  angle: number;
  orbitRadius: number;
  heightBase: number;
  heightAmp: number;
  speed: number;
  tumbleX: number;
  tumbleZ: number;
  phase: number;
  width: number;
  height: number;
  colorIndex: number;
}

function createSeededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createPaperTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#fcf8ec';
    ctx.fillRect(0, 0, 128, 160);
    // Red margin line
    ctx.fillStyle = 'rgba(220, 60, 80, 0.45)';
    ctx.fillRect(20, 0, 1.5, 160);
    // Blue ruled lines & tiny ink scribbles
    for (let y = 20; y < 148; y += 11) {
      ctx.fillStyle = 'rgba(56, 130, 210, 0.28)';
      ctx.fillRect(0, y, 128, 1);
      ctx.fillStyle = 'rgba(30, 41, 59, 0.65)';
      ctx.fillRect(26, y - 5, 42 + ((y * 17) % 48), 2);
    }
    // Red FSc grade scribble
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(98, 28, 14, 0, Math.PI * 2);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export const CeilingFan: React.FC<CeilingFanProps> = ({
  roomTheme,
  fanSpeed,
  isLoadShedding,
  accentColor,
  interactive = false,
}) => {
  const [hovered, setHovered] = useState(false);

  const isOverclock = fanSpeed >= 99;
  const fixtureMode: 'pak_fan' | 'halo' | 'chandelier' = isOverclock
    ? 'pak_fan'
    : roomTheme === 'euro_studio' || roomTheme === 'startup_loft'
      ? 'halo'
      : roomTheme === 'commissioner_office'
        ? 'chandelier'
        : 'pak_fan';

  // Store actions for interactive mode
  const overclockFan = useMultiverseStore((s) => s.overclockFan);
  const setActiveSubtitle = useMultiverseStore((s) => s.setActiveSubtitle);

  useEffect(() => {
    if (!interactive) return;
    if (hovered) {
      document.body.style.cursor = 'pointer';
    }
    return () => {
      if (hovered) {
        document.body.style.cursor = 'auto';
      }
    };
  }, [hovered, interactive]);

  const handleFanClick = useCallback(
    (e: ThreeEvent<MouseEvent>) => {
      if (!interactive) return;
      e.stopPropagation();
      audioEngine.unlock();
      const wasOverclock = useMultiverseStore.getState().fanSpeed >= 99;
      overclockFan();
      if (wasOverclock) {
        audioEngine.playSfx('click');
      } else {
        audioEngine.playSfx('fan_overclock');
        const count = useMultiverseStore.getState().fanOverclocks;
        const cue = getChaosLine('fanOverclock', count - 1);
        audioEngine.speak(cue.text, cue.persona, (sub) => setActiveSubtitle(sub));
      }
    },
    [interactive, overclockFan, setActiveSubtitle]
  );

  // Bespoke Lathe & Aerodynamic Blade Geometries + Custom Overclock ShaderMaterial
  const assets = useMemo(() => {
    // 1. Sculpted ceiling canopy cup
    const canopyPts = [
      new THREE.Vector2(0.025, 0.0),
      new THREE.Vector2(0.055, 0.02),
      new THREE.Vector2(0.115, 0.08),
      new THREE.Vector2(0.155, 0.14),
      new THREE.Vector2(0.168, 0.165),
      new THREE.Vector2(0.165, 0.172),
    ];
    const canopyGeo = new THREE.LatheGeometry(canopyPts, 28);

    // 2. Authentic Pak Fan curved pancake motor housing
    const motorPts = [
      new THREE.Vector2(0.0, -0.072),
      new THREE.Vector2(0.085, -0.072),
      new THREE.Vector2(0.14, -0.064),
      new THREE.Vector2(0.205, -0.044),
      new THREE.Vector2(0.238, -0.015),
      new THREE.Vector2(0.242, 0.012),
      new THREE.Vector2(0.215, 0.048),
      new THREE.Vector2(0.145, 0.068),
      new THREE.Vector2(0.052, 0.074),
      new THREE.Vector2(0.025, 0.085),
    ];
    const motorGeo = new THREE.LatheGeometry(motorPts, 36);

    // 3. Tapered aerodynamic Pakistani ceiling fan blade (length ~0.88 from bracket out to radius 1.12)
    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(0.22, -0.052);
    bladeShape.lineTo(1.06, -0.078);
    bladeShape.quadraticCurveTo(1.12, -0.074, 1.12, 0.0);
    bladeShape.quadraticCurveTo(1.12, 0.074, 1.06, 0.078);
    bladeShape.lineTo(0.22, 0.052);
    bladeShape.quadraticCurveTo(0.19, 0.0, 0.22, -0.052);

    const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
      depth: 0.009,
      bevelEnabled: true,
      bevelThickness: 0.003,
      bevelSize: 0.003,
      bevelSegments: 2,
    });
    bladeGeo.rotateX(Math.PI / 2);
    bladeGeo.translate(0, 0.0045, 0);

    // 4. Overclock High-RPM Motion-Blur Disc ShaderMaterial
    const blurDiscMat = new THREE.ShaderMaterial({
      vertexShader: BLUR_DISC_VERTEX,
      fragmentShader: BLUR_DISC_FRAGMENT,
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0 },
        uColorA: { value: new THREE.Color('#22d3ee') },
        uColorB: { value: new THREE.Color('#fbbf24') },
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });

    // 5. Electric spark instanced assets
    const sparkGeo = new THREE.BoxGeometry(0.012, 0.012, 0.095);
    const sparkMat = new THREE.MeshBasicMaterial({
      color: '#fde047',
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    // 6. Paper sheet texture for chaotic vortex
    const paperTex = createPaperTexture();

    return {
      canopyGeo,
      motorGeo,
      bladeGeo,
      blurDiscMat,
      sparkGeo,
      sparkMat,
      paperTex,
    };
  }, []);

  useEffect(() => {
    return () => {
      assets.canopyGeo.dispose();
      assets.motorGeo.dispose();
      assets.bladeGeo.dispose();
      assets.blurDiscMat.dispose();
      assets.sparkGeo.dispose();
      assets.sparkMat.dispose();
      assets.paperTex.dispose();
    };
  }, [assets]);

  // Deterministic spark & swirling paper states (mutated in-place in useFrame)
  const sparks = useMemo<SparkState[]>(() => {
    const rnd = createSeededRand(7001);
    return Array.from({ length: SPARK_COUNT }, (_, i) => ({
      angle: (i / SPARK_COUNT) * Math.PI * 2 + rnd() * 0.4,
      radius: 0.18 + rnd() * 0.9,
      y: -0.4 - rnd() * 0.3,
      vr: 1.4 + rnd() * 2.4,
      vy: 0.4 + rnd() * 1.1,
      life: rnd(),
      maxLife: 0.32 + rnd() * 0.45,
      isCyan: i % 2 === 0,
    }));
  }, []);

  const papers = useMemo<PaperState[]>(() => {
    const rnd = createSeededRand(9137);
    return Array.from({ length: PAPER_COUNT }, (_, i) => ({
      angle: (i / PAPER_COUNT) * Math.PI * 2 + rnd() * 0.3,
      orbitRadius: 0.85 + rnd() * 1.38,
      heightBase: -2.2 + rnd() * 1.55, // relative to fan root Y = 3.62 -> world Y in [1.42, 2.97]
      heightAmp: 0.22 + rnd() * 0.34,
      speed: 2.3 + rnd() * 1.9,
      tumbleX: (rnd() - 0.5) * 6.0,
      tumbleZ: (rnd() - 0.5) * 6.0,
      phase: rnd() * Math.PI * 2,
      width: i < 8 ? 0.21 : 0.11, // 8 full FSc notes pages + 6 sticky notes
      height: i < 8 ? 0.28 : 0.11,
      colorIndex: i < 8 ? 0 : 1 + (i % 3),
    }));
  }, []);

  // Refs for animation (zero allocations inside useFrame)
  const pakFanGroupRef = useRef<THREE.Group>(null);
  const haloGroupRef = useRef<THREE.Group>(null);
  const chandelierGroupRef = useRef<THREE.Group>(null);
  const fanRotorRef = useRef<THREE.Group>(null);
  const fanShakeRef = useRef<THREE.Group>(null);
  const sparkMeshRef = useRef<THREE.InstancedMesh>(null);
  const vortexGroupRef = useRef<THREE.Group>(null);
  const paperRefs = useRef<Array<THREE.Mesh | null>>([]);
  const overclockLightRef = useRef<THREE.PointLight>(null);

  const currentOmegaRef = useRef<number>(4.5);
  const overclockBlendRef = useRef<number>(0);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const sparkColorCyan = useMemo(() => new THREE.Color('#38bdf8'), []);
  const sparkColorGold = useMemo(() => new THREE.Color('#fde047'), []);

  // Initialize spark colors once
  useEffect(() => {
    if (!sparkMeshRef.current) return;
    for (let i = 0; i < SPARK_COUNT; i++) {
      sparkMeshRef.current.setColorAt(
        i,
        sparks[i].isCyan ? sparkColorCyan : sparkColorGold
      );
    }
    if (sparkMeshRef.current.instanceColor) {
      sparkMeshRef.current.instanceColor.needsUpdate = true;
    }
  }, [sparks, sparkColorCyan, sparkColorGold]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const morphRate = 1 - Math.exp(-6.5 * dt);

    // 1. Smoothly morph between Pak Ceiling Fan, Minimalist Halo, and Brass Chandelier
    const lerpFixture = (ref: React.RefObject<THREE.Group>, active: boolean) => {
      if (!ref.current) return;
      const target = active ? 1 : 0.001;
      const next = THREE.MathUtils.lerp(ref.current.scale.x, target, morphRate);
      ref.current.scale.setScalar(next);
      ref.current.visible = next > 0.015;
    };
    lerpFixture(pakFanGroupRef, fixtureMode === 'pak_fan');
    lerpFixture(haloGroupRef, fixtureMode === 'halo');
    lerpFixture(chandelierGroupRef, fixtureMode === 'chandelier');

    // 2. Smooth angular velocity physics
    const speedTable = [0, 2.4, 4.6, 7.6, 11.4, 16.0];
    let targetOmega = isOverclock
      ? 52.0
      : speedTable[Math.max(0, Math.min(5, Math.round(fanSpeed)))] ?? 4.6;
    if (isLoadShedding && !isOverclock) {
      targetOmega *= 0.68; // Authentic slower UPS inverter voltage sag
    }
    currentOmegaRef.current = THREE.MathUtils.lerp(
      currentOmegaRef.current,
      targetOmega,
      1 - Math.exp(-3.8 * dt)
    );

    if (fanRotorRef.current) {
      fanRotorRef.current.rotation.y -= currentOmegaRef.current * dt;
    }

    // 3. Overclock intensity blend
    overclockBlendRef.current = THREE.MathUtils.lerp(
      overclockBlendRef.current,
      isOverclock ? 1 : 0,
      1 - Math.exp(-5.0 * dt)
    );
    const oc = overclockBlendRef.current;

    // 4. Chassis mechanical vibration when overclocked (or subtle natural wobble at speed 5)
    if (fanShakeRef.current) {
      const subtleWobble = fanSpeed >= 4 && !isOverclock ? 0.004 : 0;
      const shakeAmp = subtleWobble + oc * 0.042;
      fanShakeRef.current.rotation.x = Math.sin(t * 48.0) * shakeAmp;
      fanShakeRef.current.rotation.z = Math.cos(t * 55.0) * shakeAmp;
      fanShakeRef.current.position.x = Math.sin(t * 62.0) * oc * 0.016;
      fanShakeRef.current.position.z = Math.cos(t * 58.0) * oc * 0.016;
    }

    // 5. High-RPM Motion-Blur Disc Shader
    const blurOpacity =
      oc * 0.92 + Math.max(0, (currentOmegaRef.current - 11) / 40) * 0.22;
    assets.blurDiscMat.uniforms.uTime.value = t;
    assets.blurDiscMat.uniforms.uOpacity.value = Math.min(1, blurOpacity);

    // 6. Overclock motor strobe glow
    if (overclockLightRef.current) {
      overclockLightRef.current.intensity =
        oc * (1.8 + Math.sin(t * 38.0) * 0.75);
    }

    // 7. Electric sparks spraying off motor housing during overclock
    if (sparkMeshRef.current) {
      sparkMeshRef.current.visible = oc > 0.04;
      if (oc > 0.04) {
        for (let i = 0; i < SPARK_COUNT; i++) {
          const sp = sparks[i];
          sp.life += dt;
          if (sp.life >= sp.maxLife) {
            sp.life = 0;
            sp.angle = ((i * 2.39996 + t * 9.7) % (Math.PI * 2));
            sp.radius = 0.22;
            sp.y = -0.39;
            sp.vr = 1.6 + ((i * 37) % 10) * 0.24;
            sp.vy = 0.25 + ((i * 19) % 10) * 0.1;
          }
          const frac = sp.life / sp.maxLife;
          const r = sp.radius + sp.vr * sp.life;
          const y = sp.y + sp.vy * sp.life - 2.9 * sp.life * sp.life;
          const x = Math.cos(sp.angle) * r;
          const z = Math.sin(sp.angle) * r;
          const scaleLen = (1 - frac) * oc;

          dummy.position.set(x, y, z);
          dummy.rotation.set(0.45 * frac, -sp.angle + Math.PI * 0.5, 0);
          dummy.scale.set(scaleLen, scaleLen, scaleLen * 1.4);
          dummy.updateMatrix();
          sparkMeshRef.current.setMatrixAt(i, dummy.matrix);
        }
        sparkMeshRef.current.instanceMatrix.needsUpdate = true;
      }
    }

    // 8. 14 Swirling Paper Sheets & Sticky Notes Vortex during Overclock!
    if (vortexGroupRef.current) {
      vortexGroupRef.current.visible = oc > 0.025;
      if (oc > 0.025) {
        for (let i = 0; i < PAPER_COUNT; i++) {
          const mesh = paperRefs.current[i];
          if (!mesh) continue;
          const p = papers[i];
          const theta = p.angle + t * p.speed;
          const rad = p.orbitRadius * (0.45 + 0.55 * oc);
          const px = Math.cos(theta) * rad;
          const pz = Math.sin(theta) * rad;
          const py =
            p.heightBase +
            Math.sin(t * 2.2 + p.phase) * p.heightAmp -
            (1 - oc) * 1.2;

          // Keep strictly inside diorama walls (X in [-2.65, 2.5], Z in [-2.25, 2.35])
          mesh.position.set(
            Math.max(-2.65, Math.min(2.5, px)),
            py,
            Math.max(-2.25, Math.min(2.35, pz))
          );
          mesh.rotation.set(
            t * p.tumbleX + p.phase,
            -theta + Math.PI * 0.5,
            t * p.tumbleZ + Math.sin(t * 5 + p.phase) * 0.5
          );
          mesh.scale.setScalar(oc);
        }
      }
    }
  });

  const stickyColors = ['#ffffff', '#fef08a', '#f9a8d4', '#67e8f9'];
  const haloGlowIntensity = isLoadShedding ? 0.15 : 1.75;
  const chandelierGlowIntensity = isLoadShedding ? 0.12 : 1.35;

  return (
    <group position={[0, 3.62, 0]} name="ceiling-fixture-assembly">
      {/* ==================================================================== */}
      {/* 1. AUTHENTIC PAKISTANI CEILING FAN (Pak Fan / GFC Cream & Gold)      */}
      {/* ==================================================================== */}
      <group
        ref={pakFanGroupRef}
        onClick={handleFanClick}
        onPointerOver={(e) => {
          if (!interactive) return;
          e.stopPropagation();
          setHovered(true);
          audioEngine.playSfx('hover');
        }}
        onPointerOut={(e) => {
          if (!interactive) return;
          e.stopPropagation();
          setHovered(false);
        }}
      >
        {/* Upper Ceiling Canopy Cup flush against Y = 3.90 */}
        <mesh geometry={assets.canopyGeo} position={[0, 0.11, 0]}>
          <meshStandardMaterial
            color="#ede6d6"
            roughness={0.28}
            metalness={0.18}
          />
        </mesh>
        {/* Gold decorative ring on ceiling canopy */}
        <mesh position={[0, 0.185, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.115, 0.007, 10, 32]} />
          <meshStandardMaterial
            color="#d8a846"
            roughness={0.22}
            metalness={0.88}
          />
        </mesh>

        {/* Vibration / Shake Sub-Group */}
        <group ref={fanShakeRef}>
          {/* Slim Hanging Downrod */}
          <mesh position={[0, -0.1, 0]}>
            <cylinderGeometry args={[0.016, 0.016, 0.52, 16]} />
            <meshStandardMaterial
              color="#d8cfbe"
              roughness={0.32}
              metalness={0.55}
            />
          </mesh>
          {/* Lower Downrod Brass Collar Cup */}
          <mesh position={[0, -0.31, 0]}>
            <cylinderGeometry args={[0.032, 0.056, 0.07, 20]} />
            <meshStandardMaterial
              color="#d8a846"
              roughness={0.24}
              metalness={0.88}
            />
          </mesh>

          {/* Spinning Rotor Group (World Y = 3.22 -> local Y = -0.40) */}
          <group ref={fanRotorRef} position={[0, -0.4, 0]}>
            {/* Sculpted Pancake Motor Housing */}
            <mesh geometry={assets.motorGeo} castShadow>
              <meshStandardMaterial
                color="#f1eadb"
                roughness={0.26}
                metalness={0.16}
                emissive={isOverclock ? '#f59e0b' : hovered ? accentColor : '#000000'}
                emissiveIntensity={isOverclock ? 0.35 : hovered ? 0.16 : 0}
              />
            </mesh>

            {/* Double Brushed-Gold Decorative Trim Rings on Motor Rim */}
            <mesh position={[0, 0.022, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.236, 0.0075, 12, 42]} />
              <meshStandardMaterial
                color="#e0b24e"
                roughness={0.2}
                metalness={0.9}
              />
            </mesh>
            <mesh position={[0, -0.024, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.232, 0.008, 12, 42]} />
              <meshStandardMaterial
                color="#d8a846"
                roughness={0.22}
                metalness={0.88}
              />
            </mesh>

            {/* Bottom Ornamental Brass Medallion Cap */}
            <mesh position={[0, -0.075, 0]}>
              <cylinderGeometry args={[0.088, 0.068, 0.014, 28]} />
              <meshStandardMaterial
                color="#cfa03e"
                roughness={0.25}
                metalness={0.85}
              />
            </mesh>
            <mesh position={[0, -0.083, 0]}>
              <sphereGeometry args={[0.026, 14, 10]} />
              <meshStandardMaterial
                color="#f4d078"
                roughness={0.18}
                metalness={0.92}
              />
            </mesh>

            {/* Upper Ventilation Slots Ring (6 radial dark vent pips) */}
            {[0, 1, 2, 3, 4, 5].map((i) => {
              const a = (i / 6) * Math.PI * 2;
              return (
                <mesh
                  key={`vent-${i}`}
                  position={[Math.cos(a) * 0.135, 0.066, Math.sin(a) * 0.135]}
                  rotation={[0, -a, 0]}
                >
                  <boxGeometry args={[0.055, 0.006, 0.018]} />
                  <meshStandardMaterial
                    color="#3a3328"
                    roughness={0.7}
                    metalness={0.3}
                  />
                </mesh>
              );
            })}

            {/* 3 Sculpted Pitched Fan Blades with Mounting Brackets & Gold Accent Tips */}
            {[0, 1, 2].map((idx) => {
              const rotY = (idx * Math.PI * 2) / 3;
              return (
                <group key={`blade-${idx}`} rotation={[0, rotY, 0]}>
                  {/* Cast-Brass Blade Iron Mounting Bracket */}
                  <mesh position={[0.26, -0.012, 0]} rotation={[0.18, 0, 0]}>
                    <boxGeometry args={[0.17, 0.012, 0.072]} />
                    <meshStandardMaterial
                      color="#d4a242"
                      roughness={0.26}
                      metalness={0.85}
                    />
                  </mesh>
                  {/* 2 Tiny Rivets on Blade Mount */}
                  <mesh position={[0.29, -0.003, -0.02]}>
                    <cylinderGeometry args={[0.006, 0.006, 0.008, 8]} />
                    <meshStandardMaterial
                      color="#f8e09b"
                      roughness={0.2}
                      metalness={0.95}
                    />
                  </mesh>
                  <mesh position={[0.29, -0.003, 0.02]}>
                    <cylinderGeometry args={[0.006, 0.006, 0.008, 8]} />
                    <meshStandardMaterial
                      color="#f8e09b"
                      roughness={0.2}
                      metalness={0.95}
                    />
                  </mesh>

                  {/* Aerodynamic Pitched Cream Enamel Blade (radius 1.12) */}
                  <group rotation={[0.19, 0, 0]}>
                    <mesh geometry={assets.bladeGeo} castShadow>
                      <meshStandardMaterial
                        color="#f4eee1"
                        roughness={0.28}
                        metalness={0.14}
                      />
                    </mesh>
                    {/* Classic Pakistani Gold Accent Tip Stripes (top & bottom) */}
                    <mesh position={[0.98, 0.008, 0]}>
                      <boxGeometry args={[0.085, 0.002, 0.142]} />
                      <meshStandardMaterial
                        color="#dfb14b"
                        roughness={0.2}
                        metalness={0.9}
                      />
                    </mesh>
                    <mesh position={[0.98, -0.008, 0]}>
                      <boxGeometry args={[0.085, 0.002, 0.142]} />
                      <meshStandardMaterial
                        color="#dfb14b"
                        roughness={0.2}
                        metalness={0.9}
                      />
                    </mesh>
                    <mesh position={[0.88, -0.008, 0]}>
                      <boxGeometry args={[0.024, 0.002, 0.136]} />
                      <meshStandardMaterial
                        color="#c89634"
                        roughness={0.24}
                        metalness={0.85}
                      />
                    </mesh>
                  </group>
                </group>
              );
            })}
          </group>

          {/* High-RPM Overclock Motion-Blur Energy Disc */}
          <mesh
            position={[0, -0.4, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            material={assets.blurDiscMat}
          >
            <planeGeometry args={[2.3, 2.3]} />
          </mesh>

          {/* Overclock Electrical Arc Light */}
          <pointLight
            ref={overclockLightRef}
            position={[0, -0.45, 0]}
            color="#38bdf8"
            intensity={0}
            distance={4.8}
            decay={2}
          />
        </group>

        {/* Electric Sparks Spraying from Motor Housing during Overclock */}
        <instancedMesh
          ref={sparkMeshRef}
          args={[assets.sparkGeo, assets.sparkMat, SPARK_COUNT]}
          frustumCulled={false}
          visible={false}
        />

        {/* 14 Swirling Paper Sheets & Sticky Notes Chaos Vortex */}
        <group ref={vortexGroupRef} visible={false}>
          {papers.map((p, idx) => (
            <mesh
              key={`vortex-paper-${idx}`}
              ref={(el) => {
                paperRefs.current[idx] = el;
              }}
              castShadow
            >
              <planeGeometry args={[p.width, p.height]} />
              <meshStandardMaterial
                map={p.colorIndex === 0 ? assets.paperTex : undefined}
                color={stickyColors[p.colorIndex]}
                roughness={0.78}
                metalness={0.02}
                side={THREE.DoubleSide}
              />
            </mesh>
          ))}
        </group>
      </group>

      {/* ==================================================================== */}
      {/* 2. SLEEK ARCHITECTURAL HALO PENDANT (euro_studio & startup_loft)     */}
      {/* ==================================================================== */}
      <group
        ref={haloGroupRef}
        scale={[0.001, 0.001, 0.001]}
        visible={false}
        onClick={handleFanClick}
      >
        {/* Minimalist Matte-Black Ceiling Rose */}
        <mesh position={[0, 0.25, 0]}>
          <cylinderGeometry args={[0.11, 0.11, 0.045, 28]} />
          <meshStandardMaterial color="#181b22" roughness={0.45} metalness={0.65} />
        </mesh>

        {/* 3 Ultra-Fine Steel Suspension Cables connecting Ceiling Rose to Halo Ring */}
        {[0, 1, 2].map((i) => {
          const a = (i * Math.PI * 2) / 3;
          // Connects (r=0.07, y=0.24) cleanly down to (r=0.61, y=-0.26): dr=0.54, dy=0.50, len=0.736, tilt=0.824 rad
          return (
            <group key={`cable-${i}`} rotation={[0, a, 0]}>
              <mesh position={[0.34, -0.01, 0]} rotation={[0, 0, 0.824]}>
                <cylinderGeometry args={[0.0028, 0.0028, 0.74, 6]} />
                <meshStandardMaterial
                  color="#94a3b8"
                  roughness={0.28}
                  metalness={0.92}
                />
              </mesh>
            </group>
          );
        })}

        {/* Outer Anodized Aluminum Halo Frame */}
        <mesh position={[0, -0.26, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.62, 0.024, 16, 64]} />
          <meshStandardMaterial color="#151820" roughness={0.35} metalness={0.82} />
        </mesh>

        {/* Glowing Architectural LED Diffuser Inner Core */}
        <mesh position={[0, -0.272, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.602, 0.015, 14, 64]} />
          <meshStandardMaterial
            color="#fff7ea"
            emissive={roomTheme === 'startup_loft' ? accentColor : '#ffecd2'}
            emissiveIntensity={haloGlowIntensity}
            roughness={0.2}
          />
        </mesh>
      </group>

      {/* ==================================================================== */}
      {/* 3. WARM BRASS MULTI-GLOBE CHANDELIER (commissioner_office)           */}
      {/* ==================================================================== */}
      <group
        ref={chandelierGroupRef}
        scale={[0.001, 0.001, 0.001]}
        visible={false}
        onClick={handleFanClick}
      >
        {/* Turned Antique Brass Ceiling Medallion */}
        <mesh position={[0, 0.24, 0]}>
          <cylinderGeometry args={[0.14, 0.09, 0.06, 28]} />
          <meshStandardMaterial color="#c99738" roughness={0.24} metalness={0.88} />
        </mesh>
        {/* Brass Downrod */}
        <mesh position={[0, -0.03, 0]}>
          <cylinderGeometry args={[0.014, 0.014, 0.52, 14]} />
          <meshStandardMaterial color="#d4a444" roughness={0.22} metalness={0.9} />
        </mesh>
        {/* Center Turned Hub Finial */}
        <mesh position={[0, -0.32, 0]}>
          <sphereGeometry args={[0.068, 18, 14]} />
          <meshStandardMaterial color="#c99738" roughness={0.24} metalness={0.9} />
        </mesh>
        {/* Brass Crown Ring */}
        <mesh position={[0, -0.29, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.52, 0.016, 14, 48]} />
          <meshStandardMaterial color="#d8a846" roughness={0.22} metalness={0.9} />
        </mesh>
        {/* 6 Radial Brass Arms & Glowing Frosted Opal Glass Globes */}
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const a = (i / 6) * Math.PI * 2;
          const gx = Math.cos(a) * 0.52;
          const gz = Math.sin(a) * 0.52;
          return (
            <group key={`globe-${i}`}>
              {/* Horizontal spoke arm */}
              <mesh
                position={[gx * 0.5, -0.3, gz * 0.5]}
                rotation={[0, -a, Math.PI / 2]}
              >
                <cylinderGeometry args={[0.008, 0.008, 0.52, 8]} />
                <meshStandardMaterial
                  color="#c89634"
                  roughness={0.24}
                  metalness={0.88}
                />
              </mesh>
              {/* Brass socket cup */}
              <mesh position={[gx, -0.25, gz]}>
                <cylinderGeometry args={[0.028, 0.018, 0.055, 14]} />
                <meshStandardMaterial
                  color="#dfb14b"
                  roughness={0.2}
                  metalness={0.92}
                />
              </mesh>
              {/* Glowing frosted opal glass sphere */}
              <mesh position={[gx, -0.18, gz]}>
                <sphereGeometry args={[0.072, 18, 14]} />
                <meshStandardMaterial
                  color="#fff4de"
                  emissive="#ffcf82"
                  emissiveIntensity={chandelierGlowIntensity}
                  roughness={0.18}
                />
              </mesh>
            </group>
          );
        })}
      </group>
    </group>
  );
};

export default CeilingFan;
