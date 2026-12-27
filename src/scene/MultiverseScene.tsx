import React, { Suspense, useEffect, useMemo, useRef, type ComponentRef } from 'react';
import { ContactShadows, Environment, Lightformer, OrbitControls } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import { audioEngine } from '../audio/audioEngine';
import {
  CAREER_PATHS,
  computeStatsForTimeline,
  formatPKR,
  getSnapshotForProgress,
} from '../data/paths';
import { useMultiverseStore } from '../store/useMultiverseStore';
import type {
  CameraPreset,
  CareerPathId,
  LaptopScreenMode,
  RoomTheme,
  WeatherMode,
} from '../types/multiverse';
import { CeilingFan } from './CeilingFan';
import { DecisionArtifacts } from './DecisionArtifacts';
import { HeroDesk } from './HeroDesk';
import { MorphingProps } from './MorphingProps';
import { QuantumPortal } from './QuantumPortal';
import { RoomShell } from './RoomShell';
import { WeatherSky } from './WeatherSky';

export interface DioramaOverrideState {
  pathId: CareerPathId | null;
  yearProgress: number;
  isLoadShedding?: boolean;
  fanSpeed?: number;
  deskLampOn?: boolean;
  compact?: boolean;
}

export interface MultiverseDioramaProps {
  overrideState?: DioramaOverrideState;
}

interface LightingTarget {
  bg: string;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  keyColor: string;
  keyIntensity: number;
  fillColor: string;
  fillIntensity: number;
  ceilingColor: string;
  ceilingIntensity: number;
}

function getLightingTarget(
  weather: WeatherMode,
  roomTheme: RoomTheme,
  isLoadShedding: boolean
): LightingTarget {
  if (isLoadShedding || weather === 'blackout') {
    return {
      bg: '#03040a',
      hemiSky: '#16213d',
      hemiGround: '#08060a',
      hemiIntensity: 0.24,
      keyColor: '#3a5588',
      keyIntensity: 0.35,
      fillColor: '#1e293b',
      fillIntensity: 0.22,
      ceilingColor: '#ff7b47',
      ceilingIntensity: 0.14,
    };
  }

  let base: LightingTarget;
  switch (weather) {
    case 'golden':
      base = {
        bg: '#0c0a14',
        hemiSky: '#ffe3b3',
        hemiGround: '#3e291d',
        hemiIntensity: 0.78,
        keyColor: '#ffd494',
        keyIntensity: 1.75,
        fillColor: '#ffad66',
        fillIntensity: 0.62,
        ceilingColor: '#ffecd1',
        ceilingIntensity: 0.92,
      };
      break;
    case 'snow':
      base = {
        bg: '#080c15',
        hemiSky: '#c7dff5',
        hemiGround: '#242d3b',
        hemiIntensity: 0.74,
        keyColor: '#dbeeff',
        keyIntensity: 1.48,
        fillColor: '#8ab8e6',
        fillIntensity: 0.56,
        ceilingColor: '#f3e7d3',
        ceilingIntensity: 0.85,
      };
      break;
    case 'monsoon':
      base = {
        bg: '#050812',
        hemiSky: '#637a9c',
        hemiGround: '#1a1c26',
        hemiIntensity: 0.54,
        keyColor: '#98b4d8',
        keyIntensity: 1.05,
        fillColor: '#4c658a',
        fillIntensity: 0.45,
        ceilingColor: '#ffd9a8',
        ceilingIntensity: 0.88,
      };
      break;
    case 'night':
      base = {
        bg: '#040610',
        hemiSky: '#41558c',
        hemiGround: '#15141e',
        hemiIntensity: 0.46,
        keyColor: '#8da9e8',
        keyIntensity: 0.95,
        fillColor: '#4e5f9c',
        fillIntensity: 0.42,
        ceilingColor: '#ffdaa6',
        ceilingIntensity: 0.82,
      };
      break;
    case 'dusk':
    default:
      base = {
        bg: '#080712',
        hemiSky: '#d9918c',
        hemiGround: '#2a1f1c',
        hemiIntensity: 0.68,
        keyColor: '#ffbe82',
        keyIntensity: 1.55,
        fillColor: '#9c78c4',
        fillIntensity: 0.54,
        ceilingColor: '#ffdfba',
        ceilingIntensity: 0.94,
      };
      break;
  }

  // Subtle architectural mood refinements per RoomTheme
  if (roomTheme === 'tech_battlestation' || roomTheme === 'startup_loft') {
    base.ceilingIntensity *= 0.68;
    base.hemiIntensity *= 0.86;
  } else if (roomTheme === 'hospital_grind') {
    base.ceilingColor = '#dcf5f0';
    base.ceilingIntensity *= 1.05;
  } else if (roomTheme === 'commissioner_office') {
    base.ceilingColor = '#ffdf9e';
    base.keyIntensity *= 1.08;
  }

  return base;
}

