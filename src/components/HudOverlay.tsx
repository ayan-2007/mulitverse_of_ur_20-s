import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft, AudioLines, Award, Camera, ChevronDown, ChevronUp, Coffee,
  Columns2, Fan, Landmark, Mic, Mic2, MicOff, Pause, Plane, Play,
  Rocket, RotateCcw, Stethoscope, Terminal, Volume2, VolumeX, X, Zap,
} from 'lucide-react';
import { audioEngine } from '../audio/audioEngine';
import { ARTIFACT_HOVER_LINES, AUNTY_ROASTS, getChaosLine, getDynamicRoast } from '../audio/voiceScripts';
import { CAREER_PATH_LIST, CAREER_PATHS, computeStatsForTimeline, formatPKR, getSnapshotForProgress } from '../data/paths';
import { useMultiverseStore } from '../store/useMultiverseStore';
import type { ActiveSubtitle, CameraPreset, CareerPathId, LiveStats, VoicePersona } from '../types/multiverse';

const CAMERA_PRESETS: Array<{ id: CameraPreset; label: string }> = [
  { id: 'overview', label: 'Overview' }, { id: 'desk', label: 'Desk' },
  { id: 'window', label: 'Window' }, { id: 'portal', label: 'Portal' },
  { id: 'ceiling', label: 'Ceiling' },
];

const EQ_BARS = 12;

const HUB_DEFAULT_STATS: LiveStats = {
  monthlyIncomePKR: 0, netWorthPKR: 25_000, sanity: 78,
  familyApproval: 80, freedom: 65, sleepHours: 6.8, visaProbability: 25,
};

const PERSONA_COLORS: Record<VoicePersona, { from: string; to: string; dot: string }> = {
  narrator: { from: '#22d3ee', to: '#38bdf8', dot: 'bg-cyan-300' },
  parent: { from: '#f59e0b', to: '#fb7185', dot: 'bg-amber-300' },
  future_you: { from: '#34d399', to: '#22d3ee', dot: 'bg-emerald-300' },
  system: { from: '#a855f7', to: '#22d3ee', dot: 'bg-purple-300' },
};

function PathIcon({ pathId }: { pathId: CareerPathId }) {
  const cls = 'h-3.5 w-3.5';
  if (pathId === 'mbbs') return <Stethoscope className={cls} />;
  if (pathId === 'cs_remote') return <Terminal className={cls} />;
  if (pathId === 'abroad') return <Plane className={cls} />;
  if (pathId === 'css') return <Landmark className={cls} />;
  return <Rocket className={cls} />;
}

const clickSfx = () => { audioEngine.unlock(); audioEngine.playSfx('click'); };

