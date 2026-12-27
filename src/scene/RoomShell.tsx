import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ThreeEvent, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { audioEngine } from '../audio/audioEngine';
import { getChaosLine } from '../audio/voiceScripts';
import { useMultiverseStore } from '../store/useMultiverseStore';
import type { RoomTheme, WeatherMode } from '../types/multiverse';
import {
  getAlarmClockTexture,
  getPakistaniRugTexture,
  getPlasterWallTextures,
  getPosterTexture,
  getWoodTextures,
  type PlasterTheme,
} from './textures';

export interface RoomShellProps {
  roomTheme: RoomTheme;
  weather: WeatherMode;
  yearProgress: number;
  fanSpeed: number;
  isLoadShedding: boolean;
  accentColor: string;
  interactive?: boolean;
}

function getPlasterThemeForRoom(roomTheme: RoomTheme): PlasterTheme {
  switch (roomTheme) {
    case 'euro_studio':
      return 'euro_grey';
    case 'hospital_grind':
      return 'hospital';
    case 'tech_battlestation':
    case 'startup_loft':
      return 'dark_loft';
    default:
      return 'warm';
  }
}

function getDuvetColorForRoom(roomTheme: RoomTheme): string {
  switch (roomTheme) {
    case 'pak_student':
      return '#284a5e';
    case 'hospital_grind':
      return '#385d5a';
    case 'tech_battlestation':
      return '#1d2438';
    case 'euro_studio':
      return '#cbc3b6';
    case 'css_fortress':
      return '#5c222d';
    case 'commissioner_office':
      return '#164636';
    case 'startup_loft':
      return '#272c38';
  }
}

function getWallTintForRoom(roomTheme: RoomTheme): string {
  switch (roomTheme) {
    case 'pak_student':
      return '#f6ecdc';
    case 'hospital_grind':
      return '#e6f4ef';
    case 'tech_battlestation':
      return '#c8d2e6';
    case 'euro_studio':
      return '#eef1f5';
    case 'css_fortress':
      return '#efe3ce';
    case 'commissioner_office':
      return '#f5ebd8';
    case 'startup_loft':
      return '#d4d9e4';
  }
}

function getFloorTintForRoom(roomTheme: RoomTheme): string {
  switch (roomTheme) {
    case 'euro_studio':
      return '#dce2e8';
    case 'startup_loft':
      return '#7c7066';
    case 'tech_battlestation':
      return '#9b8d80';
    case 'commissioner_office':
      return '#c29974';
    default:
      return '#e8d7be';
  }
}

function createAcDisplayTexture(tempText: string, active: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#070b10';
    ctx.fillRect(0, 0, 160, 64);
    if (active) {
      ctx.save();
      ctx.shadowColor = '#22d3ee';
      ctx.shadowBlur = 12;
      ctx.fillStyle = '#67e8f9';
      ctx.font = '700 34px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tempText, 80, 35);
      ctx.restore();
    } else {
      ctx.fillStyle = 'rgba(100, 116, 139, 0.25)';
      ctx.font = '700 28px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('--°C', 80, 35);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createUpsLcdTexture(isLoadShedding: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 192;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = isLoadShedding ? '#1f1206' : '#061a14';
    ctx.fillRect(0, 0, 192, 96);
    ctx.strokeStyle = isLoadShedding ? '#f59e0b' : '#10b981';
    ctx.lineWidth = 3;
    ctx.strokeRect(4, 4, 184, 88);

    ctx.fillStyle = isLoadShedding ? '#fbbf24' : '#34d399';
    ctx.font = '700 26px Consolas, monospace';
    ctx.fillText(isLoadShedding ? 'UPS 12.2V' : 'AC 224V', 18, 44);
    ctx.font = '600 15px Consolas, monospace';
    ctx.fillStyle = isLoadShedding ? '#fb7185' : '#6ee7b7';
    ctx.fillText(isLoadShedding ? 'BACKUP ACTIVE' : 'GRID CHARGING', 18, 74);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createModernRugTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#313742';
    ctx.fillRect(0, 0, 512, 512);

    // Subtle woven boucle texture lines
    for (let y = 0; y < 512; y += 3) {
      ctx.fillStyle = y % 6 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.06)';
      ctx.fillRect(0, y, 512, 1.5);
    }
    for (let x = 0; x < 512; x += 4) {
      ctx.fillStyle = 'rgba(255,255,255,0.02)';
      ctx.fillRect(x, 0, 1, 512);
    }

    // Minimalist Scandinavian architectural geometry
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.28)';
    ctx.lineWidth = 6;
    ctx.strokeRect(30, 30, 452, 452);

    ctx.strokeStyle = 'rgba(203, 213, 225, 0.18)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(30, 175);
    ctx.lineTo(482, 175);
    ctx.moveTo(30, 337);
    ctx.lineTo(482, 337);
    ctx.moveTo(190, 30);
    ctx.lineTo(190, 482);
    ctx.moveTo(322, 175);
    ctx.lineTo(322, 482);
    ctx.stroke();

    // Subtle warm charcoal accent block
    ctx.fillStyle = 'rgba(148, 163, 184, 0.1)';
    ctx.fillRect(190, 175, 132, 162);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function cloneTextureWithRepeat(
  source: THREE.CanvasTexture,
  rx: number,
  ry: number
): THREE.CanvasTexture {
  const clone = source.clone();
  clone.wrapS = THREE.RepeatWrapping;
  clone.wrapT = THREE.RepeatWrapping;
  clone.repeat.set(rx, ry);
  clone.needsUpdate = true;
  return clone;
}

