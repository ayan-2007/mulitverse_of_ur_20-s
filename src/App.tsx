import { useCallback, useEffect } from 'react';
import { audioEngine } from './audio/audioEngine';
import { getChaosLine } from './audio/voiceScripts';
import { DilemmaModal } from './components/DilemmaModal';
import { EndingModal } from './components/EndingModal';
import { HudOverlay } from './components/HudOverlay';
import { IntroSplash } from './components/IntroSplash';
import { ParallelCompareOverlay } from './components/ParallelCompareOverlay';
import { SceneErrorBoundary } from './components/SceneErrorBoundary';
import { MultiverseScene } from './scene/MultiverseScene';
import { ParallelSplitScene } from './scene/ParallelSplitScene';
import { useMultiverseStore } from './store/useMultiverseStore';
import type { CameraPreset } from './types/multiverse';

const CAMERA_SHORTCUTS: Record<string, CameraPreset> = {
  '1': 'overview',
  '2': 'desk',
  '3': 'window',
  '4': 'portal',
  '5': 'ceiling',
};

export default function App() {
  const parallelMode = useMultiverseStore((s) => s.parallelMode);

  // Capture live WebGL canvas snapshot for the downloadable 2036 Dossier PNG card
  const captureCanvasDataUrl = useCallback((): string | null => {
    try {
      const canvas = document.querySelector<HTMLCanvasElement>('canvas');
      if (!canvas) return null;
      return canvas.toDataURL('image/png');
    } catch {
      return null;
    }
  }, []);

  // Global keyboard shortcuts for tactile power-user play
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      const state = useMultiverseStore.getState();
      if (!state.hasEntered || state.activeDilemma || state.showEnding) return;

      const key = event.key.toLowerCase();

      if (key === ' ' && state.activePath && !state.parallelMode) {
        event.preventDefault();
        audioEngine.playSfx('click');
        state.togglePlaying();
        return;
      }

      if (!state.parallelMode && CAMERA_SHORTCUTS[key]) {
        audioEngine.playSfx('click');
        state.setCameraPreset(CAMERA_SHORTCUTS[key]);
        return;
      }

      if (key === 'l' && !state.parallelMode) {
        const nextOff = !state.isLoadShedding;
        state.toggleLoadShedding();
        audioEngine.playSfx(nextOff ? 'breaker_off' : 'breaker_on');
        const line = getChaosLine(nextOff ? 'loadShedding' : 'powerRestored', state.loadSheddings);
        audioEngine.speak(line.text, line.persona, (sub) => state.setActiveSubtitle(sub));
        return;
      }

      if (key === 'f' && !state.parallelMode) {
        state.overclockFan();
        audioEngine.playSfx('fan_overclock');
        const line = getChaosLine('fanOverclock', state.fanOverclocks);
        audioEngine.speak(line.text, line.persona, (sub) => state.setActiveSubtitle(sub));
        return;
      }

      if (key === 'c' && !state.parallelMode) {
        state.sipChai();
        audioEngine.playSfx('chai');
        const line = getChaosLine('chaiSip', state.chaiSips);
        audioEngine.speak(line.text, line.persona, (sub) => state.setActiveSubtitle(sub));
        return;
      }

      if (key === 'p') {
        const nextParallel = !state.parallelMode;
        state.toggleParallelMode();
        audioEngine.playSfx('portal');
        if (nextParallel) {
          const line = getChaosLine('parallelMode', 0);
          audioEngine.speak(line.text, line.persona, (sub) => state.setActiveSubtitle(sub));
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#05070e] text-slate-100">
      {/* Full-Bleed 3D WebGL Multiverse Layer */}
      <div className="absolute inset-0 z-0">
        <SceneErrorBoundary>
          {parallelMode ? <ParallelSplitScene /> : <MultiverseScene />}
        </SceneErrorBoundary>
      </div>

      {/* Cinematic UI Overlays */}
      <IntroSplash />
      <HudOverlay />
      <ParallelCompareOverlay />
      <DilemmaModal />
      <EndingModal onCaptureCanvas={captureCanvasDataUrl} />
    </main>
  );
}
