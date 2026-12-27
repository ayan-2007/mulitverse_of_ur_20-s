import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Html } from '@react-three/drei';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { audioEngine } from '../audio/audioEngine';
import { ARTIFACT_HOVER_LINES } from '../audio/voiceScripts';
import { CAREER_PATH_LIST } from '../data/paths';
import { useMultiverseStore } from '../store/useMultiverseStore';
import type { CareerPathConfig, CareerPathId } from '../types/multiverse';

export interface DecisionArtifactsProps {
  visible: boolean;
  interactive?: boolean;
}

const HUB_CENTER: [number, number, number] = [0.55, 1.68, 0.65];
const ORBIT_RADIUS_X = 1.36;
const ORBIT_RADIUS_Z = 1.24;

// ============================================================================
// 1. MBBS — Sculpted Medical Stethoscope + Crimson Medical Cross Halo
// ============================================================================

const StethoscopeSculpture: React.FC<{ hovered: boolean }> = ({ hovered }) => {
  const { leftArmGeo, rightArmGeo, hoseGeo } = useMemo(() => {
    const leftCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.085, 0.165, 0.015),
      new THREE.Vector3(-0.125, 0.105, 0.01),
      new THREE.Vector3(-0.095, 0.015, 0.0),
      new THREE.Vector3(-0.012, -0.055, 0.0),
    ]);
    const rightCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.085, 0.165, 0.015),
      new THREE.Vector3(0.125, 0.105, 0.01),
      new THREE.Vector3(0.095, 0.015, 0.0),
      new THREE.Vector3(0.012, -0.055, 0.0),
    ]);
    const hoseCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.0, -0.055, 0.0),
      new THREE.Vector3(-0.02, -0.155, 0.025),
      new THREE.Vector3(0.065, -0.215, 0.04),
      new THREE.Vector3(0.145, -0.155, 0.02),
      new THREE.Vector3(0.115, -0.065, 0.045),
    ]);

    return {
      leftArmGeo: new THREE.TubeGeometry(leftCurve, 28, 0.0105, 12, false),
      rightArmGeo: new THREE.TubeGeometry(rightCurve, 28, 0.0105, 12, false),
      hoseGeo: new THREE.TubeGeometry(hoseCurve, 40, 0.0145, 14, false),
    };
  }, []);

  useEffect(() => {
    return () => {
      leftArmGeo.dispose();
      rightArmGeo.dispose();
      hoseGeo.dispose();
    };
  }, [leftArmGeo, rightArmGeo, hoseGeo]);

  return (
    <group position={[0, 0.02, 0]} scale={[1.18, 1.18, 1.18]}>
      {/* Polished Chrome Binaural Ear Tubes */}
      <mesh geometry={leftArmGeo} castShadow>
        <meshStandardMaterial color="#e2e8f0" roughness={0.14} metalness={0.94} />
      </mesh>
      <mesh geometry={rightArmGeo} castShadow>
        <meshStandardMaterial color="#e2e8f0" roughness={0.14} metalness={0.94} />
      </mesh>

      {/* Spring Tension U-Bridge */}
      <mesh position={[0, -0.055, 0]} castShadow>
        <cylinderGeometry args={[0.018, 0.016, 0.036, 16]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.2} metalness={0.9} />
      </mesh>

      {/* Dual Sculpted Soft-Silicone Earpieces */}
      {[-0.078, 0.078].map((ex, i) => (
        <mesh key={i} position={[ex, 0.168, 0.018]} rotation={[0, 0, i === 0 ? -0.55 : 0.55]}>
          <capsuleGeometry args={[0.015, 0.018, 8, 14]} />
          <meshStandardMaterial color="#181c24" roughness={0.55} metalness={0.1} />
        </mesh>
      ))}

      {/* Curved Dark Surgical Acoustic Hose */}
      <mesh geometry={hoseGeo} castShadow>
        <meshStandardMaterial color="#0f2f2b" roughness={0.42} metalness={0.16} />
      </mesh>

      {/* Machined Chrome Diaphragm Chest Piece */}
      <group position={[0.105, -0.052, 0.052]} rotation={[Math.PI / 2, 0.25, -0.35]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.058, 0.054, 0.022, 32]} />
          <meshStandardMaterial color="#eef2f6" roughness={0.12} metalness={0.96} />
        </mesh>
        {/* Non-chill Acoustic Rim */}
        <mesh position={[0, 0.012, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.055, 0.006, 12, 32]} />
          <meshStandardMaterial color="#0f172a" roughness={0.5} metalness={0.2} />
        </mesh>
        {/* Inner Translucent Acoustic Diaphragm */}
        <mesh position={[0, 0.0125, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.05, 28]} />
          <meshStandardMaterial
            color="#d1fae5"
            emissive="#10b981"
            emissiveIntensity={hovered ? 0.85 : 0.35}
            roughness={0.2}
          />
        </mesh>
        {/* Reverse Pediatric Bell Cup */}
        <mesh position={[0, -0.018, 0]}>
          <cylinderGeometry args={[0.032, 0.022, 0.022, 24]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.16} metalness={0.95} />
        </mesh>
      </group>

      {/* Glowing Crimson Medical Cross Halo Hovering Inside Loop */}
      <group position={[0, 0.065, -0.02]}>
        <mesh>
          <boxGeometry args={[0.095, 0.028, 0.016]} />
          <meshStandardMaterial
            color="#ff5566"
            emissive="#ef4444"
            emissiveIntensity={hovered ? 2.4 : 1.45}
            toneMapped={false}
          />
        </mesh>
        <mesh>
          <boxGeometry args={[0.028, 0.095, 0.016]} />
          <meshStandardMaterial
            color="#ff5566"
            emissive="#ef4444"
            emissiveIntensity={hovered ? 2.4 : 1.45}
            toneMapped={false}
          />
        </mesh>
        <mesh>
          <torusGeometry args={[0.088, 0.0045, 10, 36]} />
          <meshStandardMaterial
            color="#34d399"
            emissive="#10b981"
            emissiveIntensity={hovered ? 2.2 : 1.25}
            toneMapped={false}
          />
        </mesh>
      </group>
    </group>
  );
};

