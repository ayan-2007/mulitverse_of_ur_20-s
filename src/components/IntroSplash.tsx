import { useCallback, useState } from 'react';
import { Volume2 } from 'lucide-react';
import { audioEngine } from '../audio/audioEngine';
import { WELCOME_VOICE } from '../audio/voiceScripts';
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

    window.setTimeout(() => {
      audioEngine.speak(
        WELCOME_VOICE.text,
        WELCOME_VOICE.persona,
        (subtitle) => setActiveSubtitle(subtitle)
      );
    }, 260);
  }, [
    exiting,
    soundEnabled,
    voiceEnabled,
    toggleSound,
    toggleVoice,
    enterExperience,
    setActiveSubtitle,
  ]);

  const handleEnterMuted = useCallback(() => {
    if (exiting) return;
    setExiting(true);

    if (soundEnabled) toggleSound();
    if (voiceEnabled) toggleVoice();
    audioEngine.setSoundEnabled(false);
    audioEngine.setVoiceEnabled(false);

    enterExperience();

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
      className={`fixed inset-0 z-50 flex items-center justify-center px-6 transition-opacity duration-500 ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      style={{
        background:
          'radial-gradient(ellipse 68% 60% at 50% 48%, rgba(5, 8, 18, 0.18) 0%, rgba(4, 7, 16, 0.56) 62%, rgba(3, 5, 11, 0.82) 100%)',
      }}
    >
      <div className="relative flex max-w-2xl flex-col items-center text-center">
        {/* Tiny glowing badge */}
        <div className="glass-pill inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-[11px] font-mono-tech tracking-[0.22em] text-cyan-200/95 uppercase shadow-[0_0_24px_rgba(34,211,238,0.22)]">
          <span className="h-1.5 w-1.5 rounded-full bg-cyan-300 shadow-[0_0_8px_#22d3ee]" />
          <span>PAKISTAN EDITION · 3D</span>
        </div>

        {/* Crisp Space Grotesk headline */}
        <h1 className="mt-6 font-display text-5xl sm:text-6xl md:text-7xl font-bold leading-[0.96] tracking-[-0.035em] text-white drop-shadow-[0_12px_40px_rgba(0,0,0,0.8)]">
          MULTIVERSE{' '}
          <span className="block bg-gradient-to-r from-cyan-300 via-sky-200 to-amber-300 bg-clip-text text-transparent">
            OF YOUR 20s
          </span>
        </h1>

        {/* Single punchy Desi line */}
        <p className="mt-4 max-w-md text-sm sm:text-base text-slate-200/90 drop-shadow-[0_4px_16px_rgba(0,0,0,0.85)]">
          Age 18 to 28. Five futures. Real PKR math &amp; Desi chaos.
        </p>

        {/* Primary CTA + subtle muted link */}
        <div className="mt-8 flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={handleEnterWithAudio}
            className="group relative inline-flex items-center justify-center gap-2.5 overflow-hidden rounded-full border border-cyan-300/60 bg-gradient-to-r from-cyan-400 via-sky-400 to-amber-300 px-7 py-3.5 text-xs sm:text-sm font-display font-bold tracking-[0.06em] text-slate-950 shadow-[0_0_40px_rgba(34,211,238,0.45),0_12px_32px_rgba(0,0,0,0.65)] transition-all duration-300 hover:scale-[1.03] hover:shadow-[0_0_60px_rgba(34,211,238,0.65)] active:scale-[0.99] cursor-pointer"
          >
            <span className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/45 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
            <Volume2 className="h-4 w-4 shrink-0 stroke-[2.5]" />
            <span>ENTER WITH DESI VOICE &amp; AUDIO</span>
          </button>

          <button
            type="button"
            onClick={handleEnterMuted}
            className="text-xs font-medium text-slate-300/75 underline-offset-4 transition-colors hover:text-white hover:underline cursor-pointer"
          >
            Enter muted
          </button>
        </div>
      </div>
    </div>
  );
}

export default IntroSplash;
