import { useCallback, useState } from 'react';
import {
  Mouse,
  Pointer,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { audioEngine } from '../audio/audioEngine';
import { WELCOME_VOICE } from '../audio/voiceScripts';
import { CAREER_PATH_LIST } from '../data/paths';
import { useMultiverseStore } from '../store/useMultiverseStore';

export function IntroSplash() {
  const hasEntered = useMultiverseStore((s) => s.hasEntered);
  const soundEnabled = useMultiverseStore((s) => s.soundEnabled);
  const voiceEnabled = useMultiverseStore((s) => s.voiceEnabled);
  const enterExperience = useMultiverseStore((s) => s.enterExperience);
  const toggleSound = useMultiverseStore((s) => s.toggleSound);
  const toggleVoice = useMultiverseStore((s) => s.toggleVoice);
  const setActiveSubtitle = useMultiverseStore((s) => s.setActiveSubtitle);

  const [exiting, setExiting] = useState(false);

  const handleEnterWithAudio = useCallback(() => {
    if (exiting) return;
    setExiting(true);

    audioEngine.unlock();
    if (!soundEnabled) toggleSound();
    if (!voiceEnabled) toggleVoice();
    audioEngine.setSoundEnabled(true);
    audioEngine.setVoiceEnabled(true);
    audioEngine.playSfx('portal');

    enterExperience();

    // Slight beat after portal burst so the cinematic narrator voice lands smoothly
    window.setTimeout(() => {
      audioEngine.speak(
        WELCOME_VOICE.text,
        WELCOME_VOICE.persona,
        (subtitle) => setActiveSubtitle(subtitle)
      );
    }, 280);
  }, [
    exiting,
    soundEnabled,
    voiceEnabled,
    toggleSound,
    toggleVoice,
    enterExperience,
    setActiveSubtitle,
  ]);

  const handleEnterQuietly = useCallback(() => {
    if (exiting) return;
    setExiting(true);

    if (soundEnabled) toggleSound();
    if (voiceEnabled) toggleVoice();
    audioEngine.setSoundEnabled(false);
    audioEngine.setVoiceEnabled(false);

    enterExperience();

    // AudioEngine still gracefully runs timed on-screen subtitles when voice is muted
    window.setTimeout(() => {
      audioEngine.speak(
        WELCOME_VOICE.text,
        WELCOME_VOICE.persona,
        (subtitle) => setActiveSubtitle(subtitle)
      );
    }, 200);
  }, [
    exiting,
    soundEnabled,
    voiceEnabled,
    toggleSound,
    toggleVoice,
    enterExperience,
    setActiveSubtitle,
  ]);

  if (hasEntered) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-between overflow-y-auto px-4 py-7 sm:px-8 sm:py-10 transition-opacity duration-500 ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      style={{
        background:
          'radial-gradient(ellipse 75% 65% at 50% 45%, rgba(6, 10, 22, 0.34) 0%, rgba(5, 8, 18, 0.78) 58%, rgba(3, 5, 11, 0.94) 100%)',
        backdropFilter: 'blur(3px)',
        WebkitBackdropFilter: 'blur(3px)',
      }}
    >
      {/* Subtle architectural corner telemetry markers */}
      <div className="pointer-events-none fixed inset-5 sm:inset-8 border border-white/[0.06] rounded-3xl">
        <div className="absolute -top-px left-10 right-10 h-px bg-gradient-to-r from-transparent via-cyan-400/45 to-transparent" />
        <div className="absolute -bottom-px left-16 right-16 h-px bg-gradient-to-r from-transparent via-amber-400/35 to-transparent" />
      </div>

      {/* Top Edition Badge */}
      <div className="relative z-10 flex flex-col items-center">
        <div className="glass-pill inline-flex items-center gap-2.5 rounded-full px-4 py-1.5 text-[11px] sm:text-xs font-mono-tech tracking-[0.2em] text-cyan-200/95 uppercase shadow-[0_0_28px_rgba(34,211,238,0.18)]">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-400 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-cyan-300 shadow-[0_0_10px_#22d3ee]" />
          </span>
          <span>PAKISTAN EDITION · AGE 18 → 28 · INTERACTIVE 3D</span>
        </div>
      </div>

      {/* Center Hero Block */}
      <div className="relative z-10 my-auto flex max-w-3xl flex-col items-center text-center py-6">
        {/* Soft ambient halo behind title */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-x-12 top-1/2 -z-10 h-56 -translate-y-1/2 rounded-full opacity-55 blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(34,211,238,0.22) 0%, rgba(168,85,247,0.14) 45%, rgba(245,158,11,0.12) 80%, transparent 100%)',
          }}
        />

        <p className="mb-3 font-mono-tech text-[11px] sm:text-xs uppercase tracking-[0.34em] text-slate-300/80">
          QUANTUM DESTINY SIMULATOR · 2026 → 2036
        </p>

        <h1 className="font-display text-4xl sm:text-6xl md:text-7xl font-bold leading-[0.98] tracking-[-0.03em] text-white drop-shadow-[0_10px_38px_rgba(0,0,0,0.75)]">
          <span className="block text-white/95">MULTIVERSE</span>
          <span className="mt-1 block bg-gradient-to-r from-cyan-300 via-sky-200 to-amber-300 bg-clip-text text-transparent">
            OF YOUR 20s
          </span>
        </h1>

        <p className="mt-5 max-w-xl text-sm sm:text-base md:text-lg leading-relaxed text-slate-200/90 font-normal">
          One bedroom. Five irreversible paths. Real PKR math, voice narration,
          load-shedding physics &amp; parallel universes.
        </p>

        {/* Subtle 5-Future Preview Chips */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          {CAREER_PATH_LIST.map((path) => (
            <span
              key={path.id}
              className="glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-mono-tech text-slate-200/85"
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{
                  backgroundColor: path.accentColor,
                  boxShadow: `0 0 8px ${path.accentColor}`,
                }}
              />
              {path.shortName}
            </span>
          ))}
        </div>

        {/* Primary & Secondary CTA Buttons */}
        <div className="mt-8 flex flex-col items-center gap-3.5 w-full sm:w-auto">
          <button
            type="button"
            onClick={handleEnterWithAudio}
            className="group relative inline-flex w-full sm:w-auto items-center justify-center gap-3 overflow-hidden rounded-2xl border border-cyan-300/50 bg-gradient-to-r from-cyan-500/90 via-sky-500/90 to-amber-400/90 px-8 py-4 text-sm sm:text-base font-display font-bold tracking-[0.06em] text-slate-950 shadow-[0_0_45px_rgba(34,211,238,0.42),0_16px_38px_rgba(0,0,0,0.65)] transition-all duration-300 hover:scale-[1.03] hover:shadow-[0_0_65px_rgba(34,211,238,0.62),0_18px_45px_rgba(0,0,0,0.75)] active:scale-[0.99] cursor-pointer"
          >
            {/* Specular sheen sweep */}
            <span className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/40 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
            <Volume2 className="h-5 w-5 shrink-0 stroke-[2.4]" />
            <span>ENTER WITH VOICE &amp; 3D AUDIO</span>
            <Sparkles className="h-4 w-4 shrink-0 stroke-[2.2]" />
          </button>

          <button
            type="button"
            onClick={handleEnterQuietly}
            className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-slate-950/55 px-5 py-2 text-xs sm:text-sm font-medium text-slate-300 transition-all duration-200 hover:border-white/25 hover:bg-slate-900/75 hover:text-white cursor-pointer"
          >
            <VolumeX className="h-3.5 w-3.5 text-slate-400" />
            <span>Enter Quietly (Subtitles Only)</span>
          </button>
        </div>
      </div>

      {/* Bottom Interactive Hint Pill */}
      <div className="relative z-10">
        <div className="glass-pill inline-flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 rounded-full px-4 py-2 text-[11px] sm:text-xs text-slate-300/90">
          <span className="inline-flex items-center gap-1.5">
            <Mouse className="h-3.5 w-3.5 text-cyan-300" />
            <span>Drag to orbit 3D room</span>
          </span>
          <span className="text-slate-600">·</span>
          <span className="inline-flex items-center gap-1.5">
            <Pointer className="h-3.5 w-3.5 text-amber-300" />
            <span>Click objects inside the room</span>
          </span>
          <span className="text-slate-600">·</span>
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-purple-300" />
            <span>Hover floating artifacts</span>
          </span>
        </div>
      </div>
    </div>
  );
}

export default IntroSplash;
