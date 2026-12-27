import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Camera,
  ChevronDown,
  ChevronUp,
  Coffee,
  Columns2,
  Fan,
  Flame,
  LampDesk,
  Landmark,
  Mic,
  MicOff,
  Pause,
  Plane,
  Play,
  Rocket,
  RotateCcw,
  Sparkles,
  Stethoscope,
  Terminal,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { audioEngine } from '../audio/audioEngine';
import {
  ARTIFACT_HOVER_LINES,
  AUNTY_ROASTS,
  getChaosLine,
  getDynamicRoast,
} from '../audio/voiceScripts';
import {
  CAREER_PATH_LIST,
  CAREER_PATHS,
  computeStatsForTimeline,
  formatPKR,
  getSnapshotForProgress,
} from '../data/paths';
import { useMultiverseStore } from '../store/useMultiverseStore';
import type {
  ActiveSubtitle,
  CameraPreset,
  CareerPathId,
  LiveStats,
  VoicePersona,
} from '../types/multiverse';

const CAMERA_PRESETS: Array<{ id: CameraPreset; label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'desk', label: 'Desk' },
  { id: 'window', label: 'Window' },
  { id: 'portal', label: 'Portal' },
  { id: 'ceiling', label: 'Ceiling' },
];

const AGE_TICKS = [18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28];

const SPECTRUM_BAR_COUNT = 24;

const HUB_DEFAULT_STATS: LiveStats = {
  monthlyIncomePKR: 0,
  netWorthPKR: 25_000,
  sanity: 78,
  familyApproval: 80,
  freedom: 65,
  sleepHours: 6.8,
  visaProbability: 25,
};

const PERSONA_STYLES: Record<
  VoicePersona,
  { badge: string; barFrom: string; barTo: string; glow: string }
> = {
  narrator: {
    badge: 'border-cyan-400/40 bg-cyan-500/15 text-cyan-200',
    barFrom: '#22d3ee',
    barTo: '#38bdf8',
    glow: 'rgba(34, 211, 238, 0.55)',
  },
  parent: {
    badge: 'border-amber-400/45 bg-amber-500/15 text-amber-200',
    barFrom: '#f59e0b',
    barTo: '#fb7185',
    glow: 'rgba(245, 158, 11, 0.55)',
  },
  future_you: {
    badge: 'border-emerald-400/45 bg-emerald-500/15 text-emerald-200',
    barFrom: '#34d399',
    barTo: '#22d3ee',
    glow: 'rgba(52, 211, 153, 0.55)',
  },
  system: {
    badge: 'border-purple-400/45 bg-purple-500/15 text-purple-200',
    barFrom: '#a855f7',
    barTo: '#22d3ee',
    glow: 'rgba(168, 85, 247, 0.55)',
  },
};

function PathIcon({
  pathId,
  className = 'h-4 w-4',
}: {
  pathId: CareerPathId;
  className?: string;
}) {
  switch (pathId) {
    case 'mbbs':
      return <Stethoscope className={className} />;
    case 'cs_remote':
      return <Terminal className={className} />;
    case 'abroad':
      return <Plane className={className} />;
    case 'css':
      return <Landmark className={className} />;
    case 'startup':
      return <Rocket className={className} />;
  }
}

