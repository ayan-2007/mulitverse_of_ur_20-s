import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Minimize2,
  Pause,
  Play,
  Sparkles,
  Swords,
  X,
} from 'lucide-react';
import { audioEngine } from '../audio/audioEngine';
import {
  CAREER_PATH_LIST,
  CAREER_PATHS,
  computeStatsForTimeline,
  formatPKR,
  getSnapshotForProgress,
} from '../data/paths';
import { useMultiverseStore } from '../store/useMultiverseStore';
import type { CareerPathId, LiveStats } from '../types/multiverse';

const AGE_TICKS = [18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28];

const PRESET_MATCHUPS: Array<{
  id: string;
  label: string;
  left: CareerPathId;
  right: CareerPathId;
}> = [
  {
    id: 'mbbs_vs_cs',
    label: "Abu's MBBS vs Remote CS",
    left: 'mbbs',
    right: 'cs_remote',
  },
  {
    id: 'abroad_vs_startup',
    label: 'UK Loan vs Startup Chaos',
    left: 'abroad',
    right: 'startup',
  },
  {
    id: 'css_vs_abroad',
    label: 'CSS Gamble vs Abroad',
    left: 'css',
    right: 'abroad',
  },
];

const SHORT_LABELS: Record<CareerPathId, string> = {
  mbbs: 'MBBS',
  cs_remote: 'CS',
  abroad: 'Abroad',
  css: 'CSS',
  startup: 'Startup',
};

function getSideContextBadge(
  pathId: CareerPathId,
  otherId: CareerPathId,
  side: 'left' | 'right'
): string {
  if (pathId === 'mbbs' && otherId === 'cs_remote') return "ABU'S CHOICE";
  if (pathId === 'cs_remote' && otherId === 'mbbs') return 'MY CHOICE';
  if (pathId === 'abroad' && otherId === 'startup') return 'VISA GRIND';
  if (pathId === 'startup' && otherId === 'abroad') return 'CHAOS FOUNDER';
  if (pathId === 'css' && otherId === 'abroad') return '1.8% GAMBLE';
  if (pathId === 'abroad' && otherId === 'css') return 'BLUE PASSPORT';
  return side === 'left' ? 'UNIVERSE A' : 'UNIVERSE B';
}

function formatDeltaPKR(diff: number): string {
  if (Math.abs(diff) < 1_000) return 'EVEN';
  const prefix = diff > 0 ? '+' : '-';
  return `${prefix}${formatPKR(Math.abs(diff)).replace('PKR ', '')}`;
}

function formatDeltaNum(diff: number, suffix: string, decimals = 0): string {
  if (Math.abs(diff) < (decimals > 0 ? 0.05 : 1)) return 'EVEN';
  const prefix = diff > 0 ? '+' : '-';
  const abs = Math.abs(diff);
  const val = decimals > 0 ? abs.toFixed(decimals) : Math.round(abs).toString();
  return `${prefix}${val}${suffix}`;
}

function DeltaPill({
  label,
  value,
  deltaText,
  deltaNumber,
}: {
  label: string;
  value: string;
  deltaText: string;
  deltaNumber: number;
}) {
  const isWinning = deltaNumber > 0.05;
  const isLosing = deltaNumber < -0.05;

  return (
    <div className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-slate-950/65 px-2.5 py-1.5">
      <div className="min-w-0">
        <div className="font-mono-tech text-[9px] uppercase tracking-wider text-slate-400">
          {label}
        </div>
        <div className="font-display text-xs sm:text-sm font-bold text-white truncate">
          {value}
        </div>
      </div>

      <span
        className={`shrink-0 rounded-md border px-1.5 py-0.5 font-mono-tech text-[9px] sm:text-[10px] font-bold ${
          isWinning
            ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-300'
            : isLosing
              ? 'border-rose-400/35 bg-rose-500/15 text-rose-300'
              : 'border-slate-600/40 bg-slate-800/60 text-slate-400'
        }`}
      >
        {deltaText}
      </span>
    </div>
  );
}