// ============================================================================
// 2. CS REMOTE — Mini RGB Mechanical Keyboard + Floating Emerald USD Prism
// ============================================================================

const KeyboardPrismSculpture: React.FC<{ hovered: boolean }> = ({ hovered }) => {
  const keysRef = useRef<THREE.InstancedMesh>(null);
  const prismRef = useRef<THREE.Group>(null);

  const keyCoords = useMemo(() => {
    const arr: Array<{ x: number; z: number; w: number; col: string }> = [];
    const rows = [-0.042, -0.014, 0.014, 0.042];
    rows.forEach((z, rIdx) => {
      if (rIdx === 3) {
        // Spacebar row
        arr.push({ x: -0.12, z, w: 0.036, col: '#1e293b' });
        arr.push({ x: -0.072, z, w: 0.036, col: '#1e293b' });
        arr.push({ x: 0.01, z, w: 0.115, col: '#22d3ee' });
        arr.push({ x: 0.095, z, w: 0.036, col: '#a855f7' });
        arr.push({ x: 0.136, z, w: 0.03, col: '#1e293b' });
      } else {
        for (let c = 0; c < 11; c++) {
          const x = -0.138 + c * 0.0276;
          const col =
            rIdx === 0 && c === 0
              ? '#f43f5e'
              : rIdx === 2 && c === 10
                ? '#22d3ee'
                : (rIdx + c) % 4 === 0
                  ? '#1e293b'
                  : '#141925';
          arr.push({ x, z, w: 0.022, col });
        }
      }
    });
    return arr;
  }, []);

  const keyGeo = useMemo(() => new THREE.BoxGeometry(1, 0.014, 0.021), []);
  const keyMat = useMemo(
    () => new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.15 }),
    []
  );
  const prismEdgesGeo = useMemo(() => {
    const oct = new THREE.OctahedronGeometry(0.115, 0);
    const edges = new THREE.EdgesGeometry(oct);
    oct.dispose();
    return edges;
  }, []);

  useEffect(() => {
    return () => {
      keyGeo.dispose();
      keyMat.dispose();
      prismEdgesGeo.dispose();
    };
  }, [keyGeo, keyMat, prismEdgesGeo]);

  useEffect(() => {
    const mesh = keysRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    keyCoords.forEach((k, i) => {
      dummy.position.set(k.x, 0.019, k.z);
      dummy.scale.set(k.w, 1, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      color.set(k.col);
      mesh.setColorAt(i, color);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [keyCoords]);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    if (prismRef.current) {
      prismRef.current.rotation.y += delta * (hovered ? 2.4 : 1.15);
      prismRef.current.position.y = 0.155 + Math.sin(t * 2.8) * 0.022;
    }
  });

  return (
    <group scale={[1.15, 1.15, 1.15]}>
      {/* Angled 60% CNC Aluminum Mechanical Keyboard */}
      <group position={[0, -0.075, 0.02]} rotation={[0.48, 0.08, -0.04]}>
        {/* Anodized Aluminum Case */}
        <mesh position={[0, 0.008, 0]} castShadow>
          <boxGeometry args={[0.335, 0.022, 0.132]} />
          <meshStandardMaterial color="#181e2c" roughness={0.28} metalness={0.85} />
        </mesh>
        {/* Glowing Cyan & Violet Underglow Perimeter */}
        <mesh position={[0, 0.001, 0]}>
          <boxGeometry args={[0.344, 0.006, 0.14]} />
          <meshStandardMaterial
            color="#22d3ee"
            emissive="#22d3ee"
            emissiveIntensity={hovered ? 2.4 : 1.5}
            toneMapped={false}
          />
        </mesh>
        {/* Luminous Backlit Switch Plate */}
        <mesh position={[0, 0.017, 0]}>
          <boxGeometry args={[0.312, 0.004, 0.112]} />
          <meshStandardMaterial
            color="#38bdf8"
            emissive="#a855f7"
            emissiveIntensity={hovered ? 1.8 : 1.0}
            toneMapped={false}
          />
        </mesh>
        {/* Sculpted Staggered Keycaps */}
        <instancedMesh ref={keysRef} args={[keyGeo, keyMat, keyCoords.length]} castShadow />
      </group>

      {/* Hovering Transparent Faceted Emerald USD Octahedron Crystal */}
      <group ref={prismRef} position={[0, 0.155, 0]}>
        <mesh scale={[0.92, 1.24, 0.92]} castShadow>
          <octahedronGeometry args={[0.115, 0]} />
          <meshPhysicalMaterial
            color="#10b981"
            emissive="#059669"
            emissiveIntensity={hovered ? 1.15 : 0.62}
            roughness={0.08}
            metalness={0.18}
            transmission={0.62}
            thickness={0.5}
            clearcoat={1}
            transparent
            opacity={0.9}
          />
        </mesh>
        <lineSegments geometry={prismEdgesGeo} scale={[0.93, 1.25, 0.93]}>
          <lineBasicMaterial color="#6ee7b7" />
        </lineSegments>

        {/* Inner Golden Dollar Core Bar */}
        <mesh>
          <boxGeometry args={[0.016, 0.11, 0.016]} />
          <meshStandardMaterial
            color="#fde047"
            emissive="#f59e0b"
            emissiveIntensity={hovered ? 2.2 : 1.3}
            toneMapped={false}
          />
        </mesh>
        <mesh position={[0, 0.018, 0]} rotation={[0, 0, Math.PI / 4]}>
          <torusGeometry args={[0.032, 0.006, 8, 16, Math.PI * 1.4]} />
          <meshStandardMaterial
            color="#fde047"
            emissive="#f59e0b"
            emissiveIntensity={hovered ? 2.0 : 1.2}
            toneMapped={false}
          />
        </mesh>
      </group>
    </group>
  );
};

// ============================================================================
// 3. ABROAD — Pakistani Green Passport + Boarding Pass + Orbiting Mini Jet
// ============================================================================

const PassportJetSculpture: React.FC<{ hovered: boolean }> = ({ hovered }) => {
  const jetOrbitRef = useRef<THREE.Group>(null);

  const jetFuselageGeo = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.0, -0.075),
      new THREE.Vector2(0.007, -0.06),
      new THREE.Vector2(0.013, -0.025),
      new THREE.Vector2(0.014, 0.035),
      new THREE.Vector2(0.01, 0.062),
      new THREE.Vector2(0.0, 0.078),
    ];
    return new THREE.LatheGeometry(pts, 18);
  }, []);

  const wingShapeGeo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0.024);
    s.lineTo(0.095, -0.028);
    s.lineTo(0.095, -0.044);
    s.lineTo(0, -0.016);
    s.lineTo(-0.095, -0.044);
    s.lineTo(-0.095, -0.028);
    s.closePath();
    return new THREE.ExtrudeGeometry(s, { depth: 0.005, bevelEnabled: false });
  }, []);

  useEffect(() => {
    return () => {
      jetFuselageGeo.dispose();
      wingShapeGeo.dispose();
    };
  }, [jetFuselageGeo, wingShapeGeo]);

  useFrame((_, delta) => {
    if (jetOrbitRef.current) {
      jetOrbitRef.current.rotation.y += delta * (hovered ? 2.3 : 1.35);
    }
  });

  return (
    <group scale={[1.15, 1.15, 1.15]}>
      {/* Pakistani Emerald Leather Passport Booklet */}
      <group rotation={[-0.12, -0.18, 0.08]}>
        {/* Front & Back Emerald Leather Covers */}
        <mesh position={[0, 0, 0.012]} castShadow>
          <boxGeometry args={[0.205, 0.285, 0.006]} />
          <meshStandardMaterial color="#064e3b" roughness={0.54} metalness={0.14} />
        </mesh>
        <mesh position={[0, 0, -0.012]} castShadow>
          <boxGeometry args={[0.205, 0.285, 0.006]} />
          <meshStandardMaterial color="#064e3b" roughness={0.54} metalness={0.14} />
        </mesh>
        {/* Spine Binding */}
        <mesh position={[-0.101, 0, 0]} castShadow>
          <boxGeometry args={[0.01, 0.286, 0.03]} />
          <meshStandardMaterial color="#04392b" roughness={0.48} metalness={0.18} />
        </mesh>
        {/* Cream Visa Pages Block */}
        <mesh position={[0.003, 0, 0]}>
          <boxGeometry args={[0.194, 0.274, 0.019]} />
          <meshStandardMaterial color="#f5ebd6" roughness={0.86} />
        </mesh>

        {/* Embossed Metallic Gold Border & Crescent/Crest Rings on Front Cover */}
        <mesh position={[0, 0, 0.016]}>
          <boxGeometry args={[0.172, 0.004, 0.002]} />
          <meshStandardMaterial color="#e6be6a" roughness={0.22} metalness={0.94} />
        </mesh>
        <mesh position={[0, 0.115, 0.016]}>
          <boxGeometry args={[0.142, 0.009, 0.002]} />
          <meshStandardMaterial color="#e6be6a" roughness={0.22} metalness={0.94} />
        </mesh>
        <mesh position={[0, -0.102, 0.016]}>
          <boxGeometry args={[0.115, 0.008, 0.002]} />
          <meshStandardMaterial color="#e6be6a" roughness={0.22} metalness={0.94} />
        </mesh>
        {/* Embossed Gold Crest Wreath & Crescent */}
        <mesh position={[0, 0.025, 0.0165]}>
          <torusGeometry args={[0.044, 0.0042, 10, 32]} />
          <meshStandardMaterial
            color="#f5d07a"
            emissive="#f59e0b"
            emissiveIntensity={hovered ? 0.7 : 0.22}
            roughness={0.2}
            metalness={0.95}
          />
        </mesh>
        <mesh position={[-0.004, 0.025, 0.017]} rotation={[0, 0, 0.65]}>
          <torusGeometry args={[0.022, 0.0048, 8, 24, Math.PI * 1.35]} />
          <meshStandardMaterial color="#fde68a" roughness={0.18} metalness={0.96} />
        </mesh>
        <mesh position={[0.014, 0.036, 0.0175]}>
          <octahedronGeometry args={[0.0095, 0]} />
          <meshStandardMaterial color="#fde68a" roughness={0.18} metalness={0.96} />
        </mesh>

        {/* Crisp Angled Ivory Boarding Pass Tucked Out Upper-Right */}
        <group position={[0.072, 0.095, 0.002]} rotation={[0, 0, -0.26]}>
          <mesh castShadow>
            <boxGeometry args={[0.155, 0.215, 0.004]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.55} />
          </mesh>
          {/* Airline Sky-Blue Header Bar */}
          <mesh position={[0, 0.088, 0.0028]}>
            <boxGeometry args={[0.155, 0.036, 0.001]} />
            <meshStandardMaterial
              color="#0284c7"
              emissive="#38bdf8"
              emissiveIntensity={hovered ? 0.9 : 0.35}
            />
          </mesh>
          {/* Barcode Lines */}
          {[-0.04, -0.026, -0.01, 0.006, 0.022, 0.042].map((bx, bi) => (
            <mesh key={bi} position={[bx, -0.068, 0.0028]}>
              <boxGeometry args={[bi % 2 === 0 ? 0.007 : 0.0035, 0.042, 0.001]} />
              <meshStandardMaterial color="#0f172a" roughness={0.7} />
            </mesh>
          ))}
        </group>
      </group>

      {/* Orbiting Tiny Sculpted Chrome Airplane + Glowing Sky Contrail */}
      <group ref={jetOrbitRef} rotation={[0.38, 0, -0.24]}>
        {/* Delicate Contrail Ring */}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.255, 0.0028, 8, 56]} />
          <meshStandardMaterial
            color="#7dd3fc"
            emissive="#38bdf8"
            emissiveIntensity={hovered ? 2.2 : 1.15}
            toneMapped={false}
          />
        </mesh>

        {/* Sculpted Miniature Jet Banking Along Orbit */}
        <group position={[0.255, 0, 0]} rotation={[0, 0, -0.32]}>
          {/* Fuselage pointing along -Z (tangent of counter-clockwise Y rotation) */}
          <mesh geometry={jetFuselageGeo} rotation={[-Math.PI / 2, 0, 0]} castShadow>
            <meshStandardMaterial color="#e2e8f0" roughness={0.14} metalness={0.94} />
          </mesh>
          {/* Swept Delta Main Wings */}
          <mesh geometry={wingShapeGeo} position={[0, -0.002, 0]} rotation={[-Math.PI / 2, 0, 0]} castShadow>
            <meshStandardMaterial color="#cbd5e1" roughness={0.18} metalness={0.92} />
          </mesh>
          {/* Tail Fin */}
          <mesh position={[0, 0.022, 0.056]} rotation={[0.35, 0, 0]}>
            <boxGeometry args={[0.004, 0.036, 0.026]} />
            <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={0.6} />
          </mesh>
          {/* Horizontal Tail Stabilizers */}
          <mesh position={[0, 0.004, 0.058]}>
            <boxGeometry args={[0.062, 0.0035, 0.018]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.2} metalness={0.9} />
          </mesh>
          {/* Twin Underwing Jet Pods */}
          {[-0.036, 0.036].map((ex, i) => (
            <mesh key={i} position={[ex, -0.009, 0.008]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.0055, 0.0045, 0.024, 10]} />
              <meshStandardMaterial color="#1e293b" roughness={0.3} metalness={0.85} />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  );
};

