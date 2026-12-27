import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Check,
  Coffee,
  Columns2,
  Download,
  Fan,
  RotateCcw,
  Sparkles,
  Volume2,
  X,
  Zap,
} from 'lucide-react';
import { audioEngine } from '../audio/audioEngine';
import { getChaosLine } from '../audio/voiceScripts';
import { evaluateEnding } from '../data/endings';
import {
  CAREER_PATHS,
  computeStatsForTimeline,
  formatPKR,
} from '../data/paths';
import { useMultiverseStore } from '../store/useMultiverseStore';
import { exportDossierCardPNG } from '../utils/dossierCard';

export interface EndingModalProps {
  onCaptureCanvas?: () => string | null;
}

export function EndingModal({ onCaptureCanvas }: EndingModalProps) {
  const showEnding = useMultiverseStore((s) => s.showEnding);
  const activePath = useMultiverseStore((s) => s.activePath);
  const parallelMode = useMultiverseStore((s) => s.parallelMode);
  const modifiers = useMultiverseStore((s) => s.modifiers);
  const chaiSips = useMultiverseStore((s) => s.chaiSips);
  const fanOverclocks = useMultiverseStore((s) => s.fanOverclocks);
  const loadSheddings = useMultiverseStore((s) => s.loadSheddings);

  const closeEnding = useMultiverseStore((s) => s.closeEnding);
  const setParallelMode = useMultiverseStore((s) => s.setParallelMode);
  const returnToHub = useMultiverseStore((s) => s.returnToHub);
  const setActiveSubtitle = useMultiverseStore((s) => s.setActiveSubtitle);
  const addToast = useMultiverseStore((s) => s.addToast);

  const [downloaded, setDownloaded] = useState(false);
  const hasPlayedFinaleRef = useRef(false);

  const pathConfig = activePath ? CAREER_PATHS[activePath] : null;

  const finalStats = useMemo(() => {
    if (!activePath) return null;
    return computeStatsForTimeline(activePath, 10, modifiers);
  }, [activePath, modifiers]);

  const ending = useMemo(() => {
    if (!activePath || !finalStats) return null;
    return evaluateEnding(activePath, finalStats, {
      chaiSips,
      fanOverclocks,
      loadSheddings,
    });
  }, [activePath, finalStats, chaiSips, fanOverclocks, loadSheddings]);

  // Play celebratory fanfare + Future-You monologue when Finale Modal opens
  useEffect(() => {
    if (!showEnding || !ending || parallelMode) {
      hasPlayedFinaleRef.current = false;
      return;
    }

    if (!hasPlayedFinaleRef.current) {
      hasPlayedFinaleRef.current = true;
      setDownloaded(false);
      audioEngine.playSfx('levelup');
      window.setTimeout(() => {
        audioEngine.speak(
          ending.futureYouQuote,
          'future_you',
          (sub) => setActiveSubtitle(sub)
        );
      }, 360);
    }
  }, [showEnding, ending, parallelMode, setActiveSubtitle]);

  const handleReplayFutureVoice = useCallback(() => {
    if (!ending) return;
    audioEngine.unlock();
    audioEngine.playSfx('click');
    audioEngine.speak(
      ending.futureYouQuote,
      'future_you',
      (sub) => setActiveSubtitle(sub)
    );
  }, [ending, setActiveSubtitle]);

  const handleDownloadDossier = useCallback(() => {
    if (!activePath || !finalStats || !ending) return;
    audioEngine.unlock();
    audioEngine.playSfx('cash');

    let snapshotDataUrl: string | null = null;
    try {
      snapshotDataUrl = onCaptureCanvas ? onCaptureCanvas() : null;
    } catch {
      snapshotDataUrl = null;
    }

    exportDossierCardPNG({
      pathId: activePath,
      stats: finalStats,
      ending,
      chaosCounts: {
        chaiSips,
        fanOverclocks,
        loadSheddings,
      },
      canvasSnapshotDataUrl: snapshotDataUrl,
    });

    setDownloaded(true);
    addToast('2036 Multiverse Dossier PNG Saved!', ending.badgeColor);
    window.setTimeout(() => setDownloaded(false), 2600);
  }, [
    activePath,
    finalStats,
    ending,
    onCaptureCanvas,
    chaiSips,
    fanOverclocks,
    loadSheddings,
    addToast,
  ]);

  const handleCompareParallel = useCallback(() => {
    audioEngine.unlock();
    audioEngine.playSfx('portal');
    closeEnding();
    setParallelMode(true);
    const cue = getChaosLine('parallelMode', 0);
    audioEngine.speak(cue.text, cue.persona, (sub) => setActiveSubtitle(sub));
  }, [closeEnding, setParallelMode, setActiveSubtitle]);

  const handleTryAnother = useCallback(() => {
    audioEngine.unlock();
    audioEngine.playSfx('portal');
    audioEngine.stopVoice();
    setActiveSubtitle(null);
    returnToHub();
  }, [returnToHub, setActiveSubtitle]);

  if (!showEnding || !activePath || !pathConfig || !finalStats || !ending || parallelMode) {
    return null;
  }

  const badgeColor = ending.badgeColor || pathConfig.accentColor;

  const statTiles = [
    {
      label: 'Monthly Income',
      value: formatPKR(finalStats.monthlyIncomePKR),
      sub: 'Per Month',
      accent: '#10b981',
    },
    {
      label: 'Net Worth (2036)',
      value: formatPKR(finalStats.netWorthPKR),
      sub: finalStats.netWorthPKR < 0 ? 'Debt Load' : 'Assets & Savings',
      accent: finalStats.netWorthPKR < 0 ? '#f43f5e' : '#22d3ee',
    },
    {
      label: 'Sanity',
      value: `${finalStats.sanity}%`,
      sub: finalStats.sanity >= 65 ? 'Composed' : 'Battle-Tested',
      accent: finalStats.sanity >= 65 ? '#34d399' : '#f59e0b',
    },
    {
      label: 'Family Approval',
      value: `${finalStats.familyApproval}%`,
      sub: 'Log Kya Kahenge',
      accent: '#a855f7',
    },
    {
      label: 'Freedom',
      value: `${finalStats.freedom}%`,
      sub: `Visa Odds ${finalStats.visaProbability}%`,
      accent: '#38bdf8',
    },
    {
      label: 'Daily Sleep',
      value: `${finalStats.sleepHours.toFixed(1)} hrs`,
      sub: finalStats.sleepHours >= 7 ? 'Rested' : 'Grind Mode',
      accent: '#818cf8',
    },
  ];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-6 bg-slate-950/75 backdrop-blur-md">
      {/* Celebratory dual radial glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 opacity-70"
        style={{
          background: `radial-gradient(circle at 30% 25%, ${pathConfig.accentColor}26 0%, transparent 50%), radial-gradient(circle at 72% 78%, ${badgeColor}28 0%, transparent 52%)`,
        }}
      />

      <div
        className="glass-panel custom-scroll relative w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-3xl p-5 sm:p-7 shadow-[0_32px_100px_rgba(0,0,0,0.85)]"
        style={{
          borderColor: `${badgeColor}55`,
          boxShadow: `0 32px 100px rgba(0,0,0,0.85), 0 0 65px ${badgeColor}26`,
        }}
      >
        {/* Top Luminous Hairline */}
        <div
          className="pointer-events-none absolute inset-x-10 top-0 h-[2px] rounded-full"
          style={{
            background: `linear-gradient(90deg, transparent, ${pathConfig.accentColor}, ${badgeColor}, transparent)`,
          }}
        />

        {/* Inspect 3D Room Close Button */}
        <button
          type="button"
          onClick={() => {
            audioEngine.playSfx('click');
            closeEnding();
          }}
          title="Close modal to inspect Age 28 3D Room"
          className="absolute top-4 right-4 flex h-8 w-8 items-center justify-center rounded-xl border border-white/12 bg-white/[0.05] text-slate-400 transition-colors hover:border-white/30 hover:bg-white/12 hover:text-white cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Top Badges Row */}
        <div className="flex flex-wrap items-center gap-2 pr-10">
          <span
            className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono-tech text-[11px] font-bold uppercase tracking-[0.18em] text-white"
            style={{
              borderColor: `${badgeColor}99`,
              backgroundColor: `${badgeColor}24`,
              boxShadow: `0 0 22px ${badgeColor}45`,
            }}
          >
            <Award className="h-3.5 w-3.5" style={{ color: badgeColor }} />
            <span>{ending.rarity} ARCHETYPE</span>
          </span>

          <span
            className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono-tech text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-200"
            style={{
              borderColor: `${pathConfig.accentColor}45`,
              backgroundColor: `${pathConfig.accentColor}16`,
            }}
          >
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: pathConfig.accentColor }}
            />
            <span>AGE 28 · 2036 · {pathConfig.shortName}</span>
          </span>
        </div>

        {/* Hero Archetype Title + Urdu Subtitle */}
        <div className="mt-4">
          <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-white leading-[1.08]">
            {ending.title}
          </h2>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
            <span
              className="text-base sm:text-lg font-semibold"
              style={{ color: badgeColor }}
            >
              {ending.urduSubtitle}
            </span>
            <span className="text-slate-600">·</span>
            <span className="font-mono-tech text-[11px] uppercase tracking-[0.15em] text-slate-400">
              {pathConfig.name}
            </span>
          </div>
          <p className="mt-2.5 text-xs sm:text-sm leading-relaxed text-slate-300">
            {ending.summary}
          </p>
        </div>

        {/* Final 6-Stat Telemetry Grid */}
        <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {statTiles.map((stat) => (
            <div
              key={stat.label}
              className="relative overflow-hidden rounded-2xl border border-white/[0.09] bg-slate-950/65 px-3.5 py-3"
            >
              <span
                className="pointer-events-none absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-r-full"
                style={{ backgroundColor: stat.accent }}
              />
              <div className="font-mono-tech text-[10px] uppercase tracking-wider text-slate-400">
                {stat.label}
              </div>
              <div className="mt-0.5 font-display text-lg sm:text-xl font-bold text-white">
                {stat.value}
              </div>
              <div
                className="font-mono-tech text-[9px] uppercase tracking-wider"
                style={{ color: `${stat.accent}dd` }}
              >
                {stat.sub}
              </div>
            </div>
          ))}
        </div>

        {/* Highlights Chips + Chaos Telemetry Strip */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {ending.highlights.map((item) => (
            <span
              key={item}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-[11px] sm:text-xs text-slate-200"
            >
              <Sparkles className="h-3 w-3 shrink-0" style={{ color: badgeColor }} />
              <span>{item}</span>
            </span>
          ))}
        </div>

        {/* Chaos Counters Compact Strip */}
        <div className="mt-3 flex flex-wrap items-center gap-3 font-mono-tech text-[10px] uppercase tracking-wider text-slate-400">
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/20 bg-amber-500/10 px-2 py-1 text-amber-200">
            <Coffee className="h-3 w-3 text-amber-300" />
            <span>{chaiSips} Chai Sips</span>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-rose-400/20 bg-rose-500/10 px-2 py-1 text-rose-200">
            <Fan className="h-3 w-3 text-rose-300" />
            <span>{fanOverclocks} Fan Overclocks</span>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-sky-400/20 bg-sky-500/10 px-2 py-1 text-sky-200">
            <Zap className="h-3 w-3 text-sky-300" />
            <span>{loadSheddings} WAPDA Blackouts</span>
          </span>
        </div>

        {/* Future-You Age 28 Quote + Replay Voice Message */}
        <div
          className="mt-4 rounded-2xl border p-4"
          style={{
            borderColor: `${badgeColor}38`,
            background: `linear-gradient(135deg, ${badgeColor}14 0%, rgba(9, 14, 28, 0.85) 60%, ${pathConfig.accentColor}12 100%)`,
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className="font-mono-tech text-[10px] font-bold uppercase tracking-[0.18em]"
              style={{ color: badgeColor }}
            >
              MESSAGE FROM FUTURE YOU · AGE 28 (2036)
            </span>
            <button
              type="button"
              onClick={handleReplayFutureVoice}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-1 text-[11px] font-medium text-slate-100 transition-all hover:border-cyan-300/50 hover:bg-cyan-500/15 hover:text-white active:scale-95 cursor-pointer"
            >
              <Volume2 className="h-3.5 w-3.5 text-cyan-300" />
              <span>Replay Future-You Voice</span>
            </button>
          </div>
          <p className="mt-2 text-sm sm:text-base italic leading-relaxed text-slate-100">
            “{ending.futureYouQuote}”
          </p>
        </div>

        {/* Action Footer Buttons */}
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {/* 1. Primary: Download 2036 Dossier PNG */}
          <button
            type="button"
            onClick={handleDownloadDossier}
            className="group relative flex items-center justify-center gap-2 overflow-hidden rounded-2xl border border-cyan-300/55 bg-gradient-to-r from-cyan-400 via-sky-400 to-amber-300 px-4 py-3 text-xs sm:text-sm font-display font-bold tracking-wide text-slate-950 shadow-[0_0_32px_rgba(34,211,238,0.38)] transition-all hover:scale-[1.02] hover:shadow-[0_0_45px_rgba(34,211,238,0.58)] active:scale-[0.98] cursor-pointer"
          >
            {downloaded ? (
              <>
                <Check className="h-4 w-4 stroke-[2.6]" />
                <span>Saved 2036 PNG!</span>
              </>
            ) : (
              <>
                <Download className="h-4 w-4 stroke-[2.4]" />
                <span>Download 2036 Dossier PNG</span>
              </>
            )}
          </button>

          {/* 2. Compare in Parallel Universe */}
          <button
            type="button"
            onClick={handleCompareParallel}
            className="flex items-center justify-center gap-2 rounded-2xl border border-purple-400/45 bg-purple-500/18 px-4 py-3 text-xs sm:text-sm font-display font-semibold text-purple-100 transition-all hover:border-purple-300/75 hover:bg-purple-500/30 hover:text-white active:scale-[0.98] cursor-pointer"
          >
            <Columns2 className="h-4 w-4 text-purple-300" />
            <span>Compare Parallel Universe</span>
          </button>

          {/* 3. Try Another Timeline */}
          <button
            type="button"
            onClick={handleTryAnother}
            className="flex items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/[0.06] px-4 py-3 text-xs sm:text-sm font-display font-semibold text-slate-200 transition-all hover:border-white/35 hover:bg-white/12 hover:text-white active:scale-[0.98] cursor-pointer"
          >
            <RotateCcw className="h-4 w-4 text-slate-300" />
            <span>Try Another Timeline</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default EndingModal;
