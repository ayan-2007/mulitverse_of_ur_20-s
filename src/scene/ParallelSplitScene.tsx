import React, { Suspense, useMemo } from 'react';
import { OrbitControls } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import { getSnapshotForProgress } from '../data/paths';
import { useMultiverseStore } from '../store/useMultiverseStore';
import type { CareerPathId } from '../types/multiverse';
import { MultiverseDiorama } from './MultiverseScene';

interface ViewportPaneProps {
  pathId: CareerPathId;
  yearProgress: number;
  side: 'left' | 'right';
}

const ParallelViewportPane: React.FC<ViewportPaneProps> = ({ pathId, yearProgress, side }) => {
  const snapshot = useMemo(
    () => getSnapshotForProgress(pathId, yearProgress),
    [pathId, yearProgress]
  );

  const bgColor = snapshot.weather === 'blackout' ? '#03040a' : '#060813';

  return (
    <div className="relative h-full w-1/2 overflow-hidden">
      <Canvas
        shadows={false}
        dpr={[1, 1.25]}
        camera={{
          position: side === 'left' ? [5.95, 3.85, 5.95] : [5.85, 3.85, 6.05],
          fov: 38,
          near: 0.1,
          far: 75,
        }}
        gl={{
          antialias: true,
          preserveDrawingBuffer: false,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08,
          powerPreference: 'high-performance',
        }}
      >
        <color attach="background" args={[bgColor]} />
        <fog attach="fog" args={[bgColor, 12, 27]} />

        <Suspense fallback={null}>
          <MultiverseDiorama
            overrideState={{
              pathId,
              yearProgress,
              isLoadShedding: false,
              fanSpeed: snapshot.roomTheme === 'euro_studio' ? 0 : 3,
              deskLampOn: true,
              compact: true,
            }}
          />

          <OrbitControls
            makeDefault
            target={[0.05, 1.32, -0.35]}
            enableDamping
            dampingFactor={0.07}
            rotateSpeed={0.68}
            zoomSpeed={0.8}
            minDistance={2.2}
            maxDistance={12.0}
            minPolarAngle={0.25}
            maxPolarAngle={Math.PI * 0.48}
          />

          <EffectComposer multisampling={0}>
            <Bloom mipmapBlur luminanceThreshold={1.15} intensity={0.48} />
            <Vignette darkness={0.4} offset={0.28} />
          </EffectComposer>
        </Suspense>
      </Canvas>
    </div>
  );
};

export const ParallelSplitScene: React.FC = () => {
  const compareLeftPath = useMultiverseStore((s) => s.compareLeftPath);
  const compareRightPath = useMultiverseStore((s) => s.compareRightPath);
  const compareYear = useMultiverseStore((s) => s.compareYear);

  return (
    <div className="relative flex h-full w-full select-none bg-[#05070e]">
      <ParallelViewportPane pathId={compareLeftPath} yearProgress={compareYear} side="left" />
      <ParallelViewportPane pathId={compareRightPath} yearProgress={compareYear} side="right" />
    </div>
  );
};

export default ParallelSplitScene;