// ============================================================================
// 4. CSS — Antique Brass Fountain Pen + Embossed Crimson Wax Seal
// ============================================================================

const FountainPenSealSculpture: React.FC<{ hovered: boolean }> = ({ hovered }) => {
  const { barrelGeo, nibGeo } = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.011, 0.022),
      new THREE.Vector2(0.017, 0.055),
      new THREE.Vector2(0.0185, 0.145),
      new THREE.Vector2(0.017, 0.275),
      new THREE.Vector2(0.013, 0.345),
      new THREE.Vector2(0.006, 0.37),
      new THREE.Vector2(0.0, 0.375),
    ];
    const barrel = new THREE.LatheGeometry(pts, 24);

    // Diamond-tapered 18k Gold Fountain Pen Nib
    const ns = new THREE.Shape();
    ns.moveTo(0, 0);
    ns.lineTo(0.012, 0.036);
    ns.lineTo(0.008, 0.064);
    ns.lineTo(-0.008, 0.064);
    ns.lineTo(-0.012, 0.036);
    ns.closePath();
    const nib = new THREE.ExtrudeGeometry(ns, {
      depth: 0.0032,
      bevelEnabled: true,
      bevelThickness: 0.001,
      bevelSize: 0.0008,
      bevelSegments: 2,
    });
    nib.translate(0, 0, -0.0016);

    return { barrelGeo: barrel, nibGeo: nib };
  }, []);

  useEffect(() => {
    return () => {
      barrelGeo.dispose();
      nibGeo.dispose();
    };
  }, [barrelGeo, nibGeo]);

  const waxBeadAngles = useMemo(
    () => Array.from({ length: 16 }, (_, i) => (i / 16) * Math.PI * 2),
    []
  );

  return (
    <group scale={[1.18, 1.18, 1.18]}>
      {/* Embossed Crimson Wax Seal Disc + Ribbon Tails */}
      <group position={[0, -0.11, 0]} rotation={[0.38, 0, 0]}>
        {/* Main Crimson Wax Disc */}
        <mesh castShadow>
          <cylinderGeometry args={[0.132, 0.14, 0.026, 32]} />
          <meshStandardMaterial color="#8f161b" roughness={0.34} metalness={0.14} />
        </mesh>
        {/* Organic Undulating Scalloped Wax Rim Beads */}
        {waxBeadAngles.map((ang, i) => (
          <mesh key={i} position={[Math.cos(ang) * 0.132, 0.006, Math.sin(ang) * 0.132]}>
            <sphereGeometry args={[0.018 + (i % 3) * 0.0025, 10, 10]} />
            <meshStandardMaterial color="#9e1b20" roughness={0.32} metalness={0.14} />
          </mesh>
        ))}
        {/* Raised Inner Wax Ring & Gold Heraldic Crest */}
        <mesh position={[0, 0.015, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.092, 0.007, 10, 32]} />
          <meshStandardMaterial color="#b91c1c" roughness={0.28} metalness={0.2} />
        </mesh>
        <mesh position={[0, 0.018, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.062, 0.0045, 10, 28]} />
          <meshStandardMaterial
            color="#f5c451"
            emissive="#d97706"
            emissiveIntensity={hovered ? 1.4 : 0.45}
            roughness={0.2}
            metalness={0.94}
          />
        </mesh>
        <mesh position={[0, 0.02, 0]} rotation={[0, Math.PI / 4, 0]}>
          <octahedronGeometry args={[0.028, 0]} />
          <meshStandardMaterial
            color="#fde68a"
            emissive="#f59e0b"
            emissiveIntensity={hovered ? 1.5 : 0.5}
            roughness={0.18}
            metalness={0.95}
          />
        </mesh>

        {/* Satin Gold Ribbon Tails Extending Out Beneath Seal */}
        {[-0.036, 0.036].map((rx, i) => (
          <mesh key={i} position={[rx, -0.015, 0.13]} rotation={[0.14, i === 0 ? -0.18 : 0.18, 0]}>
            <boxGeometry args={[0.038, 0.004, 0.14]} />
            <meshStandardMaterial color="#d4a348" roughness={0.32} metalness={0.78} />
          </mesh>
        ))}
      </group>

      {/* Poised Antique Obsidian & Brushed-Brass Fountain Pen */}
      <group position={[0.015, -0.055, 0.02]} rotation={[0.15, 0.25, -0.62]}>
        {/* Sculpted 18k Gold Split Nib Tip */}
        <mesh geometry={nibGeo} position={[0, 0.0, 0]} castShadow>
          <meshStandardMaterial
            color="#f7d574"
            emissive="#f59e0b"
            emissiveIntensity={hovered ? 1.2 : 0.38}
            roughness={0.14}
            metalness={0.96}
          />
        </mesh>
        {/* Center Ink Slit Accent */}
        <mesh position={[0, 0.024, 0.0022]}>
          <boxGeometry args={[0.0018, 0.034, 0.001]} />
          <meshStandardMaterial color="#0f172a" roughness={0.8} />
        </mesh>
        {/* Gold Collar Ring */}
        <mesh position={[0, 0.064, 0]}>
          <cylinderGeometry args={[0.0155, 0.0135, 0.014, 20]} />
          <meshStandardMaterial color="#e0b252" roughness={0.2} metalness={0.94} />
        </mesh>
        {/* Obsidian Lacquer Tapered Barrel */}
        <mesh geometry={barrelGeo} position={[0, 0.055, 0]} castShadow>
          <meshStandardMaterial color="#11141c" roughness={0.18} metalness={0.42} />
        </mesh>
        {/* Triple Decorative Gold Cap Bands */}
        {[0.18, 0.195, 0.21].map((by, bi) => (
          <mesh key={bi} position={[0, by, 0]}>
            <cylinderGeometry args={[0.0195, 0.0195, 0.006, 24]} />
            <meshStandardMaterial color="#e8be66" roughness={0.2} metalness={0.94} />
          </mesh>
        ))}
        {/* Curved Gold Pocket Clip */}
        <mesh position={[0.022, 0.305, 0]}>
          <boxGeometry args={[0.005, 0.135, 0.008]} />
          <meshStandardMaterial color="#e8be66" roughness={0.22} metalness={0.94} />
        </mesh>
        {/* Brass Tail Finial Jewel */}
        <mesh position={[0, 0.432, 0]}>
          <sphereGeometry args={[0.01, 14, 14]} />
          <meshStandardMaterial color="#f5d07a" roughness={0.2} metalness={0.95} />
        </mesh>
      </group>
    </group>
  );
};

