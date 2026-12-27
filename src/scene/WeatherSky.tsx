import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { RoomTheme, WeatherMode } from '../types/multiverse';
import {
  createRainGlassMaterial,
  createWindowSkyMaterial,
  getWeatherModeIndex,
} from './shaders';

export interface WeatherSkyProps {
  roomTheme: RoomTheme;
  weather: WeatherMode;
  yearProgress: number;
  fanSpeed: number;
  isLoadShedding: boolean;
  accentColor: string;
  interactive?: boolean;
}

// Window opening exact coordinates on Back Wall (Z = -2.9, outer face Z = -3.01)
const WIN_X = -0.75;
const WIN_Y = 2.05;
const WIN_W = 2.1;
const WIN_H = 1.55;

const RAIN_COUNT = 92;
const SNOW_COUNT = 78;
const MOTES_COUNT = 44;

interface RainParticle {
  x: number;
  y: number;
  z: number;
  speed: number;
  len: number;
}

interface SnowParticle {
  x: number;
  y: number;
  z: number;
  speed: number;
  phase: number;
  sway: number;
  size: number;
}

interface MoteParticle {
  x: number;
  y: number;
  z: number;
  phase: number;
  speed: number;
  size: number;
  radius: number;
}

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const WeatherSky: React.FC<WeatherSkyProps> = ({
  roomTheme,
  weather,
  isLoadShedding,
}) => {
  // Effective exterior sky weather: keep monsoon/snow storms intact during load-shedding,
  // otherwise shift clear skies into brooding blackout twilight.
  const effectiveWeather: WeatherMode =
    isLoadShedding && weather !== 'monsoon' && weather !== 'snow'
      ? 'blackout'
      : weather;

  const targetWeatherIdx = getWeatherModeIndex(effectiveWeather);
  const isEuro = roomTheme === 'euro_studio';

  // Custom GLSL ShaderMaterials (disposed cleanly on unmount)
  const skyMaterial = useMemo(() => createWindowSkyMaterial(), []);
  const rainGlassMaterial = useMemo(() => createRainGlassMaterial(), []);

  useEffect(() => {
    return () => {
      skyMaterial.dispose();
      rainGlassMaterial.dispose();
    };
  }, [skyMaterial, rainGlassMaterial]);

  // Shared particle geometries & materials (disposed on unmount)
  const particleAssets = useMemo(() => {
    const rainGeo = new THREE.PlaneGeometry(0.007, 0.17);
    const rainMat = new THREE.MeshBasicMaterial({
      color: '#cfe8ff',
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });

    const snowGeo = new THREE.CircleGeometry(0.017, 6);
    const snowMat = new THREE.MeshBasicMaterial({
      color: '#edf6ff',
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });

    const moteGeo = new THREE.CircleGeometry(0.015, 8);
    const moteMat = new THREE.MeshBasicMaterial({
      color: '#ffd685',
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });

    return { rainGeo, rainMat, snowGeo, snowMat, moteGeo, moteMat };
  }, []);

  useEffect(() => {
    return () => {
      particleAssets.rainGeo.dispose();
      particleAssets.rainMat.dispose();
      particleAssets.snowGeo.dispose();
      particleAssets.snowMat.dispose();
      particleAssets.moteGeo.dispose();
      particleAssets.moteMat.dispose();
    };
  }, [particleAssets]);

  // Deterministic exterior particle states (mutated in-place in useFrame, zero GC)
  const rainData = useMemo<RainParticle[]>(() => {
    const rnd = seededRand(1147);
    return Array.from({ length: RAIN_COUNT }, () => ({
      x: (rnd() - 0.5) * 2.25,
      y: (rnd() - 0.5) * 1.75,
      z: -3.02 - rnd() * 0.11,
      speed: 2.8 + rnd() * 2.1,
      len: 0.75 + rnd() * 0.75,
    }));
  }, []);

  const snowData = useMemo<SnowParticle[]>(() => {
    const rnd = seededRand(2293);
    return Array.from({ length: SNOW_COUNT }, () => ({
      x: (rnd() - 0.5) * 2.2,
      y: (rnd() - 0.5) * 1.7,
      z: -3.02 - rnd() * 0.11,
      speed: 0.24 + rnd() * 0.28,
      phase: rnd() * Math.PI * 2,
      sway: 0.08 + rnd() * 0.12,
      size: 0.6 + rnd() * 0.85,
    }));
  }, []);

  const moteData = useMemo<MoteParticle[]>(() => {
    const rnd = seededRand(3817);
    return Array.from({ length: MOTES_COUNT }, () => ({
      x: (rnd() - 0.5) * 2.0,
      y: (rnd() - 0.5) * 1.45,
      z: -3.03 - rnd() * 0.1,
      phase: rnd() * Math.PI * 2,
      speed: 0.4 + rnd() * 0.75,
      size: 0.55 + rnd() * 0.9,
      radius: 0.06 + rnd() * 0.11,
    }));
  }, []);

  // Pre-allocated scratch helpers for useFrame
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const targetRainTint = useMemo(() => new THREE.Color('#b6d6f2'), []);
  const targetMoteColor = useMemo(() => new THREE.Color('#ffd685'), []);

  // Refs for meshes, lights, and shader transition state
  const rainMeshRef = useRef<THREE.InstancedMesh>(null);
  const snowMeshRef = useRef<THREE.InstancedMesh>(null);
  const moteMeshRef = useRef<THREE.InstancedMesh>(null);
  const lightningLightRef = useRef<THREE.PointLight>(null);
  const skyFillLightRef = useRef<THREE.PointLight>(null);
  const pakSkylineRef = useRef<THREE.Group>(null);
  const euroSkylineRef = useRef<THREE.Group>(null);

  const weatherFromRef = useRef<number>(targetWeatherIdx);
  const weatherToRef = useRef<number>(targetWeatherIdx);
  const weatherMixRef = useRef<number>(1.0);

  const lightningValRef = useRef<number>(0);
  const nextLightningTimerRef = useRef<number>(3.4);
  const lightningPhaseRef = useRef<number>(0);

  const rainStrengthRef = useRef<number>(effectiveWeather === 'monsoon' ? 1 : 0);
  const snowStrengthRef = useRef<number>(effectiveWeather === 'snow' ? 1 : 0);
  const moteStrengthRef = useRef<number>(
    effectiveWeather === 'dusk' ||
      effectiveWeather === 'golden' ||
      effectiveWeather === 'night'
      ? 1
      : 0
  );

  // Trigger smooth crossfade whenever weather mode changes
  useEffect(() => {
    if (weatherToRef.current !== targetWeatherIdx) {
      weatherFromRef.current =
        weatherMixRef.current >= 0.5 ? weatherToRef.current : weatherFromRef.current;
      weatherToRef.current = targetWeatherIdx;
      weatherMixRef.current = 0;
      skyMaterial.uniforms.uWeatherFrom.value = weatherFromRef.current;
      skyMaterial.uniforms.uWeatherTo.value = weatherToRef.current;
      skyMaterial.uniforms.uWeatherMix.value = 0;
    }
  }, [targetWeatherIdx, skyMaterial]);

  // Precomputed skyline color refs for smooth fill light tint
  const fillColorTarget = useMemo(() => new THREE.Color('#ff9d5c'), []);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;

    // 1. Advance smooth sky weather crossfade
    if (weatherMixRef.current < 1) {
      weatherMixRef.current = Math.min(1, weatherMixRef.current + dt * 0.95);
    }
    skyMaterial.uniforms.uTime.value = t;
    skyMaterial.uniforms.uWeatherMix.value = weatherMixRef.current;

    // 2. Realistic monsoon double-flash lightning cadence
    const isMonsoon = effectiveWeather === 'monsoon';
    if (isMonsoon) {
      nextLightningTimerRef.current -= dt;
      if (nextLightningTimerRef.current <= 0) {
        lightningPhaseRef.current = 0.001;
        // Pseudo-random natural storm gap 4.2s..9.4s
        nextLightningTimerRef.current =
          4.2 + ((Math.sin(t * 17.3) * 0.5 + 0.5) * 5.2);
      }

      if (lightningPhaseRef.current > 0) {
        lightningPhaseRef.current += dt;
        const p = lightningPhaseRef.current;
        let flash = 0;
        if (p < 0.07) {
          flash = p / 0.07;
        } else if (p < 0.18) {
          flash = 1.0 - ((p - 0.07) / 0.11) * 0.72;
        } else if (p < 0.25) {
          flash = 0.28 + ((p - 0.18) / 0.07) * 0.58;
        } else if (p < 0.58) {
          flash = Math.max(0, 0.86 * (1 - (p - 0.25) / 0.33));
        } else {
          lightningPhaseRef.current = 0;
          flash = 0;
        }
        lightningValRef.current = flash;
      } else {
        lightningValRef.current = Math.max(0, lightningValRef.current - dt * 5);
      }
    } else {
      lightningValRef.current = Math.max(0, lightningValRef.current - dt * 4);
      lightningPhaseRef.current = 0;
    }

    const lightning = lightningValRef.current;
    skyMaterial.uniforms.uLightning.value = lightning;

    // 3. Window rain & winter frost glass shader uniforms
    const targetRain = isMonsoon ? 1.0 : effectiveWeather === 'snow' ? 0.26 : 0.0;
    const targetFrost = effectiveWeather === 'snow' ? 0.96 : 0.0;
    const lerpSpeed = 1 - Math.exp(-3.2 * dt);

    rainGlassMaterial.uniforms.uTime.value = t;
    rainGlassMaterial.uniforms.uIntensity.value = THREE.MathUtils.lerp(
      rainGlassMaterial.uniforms.uIntensity.value as number,
      targetRain,
      lerpSpeed
    );
    rainGlassMaterial.uniforms.uFrost.value = THREE.MathUtils.lerp(
      rainGlassMaterial.uniforms.uFrost.value as number,
      targetFrost,
      lerpSpeed
    );
    rainGlassMaterial.uniforms.uLightning.value = lightning;

    targetRainTint.set(effectiveWeather === 'snow' ? '#dceeff' : '#b2d4f4');
    (rainGlassMaterial.uniforms.uTint.value as THREE.Color).lerp(
      targetRainTint,
      lerpSpeed
    );

    // 4. Exterior sky bounce & storm lightning pulse light
    if (lightningLightRef.current) {
      lightningLightRef.current.intensity = lightning * 5.2;
    }
    if (skyFillLightRef.current) {
      let targetFillIntensity = 0.72;
      switch (effectiveWeather) {
        case 'dusk':
          fillColorTarget.set('#ff9966');
          targetFillIntensity = 0.88;
          break;
        case 'monsoon':
          fillColorTarget.set('#5a7ba6');
          targetFillIntensity = 0.58;
          break;
        case 'snow':
          fillColorTarget.set('#b8d6f5');
          targetFillIntensity = 0.92;
          break;
        case 'night':
          fillColorTarget.set('#3d5a99');
          targetFillIntensity = 0.44;
          break;
        case 'golden':
          fillColorTarget.set('#ffcf78');
          targetFillIntensity = 1.15;
          break;
        case 'blackout':
          fillColorTarget.set('#1f3159');
          targetFillIntensity = 0.24;
          break;
      }
      if (isLoadShedding) {
        targetFillIntensity *= 0.55;
      }
      skyFillLightRef.current.color.lerp(fillColorTarget, lerpSpeed);
      skyFillLightRef.current.intensity = THREE.MathUtils.lerp(
        skyFillLightRef.current.intensity,
        targetFillIntensity,
        lerpSpeed
      );
    }

    // 5. Smoothly morph Lahore vs European window skyline silhouette
    if (pakSkylineRef.current && euroSkylineRef.current) {
      const pakTarget = isEuro ? 0.001 : 1;
      const euroTarget = isEuro ? 1 : 0.001;
      const nextPak = THREE.MathUtils.lerp(
        pakSkylineRef.current.scale.y,
        pakTarget,
        1 - Math.exp(-5.0 * dt)
      );
      const nextEuro = THREE.MathUtils.lerp(
        euroSkylineRef.current.scale.y,
        euroTarget,
        1 - Math.exp(-5.0 * dt)
      );
      pakSkylineRef.current.scale.y = nextPak;
      pakSkylineRef.current.visible = nextPak > 0.015;
      euroSkylineRef.current.scale.y = nextEuro;
      euroSkylineRef.current.visible = nextEuro > 0.015;
    }

    // 6. Animate exterior 3D particles (Rain / Snow / Golden Fireflies)
    rainStrengthRef.current = THREE.MathUtils.lerp(
      rainStrengthRef.current,
      isMonsoon ? 1 : 0,
      lerpSpeed
    );
    snowStrengthRef.current = THREE.MathUtils.lerp(
      snowStrengthRef.current,
      effectiveWeather === 'snow' ? 1 : 0,
      lerpSpeed
    );
    const wantsMotes =
      effectiveWeather === 'dusk' ||
      effectiveWeather === 'golden' ||
      effectiveWeather === 'night';
    moteStrengthRef.current = THREE.MathUtils.lerp(
      moteStrengthRef.current,
      wantsMotes ? 1 : 0,
      lerpSpeed
    );

    // 6a. Monsoon Rain Streaks
    if (rainMeshRef.current) {
      const rs = rainStrengthRef.current;
      rainMeshRef.current.visible = rs > 0.015;
      particleAssets.rainMat.opacity = rs * (0.48 + lightning * 0.35);
      if (rs > 0.015) {
        for (let i = 0; i < RAIN_COUNT; i++) {
          const p = rainData[i];
          p.y -= p.speed * dt;
          p.x -= p.speed * 0.2 * dt;
          if (p.y < -0.88) {
            p.y = 0.88;
            p.x = ((i * 0.371 + t * 0.13) % 1) * 2.25 - 1.125;
          }
          if (p.x < -1.16) p.x += 2.32;
          dummy.position.set(WIN_X + p.x, WIN_Y + p.y, p.z);
          dummy.rotation.set(0, 0, -0.19);
          dummy.scale.set(1, p.len * rs, 1);
          dummy.updateMatrix();
          rainMeshRef.current.setMatrixAt(i, dummy.matrix);
        }
        rainMeshRef.current.instanceMatrix.needsUpdate = true;
      }
    }

    // 6b. European Snowflakes
    if (snowMeshRef.current) {
      const ss = snowStrengthRef.current;
      snowMeshRef.current.visible = ss > 0.015;
      particleAssets.snowMat.opacity = ss * 0.78;
      if (ss > 0.015) {
        for (let i = 0; i < SNOW_COUNT; i++) {
          const p = snowData[i];
          p.y -= p.speed * dt;
          if (p.y < -0.86) {
            p.y = 0.86;
          }
          const driftX = Math.sin(t * 1.15 + p.phase) * p.sway;
          const driftZ = Math.cos(t * 0.8 + p.phase) * 0.025;
          dummy.position.set(WIN_X + p.x + driftX, WIN_Y + p.y, p.z + driftZ);
          dummy.rotation.set(0, 0, t * 0.6 + p.phase);
          const sc = p.size * ss;
          dummy.scale.set(sc, sc, sc);
          dummy.updateMatrix();
          snowMeshRef.current.setMatrixAt(i, dummy.matrix);
        }
        snowMeshRef.current.instanceMatrix.needsUpdate = true;
      }
    }

    // 6c. Dusk / Golden / Night Exterior Fireflies & Dust Motes
    if (moteMeshRef.current) {
      const ms = moteStrengthRef.current;
      moteMeshRef.current.visible = ms > 0.015;
      if (ms > 0.015) {
        targetMoteColor.set(
          effectiveWeather === 'night'
            ? '#93c5fd'
            : effectiveWeather === 'golden'
              ? '#fde68a'
              : '#ffb870'
        );
        particleAssets.moteMat.color.lerp(targetMoteColor, lerpSpeed);
        particleAssets.moteMat.opacity = ms * 0.65;
        for (let i = 0; i < MOTES_COUNT; i++) {
          const m = moteData[i];
          const ox = Math.sin(t * m.speed + m.phase) * m.radius;
          const oy = Math.cos(t * (m.speed * 0.82) + m.phase * 1.3) * m.radius;
          const pulse = 0.45 + 0.55 * Math.sin(t * 2.4 + m.phase * 2.1);
          const sc = m.size * pulse * ms;
          dummy.position.set(WIN_X + m.x + ox, WIN_Y + m.y + oy, m.z);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(sc, sc, sc);
          dummy.updateMatrix();
          moteMeshRef.current.setMatrixAt(i, dummy.matrix);
        }
        moteMeshRef.current.instanceMatrix.needsUpdate = true;
      }
    }
  });

  return (
    <group name="weather-sky-system">
      {/* Recessed Exterior Architectural Light-Box Shroud (seals sky vista cleanly in 360° orbit) */}
      <group position={[WIN_X, WIN_Y, -3.11]}>
        {/* Dark outer back plate behind sky shader so rear view looks like a sleek museum diorama */}
        <mesh position={[0, 0, -0.095]}>
          <boxGeometry args={[2.56, 1.98, 0.04]} />
          <meshStandardMaterial color="#0d111a" roughness={0.85} metalness={0.2} />
        </mesh>
        {/* Top shroud */}
        <mesh position={[0, 0.97, 0]}>
          <boxGeometry args={[2.56, 0.04, 0.2]} />
          <meshStandardMaterial color="#0f141e" roughness={0.85} metalness={0.2} />
        </mesh>
        {/* Bottom shroud */}
        <mesh position={[0, -0.97, 0]}>
          <boxGeometry args={[2.56, 0.04, 0.2]} />
          <meshStandardMaterial color="#0f141e" roughness={0.85} metalness={0.2} />
        </mesh>
        {/* Left shroud */}
        <mesh position={[-1.26, 0, 0]}>
          <boxGeometry args={[0.04, 1.94, 0.2]} />
          <meshStandardMaterial color="#0f141e" roughness={0.85} metalness={0.2} />
        </mesh>
        {/* Right shroud */}
        <mesh position={[1.26, 0, 0]}>
          <boxGeometry args={[0.04, 1.94, 0.2]} />
          <meshStandardMaterial color="#0f141e" roughness={0.85} metalness={0.2} />
        </mesh>
      </group>

      {/* Main Animated Procedural Sky Vista Panel */}
      <mesh
        position={[WIN_X, WIN_Y, -3.15]}
        material={skyMaterial}
        renderOrder={0}
      >
        <planeGeometry args={[2.52, 1.94]} />
      </mesh>

      {/* Parallax Exterior Distant Rooftop Silhouettes (Lahore vs Europe) */}
      <group position={[WIN_X, WIN_Y - WIN_H * 0.5, -3.115]}>
        {/* Lahore Rooftop & Minaret Distant Silhouette */}
        <group ref={pakSkylineRef}>
          {/* Low neighborhood rooftop blocks */}
          <mesh position={[-0.78, 0.14, 0]}>
            <boxGeometry args={[0.58, 0.28, 0.02]} />
            <meshBasicMaterial color="#12101d" />
          </mesh>
          {/* Classic rooftop water tank */}
          <mesh position={[-0.86, 0.34, 0]}>
            <cylinderGeometry args={[0.055, 0.055, 0.12, 10]} />
            <meshBasicMaterial color="#151324" />
          </mesh>
          {/* Distant mosque dome & twin minarets */}
          <mesh position={[-0.12, 0.13, 0]}>
            <boxGeometry args={[0.48, 0.26, 0.02]} />
            <meshBasicMaterial color="#100e1b" />
          </mesh>
          <mesh position={[-0.12, 0.28, 0]}>
            <sphereGeometry args={[0.13, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
            <meshBasicMaterial color="#141122" />
          </mesh>
          <mesh position={[-0.36, 0.36, 0]}>
            <cylinderGeometry args={[0.02, 0.026, 0.44, 8]} />
            <meshBasicMaterial color="#131020" />
          </mesh>
          <mesh position={[0.12, 0.36, 0]}>
            <cylinderGeometry args={[0.02, 0.026, 0.44, 8]} />
            <meshBasicMaterial color="#131020" />
          </mesh>
          {/* Neighboring flat terrace & glowing warm apartment windows */}
          <mesh position={[0.68, 0.19, 0]}>
            <boxGeometry args={[0.74, 0.38, 0.02]} />
            <meshBasicMaterial color="#110f1d" />
          </mesh>
          <mesh position={[0.54, 0.24, 0.012]}>
            <planeGeometry args={[0.055, 0.075]} />
            <meshBasicMaterial
              color={isLoadShedding ? '#3d2a16' : '#ffbf69'}
              transparent
              opacity={isLoadShedding ? 0.35 : 0.78}
            />
          </mesh>
          <mesh position={[0.72, 0.24, 0.012]}>
            <planeGeometry args={[0.055, 0.075]} />
            <meshBasicMaterial
              color={isLoadShedding ? '#281d12' : '#ffd28a'}
              transparent
              opacity={isLoadShedding ? 0.22 : 0.65}
            />
          </mesh>
          <mesh position={[-0.66, 0.16, 0.012]}>
            <planeGeometry args={[0.05, 0.06]} />
            <meshBasicMaterial
              color={isLoadShedding ? '#2c1f14' : '#ffa952'}
              transparent
              opacity={isLoadShedding ? 0.25 : 0.7}
            />
          </mesh>
        </group>

        {/* European Pitched Roofs & Attic Dormers Silhouette */}
        <group ref={euroSkylineRef} scale={[1, 0.001, 1]} visible={false}>
          <mesh position={[-0.72, 0.16, 0]}>
            <boxGeometry args={[0.64, 0.32, 0.02]} />
            <meshBasicMaterial color="#141c28" />
          </mesh>
          <mesh position={[-0.72, 0.42, 0]} rotation={[0, 0, 0]}>
            <coneGeometry args={[0.46, 0.26, 4]} />
            <meshBasicMaterial color="#182230" />
          </mesh>
          <mesh position={[0.04, 0.19, 0]}>
            <boxGeometry args={[0.74, 0.38, 0.02]} />
            <meshBasicMaterial color="#111824" />
          </mesh>
          <mesh position={[0.04, 0.49, 0]}>
            <coneGeometry args={[0.52, 0.3, 4]} />
            <meshBasicMaterial color="#16202e" />
          </mesh>
          <mesh position={[0.76, 0.15, 0]}>
            <boxGeometry args={[0.62, 0.3, 0.02]} />
            <meshBasicMaterial color="#151d2b" />
          </mesh>
          {/* Warm cozy European attic window glow */}
          <mesh position={[-0.08, 0.24, 0.012]}>
            <planeGeometry args={[0.06, 0.085]} />
            <meshBasicMaterial color="#ffd58a" transparent opacity={0.85} />
          </mesh>
          <mesh position={[0.14, 0.24, 0.012]}>
            <planeGeometry args={[0.06, 0.085]} />
            <meshBasicMaterial color="#ffbe6b" transparent opacity={0.72} />
          </mesh>
          <mesh position={[0.72, 0.18, 0.012]}>
            <planeGeometry args={[0.055, 0.08]} />
            <meshBasicMaterial color="#ffe2a8" transparent opacity={0.8} />
          </mesh>
        </group>
      </group>

      {/* Exterior 3D Weather Particles (between glass pane and sky backdrop) */}
      <instancedMesh
        ref={rainMeshRef}
        args={[particleAssets.rainGeo, particleAssets.rainMat, RAIN_COUNT]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={snowMeshRef}
        args={[particleAssets.snowGeo, particleAssets.snowMat, SNOW_COUNT]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={moteMeshRef}
        args={[particleAssets.moteGeo, particleAssets.moteMat, MOTES_COUNT]}
        frustumCulled={false}
      />

      {/* Window Glass Pane: Animated Raindrop Streaks & Winter Rim Frost Shader */}
      <mesh
        position={[WIN_X, WIN_Y, -2.89]}
        material={rainGlassMaterial}
        renderOrder={2}
      >
        <planeGeometry args={[WIN_W - 0.08, WIN_H - 0.08]} />
      </mesh>

      {/* Subtle Crisp Architectural Glass Specular Layer */}
      <mesh position={[WIN_X, WIN_Y, -2.885]} renderOrder={1}>
        <planeGeometry args={[WIN_W - 0.08, WIN_H - 0.08]} />
        <meshPhysicalMaterial
          color="#d8ecff"
          transparent
          opacity={0.07}
          roughness={0.06}
          metalness={0.12}
          reflectivity={0.9}
          depthWrite={false}
        />
      </mesh>

      {/* Exterior Sky Atmospheric Window Spill Light */}
      <pointLight
        ref={skyFillLightRef}
        position={[WIN_X, WIN_Y + 0.15, -2.52]}
        color="#ff9966"
        intensity={0.85}
        distance={6.2}
        decay={1.8}
      />

      {/* Monsoon Lightning Storm Exterior Pulse Light */}
      <pointLight
        ref={lightningLightRef}
        position={[WIN_X, WIN_Y + 0.28, -2.42]}
        color="#c4e0ff"
        intensity={0}
        distance={8.5}
        decay={1.5}
      />
    </group>
  );
};

export default WeatherSky;