function VoiceSubtitleBar({
  subtitle,
  onDismiss,
}: {
  subtitle: ActiveSubtitle | null;
  onDismiss: () => void;
}) {
  const barRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const [speakingLive, setSpeakingLive] = useState(false);

  useEffect(() => {
    let rafId = 0;
    let lastSpeaking = false;

    const tick = () => {
      const speaking = audioEngine.isSpeaking();
      if (speaking !== lastSpeaking) {
        lastSpeaking = speaking;
        setSpeakingLive(speaking);
      }

      const bars = audioEngine.getSpectrumBars(SPECTRUM_BAR_COUNT);
      for (let i = 0; i < SPECTRUM_BAR_COUNT; i += 1) {
        const el = barRefs.current[i];
        if (!el) continue;
        const level = bars[i] ?? 0;
        const clamped = Math.max(0.12, Math.min(1, level));
        el.style.transform = `scaleY(${clamped.toFixed(3)})`;
        el.style.opacity = `${(0.35 + clamped * 0.65).toFixed(2)}`;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  if (!subtitle && !speakingLive) return null;

  const persona: VoicePersona = subtitle?.persona ?? audioEngine.getActivePersona();
  const style = PERSONA_STYLES[persona] ?? PERSONA_STYLES.narrator;

  return (
    <div className="pointer-events-auto mb-2.5 w-[min(94vw,760px)] transition-all duration-200">
      <div className="glass-panel relative flex items-center gap-3 sm:gap-4 rounded-2xl px-3.5 py-2.5 sm:px-4 sm:py-3">
        {/* Live 24-Bar Audio Spectrum Visualizer */}
        <div
          aria-hidden="true"
          className="flex h-8 w-[84px] sm:w-[106px] shrink-0 items-end justify-between gap-[2px] rounded-xl border border-white/[0.07] bg-slate-950/65 px-2 py-1.5"
        >
          {Array.from({ length: SPECTRUM_BAR_COUNT }).map((_, idx) => (
            <span
              key={idx}
              ref={(node) => {
                barRefs.current[idx] = node;
              }}
              className="w-[2px] flex-1 origin-bottom rounded-full will-change-transform"
              style={{
                height: '100%',
                transform: 'scaleY(0.14)',
                background: `linear-gradient(to top, ${style.barFrom}, ${style.barTo})`,
                boxShadow: speakingLive ? `0 0 8px ${style.glow}` : 'none',
              }}
            />
          ))}
        </div>

        {/* Persona Tag + Subtitle Text */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-mono-tech font-semibold uppercase tracking-[0.14em] ${style.badge}`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  speakingLive ? 'animate-pulse bg-current' : 'bg-current/60'
                }`}
              />
              {subtitle?.speakerLabel ?? 'LIVE AUDIO'}
            </span>
            {speakingLive && (
              <span className="hidden sm:inline font-mono-tech text-[10px] uppercase tracking-[0.16em] text-slate-400">
                VOICE ACTIVE
              </span>
            )}
          </div>
          {subtitle && (
            <p className="mt-1 line-clamp-2 text-xs sm:text-sm leading-snug text-slate-100/95">
              “{subtitle.text}”
            </p>
          )}
        </div>

        {/* Dismiss / Silence Voice */}
        <button
          type="button"
          onClick={onDismiss}
          title="Dismiss subtitle & stop voice"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-slate-400 transition-colors hover:border-white/25 hover:bg-white/10 hover:text-white cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

function TelemetryBar({
  label,
  sublabel,
  valueText,
  percent,
  colorClass,
  glowColor,
}: {
  label: string;
  sublabel?: string;
  valueText: string;
  percent: number;
  colorClass: string;
  glowColor: string;
}) {
  const clamped = Math.max(2, Math.min(100, percent));
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between gap-2">
        <div className="flex items-baseline gap-1.5 min-w-0">
          <span className="text-[11px] font-medium text-slate-300 truncate">
            {label}
          </span>
          {sublabel && (
            <span className="text-[9px] font-mono-tech uppercase tracking-wider text-slate-500 truncate">
              {sublabel}
            </span>
          )}
        </div>
        <span className="font-mono-tech text-[11px] font-semibold text-slate-100 shrink-0">
          {valueText}
        </span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800/80">
        <div
          className={`h-full rounded-full transition-all duration-300 ease-out ${colorClass}`}
          style={{
            width: `${clamped}%`,
            boxShadow: `0 0 10px ${glowColor}`,
          }}
        />
      </div>
    </div>
  );
}

export function HudOverlay() {
  const hasEntered = useMultiverseStore((s) => s.hasEntered);
  const parallelMode = useMultiverseStore((s) => s.parallelMode);
  const activePath = useMultiverseStore((s) => s.activePath);
  const hoveredArtifact = useMultiverseStore((s) => s.hoveredArtifact);
  const yearProgress = useMultiverseStore((s) => s.yearProgress);
  const isPlaying = useMultiverseStore((s) => s.isPlaying);
  const playbackSpeed = useMultiverseStore((s) => s.playbackSpeed);
  const cameraPreset = useMultiverseStore((s) => s.cameraPreset);
  const soundEnabled = useMultiverseStore((s) => s.soundEnabled);
  const voiceEnabled = useMultiverseStore((s) => s.voiceEnabled);
  const fanSpeed = useMultiverseStore((s) => s.fanSpeed);
  const isLoadShedding = useMultiverseStore((s) => s.isLoadShedding);
  const deskLampOn = useMultiverseStore((s) => s.deskLampOn);
  const chaiSips = useMultiverseStore((s) => s.chaiSips);
  const fanOverclocks = useMultiverseStore((s) => s.fanOverclocks);
  const loadSheddings = useMultiverseStore((s) => s.loadSheddings);
  const modifiers = useMultiverseStore((s) => s.modifiers);
  const activeSubtitle = useMultiverseStore((s) => s.activeSubtitle);
  const toasts = useMultiverseStore((s) => s.toasts);

  const selectPath = useMultiverseStore((s) => s.selectPath);
  const returnToHub = useMultiverseStore((s) => s.returnToHub);
  const setHoveredArtifact = useMultiverseStore((s) => s.setHoveredArtifact);
  const setYearProgress = useMultiverseStore((s) => s.setYearProgress);
  const togglePlaying = useMultiverseStore((s) => s.togglePlaying);
  const cyclePlaybackSpeed = useMultiverseStore((s) => s.cyclePlaybackSpeed);
  const setCameraPreset = useMultiverseStore((s) => s.setCameraPreset);
  const toggleSound = useMultiverseStore((s) => s.toggleSound);
  const toggleVoice = useMultiverseStore((s) => s.toggleVoice);
  const cycleFanSpeed = useMultiverseStore((s) => s.cycleFanSpeed);
  const overclockFan = useMultiverseStore((s) => s.overclockFan);
  const toggleLoadShedding = useMultiverseStore((s) => s.toggleLoadShedding);
  const toggleDeskLamp = useMultiverseStore((s) => s.toggleDeskLamp);
  const sipChai = useMultiverseStore((s) => s.sipChai);
  const openEnding = useMultiverseStore((s) => s.openEnding);
  const toggleParallelMode = useMultiverseStore((s) => s.toggleParallelMode);
  const resetTimeline = useMultiverseStore((s) => s.resetTimeline);
  const setActiveSubtitle = useMultiverseStore((s) => s.setActiveSubtitle);
  const clearSubtitle = useMultiverseStore((s) => s.clearSubtitle);
  const advanceRoastIndex = useMultiverseStore((s) => s.advanceRoastIndex);

  const [telemetryExpanded, setTelemetryExpanded] = useState(true);
  const hoverSpeakTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const parallelCountRef = useRef(0);

  // Clean up hover whisper timer on unmount
  useEffect(() => {
    return () => {
      if (hoverSpeakTimerRef.current) {
        clearTimeout(hoverSpeakTimerRef.current);
      }
    };
  }, []);

  const pathConfig = activePath ? CAREER_PATHS[activePath] : null;

  const snapshot = useMemo(() => {
    if (!activePath) return null;
    return getSnapshotForProgress(activePath, yearProgress);
  }, [activePath, yearProgress]);

  const liveStats = useMemo<LiveStats>(() => {
    if (!activePath) return HUB_DEFAULT_STATS;
    return computeStatsForTimeline(activePath, yearProgress, modifiers);
  }, [activePath, yearProgress, modifiers]);

  const currentAge = activePath ? Math.floor(18 + yearProgress) : 18;
  const currentYear = activePath ? 2026 + Math.floor(yearProgress) : 2026;

  const speakCue = useCallback(
    (text: string, persona: VoicePersona) => {
      audioEngine.speak(text, persona, (sub) => setActiveSubtitle(sub));
    },
    [setActiveSubtitle]
  );

  const handleSelectPath = useCallback(
    (pathId: CareerPathId) => {
      if (hoverSpeakTimerRef.current) {
        clearTimeout(hoverSpeakTimerRef.current);
        hoverSpeakTimerRef.current = null;
      }
      audioEngine.unlock();
      audioEngine.playSfx('portal');
      selectPath(pathId);
      const intro = CAREER_PATHS[pathId].introVoice;
      window.setTimeout(() => {
        speakCue(intro.text, intro.persona);
      }, 220);
    },
    [selectPath, speakCue]
  );

  const handleHubCardEnter = useCallback(
    (pathId: CareerPathId) => {
      setHoveredArtifact(pathId);
      audioEngine.playSfx('hover');
      if (hoverSpeakTimerRef.current) {
        clearTimeout(hoverSpeakTimerRef.current);
      }
      hoverSpeakTimerRef.current = setTimeout(() => {
        speakCue(ARTIFACT_HOVER_LINES[pathId], 'narrator');
      }, 280);
    },
    [setHoveredArtifact, speakCue]
  );

  const handleHubCardLeave = useCallback(
    (pathId: CareerPathId) => {
      if (hoverSpeakTimerRef.current) {
        clearTimeout(hoverSpeakTimerRef.current);
        hoverSpeakTimerRef.current = null;
      }
      if (hoveredArtifact === pathId) {
        setHoveredArtifact(null);
      }
    },
    [hoveredArtifact, setHoveredArtifact]
  );

  const handleReturnToHub = useCallback(() => {
    audioEngine.unlock();
    audioEngine.playSfx('portal');
    audioEngine.stopVoice();
    clearSubtitle();
    returnToHub();
  }, [clearSubtitle, returnToHub]);

  const handleToggleParallel = useCallback(() => {
    audioEngine.unlock();
    audioEngine.playSfx('portal');
    const cue = getChaosLine('parallelMode', parallelCountRef.current++);
    toggleParallelMode();
    speakCue(cue.text, cue.persona);
  }, [toggleParallelMode, speakCue]);

  const handleToggleSound = useCallback(() => {
    const next = !soundEnabled;
    audioEngine.setSoundEnabled(next);
    toggleSound();
    if (next) {
      audioEngine.unlock();
      audioEngine.playSfx('click');
    }
  }, [soundEnabled, toggleSound]);

  const handleToggleVoice = useCallback(() => {
    const next = !voiceEnabled;
    audioEngine.setVoiceEnabled(next);
    toggleVoice();
    if (!next) {
      clearSubtitle();
    } else {
      audioEngine.unlock();
      audioEngine.playSfx('click');
    }
  }, [voiceEnabled, toggleVoice, clearSubtitle]);

  const handleSipChai = useCallback(() => {
    audioEngine.unlock();
    audioEngine.playSfx('chai');
    const cue = getChaosLine('chaiSip', chaiSips);
    sipChai();
    speakCue(cue.text, cue.persona);
  }, [chaiSips, sipChai, speakCue]);

  const handleToggleLoadShedding = useCallback(() => {
    audioEngine.unlock();
    const willBlackout = !isLoadShedding;
    audioEngine.playSfx(willBlackout ? 'breaker_off' : 'breaker_on');
    const cue = getChaosLine(
      willBlackout ? 'loadShedding' : 'powerRestored',
      loadSheddings
    );
    toggleLoadShedding();
    speakCue(cue.text, cue.persona);
  }, [isLoadShedding, loadSheddings, toggleLoadShedding, speakCue]);

  const handleCycleFan = useCallback(() => {
    audioEngine.unlock();
    audioEngine.playSfx('click');
    cycleFanSpeed();
  }, [cycleFanSpeed]);

  const handleOverclockFan = useCallback(() => {
    audioEngine.unlock();
    const engagingOverclock = fanSpeed !== 99;
    overclockFan();
    if (engagingOverclock) {
      audioEngine.playSfx('fan_overclock');
      const cue = getChaosLine('fanOverclock', fanOverclocks);
      speakCue(cue.text, cue.persona);
    } else {
      audioEngine.playSfx('click');
    }
  }, [fanSpeed, fanOverclocks, overclockFan, speakCue]);

  const handleAuntyRoast = useCallback(() => {
    audioEngine.unlock();
    audioEngine.playSfx('glitch');
    const roastIdx = advanceRoastIndex(AUNTY_ROASTS.length);
    const cue = getDynamicRoast(liveStats, currentAge, activePath, roastIdx);
    speakCue(cue.text, cue.persona);
  }, [advanceRoastIndex, liveStats, currentAge, activePath, speakCue]);

  const handleToggleLamp = useCallback(() => {
    audioEngine.unlock();
    audioEngine.playSfx('click');
    toggleDeskLamp();
  }, [toggleDeskLamp]);

  const handleDismissSubtitle = useCallback(() => {
    audioEngine.stopVoice();
    clearSubtitle();
  }, [clearSubtitle]);

  if (!hasEntered || parallelMode) return null;

  const fanSpinDuration =
    fanSpeed === 99
      ? '0.12s'
      : fanSpeed === 0
        ? '0s'
        : `${Math.max(0.35, 2.2 - fanSpeed * 0.35).toFixed(2)}s`;

  const sanityColor =
    liveStats.sanity >= 65
      ? { bar: 'bg-emerald-400', glow: 'rgba(52, 211, 153, 0.55)' }
      : liveStats.sanity >= 42
        ? { bar: 'bg-amber-400', glow: 'rgba(251, 191, 36, 0.55)' }
        : { bar: 'bg-rose-500', glow: 'rgba(244, 63, 94, 0.65)' };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 select-none">
      {/* ================================================================
          TOP BAR: Title + Path Status | Parallel Mode + Camera + Audio
         ================================================================ */}
      <header className="pointer-events-none fixed top-3 left-3 right-3 sm:top-4 sm:left-4 sm:right-4 flex flex-wrap items-center justify-between gap-2.5">
        {/* Left Cluster */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          {/* Sleek Brand Title Chip */}
          <div className="glass-pill flex items-center gap-2 rounded-full px-3 py-1.5 shadow-lg">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-400 opacity-70" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-cyan-300" />
            </span>
            <span className="font-display text-xs sm:text-sm font-bold tracking-tight text-white">
              MULTIVERSE <span className="text-cyan-300">20s</span>
            </span>
            <span className="hidden sm:inline rounded bg-white/10 px-1.5 py-0.5 font-mono-tech text-[9px] font-semibold tracking-wider text-amber-300">
              PK
            </span>
          </div>

          {/* Current Path Chip OR Quantum Hub Prompt */}
          {pathConfig ? (
            <div className="flex items-center gap-1.5">
              <div
                className="glass-pill flex items-center gap-2 rounded-full px-3 py-1.5"
                style={{
                  borderColor: `${pathConfig.accentColor}55`,
                  boxShadow: `0 0 20px ${pathConfig.accentColor}22`,
                }}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{
                    backgroundColor: pathConfig.accentColor,
                    boxShadow: `0 0 8px ${pathConfig.accentColor}`,
                  }}
                />
                <span className="font-display text-xs font-semibold text-white">
                  {pathConfig.shortName}
                </span>
                <span className="hidden lg:inline text-[11px] text-slate-400">
                  {pathConfig.urduTag}
                </span>
              </div>

              <button
                type="button"
                onClick={handleReturnToHub}
                className="glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-slate-200 transition-all hover:border-cyan-400/45 hover:bg-slate-900/90 hover:text-white cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5 text-cyan-300" />
                <span className="hidden sm:inline">Return to Hub</span>
                <span className="sm:hidden">Hub</span>
              </button>
            </div>
          ) : (
            <div className="glass-pill flex items-center gap-2 rounded-full border-cyan-400/30 bg-cyan-950/35 px-3.5 py-1.5 shadow-[0_0_24px_rgba(34,211,238,0.14)]">
              <Sparkles className="h-3.5 w-3.5 text-cyan-300 animate-pulse" />
              <span className="font-mono-tech text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.14em] text-cyan-100">
                AGE 18 · QUANTUM HUB — CLICK A FLOATING ARTIFACT
              </span>
            </div>
          )}
        </div>

        {/* Center-Right Cluster */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          {/* Parallel Universe Split-Screen Button */}
          <button
            type="button"
            onClick={handleToggleParallel}
            className="group relative inline-flex items-center gap-1.5 overflow-hidden rounded-full border border-purple-400/50 bg-gradient-to-r from-purple-600/30 via-fuchsia-500/25 to-cyan-500/30 px-3.5 py-1.5 text-xs font-display font-semibold text-white shadow-[0_0_24px_rgba(168,85,247,0.3)] backdrop-blur-md transition-all hover:scale-[1.03] hover:border-cyan-300/70 hover:shadow-[0_0_32px_rgba(34,211,238,0.42)] cursor-pointer"
          >
            <Columns2 className="h-3.5 w-3.5 text-cyan-300 transition-transform group-hover:rotate-6" />
            <span className="hidden sm:inline">Parallel Universe</span>
            <span className="sm:hidden">Split VS</span>
          </button>

          {/* Camera Preset Pill Switcher */}
          <div className="glass-pill hidden md:flex items-center gap-0.5 rounded-full p-1">
            {CAMERA_PRESETS.map((preset) => {
              const active = cameraPreset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    audioEngine.unlock();
                    audioEngine.playSfx('click');
                    setCameraPreset(preset.id);
                  }}
                  className={`rounded-full px-2.5 py-1 font-mono-tech text-[10px] font-semibold uppercase tracking-wider transition-all cursor-pointer ${
                    active
                      ? 'bg-cyan-400/20 text-cyan-100 shadow-[inset_0_0_0_1px_rgba(34,211,238,0.45)]'
                      : 'text-slate-400 hover:bg-white/[0.06] hover:text-slate-200'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          {/* Mobile Compact Camera Preset Cycler */}
          <button
            type="button"
            onClick={() => {
              audioEngine.unlock();
              audioEngine.playSfx('click');
              const idx = CAMERA_PRESETS.findIndex((p) => p.id === cameraPreset);
              const next = CAMERA_PRESETS[(idx + 1) % CAMERA_PRESETS.length];
              setCameraPreset(next.id);
            }}
            title={`Camera: ${cameraPreset} (tap to cycle)`}
            className="glass-pill md:hidden inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 font-mono-tech text-[10px] font-semibold uppercase tracking-wider text-cyan-200 hover:border-cyan-400/50 cursor-pointer"
          >
            <Camera className="h-3.5 w-3.5 text-cyan-300" />
            <span>{cameraPreset}</span>
          </button>

          {/* Sound & Voice Mute Toggles */}
          <div className="glass-pill flex items-center gap-1 rounded-full p-1">
            <button
              type="button"
              onClick={handleToggleSound}
              title={soundEnabled ? 'Mute 3D Audio & SFX' : 'Enable 3D Audio & SFX'}
              className={`flex h-7 w-7 items-center justify-center rounded-full transition-all cursor-pointer ${
                soundEnabled
                  ? 'bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30'
                  : 'bg-rose-500/15 text-rose-300 hover:bg-rose-500/25'
              }`}
            >
              {soundEnabled ? (
                <Volume2 className="h-3.5 w-3.5" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" />
              )}
            </button>
            <button
              type="button"
              onClick={handleToggleVoice}
              title={voiceEnabled ? 'Mute Voice Narrator' : 'Enable Voice Narrator'}
              className={`flex h-7 w-7 items-center justify-center rounded-full transition-all cursor-pointer ${
                voiceEnabled
                  ? 'bg-purple-500/20 text-purple-200 hover:bg-purple-500/30'
                  : 'bg-slate-800/80 text-slate-500 hover:text-slate-300'
              }`}
            >
              {voiceEnabled ? (
                <Mic className="h-3.5 w-3.5" />
              ) : (
                <MicOff className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* ================================================================
          FLOATING TOASTS STACK (Top-Right, Non-Blocking)
         ================================================================ */}
      {toasts.length > 0 && (
        <div className="pointer-events-none fixed top-[64px] right-3 sm:right-4 z-30 flex flex-col items-end gap-1.5">
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className="glass-pill flex items-center gap-2 rounded-xl px-3 py-1.5 text-[11px] font-medium text-slate-100 shadow-lg"
              style={{
                borderLeft: `3px solid ${toast.color}`,
                boxShadow: `0 8px 24px rgba(0,0,0,0.45), 0 0 16px ${toast.color}22`,
              }}
            >
              <span
                className="h-1.5 w-1.5 rounded-full shrink-0"
                style={{ backgroundColor: toast.color }}
              />
              <span>{toast.text}</span>
            </div>
          ))}
        </div>
      )}

      {/* ================================================================
          LEFT FLOATING PANEL: LIVE TELEMETRY CARD (Active Path Only)
         ================================================================ */}
      {activePath && pathConfig && snapshot && (
        <aside className="pointer-events-auto fixed top-[62px] sm:top-[68px] left-3 sm:left-4 w-[268px] sm:w-[296px] max-h-[calc(100vh-195px)] flex flex-col">
          <div className="glass-panel custom-scroll overflow-y-auto rounded-2xl p-3.5 sm:p-4">
            {/* Header: Age + Year + Collapse Toggle */}
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <span
                    className="font-mono-tech text-[11px] font-bold uppercase tracking-[0.16em]"
                    style={{ color: pathConfig.accentColor }}
                  >
                    AGE {currentAge} · {currentYear}
                  </span>
                  <span className="rounded-md border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-mono-tech text-[9px] uppercase tracking-wider text-slate-400">
                    {isLoadShedding ? 'BLACKOUT' : snapshot.weather}
                  </span>
                </div>
                <h2 className="mt-1 font-display text-sm sm:text-base font-bold leading-snug text-white">
                  {snapshot.title}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setTelemetryExpanded((prev) => !prev)}
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-slate-400 hover:text-white cursor-pointer"
                title={telemetryExpanded ? 'Collapse telemetry' : 'Expand telemetry'}
              >
                {telemetryExpanded ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </button>
            </div>

            {telemetryExpanded && (
              <>
                <p className="mt-1.5 text-[11px] sm:text-xs leading-relaxed text-slate-300/90">
                  {snapshot.diaryLine}
                </p>

                {/* Primary Financial Readouts (PKR) */}
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <div className="rounded-xl border border-emerald-400/20 bg-emerald-950/25 px-2.5 py-2">
                    <div className="font-mono-tech text-[9px] uppercase tracking-wider text-emerald-300/80">
                      Monthly PKR
                    </div>
                    <div className="mt-0.5 font-display text-sm sm:text-base font-bold text-emerald-300">
                      {formatPKR(liveStats.monthlyIncomePKR)}
                    </div>
                  </div>

                  <div
                    className={`rounded-xl border px-2.5 py-2 ${
                      liveStats.netWorthPKR < 0
                        ? 'border-rose-400/30 bg-rose-950/30'
                        : 'border-cyan-400/20 bg-cyan-950/25'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={`font-mono-tech text-[9px] uppercase tracking-wider ${
                          liveStats.netWorthPKR < 0
                            ? 'text-rose-300/85'
                            : 'text-cyan-300/80'
                        }`}
                      >
                        Net Worth
                      </span>
                      {liveStats.netWorthPKR < 0 && (
                        <span className="rounded bg-rose-500/25 px-1 font-mono-tech text-[8px] font-bold text-rose-200">
                          DEBT
                        </span>
                      )}
                    </div>
                    <div
                      className={`mt-0.5 font-display text-sm sm:text-base font-bold ${
                        liveStats.netWorthPKR < 0
                          ? 'text-rose-400'
                          : 'text-cyan-200'
                      }`}
                    >
                      {formatPKR(liveStats.netWorthPKR)}
                    </div>
                  </div>
                </div>

                {/* Live Animated Stat Bars */}
                <div className="mt-3 space-y-2.5">
                  <TelemetryBar
                    label="Sanity"
                    valueText={`${liveStats.sanity}%`}
                    percent={liveStats.sanity}
                    colorClass={sanityColor.bar}
                    glowColor={sanityColor.glow}
                  />
                  <TelemetryBar
                    label="Family Approval"
                    sublabel="Log Kya Kahenge"
                    valueText={`${liveStats.familyApproval}%`}
                    percent={liveStats.familyApproval}
                    colorClass="bg-gradient-to-r from-amber-400 to-purple-400"
                    glowColor="rgba(168, 85, 247, 0.5)"
                  />
                  <TelemetryBar
                    label="Freedom"
                    valueText={`${liveStats.freedom}%`}
                    percent={liveStats.freedom}
                    colorClass="bg-gradient-to-r from-cyan-400 to-sky-400"
                    glowColor="rgba(56, 189, 248, 0.5)"
                  />

                  {/* Dual Compact Sleep & Visa Row */}
                  <div className="grid grid-cols-2 gap-2 pt-0.5">
                    <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] px-2.5 py-1.5">
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="text-slate-400">Sleep</span>
                        <span className="font-mono-tech font-semibold text-indigo-200">
                          {liveStats.sleepHours.toFixed(1)}h
                        </span>
                      </div>
                      <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full rounded-full bg-indigo-400 transition-all duration-300"
                          style={{
                            width: `${Math.min(100, (liveStats.sleepHours / 9) * 100)}%`,
                          }}
                        />
                      </div>
                    </div>

                    <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] px-2.5 py-1.5">
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="text-slate-400">Visa Odds</span>
                        <span className="font-mono-tech font-semibold text-sky-200">
                          {liveStats.visaProbability}%
                        </span>
                      </div>
                      <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full rounded-full bg-sky-400 transition-all duration-300"
                          style={{ width: `${liveStats.visaProbability}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Age 28 Dossier Trigger when at finish */}
                {yearProgress >= 9.9 && (
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.unlock();
                      audioEngine.playSfx('levelup');
                      openEnding();
                    }}
                    className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-amber-300/50 bg-gradient-to-r from-amber-500/25 via-cyan-500/25 to-purple-500/25 px-3 py-2 text-xs font-display font-bold tracking-wide text-amber-100 shadow-[0_0_22px_rgba(245,158,11,0.3)] transition-all hover:scale-[1.02] hover:border-amber-200 cursor-pointer"
                  >
                    <Award className="h-4 w-4 text-amber-300" />
                    <span>VIEW 2036 DOSSIER</span>
                  </button>
                )}

                {/* Compact Quick Switch Path Pills */}
                <div className="mt-3 border-t border-white/[0.08] pt-2.5">
                  <div className="mb-1.5 font-mono-tech text-[9px] uppercase tracking-[0.18em] text-slate-500">
                    Quick Switch Timeline
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {CAREER_PATH_LIST.map((p) => {
                      const isCurrent = p.id === activePath;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            if (!isCurrent) handleSelectPath(p.id);
                          }}
                          className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-mono-tech font-semibold transition-all cursor-pointer ${
                            isCurrent
                              ? 'text-white'
                              : 'border-white/10 bg-white/[0.03] text-slate-400 hover:border-white/25 hover:text-slate-100'
                          }`}
                          style={
                            isCurrent
                              ? {
                                  borderColor: `${p.accentColor}88`,
                                  backgroundColor: `${p.accentColor}26`,
                                  boxShadow: `0 0 12px ${p.accentColor}30`,
                                }
                              : undefined
                          }
                        >
                          <span
                            className="h-1.5 w-1.5 rounded-full"
                            style={{ backgroundColor: p.accentColor }}
                          />
                          <span>
                            {p.id === 'cs_remote'
                              ? 'CS'
                              : p.id === 'mbbs'
                                ? 'MBBS'
                                : p.id === 'abroad'
                                  ? 'Abroad'
                                  : p.id === 'css'
                                    ? 'CSS'
                                    : 'Startup'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </div>
        </aside>
      )}

      {/* ================================================================
          RIGHT FLOATING DOCK: DESI CHAOS & 3D ROOM CONTROLS
         ================================================================ */}
      <aside className="pointer-events-auto fixed right-3 sm:right-4 top-1/2 -translate-y-1/2 flex flex-col items-end">
        <div className="glass-panel flex flex-col gap-1.5 rounded-2xl p-2 sm:p-2.5 w-[56px] sm:w-[162px]">
          <div className="hidden sm:flex items-center justify-between px-1.5 pb-1 border-b border-white/[0.08]">
            <span className="font-mono-tech text-[9px] font-bold uppercase tracking-[0.18em] text-slate-400">
              DESI CHAOS
            </span>
            <span className="h-1.5 w-1.5 rounded-full bg-amber-400 shadow-[0_0_8px_#f59e0b]" />
          </div>

          {/* 1. Sip Chai */}
          <button
            type="button"
            onClick={handleSipChai}
            title="Sip Doodh Patti Chai (+4 Sanity)"
            className="group flex items-center justify-center sm:justify-between gap-2 rounded-xl border border-amber-400/20 bg-amber-500/10 px-2 sm:px-2.5 py-2 text-left text-xs font-medium text-amber-100 transition-all hover:border-amber-400/50 hover:bg-amber-500/20 active:scale-95 cursor-pointer"
          >
            <span className="flex items-center gap-2 min-w-0">
              <Coffee className="h-4 w-4 shrink-0 text-amber-300 transition-transform group-hover:-rotate-12" />
              <span className="hidden sm:inline truncate">Sip Chai</span>
            </span>
            {chaiSips > 0 && (
              <span className="hidden sm:inline rounded-md bg-amber-400/20 px-1.5 py-0.5 font-mono-tech text-[10px] font-bold text-amber-200">
                {chaiSips}
              </span>
            )}
          </button>

          {/* 2. WAPDA Load-Shedding */}
          <button
            type="button"
            onClick={handleToggleLoadShedding}
            title="Toggle WAPDA Load-Shedding & UPS Mode"
            className={`group flex items-center justify-center sm:justify-between gap-2 rounded-xl border px-2 sm:px-2.5 py-2 text-left text-xs font-medium transition-all active:scale-95 cursor-pointer ${
              isLoadShedding
                ? 'border-amber-400/75 bg-amber-500/25 text-amber-100 shadow-[0_0_20px_rgba(245,158,11,0.35)]'
                : 'border-white/10 bg-white/[0.04] text-slate-200 hover:border-sky-400/40 hover:bg-sky-500/10'
            }`}
          >
            <span className="flex items-center gap-2 min-w-0">
              <Zap
                className={`h-4 w-4 shrink-0 ${
                  isLoadShedding ? 'text-amber-300 animate-pulse' : 'text-sky-300'
                }`}
              />
              <span className="hidden sm:inline truncate">
                {isLoadShedding ? 'Restore Grid' : 'Load-Shed'}
              </span>
            </span>
            <span
              className={`hidden sm:inline rounded px-1 py-0.5 font-mono-tech text-[9px] font-bold ${
                isLoadShedding
                  ? 'bg-rose-500/30 text-rose-200'
                  : 'bg-emerald-500/20 text-emerald-300'
              }`}
            >
              {isLoadShedding ? 'UPS' : 'ON'}
            </span>
          </button>

          {/* 3. Pak Fan Speed Cycle + Dedicated Glowing Red MAX 99 Button */}
          <div className="flex flex-col gap-1 rounded-xl border border-white/10 bg-white/[0.03] p-1">
            <button
              type="button"
              onClick={handleCycleFan}
              title="Cycle Pak Fan Regulator (0–5)"
              className="flex items-center justify-center sm:justify-between gap-2 rounded-lg px-1.5 sm:px-2 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-white/[0.07] active:scale-95 cursor-pointer"
            >
              <span className="flex items-center gap-2 min-w-0">
                <Fan
                  className={`h-4 w-4 shrink-0 ${
                    fanSpeed > 0 ? 'animate-spin ' : ''
                  }${fanSpeed === 99 ? 'text-rose-400' : 'text-cyan-300'}`}
                  style={
                    fanSpeed > 0
                      ? {
                          animationDuration: fanSpinDuration,
                        }
                      : undefined
                  }
                />
                <span className="hidden sm:inline truncate">Pak Fan</span>
              </span>
              <span className="hidden sm:inline font-mono-tech text-[10px] font-bold text-cyan-200">
                {fanSpeed === 99 ? '99!' : fanSpeed === 0 ? 'OFF' : `${fanSpeed}/5`}
              </span>
            </button>

            <button
              type="button"
              onClick={handleOverclockFan}
              title="OVERCLOCK PAK FAN TO SPEED 99!"
              className={`flex items-center justify-center gap-1.5 rounded-lg border px-1.5 py-1 font-mono-tech text-[10px] font-bold tracking-wider transition-all active:scale-95 cursor-pointer ${
                fanSpeed === 99
                  ? 'border-rose-300 bg-rose-500 text-white shadow-[0_0_24px_rgba(244,63,94,0.85)] animate-pulse'
                  : 'border-rose-500/45 bg-rose-500/15 text-rose-300 hover:border-rose-400 hover:bg-rose-500/30 hover:text-white hover:shadow-[0_0_16px_rgba(244,63,94,0.45)]'
              }`}
            >
              <Flame className="h-3 w-3 shrink-0" />
              <span className="hidden sm:inline">
                {fanSpeed === 99 ? 'TURBINE 99!' : 'MAX 99'}
              </span>
              <span className="sm:hidden">99</span>
            </button>
          </div>

          {/* 4. Aunty Roast Me */}
          <button
            type="button"
            onClick={handleAuntyRoast}
            title="Trigger Instant Savage Pakistani Aunty Roast"
            className="group flex items-center justify-center sm:justify-between gap-2 rounded-xl border border-fuchsia-400/25 bg-fuchsia-500/12 px-2 sm:px-2.5 py-2 text-left text-xs font-medium text-fuchsia-100 transition-all hover:border-fuchsia-400/60 hover:bg-fuchsia-500/22 hover:shadow-[0_0_18px_rgba(217,70,239,0.28)] active:scale-95 cursor-pointer"
          >
            <span className="flex items-center gap-2 min-w-0">
              <Mic className="h-4 w-4 shrink-0 text-fuchsia-300 transition-transform group-hover:scale-110" />
              <span className="hidden sm:inline truncate">Aunty Roast</span>
            </span>
            <span className="hidden sm:inline font-mono-tech text-[9px] text-fuchsia-300">
              LIVE
            </span>
          </button>

          {/* 5. Desk Lamp Toggle */}
          <button
            type="button"
            onClick={handleToggleLamp}
            title="Toggle Warm Desk Lamp"
            className={`flex items-center justify-center sm:justify-between gap-2 rounded-xl border px-2 sm:px-2.5 py-2 text-left text-xs font-medium transition-all active:scale-95 cursor-pointer ${
              deskLampOn
                ? 'border-amber-300/35 bg-amber-400/12 text-amber-100 hover:bg-amber-400/20'
                : 'border-white/10 bg-white/[0.03] text-slate-400 hover:border-white/20 hover:text-slate-200'
            }`}
          >
            <span className="flex items-center gap-2 min-w-0">
              <LampDesk
                className={`h-4 w-4 shrink-0 ${
                  deskLampOn ? 'text-amber-300' : 'text-slate-500'
                }`}
              />
              <span className="hidden sm:inline truncate">Desk Lamp</span>
            </span>
            <span
              className={`hidden sm:inline h-2 w-2 rounded-full ${
                deskLampOn
                  ? 'bg-amber-300 shadow-[0_0_8px_#fcd34d]'
                  : 'bg-slate-600'
              }`}
            />
          </button>
        </div>
      </aside>

      {/* ================================================================
          BOTTOM CENTER CINEMATIC BAR:
          1) Live Voice Subtitle + 24-Bar Equalizer
          2) Age 18->28 Scrubber (Path Mode) OR 5-Card Artifact Picker (Hub)
         ================================================================ */}
      <footer className="pointer-events-none fixed bottom-3 sm:bottom-4 left-1/2 -translate-x-1/2 flex flex-col items-center w-full px-3">
        {/* Live Subtitle & Real-Time Audio Spectrum */}
        <VoiceSubtitleBar
          subtitle={activeSubtitle}
          onDismiss={handleDismissSubtitle}
        />

        {/* Active Timeline Mode: Age 18 -> 28 Quantum Scrubber */}
        {activePath && pathConfig ? (
          <div className="pointer-events-auto glass-panel w-[min(94vw,760px)] rounded-2xl px-3.5 py-2.5 sm:px-5 sm:py-3">
            <div className="flex items-center gap-2.5 sm:gap-3.5">
              {/* Play / Pause */}
              <button
                type="button"
                onClick={() => {
                  audioEngine.unlock();
                  audioEngine.playSfx('click');
                  togglePlaying();
                }}
                title={isPlaying ? 'Pause Timeline' : 'Play Timeline'}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-950 font-bold transition-transform hover:scale-105 active:scale-95 cursor-pointer"
                style={{
                  backgroundColor: pathConfig.accentColor,
                  boxShadow: `0 0 20px ${pathConfig.accentColor}66`,
                }}
              >
                {isPlaying ? (
                  <Pause className="h-4 w-4 fill-slate-950" />
                ) : (
                  <Play className="h-4 w-4 translate-x-[1px] fill-slate-950" />
                )}
              </button>

              {/* Speed Toggle (0.5x / 1x / 2x) */}
              <button
                type="button"
                onClick={() => {
                  audioEngine.unlock();
                  audioEngine.playSfx('click');
                  cyclePlaybackSpeed();
                }}
                title="Cycle Timeline Speed"
                className="flex h-9 min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-white/12 bg-white/[0.05] px-2 font-mono-tech text-xs font-bold text-cyan-200 transition-colors hover:border-cyan-400/50 hover:bg-cyan-500/15 cursor-pointer"
              >
                {playbackSpeed}x
              </button>

              {/* Glowing Slider + Age 18..28 Ticks */}
              <div className="min-w-0 flex-1">
                <input
                  type="range"
                  min={0}
                  max={10}
                  step={0.01}
                  value={yearProgress}
                  onChange={(e) => setYearProgress(Number(e.target.value))}
                  aria-label="Age 18 to 28 Timeline Scrubber"
                  className="timeline-slider w-full"
                />
                <div className="mt-1 flex items-center justify-between px-0.5">
                  {AGE_TICKS.map((age) => {
                    const isActive = currentAge === age;
                    return (
                      <button
                        key={age}
                        type="button"
                        onClick={() => {
                          audioEngine.unlock();
                          audioEngine.playSfx('click');
                          setYearProgress(age - 18);
                        }}
                        className={`font-mono-tech text-[9px] sm:text-[10px] transition-colors cursor-pointer ${
                          isActive
                            ? 'font-bold text-white scale-110'
                            : 'text-slate-500 hover:text-slate-200'
                        }`}
                        style={
                          isActive
                            ? {
                                color: pathConfig.accentColor,
                                textShadow: `0 0 10px ${pathConfig.accentColor}`,
                              }
                            : undefined
                        }
                      >
                        {age}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Quick-Jump Reset */}
              <button
                type="button"
                onClick={() => {
                  audioEngine.unlock();
                  audioEngine.playSfx('click');
                  resetTimeline();
                }}
                title="Reset Timeline to Age 18"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/12 bg-white/[0.04] text-slate-300 transition-colors hover:border-white/30 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>
          </div>
        ) : (
          /* Hub Mode: 5-Card Quick-Select Bar Mirroring Floating 3D Artifacts */
          <div className="pointer-events-auto w-[min(96vw,920px)]">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {CAREER_PATH_LIST.map((path) => {
                const isHovered = hoveredArtifact === path.id;
                return (
                  <button
                    key={path.id}
                    type="button"
                    onMouseEnter={() => handleHubCardEnter(path.id)}
                    onMouseLeave={() => handleHubCardLeave(path.id)}
                    onFocus={() => handleHubCardEnter(path.id)}
                    onBlur={() => handleHubCardLeave(path.id)}
                    onClick={() => handleSelectPath(path.id)}
                    className={`glass-panel group relative flex flex-col items-start rounded-2xl p-2.5 sm:p-3 text-left transition-all duration-200 cursor-pointer ${
                      isHovered ? '-translate-y-1.5 scale-[1.02]' : 'hover:-translate-y-1'
                    }`}
                    style={{
                      borderColor: isHovered
                        ? `${path.accentColor}aa`
                        : 'rgba(148,163,184,0.16)',
                      boxShadow: isHovered
                        ? `0 14px 34px rgba(0,0,0,0.55), 0 0 26px ${path.accentColor}40`
                        : undefined,
                    }}
                  >
                    {/* Top glowing accent hairline */}
                    <span
                      className="pointer-events-none absolute inset-x-3 top-0 h-[2px] rounded-full transition-opacity"
                      style={{
                        backgroundColor: path.accentColor,
                        opacity: isHovered ? 1 : 0.45,
                        boxShadow: `0 0 10px ${path.accentColor}`,
                      }}
                    />

                    <div className="flex w-full items-center justify-between gap-1.5">
                      <span
                        className="flex h-7 w-7 items-center justify-center rounded-xl border"
                        style={{
                          color: path.accentColor,
                          borderColor: `${path.accentColor}44`,
                          backgroundColor: `${path.accentColor}16`,
                        }}
                      >
                        <PathIcon pathId={path.id} className="h-3.5 w-3.5" />
                      </span>
                      <span className="font-mono-tech text-[9px] uppercase tracking-wider text-slate-400">
                        ENTER →
                      </span>
                    </div>

                    <div className="mt-2 font-display text-xs sm:text-[13px] font-bold text-white leading-tight">
                      {path.shortName}
                    </div>
                    <div className="mt-0.5 line-clamp-1 text-[10px] text-slate-400">
                      {path.artifactName}
                    </div>
                    <div
                      className="mt-1 hidden sm:block truncate text-[10px] font-medium"
                      style={{ color: `${path.accentColor}cc` }}
                    >
                      {path.urduTag}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </footer>
    </div>
  );
}

export default HudOverlay;