// ============================================================================
// 5. STARTUP — Retro-Futuristic Chrome & Neon Rocket
// ============================================================================

const ChromeRocketSculpture: React.FC<{ hovered: boolean }> = ({ hovered }) => {
  const outerFlameRef = useRef<THREE.Mesh>(null);
  const innerFlameRef = useRef<THREE.Mesh>(null);

  const { fuselageGeo, finGeo } = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.0, -0.14),
      new THREE.Vector2(0.044, -0.135),
      new THREE.Vector2(0.068, -0.075),
      new THREE.Vector2(0.08, 0.015),
      new THREE.Vector2(0.072, 0.095),
      new THREE.Vector2(0.045, 0.175),
      new THREE.Vector2(0.016, 0.228),
      new THREE.Vector2(0.0, 0.255),
    ];
    const fuselage = new THREE.LatheGeometry(pts, 32);

    // Swept Retro-Sci-Fi Tail Fin
    const fs = new THREE.Shape();
    fs.moveTo(0.045, -0.02);
    fs.quadraticCurveTo(0.145, -0.065, 0.155, -0.165);
    fs.lineTo(0.118, -0.165);
    fs.quadraticCurveTo(0.095, -0.115, 0.04, -0.125);
    fs.closePath();
    const fin = new THREE.ExtrudeGeometry(fs, {
      depth: 0.01,
      bevelEnabled: true,
      bevelThickness: 0.002,
      bevelSize: 0.002,
      bevelSegments: 2,
    });
    fin.translate(0, 0, -0.005);

    return { fuselageGeo: fuselage, finGeo: fin };
  }, []);

  useEffect(() => {
    return () => {
      fuselageGeo.dispose();
      finGeo.dispose();
    };
  }, [fuselageGeo, finGeo]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const flicker = 0.88 + Math.sin(t * 36) * 0.14 + Math.cos(t * 53) * 0.09;
    const boost = hovered ? 1.32 : 1.0;
    if (outerFlameRef.current) {
      outerFlameRef.current.scale.set(1, flicker * boost, 1);
    }
    if (innerFlameRef.current) {
      innerFlameRef.current.scale.set(0.95, (flicker * 1.08) * boost, 0.95);
    }
  });

  const finAngles = [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3];

  return (
    <group rotation={[0.08, 0, -0.22]} scale={[1.12, 1.12, 1.12]}>
      {/* Mirror-Chrome Teardrop Fuselage */}
      <mesh geometry={fuselageGeo} castShadow>
        <meshStandardMaterial color="#e5ebf4" roughness={0.14} metalness={0.94} />
      </mesh>

      {/* Blazing Crimson Nose Cone Cap */}
      <mesh position={[0, 0.215, 0]} castShadow>
        <coneGeometry args={[0.042, 0.092, 28]} />
        <meshStandardMaterial
          color="#f43f5e"
          emissive="#be123c"
          emissiveIntensity={hovered ? 0.85 : 0.35}
          roughness={0.22}
          metalness={0.55}
        />
      </mesh>

      {/* Gold Mid-Fuselage Telemetry Rings */}
      {[0.142, -0.095].map((ry, ri) => (
        <mesh key={ri} position={[0, ry, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[ri === 0 ? 0.056 : 0.062, 0.0055, 10, 32]} />
          <meshStandardMaterial color="#e5b856" roughness={0.2} metalness={0.92} />
        </mesh>
      ))}

      {/* Recessed Brass Porthole & Glowing Cyan Glass Window */}
      <group position={[0, 0.045, 0.075]}>
        <mesh>
          <torusGeometry args={[0.032, 0.0065, 12, 28]} />
          <meshStandardMaterial color="#d4a348" roughness={0.22} metalness={0.94} />
        </mesh>
        <mesh scale={[1, 1, 0.55]}>
          <sphereGeometry args={[0.029, 20, 16]} />
          <meshStandardMaterial
            color="#bae6fd"
            emissive="#38bdf8"
            emissiveIntensity={hovered ? 2.4 : 1.5}
            roughness={0.12}
            toneMapped={false}
          />
        </mesh>
      </group>

      {/* 3 Swept Aerodynamic Crimson/Amber Tail Fins + Stabilizer Pods */}
      {finAngles.map((ang, i) => (
        <group key={i} rotation={[0, ang, 0]}>
          <mesh geometry={finGeo} castShadow>
            <meshStandardMaterial color="#e11d48" roughness={0.28} metalness={0.52} />
          </mesh>
          {/* Wingtip Pod */}
          <mesh position={[0.145, -0.155, 0]} castShadow>
            <capsuleGeometry args={[0.011, 0.042, 8, 12]} />
            <meshStandardMaterial color="#f59e0b" roughness={0.24} metalness={0.85} />
          </mesh>
        </group>
      ))}

      {/* Gunmetal Engine Bell Nozzle */}
      <mesh position={[0, -0.155, 0]} castShadow>
        <cylinderGeometry args={[0.036, 0.048, 0.038, 22]} />
        <meshStandardMaterial color="#1e2430" roughness={0.38} metalness={0.86} />
      </mesh>

      {/* Flickering Fiery Plasma Thruster Plume */}
      <mesh ref={outerFlameRef} position={[0, -0.255, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.046, 0.185, 20, 1, true]} />
        <meshBasicMaterial
          color="#f97316"
          transparent
          opacity={0.82}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh ref={innerFlameRef} position={[0, -0.225, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.026, 0.125, 16]} />
        <meshBasicMaterial
          color="#fef08a"
          transparent
          opacity={0.94}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
};

// ============================================================================
// Single Interactive Orbiting Artifact Wrapper
// ============================================================================

const OrbitingArtifactItem: React.FC<{
  path: CareerPathConfig;
  index: number;
  total: number;
  orbitAngleRef: React.MutableRefObject<number>;
  hovered: boolean;
  interactive: boolean;
  onHoverStart: (id: CareerPathId) => void;
  onHoverEnd: (id: CareerPathId) => void;
  onSelect: (path: CareerPathConfig) => void;
}> = ({
  path,
  index,
  total,
  orbitAngleRef,
  hovered,
  interactive,
  onHoverStart,
  onHoverEnd,
  onSelect,
}) => {
  const itemRef = useRef<THREE.Group>(null);
  const spinGroupRef = useRef<THREE.Group>(null);
  const haloRingRef = useRef<THREE.Mesh>(null);
  const scaleRef = useRef(1);

  const baseAngle = useMemo(() => (index / total) * Math.PI * 2 + 0.3, [index, total]);
  const scratchWorldPos = useMemo(() => new THREE.Vector3(), []);

  useFrame(({ clock, camera }, delta) => {
    const t = clock.getElapsedTime();
    const dt = Math.min(delta, 0.05);

    const ang = baseAngle + orbitAngleRef.current;
    const x = Math.cos(ang) * ORBIT_RADIUS_X;
    const z = Math.sin(ang) * ORBIT_RADIUS_Z;
    const bobY = Math.sin(t * 1.65 + index * 1.3) * 0.075 + (hovered ? 0.08 : 0);

    if (itemRef.current) {
      itemRef.current.position.set(x, bobY, z);
      const targetScale = hovered ? 1.22 : 1.0;
      scaleRef.current = THREE.MathUtils.lerp(scaleRef.current, targetScale, dt * 8.5);
      itemRef.current.scale.setScalar(scaleRef.current);
    }

    if (spinGroupRef.current) {
      if (hovered) {
        // Gently ease front toward camera when hovered so user appreciates every bevel!
        spinGroupRef.current.getWorldPosition(scratchWorldPos);
        const targetYaw = Math.atan2(
          camera.position.x - scratchWorldPos.x,
          camera.position.z - scratchWorldPos.z
        );
        // Wrap angle smoothly
        let diff = targetYaw - spinGroupRef.current.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        spinGroupRef.current.rotation.y += diff * Math.min(1, dt * 5.2);
      } else {
        spinGroupRef.current.rotation.y += dt * 0.55;
      }
    }

    if (haloRingRef.current) {
      haloRingRef.current.rotation.z -= dt * (hovered ? 1.8 : 0.65);
    }
  });

  const handleOver = (e: ThreeEvent<PointerEvent>) => {
    if (!interactive) return;
    e.stopPropagation();
    onHoverStart(path.id);
  };

  const handleOut = (e: ThreeEvent<PointerEvent>) => {
    if (!interactive) return;
    e.stopPropagation();
    onHoverEnd(path.id);
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (!interactive) return;
    e.stopPropagation();
    onSelect(path);
  };

  return (
    <group
      ref={itemRef}
      onPointerOver={handleOver}
      onPointerOut={handleOut}
      onClick={handleClick}
    >
      {/* Generous Invisible Hit Sphere so Small Sculpted Details Feel Effortless to Click */}
      <mesh visible={false}>
        <sphereGeometry args={[0.36, 12, 12]} />
        <meshBasicMaterial />
      </mesh>

      {/* Luminous Floating Pedestal Halo Ring Beneath Sculpture */}
      <mesh ref={haloRingRef} position={[0, -0.25, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.21, hovered ? 0.0085 : 0.0048, 12, 48]} />
        <meshStandardMaterial
          color={path.accentColor}
          emissive={path.accentColor}
          emissiveIntensity={hovered ? 2.6 : 1.25}
          toneMapped={false}
        />
      </mesh>
      <mesh position={[0, -0.25, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.19, 32]} />
        <meshBasicMaterial
          color={path.accentColor}
          transparent
          opacity={hovered ? 0.22 : 0.08}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Local Emissive Rim Accent Light on Hover */}
      {hovered && (
        <pointLight
          position={[0, 0.05, 0.25]}
          color={path.accentColor}
          intensity={1.9}
          distance={2.2}
          decay={2}
        />
      )}

      {/* Bespoke Museum-Grade 3D Sculpture */}
      <group ref={spinGroupRef}>
        {path.id === 'mbbs' && <StethoscopeSculpture hovered={hovered} />}
        {path.id === 'cs_remote' && <KeyboardPrismSculpture hovered={hovered} />}
        {path.id === 'abroad' && <PassportJetSculpture hovered={hovered} />}
        {path.id === 'css' && <FountainPenSealSculpture hovered={hovered} />}
        {path.id === 'startup' && <ChromeRocketSculpture hovered={hovered} />}
      </group>

      {/* Sleek Minimal Floating Glassmorphism Hover Label */}
      {hovered && interactive && (
        <Html position={[0, 0.44, 0]} center distanceFactor={5.8} style={{ pointerEvents: 'none' }}>
          <div
            style={{
              background: 'rgba(8, 11, 20, 0.86)',
              backdropFilter: 'blur(14px)',
              border: `1px solid ${path.accentColor}88`,
              borderRadius: '14px',
              padding: '8px 14px',
              color: '#f8fafc',
              minWidth: '158px',
              textAlign: 'center',
              boxShadow: `0 12px 32px rgba(0, 0, 0, 0.62), 0 0 22px ${path.accentColor}38`,
              fontFamily: 'Inter, system-ui, sans-serif',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '7px',
                fontSize: '12.5px',
                fontWeight: 700,
                letterSpacing: '0.04em',
              }}
            >
              <span
                style={{
                  width: '7px',
                  height: '7px',
                  borderRadius: '50%',
                  background: path.accentColor,
                  boxShadow: `0 0 10px ${path.accentColor}`,
                  display: 'inline-block',
                }}
              />
              {path.shortName}
            </div>
            <div
              style={{
                marginTop: '3px',
                fontSize: '11.5px',
                color: '#cbd5e1',
                fontWeight: 500,
                direction: 'rtl',
              }}
            >
              {path.urduTag}
            </div>
            <div
              style={{
                marginTop: '5px',
                fontSize: '9px',
                fontWeight: 600,
                letterSpacing: '0.1em',
                color: path.accentColor,
                textTransform: 'uppercase',
              }}
            >
              Click to Enter Timeline
            </div>
          </div>
        </Html>
      )}
    </group>
  );
};

