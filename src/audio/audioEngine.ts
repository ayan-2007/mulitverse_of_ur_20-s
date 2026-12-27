import type {
  ActiveSubtitle,
  RoomTheme,
  SfxType,
  VoicePersona,
  WeatherMode,
} from '../types/multiverse';
import { SPEAKER_LABELS } from './voiceScripts';

export type SubtitleCallback = (subtitle: ActiveSubtitle | null) => void;

interface AmbienceState {
  weather: WeatherMode;
  roomTheme: RoomTheme;
  fanSpeed: number;
  isLoadShedding: boolean;
}

interface ThemePadPreset {
  /** Four harmonic frequencies [sub, root/fifth, seventh/third, ninth] in Hz */
  notes: [number, number, number, number];
  cutoff: number;
  q: number;
  gain: number;
}

interface PersonaVoiceProfile {
  rate: number;
  pitch: number;
  volume: number;
  preferredNames: string[];
}

const THEME_PAD_PRESETS: Record<RoomTheme, ThemePadPreset> = {
  // Hopeful warm Pakistani dusk — Fmaj9
  pak_student: {
    notes: [87.31, 130.81, 164.81, 196.0],
    cutoff: 520,
    q: 1.1,
    gain: 0.085,
  },
  // Moody late-night hospital ward — Dm9
  hospital_grind: {
    notes: [73.42, 110.0, 164.81, 174.61],
    cutoff: 370,
    q: 1.3,
    gain: 0.078,
  },
  // Neon cyberpunk remote dev loft — Am9
  tech_battlestation: {
    notes: [55.0, 82.41, 123.47, 130.81],
    cutoff: 740,
    q: 2.1,
    gain: 0.082,
  },
  // Chilly melancholic European studio — Ebmaj7
  euro_studio: {
    notes: [77.78, 116.54, 146.83, 196.0],
    cutoff: 460,
    q: 1.2,
    gain: 0.08,
  },
  // Studious 3AM CSS academy — Gm11
  css_fortress: {
    notes: [49.0, 73.42, 87.31, 130.81],
    cutoff: 350,
    q: 1.0,
    gain: 0.075,
  },
  // Regal triumphant commissioner office — Cmaj9
  commissioner_office: {
    notes: [65.41, 98.0, 146.83, 164.81],
    cutoff: 680,
    q: 1.15,
    gain: 0.09,
  },
  // Ambitious electric startup loft — Em9
  startup_loft: {
    notes: [82.41, 123.47, 185.0, 196.0],
    cutoff: 760,
    q: 1.8,
    gain: 0.085,
  },
};

const PERSONA_PROFILES: Record<VoicePersona, PersonaVoiceProfile> = {
  narrator: {
    rate: 1.02,
    pitch: 0.94,
    volume: 1.0,
    preferredNames: [
      'Microsoft Prabhat Online',
      'Microsoft Ravi',
      'Prabhat',
      'Ravi',
      'Rishi',
      'Google English (India)',
      'en-IN',
      'en-PK',
      'Microsoft Neerja Online',
      'Neerja',
      'Heera',
      'Veena',
      'Microsoft Ryan Online',
      'Google UK English Male',
      'Daniel',
    ],
  },
  parent: {
    rate: 1.12,
    pitch: 1.12,
    volume: 1.0,
    preferredNames: [
      'Microsoft Neerja Online',
      'Microsoft Heera',
      'Neerja',
      'Heera',
      'Veena',
      'Google English (India)',
      'Microsoft Swara Online',
      'Prabhat',
      'Ravi',
      'Rishi',
      'Microsoft Sonia Online',
      'Google UK English Female',
    ],
  },
  future_you: {
    rate: 0.96,
    pitch: 0.9,
    volume: 0.98,
    preferredNames: [
      'Microsoft Prabhat Online',
      'Rishi',
      'Microsoft Ravi',
      'Prabhat',
      'Ravi',
      'Microsoft Neerja Online',
      'Veena',
      'Microsoft Andrew Online',
      'Daniel',
      'Google US English',
    ],
  },
  system: {
    rate: 1.06,
    pitch: 1.02,
    volume: 0.95,
    preferredNames: [
      'Microsoft Neerja Online',
      'Microsoft Prabhat Online',
      'Microsoft Heera',
      'Veena',
      'Microsoft Aria Online',
      'Google US English',
      'Samantha',
    ],
  },
};

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function getAudioContextConstructor(): typeof AudioContext | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    AudioContext?: typeof AudioContext;
    webkitAudioContext?: typeof AudioContext;
  };
  return win.AudioContext ?? win.webkitAudioContext ?? null;
}

/**
 * Create a seamless looping noise AudioBuffer (pink/brown blend) with a smooth
 * edge crossfade so looped beds never click at the loop boundary.
 */
function createSeamlessNoiseBuffer(
  ctx: AudioContext,
  durationSec: number,
  color: 'pink' | 'brown' | 'white',
  seedOffset = 1
): AudioBuffer {
  const length = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);

  // Simple deterministic-ish PRNG (Mulberry32) so buffers sound rich & decorrelated
  let seed = (0x9e3779b9 ^ (seedOffset * 2654435761)) >>> 0;
  const nextRand = (): number => {
    seed = (seed + 0x6d2b79f5) >>> 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return (((t ^ (t >>> 14)) >>> 0) / 4294967296) * 2 - 1;
  };

  if (color === 'white') {
    for (let i = 0; i < length; i++) {
      data[i] = nextRand() * 0.7;
    }
  } else if (color === 'brown') {
    let lastOut = 0;
    for (let i = 0; i < length; i++) {
      const white = nextRand();
      lastOut = (lastOut + 0.025 * white) / 1.025;
      data[i] = clamp(lastOut * 3.4, -0.95, 0.95);
    }
  } else {
    // Paul Kellet's refined pink-noise filter
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;
    for (let i = 0; i < length; i++) {
      const white = nextRand();
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.969 * b2 + white * 0.153852;
      b3 = 0.8665 * b3 + white * 0.3104856;
      b4 = 0.55 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.016898;
      const sample = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.12;
      b6 = white * 0.115926;
      data[i] = clamp(sample, -0.95, 0.95);
    }
  }

  // Smoothly crossfade the last 2% into the first 2% for seamless looping
  const fadeSamples = Math.min(Math.floor(length * 0.02), 2048);
  for (let i = 0; i < fadeSamples; i++) {
    const t = i / fadeSamples;
    const endIdx = length - fadeSamples + i;
    data[endIdx] = data[endIdx] * (1 - t) + data[i] * t;
  }

  return buffer;
}