// ============================================================================
// Subtle Floating Ambient Dust Motes Inside Room Volume
// ============================================================================

const DUST_COUNT = 75;

const AmbientDustMotes: React.FC<{
  accentColor: string;
  isLoadShedding: boolean;
  compact: boolean;
}> = ({ accentColor, isLoadShedding, compact }) => {
  const pointsRef = useRef<THREE.Points>(null);

  const count = compact ? 32 : DUST_COUNT;

  const { geometry, seeds } = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const seedList: Array<{
      x: number;
      y: number;
      z: number;
      phase: number;
      speed: number;
    }> = [];

    for (let i = 0; i < count; i++) {
      // Deterministic Halton-like spread inside room volume
      const rx = ((i * 73 + 17) % 100) / 100;
      const ry = ((i * 41 + 29) % 100) / 100;
      const rz = ((i * 89 + 11) % 100) / 100;

      const x = -2.4 + rx * 4.8;
      const y = 0.35 + ry * 2.95;
      const z = -2.2 + rz * 4.2;

      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;

      seedList.push({
        x,
        y,
        z,
        phase: i * 1.13,
        speed: 0.22 + (i % 7) * 0.05,
      });
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return { geometry: geo, seeds: seedList };
  }, [count]);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  useFrame(({ clock }) => {
    if (!pointsRef.current) return;
    const t = clock.getElapsedTime();
    const attr = geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < seeds.length; i++) {
      const s = seeds[i];
      const dx = Math.sin(t * s.speed + s.phase) * 0.08;
      const dy = Math.cos(t * s.speed * 0.8 + s.phase * 1.3) * 0.06;
      const dz = Math.sin(t * s.speed * 0.7 - s.phase) * 0.08;
      attr.setXYZ(i, s.x + dx, s.y + dy, s.z + dz);
    }
    attr.needsUpdate = true;
  });

  return (
    <points ref={pointsRef} geometry={geometry}>
      <pointsMaterial
        color={isLoadShedding ? '#64748b' : accentColor}
        size={0.022}
        transparent
        opacity={isLoadShedding ? 0.18 : 0.36}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        sizeAttenuation
      />
    </points>
  );
};

// ============================================================================
// Dynamic Lerped Cinematic Lighting Rig
// ============================================================================