function ViewportTelemetryCard({
  side,
  pathId,
  otherPathId,
  stats,
  otherStats,
  compareYear,
  onSelectPath,
}: {
  side: 'left' | 'right';
  pathId: CareerPathId;
  otherPathId: CareerPathId;
  stats: LiveStats;
  otherStats: LiveStats;
  compareYear: number;
  onSelectPath: (id: CareerPathId) => void;
}) {
  const config = CAREER_PATHS[pathId];
  const snapshot = getSnapshotForProgress(pathId, compareYear);
  const contextBadge = getSideContextBadge(pathId, otherPathId, side);

  const incomeDiff = stats.monthlyIncomePKR - otherStats.monthlyIncomePKR;
  const netWorthDiff = stats.netWorthPKR - otherStats.netWorthPKR;
  const sanityDiff = stats.sanity - otherStats.sanity;
  const approvalDiff = stats.familyApproval - otherStats.familyApproval;
  const sleepDiff = stats.sleepHours - otherStats.sleepHours;

  return (
    <div
      className="pointer-events-auto glass-panel w-[min(45vw,375px)] rounded-2xl p-3 sm:p-3.5"
      style={{
        borderColor: `${config.accentColor}48`,
        boxShadow: `0 18px 46px rgba(0,0,0,0.58), 0 0 28px ${config.accentColor}1c`,
      }}
    >
      {/* Top Row: Context Badge + Styled Dropdown */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span
          className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono-tech text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.14em]"
          style={{
            color: config.accentColor,
            borderColor: `${config.accentColor}55`,
            backgroundColor: `${config.accentColor}18`,
          }}
        >
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: config.accentColor }}
          />
          {contextBadge}
        </span>

        {/* Compact Path Dropdown */}
        <select
          aria-label={`Select ${side} universe career path`}
          value={pathId}
          onChange={(e) => {
            audioEngine.unlock();
            audioEngine.playSfx('click');
            onSelectPath(e.target.value as CareerPathId);
          }}
          className="rounded-lg border border-white/15 bg-slate-900/90 px-2 py-1 font-display text-[11px] sm:text-xs font-semibold text-white outline-none transition-colors hover:border-cyan-400/50 focus:border-cyan-400 cursor-pointer"
        >
          {CAREER_PATH_LIST.map((p) => (
            <option key={p.id} value={p.id} className="bg-slate-950 text-slate-100">
              {p.shortName}
            </option>
          ))}
        </select>
      </div>

      {/* Quick 5-Path Switcher Pills (Desktop+) */}
      <div className="mt-2 hidden sm:flex flex-wrap gap-1">
        {CAREER_PATH_LIST.map((p) => {
          const active = p.id === pathId;
          const isOther = p.id === otherPathId;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                if (active) return;
                audioEngine.unlock();
                audioEngine.playSfx('click');
                onSelectPath(p.id);
              }}
              className={`rounded-md border px-2 py-0.5 font-mono-tech text-[9px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                active
                  ? 'text-white'
                  : isOther
                    ? 'border-white/5 bg-white/[0.02] text-slate-500 hover:border-white/15 hover:text-slate-300'
                    : 'border-white/10 bg-white/[0.04] text-slate-300 hover:border-white/25 hover:text-white'
              }`}
              style={
                active
                  ? {
                      borderColor: `${p.accentColor}88`,
                      backgroundColor: `${p.accentColor}26`,
                    }
                  : undefined
              }
            >
              {SHORT_LABELS[p.id]}
            </button>
          );
        })}
      </div>

      {/* Active Year Title */}
      <div className="mt-2 flex items-baseline justify-between gap-2">
        <h3 className="font-display text-xs sm:text-sm font-bold text-white truncate">
          {snapshot.title}
        </h3>
        <span className="hidden md:inline shrink-0 text-[10px] text-slate-400">
          {config.urduTag}
        </span>
      </div>

      {/* Live Diverging Stats Pills with Green/Red Deltas */}
      <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
        <DeltaPill
          label="Monthly PKR"
          value={formatPKR(stats.monthlyIncomePKR)}
          deltaText={formatDeltaPKR(incomeDiff)}
          deltaNumber={incomeDiff}
        />
        <DeltaPill
          label="Net Worth"
          value={formatPKR(stats.netWorthPKR)}
          deltaText={formatDeltaPKR(netWorthDiff)}
          deltaNumber={netWorthDiff}
        />
        <DeltaPill
          label="Sanity"
          value={`${stats.sanity}%`}
          deltaText={formatDeltaNum(sanityDiff, '%')}
          deltaNumber={sanityDiff}
        />
        <DeltaPill
          label="Family Approval"
          value={`${stats.familyApproval}%`}
          deltaText={formatDeltaNum(approvalDiff, '%')}
          deltaNumber={approvalDiff}
        />
        <div className="sm:col-span-2">
          <DeltaPill
            label="Daily Sleep"
            value={`${stats.sleepHours.toFixed(1)} hrs / night`}
            deltaText={formatDeltaNum(sleepDiff, 'h', 1)}
            deltaNumber={sleepDiff}
          />
        </div>
      </div>
    </div>
  );
}

