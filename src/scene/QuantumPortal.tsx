import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Html } from '@react-three/drei';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { audioEngine } from '../audio/audioEngine';
import { createHologramBeamMaterial, createQuantumPortalMaterial } from './shaders';

export interface QuantumPortalProps {
  hubMode: boolean;
  primaryColor: string;
  secondaryColor: string;
  portalBurstTick: number;
  isLoadShedding: boolean;
  interactive?: boolean;
  onPortalPulse?: () => void;
  onReturnToHub?: () => void;
}

const STARDUST_COUNT = 90;

function createGlowParticleTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1.0)');
    grad.addColorStop(0.28, 'rgba(220, 245, 255, 0.85)');
    grad.addColorStop(0.65, 'rgba(120, 210, 255, 0.22)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export const QuantumPortal: React.FC<QuantumPortalProps> = ({
  hubMode,
  primaryColor,
  secondaryColor,
  portalBurstTick,
  isLoadShedding,
  interactive = true,
  onPortalPulse,
  onReturnToHub,
}) => {
  const portalGroupRef = useRef<THREE.Group>(null);
  const beamGroupRef = useRef<THREE.Group>(null);
  const outerRingRef = useRef<THREE.Group>(null);
  const midRingRef = useRef<THREE.Group>(null);
  const innerRingRef = useRef<THREE.Group>(null);
  const crystalGroupRef = useRef<THREE.Group>(null);
  const crystalMatRef = useRef<THREE.MeshPhysicalMaterial>(null);
  const portalLightRef = useRef<THREE.PointLight>(null);
  const particlesRef = useRef<THREE.Points>(null);

  const [hovered, setHovered] = useState(false);

  // Shockwave burst animation state (0 -> 1 over ~0.95s, then snaps back to 0)
  const burstPhaseRef = useRef(0);
  const lastBurstTickRef = useRef(portalBurstTick);
  const lastClickTimeRef = useRef(0);

  useEffect(() => {
    if (portalBurstTick !== lastBurstTickRef.current) {
      lastBurstTickRef.current = portalBurstTick;
      burstPhaseRef.current = 0.001; // Start shockwave sweep
    }
  }, [portalBurstTick]);

  useEffect(() => {
    if (hovered && interactive) {
      document.body.style.cursor = 'pointer';
      return () => {
        document.body.style.cursor = 'auto';
      };
    }
    return undefined;
  }, [hovered, interactive]);

  // Memoized GLSL shaders & particle assets
  const portalMat = useMemo(
    () => createQuantumPortalMaterial(primaryColor, secondaryColor),
    // Recreate once; colors lerp dynamically in useFrame for zero stutter
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );
  const beamMat = useMemo(
    () => createHologramBeamMaterial(primaryColor),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );
  const particleTex = useMemo(() => createGlowParticleTexture(), []);

  const targetPrimary = useMemo(() => new THREE.Color(primaryColor), [primaryColor]);
  const targetSecondary = useMemo(() => new THREE.Color(secondaryColor), [secondaryColor]);

  // Seeded spiraling stardust initial cylindrical orbits
  const stardustSeeds = useMemo(() => {
    const seeds: Array<{
      angle: number;
      radius: number;
      heightPhase: number;
      speed: number;
      drift: number;
      mixColor: number;
    }> = [];
    for (let i = 0; i < STARDUST_COUNT; i++) {
      const f = i / STARDUST_COUNT;
      seeds.push({
        angle: f * Math.PI * 2 * 5 + (i % 7) * 0.41,
        radius: 0.24 + ((i * 37) % 100) / 100 * 0.68,
        heightPhase: ((i * 53) % 100) / 100,
        speed: 0.35 + ((i * 29) % 100) / 100 * 0.55,
        drift: 0.14 + ((i * 17) % 100) / 100 * 0.22,
        mixColor: (i % 3) / 2,
      });
    }
    return seeds;
  }, []);

  const particleGeo = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(STARDUST_COUNT * 3);
    const colors = new Float32Array(STARDUST_COUNT * 3);
    const c1 = new THREE.Color(primaryColor);
    const c2 = new THREE.Color(secondaryColor);
    const tmp = new THREE.Color();

    stardustSeeds.forEach((s, i) => {
      positions[i * 3] = Math.cos(s.angle) * s.radius;
      positions[i * 3 + 1] = (s.heightPhase - 0.5) * 1.45;
      positions[i * 3 + 2] = Math.sin(s.angle) * s.radius;

      tmp.copy(c1).lerp(c2, s.mixColor);
      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;
    });

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geo;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stardustSeeds]);

  // Update particle vertex colors cleanly whenever path accent shifts
  useEffect(() => {
    const colorAttr = particleGeo.getAttribute('color') as THREE.BufferAttribute | undefined;
    if (!colorAttr) return;
    const c1 = new THREE.Color(primaryColor);
    const c2 = new THREE.Color(secondaryColor);
    const tmp = new THREE.Color();
    stardustSeeds.forEach((s, i) => {
      tmp.copy(c1).lerp(c2, s.mixColor);
      colorAttr.setXYZ(i, tmp.r, tmp.g, tmp.b);
    });
    colorAttr.needsUpdate = true;
  }, [primaryColor, secondaryColor, particleGeo, stardustSeeds]);

  const crystalEdgesGeo = useMemo(() => {
    const base = new THREE.OctahedronGeometry(0.24, 0);
    const edges = new THREE.EdgesGeometry(base);
    base.dispose();
    return edges;
  }, []);

  useEffect(() => {
    return () => {
      portalMat.dispose();
      beamMat.dispose();
      particleTex.dispose();
      particleGeo.dispose();
      crystalEdgesGeo.dispose();
    };
  }, [portalMat, beamMat, particleTex, particleGeo, crystalEdgesGeo]);

  const outerNotchAngles = useMemo(
    () => Array.from({ length: 12 }, (_, i) => (i / 12) * Math.PI * 2),
    []
  );
  const midNodeAngles = useMemo(
    () => Array.from({ length: 4 }, (_, i) => (i / 4) * Math.PI * 2),
    []
  );

  // Target positions & scales
  const targetPos = useMemo(() => new THREE.Vector3(), []);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    const dt = Math.min(delta, 0.05);
    const audioLevel = audioEngine.getAudioLevel();

    // Advance shockwave burst sweep smoothly
    let burstVal = 0;
    if (burstPhaseRef.current > 0) {
      burstPhaseRef.current += dt * 1.15;
      if (burstPhaseRef.current >= 1.0) {
        burstPhaseRef.current = 0;
        burstVal = 0;
      } else {
        burstVal = burstPhaseRef.current;
      }
    }

    // Smoothly glide & scale portal between Hub Center & unobtrusive Crystal Core
    targetPos.set(0.55, hubMode ? 1.68 : 0.62, hubMode ? 0.65 : 1.88);
    const targetScale = hubMode ? 1.0 : 0.36;
    const hoverBoost = hovered && interactive ? 1.06 : 1.0;

    if (portalGroupRef.current) {
      const floatY = Math.sin(t * 1.45) * (hubMode ? 0.045 : 0.032);
      portalGroupRef.current.position.x = THREE.MathUtils.lerp(
        portalGroupRef.current.position.x,
        targetPos.x,
        dt * 4.5
      );
      portalGroupRef.current.position.y = THREE.MathUtils.lerp(
        portalGroupRef.current.position.y,
        targetPos.y + floatY,
        dt * 4.5
      );
      portalGroupRef.current.position.z = THREE.MathUtils.lerp(
        portalGroupRef.current.position.z,
        targetPos.z,
        dt * 4.5
      );

      const audioPulse = 1 + audioLevel * (hubMode ? 0.045 : 0.16);
      const desiredS = targetScale * hoverBoost * audioPulse;
      const curS = THREE.MathUtils.lerp(portalGroupRef.current.scale.x, desiredS, dt * 5.2);
      portalGroupRef.current.scale.set(curS, curS, curS);
    }

    // Glide floor hologram pedestal smoothly under portal
    if (beamGroupRef.current) {
      beamGroupRef.current.position.x = THREE.MathUtils.lerp(
        beamGroupRef.current.position.x,
        targetPos.x,
        dt * 4.5
      );
      beamGroupRef.current.position.z = THREE.MathUtils.lerp(
        beamGroupRef.current.position.z,
        targetPos.z,
        dt * 4.5
      );
      const beamScaleY = hubMode ? 1.0 : 0.38;
      const beamScaleXZ = hubMode ? 1.0 : 0.42;
      beamGroupRef.current.scale.x = THREE.MathUtils.lerp(beamGroupRef.current.scale.x, beamScaleXZ, dt * 4.5);
      beamGroupRef.current.scale.y = THREE.MathUtils.lerp(beamGroupRef.current.scale.y, beamScaleY, dt * 4.5);
      beamGroupRef.current.scale.z = THREE.MathUtils.lerp(beamGroupRef.current.scale.z, beamScaleXZ, dt * 4.5);
    }

    // Update GLSL Vortex & Beam uniforms
    portalMat.uniforms.uTime.value = t;
    portalMat.uniforms.uAudioLevel.value = audioLevel;
    portalMat.uniforms.uBurst.value = burstVal;
    (portalMat.uniforms.uPrimaryColor.value as THREE.Color).lerp(targetPrimary, dt * 4.2);
    (portalMat.uniforms.uSecondaryColor.value as THREE.Color).lerp(targetSecondary, dt * 4.2);
    const dimFactor = isLoadShedding ? 0.78 : 1.0;
    portalMat.uniforms.uIntensity.value = THREE.MathUtils.lerp(
      portalMat.uniforms.uIntensity.value,
      (hubMode ? 1.18 : 0.85) * (hovered ? 1.2 : 1.0) * dimFactor,
      dt * 6
    );

    beamMat.uniforms.uTime.value = t;
    (beamMat.uniforms.uColor.value as THREE.Color).lerp(targetPrimary, dt * 4.2);
    beamMat.uniforms.uOpacity.value = THREE.MathUtils.lerp(
      beamMat.uniforms.uOpacity.value,
      (hubMode ? 0.34 : 0.24) * (isLoadShedding ? 0.72 : 1.0) + audioLevel * 0.14,
      dt * 5
    );
    beamMat.uniforms.uGlitch.value = burstVal > 0 ? Math.sin(burstVal * Math.PI) * 0.85 : 0;

    // Counter-rotating 3-axis Gyroscopic Rings accelerating with audio & bursts
    const spinBoost = 1 + audioLevel * 2.2 + Math.sin(burstVal * Math.PI) * 3.8;
    if (outerRingRef.current) {
      outerRingRef.current.rotation.z += dt * 0.24 * spinBoost;
      outerRingRef.current.rotation.y = Math.sin(t * 0.42) * 0.18;
    }
    if (midRingRef.current) {
      midRingRef.current.rotation.x += dt * 0.48 * spinBoost;
      midRingRef.current.rotation.y -= dt * 0.36 * spinBoost;
    }
    if (innerRingRef.current) {
      innerRingRef.current.rotation.z -= dt * 0.78 * spinBoost;
      innerRingRef.current.rotation.x = Math.cos(t * 0.7) * 0.34;
    }

    // Center Quantum Crystal Core (subtle in Hub, glowing hero crystal in Timeline mode!)
    if (crystalGroupRef.current && crystalMatRef.current) {
      crystalGroupRef.current.rotation.y += dt * (0.9 + audioLevel * 2.8);
      crystalGroupRef.current.rotation.x = Math.sin(t * 1.1) * 0.28;
      const crystalTargetScale = hubMode ? 0.48 : 1.22 + audioLevel * 0.38;
      const cs = THREE.MathUtils.lerp(crystalGroupRef.current.scale.x, crystalTargetScale, dt * 5);
      crystalGroupRef.current.scale.set(cs, cs * 1.28, cs);

      crystalMatRef.current.emissive.lerp(targetPrimary, dt * 5);
      crystalMatRef.current.emissiveIntensity =
        (hubMode ? 0.65 : 1.55) + audioLevel * 1.85 + Math.sin(burstVal * Math.PI) * 2.0;
    }

    // Local energy point light
    if (portalLightRef.current) {
      portalLightRef.current.color.lerp(targetPrimary, dt * 4);
      const baseIntensity = hubMode ? 2.4 : 1.35;
      portalLightRef.current.intensity =
        (baseIntensity + audioLevel * 1.9 + Math.sin(burstVal * Math.PI) * 2.8) *
        (isLoadShedding ? 0.85 : 1.0);
    }

    // Animate 90 Spiraling Stardust Particles
    if (particlesRef.current) {
      const posAttr = particleGeo.getAttribute('position') as THREE.BufferAttribute;
      const burstExpand = Math.sin(burstVal * Math.PI) * 0.45;
      for (let i = 0; i < STARDUST_COUNT; i++) {
        const s = stardustSeeds[i];
        const a = s.angle + t * s.speed * (1 + audioLevel * 0.6);
        const h = ((s.heightPhase + t * s.drift * 0.42) % 1) * 1.65 - 0.85;
        const funnel = 0.72 + (h + 0.85) * 0.32;
        const r = s.radius * funnel + burstExpand + Math.sin(t * 2.2 + i) * 0.04;
        posAttr.setXYZ(i, Math.cos(a) * r, h, Math.sin(a) * r);
      }
      posAttr.needsUpdate = true;
    }
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (!interactive) return;
    e.stopPropagation();
    audioEngine.unlock();

    const now = performance.now();
    const isDoubleClick = now - lastClickTimeRef.current < 360;
    lastClickTimeRef.current = now;

    burstPhaseRef.current = 0.001;

    if (!hubMode && isDoubleClick && onReturnToHub) {
      audioEngine.playSfx('portal');
      onReturnToHub();
      return;
    }

    audioEngine.playSfx(hubMode ? 'hover' : 'portal');
    onPortalPulse?.();
  };

  return (
    <group>
      {/* ================================================================ */}
      {/* 1. CONICAL HOLOGRAM PEDESTAL BEAM PROJECTING FROM THE RUG        */}
      {/* ================================================================ */}
      <group ref={beamGroupRef} position={[0.55, 0.015, 0.65]}>
        {/* Brushed-Gold & Cyan Circular Emitter Pad Resting on Rug */}
        <mesh position={[0, 0.006, 0]} receiveShadow>
          <cylinderGeometry args={[0.25, 0.28, 0.012, 36]} />
          <meshStandardMaterial color="#181c26" roughness={0.34} metalness={0.8} />
        </mesh>
        <mesh position={[0, 0.013, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.17, 0.22, 36]} />
          <meshStandardMaterial
            color={primaryColor}
            emissive={primaryColor}
            emissiveIntensity={1.7}
            toneMapped={false}
          />
        </mesh>
        <mesh position={[0, 0.0135, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.23, 0.252, 36]} />
          <meshStandardMaterial color="#d4a348" roughness={0.22} metalness={0.92} />
        </mesh>

        {/* Volumetric Hologram Light Cone Rising to Portal */}
        <mesh position={[0, 0.8, 0]} material={beamMat} renderOrder={2}>
          <cylinderGeometry args={[0.64, 0.21, 1.56, 36, 1, true]} />
        </mesh>
      </group>

      {/* ================================================================ */}
      {/* 2. FLOATING QUANTUM VORTEX & GYROSCOPIC CRYSTAL CORE ASSEMBLY    */}
      {/* ================================================================ */}
      <group
        ref={portalGroupRef}
        position={[0.55, 1.68, 0.65]}
        onClick={handleClick}
        onPointerOver={(e) => {
          if (!interactive) return;
          e.stopPropagation();
          setHovered(true);
          audioEngine.playSfx('hover');
        }}
        onPointerOut={() => setHovered(false)}
      >
        {/* Swirling GLSL Event-Horizon Vortex Disc */}
        <mesh material={portalMat} renderOrder={3}>
          <planeGeometry args={[1.44, 1.44, 32, 32]} />
        </mesh>

        {/* Outer Brushed-Gold Gyroscopic Ring + Beveled Notches + Cyan Orbiters */}
        <group ref={outerRingRef}>
          <mesh>
            <torusGeometry args={[0.72, 0.016, 16, 72]} />
            <meshStandardMaterial color="#d4a348" roughness={0.22} metalness={0.92} />
          </mesh>
          {/* Thin Emissive Cyan Inner Rim */}
          <mesh>
            <torusGeometry args={[0.695, 0.0055, 10, 72]} />
            <meshStandardMaterial
              color={primaryColor}
              emissive={primaryColor}
              emissiveIntensity={1.9}
              toneMapped={false}
            />
          </mesh>

          {/* 12 Precision Clockwork Beveled Notches */}
          {outerNotchAngles.map((ang, i) => (
            <mesh
              key={i}
              position={[Math.cos(ang) * 0.745, Math.sin(ang) * 0.745, 0]}
              rotation={[0, 0, ang]}
            >
              <boxGeometry args={[0.044, 0.012, 0.022]} />
              <meshStandardMaterial color="#e6bf6e" roughness={0.24} metalness={0.92} />
            </mesh>
          ))}

          {/* 2 Glowing Cyan Orbital Energy Nodes */}
          {[0, Math.PI].map((ang, i) => (
            <mesh key={i} position={[Math.cos(ang) * 0.72, Math.sin(ang) * 0.72, 0]}>
              <sphereGeometry args={[0.028, 16, 16]} />
              <meshStandardMaterial
                color="#e0f7ff"
                emissive={secondaryColor}
                emissiveIntensity={2.6}
                toneMapped={false}
              />
            </mesh>
          ))}
        </group>

        {/* Middle Gimbal Ring (Titanium + Glowing Diamond Nodes) */}
        <group ref={midRingRef} rotation={[0.52, 0.28, 0]}>
          <mesh>
            <torusGeometry args={[0.61, 0.011, 14, 64]} />
            <meshStandardMaterial color="#94a3b8" roughness={0.22} metalness={0.88} />
          </mesh>
          <mesh>
            <torusGeometry args={[0.59, 0.004, 10, 64]} />
            <meshStandardMaterial
              color={secondaryColor}
              emissive={secondaryColor}
              emissiveIntensity={1.7}
              toneMapped={false}
            />
          </mesh>
          {midNodeAngles.map((ang, i) => (
            <mesh
              key={i}
              position={[Math.cos(ang) * 0.61, Math.sin(ang) * 0.61, 0]}
              rotation={[0, 0, ang + Math.PI / 4]}
            >
              <octahedronGeometry args={[0.026, 0]} />
              <meshStandardMaterial
                color="#fff7d6"
                emissive={primaryColor}
                emissiveIntensity={2.2}
                toneMapped={false}
              />
            </mesh>
          ))}
        </group>

        {/* Inner Filigree Counter-Rotating Brushed-Gold Ring */}
        <group ref={innerRingRef} rotation={[-0.35, 0.45, 0]}>
          <mesh>
            <torusGeometry args={[0.47, 0.0085, 12, 56]} />
            <meshStandardMaterial color="#e0b563" roughness={0.2} metalness={0.94} />
          </mesh>
        </group>

        {/* Audio-Reactive Faceted Quantum Crystal Core (Shines Bright in Timeline Mode) */}
        <group ref={crystalGroupRef} scale={[0.48, 0.62, 0.48]}>
          <mesh>
            <octahedronGeometry args={[0.24, 0]} />
            <meshPhysicalMaterial
              ref={crystalMatRef}
              color="#e0f7ff"
              emissive={primaryColor}
              emissiveIntensity={0.85}
              roughness={0.1}
              metalness={0.18}
              transmission={0.55}
              thickness={0.4}
              transparent
              opacity={hubMode ? 0.45 : 0.92}
              toneMapped={false}
            />
          </mesh>
          <lineSegments geometry={crystalEdgesGeo}>
            <lineBasicMaterial color="#ffffff" transparent opacity={hubMode ? 0.3 : 0.85} />
          </lineSegments>
        </group>

        {/* 90 Floating Spiraling Stardust Particles */}
        <points ref={particlesRef} geometry={particleGeo} renderOrder={4}>
          <pointsMaterial
            map={particleTex}
            size={0.075}
            vertexColors
            transparent
            opacity={0.86}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            sizeAttenuation
          />
        </points>

        {/* Real Dynamic Energy Point Light Casting Portal Aura */}
        <pointLight
          ref={portalLightRef}
          position={[0, 0, 0.2]}
          color={primaryColor}
          intensity={2.4}
          distance={4.8}
          decay={2}
        />

        {/* Subtle Dark-Glass Hover Tooltip in Compact Crystal Core Mode */}
        {!hubMode && hovered && interactive && (
          <Html position={[0, 0.92, 0]} center distanceFactor={6} style={{ pointerEvents: 'none' }}>
            <div
              style={{
                background: 'rgba(9, 13, 24, 0.84)',
                backdropFilter: 'blur(12px)',
                border: `1px solid ${primaryColor}66`,
                borderRadius: '999px',
                padding: '6px 14px',
                color: '#f8fafc',
                fontSize: '11px',
                fontWeight: 600,
                letterSpacing: '0.06em',
                whiteSpace: 'nowrap',
                boxShadow: `0 8px 28px rgba(0,0,0,0.55), 0 0 18px ${primaryColor}33`,
                fontFamily: 'Inter, system-ui, sans-serif',
              }}
            >
              CLICK: PULSE &nbsp;•&nbsp; DOUBLE-CLICK: HUB
            </div>
          </Html>
        )}
      </group>
    </group>
  );
};