const DynamicLightingRig: React.FC<{
  weather: WeatherMode;
  roomTheme: RoomTheme;
  isLoadShedding: boolean;
  accentColor: string;
  compact: boolean;
}> = ({ weather, roomTheme, isLoadShedding, accentColor, compact }) => {
  const hemiRef = useRef<THREE.HemisphereLight>(null);
  const keyLightRef = useRef<THREE.DirectionalLight>(null);
  const fillLightRef = useRef<THREE.DirectionalLight>(null);
  const ceilingLightRef = useRef<THREE.PointLight>(null);
  const accentRimRef = useRef<THREE.PointLight>(null);

  const target = useMemo(
    () => getLightingTarget(weather, roomTheme, isLoadShedding),
    [weather, roomTheme, isLoadShedding]
  );

  const tmpColor = useMemo(() => new THREE.Color(), []);
  const accentCol = useMemo(() => new THREE.Color(accentColor), [accentColor]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const k = 1 - Math.exp(-3.8 * dt);

    if (hemiRef.current) {
      tmpColor.set(target.hemiSky);
      hemiRef.current.color.lerp(tmpColor, k);
      tmpColor.set(target.hemiGround);
      hemiRef.current.groundColor.lerp(tmpColor, k);
      hemiRef.current.intensity = THREE.MathUtils.lerp(
        hemiRef.current.intensity,
        target.hemiIntensity,
        k
      );
    }

    if (keyLightRef.current) {
      tmpColor.set(target.keyColor);
      keyLightRef.current.color.lerp(tmpColor, k);
      keyLightRef.current.intensity = THREE.MathUtils.lerp(
        keyLightRef.current.intensity,
        target.keyIntensity,
        k
      );
    }

    if (fillLightRef.current) {
      tmpColor.set(target.fillColor);
      fillLightRef.current.color.lerp(tmpColor, k);
      fillLightRef.current.intensity = THREE.MathUtils.lerp(
        fillLightRef.current.intensity,
        target.fillIntensity,
        k
      );
    }

    if (ceilingLightRef.current) {
      tmpColor.set(target.ceilingColor);
      ceilingLightRef.current.color.lerp(tmpColor, k);
      ceilingLightRef.current.intensity = THREE.MathUtils.lerp(
        ceilingLightRef.current.intensity,
        target.ceilingIntensity,
        k
      );
    }

    if (accentRimRef.current) {
      accentRimRef.current.color.lerp(accentCol, k);
      const rimTarget = isLoadShedding ? 0.25 : 0.72;
      accentRimRef.current.intensity = THREE.MathUtils.lerp(
        accentRimRef.current.intensity,
        rimTarget,
        k
      );
    }
  });

  return (
    <>
      <hemisphereLight
        ref={hemiRef}
        args={[target.hemiSky, target.hemiGround, target.hemiIntensity]}
      />

      {/* Primary Key Shadow Light (Cutaway Front-Right Hero Angle) */}
      <directionalLight
        ref={keyLightRef}
        position={[4.6, 6.2, 4.4]}
        color={target.keyColor}
        intensity={target.keyIntensity}
        castShadow={!compact}
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={1}
        shadow-camera-far={18}
        shadow-camera-left={-5.2}
        shadow-camera-right={5.2}
        shadow-camera-top={5.2}
        shadow-camera-bottom={-5.2}
        shadow-bias={-0.0004}
        shadow-normalBias={0.024}
      />

      {/* Secondary Atmospheric Window Back-Fill Directional Light */}
      <directionalLight
        ref={fillLightRef}
        position={[-3.4, 3.8, -4.5]}
        color={target.fillColor}
        intensity={target.fillIntensity}
      />

      {/* Interior Warm Room Ceiling Fill */}
      <pointLight
        ref={ceilingLightRef}
        position={[0.1, 3.15, -0.25]}
        color={target.ceilingColor}
        intensity={target.ceilingIntensity}
        distance={9.5}
        decay={1.8}
      />

      {/* Subtle Multiverse Accent Edge Rim Fill */}
      <pointLight
        ref={accentRimRef}
        position={[2.5, 2.0, 2.5]}
        color={accentColor}
        intensity={0.72}
        distance={7.0}
        decay={2.0}
      />
    </>
  );
};

// ============================================================================
// EXPORT 1: Self-Contained Reusable 3D Diorama (`MultiverseDiorama`)
// ============================================================================