function createWarmSaturationCurve(drive = 2.4): Float32Array<ArrayBuffer> {
  const samples = 1024;
  const curve = new Float32Array(new ArrayBuffer(samples * 4));
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / samples - 1;
    curve[i] = Math.tanh(x * drive);
  }
  return curve;
}

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private analyser: AnalyserNode | null = null;
  private analyserBins: Uint8Array<ArrayBuffer> | null = null;

  // Buses
  private ambientGain: GainNode | null = null;
  private ambientDuckGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private cueGain: GainNode | null = null;

  // Reusable DSP assets
  private warmCurve: Float32Array<ArrayBuffer> | null = null;
  private shortWhiteNoiseBuffer: AudioBuffer | null = null;
  private shortPinkNoiseBuffer: AudioBuffer | null = null;

  // Persistent ambient graph nodes
  private ambienceInitialized = false;
  private padOscs: OscillatorNode[] = [];
  private padFilter: BiquadFilterNode | null = null;
  private padGain: GainNode | null = null;

  // Ceiling fan & overclock turbine nodes
  private fanFilter: BiquadFilterNode | null = null;
  private fanLfo: OscillatorNode | null = null;
  private fanLfoDepth: GainNode | null = null;
  private fanGain: GainNode | null = null;
  private turbineOsc1: OscillatorNode | null = null;
  private turbineOsc2: OscillatorNode | null = null;
  private turbineFilter: BiquadFilterNode | null = null;
  private turbineGain: GainNode | null = null;
  private rattleLfo: OscillatorNode | null = null;
  private rattleGain: GainNode | null = null;

  // Weather bed nodes (monsoon rain + snowy wind)
  private rainGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private windGain: GainNode | null = null;
  private thunderTimer: ReturnType<typeof setTimeout> | null = null;

  // UPS inverter 50Hz hum nodes
  private upsGain: GainNode | null = null;

  // State flags
  private soundEnabled = true;
  private voiceEnabled = true;
  private unlocked = false;
  private currentAmbience: AmbienceState = {
    weather: 'dusk',
    roomTheme: 'pak_student',
    fanSpeed: 3,
    isLoadShedding: false,
  };

  // Speech synthesis & Studio Pakistani Urdu Neural Clip state
  private voices: SpeechSynthesisVoice[] = [];
  private manualVoiceIndex = -1; // -1 = Studio Urdu Neural (ur-PK Asad & Uzma)
  private urduNeuralEnabled = true;
  private urduBufferCache: Map<string, AudioBuffer> = new Map();
  private activeVoiceSource: AudioBufferSourceNode | null = null;
  private activeVoiceHtmlAudio: HTMLAudioElement | null = null;
  private roastClipCursor = 0;
  private speechToken = 0;
  private subtitleCounter = 0;
  private speakingActive = false;
  private activePersona: VoicePersona = 'narrator';
  private speechStartTime = 0;
  private speechBurstEnergy = 0;
  private lastBoundaryTime = 0;
  private smoothedLevel = 0;
  private activeSubtitleCallback: SubtitleCallback | null = null;
  private speechDelayTimer: ReturnType<typeof setTimeout> | null = null;
  private speechKeepAliveTimer: ReturnType<typeof setInterval> | null = null;
  private speechFallbackTimer: ReturnType<typeof setTimeout> | null = null;
  private mutedSubtitleTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    this.initVoiceListeners();
  }

  private initVoiceListeners(): void {
    try {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      this.refreshVoices();
      const synth = window.speechSynthesis;
      if (typeof synth.addEventListener === 'function') {
        synth.addEventListener('voiceschanged', () => this.refreshVoices());
      } else {
        synth.onvoiceschanged = () => this.refreshVoices();
      }
    } catch {
      // Ignore browsers with restricted speechSynthesis
    }
  }

  private refreshVoices(): void {
    try {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      const list = window.speechSynthesis.getVoices();
      if (list && list.length > 0) {
        this.voices = list;
      }
    } catch {
      // Ignore
    }
  }

  /**
   * Must be called on the first user gesture (click / pointerdown / keydown)
   * to cleanly satisfy browser autoplay policies. Safe to call repeatedly.
   */
  public unlock(): void {
    try {
      if (!this.ctx) {
        const AudioCtx = getAudioContextConstructor();
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
        this.initMasterGraph();
      }

      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {
          // Will retry on next gesture
        });
      }

      if (!this.ambienceInitialized && this.ctx) {
        this.initAmbienceGraph();
        this.applyAmbienceTargets(0.8);
      }

      this.refreshVoices();
      this.unlocked = true;
    } catch {
      // Never throw on restricted audio environments
    }
  }

  public isUnlocked(): boolean {
    return this.unlocked && this.ctx !== null && this.ctx.state === 'running';
  }

  public isSoundEnabled(): boolean {
    return this.soundEnabled;
  }

  public isVoiceEnabled(): boolean {
    return this.voiceEnabled;
  }

  public getActivePersona(): VoicePersona {
    return this.activePersona;
  }

  private initMasterGraph(): void {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    this.masterGain = ctx.createGain();
    this.masterGain.gain.setValueAtTime(this.soundEnabled ? 0.86 : 0.0, now);

    this.compressor = ctx.createDynamicsCompressor();
    this.compressor.threshold.setValueAtTime(-14, now);
    this.compressor.knee.setValueAtTime(18, now);
    this.compressor.ratio.setValueAtTime(4, now);
    this.compressor.attack.setValueAtTime(0.005, now);
    this.compressor.release.setValueAtTime(0.18, now);

    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 256;
    this.analyser.smoothingTimeConstant = 0.78;
    this.analyserBins = new Uint8Array(new ArrayBuffer(this.analyser.frequencyBinCount));

    this.ambientGain = ctx.createGain();
    this.ambientGain.gain.setValueAtTime(1.0, now);

    this.ambientDuckGain = ctx.createGain();
    this.ambientDuckGain.gain.setValueAtTime(this.speakingActive ? 0.35 : 1.0, now);

    this.sfxGain = ctx.createGain();
    this.sfxGain.gain.setValueAtTime(0.95, now);

    this.cueGain = ctx.createGain();
    this.cueGain.gain.setValueAtTime(0.7, now);

    // Wire topology
    this.ambientGain.connect(this.ambientDuckGain);
    this.ambientDuckGain.connect(this.masterGain);
    this.sfxGain.connect(this.masterGain);
    this.cueGain.connect(this.masterGain);

    this.masterGain.connect(this.compressor);
    this.compressor.connect(this.analyser);
    this.analyser.connect(ctx.destination);

    // Pre-allocate shared buffers & saturation curve
    this.warmCurve = createWarmSaturationCurve(2.6);
    this.shortWhiteNoiseBuffer = createSeamlessNoiseBuffer(ctx, 1.5, 'white', 17);
    this.shortPinkNoiseBuffer = createSeamlessNoiseBuffer(ctx, 2.5, 'pink', 31);
  }

  private initAmbienceGraph(): void {
    if (!this.ctx || !this.ambientGain || this.ambienceInitialized) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    // ------------------------------------------------------------------
    // 1. Warm Lo-Fi Harmonic Drone Pad (4 detuned voices + breathing LPF)
    // ------------------------------------------------------------------
    const preset = THEME_PAD_PRESETS[this.currentAmbience.roomTheme];
    this.padFilter = ctx.createBiquadFilter();
    this.padFilter.type = 'lowpass';
    this.padFilter.frequency.setValueAtTime(preset.cutoff, now);
    this.padFilter.Q.setValueAtTime(preset.q, now);

    // Subtle slow breathing LFO on pad cutoff
    const padLfo = ctx.createOscillator();
    padLfo.type = 'sine';
    padLfo.frequency.setValueAtTime(0.08, now);
    const padLfoDepth = ctx.createGain();
    padLfoDepth.gain.setValueAtTime(135, now);
    padLfo.connect(padLfoDepth);
    padLfoDepth.connect(this.padFilter.frequency);
    padLfo.start(now);

    this.padGain = ctx.createGain();
    this.padGain.gain.setValueAtTime(0.0001, now);
    this.padFilter.connect(this.padGain);
    this.padGain.connect(this.ambientGain);

    const detunes = [-6, 5, -4, 7];
    const types: OscillatorType[] = ['sine', 'triangle', 'triangle', 'triangle'];
    const voiceWeights = [0.38, 0.25, 0.2, 0.17];

    this.padOscs = preset.notes.map((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = types[idx];
      osc.frequency.setValueAtTime(freq, now);
      osc.detune.setValueAtTime(detunes[idx], now);

      const vGain = ctx.createGain();
      vGain.gain.setValueAtTime(voiceWeights[idx], now);
      osc.connect(vGain);
      vGain.connect(this.padFilter!);
      osc.start(now);
      return osc;
    });

    // ------------------------------------------------------------------
    // 2. Pakistani Ceiling Fan Rhythmic Whirr + Overclock Jet Turbine
    // ------------------------------------------------------------------
    const fanBuffer = createSeamlessNoiseBuffer(ctx, 4.0, 'brown', 7);
    const fanNoise = ctx.createBufferSource();
    fanNoise.buffer = fanBuffer;
    fanNoise.loop = true;

    this.fanFilter = ctx.createBiquadFilter();
    this.fanFilter.type = 'bandpass';
    this.fanFilter.frequency.setValueAtTime(190, now);
    this.fanFilter.Q.setValueAtTime(1.8, now);

    // Amplitude-modulated chopper for blade pass "whup-whup-whup"
    const fanChopGain = ctx.createGain();
    fanChopGain.gain.setValueAtTime(0.72, now);

    this.fanLfo = ctx.createOscillator();
    this.fanLfo.type = 'sine';
    this.fanLfo.frequency.setValueAtTime(3.6, now);

    this.fanLfoDepth = ctx.createGain();
    this.fanLfoDepth.gain.setValueAtTime(0.28, now);
    this.fanLfo.connect(this.fanLfoDepth);
    this.fanLfoDepth.connect(fanChopGain.gain);
    this.fanLfo.start(now);

    this.fanGain = ctx.createGain();
    this.fanGain.gain.setValueAtTime(0.0, now);

    fanNoise.connect(this.fanFilter);
    this.fanFilter.connect(fanChopGain);
    fanChopGain.connect(this.fanGain);
    this.fanGain.connect(this.ambientGain);
    fanNoise.start(now);

    // Overclock Jet Turbine Layer (silent unless fanSpeed === 99)
    this.turbineFilter = ctx.createBiquadFilter();
    this.turbineFilter.type = 'bandpass';
    this.turbineFilter.frequency.setValueAtTime(640, now);
    this.turbineFilter.Q.setValueAtTime(4.5, now);

    this.turbineGain = ctx.createGain();
    this.turbineGain.gain.setValueAtTime(0.0, now);

    this.turbineOsc1 = ctx.createOscillator();
    this.turbineOsc1.type = 'sawtooth';
    this.turbineOsc1.frequency.setValueAtTime(410, now);

    this.turbineOsc2 = ctx.createOscillator();
    this.turbineOsc2.type = 'triangle';
    this.turbineOsc2.frequency.setValueAtTime(826, now);

    this.turbineOsc1.connect(this.turbineFilter);
    this.turbineOsc2.connect(this.turbineFilter);
    this.turbineFilter.connect(this.turbineGain);
    this.turbineGain.connect(this.ambientGain);
    this.turbineOsc1.start(now);
    this.turbineOsc2.start(now);

    // Metallic ceiling-rod rattle for overclock mode
    const rattleSource = ctx.createBufferSource();
    rattleSource.buffer = this.shortPinkNoiseBuffer ?? fanBuffer;
    rattleSource.loop = true;

    const rattleHPF = ctx.createBiquadFilter();
    rattleHPF.type = 'bandpass';
    rattleHPF.frequency.setValueAtTime(2400, now);
    rattleHPF.Q.setValueAtTime(5.0, now);

    const rattleChop = ctx.createGain();
    rattleChop.gain.setValueAtTime(0.5, now);

    this.rattleLfo = ctx.createOscillator();
    this.rattleLfo.type = 'square';
    this.rattleLfo.frequency.setValueAtTime(17.5, now);
    const rattleLfoDepth = ctx.createGain();
    rattleLfoDepth.gain.setValueAtTime(0.45, now);
    this.rattleLfo.connect(rattleLfoDepth);
    rattleLfoDepth.connect(rattleChop.gain);
    this.rattleLfo.start(now);

    this.rattleGain = ctx.createGain();
    this.rattleGain.gain.setValueAtTime(0.0, now);

    rattleSource.connect(rattleHPF);
    rattleHPF.connect(rattleChop);
    rattleChop.connect(this.rattleGain);
    this.rattleGain.connect(this.ambientGain);
    rattleSource.start(now);

    // ------------------------------------------------------------------
    // 3. Weather Bed: Monsoon Rain + Howling Snowy Wind
    // ------------------------------------------------------------------
    const weatherBuffer = createSeamlessNoiseBuffer(ctx, 5.0, 'pink', 97);

    // Monsoon rain branch
    const rainSource = ctx.createBufferSource();
    rainSource.buffer = weatherBuffer;
    rainSource.loop = true;

    const rainBand = ctx.createBiquadFilter();
    rainBand.type = 'bandpass';
    rainBand.frequency.setValueAtTime(1650, now);
    rainBand.Q.setValueAtTime(0.55, now);

    const rainTone = ctx.createBiquadFilter();
    rainTone.type = 'lowpass';
    rainTone.frequency.setValueAtTime(4200, now);

    this.rainGain = ctx.createGain();
    this.rainGain.gain.setValueAtTime(0.0, now);

    rainSource.connect(rainBand);
    rainBand.connect(rainTone);
    rainTone.connect(this.rainGain);
    this.rainGain.connect(this.ambientGain);
    rainSource.start(now);

    // Snow / storm wind branch
    const windSource = ctx.createBufferSource();
    windSource.buffer = weatherBuffer;
    windSource.loop = true;

    this.windFilter = ctx.createBiquadFilter();
    this.windFilter.type = 'bandpass';
    this.windFilter.frequency.setValueAtTime(340, now);
    this.windFilter.Q.setValueAtTime(3.0, now);

    const windLfo = ctx.createOscillator();
    windLfo.type = 'sine';
    windLfo.frequency.setValueAtTime(0.14, now);
    const windLfoDepth = ctx.createGain();
    windLfoDepth.gain.setValueAtTime(140, now);
    windLfo.connect(windLfoDepth);
    windLfoDepth.connect(this.windFilter.frequency);
    windLfo.start(now);

    this.windGain = ctx.createGain();
    this.windGain.gain.setValueAtTime(0.0, now);

    windSource.connect(this.windFilter);
    this.windFilter.connect(this.windGain);
    this.windGain.connect(this.ambientGain);
    windSource.start(now);

    // ------------------------------------------------------------------
    // 4. UPS Inverter 50Hz Electronic Hum (Load-Shedding Signature!)
    // ------------------------------------------------------------------
    const upsFilter = ctx.createBiquadFilter();
    upsFilter.type = 'lowpass';
    upsFilter.frequency.setValueAtTime(290, now);
    upsFilter.Q.setValueAtTime(1.5, now);

    this.upsGain = ctx.createGain();
    this.upsGain.gain.setValueAtTime(0.0, now);

    const ups50 = ctx.createOscillator();
    ups50.type = 'sawtooth';
    ups50.frequency.setValueAtTime(50, now);
    const ups50Gain = ctx.createGain();
    ups50Gain.gain.setValueAtTime(0.55, now);

    const ups100 = ctx.createOscillator();
    ups100.type = 'triangle';
    ups100.frequency.setValueAtTime(100, now);
    const ups100Gain = ctx.createGain();
    ups100Gain.gain.setValueAtTime(0.32, now);

    const ups150 = ctx.createOscillator();
    ups150.type = 'sine';
    ups150.frequency.setValueAtTime(150, now);
    const ups150Gain = ctx.createGain();
    ups150Gain.gain.setValueAtTime(0.18, now);

    ups50.connect(ups50Gain);
    ups100.connect(ups100Gain);
    ups150.connect(ups150Gain);
    ups50Gain.connect(upsFilter);
    ups100Gain.connect(upsFilter);
    ups150Gain.connect(upsFilter);
    upsFilter.connect(this.upsGain);
    this.upsGain.connect(this.ambientGain);

    ups50.start(now);
    ups100.start(now);
    ups150.start(now);

    this.ambienceInitialized = true;
  }

  /**
   * Dynamically morphs the procedural ambient beds (lo-fi drone chord, ceiling fan,
   * monsoon rain / snowy wind, distant thunder, and UPS 50Hz inverter hum).
   */
  public setAmbience(
    weather: WeatherMode,
    roomTheme: RoomTheme,
    fanSpeed: number,
    isLoadShedding: boolean
  ): void {
    this.currentAmbience = { weather, roomTheme, fanSpeed, isLoadShedding };
    this.scheduleMonsoonThunder();

    if (!this.ctx || !this.ambienceInitialized) return;
    this.applyAmbienceTargets(0.55);
  }

  private applyAmbienceTargets(timeConstant = 0.55): void {
    if (!this.ctx || !this.ambienceInitialized) return;
    try {
      const now = this.ctx.currentTime;
      const { weather, roomTheme, fanSpeed, isLoadShedding } = this.currentAmbience;
      const preset = THEME_PAD_PRESETS[roomTheme] ?? THEME_PAD_PRESETS.pak_student;

      // 1. Harmonic pad chord glide + filter mood
      this.padOscs.forEach((osc, i) => {
        const targetFreq = preset.notes[i] ?? preset.notes[0];
        osc.frequency.setTargetAtTime(targetFreq, now, timeConstant * 1.1);
      });

      let targetCutoff = preset.cutoff;
      let targetPadGain = preset.gain;
      if (weather === 'golden') {
        targetCutoff += 180;
        targetPadGain *= 1.12;
      } else if (weather === 'monsoon') {
        targetCutoff -= 90;
      } else if (weather === 'blackout' || isLoadShedding) {
        targetCutoff = Math.max(220, targetCutoff * 0.58);
        targetPadGain *= 0.45;
      }

      this.padFilter?.frequency.setTargetAtTime(targetCutoff, now, timeConstant);
      this.padFilter?.Q.setTargetAtTime(preset.q, now, timeConstant);
      this.padGain?.gain.setTargetAtTime(targetPadGain, now, timeConstant);

      // 2. Ceiling Fan & Overclock Jet Turbine
      const isOverclock = fanSpeed >= 99 || fanSpeed >= 50;
      if (fanSpeed <= 0) {
        this.fanGain?.gain.setTargetAtTime(0.0, now, 0.25);
        this.turbineGain?.gain.setTargetAtTime(0.0, now, 0.25);
        this.rattleGain?.gain.setTargetAtTime(0.0, now, 0.2);
      } else if (isOverclock) {
        // INSANE JET-TURBINE OVERCLOCK MODE!
        this.fanLfo?.frequency.setTargetAtTime(14.5, now, 0.3);
        this.fanLfoDepth?.gain.setTargetAtTime(0.42, now, 0.3);
        this.fanFilter?.frequency.setTargetAtTime(620, now, 0.35);
        this.fanFilter?.Q.setTargetAtTime(3.2, now, 0.35);
        this.fanGain?.gain.setTargetAtTime(0.21, now, 0.35);

        this.turbineOsc1?.frequency.setTargetAtTime(465, now, 0.4);
        this.turbineOsc2?.frequency.setTargetAtTime(938, now, 0.4);
        this.turbineFilter?.frequency.setTargetAtTime(780, now, 0.4);
        this.turbineGain?.gain.setTargetAtTime(0.055, now, 0.4);
        this.rattleGain?.gain.setTargetAtTime(0.072, now, 0.35);
      } else {
        const norm = clamp(fanSpeed / 5, 0.15, 1.0);
        // On UPS during load-shedding, Pakistani ceiling fans slow down slightly
        const upsDrag = isLoadShedding ? 0.72 : 1.0;
        const lfoHz = (1.6 + norm * 4.2) * upsDrag;
        const filterHz = 115 + norm * 175;
        const filterQ = 1.2 + norm * 1.4;
        const targetFanGain = 0.024 + norm * 0.062;

        this.fanLfo?.frequency.setTargetAtTime(lfoHz, now, 0.35);
        this.fanLfoDepth?.gain.setTargetAtTime(0.26 + norm * 0.1, now, 0.35);
        this.fanFilter?.frequency.setTargetAtTime(filterHz, now, 0.35);
        this.fanFilter?.Q.setTargetAtTime(filterQ, now, 0.35);
        this.fanGain?.gain.setTargetAtTime(targetFanGain, now, 0.35);

        this.turbineGain?.gain.setTargetAtTime(0.0, now, 0.28);
        this.rattleGain?.gain.setTargetAtTime(0.0, now, 0.22);
      }

      // 3. Weather Bed (Monsoon rain / European snow wind)
      if (weather === 'monsoon') {
        this.rainGain?.gain.setTargetAtTime(0.115, now, 0.7);
        this.windFilter?.frequency.setTargetAtTime(290, now, 0.6);
        this.windFilter?.Q.setTargetAtTime(2.0, now, 0.6);
        this.windGain?.gain.setTargetAtTime(0.036, now, 0.7);
      } else if (weather === 'snow') {
        this.rainGain?.gain.setTargetAtTime(0.0, now, 0.6);
        this.windFilter?.frequency.setTargetAtTime(420, now, 0.6);
        this.windFilter?.Q.setTargetAtTime(4.2, now, 0.6);
        this.windGain?.gain.setTargetAtTime(0.092, now, 0.7);
      } else {
        this.rainGain?.gain.setTargetAtTime(0.0, now, 0.6);
        const subtleBreeze = weather === 'dusk' || weather === 'night' ? 0.008 : 0.0;
        this.windGain?.gain.setTargetAtTime(subtleBreeze, now, 0.6);
      }

      // 4. UPS Inverter 50Hz Hum
      const upsLevel = isLoadShedding || weather === 'blackout' ? 0.056 : 0.0;
      this.upsGain?.gain.setTargetAtTime(upsLevel, now, 0.2);
    } catch {
      // Ignore Web Audio transition errors
    }
  }

  private scheduleMonsoonThunder(): void {
    if (this.thunderTimer) {
      clearTimeout(this.thunderTimer);
      this.thunderTimer = null;
    }

    if (this.currentAmbience.weather !== 'monsoon' || !this.soundEnabled) return;

    const delayMs = 9000 + Math.random() * 10000;
    this.thunderTimer = setTimeout(() => {
      if (
        this.currentAmbience.weather === 'monsoon' &&
        this.soundEnabled &&
        this.ctx &&
        this.ctx.state === 'running'
      ) {
        this.playThunder(0.58);
      }
      this.scheduleMonsoonThunder();
    }, delayMs);
  }

  // ====================================================================
  // AUDIO DUCKING
  // ====================================================================

  private setDucking(ducked: boolean): void {
    try {
      if (!this.ctx || !this.ambientDuckGain) return;
      const now = this.ctx.currentTime;
      const target = ducked ? 0.35 : 1.0;
      const tc = ducked ? 0.14 : 0.28;
      this.ambientDuckGain.gain.setTargetAtTime(target, now, tc);
    } catch {
      // Ignore
    }
  }

  // ====================================================================
  // MULTI-PERSONA VOICE SYNTHESIS (Web Speech API + Companion Web Audio)
  // ====================================================================

  private getDesiRankedVoices(): SpeechSynthesisVoice[] {
    if (this.voices.length === 0) {
      this.refreshVoices();
    }
    const pool = this.voices.filter((v) => {
      const lang = v.lang.toLowerCase();
      return (
        lang.startsWith('en') ||
        lang.startsWith('ur') ||
        lang.startsWith('hi')
      );
    });
    const list = pool.length > 0 ? [...pool] : [...this.voices];
    return list.sort((a, b) => this.scoreDesiVoice(b, 'narrator') - this.scoreDesiVoice(a, 'narrator'));
  }

  private scoreDesiVoice(v: SpeechSynthesisVoice, persona: VoicePersona): number {
    let score = 0;
    const name = v.name.toLowerCase();
    const lang = v.lang.toLowerCase();

    // Strongest boost for authentic South Asian / Desi English accents
    if (lang === 'en-pk' || lang.startsWith('en-pk')) score += 160;
    if (lang === 'en-in' || lang.startsWith('en-in')) score += 145;
    if (
      name.includes('prabhat') ||
      name.includes('neerja') ||
      name.includes('ravi') ||
      name.includes('heera') ||
      name.includes('rishi') ||
      name.includes('veena') ||
      name.includes('india') ||
      name.includes('pakistan')
    ) {
      score += 120;
    }

    // Neural / Online voices sound dramatically more expressive & human
    if (name.includes('natural') || name.includes('neural') || name.includes('online')) {
      score += 55;
    }
    if (name.includes('google')) score += 32;
    if (name.includes('microsoft')) score += 26;

    // Persona gender/tone preference among Desi voices
    const isFemale =
      name.includes('neerja') ||
      name.includes('heera') ||
      name.includes('veena') ||
      name.includes('swara') ||
      name.includes('sonia') ||
      name.includes('aria') ||
      name.includes('female');
    const isMale =
      name.includes('prabhat') ||
      name.includes('ravi') ||
      name.includes('rishi') ||
      name.includes('madhur') ||
      name.includes('asad') ||
      name.includes('ryan') ||
      name.includes('guy') ||
      name.includes('daniel') ||
      name.includes('male');

    if (persona === 'parent' && isFemale) score += 24;
    if ((persona === 'narrator' || persona === 'future_you') && isMale) score += 24;

    // Avoid pure non-English scripts for English/Roman-Urdu lines unless nothing else exists
    if (lang.startsWith('ur') || lang.startsWith('hi')) {
      score -= 80;
    }

    return score;
  }

  public getActiveVoiceName(): string {
    if (this.urduNeuralEnabled && this.manualVoiceIndex === -1) {
      return 'Urdu Neural (Asad & Uzma)';
    }
    const v = this.selectVoiceForPersona('narrator');
    if (!v) return 'Urdu Neural (Asad & Uzma)';
    return v.name
      .replace(/Microsoft\s+/i, '')
      .replace(/\s+Online\s*\(Natural\)/i, '')
      .replace(/\s*-\s*English\s*\(([^)]+)\)/i, ' ($1)')
      .trim();
  }

  public cycleVoiceOverride(): string {
    const ranked = this.getDesiRankedVoices();
    if (this.urduNeuralEnabled && this.manualVoiceIndex === -1) {
      if (ranked.length === 0) return 'Urdu Neural (Asad & Uzma)';
      this.urduNeuralEnabled = false;
      this.manualVoiceIndex = 0;
      return this.getActiveVoiceName();
    }
    if (ranked.length === 0 || this.manualVoiceIndex >= ranked.length - 1) {
      this.urduNeuralEnabled = true;
      this.manualVoiceIndex = -1;
      return 'Urdu Neural (Asad & Uzma)';
    }
    this.manualVoiceIndex += 1;
    return this.getActiveVoiceName();
  }

  private resolveUrduClipId(cleanText: string, persona: VoicePersona): string | null {
    const t = cleanText.toLowerCase();

    // Welcome
    if (t.includes('pak fan chal raha hai') || t.includes('welcome to age eighteen')) {
      return 'welcome';
    }

    // Chaos events
    if (t.includes('light chali gayi') || t.includes('wapda strikes') || t.includes('k-electric')) {
      return 'chaos_loadShedding';
    }
    if (t.includes('light aa gayi') || t.includes('bijli wapis')) {
      return 'chaos_powerRestored';
    }
    if (t.includes('ninety-nine') || t.includes('helicopter') || t.includes('regulator torr')) {
      return 'chaos_fanOverclock';
    }
    if (t.includes('doodh patti') || t.includes('kadak') || t.includes('isi chai ke cup') || t.includes('tez patti')) {
      return 'chaos_chaiSip';
    }
    if (t.includes('parallel') || t.includes('do parallel zindagiyan')) {
      return 'chaos_parallelMode';
    }
    if (t.includes('age twenty-eight') || t.includes('twenty thirty-six') || t.includes('das saal pooray')) {
      return 'chaos_endingUnlock';
    }

    // Artifact Hover Whispers
    if (t.includes('shaadi rishtay line mein') || t.includes('neend aur jawani')) {
      return 'hover_mbbs';
    }
    if (t.includes('fix their wi-fi') || t.includes('coding aur dollaron')) {
      return 'hover_cs_remote';
    }
    if (t.includes('europe ka khwaab') || t.includes('germany free scholarship')) {
      return 'hover_abroad';
    }
    if (t.includes('css officer ban') || t.includes('full underground')) {
      return 'hover_css';
    }
    if (t.includes('mark zuckerberg of gulberg') || t.includes('seedha router pe')) {
      return 'hover_startup';
    }

    // Roasts (Uzma & Asad Pakistani Urdu roasts!)
    if (
      t.includes('bilal') ||
      t.includes('dawat') ||
      t.includes('phuppo ne') ||
      t.includes('panadol') ||
      t.includes('kanal ka plot') ||
      t.includes('anda paratha') ||
      t.includes('chaudah million') ||
      t.includes('rishta aunty') ||
      t.includes('dark circles') ||
      t.includes('lambi saans') ||
      t.includes('toblerone') ||
      t.includes('printer theek')
    ) {
      const idx = this.roastClipCursor % 8;
      this.roastClipCursor += 1;
      return `roast_${idx}`;
    }

    // Path Intros & Milestones
    if (t.includes('mbbs') || t.includes('doctor') || t.includes('ward') || t.includes('house job') || t.includes('usmle') || t.includes('stethoscope')) {
      return t.includes('age') || t.includes('ward') || t.includes('house') || t.includes('usmle')
        ? 'mile_mbbs'
        : 'intro_mbbs';
    }
    if (t.includes('leetcode') || t.includes('upwork') || t.includes('remote') || t.includes('dollar') || t.includes('coding') || t.includes('fast') || t.includes('gpu') || t.includes('dev')) {
      return t.includes('client') || t.includes('ai') || t.includes('senior') || t.includes('burnout')
        ? 'mile_cs_remote'
        : 'intro_cs_remote';
    }
    if (t.includes('visa') || t.includes('passport') || t.includes('europe') || t.includes('germany') || t.includes('uk') || t.includes('snow') || t.includes('delivery')) {
      return t.includes('snow') || t.includes('delivery') || t.includes('lonely') || t.includes('ammi')
        ? 'mile_abroad'
        : 'intro_abroad';
    }
    if (t.includes('css') || t.includes('dawn') || t.includes('commissioner') || t.includes('fountain pen') || t.includes('bureaucracy')) {
      return t.includes('attempt') || t.includes('result') || t.includes('commissioner')
        ? 'mile_css'
        : 'intro_css';
    }
    if (t.includes('startup') || t.includes('founder') || t.includes('pitch') || t.includes('unicorn') || t.includes('mrr') || t.includes('runway') || t.includes('gulberg')) {
      return t.includes('runway') || t.includes('investor') || t.includes('users') || t.includes('seed')
        ? 'mile_startup'
        : 'intro_startup';
    }

    // Fallback: if persona is parent (e.g. dilemma reaction), play a witty Pakistani Urdu parent clip
    if (persona === 'parent') {
      const idx = this.roastClipCursor % 8;
      this.roastClipCursor += 1;
      return `roast_${idx}`;
    }

    return null;
  }

  private async playUrduClip(clipId: string, token: number): Promise<boolean> {
    const url = `/audio/urdu/${clipId}.mp3`;
    try {
      // Preferred path: decode into Web Audio so live FFT spectrum & ambient ducking work at studio quality
      if (this.ctx && this.masterGain) {
        if (this.ctx.state === 'suspended') {
          await this.ctx.resume().catch(() => undefined);
        }
        if (this.speechToken !== token) return false;

        let buffer = this.urduBufferCache.get(clipId);
        if (!buffer) {
          const resp = await fetch(url);
          if (!resp.ok) return false;
          const arr = await resp.arrayBuffer();
          if (this.speechToken !== token) return false;
          buffer = await this.ctx.decodeAudioData(arr);
          this.urduBufferCache.set(clipId, buffer);
        }

        if (this.speechToken !== token) return false;

        const source = this.ctx.createBufferSource();
        source.buffer = buffer;

        const voiceGain = this.ctx.createGain();
        voiceGain.gain.setValueAtTime(1.18, this.ctx.currentTime);

        source.connect(voiceGain);
        voiceGain.connect(this.masterGain);

        this.activeVoiceSource = source;
        this.speakingActive = true;
        this.speechStartTime = performance.now();
        this.speechBurstEnergy = 1.0;
        this.setDucking(true);

        source.onended = () => {
          if (this.activeVoiceSource === source) {
            this.activeVoiceSource = null;
          }
          if (this.speechToken !== token) return;
          this.speakingActive = false;
          this.speechBurstEnergy = 0;
          this.clearSpeechTimers();
          this.setDucking(false);
          this.clearSubtitleForToken(token);
        };

        source.start(0);
        return true;
      }

      // Lightweight HTMLAudio fallback if AudioContext is unavailable
      const audio = new Audio(url);
      audio.volume = 1.0;
      this.activeVoiceHtmlAudio = audio;
      this.speakingActive = true;
      this.speechStartTime = performance.now();
      this.speechBurstEnergy = 1.0;

      audio.onended = () => {
        if (this.activeVoiceHtmlAudio === audio) {
          this.activeVoiceHtmlAudio = null;
        }
        if (this.speechToken !== token) return;
        this.speakingActive = false;
        this.speechBurstEnergy = 0;
        this.clearSubtitleForToken(token);
      };
      audio.onerror = () => {
        if (this.activeVoiceHtmlAudio === audio) {
          this.activeVoiceHtmlAudio = null;
        }
      };
      await audio.play();
      return true;
    } catch {
      return false;
    }
  }

  private selectVoiceForPersona(persona: VoicePersona): SpeechSynthesisVoice | null {
    if (this.voices.length === 0) {
      this.refreshVoices();
    }
    if (this.voices.length === 0) return null;

    if (this.manualVoiceIndex >= 0) {
      const ranked = this.getDesiRankedVoices();
      if (ranked.length > 0) {
        return ranked[this.manualVoiceIndex % ranked.length];
      }
    }

    const profile = PERSONA_PROFILES[persona];

    // 1. Direct match against Desi-first persona-preferred names or lang tags
    for (const pref of profile.preferredNames) {
      const needle = pref.toLowerCase();
      const match = this.voices.find(
        (v) => v.name.toLowerCase().includes(needle) || v.lang.toLowerCase().includes(needle)
      );
      if (match) return match;
    }

    // 2. Score all candidate voices with heavy Desi accent priority
    const englishVoices = this.voices.filter((v) => v.lang.toLowerCase().startsWith('en'));
    const pool = englishVoices.length > 0 ? englishVoices : this.voices;

    let bestVoice = pool[0];
    let bestScore = -Infinity;

    for (const v of pool) {
      const score = this.scoreDesiVoice(v, persona);
      if (score > bestScore) {
        bestScore = score;
        bestVoice = v;
      }
    }

    return bestVoice;
  }

  public speak(
    text: string,
    persona: VoicePersona = 'narrator',
    onSubtitle?: SubtitleCallback
  ): void {
    const cleanText = text.trim();
    if (!cleanText) return;

    // Cancel any previous narration cleanly
    this.cancelCurrentSpeechOnly();

    const token = ++this.speechToken;
    this.activePersona = persona;
    this.activeSubtitleCallback = onSubtitle ?? null;

    const subtitle: ActiveSubtitle = {
      id: ++this.subtitleCounter,
      persona,
      speakerLabel: SPEAKER_LABELS[persona],
      text: cleanText,
      timestamp: Date.now(),
    };

    if (onSubtitle) {
      try {
        onSubtitle(subtitle);
      } catch {
        // Ignore consumer errors
      }
    }

    const speechSupported =
      typeof window !== 'undefined' &&
      'speechSynthesis' in window &&
      typeof SpeechSynthesisUtterance !== 'undefined';

    if (!this.voiceEnabled) {
      // Keep subtitle readable briefly when muted, then clear
      if (onSubtitle) {
        const readDuration = clamp(cleanText.length * 52, 2600, 7500);
        this.mutedSubtitleTimer = setTimeout(() => {
          if (this.speechToken === token) {
            this.clearSubtitleForToken(token);
          }
        }, readDuration);
      }
      return;
    }

    // Play subtle persona-tuned Web Audio intro cue
    this.playPersonaCue(persona);

    // Engage ambient ducking & live waveform state right away
    this.speakingActive = true;
    this.speechStartTime = performance.now();
    this.speechBurstEnergy = 0.85;
    this.lastBoundaryTime = performance.now();
    this.setDucking(true);

    // Priority 1: Studio Pakistani Urdu Neural Voice Clips (ur-PK Asad & Uzma)
    const urduClipId = this.urduNeuralEnabled
      ? this.resolveUrduClipId(cleanText, persona)
      : null;

    if (urduClipId) {
      void this.playUrduClip(urduClipId, token).then((played) => {
        if (!played && this.speechToken === token) {
          if (speechSupported) {
            this.speakWithBrowserTts(cleanText, persona, token);
          } else {
            this.speakingActive = false;
            this.setDucking(false);
            this.clearSubtitleForToken(token);
          }
        }
      });
      return;
    }

    if (!speechSupported) {
      if (onSubtitle) {
        const readDuration = clamp(cleanText.length * 52, 2600, 7500);
        this.mutedSubtitleTimer = setTimeout(() => {
          if (this.speechToken === token) {
            this.clearSubtitleForToken(token);
          }
        }, readDuration);
      }
      return;
    }

    this.speakWithBrowserTts(cleanText, persona, token);
  }

  private speakWithBrowserTts(
    cleanText: string,
    persona: VoicePersona,
    token: number
  ): void {
    const startUtterance = (): void => {
      if (this.speechToken !== token) return;
      try {
        const synth = window.speechSynthesis;
        const utterance = new SpeechSynthesisUtterance(cleanText);
        const profile = PERSONA_PROFILES[persona];
        const voice = this.selectVoiceForPersona(persona);

        if (voice) {
          utterance.voice = voice;
          utterance.lang = voice.lang;
        } else {
          utterance.lang = 'en-US';
        }

        utterance.rate = profile.rate;
        utterance.pitch = profile.pitch;
        utterance.volume = profile.volume;

        utterance.onstart = () => {
          if (this.speechToken !== token) return;
          this.speakingActive = true;
          this.speechStartTime = performance.now();
          this.speechBurstEnergy = 1.0;
          this.setDucking(true);
        };

        utterance.onboundary = () => {
          if (this.speechToken !== token) return;
          this.speechBurstEnergy = 1.0;
          this.lastBoundaryTime = performance.now();
        };

        const finishSpeech = (): void => {
          if (this.speechToken !== token) return;
          this.speakingActive = false;
          this.speechBurstEnergy = 0;
          this.clearSpeechTimers();
          this.setDucking(false);
          this.clearSubtitleForToken(token);
        };

        utterance.onend = finishSpeech;
        utterance.onerror = finishSpeech;

        synth.speak(utterance);

        // Chrome bug workaround: long utterances pause after ~15s unless resumed
        this.speechKeepAliveTimer = setInterval(() => {
          if (this.speechToken !== token) {
            this.clearSpeechTimers();
            return;
          }
          try {
            if (window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
              window.speechSynthesis.resume();
            }
          } catch {
            // Ignore
          }
        }, 7500);

        // Safety fallback in case browser drops onend event
        const maxDurationMs = Math.max(5500, cleanText.length * 105 + 3200);
        this.speechFallbackTimer = setTimeout(() => {
          if (this.speechToken === token) {
            finishSpeech();
          }
        }, maxDurationMs);
      } catch {
        if (this.speechToken === token) {
          this.speakingActive = false;
          this.setDucking(false);
          this.clearSubtitleForToken(token);
        }
      }
    };

    // Tiny 32ms delay after cancel prevents Chrome from silently dropping rapid back-to-back speak() calls
    this.speechDelayTimer = setTimeout(startUtterance, 32);
  }

  public stopVoice(): void {
    const token = ++this.speechToken;
    this.cancelCurrentSpeechOnly();
    this.speakingActive = false;
    this.speechBurstEnergy = 0;
    this.setDucking(false);

    const cb = this.activeSubtitleCallback;
    this.activeSubtitleCallback = null;
    if (cb && this.speechToken === token) {
      try {
        cb(null);
      } catch {
        // Ignore
      }
    }
  }

  private cancelCurrentSpeechOnly(): void {
    this.clearSpeechTimers();
    if (this.activeVoiceSource) {
      try {
        this.activeVoiceSource.onended = null;
        this.activeVoiceSource.stop();
        this.activeVoiceSource.disconnect();
      } catch {
        // Ignore already-stopped source
      }
      this.activeVoiceSource = null;
    }
    if (this.activeVoiceHtmlAudio) {
      try {
        this.activeVoiceHtmlAudio.onended = null;
        this.activeVoiceHtmlAudio.pause();
        this.activeVoiceHtmlAudio.currentTime = 0;
      } catch {
        // Ignore
      }
      this.activeVoiceHtmlAudio = null;
    }
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
          window.speechSynthesis.cancel();
        }
      }
    } catch {
      // Ignore
    }
  }

  private clearSpeechTimers(): void {
    if (this.speechDelayTimer) {
      clearTimeout(this.speechDelayTimer);
      this.speechDelayTimer = null;
    }
    if (this.speechKeepAliveTimer) {
      clearInterval(this.speechKeepAliveTimer);
      this.speechKeepAliveTimer = null;
    }
    if (this.speechFallbackTimer) {
      clearTimeout(this.speechFallbackTimer);
      this.speechFallbackTimer = null;
    }
    if (this.mutedSubtitleTimer) {
      clearTimeout(this.mutedSubtitleTimer);
      this.mutedSubtitleTimer = null;
    }
  }

  private clearSubtitleForToken(token: number): void {
    if (this.speechToken !== token) return;
    const cb = this.activeSubtitleCallback;
    this.activeSubtitleCallback = null;
    if (cb) {
      try {
        cb(null);
      } catch {
        // Ignore
      }
    }
  }

  private playPersonaCue(persona: VoicePersona): void {
    if (!this.soundEnabled || !this.ctx || !this.cueGain || this.ctx.state !== 'running') return;
    try {
      const ctx = this.ctx;
      const now = ctx.currentTime;

      if (persona === 'narrator') {
        // Subtle cinematic low resonant chime (D3 + A3)
        [146.83, 220.0, 440.0].forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          osc.type = idx === 0 ? 'sine' : 'triangle';
          osc.frequency.setValueAtTime(freq, now);

          const gain = ctx.createGain();
          const peak = idx === 0 ? 0.14 : idx === 1 ? 0.08 : 0.035;
          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.linearRampToValueAtTime(peak, now + 0.04);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.95);

          osc.connect(gain);
          gain.connect(this.cueGain!);
          osc.start(now);
          osc.stop(now + 1.0);
        });
      } else if (persona === 'parent') {
        // Playful comedic Desi double-pluck (bright pentatonic hop)
        const notes = [523.25, 659.25];
        notes.forEach((freq, i) => {
          const t = now + i * 0.075;
          const osc = ctx.createOscillator();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq * 0.94, t);
          osc.frequency.exponentialRampToValueAtTime(freq, t + 0.035);

          const filter = ctx.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(2200, t);
          filter.frequency.exponentialRampToValueAtTime(600, t + 0.18);

          const gain = ctx.createGain();
          gain.gain.setValueAtTime(0.0001, t);
          gain.gain.linearRampToValueAtTime(0.14, t + 0.008);
          gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);

          osc.connect(filter);
          filter.connect(gain);
          gain.connect(this.cueGain!);
          osc.start(t);
          osc.stop(t + 0.22);
        });
      } else if (persona === 'future_you') {
        // Soft nostalgic warm pad swell (Fmaj7 chord)
        const chord = [261.63, 329.63, 392.0, 493.88];
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(950, now);

        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, now);
        env.gain.linearRampToValueAtTime(0.085, now + 0.28);
        env.gain.exponentialRampToValueAtTime(0.0001, now + 1.35);

        filter.connect(env);
        env.connect(this.cueGain!);

        chord.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now);
          osc.detune.setValueAtTime((idx - 1.5) * 6, now);
          osc.connect(filter);
          osc.start(now);
          osc.stop(now + 1.4);
        });
      } else {
        // System: crisp sci-fi Quantum OS dual telemetry chirp
        const pips = [1320, 1760];
        pips.forEach((freq, i) => {
          const t = now + i * 0.065;
          const osc = ctx.createOscillator();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, t);

          const gain = ctx.createGain();
          gain.gain.setValueAtTime(0.0001, t);
          gain.gain.linearRampToValueAtTime(0.095, t + 0.006);
          gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);

          osc.connect(gain);
          gain.connect(this.cueGain!);
          osc.start(t);
          osc.stop(t + 0.085);
        });
      }
    } catch {
      // Ignore
    }
  }

  // ====================================================================
  // LIVE VOICE & MASTER WAVEFORM / SPECTRUM TELEMETRY
  // ====================================================================

  public isSpeaking(): boolean {
    if (!this.speakingActive) return false;
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        // Keep true during brief startup window (<450ms) before browser flags .speaking
        const elapsed = performance.now() - this.speechStartTime;
        if (elapsed > 600 && !window.speechSynthesis.speaking && !window.speechSynthesis.pending) {
          this.speakingActive = false;
          this.setDucking(false);
          return false;
        }
      }
    } catch {
      // Ignore
    }
    return this.speakingActive;
  }

  private computeSpeechEnvelope(nowMs: number): number {
    if (!this.isSpeaking()) return 0;

    // Decay word-boundary impulse naturally
    const sinceBoundary = Math.max(0, nowMs - this.lastBoundaryTime);
    const boundaryPulse = this.speechBurstEnergy * Math.exp(-sinceBoundary / 170);

    // Organic multi-rate syllabic cadence (3.8Hz - 7.1Hz speech syllables + breath dips)
    const t = (nowMs - this.speechStartTime) * 0.001;
    const rateScale = PERSONA_PROFILES[this.activePersona]?.rate ?? 1.0;
    const syllableA = 0.5 + 0.5 * Math.sin(t * 21.5 * rateScale);
    const syllableB = 0.5 + 0.5 * Math.sin(t * 13.7 * rateScale + 1.3);
    const phraseBreath = 0.62 + 0.38 * Math.sin(t * 3.1 + 0.4);
    const cadence = (syllableA * 0.55 + syllableB * 0.45) * phraseBreath;

    return clamp(0.24 + cadence * 0.56 + boundaryPulse * 0.32, 0.12, 1.0);
  }

  /**
   * Returns 0..1 live audio energy combining Web Audio AnalyserNode master output
   * AND realistic animated vocal envelope while SpeechSynthesis is active.
   */
  public getAudioLevel(): number {
    let webAudioLevel = 0;

    try {
      if (this.analyser && this.analyserBins && this.ctx && this.ctx.state === 'running' && this.soundEnabled) {
        this.analyser.getByteFrequencyData(this.analyserBins);
        let sumSq = 0;
        const count = Math.min(48, this.analyserBins.length);
        for (let i = 0; i < count; i++) {
          const norm = this.analyserBins[i] / 255;
          sumSq += norm * norm;
        }
        webAudioLevel = Math.min(1, Math.sqrt(sumSq / count) * 1.9);
      }
    } catch {
      webAudioLevel = 0;
    }

    const speechLevel = this.computeSpeechEnvelope(performance.now());
    const combined = Math.max(webAudioLevel, speechLevel * 0.92);

    // Smooth slightly so 3D orbs & HUD meters move organically without jitter
    this.smoothedLevel = this.smoothedLevel * 0.62 + combined * 0.38;
    return clamp(this.smoothedLevel, 0, 1);
  }

  /**
   * Returns `count` normalized spectrum bar heights (0..1) blending real FFT bins
   * with expressive formant-shaped vocal animation during narration.
   */
  public getSpectrumBars(count: number): number[] {
    const safeCount = Math.max(1, Math.floor(count));
    const bars = new Array<number>(safeCount).fill(0);

    const hasAnalyser =
      Boolean(this.analyser && this.analyserBins && this.ctx && this.ctx.state === 'running' && this.soundEnabled);

    if (hasAnalyser && this.analyser && this.analyserBins) {
      try {
        this.analyser.getByteFrequencyData(this.analyserBins);
        const totalBins = this.analyserBins.length;
        for (let i = 0; i < safeCount; i++) {
          // Logarithmic bin mapping spreads low/mid/high audio aesthetically across HUD bars
          const frac0 = i / safeCount;
          const frac1 = (i + 1) / safeCount;
          const binStart = Math.floor(Math.pow(frac0, 1.55) * (totalBins * 0.72));
          const binEnd = Math.max(
            binStart + 1,
            Math.floor(Math.pow(frac1, 1.55) * (totalBins * 0.72))
          );

          let sum = 0;
          let n = 0;
          for (let b = binStart; b < Math.min(binEnd, totalBins); b++) {
            sum += this.analyserBins[b];
            n++;
          }
          const avg = n > 0 ? sum / (n * 255) : 0;
          bars[i] = clamp(Math.pow(avg, 0.82) * 1.35, 0, 1);
        }
      } catch {
        // Fallback to zeros
      }
    }

    const nowMs = performance.now();
    const speechEnv = this.computeSpeechEnvelope(nowMs);
    if (speechEnv > 0.01) {
      const t = (nowMs - this.speechStartTime) * 0.001;
      for (let i = 0; i < safeCount; i++) {
        const pos = safeCount > 1 ? i / (safeCount - 1) : 0.5;
        // Symmetric vocal formant bell centered slightly around speech fundamentals + mid formants
        const centerDist = Math.abs(pos - 0.5) * 2; // 0 at center, 1 at edges
        const bell = Math.exp(-centerDist * centerDist * 2.4);
        const ripple =
          0.62 +
          0.26 * Math.sin(t * 17.5 + i * 1.15) +
          0.12 * Math.cos(t * 29.0 - i * 1.9);
        const vocalBar = clamp(speechEnv * bell * ripple * 1.18, 0.04, 1.0);
        bars[i] = Math.max(bars[i], vocalBar);
      }
    }

    return bars;
  }

  // ====================================================================
  // CLEAN TOGGLES
  // ====================================================================

  public setSoundEnabled(enabled: boolean): void {
    this.soundEnabled = enabled;
    try {
      if (this.ctx && this.masterGain) {
        const now = this.ctx.currentTime;
        this.masterGain.gain.setTargetAtTime(enabled ? 0.86 : 0.0, now, 0.08);
      }
    } catch {
      // Ignore
    }
    this.scheduleMonsoonThunder();
  }

  public setVoiceEnabled(enabled: boolean): void {
    this.voiceEnabled = enabled;
    if (!enabled) {
      this.stopVoice();
    }
  }

  // ====================================================================
  // RICH TACTILE FOLEY & SFX ENGINE (15 Procedural Sounds)
  // ====================================================================

  public playSfx(type: SfxType): void {
    if (!this.soundEnabled) return;

    // Unlock lazily on click-initiated SFX; avoid forcing AudioContext on passive hover before first gesture
    if (!this.ctx) {
      if (type === 'hover' || type === 'ecg_beep' || type === 'thunder') return;
      this.unlock();
    }

    if (!this.ctx || !this.sfxGain) return;

    if (this.ctx.state === 'suspended') {
      if (type === 'hover') return;
      void this.ctx.resume().catch(() => {});
    }

    try {
      switch (type) {
        case 'hover':
          this.playHover();
          break;
        case 'click':
          this.playClick();
          break;
        case 'portal':
          this.playPortal();
          break;
        case 'chai':
          this.playChai();
          break;
        case 'cash':
          this.playCash();
          break;
        case 'doom':
          this.playDoom();
          break;
        case 'levelup':
          this.playLevelUp();
          break;
        case 'glitch':
          this.playGlitch();
          break;
        case 'breaker_off':
          this.playBreakerOff();
          break;
        case 'breaker_on':
          this.playBreakerOn();
          break;
        case 'fan_overclock':
          this.playFanOverclock();
          break;
        case 'dilemma_gong':
          this.playDilemmaGong();
          break;
        case 'key_clack':
          this.playKeyClack();
          break;
        case 'ecg_beep':
          this.playEcgBeep();
          break;
        case 'thunder':
          this.playThunder(0.9);
          break;
      }
    } catch {
      // Never throw on Web Audio edge cases
    }
  }

  private playHover(): void {
    const ctx = this.ctx!;
    const now = ctx.currentTime;

    // Silky glass harmonic ping (E6 + E7)
    const freqs = [1318.51, 2637.02];
    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.detune.setValueAtTime(idx === 1 ? 3 : 0, now);

      const gain = ctx.createGain();
      const peak = idx === 0 ? 0.065 : 0.025;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now);
      osc.stop(now + 0.18);
    });
  }

  private playClick(): void {
    const ctx = this.ctx!;
    const now = ctx.currentTime;

    // Tactile transient snap
    if (this.shortWhiteNoiseBuffer) {
      const noise = ctx.createBufferSource();
      noise.buffer = this.shortWhiteNoiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(2900, now);
      filter.Q.setValueAtTime(2.2, now);

      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.0001, now);
      nGain.gain.linearRampToValueAtTime(0.18, now + 0.002);
      nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.018);

      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(this.sfxGain!);
      noise.start(now);
      noise.stop(now + 0.024);
    }

    // Woody mechanical body tick
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.032);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.038);

    osc.connect(gain);
    gain.connect(this.sfxGain!);
    osc.start(now);
    osc.stop(now + 0.045);
  }

  private playPortal(): void {
    const ctx = this.ctx!;
    const now = ctx.currentTime;

    // 1. Dramatic cinematic sub-bass drop
    const subOsc = ctx.createOscillator();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(118, now);
    subOsc.frequency.exponentialRampToValueAtTime(34, now + 1.25);

    const subShaper = ctx.createWaveShaper();
    if (this.warmCurve) subShaper.curve = this.warmCurve;

    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.0001, now);
    subGain.gain.linearRampToValueAtTime(0.42, now + 0.045);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.35);

    subOsc.connect(subShaper);
    subShaper.connect(subGain);
    subGain.connect(this.sfxGain!);
    subOsc.start(now);
    subOsc.stop(now + 1.4);

    // 2. Rising resonant noise + sawtooth portal sweep
    if (this.shortPinkNoiseBuffer) {
      const sweepNoise = ctx.createBufferSource();
      sweepNoise.buffer = this.shortPinkNoiseBuffer;
      sweepNoise.loop = true;

      const sweepFilter = ctx.createBiquadFilter();
      sweepFilter.type = 'bandpass';
      sweepFilter.frequency.setValueAtTime(180, now);
      sweepFilter.frequency.exponentialRampToValueAtTime(2800, now + 0.72);
      sweepFilter.Q.setValueAtTime(5.5, now);

      const sweepGain = ctx.createGain();
      sweepGain.gain.setValueAtTime(0.0001, now);
      sweepGain.gain.linearRampToValueAtTime(0.26, now + 0.45);
      sweepGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.05);

      sweepNoise.connect(sweepFilter);
      sweepFilter.connect(sweepGain);
      sweepGain.connect(this.sfxGain!);
      sweepNoise.start(now);
      sweepNoise.stop(now + 1.1);
    }

    // 3. Crystalline shimmer burst (maj9 celestial bloom)
    const shimmerNotes = [523.25, 783.99, 987.77, 1174.66, 1318.51, 1567.98];
    shimmerNotes.forEach((freq, idx) => {
      const t = now + 0.08 + idx * 0.045;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      osc.detune.setValueAtTime((idx % 2 === 0 ? 1 : -1) * 4, t);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.075, t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);

      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 1.15);
    });
  }

  private playChai(): void {
    const ctx = this.ctx!;
    const now = ctx.currentTime;

    // 1. Warm ceramic cup-on-saucer clink
    const partials = [
      { freq: 2180, amp: 0.11, dur: 0.085 },
      { freq: 3720, amp: 0.07, dur: 0.06 },
      { freq: 5380, amp: 0.04, dur: 0.04 },
    ];
    partials.forEach((p) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(p.freq, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(p.amp, now + 0.002);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + p.dur);

      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now);
      osc.stop(now + p.dur + 0.02);
    });

    // 2. Warm bubbling pour / cozy sip chirps
    const bubbles = [
      { offset: 0.07, start: 330, end: 640 },
      { offset: 0.14, start: 410, end: 810 },
      { offset: 0.21, start: 365, end: 720 },
      { offset: 0.29, start: 470, end: 930 },
    ];
    bubbles.forEach((b) => {
      const t = now + b.offset;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(b.start, t);
      osc.frequency.exponentialRampToValueAtTime(b.end, t + 0.065);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.085, t + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.075);

      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.085);
    });

    // 3. Soft steam sigh
    if (this.shortPinkNoiseBuffer) {
      const steam = ctx.createBufferSource();
      steam.buffer = this.shortPinkNoiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(2800, now + 0.05);
      filter.Q.setValueAtTime(1.4, now + 0.05);

      const sGain = ctx.createGain();
      sGain.gain.setValueAtTime(0.0001, now + 0.05);
      sGain.gain.linearRampToValueAtTime(0.055, now + 0.15);
      sGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);

      steam.connect(filter);
      filter.connect(sGain);
      sGain.connect(this.sfxGain!);
      steam.start(now + 0.05);
      steam.stop(now + 0.52);
    }
  }

  private playCash(): void {
    const ctx = this.ctx!;
    const now = ctx.currentTime;

    // Crisp dual metallic coin / USD notification chord (B5 -> E6 + octave sparkle)
    const tones = [
      { offset: 0.0, freq: 987.77, dur: 0.28, amp: 0.16 },
      { offset: 0.0, freq: 1975.53, dur: 0.18, amp: 0.055 },
      { offset: 0.085, freq: 1318.51, dur: 0.45, amp: 0.18 },
      { offset: 0.085, freq: 2637.02, dur: 0.34, amp: 0.065 },
      { offset: 0.085, freq: 3951.07, dur: 0.16, amp: 0.03 },
    ];

    tones.forEach((tone) => {
      const t = now + tone.offset;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(tone.freq, t);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(tone.amp, t + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + tone.dur);

      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + tone.dur + 0.02);
    });
  }

  private playDoom(): void {
    const ctx = this.ctx!;
    const now = ctx.currentTime;

    // Deep Hans-Zimmer-style brassy sub-braam (E1 + detuned saws + warm saturation)
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1150, now);
    filter.frequency.exponentialRampToValueAtTime(150, now + 1.55);
    filter.Q.setValueAtTime(3.2, now);

    const shaper = ctx.createWaveShaper();
    if (this.warmCurve) shaper.curve = this.warmCurve;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.36, now + 0.075);
    env.gain.setValueAtTime(0.32, now + 0.45);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 1.75);

    filter.connect(shaper);
    shaper.connect(env);
    env.connect(this.sfxGain!);

    const voices: Array<{ type: OscillatorType; freq: number; detune: number; amp: number }> = [
      { type: 'sine', freq: 41.2, detune: 0, amp: 0.55 },
      { type: 'sawtooth', freq: 41.2, detune: -9, amp: 0.35 },
      { type: 'sawtooth', freq: 41.2, detune: 9, amp: 0.35 },
      { type: 'sawtooth', freq: 82.41, detune: 4, amp: 0.28 },
    ];

    voices.forEach((v) => {
      const osc = ctx.createOscillator();
      osc.type = v.type;
      osc.frequency.setValueAtTime(v.freq, now);
      osc.frequency.exponentialRampToValueAtTime(v.freq * 0.94, now + 1.65);
      osc.detune.setValueAtTime(v.detune, now);

      const g = ctx.createGain();
      g.gain.setValueAtTime(v.amp, now);
      osc.connect(g);
      g.connect(filter);
      osc.start(now);
      osc.stop(now + 1.8);
    });
  }

  private playLevelUp(): void {
    const ctx = this.ctx!;
    const now = ctx.currentTime;

    // Shimmering Major-9th uplifting arpeggio (C5 E5 G5 B5 D6 G6)
    const notes = [523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98];
    notes.forEach((freq, i) => {
      const t = now + i * 0.062;
      const isLast = i === notes.length - 1;
      const dur = isLast ? 0.85 : 0.35;

      const osc1 = ctx.createOscillator();
      osc1.type = 'triangle';
      osc1.frequency.setValueAtTime(freq, t);

      const osc2 = ctx.createOscillator();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freq * 2, t);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(isLast ? 0.14 : 0.1, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      const g2 = ctx.createGain();
      g2.gain.setValueAtTime(0.35, t);

      osc1.connect(gain);
      osc2.connect(g2);
      g2.connect(gain);
      gain.connect(this.sfxGain!);

      osc1.start(t);
      osc2.start(t);
      osc1.stop(t + dur + 0.03);
      osc2.stop(t + dur + 0.03);
    });
  }

  private playGlitch(): void {
    const ctx = this.ctx!;
    const now = ctx.currentTime;

    // Crunchy digital bit-burst static (5 rapid quantized bursts)
    const slices = [
      { t: 0.0, dur: 0.028, freq: 1480 },
      { t: 0.036, dur: 0.022, freq: 310 },
      { t: 0.065, dur: 0.034, freq: 2420 },
      { t: 0.11, dur: 0.019, freq: 620 },
      { t: 0.138, dur: 0.042, freq: 1860 },
    ];

    slices.forEach((s, idx) => {
      const t = now + s.t;
      const osc = ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'square' : 'sawtooth';
      osc.frequency.setValueAtTime(s.freq, t);
      osc.frequency.setValueAtTime(s.freq * 0.45, t + s.dur * 0.5);

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(s.freq, t);
      filter.Q.setValueAtTime(2.5, t);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + s.dur);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + s.dur + 0.01);
    });

    if (this.shortWhiteNoiseBuffer) {
      const noise = ctx.createBufferSource();
      noise.buffer = this.shortWhiteNoiseBuffer;

      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(2200, now);

      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.14, now);
      nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

      noise.connect(hp);
      hp.connect(nGain);
      nGain.connect(this.sfxGain!);
      noise.start(now);
      noise.stop(now + 0.18);
    }
  }

  private playBreakerOff(): void {
    const ctx = this.ctx!;
    const now = ctx.currentTime;

    // 1. Heavy realistic electrical breaker CLUNK
    const clunk = ctx.createOscillator();
    clunk.type = 'triangle';
    clunk.frequency.setValueAtTime(165, now);
    clunk.frequency.exponentialRampToValueAtTime(38, now + 0.085);

    const clunkGain = ctx.createGain();
    clunkGain.gain.setValueAtTime(0.0001, now);
    clunkGain.gain.linearRampToValueAtTime(0.45, now + 0.004);
    clunkGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);

    clunk.connect(clunkGain);
    clunkGain.connect(this.sfxGain!);
    clunk.start(now);
    clunk.stop(now + 0.13);

    // Metallic latch click + brief arc crackle
    if (this.shortWhiteNoiseBuffer) {
      const snap = ctx.createBufferSource();
      snap.buffer = this.shortWhiteNoiseBuffer;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1900, now);
      bp.Q.setValueAtTime(3.0, now);

      const sGain = ctx.createGain();
      sGain.gain.setValueAtTime(0.32, now);
      sGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);

      snap.connect(bp);
      bp.connect(sGain);
      sGain.connect(this.sfxGain!);
      snap.start(now);
      snap.stop(now + 0.055);
    }

    // 2. Appliance / motor power-down pitch drop
    const powerDown = ctx.createOscillator();
    powerDown.type = 'sawtooth';
    powerDown.frequency.setValueAtTime(310, now + 0.02);
    powerDown.frequency.exponentialRampToValueAtTime(42, now + 0.78);

    const pdFilter = ctx.createBiquadFilter();
    pdFilter.type = 'lowpass';
    pdFilter.frequency.setValueAtTime(900, now + 0.02);
    pdFilter.frequency.exponentialRampToValueAtTime(140, now + 0.78);

    const pdGain = ctx.createGain();
    pdGain.gain.setValueAtTime(0.0001, now + 0.02);
    pdGain.gain.linearRampToValueAtTime(0.14, now + 0.06);
    pdGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.82);

    powerDown.connect(pdFilter);
    pdFilter.connect(pdGain);
    pdGain.connect(this.sfxGain!);
    powerDown.start(now + 0.02);
    powerDown.stop(now + 0.85);
  }

  private playBreakerOn(): void {
    const ctx = this.ctx!;
    const now = ctx.currentTime;

    // 1. Crisp electrical relay SNAP + stabilizer click
    [0, 0.13].forEach((offset, i) => {
      const t = now + offset;
      if (this.shortWhiteNoiseBuffer) {
        const snap = ctx.createBufferSource();
        snap.buffer = this.shortWhiteNoiseBuffer;

        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(i === 0 ? 2600 : 3400, t);
        bp.Q.setValueAtTime(4.0, t);

        const g = ctx.createGain();
        g.gain.setValueAtTime(i === 0 ? 0.3 : 0.18, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.028);

        snap.connect(bp);
        bp.connect(g);
        g.connect(this.sfxGain!);
        snap.start(t);
        snap.stop(t + 0.035);
      }

      const thunk = ctx.createOscillator();
      thunk.type = 'sine';
      thunk.frequency.setValueAtTime(i === 0 ? 190 : 250, t);
      thunk.frequency.exponentialRampToValueAtTime(65, t + 0.045);

      const tg = ctx.createGain();
      tg.gain.setValueAtTime(i === 0 ? 0.25 : 0.14, t);
      tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);

      thunk.connect(tg);
      tg.connect(this.sfxGain!);
      thunk.start(t);
      thunk.stop(t + 0.065);
    });

    // 2. Generator / grid spool-up hum (50Hz + 100Hz + rising motor)
    const spool = ctx.createOscillator();
    spool.type = 'sawtooth';
    spool.frequency.setValueAtTime(55, now + 0.06);
    spool.frequency.exponentialRampToValueAtTime(220, now + 0.72);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(220, now + 0.06);
    lp.frequency.exponentialRampToValueAtTime(880, now + 0.72);

    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.0001, now + 0.06);
    sg.gain.linearRampToValueAtTime(0.14, now + 0.36);
    sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.9);

    spool.connect(lp);
    lp.connect(sg);
    sg.connect(this.sfxGain!);
    spool.start(now + 0.06);
    spool.stop(now + 0.94);
  }

  private playFanOverclock(): void {
    const ctx = this.ctx!;
    const now = ctx.currentTime;

    // 1. Rising jet-turbine spool-up whine (twin detuned sawtooths)
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(260, now);
    filter.frequency.exponentialRampToValueAtTime(2200, now + 1.05);
    filter.Q.setValueAtTime(5.0, now);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.22, now + 0.55);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 1.25);

    filter.connect(env);
    env.connect(this.sfxGain!);

    [150, 304].forEach((startFreq) => {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(startFreq, now);
      osc.frequency.exponentialRampToValueAtTime(startFreq * 6.4, now + 1.15);
      osc.connect(filter);
      osc.start(now);
      osc.stop(now + 1.28);
    });

    // 2. Metallic electrical spark crackles
    const sparkTimes = [0.18, 0.34, 0.49, 0.67, 0.81, 0.96];
    sparkTimes.forEach((offset, idx) => {
      const t = now + offset;
      if (this.shortWhiteNoiseBuffer) {
        const spark = ctx.createBufferSource();
        spark.buffer = this.shortWhiteNoiseBuffer;

        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(3400 + idx * 350, t);

        const g = ctx.createGain();
        g.gain.setValueAtTime(0.2, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.022);

        spark.connect(hp);
        hp.connect(g);
        g.connect(this.sfxGain!);
        spark.start(t);
        spark.stop(t + 0.03);
      }
    });
  }

  private playDilemmaGong(): void {
    const ctx = this.ctx!;
    const now = ctx.currentTime;

    // Deep mysterious FM bronze gong + dark minor shimmer
    const carrier = ctx.createOscillator();
    carrier.type = 'sine';
    carrier.frequency.setValueAtTime(110, now);

    const modulator = ctx.createOscillator();
    modulator.type = 'sine';
    modulator.frequency.setValueAtTime(155.56, now); // Inharmonic ~sqrt(2) ratio

    const modGain = ctx.createGain();
    modGain.gain.setValueAtTime(240, now);
    modGain.gain.exponentialRampToValueAtTime(12, now + 1.8);

    const mainGain = ctx.createGain();
    mainGain.gain.setValueAtTime(0.0001, now);
    mainGain.gain.linearRampToValueAtTime(0.32, now + 0.022);
    mainGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.35);

    modulator.connect(modGain);
    modGain.connect(carrier.frequency);
    carrier.connect(mainGain);
    mainGain.connect(this.sfxGain!);

    carrier.start(now);
    modulator.start(now);
    carrier.stop(now + 2.4);
    modulator.stop(now + 2.4);

    // Mysterious upper bell shimmer (A3, C4, E4, B4)
    [220, 261.63, 329.63, 493.88].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.detune.setValueAtTime((i - 1.5) * 5, now);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.055 / (i * 0.4 + 1), now + 0.06);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 2.1);

      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(now);
      osc.stop(now + 2.15);
    });
  }

  private playKeyClack(): void {
    const ctx = this.ctx!;
    const now = ctx.currentTime;
    const pitchJitter = 0.94 + Math.random() * 0.12;

    // Crisp Cherry-MX tactile click stem
    if (this.shortWhiteNoiseBuffer) {
      const noise = ctx.createBufferSource();
      noise.buffer = this.shortWhiteNoiseBuffer;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(3500 * pitchJitter, now);
      bp.Q.setValueAtTime(3.2, now);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.18, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.012);

      noise.connect(bp);
      bp.connect(g);
      g.connect(this.sfxGain!);
      noise.start(now);
      noise.stop(now + 0.016);
    }

    // Bottom-out keycap thock
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240 * pitchJitter, now);
    osc.frequency.exponentialRampToValueAtTime(88, now + 0.02);

    const tg = ctx.createGain();
    tg.gain.setValueAtTime(0.15, now);
    tg.gain.exponentialRampToValueAtTime(0.0001, now + 0.025);

    osc.connect(tg);
    tg.connect(this.sfxGain!);
    osc.start(now);
    osc.stop(now + 0.03);
  }

  private playEcgBeep(): void {
    const ctx = this.ctx!;
    const now = ctx.currentTime;

    // Authentic clean 1kHz clinical hospital monitor blip
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1000, now);

    const harmonic = ctx.createOscillator();
    harmonic.type = 'sine';
    harmonic.frequency.setValueAtTime(2000, now);

    const hGain = ctx.createGain();
    hGain.gain.setValueAtTime(0.08, now);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.13, now + 0.004);
    env.gain.setValueAtTime(0.13, now + 0.075);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.098);

    osc.connect(env);
    harmonic.connect(hGain);
    hGain.connect(env);
    env.connect(this.sfxGain!);

    osc.start(now);
    harmonic.start(now);
    osc.stop(now + 0.11);
    harmonic.stop(now + 0.11);
  }

  private playThunder(intensity = 0.85): void {
    const ctx = this.ctx!;
    const now = ctx.currentTime;
    const buffer = this.shortPinkNoiseBuffer;
    if (!buffer) return;

    // Distant initial lightning crack
    const crack = ctx.createBufferSource();
    crack.buffer = buffer;

    const crackFilter = ctx.createBiquadFilter();
    crackFilter.type = 'bandpass';
    crackFilter.frequency.setValueAtTime(850, now);
    crackFilter.Q.setValueAtTime(1.1, now);

    const crackGain = ctx.createGain();
    crackGain.gain.setValueAtTime(0.0001, now);
    crackGain.gain.linearRampToValueAtTime(0.28 * intensity, now + 0.025);
    crackGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);

    crack.connect(crackFilter);
    crackFilter.connect(crackGain);
    crackGain.connect(this.sfxGain!);
    crack.start(now);
    crack.stop(now + 0.32);

    // Rolling low-frequency thunder rumble
    const rumble = ctx.createBufferSource();
    rumble.buffer = buffer;
    rumble.loop = true;

    const rumbleFilter = ctx.createBiquadFilter();
    rumbleFilter.type = 'lowpass';
    rumbleFilter.frequency.setValueAtTime(240, now + 0.05);
    rumbleFilter.frequency.exponentialRampToValueAtTime(58, now + 2.3);
    rumbleFilter.Q.setValueAtTime(1.4, now + 0.05);

    const rumbleGain = ctx.createGain();
    rumbleGain.gain.setValueAtTime(0.0001, now + 0.05);
    rumbleGain.gain.linearRampToValueAtTime(0.42 * intensity, now + 0.18);
    rumbleGain.gain.linearRampToValueAtTime(0.26 * intensity, now + 0.55);
    rumbleGain.gain.linearRampToValueAtTime(0.34 * intensity, now + 0.85);
    rumbleGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.45);

    rumble.connect(rumbleFilter);
    rumbleFilter.connect(rumbleGain);
    rumbleGain.connect(this.sfxGain!);
    rumble.start(now + 0.05);
    rumble.stop(now + 2.5);
  }

  public dispose(): void {
    this.stopVoice();
    if (this.thunderTimer) {
      clearTimeout(this.thunderTimer);
      this.thunderTimer = null;
    }
    try {
      if (this.ctx && this.ctx.state !== 'closed') {
        void this.ctx.close().catch(() => {});
      }
    } catch {
      // Ignore
    }
    this.ctx = null;
    this.ambienceInitialized = false;
    this.unlocked = false;
  }
}

export const audioEngine = new AudioEngine();