export const RoomShell: React.FC<RoomShellProps> = ({
  roomTheme,
  weather,
  yearProgress,
  fanSpeed,
  isLoadShedding,
  accentColor,
  interactive = false,
}) => {
  const [hoverRegulator, setHoverRegulator] = useState(false);
  const [hoverUps, setHoverUps] = useState(false);

  const cycleFanSpeed = useMultiverseStore((s) => s.cycleFanSpeed);
  const overclockFan = useMultiverseStore((s) => s.overclockFan);
  const toggleLoadShedding = useMultiverseStore((s) => s.toggleLoadShedding);
  const setActiveSubtitle = useMultiverseStore((s) => s.setActiveSubtitle);

  useEffect(() => {
    if (!interactive) return;
    if (hoverRegulator || hoverUps) {
      document.body.style.cursor = 'pointer';
    }
    return () => {
      if (hoverRegulator || hoverUps) {
        document.body.style.cursor = 'auto';
      }
    };
  }, [hoverRegulator, hoverUps, interactive]);

  const handleRegulatorClick = useCallback(
    (e: ThreeEvent<MouseEvent>) => {
      if (!interactive) return;
      e.stopPropagation();
      audioEngine.unlock();
      const currentSpeed = useMultiverseStore.getState().fanSpeed;
      if (currentSpeed === 5) {
        overclockFan();
        audioEngine.playSfx('fan_overclock');
        const count = useMultiverseStore.getState().fanOverclocks;
        const cue = getChaosLine('fanOverclock', count - 1);
        audioEngine.speak(cue.text, cue.persona, (sub) => setActiveSubtitle(sub));
      } else {
        cycleFanSpeed();
        audioEngine.playSfx('click');
      }
    },
    [interactive, cycleFanSpeed, overclockFan, setActiveSubtitle]
  );

  const handleUpsClick = useCallback(
    (e: ThreeEvent<MouseEvent>) => {
      if (!interactive) return;
      e.stopPropagation();
      audioEngine.unlock();
      const willBeLoadShedding = !useMultiverseStore.getState().isLoadShedding;
      toggleLoadShedding();
      audioEngine.playSfx(willBeLoadShedding ? 'breaker_off' : 'breaker_on');
      const count = useMultiverseStore.getState().loadSheddings;
      const cue = getChaosLine(
        willBeLoadShedding ? 'loadShedding' : 'powerRestored',
        Math.max(0, count - 1)
      );
      audioEngine.speak(cue.text, cue.persona, (sub) => setActiveSubtitle(sub));
    },
    [interactive, toggleLoadShedding, setActiveSubtitle]
  );

  // Cached shared PBR textures from textures.ts (DO NOT dispose shared originals!)
  const walnutWood = useMemo(() => getWoodTextures('walnut'), []);
  const mahoganyWood = useMemo(() => getWoodTextures('mahogany'), []);
  const pakRugTex = useMemo(() => getPakistaniRugTexture(), []);

  // Cloned tiled floor textures (disposed cleanly on unmount)
  const floorOak = useMemo(() => {
    const base = getWoodTextures('oak');
    return {
      map: cloneTextureWithRepeat(base.map, 3.2, 2.9),
      bumpMap: cloneTextureWithRepeat(base.bumpMap, 3.2, 2.9),
      roughnessMap: cloneTextureWithRepeat(base.roughnessMap, 3.2, 2.9),
    };
  }, []);

  useEffect(() => {
    return () => {
      floorOak.map.dispose();
      floorOak.bumpMap.dispose();
      floorOak.roughnessMap.dispose();
    };
  }, [floorOak]);

  // Plaster textures switched by roomTheme
  const plasterTheme = getPlasterThemeForRoom(roomTheme);
  const plasterSet = useMemo(
    () => getPlasterWallTextures(plasterTheme),
    [plasterTheme]
  );

  // Wall posters & morphing board textures
  const posterTextures = useMemo(
    () => ({
      truckArt: getPosterTexture('truck_art'),
      lahoreSynth: getPosterTexture('lahore_synth'),
      calendar: getPosterTexture('calendar'),
      corkboard: getPosterTexture('corkboard'),
      whiteboard: getPosterTexture('whiteboard_startup'),
      degree: getPosterTexture('degree_frame'),
    }),
    []
  );

  // Retro alarm clock face: switches to urgent crimson 04:12 during late grind!
  const isLateGrind =
    isLoadShedding ||
    weather === 'blackout' ||
    roomTheme === 'hospital_grind' ||
    roomTheme === 'css_fortress' ||
    roomTheme === 'startup_loft' ||
    (weather === 'night' && yearProgress >= 3.5);

  const alarmClockTex = useMemo(
    () =>
      isLateGrind
        ? getAlarmClockTexture('04:12 AM', '#ff3b30')
        : getAlarmClockTexture('02:47 AM', '#38bdf8'),
    [isLateGrind]
  );

  // Locally generated bespoke CanvasTextures (properly disposed on unmount!)
  const localTextures = useMemo(() => {
    return {
      acOn: createAcDisplayTexture('26°C', true),
      acOff: createAcDisplayTexture('--°C', false),
      upsNormal: createUpsLcdTexture(false),
      upsBackup: createUpsLcdTexture(true),
      modernRug: createModernRugTexture(),
    };
  }, []);

  useEffect(() => {
    return () => {
      localTextures.acOn.dispose();
      localTextures.acOff.dispose();
      localTextures.upsNormal.dispose();
      localTextures.upsBackup.dispose();
      localTextures.modernRug.dispose();
    };
  }, [localTextures]);

  // Custom lathe/sculpted geometries (glass bottle & pillow bevel, disposed on unmount)
  const customGeos = useMemo(() => {
    // Glass water bottle lathe profile
    const bottlePts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.036, 0.0),
      new THREE.Vector2(0.039, 0.015),
      new THREE.Vector2(0.039, 0.145),
      new THREE.Vector2(0.032, 0.175),
      new THREE.Vector2(0.016, 0.198),
      new THREE.Vector2(0.016, 0.228),
      new THREE.Vector2(0.019, 0.232),
    ];
    const bottleGeo = new THREE.LatheGeometry(bottlePts, 24);

    // Sculpted plump rounded pillow shape
    const pShape = new THREE.Shape();
    const pw = 0.32;
    const ph = 0.21;
    pShape.moveTo(-pw, -ph * 0.65);
    pShape.quadraticCurveTo(-pw, -ph, -pw * 0.65, -ph);
    pShape.lineTo(pw * 0.65, -ph);
    pShape.quadraticCurveTo(pw, -ph, pw, -ph * 0.65);
    pShape.lineTo(pw, ph * 0.65);
    pShape.quadraticCurveTo(pw, ph, pw * 0.65, ph);
    pShape.lineTo(-pw * 0.65, ph);
    pShape.quadraticCurveTo(-pw, ph, -pw, ph * 0.65);
    pShape.closePath();

    const pillowGeo = new THREE.ExtrudeGeometry(pShape, {
      depth: 0.07,
      bevelEnabled: true,
      bevelThickness: 0.055,
      bevelSize: 0.05,
      bevelSegments: 4,
    });
    pillowGeo.center();

    // Volumetric flashlight cone geometry pointing along +Z from origin
    const coneGeo = new THREE.CylinderGeometry(0.06, 0.92, 4.6, 28, 1, true);
    coneGeo.rotateX(Math.PI / 2);
    coneGeo.translate(0, 0, 2.3);

    return { bottleGeo, pillowGeo, coneGeo };
  }, []);

  useEffect(() => {
    return () => {
      customGeos.bottleGeo.dispose();
      customGeos.pillowGeo.dispose();
      customGeos.coneGeo.dispose();
    };
  }, [customGeos]);

  // Persistent SpotLight target object for mouse-following Load-Shedding Flashlight
  const flashlightTarget = useMemo(() => {
    const obj = new THREE.Object3D();
    obj.position.set(0, 0.85, -0.4);
    return obj;
  }, []);

  // Shared wall & duvet materials so all wall segments & duvet overhangs smoothly crossfade in unison
  const sharedMats = useMemo(() => {
    const wall = new THREE.MeshStandardMaterial({
      color: '#f6ecdc',
      roughness: 0.88,
      metalness: 0.02,
      bumpScale: 0.014,
    });
    const duvet = new THREE.MeshStandardMaterial({
      color: '#284a5e',
      roughness: 0.92,
      metalness: 0.0,
    });
    return { wall, duvet };
  }, []);

  useEffect(() => {
    sharedMats.wall.map = plasterSet.map;
    sharedMats.wall.bumpMap = plasterSet.bumpMap;
    sharedMats.wall.needsUpdate = true;
  }, [plasterSet, sharedMats]);

  useEffect(() => {
    return () => {
      sharedMats.wall.dispose();
      sharedMats.duvet.dispose();
    };
  }, [sharedMats]);

  // Refs for smooth animated transitions & load-shedding FX
  const floorMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const plinthGlowMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const coveGlowMatRef = useRef<THREE.MeshStandardMaterial>(null);

  const grillGroupRef = useRef<THREE.Group>(null);
  const acGroupRef = useRef<THREE.Group>(null);
  const acLouverRef = useRef<THREE.Mesh>(null);
  const corkBoardRef = useRef<THREE.Group>(null);
  const whiteBoardRef = useRef<THREE.Group>(null);
  const degreeBoardRef = useRef<THREE.Group>(null);
  const wainscotGroupRef = useRef<THREE.Group>(null);
  const knobRef = useRef<THREE.Group>(null);

  const upsBackupLedMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const upsMainsLedMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const emergencyBulbMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const emergencyLightRef = useRef<THREE.PointLight>(null);
  const upsRedLightRef = useRef<THREE.PointLight>(null);
  const flashlightSpotRef = useRef<THREE.SpotLight>(null);
  const flashlightConeRef = useRef<THREE.Mesh>(null);

  // Pre-allocated scratch Color & Vector3 objects (zero allocations in useFrame)
  const tmpColor = useMemo(() => new THREE.Color(), []);
  const tmpTargetPos = useMemo(() => new THREE.Vector3(), []);
  const flashlightOrigin = useMemo(() => new THREE.Vector3(2.55, 2.85, 2.95), []);

  const showSecurityGrill =
    roomTheme !== 'euro_studio' && roomTheme !== 'commissioner_office';
  const showAcUnit = roomTheme !== 'euro_studio';
  const boardMode: 'cork' | 'whiteboard' | 'degree' =
    roomTheme === 'startup_loft'
      ? 'whiteboard'
      : roomTheme === 'commissioner_office'
        ? 'degree'
        : 'cork';
  const isModernRug =
    roomTheme === 'euro_studio' || roomTheme === 'startup_loft';
  const showCoveGlow =
    roomTheme === 'tech_battlestation' || roomTheme === 'startup_loft';

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const smooth = 1 - Math.exp(-5.0 * dt);
    const fastSmooth = 1 - Math.exp(-9.0 * dt);

    // 1. Smoothly tint plaster walls, floor wood, and bed duvet by roomTheme
    tmpColor.set(getWallTintForRoom(roomTheme));
    sharedMats.wall.color.lerp(tmpColor, smooth);

    if (floorMatRef.current) {
      tmpColor.set(getFloorTintForRoom(roomTheme));
      floorMatRef.current.color.lerp(tmpColor, smooth);
    }

    tmpColor.set(getDuvetColorForRoom(roomTheme));
    sharedMats.duvet.color.lerp(tmpColor, smooth);

    // 2. Plinth under-edge accent rim & crown cove LED strip
    if (plinthGlowMatRef.current) {
      tmpColor.set(isLoadShedding ? '#f59e0b' : accentColor);
      plinthGlowMatRef.current.color.lerp(tmpColor, smooth);
      plinthGlowMatRef.current.emissive.lerp(tmpColor, smooth);
      const targetIntensity = isLoadShedding
        ? 0.25 + Math.sin(t * 4.2) * 0.1
        : 1.45;
      plinthGlowMatRef.current.emissiveIntensity = THREE.MathUtils.lerp(
        plinthGlowMatRef.current.emissiveIntensity,
        targetIntensity,
        smooth
      );
    }
    if (coveGlowMatRef.current) {
      tmpColor.set(accentColor);
      coveGlowMatRef.current.emissive.lerp(tmpColor, smooth);
      const targetCove = showCoveGlow && !isLoadShedding ? 1.35 : 0.0;
      coveGlowMatRef.current.emissiveIntensity = THREE.MathUtils.lerp(
        coveGlowMatRef.current.emissiveIntensity,
        targetCove,
        smooth
      );
    }

    // 3. Smooth morphing of Security Grill, Split AC, Wall Boards & Wainscoting
    const morphScale = (
      ref: React.RefObject<THREE.Group>,
      active: boolean
    ) => {
      if (!ref.current) return;
      const target = active ? 1 : 0.001;
      const next = THREE.MathUtils.lerp(ref.current.scale.x, target, smooth);
      ref.current.scale.setScalar(next);
      ref.current.visible = next > 0.015;
    };

    morphScale(grillGroupRef, showSecurityGrill);
    morphScale(acGroupRef, showAcUnit);
    morphScale(corkBoardRef, boardMode === 'cork');
    morphScale(whiteBoardRef, boardMode === 'whiteboard');
    morphScale(degreeBoardRef, boardMode === 'degree');
    morphScale(wainscotGroupRef, roomTheme === 'commissioner_office');

    // AC louver swings gently when powered on, closes during WAPDA blackout
    if (acLouverRef.current) {
      const targetAngle = isLoadShedding
        ? 0.05
        : 0.45 + Math.sin(t * 0.85) * 0.22;
      acLouverRef.current.rotation.x = THREE.MathUtils.lerp(
        acLouverRef.current.rotation.x,
        targetAngle,
        smooth
      );
    }

    // 4. Pak Fan Dimmer Rotary Knob physically rotates with fanSpeed
    if (knobRef.current) {
      const isOc = fanSpeed >= 99;
      const targetAngle = isOc
        ? -2.55 + Math.sin(t * 55) * 0.09
        : -0.4 - Math.max(0, Math.min(5, fanSpeed)) * 0.4;
      knobRef.current.rotation.x = THREE.MathUtils.lerp(
        knobRef.current.rotation.x,
        targetAngle,
        fastSmooth
      );
    }

    // 5. UPS Inverter LEDs + Emergency Rechargeable Bulb during Load-Shedding
    const blink = Math.sin(t * 6.5) > 0 ? 1 : 0.15;
    const flicker =
      0.86 + Math.sin(t * 19.3) * 0.07 + Math.sin(t * 43.1) * 0.04;

    if (upsBackupLedMatRef.current) {
      upsBackupLedMatRef.current.emissiveIntensity = isLoadShedding
        ? 2.8 * blink
        : 0.05;
    }
    if (upsMainsLedMatRef.current) {
      upsMainsLedMatRef.current.emissiveIntensity = isLoadShedding ? 0.04 : 2.1;
    }
    if (emergencyBulbMatRef.current) {
      emergencyBulbMatRef.current.emissiveIntensity = isLoadShedding
        ? 1.9 * flicker
        : 0.0;
    }
    if (emergencyLightRef.current) {
      const targetEmergency = isLoadShedding ? 1.15 * flicker : 0;
      emergencyLightRef.current.intensity = THREE.MathUtils.lerp(
        emergencyLightRef.current.intensity,
        targetEmergency,
        fastSmooth
      );
    }
    if (upsRedLightRef.current) {
      upsRedLightRef.current.intensity = isLoadShedding ? 0.42 * blink : 0;
    }

    // 6. Interactive Mouse-Following 3D Flashlight Cone during Load-Shedding
    if (flashlightSpotRef.current && flashlightConeRef.current) {
      const activeBeam = isLoadShedding && interactive;
      const px = state.pointer.x;
      const py = state.pointer.y;
      tmpTargetPos.set(
        THREE.MathUtils.clamp(px * 2.75, -2.85, 2.75),
        THREE.MathUtils.clamp(1.15 + py * 1.45, 0.12, 2.85),
        THREE.MathUtils.clamp(-0.55 - py * 1.65, -2.55, 1.95)
      );
      flashlightTarget.position.lerp(tmpTargetPos, 1 - Math.exp(-8.5 * dt));
      flashlightTarget.updateMatrixWorld();

      flashlightSpotRef.current.intensity = THREE.MathUtils.lerp(
        flashlightSpotRef.current.intensity,
        activeBeam ? 8.5 : 0,
        fastSmooth
      );

      flashlightConeRef.current.visible =
        flashlightSpotRef.current.intensity > 0.15;
      if (flashlightConeRef.current.visible) {
        flashlightConeRef.current.position.copy(flashlightOrigin);
        flashlightConeRef.current.lookAt(flashlightTarget.position);
      }
    }
  });

  const frameColor =
    roomTheme === 'commissioner_office'
      ? '#4a2319'
      : roomTheme === 'euro_studio' || roomTheme === 'startup_loft'
        ? '#1b2029'
        : '#4c3222';
  const trimColor =
    roomTheme === 'tech_battlestation' || roomTheme === 'startup_loft'
      ? '#252b36'
      : roomTheme === 'euro_studio'
        ? '#e8ecf0'
        : '#ebe0cc';

  return (
    <group name="room-architecture-shell">
      {/* ==================================================================== */}
      {/* 1. FLOATING ARCHITECTURAL PLINTH SLAB (Y from -0.38 to 0.0)          */}
      {/* ==================================================================== */}
      <group name="floating-plinth">
        {/* Main dark matte plinth base slab */}
        <mesh position={[0, -0.22, 0]} receiveShadow>
          <boxGeometry args={[6.64, 0.28, 6.04]} />
          <meshStandardMaterial
            color="#101520"
            roughness={0.72}
            metalness={0.28}
          />
        </mesh>
        {/* Sleek beveled architectural upper trim step */}
        <mesh position={[0, -0.045, 0]} receiveShadow>
          <boxGeometry args={[6.48, 0.07, 5.88]} />
          <meshStandardMaterial
            color="#1c2333"
            roughness={0.55}
            metalness={0.42}
          />
        </mesh>
        {/* Recessed dark lower plinth shadow skirt */}
        <mesh position={[0, -0.365, 0]}>
          <boxGeometry args={[6.28, 0.03, 5.68]} />
          <meshStandardMaterial color="#090c13" roughness={0.85} metalness={0.2} />
        </mesh>

        {/* Glowing Cyan / Accent Rim Under-Edge Strip (4 perimeter rails at Y = -0.34) */}
        <mesh position={[0, -0.34, 2.94]}>
          <boxGeometry args={[6.44, 0.022, 0.026]} />
          <meshStandardMaterial
            ref={plinthGlowMatRef}
            color={accentColor}
            emissive={accentColor}
            emissiveIntensity={1.4}
            roughness={0.2}
          />
        </mesh>
        <mesh position={[0, -0.34, -2.94]}>
          <boxGeometry args={[6.44, 0.022, 0.026]} />
          <meshStandardMaterial
            color={isLoadShedding ? '#f59e0b' : accentColor}
            emissive={isLoadShedding ? '#f59e0b' : accentColor}
            emissiveIntensity={isLoadShedding ? 0.25 : 1.4}
            roughness={0.2}
          />
        </mesh>
        <mesh position={[3.24, -0.34, 0]}>
          <boxGeometry args={[0.026, 0.022, 5.9]} />
          <meshStandardMaterial
            color={isLoadShedding ? '#f59e0b' : accentColor}
            emissive={isLoadShedding ? '#f59e0b' : accentColor}
            emissiveIntensity={isLoadShedding ? 0.25 : 1.4}
            roughness={0.2}
          />
        </mesh>
        <mesh position={[-3.24, -0.34, 0]}>
          <boxGeometry args={[0.026, 0.022, 5.9]} />
          <meshStandardMaterial
            color={isLoadShedding ? '#f59e0b' : accentColor}
            emissive={isLoadShedding ? '#f59e0b' : accentColor}
            emissiveIntensity={isLoadShedding ? 0.25 : 1.4}
            roughness={0.2}
          />
        </mesh>
      </group>

      {/* ==================================================================== */}
      {/* 2. HARDWOOD OAK FLOOR PLANKS (Top surface strictly at Y = 0.000)     */}
      {/* ==================================================================== */}
      <mesh position={[0, -0.02, 0]} receiveShadow>
        <boxGeometry args={[6.4, 0.04, 5.8]} />
        <meshStandardMaterial
          ref={floorMatRef}
          map={floorOak.map}
          bumpMap={floorOak.bumpMap}
          bumpScale={0.015}
          roughnessMap={floorOak.roughnessMap}
          roughness={0.78}
          metalness={0.04}
          color="#e8d7be"
        />
      </mesh>

      {/* ==================================================================== */}
      {/* 3. BACK WALL WITH REAL 4-SEGMENT WINDOW CUTOUT (Z = -2.9, Y 0..3.9)  */}
      {/*    Window Opening: X in [-1.80, +0.30], Y in [1.275, 2.825]          */}
      {/* ==================================================================== */}
      <group name="back-wall-segments">
        {/* Segment A: Left of window (X: -3.31 to -1.80, width 1.51) */}
        <mesh
          position={[-2.555, 1.95, -2.9]}
          material={sharedMats.wall}
          receiveShadow
          castShadow
        >
          <boxGeometry args={[1.51, 3.9, 0.22]} />
        </mesh>
        {/* Segment B: Right of window (X: +0.30 to +3.20, width 2.90) */}
        <mesh
          position={[1.75, 1.95, -2.9]}
          material={sharedMats.wall}
          receiveShadow
          castShadow
        >
          <boxGeometry args={[2.9, 3.9, 0.22]} />
        </mesh>
        {/* Segment C: Below window sill (X: -1.80 to +0.30, Y: 0.0 to 1.275) */}
        <mesh
          position={[-0.75, 0.6375, -2.9]}
          material={sharedMats.wall}
          receiveShadow
          castShadow
        >
          <boxGeometry args={[2.1, 1.275, 0.22]} />
        </mesh>
        {/* Segment D: Above window lintel (X: -1.80 to +0.30, Y: 2.825 to 3.90) */}
        <mesh
          position={[-0.75, 3.3625, -2.9]}
          material={sharedMats.wall}
          receiveShadow
          castShadow
        >
          <boxGeometry args={[2.1, 1.075, 0.22]} />
        </mesh>

        {/* Architectural Cutaway End-Caps (Top & Right Exposed Wall Edges) */}
        <mesh position={[-0.055, 3.91, -2.9]}>
          <boxGeometry args={[6.52, 0.024, 0.23]} />
          <meshStandardMaterial color="#141925" roughness={0.65} metalness={0.3} />
        </mesh>
        <mesh position={[3.21, 1.95, -2.9]}>
          <boxGeometry args={[0.024, 3.92, 0.23]} />
          <meshStandardMaterial color="#141925" roughness={0.65} metalness={0.3} />
        </mesh>
      </group>

      {/* ==================================================================== */}
      {/* 4. LEFT WALL (X = -3.2, inner face X = -3.09, Z: -2.79 to +2.90)     */}
      {/* ==================================================================== */}
      <group name="left-wall">
        <mesh
          position={[-3.2, 1.95, 0.055]}
          material={sharedMats.wall}
          receiveShadow
          castShadow
        >
          <boxGeometry args={[0.22, 3.9, 5.69]} />
        </mesh>
        {/* Architectural Cutaway End-Caps (Top & Front Exposed Wall Edges) */}
        <mesh position={[-3.2, 3.91, 0.055]}>
          <boxGeometry args={[0.23, 0.024, 5.71]} />
          <meshStandardMaterial color="#141925" roughness={0.65} metalness={0.3} />
        </mesh>
        <mesh position={[-3.2, 1.95, 2.91]}>
          <boxGeometry args={[0.23, 3.92, 0.024]} />
          <meshStandardMaterial color="#141925" roughness={0.65} metalness={0.3} />
        </mesh>
      </group>

      {/* ==================================================================== */}
      {/* 5. ARCHITECTURAL BASEBOARDS, CROWN MOLDING & COMMISSIONER WAINSCOT   */}
      {/* ==================================================================== */}
      <group name="wall-moldings">
        {/* Back Wall Baseboard */}
        <mesh position={[0.055, 0.065, -2.778]} receiveShadow>
          <boxGeometry args={[6.29, 0.13, 0.024]} />
          <meshStandardMaterial color={trimColor} roughness={0.55} />
        </mesh>
        {/* Left Wall Baseboard */}
        <mesh position={[-3.078, 0.065, 0.055]} receiveShadow>
          <boxGeometry args={[0.024, 0.13, 5.69]} />
          <meshStandardMaterial color={trimColor} roughness={0.55} />
        </mesh>

        {/* Back Wall Stepped Crown Molding */}
        <mesh position={[0.055, 3.845, -2.77]}>
          <boxGeometry args={[6.29, 0.1, 0.045]} />
          <meshStandardMaterial color={trimColor} roughness={0.5} />
        </mesh>
        {/* Left Wall Stepped Crown Molding */}
        <mesh position={[-3.07, 3.845, 0.055]}>
          <boxGeometry args={[0.045, 0.1, 5.69]} />
          <meshStandardMaterial color={trimColor} roughness={0.5} />
        </mesh>

        {/* Subtle Architectural LED Cove Strip (active in tech_battlestation & startup_loft) */}
        <mesh position={[0.055, 3.79, -2.778]}>
          <boxGeometry args={[6.15, 0.015, 0.015]} />
          <meshStandardMaterial
            ref={coveGlowMatRef}
            color="#111827"
            emissive={accentColor}
            emissiveIntensity={0}
          />
        </mesh>
        <mesh position={[-3.078, 3.79, 0.055]}>
          <boxGeometry args={[0.015, 0.015, 5.55]} />
          <meshStandardMaterial
            color="#111827"
            emissive={accentColor}
            emissiveIntensity={showCoveGlow && !isLoadShedding ? 1.35 : 0}
          />
        </mesh>

        {/* Commissioner Office Rich Mahogany Chair-Rail & Wainscot Trim */}
        <group ref={wainscotGroupRef} scale={[0.001, 0.001, 0.001]} visible={false}>
          <mesh position={[0.055, 0.56, -2.782]} receiveShadow>
            <boxGeometry args={[6.25, 0.92, 0.016]} />
            <meshStandardMaterial
              map={mahoganyWood.map}
              bumpMap={mahoganyWood.bumpMap}
              bumpScale={0.012}
              roughness={0.34}
              metalness={0.08}
            />
          </mesh>
          <mesh position={[0.055, 1.03, -2.768]}>
            <boxGeometry args={[6.26, 0.045, 0.042]} />
            <meshStandardMaterial color="#58231a" roughness={0.3} metalness={0.12} />
          </mesh>
          <mesh position={[-3.082, 0.56, 0.055]} receiveShadow>
            <boxGeometry args={[0.016, 0.92, 5.65]} />
            <meshStandardMaterial
              map={mahoganyWood.map}
              bumpMap={mahoganyWood.bumpMap}
              bumpScale={0.012}
              roughness={0.34}
              metalness={0.08}
            />
          </mesh>
          <mesh position={[-3.068, 1.03, 0.055]}>
            <boxGeometry args={[0.042, 0.045, 5.66]} />
            <meshStandardMaterial color="#58231a" roughness={0.3} metalness={0.12} />
          </mesh>
        </group>
      </group>

      {/* ==================================================================== */}
      {/* 6. RECESSED WOODEN WINDOW FRAME, MULLIONS & PAK SECURITY GRILLS      */}
      {/* ==================================================================== */}
      <group position={[-0.75, 2.05, -2.9]} name="architectural-window">
        {/* Outer Recessed Jamb Lining inside the 0.22 wall thickness */}
        <mesh position={[0, 0.755, 0]}>
          <boxGeometry args={[2.1, 0.045, 0.23]} />
          <meshStandardMaterial
            map={walnutWood.map}
            roughness={0.48}
            color={roomTheme === 'euro_studio' ? '#e8ecf0' : '#a87d58'}
          />
        </mesh>
        <mesh position={[-1.03, 0, 0]}>
          <boxGeometry args={[0.045, 1.55, 0.23]} />
          <meshStandardMaterial
            map={walnutWood.map}
            roughness={0.48}
            color={roomTheme === 'euro_studio' ? '#e8ecf0' : '#a87d58'}
          />
        </mesh>
        <mesh position={[1.03, 0, 0]}>
          <boxGeometry args={[0.045, 1.55, 0.23]} />
          <meshStandardMaterial
            map={walnutWood.map}
            roughness={0.48}
            color={roomTheme === 'euro_studio' ? '#e8ecf0' : '#a87d58'}
          />
        </mesh>

        {/* Protruding Sculpted Wooden Window Sill (Y = 1.275 -> local -0.775) */}
        <mesh position={[0, -0.785, 0.025]} castShadow receiveShadow>
          <boxGeometry args={[2.28, 0.055, 0.285]} />
          <meshStandardMaterial
            map={walnutWood.map}
            bumpMap={walnutWood.bumpMap}
            bumpScale={0.01}
            roughness={0.4}
            color={roomTheme === 'euro_studio' ? '#edf0f4' : '#b2855e'}
          />
        </mesh>
        {/* Interior Molded Casing Trim around Window */}
        <mesh position={[0, 0.805, 0.118]}>
          <boxGeometry args={[2.24, 0.07, 0.026]} />
          <meshStandardMaterial color={frameColor} roughness={0.45} />
        </mesh>
        <mesh position={[-1.08, 0.01, 0.118]}>
          <boxGeometry args={[0.07, 1.58, 0.026]} />
          <meshStandardMaterial color={frameColor} roughness={0.45} />
        </mesh>
        <mesh position={[1.08, 0.01, 0.118]}>
          <boxGeometry args={[0.07, 1.58, 0.026]} />
          <meshStandardMaterial color={frameColor} roughness={0.45} />
        </mesh>

        {/* Center Vertical Mullion + Upper Transom Bar + Brass Casement Latch */}
        <mesh position={[0, 0, 0.03]}>
          <boxGeometry args={[0.052, 1.51, 0.055]} />
          <meshStandardMaterial color={frameColor} roughness={0.42} />
        </mesh>
        <mesh position={[0, 0.34, 0.03]}>
          <boxGeometry args={[2.04, 0.036, 0.045]} />
          <meshStandardMaterial color={frameColor} roughness={0.42} />
        </mesh>
        {/* Brass Casement Handle */}
        <mesh position={[0.036, -0.06, 0.068]}>
          <boxGeometry args={[0.018, 0.095, 0.024]} />
          <meshStandardMaterial color="#d8a846" roughness={0.22} metalness={0.9} />
        </mesh>

        {/* Curtain Rod & Tasteful Side Framing Drapes (completely outside glass area) */}
        <mesh position={[0, 0.91, 0.165]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.014, 0.014, 2.52, 14]} />
          <meshStandardMaterial color="#272c36" roughness={0.35} metalness={0.82} />
        </mesh>
        <mesh position={[-1.28, 0.91, 0.165]}>
          <sphereGeometry args={[0.028, 12, 10]} />
          <meshStandardMaterial color="#d8a846" roughness={0.25} metalness={0.88} />
        </mesh>
        <mesh position={[1.28, 0.91, 0.165]}>
          <sphereGeometry args={[0.028, 12, 10]} />
          <meshStandardMaterial color="#d8a846" roughness={0.25} metalness={0.88} />
        </mesh>
        {/* Gathered Left & Right Fabric Drape Panels */}
        {[-1.16, 1.16].map((dx, i) => (
          <mesh key={`drape-${i}`} position={[dx, 0.02, 0.155]} castShadow>
            <cylinderGeometry args={[0.072, 0.095, 1.72, 12]} />
            <meshStandardMaterial
              color={
                roomTheme === 'euro_studio'
                  ? '#cbd5e1'
                  : roomTheme === 'commissioner_office'
                    ? '#164636'
                    : '#3d4c63'
              }
              roughness={0.92}
            />
          </mesh>
        ))}

        {/* Dark Metallic Pakistani Security Grill Bars (hides in euro_studio & commissioner_office) */}
        <group ref={grillGroupRef} position={[0, 0, -0.065]}>
          {/* Perimeter wrought-iron sub-frame */}
          <mesh position={[0, 0.72, 0]}>
            <boxGeometry args={[2.0, 0.022, 0.022]} />
            <meshStandardMaterial color="#1f242d" roughness={0.42} metalness={0.82} />
          </mesh>
          <mesh position={[0, -0.72, 0]}>
            <boxGeometry args={[2.0, 0.022, 0.022]} />
            <meshStandardMaterial color="#1f242d" roughness={0.42} metalness={0.82} />
          </mesh>
          {/* 2 Horizontal Crossbars */}
          {[-0.26, 0.26].map((gy, idx) => (
            <mesh key={`grill-h-${idx}`} position={[0, gy, 0]}>
              <boxGeometry args={[2.0, 0.018, 0.018]} />
              <meshStandardMaterial
                color="#1f242d"
                roughness={0.42}
                metalness={0.82}
              />
            </mesh>
          ))}
          {/* 7 Vertical Wrought-Iron Security Bars */}
          {[-0.84, -0.56, -0.28, 0, 0.28, 0.56, 0.84].map((gx, idx) => (
            <mesh key={`grill-v-${idx}`} position={[gx, 0, 0]}>
              <cylinderGeometry args={[0.0085, 0.0085, 1.46, 8]} />
              <meshStandardMaterial
                color="#1d222b"
                roughness={0.4}
                metalness={0.85}
              />
            </mesh>
          ))}
          {/* 4 Ornamental Pakistani Welded Iron Diamond Scrolls */}
          {[-0.7, -0.14, 0.14, 0.7].map((dx, idx) => (
            <mesh
              key={`scroll-${idx}`}
              position={[dx, 0, 0]}
              rotation={[0, 0, Math.PI / 4]}
            >
              <torusGeometry args={[0.095, 0.007, 6, 4]} />
              <meshStandardMaterial
                color="#262c36"
                roughness={0.38}
                metalness={0.85}
              />
            </mesh>
          ))}
        </group>
      </group>

      {/* ==================================================================== */}
      {/* 7. SPLIT AC UNIT ON BACK WALL RIGHT (X = +1.75, Y = 3.25, Z = -2.65) */}
      {/*    Hides smoothly in euro_studio!                                    */}
      {/* ==================================================================== */}
      <group
        ref={acGroupRef}
        position={[1.75, 3.25, -2.65]}
        name="split-ac-unit"
      >
        {/* Main Sculpted Pearl-White Casing */}
        <mesh castShadow receiveShadow>
          <boxGeometry args={[1.14, 0.28, 0.24]} />
          <meshStandardMaterial
            color="#f1f4f8"
            roughness={0.28}
            metalness={0.1}
          />
        </mesh>
        {/* Top Rounded Front Edge Fillet */}
        <mesh position={[0, 0.125, 0.1]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.032, 0.032, 1.14, 14]} />
          <meshStandardMaterial color="#f4f7fa" roughness={0.25} metalness={0.1} />
        </mesh>
        {/* Bottom Tapered Apron */}
        <mesh position={[0, -0.115, 0.04]}>
          <boxGeometry args={[1.12, 0.06, 0.22]} />
          <meshStandardMaterial color="#e4e9f0" roughness={0.32} metalness={0.1} />
        </mesh>
        {/* Brushed Metallic Accent Trim Strip across Front Fascia */}
        <mesh position={[0, 0.015, 0.124]}>
          <boxGeometry args={[1.08, 0.016, 0.008]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.22} metalness={0.85} />
        </mesh>
        {/* Dark Recessed Air-Outlet Vent Cavern */}
        <mesh position={[0, -0.09, 0.115]}>
          <boxGeometry args={[0.98, 0.065, 0.03]} />
          <meshStandardMaterial color="#181d26" roughness={0.8} />
        </mesh>
        {/* Motorized Moving Louver Vane */}
        <mesh ref={acLouverRef} position={[0, -0.105, 0.13]} rotation={[0.45, 0, 0]}>
          <boxGeometry args={[0.96, 0.008, 0.048]} />
          <meshStandardMaterial color="#e8edf4" roughness={0.3} />
        </mesh>
        {/* Glowing Cyan "26°C" LED Display */}
        <mesh position={[0.31, 0.06, 0.124]}>
          <planeGeometry args={[0.16, 0.064]} />
          <meshStandardMaterial
            map={isLoadShedding ? localTextures.acOff : localTextures.acOn}
            emissiveMap={isLoadShedding ? undefined : localTextures.acOn}
            emissive={isLoadShedding ? '#000000' : '#22d3ee'}
            emissiveIntensity={isLoadShedding ? 0 : 1.45}
            roughness={0.2}
          />
        </mesh>
        {/* Tiny Power Status Dot */}
        <mesh position={[0.44, 0.06, 0.124]}>
          <circleGeometry args={[0.009, 10]} />
          <meshStandardMaterial
            color={isLoadShedding ? '#334155' : '#10b981'}
            emissive={isLoadShedding ? '#000000' : '#10b981'}
            emissiveIntensity={isLoadShedding ? 0 : 2.2}
          />
        </mesh>
        {/* Right-Side Insulated Refrigerant Pipe entering Wall */}
        <mesh position={[0.63, -0.04, -0.05]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.028, 0.028, 0.16, 12]} />
          <meshStandardMaterial color="#dde3ec" roughness={0.6} />
        </mesh>
      </group>

      {/* ==================================================================== */}
      {/* 8. MORPHING BACK WALL BOARD (X = +1.75, Y = 1.95, Z = -2.77)         */}
      {/*    Corkboard -> Startup Whiteboard -> Commissioner Degree Frame      */}
      {/* ==================================================================== */}
      <group position={[1.75, 1.95, -2.77]} name="back-wall-board">
        {/* A. Default Framed Corkboard */}
        <group ref={corkBoardRef}>
          {/* Wooden outer frame */}
          <mesh castShadow>
            <boxGeometry args={[1.4, 1.06, 0.036]} />
            <meshStandardMaterial
              map={walnutWood.map}
              roughness={0.5}
              color="#9a6c46"
            />
          </mesh>
          {/* Corkboard poster surface */}
          <mesh position={[0, 0, 0.02]}>
            <planeGeometry args={[1.31, 0.97]} />
            <meshStandardMaterial
              map={posterTextures.corkboard}
              roughness={0.85}
            />
          </mesh>
          {/* 3D Tactile Colored Push-Pins */}
          {[
            [-0.44, 0.31, '#ef4444'],
            [0.05, 0.34, '#38bdf8'],
            [0.42, 0.25, '#f59e0b'],
            [-0.28, -0.22, '#22c55e'],
            [0.36, -0.26, '#ec4899'],
          ].map(([px, py, col], i) => (
            <mesh
              key={`pin-${i}`}
              position={[px as number, py as number, 0.028]}
              rotation={[Math.PI / 2, 0, 0]}
            >
              <cylinderGeometry args={[0.011, 0.008, 0.016, 10]} />
              <meshStandardMaterial color={col as string} roughness={0.35} />
            </mesh>
          ))}
        </group>

        {/* B. Startup Loft Sleek Aluminum Whiteboard + Marker Tray */}
        <group
          ref={whiteBoardRef}
          scale={[0.001, 0.001, 0.001]}
          visible={false}
        >
          <mesh castShadow>
            <boxGeometry args={[1.48, 1.08, 0.032]} />
            <meshStandardMaterial
              color="#cbd5e1"
              roughness={0.32}
              metalness={0.78}
            />
          </mesh>
          <mesh position={[0, 0, 0.018]}>
            <planeGeometry args={[1.4, 1.0]} />
            <meshStandardMaterial
              map={posterTextures.whiteboard}
              roughness={0.22}
              metalness={0.06}
            />
          </mesh>
          {/* Protruding Aluminum Marker Tray */}
          <mesh position={[0, -0.53, 0.048]} castShadow>
            <boxGeometry args={[0.92, 0.022, 0.068]} />
            <meshStandardMaterial
              color="#94a3b8"
              roughness={0.32}
              metalness={0.85}
            />
          </mesh>
          {/* 3 Colored Dry-Erase Markers + Eraser */}
          {[
            [-0.24, '#0ea5e9'],
            [-0.08, '#ec4899'],
            [0.08, '#10b981'],
          ].map(([mx, col], i) => (
            <mesh
              key={`marker-${i}`}
              position={[mx as number, -0.508, 0.052]}
              rotation={[0, 0, Math.PI / 2]}
            >
              <cylinderGeometry args={[0.01, 0.01, 0.12, 10]} />
              <meshStandardMaterial color={col as string} roughness={0.35} />
            </mesh>
          ))}
          <mesh position={[0.28, -0.502, 0.052]}>
            <boxGeometry args={[0.11, 0.032, 0.044]} />
            <meshStandardMaterial color="#1e293b" roughness={0.75} />
          </mesh>
        </group>

        {/* C. Commissioner Office Ornate Gold-Trimmed Degree / CSS Frame */}
        <group
          ref={degreeBoardRef}
          scale={[0.001, 0.001, 0.001]}
          visible={false}
        >
          {/* Deep beveled mahogany outer frame */}
          <mesh castShadow>
            <boxGeometry args={[0.96, 1.24, 0.048]} />
            <meshStandardMaterial
              map={mahoganyWood.map}
              roughness={0.28}
              metalness={0.14}
            />
          </mesh>
          {/* Gold inner fillet */}
          <mesh position={[0, 0, 0.018]}>
            <boxGeometry args={[0.84, 1.12, 0.022]} />
            <meshStandardMaterial
              color="#d8a846"
              roughness={0.22}
              metalness={0.88}
            />
          </mesh>
          {/* Degree Certificate Parchment Face */}
          <mesh position={[0, 0, 0.031]}>
            <planeGeometry args={[0.78, 1.06]} />
            <meshStandardMaterial
              map={posterTextures.degree}
              roughness={0.35}
            />
          </mesh>
          {/* Brass Gallery Picture Lamp Mounted Above Frame */}
          <mesh position={[0, 0.69, 0.14]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.022, 0.022, 0.36, 14]} />
            <meshStandardMaterial
              color="#d8a846"
              roughness={0.22}
              metalness={0.92}
            />
          </mesh>
          <mesh position={[0, 0.67, 0.07]}>
            <boxGeometry args={[0.022, 0.022, 0.14]} />
            <meshStandardMaterial
              color="#b8882e"
              roughness={0.26}
              metalness={0.88}
            />
          </mesh>
        </group>
      </group>

      {/* ==================================================================== */}
      {/* 9. LEFT WALL FRAMED POSTERS & CALENDAR (X = -3.08, facing +X)        */}
      {/* ==================================================================== */}
      <group name="left-wall-art">
        {/* Framed Truck Art Poster at Z = -1.25, Y = 2.15 */}
        <group position={[-3.072, 2.15, -1.25]} rotation={[0, Math.PI / 2, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.88, 1.14, 0.034]} />
            <meshStandardMaterial
              color={
                roomTheme === 'commissioner_office' ? '#b8882e' : frameColor
              }
              roughness={roomTheme === 'commissioner_office' ? 0.26 : 0.45}
              metalness={roomTheme === 'commissioner_office' ? 0.82 : 0.15}
            />
          </mesh>
          <mesh position={[0, 0, 0.019]}>
            <planeGeometry args={[0.79, 1.05]} />
            <meshStandardMaterial
              map={posterTextures.truckArt}
              roughness={0.38}
            />
          </mesh>
        </group>

        {/* Framed Lahore Synthwave Poster at Z = +0.45, Y = 2.15 */}
        <group position={[-3.072, 2.15, 0.45]} rotation={[0, Math.PI / 2, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.88, 1.14, 0.034]} />
            <meshStandardMaterial
              color="#191e28"
              roughness={0.38}
              metalness={0.35}
            />
          </mesh>
          <mesh position={[0, 0, 0.019]}>
            <planeGeometry args={[0.79, 1.05]} />
            <meshStandardMaterial
              map={posterTextures.lahoreSynth}
              roughness={0.36}
            />
          </mesh>
        </group>

        {/* Hanging Wall Calendar at Z = +1.85, Y = 2.15 */}
        <group position={[-3.076, 2.15, 1.85]} rotation={[0, Math.PI / 2, 0]}>
          {/* Top metal binding bar + brass nail */}
          <mesh position={[0, 0.41, 0.012]}>
            <boxGeometry args={[0.62, 0.026, 0.018]} />
            <meshStandardMaterial color="#1f242e" roughness={0.4} metalness={0.7} />
          </mesh>
          <mesh position={[0, 0.445, 0.01]}>
            <cylinderGeometry args={[0.01, 0.01, 0.016, 10]} />
            <meshStandardMaterial color="#d8a846" roughness={0.25} metalness={0.9} />
          </mesh>
          {/* Calendar sheet */}
          <mesh position={[0, 0, 0.008]} castShadow>
            <boxGeometry args={[0.6, 0.8, 0.01]} />
            <meshStandardMaterial
              map={posterTextures.calendar}
              roughness={0.78}
            />
          </mesh>
        </group>
      </group>

      {/* ==================================================================== */}
      {/* 10. CLICKABLE WALL SWITCHBOARD & PAK FAN REGULATOR                   */}
      {/*     Position: X = -3.07, Y = 1.25, Z = +2.15                         */}
      {/* ==================================================================== */}
      <group
        position={[-3.07, 1.25, 2.15]}
        name="wall-switchboard-regulator"
        onClick={handleRegulatorClick}
        onPointerOver={(e) => {
          if (!interactive) return;
          e.stopPropagation();
          setHoverRegulator(true);
          audioEngine.playSfx('hover');
        }}
        onPointerOut={(e) => {
          if (!interactive) return;
          e.stopPropagation();
          setHoverRegulator(false);
        }}
      >
        {/* Dark recessed electrical wall box rim */}
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[0.024, 0.21, 0.34]} />
          <meshStandardMaterial
            color="#202530"
            roughness={0.5}
            emissive={hoverRegulator ? accentColor : fanSpeed >= 99 ? '#f43f5e' : '#000000'}
            emissiveIntensity={hoverRegulator ? 0.55 : fanSpeed >= 99 ? 0.7 : 0}
          />
        </mesh>
        {/* Classic Pakistani Ivory Beveled Switchboard Faceplate */}
        <mesh position={[0.014, 0, 0]} castShadow>
          <boxGeometry args={[0.018, 0.19, 0.315]} />
          <meshStandardMaterial color="#f0eadc" roughness={0.35} metalness={0.05} />
        </mesh>

        {/* 4 Tactile Rocker Switches (left half of plate) */}
        {[-0.11, -0.072, -0.034, 0.004].map((sz, idx) => (
          <mesh
            key={`switch-${idx}`}
            position={[0.026, 0.028, sz]}
            rotation={[0, 0, idx % 2 === 0 ? 0.18 : -0.18]}
          >
            <boxGeometry args={[0.014, 0.044, 0.024]} />
            <meshStandardMaterial color="#faf6ee" roughness={0.32} />
          </mesh>
        ))}

        {/* Glowing Tiny Neon Pilot Indicator Slit */}
        <mesh position={[0.025, -0.045, -0.095]}>
          <boxGeometry args={[0.008, 0.016, 0.024]} />
          <meshStandardMaterial
            color={isLoadShedding ? '#3b1c12' : '#fb923c'}
            emissive={isLoadShedding ? '#000000' : '#ff6b1a'}
            emissiveIntensity={isLoadShedding ? 0 : 2.0}
          />
        </mesh>

        {/* 3-Pin Socket Face */}
        <group position={[0.024, -0.042, -0.025]}>
          <mesh position={[0, 0.014, 0]}>
            <boxGeometry args={[0.006, 0.01, 0.01]} />
            <meshStandardMaterial color="#1a1f28" />
          </mesh>
          <mesh position={[0, -0.012, -0.014]}>
            <boxGeometry args={[0.006, 0.01, 0.01]} />
            <meshStandardMaterial color="#1a1f28" />
          </mesh>
          <mesh position={[0, -0.012, 0.014]}>
            <boxGeometry args={[0.006, 0.01, 0.01]} />
            <meshStandardMaterial color="#1a1f28" />
          </mesh>
        </group>

        {/* Iconic Pak Fan Rotary Dimmer Module (right side of plate, Z +0.088) */}
        <group position={[0.024, 0, 0.088]}>
          {/* Printed speed scale dial ring */}
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.052, 0.054, 0.01, 24]} />
            <meshStandardMaterial color="#e4ddcd" roughness={0.4} />
          </mesh>
          {/* Speed Pips (0..5) + Glowing Red 99 Turbo Pip */}
          {[0, 1, 2, 3, 4, 5, 6].map((pip) => {
            const ang = -0.4 - pip * 0.36;
            const py = Math.cos(ang) * 0.043;
            const pz = Math.sin(ang) * 0.043;
            const isTurboPip = pip === 6;
            const isLit = isTurboPip ? fanSpeed >= 99 : fanSpeed === pip;
            return (
              <mesh key={`pip-${pip}`} position={[0.007, py, pz]}>
                <sphereGeometry args={[0.0045, 8, 8]} />
                <meshStandardMaterial
                  color={isTurboPip ? '#ef4444' : isLit ? '#38bdf8' : '#475569'}
                  emissive={
                    isTurboPip
                      ? '#ef4444'
                      : isLit
                        ? '#38bdf8'
                        : '#000000'
                  }
                  emissiveIntensity={
                    isTurboPip ? (fanSpeed >= 99 ? 3.2 : 0.9) : isLit ? 2.2 : 0
                  }
                />
              </mesh>
            );
          })}

          {/* Physically Rotating Dimmer Knob */}
          <group ref={knobRef} position={[0.02, 0, 0]}>
            <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.024, 0.028, 0.026, 20]} />
              <meshStandardMaterial
                color={fanSpeed >= 99 ? '#f43f5e' : '#faf6ed'}
                roughness={0.28}
                emissive={fanSpeed >= 99 ? '#ef4444' : '#000000'}
                emissiveIntensity={fanSpeed >= 99 ? 0.8 : 0}
              />
            </mesh>
            {/* Tactile Pointer Wing Ridge */}
            <mesh position={[0.006, 0.011, 0]}>
              <boxGeometry args={[0.018, 0.024, 0.009]} />
              <meshStandardMaterial color="#1e293b" roughness={0.45} />
            </mesh>
          </group>
        </group>
      </group>

      {/* ==================================================================== */}
      {/* 11. CLICKABLE UPS INVERTER BOX + TUBULAR BATTERY                     */}
      {/*     Position: X = -2.85, Y = 0.45, Z = +2.25                         */}
      {/* ==================================================================== */}
      <group
        position={[-2.85, 0, 2.25]}
        name="ups-inverter-station"
        onClick={handleUpsClick}
        onPointerOver={(e) => {
          if (!interactive) return;
          e.stopPropagation();
          setHoverUps(true);
          audioEngine.playSfx('hover');
        }}
        onPointerOut={(e) => {
          if (!interactive) return;
          e.stopPropagation();
          setHoverUps(false);
        }}
      >
        {/* Two-Tier Dark Powder-Coated Metal UPS Trolley Stand */}
        {/* 4 Corner Upright Legs */}
        {[
          [-0.19, -0.17],
          [0.19, -0.17],
          [-0.19, 0.17],
          [0.19, 0.17],
        ].map(([lx, lz], i) => (
          <mesh key={`ups-leg-${i}`} position={[lx, 0.28, lz]} castShadow>
            <boxGeometry args={[0.022, 0.56, 0.022]} />
            <meshStandardMaterial color="#1f2532" roughness={0.48} metalness={0.7} />
          </mesh>
        ))}
        {/* Lower Battery Shelf */}
        <mesh position={[0, 0.045, 0]} receiveShadow>
          <boxGeometry args={[0.4, 0.022, 0.36]} />
          <meshStandardMaterial color="#252c3b" roughness={0.55} metalness={0.6} />
        </mesh>
        {/* Upper Inverter Shelf (supports UPS centered at Y = 0.45) */}
        <mesh position={[0, 0.34, 0]} receiveShadow>
          <boxGeometry args={[0.4, 0.022, 0.36]} />
          <meshStandardMaterial color="#252c3b" roughness={0.55} metalness={0.6} />
        </mesh>

        {/* Heavy Pakistani Lead-Acid Tubular Battery (lower tier) */}
        <group position={[0, 0.175, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.31, 0.23, 0.24]} />
            <meshStandardMaterial color="#e8e4da" roughness={0.42} />
          </mesh>
          {/* Black Battery Top Lid */}
          <mesh position={[0, 0.12, 0]}>
            <boxGeometry args={[0.32, 0.028, 0.25]} />
            <meshStandardMaterial color="#161b24" roughness={0.5} />
          </mesh>
          {/* 6 Red Acid-Level Filler Caps */}
          {[-0.1, -0.06, -0.02, 0.02, 0.06, 0.1].map((cx, i) => (
            <mesh key={`cap-${i}`} position={[cx, 0.142, 0]}>
              <cylinderGeometry args={[0.012, 0.012, 0.018, 10]} />
              <meshStandardMaterial color="#dc2626" roughness={0.38} />
            </mesh>
          ))}
          {/* Thick Red (+) & Black (-) Jumper Cables Climbing to Inverter */}
          <mesh position={[0.11, 0.21, 0.095]} rotation={[0.14, 0, -0.1]}>
            <cylinderGeometry args={[0.01, 0.01, 0.19, 8]} />
            <meshStandardMaterial color="#dc2626" roughness={0.55} />
          </mesh>
          <mesh position={[-0.11, 0.21, 0.095]} rotation={[0.14, 0, 0.1]}>
            <cylinderGeometry args={[0.01, 0.01, 0.19, 8]} />
            <meshStandardMaterial color="#111827" roughness={0.55} />
          </mesh>
        </group>

        {/* Homage / Inverex Style UPS Inverter Box (centered at Y = 0.45) */}
        <group position={[0, 0.45, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.35, 0.2, 0.31]} />
            <meshStandardMaterial
              color="#1b2230"
              roughness={0.36}
              metalness={0.62}
              emissive={hoverUps ? accentColor : '#000000'}
              emissiveIntensity={hoverUps ? 0.22 : 0}
            />
          </mesh>
          {/* Brushed Silver Front Fascia Facing +X (into room) */}
          <mesh position={[0.177, 0, 0]}>
            <boxGeometry args={[0.008, 0.172, 0.285]} />
            <meshStandardMaterial
              color="#2e384b"
              roughness={0.32}
              metalness={0.75}
            />
          </mesh>
          {/* Glowing Voltage & Status LCD Display */}
          <mesh position={[0.183, 0.018, -0.025]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[0.13, 0.068]} />
            <meshStandardMaterial
              map={isLoadShedding ? localTextures.upsBackup : localTextures.upsNormal}
              emissiveMap={
                isLoadShedding ? localTextures.upsBackup : localTextures.upsNormal
              }
              emissive={isLoadShedding ? '#f59e0b' : '#10b981'}
              emissiveIntensity={1.25}
            />
          </mesh>
          {/* Glowing Green MAINS LED */}
          <mesh position={[0.183, 0.036, 0.088]}>
            <sphereGeometry args={[0.011, 10, 10]} />
            <meshStandardMaterial
              ref={upsMainsLedMatRef}
              color="#10b981"
              emissive="#10b981"
              emissiveIntensity={2.1}
            />
          </mesh>
          {/* Blinking Amber/Red BACKUP / LOAD-SHEDDING LED */}
          <mesh position={[0.183, -0.012, 0.088]}>
            <sphereGeometry args={[0.012, 10, 10]} />
            <meshStandardMaterial
              ref={upsBackupLedMatRef}
              color="#ef4444"
              emissive="#ff4500"
              emissiveIntensity={0.05}
            />
          </mesh>
          {/* Subtle Red LED Light Spill during Blackout */}
          <pointLight
            ref={upsRedLightRef}
            position={[0.28, 0.02, 0.08]}
            color="#ff5522"
            intensity={0}
            distance={1.8}
            decay={2}
          />
        </group>

        {/* Wall-Mounted Emergency Rechargeable Battery Bulb (glows warm dim ONLY during Load-Shedding!) */}
        <group position={[-0.21, 0.88, 0]}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.032, 0.036, 0.045, 14]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.4} />
          </mesh>
          <mesh position={[0.045, 0, 0]}>
            <sphereGeometry args={[0.038, 14, 12]} />
            <meshStandardMaterial
              ref={emergencyBulbMatRef}
              color="#fff3d1"
              emissive="#ffbe6b"
              emissiveIntensity={0}
              roughness={0.25}
            />
          </mesh>
          <pointLight
            ref={emergencyLightRef}
            position={[0.14, 0.05, 0]}
            color="#ffbe6b"
            intensity={0}
            distance={4.2}
            decay={1.9}
          />
        </group>
      </group>

      {/* ==================================================================== */}
      {/* 12. COZY BED (X = -1.96, Z = +0.68, W 1.72, L 2.30 -> X <= -1.10!)   */}
      {/* ==================================================================== */}
      <group position={[-1.96, 0, 0.68]} name="cozy-bed">
        {/* 4 Tapered Solid Walnut Legs */}
        {[
          [-0.81, -1.09],
          [0.81, -1.09],
          [-0.81, 1.09],
          [0.81, 1.09],
        ].map(([bx, bz], i) => (
          <mesh key={`bed-leg-${i}`} position={[bx, 0.12, bz]} castShadow>
            <cylinderGeometry args={[0.036, 0.024, 0.24, 12]} />
            <meshStandardMaterial
              map={walnutWood.map}
              roughness={0.42}
            />
          </mesh>
        ))}

        {/* Walnut Bedframe Apron Box */}
        <mesh position={[0, 0.255, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.72, 0.16, 2.3]} />
          <meshStandardMaterial
            map={walnutWood.map}
            bumpMap={walnutWood.bumpMap}
            bumpScale={0.012}
            roughnessMap={walnutWood.roughnessMap}
            roughness={0.55}
          />
        </mesh>

        {/* Sculpted Paneled Walnut Headboard (at Back end Z = -1.11) */}
        <group position={[0, 0.72, -1.11]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[1.74, 0.92, 0.085]} />
            <meshStandardMaterial
              map={walnutWood.map}
              bumpMap={walnutWood.bumpMap}
              bumpScale={0.014}
              roughness={0.48}
            />
          </mesh>
          {/* Top chamfered crown cap */}
          <mesh position={[0, 0.475, 0]} castShadow>
            <boxGeometry args={[1.78, 0.048, 0.11]} />
            <meshStandardMaterial map={walnutWood.map} roughness={0.4} />
          </mesh>
          {/* Vertical architectural inset trim flutes */}
          {[-0.56, 0, 0.56].map((fx, i) => (
            <mesh key={`hb-flute-${i}`} position={[fx, 0.05, 0.045]}>
              <boxGeometry args={[0.42, 0.62, 0.015]} />
              <meshStandardMaterial
                map={walnutWood.map}
                color="#7d5336"
                roughness={0.52}
              />
            </mesh>
          ))}
        </group>

        {/* Low Footboard Rail */}
        <mesh position={[0, 0.36, 1.13]} castShadow>
          <boxGeometry args={[1.74, 0.26, 0.06]} />
          <meshStandardMaterial map={walnutWood.map} roughness={0.46} />
        </mesh>

        {/* Plump Quilted Cream Mattress */}
        <mesh position={[0, 0.41, 0.01]} castShadow receiveShadow>
          <boxGeometry args={[1.62, 0.22, 2.14]} />
          <meshStandardMaterial color="#f5efe4" roughness={0.86} />
        </mesh>

        {/* Sculpted Folded Duvet / Blanket Layer (color shifts smoothly by roomTheme) */}
        <group position={[0, 0.47, 0.32]}>
          {/* Main plush quilt top */}
          <mesh material={sharedMats.duvet} castShadow receiveShadow>
            <boxGeometry args={[1.68, 0.13, 1.54]} />
          </mesh>
          {/* Rounded soft drape overhang along right side edge */}
          <mesh
            position={[0.84, -0.09, 0]}
            material={sharedMats.duvet}
            castShadow
          >
            <boxGeometry args={[0.045, 0.22, 1.52]} />
          </mesh>
          {/* Rounded soft drape overhang along left side edge */}
          <mesh
            position={[-0.84, -0.09, 0]}
            material={sharedMats.duvet}
            castShadow
          >
            <boxGeometry args={[0.045, 0.22, 1.52]} />
          </mesh>
          {/* Crisp Folded Cream Sheet Cuff near Head */}
          <mesh position={[0, 0.02, -0.76]} castShadow>
            <boxGeometry args={[1.69, 0.145, 0.22]} />
            <meshStandardMaterial color="#efe8dc" roughness={0.88} />
          </mesh>
          {/* Decorative Woven Foot Runner Throw Blanket */}
          <mesh position={[0, 0.072, 0.48]} castShadow>
            <boxGeometry args={[1.71, 0.025, 0.38]} />
            <meshStandardMaterial
              color={
                roomTheme === 'euro_studio'
                  ? '#64748b'
                  : roomTheme === 'commissioner_office'
                    ? '#c99738'
                    : '#9a3428'
              }
              roughness={0.95}
            />
          </mesh>
        </group>

        {/* Two Plump Sculpted Beveled Pillows + Accent Bolster */}
        <mesh
          geometry={customGeos.pillowGeo}
          position={[-0.39, 0.61, -0.79]}
          rotation={[0.38, 0.06, 0.04]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color="#faf6ee" roughness={0.86} />
        </mesh>
        <mesh
          geometry={customGeos.pillowGeo}
          position={[0.39, 0.61, -0.79]}
          rotation={[0.38, -0.08, -0.03]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color="#f6f1e7" roughness={0.86} />
        </mesh>
        {/* Cozy Accent Bolster Cushion */}
        <mesh
          position={[0, 0.58, -0.62]}
          rotation={[0, 0.04, Math.PI / 2]}
          castShadow
        >
          <cylinderGeometry args={[0.082, 0.082, 0.52, 16]} />
          <meshStandardMaterial
            color={accentColor}
            roughness={0.88}
          />
        </mesh>
      </group>

      {/* ==================================================================== */}
      {/* 13. BEDSIDE NIGHTSTAND + RETRO ALARM CLOCK + GLASS WATER BOTTLE      */}
      {/*     Position: X = -2.55, Z = -1.02 (0.62 x 0.56 x 0.62)              */}
      {/* ==================================================================== */}
      <group position={[-2.55, 0, -1.02]} name="bedside-nightstand">
        {/* 4 Short Tapered Walnut Feet */}
        {[
          [-0.25, -0.25],
          [0.25, -0.25],
          [-0.25, 0.25],
          [0.25, 0.25],
        ].map(([nx, nz], i) => (
          <mesh key={`ns-leg-${i}`} position={[nx, 0.055, nz]} castShadow>
            <cylinderGeometry args={[0.024, 0.018, 0.11, 10]} />
            <meshStandardMaterial map={walnutWood.map} roughness={0.45} />
          </mesh>
        ))}

        {/* Cabinet Body */}
        <mesh position={[0, 0.325, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.58, 0.43, 0.58]} />
          <meshStandardMaterial
            map={walnutWood.map}
            bumpMap={walnutWood.bumpMap}
            bumpScale={0.012}
            roughness={0.5}
          />
        </mesh>
        {/* Overhanging Beveled Tabletop Surface at Y = 0.56 */}
        <mesh position={[0, 0.548, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.62, 0.024, 0.62]} />
          <meshStandardMaterial
            map={walnutWood.map}
            roughness={0.38}
          />
        </mesh>

        {/* 2 Recessed Front Drawers (facing +X into room) + Brushed Brass Handles */}
        {[0.42, 0.23].map((dy, i) => (
          <group key={`drawer-${i}`} position={[0.295, dy, 0]}>
            <mesh castShadow>
              <boxGeometry args={[0.018, 0.165, 0.5]} />
              <meshStandardMaterial
                map={walnutWood.map}
                color="#966a47"
                roughness={0.44}
              />
            </mesh>
            <mesh position={[0.018, 0, 0]}>
              <boxGeometry args={[0.014, 0.016, 0.14]} />
              <meshStandardMaterial
                color="#d8a846"
                roughness={0.22}
                metalness={0.9}
              />
            </mesh>
          </group>
        ))}

        {/* Detailed Retro Digital Alarm Clock (top of nightstand, angled toward viewer) */}
        <group position={[0.06, 0.618, 0.08]} rotation={[0, 0.65, 0]}>
          {/* Dark Smoked ABS Retro Housing */}
          <mesh castShadow>
            <boxGeometry args={[0.2, 0.108, 0.095]} />
            <meshStandardMaterial
              color="#141821"
              roughness={0.34}
              metalness={0.25}
            />
          </mesh>
          {/* Chrome Top Snooze Bar */}
          <mesh position={[0, 0.058, -0.005]}>
            <boxGeometry args={[0.11, 0.014, 0.036]} />
            <meshStandardMaterial
              color="#cbd5e1"
              roughness={0.22}
              metalness={0.88}
            />
          </mesh>
          {/* Glowing 7-Segment LED Display Face */}
          <mesh position={[0, -0.004, 0.049]}>
            <planeGeometry args={[0.175, 0.084]} />
            <meshStandardMaterial
              map={alarmClockTex}
              emissiveMap={alarmClockTex}
              emissive={isLateGrind ? '#ff3b30' : '#38bdf8'}
              emissiveIntensity={1.65}
              roughness={0.18}
            />
          </mesh>
        </group>

        {/* Translucent Glass Water Bottle Beside Clock */}
        <group position={[-0.14, 0.56, -0.1]}>
          {/* Glass Outer Shell */}
          <mesh geometry={customGeos.bottleGeo} castShadow>
            <meshPhysicalMaterial
              color="#d8f2ff"
              transparent
              opacity={0.36}
              roughness={0.06}
              metalness={0.05}
              reflectivity={0.95}
              depthWrite={false}
            />
          </mesh>
          {/* Inner Clear Water Volume */}
          <mesh position={[0, 0.072, 0]}>
            <cylinderGeometry args={[0.034, 0.034, 0.135, 18]} />
            <meshStandardMaterial
              color="#7dd3fc"
              transparent
              opacity={0.44}
              roughness={0.1}
            />
          </mesh>
          {/* Brushed Metal Bottle Screw Cap */}
          <mesh position={[0, 0.238, 0]}>
            <cylinderGeometry args={[0.019, 0.019, 0.022, 16]} />
            <meshStandardMaterial
              color="#cbd5e1"
              roughness={0.25}
              metalness={0.88}
            />
          </mesh>
        </group>

        {/* Tiny Floor Power Strip with Glowing Red Rocker Switch LED */}
        <group position={[0.41, 0.02, -0.1]} rotation={[0, 0.28, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.075, 0.034, 0.26]} />
            <meshStandardMaterial color="#e8edf2" roughness={0.42} />
          </mesh>
          {/* 3 Dark Multi-Socket Recesses */}
          {[-0.065, -0.005, 0.055].map((pz, i) => (
            <mesh key={`sock-${i}`} position={[0, 0.018, pz]}>
              <boxGeometry args={[0.042, 0.004, 0.04]} />
              <meshStandardMaterial color="#252c38" roughness={0.6} />
            </mesh>
          ))}
          {/* Glowing Red Surge Switch LED */}
          <mesh position={[0, 0.02, 0.105]}>
            <boxGeometry args={[0.024, 0.008, 0.026]} />
            <meshStandardMaterial
              color="#ef4444"
              emissive="#ff2a2a"
              emissiveIntensity={isLoadShedding ? 0.06 : 2.6}
            />
          </mesh>
        </group>
      </group>

      {/* ==================================================================== */}
      {/* 14. PAKISTANI WOVEN BOKHARA RUG / MODERN RUG (X = +0.55, Z = +0.55)  */}
      {/*     Size: 2.75 x 2.25 at Y = 0.008 (zero Z-fighting with Y = 0.0!)   */}
      {/* ==================================================================== */}
      <mesh position={[0.55, 0.008, 0.55]} receiveShadow name="floor-rug">
        <boxGeometry args={[2.75, 0.014, 2.25]} />
        <meshStandardMaterial
          map={isModernRug ? localTextures.modernRug : pakRugTex}
          color={
            roomTheme === 'commissioner_office' ? '#f2dfbc' : '#ffffff'
          }
          roughness={0.94}
          metalness={0.0}
        />
      </mesh>

      {/* ==================================================================== */}
      {/* 15. LOAD-SHEDDING INTERACTIVE MOUSE-FOLLOWING 3D FLASHLIGHT CONE     */}
      {/* ==================================================================== */}
      <primitive object={flashlightTarget} />
      <spotLight
        ref={flashlightSpotRef}
        position={[flashlightOrigin.x, flashlightOrigin.y, flashlightOrigin.z]}
        target={flashlightTarget}
        color="#fff2d6"
        intensity={0}
        distance={11}
        angle={0.34}
        penumbra={0.68}
        decay={1.35}
      />
      {/* Ultra-Subtle Volumetric Dust Beam Cone Aligned to Flashlight */}
      <mesh
        ref={flashlightConeRef}
        geometry={customGeos.coneGeo}
        visible={false}
        renderOrder={4}
      >
        <meshBasicMaterial
          color="#fff0cc"
          transparent
          opacity={0.048}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
};

export default RoomShell;