export const MultiverseDiorama: React.FC<MultiverseDioramaProps> = ({ overrideState }) => {
  const storeActivePath = useMultiverseStore((s) => s.activePath);
  const storeYearProgress = useMultiverseStore((s) => s.yearProgress);
  const storeIsLoadShedding = useMultiverseStore((s) => s.isLoadShedding);
  const storeFanSpeed = useMultiverseStore((s) => s.fanSpeed);
  const storeDeskLampOn = useMultiverseStore((s) => s.deskLampOn);
  const storeChaiSips = useMultiverseStore((s) => s.chaiSips);
  const storeModifiers = useMultiverseStore((s) => s.modifiers);
  const storeHoveredArtifact = useMultiverseStore((s) => s.hoveredArtifact);
  const storePortalBurstTick = useMultiverseStore((s) => s.portalBurstTick);
  const triggerPortalBurst = useMultiverseStore((s) => s.triggerPortalBurst);
  const returnToHub = useMultiverseStore((s) => s.returnToHub);

  const isOverride = Boolean(overrideState);
  const interactive = !isOverride;
  const compact = overrideState?.compact ?? false;

  const activePath = isOverride ? (overrideState!.pathId ?? null) : storeActivePath;
  const yearProgress = isOverride ? overrideState!.yearProgress : storeYearProgress;
  const isLoadShedding = isOverride
    ? (overrideState!.isLoadShedding ?? false)
    : storeIsLoadShedding;
  const fanSpeed = isOverride ? (overrideState!.fanSpeed ?? 2) : storeFanSpeed;
  const deskLampOn = isOverride ? (overrideState!.deskLampOn ?? true) : storeDeskLampOn;
  const chaiSips = isOverride ? 0 : storeChaiSips;

  const derived = useMemo(() => {
    if (activePath) {
      const pathCfg = CAREER_PATHS[activePath];
      const snapshot = getSnapshotForProgress(activePath, yearProgress);
      const stats = computeStatsForTimeline(
        activePath,
        yearProgress,
        isOverride ? undefined : storeModifiers
      );
      return {
        roomTheme: snapshot.roomTheme as RoomTheme,
        weather: (isLoadShedding ? 'blackout' : snapshot.weather) as WeatherMode,
        laptopMode: snapshot.laptopMode as LaptopScreenMode,
        age: 18 + yearProgress,
        incomeText: formatPKR(stats.monthlyIncomePKR),
        accentColor: pathCfg.accentColor,
        secondaryColor: pathCfg.secondaryColor,
      };
    }

    const hoverCfg = !isOverride && storeHoveredArtifact ? CAREER_PATHS[storeHoveredArtifact] : null;
    return {
      roomTheme: 'pak_student' as RoomTheme,
      weather: (isLoadShedding ? 'blackout' : 'dusk') as WeatherMode,
      laptopMode: 'fsc_notes' as LaptopScreenMode,
      age: 18,
      incomeText: 'PKR 0',
      accentColor: hoverCfg ? hoverCfg.accentColor : '#22d3ee',
      secondaryColor: hoverCfg ? hoverCfg.secondaryColor : '#a855f7',
    };
  }, [activePath, yearProgress, isLoadShedding, isOverride, storeModifiers, storeHoveredArtifact]);

  const hubMode = activePath === null;

  return (
    <group name="multiverse-diorama">
      {/* Studio Procedural IBL Environment (100% offline Lightformers for crisp PBR metals) */}
      <Environment resolution={compact ? 128 : 256} frames={1}>
        <Lightformer
          form="rect"
          intensity={1.5}
          color="#ffe6cc"
          position={[0, 6, 1]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[8, 6, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.15}
          color="#8ecae6"
          position={[-6, 2.5, -2]}
          rotation={[0, Math.PI / 2, 0]}
          scale={[6, 4, 1]}
        />
        <Lightformer
          form="circle"
          intensity={1.2}
          color="#c084fc"
          position={[5, 3, 4]}
          rotation={[0, -Math.PI / 3, 0]}
          scale={[4, 4, 1]}
        />
        <Lightformer
          form="ring"
          intensity={0.7}
          color="#fbbf24"
          position={[0, -4, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[8, 8, 1]}
        />
      </Environment>

      {/* Dynamic Weather & Theme Lighting Rig */}
      <DynamicLightingRig
        weather={derived.weather}
        roomTheme={derived.roomTheme}
        isLoadShedding={isLoadShedding}
        accentColor={derived.accentColor}
        compact={compact}
      />

      {/* Window Sky Dome, Rain/Snow Glass & Exterior Atmospheric Particles */}
      <WeatherSky
        roomTheme={derived.roomTheme}
        weather={derived.weather}
        yearProgress={yearProgress}
        fanSpeed={fanSpeed}
        isLoadShedding={isLoadShedding}
        accentColor={derived.accentColor}
        interactive={interactive}
      />

      {/* Architectural Room Shell, Floor, Rug, Bed, Wall Posters, UPS & Fan Regulator */}
      <RoomShell
        roomTheme={derived.roomTheme}
        weather={derived.weather}
        yearProgress={yearProgress}
        fanSpeed={fanSpeed}
        isLoadShedding={isLoadShedding}
        accentColor={derived.accentColor}
        interactive={interactive}
      />

      {/* Morphing Pakistani Ceiling Fan / Overclock Turbine / Chandelier */}
      <CeilingFan
        roomTheme={derived.roomTheme}
        weather={derived.weather}
        yearProgress={yearProgress}
        fanSpeed={fanSpeed}
        isLoadShedding={isLoadShedding}
        accentColor={derived.accentColor}
        interactive={interactive}
      />

      {/* Career-Specific Morphing Room Props */}
      <MorphingProps
        roomTheme={derived.roomTheme}
        weather={derived.weather}
        yearProgress={yearProgress}
        fanSpeed={fanSpeed}
        isLoadShedding={isLoadShedding}
        accentColor={derived.accentColor}
        interactive={interactive}
      />

      {/* Micro-Detailed Walnut Hero Study Desk, Battlestation, Chai, Lamp, Books & Chair */}
      <HeroDesk
        roomTheme={derived.roomTheme}
        laptopMode={derived.laptopMode}
        age={derived.age}
        incomeText={derived.incomeText}
        deskLampOn={deskLampOn}
        isLoadShedding={isLoadShedding}
        yearProgress={yearProgress}
        activePath={activePath}
        accentColor={derived.accentColor}
        chaiSips={chaiSips}
        interactive={interactive}
      />

      {/* Swirling GLSL Quantum Portal Vortex / Audio-Reactive Quantum Crystal Core */}
      {!compact && (
        <QuantumPortal
          hubMode={hubMode}
          primaryColor={derived.accentColor}
          secondaryColor={derived.secondaryColor}
          portalBurstTick={isOverride ? 0 : storePortalBurstTick}
          isLoadShedding={isLoadShedding}
          interactive={interactive}
          onPortalPulse={interactive ? triggerPortalBurst : undefined}
          onReturnToHub={interactive ? returnToHub : undefined}
        />
      )}

      {/* 5 Museum-Grade Sculpted Orbiting Decision Artifacts (Hub Mode Only) */}
      {!compact && <DecisionArtifacts visible={hubMode} interactive={interactive} />}

      {/* Soft Architectural Floor Grounding Contact Shadows */}
      <ContactShadows
        position={[0, 0.003, -0.15]}
        opacity={isLoadShedding ? 0.25 : 0.48}
        scale={9.2}
        blur={2.15}
        far={3.6}
        resolution={compact ? 256 : 512}
        frames={compact ? 1 : Infinity}
      />

      {/* Subtle Floating Atmospheric Dust Motes */}
      <AmbientDustMotes
        accentColor={derived.accentColor}
        isLoadShedding={isLoadShedding}
        compact={compact}
      />
    </group>
  );
};

// ============================================================================
// Camera Rig with Smooth Preset Glide + Damped OrbitControls
// ============================================================================

const CAMERA_PRESET_TARGETS: Record<
  CameraPreset,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  overview: {
    pos: [5.55, 3.65, 5.65],
    target: [0.05, 1.32, -0.35],
  },
  desk: {
    pos: [0.58, 1.72, -0.25],
    target: [0.35, 1.05, -2.18],
  },
  window: {
    pos: [0.28, 2.08, -0.08],
    target: [-0.75, 2.04, -2.85],
  },
  portal: {
    pos: [1.95, 2.02, 3.65],
    target: [0.55, 1.66, 0.65],
  },
  ceiling: {
    pos: [1.8, 1.52, 2.45],
    target: [0.0, 3.24, 0.0],
  },
};

const CameraRig: React.FC = () => {
  const controlsRef = useRef<ComponentRef<typeof OrbitControls>>(null);
  const { camera } = useThree();

  const cameraPreset = useMultiverseStore((s) => s.cameraPreset);
  const activePath = useMultiverseStore((s) => s.activePath);

  const transitioningRef = useRef(true);
  const goalPosRef = useRef(new THREE.Vector3(...CAMERA_PRESET_TARGETS.overview.pos));
  const goalTargetRef = useRef(new THREE.Vector3(...CAMERA_PRESET_TARGETS.overview.target));

  useEffect(() => {
    if (cameraPreset === 'portal' && activePath !== null) {
      goalPosRef.current.set(1.65, 1.25, 3.35);
      goalTargetRef.current.set(0.55, 0.64, 1.88);
    } else {
      const spec = CAMERA_PRESET_TARGETS[cameraPreset] ?? CAMERA_PRESET_TARGETS.overview;
      goalPosRef.current.set(...spec.pos);
      goalTargetRef.current.set(...spec.target);
    }
    transitioningRef.current = true;
  }, [cameraPreset, activePath]);

  useFrame((_, rawDelta) => {
    const controls = controlsRef.current;
    if (!controls) return;

    if (transitioningRef.current) {
      const dt = Math.min(rawDelta, 0.05);
      const alpha = 1 - Math.exp(-4.4 * dt);

      camera.position.lerp(goalPosRef.current, alpha);
      controls.target.lerp(goalTargetRef.current, alpha);
      controls.update();

      const posDist = camera.position.distanceTo(goalPosRef.current);
      const tgtDist = controls.target.distanceTo(goalTargetRef.current);
      if (posDist < 0.025 && tgtDist < 0.025) {
        transitioningRef.current = false;
      }
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.065}
      rotateSpeed={0.68}
      zoomSpeed={0.8}
      panSpeed={0.6}
      minDistance={1.45}
      maxDistance={12.2}
      minPolarAngle={0.22}
      maxPolarAngle={Math.PI * 0.49}
      onStart={() => {
        transitioningRef.current = false;
      }}
    />
  );
};

// ============================================================================
// Internal Timeline Ticker (Drives Continuous Age 18 -> 28 Playback)
// ============================================================================

const TimelineTicker: React.FC = () => {
  useFrame((_, rawDelta) => {
    const state = useMultiverseStore.getState();
    if (!state.isPlaying) return;
    const dt = Math.min(rawDelta, 0.1);
    state.advanceTime(dt * 0.45 * state.playbackSpeed);
  });
  return null;
};

// ============================================================================
// EXPORT 2: Primary Full-Screen R3F Canvas (`MultiverseScene`)
// ============================================================================

export const MultiverseScene: React.FC = () => {
  const activePath = useMultiverseStore((s) => s.activePath);
  const yearProgress = useMultiverseStore((s) => s.yearProgress);
  const isPlaying = useMultiverseStore((s) => s.isPlaying);
  const activeDilemma = useMultiverseStore((s) => s.activeDilemma);
  const parallelMode = useMultiverseStore((s) => s.parallelMode);
  const fanSpeed = useMultiverseStore((s) => s.fanSpeed);
  const isLoadShedding = useMultiverseStore((s) => s.isLoadShedding);
  const soundEnabled = useMultiverseStore((s) => s.soundEnabled);
  const voiceEnabled = useMultiverseStore((s) => s.voiceEnabled);
  const setActiveSubtitle = useMultiverseStore((s) => s.setActiveSubtitle);

  const integerYearIndex = Math.min(10, Math.max(0, Math.floor(yearProgress + 0.0001)));

  const activeSnapshot = useMemo(
    () => (activePath ? getSnapshotForProgress(activePath, integerYearIndex) : null),
    [activePath, integerYearIndex]
  );

  const effectiveRoomTheme: RoomTheme = activeSnapshot ? activeSnapshot.roomTheme : 'pak_student';
  const effectiveWeather: WeatherMode = isLoadShedding
    ? 'blackout'
    : activeSnapshot
      ? activeSnapshot.weather
      : 'dusk';

  // Keep AudioEngine mute/voice flags cleanly synced with Zustand toggles
  useEffect(() => {
    audioEngine.setSoundEnabled(soundEnabled);
  }, [soundEnabled]);

  useEffect(() => {
    audioEngine.setVoiceEnabled(voiceEnabled);
  }, [voiceEnabled]);

  // Morph procedural ambience whenever weather, roomTheme, fanSpeed, or load-shedding changes
  useEffect(() => {
    audioEngine.setAmbience(effectiveWeather, effectiveRoomTheme, fanSpeed, isLoadShedding);
  }, [effectiveWeather, effectiveRoomTheme, fanSpeed, isLoadShedding]);

  // Trigger milestone voice narration ONCE whenever integer yearIndex advances during playback
  const lastSpokenMilestoneRef = useRef<string | null>(null);

  useEffect(() => {
    if (!activePath) {
      lastSpokenMilestoneRef.current = null;
      return;
    }
    if (!isPlaying || activeDilemma || parallelMode) return;
    // Let path.introVoice play undisturbed at year 0 right after entering a timeline
    if (integerYearIndex === 0) return;

    const milestoneKey = `${activePath}:${integerYearIndex}`;
    if (lastSpokenMilestoneRef.current === milestoneKey) return;

    const voiceLine = activeSnapshot?.voiceLine;
    if (voiceLine) {
      lastSpokenMilestoneRef.current = milestoneKey;
      audioEngine.speak(voiceLine.text, voiceLine.persona, (sub) => setActiveSubtitle(sub));
    }
  }, [
    activePath,
    integerYearIndex,
    isPlaying,
    activeDilemma,
    parallelMode,
    activeSnapshot,
    setActiveSubtitle,
  ]);

  return (
    <div className="relative h-full w-full select-none">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [5.55, 3.65, 5.65], fov: 36, near: 0.1, far: 80 }}
        gl={{
          antialias: true,
          preserveDrawingBuffer: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08,
          powerPreference: 'high-performance',
        }}
      >
        <color attach="background" args={[isLoadShedding ? '#03040a' : '#070812']} />
        <fog attach="fog" args={[isLoadShedding ? '#03040a' : '#070812', 11.5, 28]} />

        <Suspense fallback={null}>
          <MultiverseDiorama />
          <CameraRig />
          <TimelineTicker />

          <EffectComposer multisampling={4}>
            <Bloom mipmapBlur luminanceThreshold={1.08} intensity={0.62} />
            <Vignette darkness={0.45} offset={0.28} />
          </EffectComposer>
        </Suspense>
      </Canvas>
    </div>
  );
};

export default MultiverseScene;