export function ParallelCompareOverlay() {
  const parallelMode = useMultiverseStore((s) => s.parallelMode);
  const compareLeftPath = useMultiverseStore((s) => s.compareLeftPath);
  const compareRightPath = useMultiverseStore((s) => s.compareRightPath);
  const compareYear = useMultiverseStore((s) => s.compareYear);
  const activeSubtitle = useMultiverseStore((s) => s.activeSubtitle);

  const setParallelMode = useMultiverseStore((s) => s.setParallelMode);
  const setCompareLeftPath = useMultiverseStore((s) => s.setCompareLeftPath);
  const setCompareRightPath = useMultiverseStore((s) => s.setCompareRightPath);
  const setComparePaths = useMultiverseStore((s) => s.setComparePaths);
  const setCompareYear = useMultiverseStore((s) => s.setCompareYear);
  const clearSubtitle = useMultiverseStore((s) => s.clearSubtitle);

  const [autoSweeping, setAutoSweeping] = useState(false);

  // Stop auto-sweep cleanly when exiting parallel mode
  useEffect(() => {
    if (!parallelMode) {
      setAutoSweeping(false);
    }
  }, [parallelMode]);

  // Smooth synchronized Age 18 -> 28 sweep when Play is active in Parallel Mode
  useEffect(() => {
    if (!parallelMode || !autoSweeping) return;

    let rafId = 0;
    let lastTs = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.1, (now - lastTs) / 1000);
      lastTs = now;

      const current = useMultiverseStore.getState().compareYear;
      const next = current + dt * 0.85;
      if (next >= 10) {
        setCompareYear(10);
        setAutoSweeping(false);
        return;
      }
      setCompareYear(next);
      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [parallelMode, autoSweeping, setCompareYear]);

  const leftStats = useMemo(
    () => computeStatsForTimeline(compareLeftPath, compareYear),
    [compareLeftPath, compareYear]
  );

  const rightStats = useMemo(
    () => computeStatsForTimeline(compareRightPath, compareYear),
    [compareRightPath, compareYear]
  );

  const handleExitParallel = useCallback(() => {
    audioEngine.unlock();
    audioEngine.playSfx('click');
    setAutoSweeping(false);
    setParallelMode(false);
  }, [setParallelMode]);

  const handleToggleAutoSweep = useCallback(() => {
    audioEngine.unlock();
    audioEngine.playSfx('click');
    if (compareYear >= 9.95) {
      setCompareYear(0);
      setAutoSweeping(true);
      return;
    }
    setAutoSweeping((prev) => !prev);
  }, [compareYear, setCompareYear]);

  if (!parallelMode) return null;

  const displayAge = Math.floor(18 + compareYear);
  const displayCalendarYear = 2026 + Math.floor(compareYear);

  return (
    <div className="pointer-events-none fixed inset-0 z-30 select-none">
      {/* ================================================================
          CENTER GLOWING VERTICAL QUANTUM DIVIDER + "VS" EMBLEM
         ================================================================ */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-0 bottom-0 left-1/2 -translate-x-1/2 flex flex-col items-center justify-center"
      >
        {/* Ambient vertical beam aura */}
        <div
          className="absolute inset-y-0 w-8 opacity-45 blur-xl"
          style={{
            background:
              'linear-gradient(180deg, rgba(34,211,238,0.65) 0%, rgba(168,85,247,0.8) 50%, rgba(245,158,11,0.65) 100%)',
          }}
        />
        {/* Razor-sharp core neon beam */}
        <div
          className="h-full w-[2px]"
          style={{
            background:
              'linear-gradient(180deg, rgba(34,211,238,0.25) 0%, rgba(34,211,238,0.95) 28%, rgba(168,85,247,1) 50%, rgba(245,158,11,0.95) 72%, rgba(245,158,11,0.25) 100%)',
            boxShadow:
              '0 0 18px rgba(168, 85, 247, 0.85), 0 0 36px rgba(34, 211, 238, 0.45)',
          }}
        />

        {/* Floating Quantum "VS" Emblem */}
        <div className="absolute top-1/2 -translate-y-1/2 flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-2xl border border-purple-300/65 bg-slate-950/90 shadow-[0_0_34px_rgba(168,85,247,0.75),inset_0_0_16px_rgba(34,211,238,0.3)] backdrop-blur-xl">
          <span className="bg-gradient-to-br from-cyan-300 via-white to-amber-300 bg-clip-text font-display text-sm sm:text-base font-extrabold tracking-widest text-transparent">
            VS
          </span>
        </div>
      </div>

      {/* ================================================================
          TOP-LEFT & TOP-RIGHT DUAL VIEWPORT TELEMETRY CARDS
         ================================================================ */}
      <div className="pointer-events-none fixed top-3 left-3 right-3 sm:top-4 sm:left-4 sm:right-4 flex items-start justify-between gap-4">
        <ViewportTelemetryCard
          side="left"
          pathId={compareLeftPath}
          otherPathId={compareRightPath}
          stats={leftStats}
          otherStats={rightStats}
          compareYear={compareYear}
          onSelectPath={setCompareLeftPath}
        />

        <ViewportTelemetryCard
          side="right"
          pathId={compareRightPath}
          otherPathId={compareLeftPath}
          stats={rightStats}
          otherStats={leftStats}
          compareYear={compareYear}
          onSelectPath={setCompareRightPath}
        />
      </div>

      {/* ================================================================
          BOTTOM SYNCHRONIZED DUAL TIMELINE SCRUBBER + MATCHUP PRESETS
         ================================================================ */}
      <div className="pointer-events-none fixed bottom-3 sm:bottom-4 left-1/2 -translate-x-1/2 flex flex-col items-center w-full px-3">
        {/* Compact Voice Subtitle Pill (if narration active in parallel mode) */}
        {activeSubtitle && (
          <div className="pointer-events-auto mb-2 glass-panel flex max-w-xl items-center gap-2.5 rounded-full px-3.5 py-1.5 text-xs text-slate-100">
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-purple-300 animate-pulse" />
            <span className="font-mono-tech text-[10px] font-bold uppercase tracking-wider text-purple-200 shrink-0">
              {activeSubtitle.speakerLabel}:
            </span>
            <span className="truncate">{activeSubtitle.text}</span>
            <button
              type="button"
              onClick={() => {
                audioEngine.stopVoice();
                clearSubtitle();
              }}
              className="text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        <div className="pointer-events-auto glass-panel w-[min(96vw,880px)] rounded-2xl border border-purple-400/35 px-3.5 py-3 sm:px-5 sm:py-3.5 shadow-[0_24px_70px_rgba(0,0,0,0.75),0_0_40px_rgba(168,85,247,0.18)]">
          {/* Top Control Row: Age Readout + Preset Matchups + Exit Parallel Button */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-white/[0.08]">
            {/* Synchronized Age Indicator */}
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/40 bg-cyan-500/15 px-2.5 py-1 font-mono-tech text-[11px] font-bold uppercase tracking-[0.14em] text-cyan-200">
                <Swords className="h-3.5 w-3.5 text-purple-300" />
                <span>
                  AGE {displayAge} · {displayCalendarYear}
                </span>
              </span>
              <span className="hidden lg:inline font-mono-tech text-[10px] uppercase tracking-[0.16em] text-slate-400">
                PARALLEL UNIVERSE SYNC
              </span>
            </div>

            {/* Quick Preset Matchups */}
            <div className="flex flex-wrap items-center gap-1.5">
              {PRESET_MATCHUPS.map((preset) => {
                const isSelected =
                  compareLeftPath === preset.left &&
                  compareRightPath === preset.right;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      audioEngine.unlock();
                      audioEngine.playSfx('portal');
                      setComparePaths(preset.left, preset.right);
                    }}
                    className={`rounded-full border px-2.5 py-1 text-[10px] sm:text-[11px] font-medium transition-all cursor-pointer ${
                      isSelected
                        ? 'border-purple-300/70 bg-purple-500/25 text-white shadow-[0_0_14px_rgba(168,85,247,0.35)]'
                        : 'border-white/12 bg-white/[0.04] text-slate-300 hover:border-cyan-400/45 hover:bg-cyan-500/12 hover:text-white'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            {/* Exit Parallel Mode Button */}
            <button
              type="button"
              onClick={handleExitParallel}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-400/45 bg-rose-500/18 px-3 py-1.5 text-xs font-display font-bold text-rose-100 transition-all hover:border-rose-300 hover:bg-rose-500/32 hover:text-white active:scale-95 cursor-pointer"
            >
              <Minimize2 className="h-3.5 w-3.5" />
              <span>Exit Parallel Mode</span>
            </button>
          </div>

          {/* Synchronized Age 18 -> 28 Scrubber Row */}
          <div className="mt-2.5 flex items-center gap-3">
            <button
              type="button"
              onClick={handleToggleAutoSweep}
              title={
                autoSweeping
                  ? 'Pause Parallel Comparison Sweep'
                  : 'Play Synchronized Comparison'
              }
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-purple-500 text-slate-950 shadow-[0_0_18px_rgba(168,85,247,0.5)] transition-transform hover:scale-105 active:scale-95 cursor-pointer"
            >
              {autoSweeping ? (
                <Pause className="h-4 w-4 fill-slate-950" />
              ) : (
                <Play className="h-4 w-4 translate-x-[1px] fill-slate-950" />
              )}
            </button>

            <div className="min-w-0 flex-1">
              <input
                type="range"
                min={0}
                max={10}
                step={0.05}
                value={compareYear}
                onChange={(e) => {
                  setAutoSweeping(false);
                  setCompareYear(Number(e.target.value));
                }}
                aria-label="Synchronized Age 18 to 28 Dual Timeline Scrubber"
                className="timeline-slider w-full"
              />
              <div className="mt-1 flex items-center justify-between px-0.5">
                {AGE_TICKS.map((age) => {
                  const active = displayAge === age;
                  return (
                    <button
                      key={age}
                      type="button"
                      onClick={() => {
                        audioEngine.unlock();
                        audioEngine.playSfx('click');
                        setAutoSweeping(false);
                        setCompareYear(age - 18);
                      }}
                      className={`font-mono-tech text-[9px] sm:text-[10px] transition-colors cursor-pointer ${
                        active
                          ? 'font-bold text-cyan-300 scale-110'
                          : 'text-slate-500 hover:text-slate-200'
                      }`}
                    >
                      {age}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ParallelCompareOverlay;