// ============================================================================
// Main Component: DecisionArtifacts Orbiting Constellation
// ============================================================================

export const DecisionArtifacts: React.FC<DecisionArtifactsProps> = ({
  visible,
  interactive = true,
}) => {
  const orbitRootRef = useRef<THREE.Group>(null);
  const orbitAngleRef = useRef(0);
  const orbitSpeedRef = useRef(0.14);
  const whisperTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [localHoveredId, setLocalHoveredId] = useState<CareerPathId | null>(null);

  const selectPath = useMultiverseStore((s) => s.selectPath);
  const setHoveredArtifact = useMultiverseStore((s) => s.setHoveredArtifact);
  const setActiveSubtitle = useMultiverseStore((s) => s.setActiveSubtitle);

  useEffect(() => {
    if (localHoveredId && visible && interactive) {
      document.body.style.cursor = 'pointer';
      return () => {
        document.body.style.cursor = 'auto';
      };
    }
    return undefined;
  }, [localHoveredId, visible, interactive]);

  // Clear whisper timer & hover when leaving hub mode or unmounting
  useEffect(() => {
    if (!visible) {
      setLocalHoveredId(null);
      if (whisperTimerRef.current) {
        clearTimeout(whisperTimerRef.current);
        whisperTimerRef.current = null;
      }
    }
    return () => {
      if (whisperTimerRef.current) {
        clearTimeout(whisperTimerRef.current);
        whisperTimerRef.current = null;
      }
    };
  }, [visible]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    // Smoothly slow orbit to a halt while hovering so cursor never chases a moving artifact
    const targetSpeed = localHoveredId ? 0.0 : 0.14;
    orbitSpeedRef.current = THREE.MathUtils.lerp(orbitSpeedRef.current, targetSpeed, dt * 6);
    orbitAngleRef.current += dt * orbitSpeedRef.current;

    if (orbitRootRef.current) {
      const targetS = visible ? 1 : 0.001;
      const cur = THREE.MathUtils.lerp(orbitRootRef.current.scale.x, targetS, dt * 7);
      orbitRootRef.current.scale.setScalar(cur);
    }
  });

  const handleHoverStart = (id: CareerPathId) => {
    setLocalHoveredId(id);
    setHoveredArtifact(id);
    audioEngine.playSfx('hover');

    if (whisperTimerRef.current) {
      clearTimeout(whisperTimerRef.current);
      whisperTimerRef.current = null;
    }

    // Subtle debounced hover whisper cue so accidental brush-bys don't spam voice
    whisperTimerRef.current = setTimeout(() => {
      if (!audioEngine.isSpeaking()) {
        const line = ARTIFACT_HOVER_LINES[id];
        if (line) {
          audioEngine.speak(line, 'narrator', (sub) => setActiveSubtitle(sub));
        }
      }
    }, 520);
  };

  const handleHoverEnd = (id: CareerPathId) => {
    setLocalHoveredId((prev) => (prev === id ? null : prev));
    if (useMultiverseStore.getState().hoveredArtifact === id) {
      setHoveredArtifact(null);
    }
    if (whisperTimerRef.current) {
      clearTimeout(whisperTimerRef.current);
      whisperTimerRef.current = null;
    }
  };

  const handleSelect = (path: CareerPathConfig) => {
    if (whisperTimerRef.current) {
      clearTimeout(whisperTimerRef.current);
      whisperTimerRef.current = null;
    }
    audioEngine.unlock();
    setLocalHoveredId(null);
    selectPath(path.id);
    audioEngine.playSfx('portal');
    audioEngine.speak(path.introVoice.text, path.introVoice.persona, (sub) =>
      setActiveSubtitle(sub)
    );
  };

  if (!visible) return null;

  return (
    <group ref={orbitRootRef} position={HUB_CENTER}>
      {/* Delicate Translucent Orbital Constellation Guide Ellipse */}
      <mesh rotation={[Math.PI / 2, 0, 0]} scale={[ORBIT_RADIUS_X, ORBIT_RADIUS_Z, 1]}>
        <torusGeometry args={[1, 0.0022, 8, 96]} />
        <meshBasicMaterial
          color="#94a3b8"
          transparent
          opacity={0.18}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {CAREER_PATH_LIST.map((path, idx) => (
        <OrbitingArtifactItem
          key={path.id}
          path={path}
          index={idx}
          total={CAREER_PATH_LIST.length}
          orbitAngleRef={orbitAngleRef}
          hovered={localHoveredId === path.id}
          interactive={interactive}
          onHoverStart={handleHoverStart}
          onHoverEnd={handleHoverEnd}
          onSelect={handleSelect}
        />
      ))}
    </group>
  );
};