const VoiceSubtitlePill = memo(function VoiceSubtitlePill({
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
    let prev = false;
    const tick = () => {
      const speaking = audioEngine.isSpeaking();
      if (speaking !== prev) {
        prev = speaking;
        setSpeakingLive(speaking);
      }
      const levels = audioEngine.getSpectrumBars(EQ_BARS);
      for (let i = 0; i < EQ_BARS; i += 1) {
        const el = barRefs.current[i];
        if (el) el.style.transform = `scaleY(${Math.max(0.14, Math.min(1, levels[i] ?? 0)).toFixed(3)})`;
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  if (!subtitle && !speakingLive) return null;

  const tone = PERSONA_COLORS[subtitle?.persona ?? audioEngine.getActivePersona()] ?? PERSONA_COLORS.narrator;

  return (
    <div className="pointer-events-auto mb-2 max-w-[min(92vw,660px)]">
      <div className="glass-pill flex items-center gap-2.5 rounded-full px-3 py-1.5 shadow-[0_12px_32px_rgba(0,0,0,0.55)]">
        <div aria-hidden="true" className="flex h-4 w-11 shrink-0 items-end gap-[2px]">
          {Array.from({ length: EQ_BARS }).map((_, idx) => (
            <span
              key={idx}
              ref={(n) => { barRefs.current[idx] = n; }}
              className="h-full flex-1 origin-bottom rounded-full will-change-transform"
              style={{ transform: 'scaleY(0.16)', background: `linear-gradient(to top, ${tone.from}, ${tone.to})` }}
            />
          ))}
        </div>
        <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${tone.dot}`} />
        <p title={subtitle?.text} className="min-w-0 flex-1 truncate text-xs text-slate-100/95">
          {subtitle ? `“${subtitle.text}”` : 'Desi Narrator speaking…'}
        </p>
        <button
          type="button"
          onClick={onDismiss}
          title="Dismiss subtitle & stop voice"
          className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
        >
          <X className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
});

export function HudOverlay() {
  const {
    hasEntered, parallelMode, activePath, hoveredArtifact, yearProgress,
    isPlaying, playbackSpeed, cameraPreset, soundEnabled, voiceEnabled,
    fanSpeed, isLoadShedding, chaiSips, modifiers, activeSubtitle, toasts,
  } = useMultiverseStore();

  const [statsOpen, setStatsOpen] = useState(false);
  const [camOpen, setCamOpen] = useState(false);
  const [voiceName, setVoiceName] = useState(() => audioEngine.getActiveVoiceName());

  const hoverTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const camWrapRef = useRef<HTMLDivElement | null>(null);
  const parallelCountRef = useRef(0);

  useEffect(() => {
    const sync = () => setVoiceName(audioEngine.getActiveVoiceName());
    sync();
    window.speechSynthesis?.addEventListener?.('voiceschanged', sync);
    const onDown = (e: MouseEvent) => {
      if (camWrapRef.current && !camWrapRef.current.contains(e.target as Node)) setCamOpen(false);
    };
    window.addEventListener('mousedown', onDown);
    return () => {
      window.speechSynthesis?.removeEventListener?.('voiceschanged', sync);
      window.removeEventListener('mousedown', onDown);
      if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
    };
  }, []);

  const pathConfig = activePath ? CAREER_PATHS[activePath] : null;
  const snapshot = useMemo(() => (activePath ? getSnapshotForProgress(activePath, yearProgress) : null), [activePath, yearProgress]);
  const liveStats = useMemo<LiveStats>(() => (activePath ? computeStatsForTimeline(activePath, yearProgress, modifiers) : HUB_DEFAULT_STATS), [activePath, yearProgress, modifiers]);

  const currentAge = activePath ? Math.floor(18 + yearProgress) : 18;
  const activeCamLabel = CAMERA_PRESETS.find((c) => c.id === cameraPreset)?.label ?? 'Overview';
  const shortVoiceTag =
    voiceName === 'Default Voice' ? 'Desi' : voiceName.split(/[(-]/)[0].trim().slice(0, 10) || 'Desi';

  const speakCue = useCallback((text: string, persona: VoicePersona) => {
    audioEngine.speak(text, persona, (sub) => useMultiverseStore.getState().setActiveSubtitle(sub));
  }, []);

  const handleSelectPath = useCallback((pathId: CareerPathId) => {
    if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
    setStatsOpen(false);
    setCamOpen(false);
    audioEngine.unlock();
    audioEngine.playSfx('portal');
    useMultiverseStore.getState().selectPath(pathId);
    const intro = CAREER_PATHS[pathId].introVoice;
    window.setTimeout(() => speakCue(intro.text, intro.persona), 220);
  }, [speakCue]);

  const handleTabEnter = useCallback((pathId: CareerPathId) => {
    useMultiverseStore.getState().setHoveredArtifact(pathId);
    audioEngine.playSfx('hover');
    if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
    hoverTimerRef.current = setTimeout(() => speakCue(ARTIFACT_HOVER_LINES[pathId], 'narrator'), 280);
  }, [speakCue]);

  const handleTabLeave = useCallback((pathId: CareerPathId) => {
    if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
    const s = useMultiverseStore.getState();
    if (s.hoveredArtifact === pathId) s.setHoveredArtifact(null);
  }, []);

  const handleReturnToHub = useCallback(() => {
    setStatsOpen(false);
    setCamOpen(false);
    audioEngine.unlock();
    audioEngine.playSfx('portal');
    audioEngine.stopVoice();
    const s = useMultiverseStore.getState();
    s.clearSubtitle();
    s.returnToHub();
  }, []);

  const handleCycleVoice = useCallback(() => {
    clickSfx();
    const next = audioEngine.cycleVoiceOverride();
    setVoiceName(next);
    useMultiverseStore.getState().addToast(`Voice: ${next}`, '#a855f7');
  }, []);

  const handleToggleSound = useCallback(() => {
    const s = useMultiverseStore.getState();
    audioEngine.setSoundEnabled(!s.soundEnabled);
    s.toggleSound();
    if (!s.soundEnabled) clickSfx();
  }, []);

  const handleToggleVoice = useCallback(() => {
    const s = useMultiverseStore.getState();
    audioEngine.setVoiceEnabled(!s.voiceEnabled);
    s.toggleVoice();
    if (s.voiceEnabled) s.clearSubtitle();
    else clickSfx();
  }, []);

  const handleSipChai = useCallback(() => {
    const s = useMultiverseStore.getState();
    audioEngine.unlock();
    audioEngine.playSfx('chai');
    const cue = getChaosLine('chaiSip', s.chaiSips);
    s.sipChai();
    speakCue(cue.text, cue.persona);
  }, [speakCue]);

  const handleLoadShedding = useCallback(() => {
    const s = useMultiverseStore.getState();
    const blackout = !s.isLoadShedding;
    audioEngine.unlock();
    audioEngine.playSfx(blackout ? 'breaker_off' : 'breaker_on');
    const cue = getChaosLine(blackout ? 'loadShedding' : 'powerRestored', s.loadSheddings);
    s.toggleLoadShedding();
    speakCue(cue.text, cue.persona);
  }, [speakCue]);

  const handleFanOverclock = useCallback(() => {
    const s = useMultiverseStore.getState();
    const engaging = s.fanSpeed !== 99;
    audioEngine.unlock();
    s.overclockFan();
    if (engaging) {
      audioEngine.playSfx('fan_overclock');
      const cue = getChaosLine('fanOverclock', s.fanOverclocks);
      speakCue(cue.text, cue.persona);
    } else audioEngine.playSfx('click');
  }, [speakCue]);

  const handleAuntyRoast = useCallback(() => {
    const s = useMultiverseStore.getState();
    audioEngine.unlock();
    audioEngine.playSfx('glitch');
    const idx = s.advanceRoastIndex(AUNTY_ROASTS.length);
    const stats = s.activePath ? computeStatsForTimeline(s.activePath, s.yearProgress, s.modifiers) : HUB_DEFAULT_STATS;
    const cue = getDynamicRoast(stats, s.activePath ? Math.floor(18 + s.yearProgress) : 18, s.activePath, idx);
    speakCue(cue.text, cue.persona);
  }, [speakCue]);

  const handleToggleParallel = useCallback(() => {
    audioEngine.unlock();
    audioEngine.playSfx('portal');
    const cue = getChaosLine('parallelMode', parallelCountRef.current++);
    useMultiverseStore.getState().toggleParallelMode();
    speakCue(cue.text, cue.persona);
  }, [speakCue]);

  const handleDismissSubtitle = useCallback(() => {
    audioEngine.stopVoice();
    useMultiverseStore.getState().clearSubtitle();
  }, []);

  if (!hasEntered || parallelMode) return null;

  const fanDuration = fanSpeed === 99 ? '0.12s' : fanSpeed === 0 ? '0s' : `${Math.max(0.35, 2.1 - fanSpeed * 0.34).toFixed(2)}s`;
  const visibleToasts = toasts.slice(-2);

  return (
    <div className="pointer-events-none fixed inset-0 z-20 select-none">
      {/* TOP-LEFT: Single Compact Pill + Optional Stats Drawer (Default CLOSED) */}
      <div className="pointer-events-auto fixed top-3 left-3 sm:top-4 sm:left-4 z-30 flex flex-col items-start gap-2">
        {!pathConfig ? (
          <div className="glass-pill flex items-center gap-2.5 rounded-full px-3.5 py-2 shadow-lg">
            <span className="h-2 w-2 rounded-full bg-cyan-300 shadow-[0_0_8px_#22d3ee]" />
            <span className="font-mono-tech text-[11px] font-bold tracking-[0.16em] text-white">MULTIVERSE · AGE 18</span>
            <span className="hidden sm:inline text-[11px] text-slate-400">Click a floating artifact</span>
          </div>
        ) : (
          <>
            <div className="glass-pill flex items-center gap-2 rounded-full px-2 py-1.5 shadow-lg">
              <button type="button" onClick={handleReturnToHub} title="Back to Quantum Hub" className="flex h-7 w-7 items-center justify-center rounded-full bg-white/[0.06] text-slate-200 hover:bg-cyan-400/20 hover:text-cyan-200 cursor-pointer">
                <ArrowLeft className="h-3.5 w-3.5" />
              </button>
              <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: pathConfig.accentColor, boxShadow: `0 0 8px ${pathConfig.accentColor}` }} />
              <span className="font-display text-xs font-bold text-white">{pathConfig.shortName}</span>
              <span className="font-mono-tech text-[11px] font-bold" style={{ color: pathConfig.accentColor }}>AGE {currentAge}</span>
              <div className="hidden md:flex items-center gap-2 border-l border-white/10 pl-2 font-mono-tech text-[11px] text-slate-300">
                <span className="font-semibold text-emerald-300">{formatPKR(liveStats.monthlyIncomePKR)}</span>
                <span className="text-slate-600">·</span>
                <span>Sanity {liveStats.sanity}%</span>
                <span className="text-slate-600">·</span>
                <span className="text-amber-200">Abu {liveStats.familyApproval}%</span>
              </div>
              <button type="button" onClick={() => setStatsOpen((v) => !v)} title={statsOpen ? 'Close stats' : 'Open stats'} className="flex h-7 w-7 items-center justify-center rounded-full text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer">
                {statsOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
              </button>
            </div>

            {statsOpen && snapshot && (
              <div className="glass-panel w-[276px] rounded-2xl p-3.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-display font-bold text-white">{snapshot.title}</span>
                  <span className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono-tech text-[9px] uppercase text-slate-400">
                    {isLoadShedding ? 'UPS' : snapshot.weather}
                  </span>
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-slate-300/90">{snapshot.diaryLine}</p>
                <div className="mt-3 grid grid-cols-3 gap-1.5 font-mono-tech text-[10px]">
                  {[
                    { k: 'Net Worth', v: formatPKR(liveStats.netWorthPKR), c: liveStats.netWorthPKR < 0 ? 'text-rose-400' : 'text-cyan-200' },
                    { k: 'Sleep', v: `${liveStats.sleepHours.toFixed(1)}h`, c: 'text-indigo-200' },
                    { k: 'Visa', v: `${liveStats.visaProbability}%`, c: 'text-sky-200' },
                  ].map((item) => (
                    <div key={item.k} className="rounded-xl border border-white/[0.08] bg-white/[0.03] px-2 py-1.5">
                      <div className="text-slate-500">{item.k}</div>
                      <div className={`mt-0.5 font-bold ${item.c}`}>{item.v}</div>
                    </div>
                  ))}
                </div>
                <div className="mt-3 flex flex-wrap gap-1 border-t border-white/[0.08] pt-2.5">
                  {CAREER_PATH_LIST.map((p) => {
                    const current = p.id === activePath;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => !current && handleSelectPath(p.id)}
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono-tech text-[10px] cursor-pointer ${current ? 'text-white' : 'border-white/10 bg-white/[0.03] text-slate-400 hover:text-white'}`}
                        style={current ? { borderColor: `${p.accentColor}88`, backgroundColor: `${p.accentColor}26` } : undefined}
                      >
                        <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: p.accentColor }} />
                        <span>{p.shortName.split(' ')[0]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* TOP-RIGHT: Slim Control Pill */}
      <div className="pointer-events-auto fixed top-3 right-3 sm:top-4 sm:right-4 z-30">
        <div className="glass-pill flex items-center gap-1 rounded-full p-1 shadow-lg">
          <button type="button" onClick={handleToggleParallel} title="Parallel Split-Screen (VS)" className="inline-flex h-7 items-center gap-1 rounded-full border border-purple-400/35 bg-gradient-to-r from-purple-500/30 to-cyan-500/30 px-2.5 font-mono-tech text-[10px] font-bold text-cyan-100 hover:border-cyan-300/60 cursor-pointer">
            <Columns2 className="h-3 w-3 text-cyan-300" />
            <span>VS</span>
          </button>

          <div ref={camWrapRef} className="relative">
            <button type="button" onClick={() => { clickSfx(); setCamOpen((v) => !v); }} title="Camera angle" className="inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 font-mono-tech text-[10px] font-semibold text-slate-200 hover:bg-white/10 cursor-pointer">
              <Camera className="h-3 w-3 text-cyan-300" />
              <span className="hidden sm:inline">Cam: {activeCamLabel}</span>
              <span className="sm:hidden">{activeCamLabel}</span>
            </button>
            {camOpen && (
              <div className="glass-panel absolute right-0 top-9 w-36 rounded-xl p-1 shadow-2xl">
                {CAMERA_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => { clickSfx(); useMultiverseStore.getState().setCameraPreset(preset.id); setCamOpen(false); }}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 font-mono-tech text-[10px] cursor-pointer ${cameraPreset === preset.id ? 'bg-cyan-400/20 font-bold text-cyan-200' : 'text-slate-300 hover:bg-white/[0.08] hover:text-white'}`}
                  >
                    <span>{preset.label}</span>
                    {cameraPreset === preset.id && <span className="h-1.5 w-1.5 rounded-full bg-cyan-300" />}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button type="button" onClick={handleCycleVoice} title={`Cycle Desi Voice · Active: ${voiceName}`} className="inline-flex h-7 items-center gap-1 rounded-full px-2.5 font-mono-tech text-[10px] font-semibold text-purple-200 hover:bg-purple-500/20 cursor-pointer">
            <AudioLines className="h-3 w-3 text-purple-300" />
            <span className="hidden sm:inline">{shortVoiceTag}</span>
          </button>

          <span className="mx-0.5 h-4 w-px bg-white/10" />

          <button type="button" onClick={handleToggleSound} title={soundEnabled ? 'Mute 3D Audio' : 'Unmute 3D Audio'} className={`flex h-7 w-7 items-center justify-center rounded-full cursor-pointer ${soundEnabled ? 'text-emerald-300 hover:bg-emerald-500/15' : 'text-rose-400 hover:bg-rose-500/15'}`}>
            {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
          </button>

          <button type="button" onClick={handleToggleVoice} title={voiceEnabled ? 'Mute Narrator Voice' : 'Enable Narrator Voice'} className={`flex h-7 w-7 items-center justify-center rounded-full cursor-pointer ${voiceEnabled ? 'text-purple-200 hover:bg-purple-500/15' : 'text-slate-500 hover:text-slate-300'}`}>
            {voiceEnabled ? <Mic className="h-3.5 w-3.5" /> : <MicOff className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {/* COMPACT TOASTS (Max 2 Visible) */}
      {visibleToasts.length > 0 && (
        <div className="pointer-events-none fixed top-14 right-3 sm:right-4 z-20 flex flex-col items-end gap-1.5">
          {visibleToasts.map((t) => (
            <div key={t.id} className="glass-pill flex items-center gap-2 rounded-full px-3 py-1 text-[11px] text-slate-100 shadow-lg" style={{ borderLeft: `2px solid ${t.color}` }}>
              <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: t.color }} />
              <span>{t.text}</span>
            </div>
          ))}
        </div>
      )}

      {/* RIGHT EDGE: Minimal 4-Icon Circular Rail */}
      <aside className="pointer-events-auto fixed right-3 sm:right-4 top-1/2 -translate-y-1/2 flex flex-col gap-2.5">
        <button type="button" onClick={handleSipChai} title="☕ Sip Chai (+4 Sanity)" className="glass-pill relative flex h-10 w-10 items-center justify-center rounded-full text-amber-300 transition-transform hover:scale-110 hover:border-amber-400/50 active:scale-95 cursor-pointer">
          <Coffee className="h-4 w-4" />
          {chaiSips > 0 && <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-400 px-1 font-mono-tech text-[9px] font-bold text-slate-950">{chaiSips}</span>}
        </button>

        <button type="button" onClick={handleLoadShedding} title={isLoadShedding ? '⚡ Restore Bijli (UPS Active)' : '⚡ WAPDA Load-Shedding'} className={`glass-pill flex h-10 w-10 items-center justify-center rounded-full transition-all hover:scale-110 active:scale-95 cursor-pointer ${isLoadShedding ? 'animate-pulse border-amber-400/80 bg-amber-500/25 text-amber-200 shadow-[0_0_20px_rgba(245,158,11,0.45)]' : 'text-sky-300 hover:border-sky-400/50'}`}>
          <Zap className="h-4 w-4" />
        </button>

        <button type="button" onClick={handleFanOverclock} title={fanSpeed === 99 ? '🌀 Pak Fan Turbine 99! Click to stabilize' : '🌀 Pak Fan / Overclock 99'} className={`glass-pill flex h-10 w-10 items-center justify-center rounded-full transition-all hover:scale-110 active:scale-95 cursor-pointer ${fanSpeed === 99 ? 'border-rose-400 bg-rose-500/35 text-rose-200 shadow-[0_0_22px_rgba(244,63,94,0.65)]' : 'text-cyan-300 hover:border-cyan-400/50'}`}>
          <Fan className={`h-4 w-4 ${fanSpeed > 0 ? 'animate-spin' : ''}`} style={fanSpeed > 0 ? { animationDuration: fanDuration } : undefined} />
        </button>

        <button type="button" onClick={handleAuntyRoast} title="🎙️ Desi Aunty Roast" className="glass-pill flex h-10 w-10 items-center justify-center rounded-full text-fuchsia-300 transition-transform hover:scale-110 hover:border-fuchsia-400/60 active:scale-95 cursor-pointer">
          <Mic2 className="h-4 w-4" />
        </button>
      </aside>

      {/* BOTTOM CENTER: Ultra-Lean Dock */}
      <footer className="pointer-events-none fixed bottom-3 sm:bottom-4 left-1/2 -translate-x-1/2 flex w-full flex-col items-center px-3">
        <VoiceSubtitlePill subtitle={activeSubtitle} onDismiss={handleDismissSubtitle} />

        {activePath && pathConfig ? (
          <div className="pointer-events-auto glass-pill flex w-[min(92vw,660px)] items-center gap-2.5 rounded-full px-3 py-2 shadow-2xl">
            <button type="button" onClick={() => { clickSfx(); useMultiverseStore.getState().togglePlaying(); }} title={isPlaying ? 'Pause' : 'Play'} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-950 transition-transform hover:scale-105 cursor-pointer" style={{ backgroundColor: pathConfig.accentColor, boxShadow: `0 0 18px ${pathConfig.accentColor}66` }}>
              {isPlaying ? <Pause className="h-3.5 w-3.5 fill-slate-950" /> : <Play className="h-3.5 w-3.5 translate-x-[1px] fill-slate-950" />}
            </button>
            <button type="button" onClick={() => { clickSfx(); useMultiverseStore.getState().cyclePlaybackSpeed(); }} title="Cycle speed" className="h-7 rounded-full border border-white/12 bg-white/[0.05] px-2 font-mono-tech text-[11px] font-bold text-cyan-200 hover:border-cyan-400/45 cursor-pointer">
              {playbackSpeed}x
            </button>
            <span className="font-mono-tech text-[10px] text-slate-400">18</span>
            <input type="range" min={0} max={10} step={0.01} value={yearProgress} onChange={(e) => useMultiverseStore.getState().setYearProgress(Number(e.target.value))} aria-label="Age 18 to 28 Timeline Scrubber" className="timeline-slider min-w-0 flex-1" />
            <span className="font-mono-tech text-[10px] text-slate-400">28</span>
            <button type="button" onClick={() => { clickSfx(); useMultiverseStore.getState().resetTimeline(); }} title="Reset to Age 18" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer">
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
            {yearProgress >= 9.9 && (
              <button type="button" onClick={() => { audioEngine.unlock(); audioEngine.playSfx('levelup'); useMultiverseStore.getState().openEnding(); }} className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-amber-300/60 bg-gradient-to-r from-amber-400/25 to-cyan-400/25 px-3 font-display text-xs font-bold text-amber-100 shadow-[0_0_18px_rgba(245,158,11,0.35)] hover:scale-[1.03] cursor-pointer">
                <Award className="h-3.5 w-3.5 text-amber-300" />
                <span>2036 Dossier</span>
              </button>
            )}
          </div>
        ) : (
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5">
            {CAREER_PATH_LIST.map((path) => {
              const hovered = hoveredArtifact === path.id;
              return (
                <button
                  key={path.id}
                  type="button"
                  onMouseEnter={() => handleTabEnter(path.id)}
                  onMouseLeave={() => handleTabLeave(path.id)}
                  onFocus={() => handleTabEnter(path.id)}
                  onBlur={() => handleTabLeave(path.id)}
                  onClick={() => handleSelectPath(path.id)}
                  className={`glass-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-display font-semibold text-white transition-all duration-200 cursor-pointer ${hovered ? '-translate-y-0.5 scale-[1.03]' : 'hover:-translate-y-0.5'}`}
                  style={{ borderColor: hovered ? `${path.accentColor}aa` : undefined, boxShadow: hovered ? `0 8px 24px ${path.accentColor}38` : undefined }}
                >
                  <span style={{ color: path.accentColor }}><PathIcon pathId={path.id} /></span>
                  <span>{path.shortName}</span>
                </button>
              );
            })}
          </div>
        )}
      </footer>
    </div>
  );
}

export default HudOverlay;
