import { useCallback, useEffect, useRef } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import { audioEngine } from '../audio/audioEngine';
import { useMultiverseStore } from '../store/useMultiverseStore';
import type { DilemmaChoice } from '../types/multiverse';

function getTagAccentClasses(sfx: DilemmaChoice['sfx']): string {
  switch (sfx) {
    case 'cash':
      return 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200';
    case 'doom':
      return 'border-rose-400/45 bg-rose-500/15 text-rose-200';
    case 'chai':
      return 'border-amber-400/45 bg-amber-500/15 text-amber-200';
    case 'glitch':
      return 'border-purple-400/45 bg-purple-500/15 text-purple-200';
    case 'levelup':
    default:
      return 'border-cyan-400/45 bg-cyan-500/15 text-cyan-200';
  }
}

export function DilemmaModal() {
  const activeDilemma = useMultiverseStore((s) => s.activeDilemma);
  const lastChoiceOutcome = useMultiverseStore((s) => s.lastChoiceOutcome);
  const showEnding = useMultiverseStore((s) => s.showEnding);
  const parallelMode = useMultiverseStore((s) => s.parallelMode);

  const resolveDilemma = useMultiverseStore((s) => s.resolveDilemma);
  const dismissChoiceOutcome = useMultiverseStore((s) => s.dismissChoiceOutcome);
  const setIsPlaying = useMultiverseStore((s) => s.setIsPlaying);
  const setActiveSubtitle = useMultiverseStore((s) => s.setActiveSubtitle);

  const announcedDilemmaIdRef = useRef<string | null>(null);

  // Trigger dramatic gong + narrator prompt whenever a new dilemma pops up
  useEffect(() => {
    if (!activeDilemma) {
      announcedDilemmaIdRef.current = null;
      return;
    }

    if (announcedDilemmaIdRef.current !== activeDilemma.id) {
      announcedDilemmaIdRef.current = activeDilemma.id;
      audioEngine.playSfx('dilemma_gong');
      window.setTimeout(() => {
        audioEngine.speak(
          activeDilemma.narratorPrompt,
          'narrator',
          (sub) => setActiveSubtitle(sub)
        );
      }, 240);
    }
  }, [activeDilemma, setActiveSubtitle]);

  const handleChoose = useCallback(
    (choice: DilemmaChoice) => {
      audioEngine.unlock();
      audioEngine.playSfx(choice.sfx);
      resolveDilemma(choice);

      window.setTimeout(() => {
        audioEngine.speak(
          choice.voiceReaction.text,
          choice.voiceReaction.persona,
          (sub) => setActiveSubtitle(sub)
        );
      }, 180);
    },
    [resolveDilemma, setActiveSubtitle]
  );

  const handleContinueOutcome = useCallback(() => {
    audioEngine.unlock();
    audioEngine.playSfx('click');
    dismissChoiceOutcome();
    setIsPlaying(true);
  }, [dismissChoiceOutcome, setIsPlaying]);

  // Keyboard shortcuts: 1/2/3 to pick choice, Enter/Space/Escape to dismiss outcome banner
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (parallelMode) return;
      if (activeDilemma) {
        const idx = Number.parseInt(event.key, 10) - 1;
        if (idx >= 0 && idx < activeDilemma.choices.length) {
          event.preventDefault();
          handleChoose(activeDilemma.choices[idx]);
        }
      } else if (lastChoiceOutcome && !showEnding) {
        if (event.key === 'Enter' || event.key === 'Escape') {
          event.preventDefault();
          handleContinueOutcome();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeDilemma,
    lastChoiceOutcome,
    showEnding,
    parallelMode,
    handleChoose,
    handleContinueOutcome,
  ]);

  if (parallelMode) return null;

  // ------------------------------------------------------------------
  // 1. ACTIVE PLOT-TWIST DILEMMA MODAL
  // ------------------------------------------------------------------
  if (activeDilemma) {
    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center p-4 sm:p-6 bg-slate-950/70 backdrop-blur-md">
        {/* Dramatic warm amber/rose radial aura behind modal */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 opacity-60"
          style={{
            background:
              'radial-gradient(circle at 50% 44%, rgba(244, 63, 94, 0.16) 0%, rgba(245, 158, 11, 0.09) 34%, transparent 66%)',
          }}
        />

        <div className="glass-panel custom-scroll relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl border border-amber-400/35 p-5 sm:p-7 shadow-[0_30px_90px_rgba(0,0,0,0.8),0_0_60px_rgba(244,63,94,0.18)]">
          {/* Glowing top edge accent */}
          <div className="pointer-events-none absolute inset-x-10 top-0 h-[2px] bg-gradient-to-r from-transparent via-amber-400 to-rose-500" />

          {/* Alert Badge Row */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-rose-400/50 bg-gradient-to-r from-amber-500/20 to-rose-500/25 px-3.5 py-1 text-[11px] font-mono-tech font-bold uppercase tracking-[0.16em] text-amber-200 shadow-[0_0_24px_rgba(244,63,94,0.28)]">
              <AlertTriangle className="h-3.5 w-3.5 text-rose-300 animate-pulse" />
              <span>{activeDilemma.badge}</span>
              <span className="text-rose-300/60">·</span>
              <span className="text-white">AGE {activeDilemma.triggerAge}</span>
            </div>

            <span className="font-mono-tech text-[10px] uppercase tracking-[0.2em] text-slate-400">
              PLOT TWIST · CHOOSE WISELY
            </span>
          </div>

          {/* Title & Scenario */}
          <h2 className="mt-4 font-display text-xl sm:text-2xl md:text-3xl font-bold leading-tight text-white">
            {activeDilemma.title}
          </h2>

          <p className="mt-3 text-sm sm:text-[15px] leading-relaxed text-slate-200/90">
            {activeDilemma.description}
          </p>

          {/* Narrator Whisper Bar */}
          <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-cyan-400/20 bg-cyan-950/20 px-3.5 py-2.5">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" />
            <p className="text-xs sm:text-sm italic text-cyan-100/90">
              “{activeDilemma.narratorPrompt}”
            </p>
          </div>

          {/* Interactive Choice Cards */}
          <div className="mt-5 grid grid-cols-1 gap-3">
            {activeDilemma.choices.map((choice, index) => (
              <button
                key={choice.id}
                type="button"
                onMouseEnter={() => audioEngine.playSfx('hover')}
                onClick={() => handleChoose(choice)}
                className="group relative flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-white/12 bg-slate-900/65 p-4 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-amber-300/55 hover:bg-slate-900/95 hover:shadow-[0_14px_34px_rgba(0,0,0,0.5),0_0_26px_rgba(245,158,11,0.18)] active:scale-[0.99] cursor-pointer"
              >
                <div className="flex items-start gap-3 min-w-0">
                  {/* Shortcut Number Pill */}
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/[0.06] font-mono-tech text-xs font-bold text-slate-300 transition-colors group-hover:border-amber-300/60 group-hover:bg-amber-400/20 group-hover:text-amber-100">
                    {index + 1}
                  </span>

                  <div className="min-w-0">
                    <div className="font-display text-sm sm:text-base font-bold text-white group-hover:text-amber-100 transition-colors">
                      {choice.label}
                    </div>
                    <p className="mt-0.5 text-xs sm:text-[13px] leading-snug text-slate-400 group-hover:text-slate-300 transition-colors">
                      {choice.sublabel}
                    </p>
                  </div>
                </div>

                {/* Right Impact Tag + Arrow */}
                <div className="flex items-center justify-between sm:justify-end gap-2.5 pl-9 sm:pl-0 shrink-0">
                  <span
                    className={`rounded-full border px-2.5 py-1 font-mono-tech text-[10px] font-bold uppercase tracking-wider ${getTagAccentClasses(
                      choice.sfx
                    )}`}
                  >
                    {choice.tag}
                  </span>
                  <ArrowRight className="h-4 w-4 text-slate-500 transition-transform duration-200 group-hover:translate-x-1 group-hover:text-amber-300" />
                </div>
              </button>
            ))}
          </div>

          <div className="mt-4 flex items-center justify-between text-[11px] font-mono-tech text-slate-500">
            <span>TIMELINE PAUSED UNTIL DECISION LOCKED</span>
            <span className="hidden sm:inline">PRESS [1-{activeDilemma.choices.length}] TO CHOOSE</span>
          </div>
        </div>
      </div>
    );
  }

  // ------------------------------------------------------------------
  // 2. FLOATING OUTCOME BANNER (Non-Blocking Over 3D Room)
  // ------------------------------------------------------------------
  if (lastChoiceOutcome && !showEnding) {
    return (
      <div className="pointer-events-none fixed top-[68px] left-1/2 z-30 -translate-x-1/2 px-3 w-[min(94vw,640px)]">
        <div className="pointer-events-auto glass-panel relative flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-emerald-400/35 px-4 py-3 shadow-[0_18px_50px_rgba(0,0,0,0.65),0_0_30px_rgba(16,185,129,0.16)]">
          <div className="flex items-start gap-3 min-w-0">
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border border-emerald-400/40 bg-emerald-500/15 text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <div className="font-mono-tech text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-300">
                TIMELINE BRANCHED · {lastChoiceOutcome.choiceLabel}
              </div>
              <p className="mt-0.5 text-xs sm:text-sm leading-snug text-slate-100/95">
                {lastChoiceOutcome.text}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleContinueOutcome}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-emerald-300/50 bg-emerald-500/20 px-3.5 py-2 text-xs font-display font-bold tracking-wide text-emerald-100 transition-all hover:bg-emerald-500/35 hover:text-white active:scale-95 cursor-pointer"
          >
            <span>Continue</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    );
  }

  return null;
}

export default DilemmaModal;
