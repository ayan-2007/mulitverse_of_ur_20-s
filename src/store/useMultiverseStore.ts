import { create } from 'zustand';
import { getDilemmaForAge } from '../data/dilemmas';
import { CAREER_PATHS, ZERO_MODIFIERS } from '../data/paths';
import type {
  ActiveSubtitle,
  CameraPreset,
  CareerPathId,
  DilemmaChoice,
  DilemmaEvent,
  FloatingToast,
  StatModifiers,
  VoicePersona,
} from '../types/multiverse';

const PLAYBACK_SPEEDS = [0.5, 1, 2] as const;

const CHAI_TOASTS = [
  'Doodh Patti Sip: +4 Sanity, +2 Freedom',
  'Cardamom Chai Buff Active: +4 Sanity, +2 Freedom',
  'Quetta Hotel Energy Restored: +4 Sanity, +2 Freedom',
  'Tapri Chai Wisdom Unlocked: +4 Sanity, +2 Freedom',
  'Fresh Cuppa Poured: +4 Sanity, +2 Freedom',
];

const ALL_PATH_IDS: CareerPathId[] = [
  'mbbs',
  'cs_remote',
  'abroad',
  'css',
  'startup',
];

let toastSeq = 1;
let subtitleSeq = 1;
const toastTimers = new Map<number, ReturnType<typeof setTimeout>>();

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function pickAlternatePath(exclude: CareerPathId): CareerPathId {
  return ALL_PATH_IDS.find((id) => id !== exclude) ?? 'mbbs';
}

export interface SubtitleInput {
  persona: VoicePersona;
  speakerLabel: string;
  text: string;
  id?: number;
  timestamp?: number;
}

export interface MultiverseState {
  // Navigation & Entrance
  hasEntered: boolean;
  activePath: CareerPathId | null;
  hoveredArtifact: CareerPathId | null;

  // Timeline & Playback
  yearProgress: number; // 0..10 continuous float
  isPlaying: boolean;
  playbackSpeed: number; // 0.5 | 1 | 2
  cameraPreset: CameraPreset;

  // Audio & Voice Toggles
  soundEnabled: boolean;
  voiceEnabled: boolean;

  // Interactive 3D Room Physics & Chaos Counters
  fanSpeed: number; // 0..5 normal, 99 = OVERCLOCK CHAOS
  isLoadShedding: boolean;
  deskLampOn: boolean;
  chaiSips: number;
  fanOverclocks: number;
  loadSheddings: number;

  // Simulation Modifiers & Plot-Twist Dilemmas
  modifiers: StatModifiers;
  activeDilemma: DilemmaEvent | null;
  seenDilemmaIds: string[];
  lastChoiceOutcome: { text: string; choiceLabel: string } | null;
  showEnding: boolean;

  // Parallel Universe Comparison Mode
  parallelMode: boolean;
  compareLeftPath: CareerPathId;
  compareRightPath: CareerPathId;
  compareYear: number; // 0..10

  // HUD Overlays & 3D FX Signals
  activeSubtitle: ActiveSubtitle | null;
  toasts: FloatingToast[];
  portalBurstTick: number;
  lastRoastIndex: number;

  // Actions
  enterExperience: () => void;
  selectPath: (pathId: CareerPathId) => void;
  returnToHub: () => void;
  setHoveredArtifact: (pathId: CareerPathId | null) => void;

  setYearProgress: (progress: number) => void;
  advanceTime: (deltaYears: number) => void;
  togglePlaying: () => void;
  setIsPlaying: (playing: boolean) => void;
  setPlaybackSpeed: (speed: number) => void;
  cyclePlaybackSpeed: () => void;
  setCameraPreset: (preset: CameraPreset) => void;

  toggleSound: () => void;
  toggleVoice: () => void;

  cycleFanSpeed: () => void;
  setFanSpeed: (speed: number) => void;
  overclockFan: () => void;
  toggleLoadShedding: () => void;
  toggleDeskLamp: () => void;
  sipChai: () => void;

  resolveDilemma: (choice: DilemmaChoice) => void;
  dismissChoiceOutcome: () => void;
  triggerDilemma: (dilemma: DilemmaEvent) => void;

  openEnding: () => void;
  closeEnding: () => void;
  setShowEnding: (show: boolean) => void;

  toggleParallelMode: () => void;
  setParallelMode: (enabled: boolean) => void;
  setCompareLeftPath: (pathId: CareerPathId) => void;
  setCompareRightPath: (pathId: CareerPathId) => void;
  setComparePaths: (left: CareerPathId, right: CareerPathId) => void;
  setCompareYear: (year: number) => void;

  resetTimeline: () => void;
  setActiveSubtitle: (subtitle: SubtitleInput | null) => void;
  clearSubtitle: () => void;
  addToast: (text: string, color?: string) => void;
  removeToast: (id: number) => void;
  triggerPortalBurst: () => void;
  setLastRoastIndex: (index: number) => void;
  advanceRoastIndex: (totalRoasts: number) => number;
}

export const useMultiverseStore = create<MultiverseState>()((set, get) => ({
  hasEntered: false,
  activePath: null,
  hoveredArtifact: null,

  yearProgress: 0,
  isPlaying: false,
  playbackSpeed: 1,
  cameraPreset: 'overview',

  soundEnabled: true,
  voiceEnabled: true,

  fanSpeed: 2,
  isLoadShedding: false,
  deskLampOn: true,
  chaiSips: 0,
  fanOverclocks: 0,
  loadSheddings: 0,

  modifiers: { ...ZERO_MODIFIERS },
  activeDilemma: null,
  seenDilemmaIds: [],
  lastChoiceOutcome: null,
  showEnding: false,

  parallelMode: false,
  compareLeftPath: 'cs_remote',
  compareRightPath: 'mbbs',
  compareYear: 5,

  activeSubtitle: null,
  toasts: [],
  portalBurstTick: 0,
  lastRoastIndex: -1,

  enterExperience: () => {
    set((state) => ({
      hasEntered: true,
      portalBurstTick: state.portalBurstTick + 1,
    }));
  },

  selectPath: (pathId) => {
    const path = CAREER_PATHS[pathId];
    set((state) => {
      const nextRight =
        state.compareRightPath === pathId
          ? pickAlternatePath(pathId)
          : state.compareRightPath;

      return {
        hasEntered: true,
        activePath: pathId,
        hoveredArtifact: null,
        yearProgress: 0,
        isPlaying: true,
        cameraPreset: 'overview',
        modifiers: { ...ZERO_MODIFIERS },
        activeDilemma: null,
        seenDilemmaIds: [],
        lastChoiceOutcome: null,
        showEnding: false,
        parallelMode: false,
        compareLeftPath: pathId,
        compareRightPath: nextRight,
        portalBurstTick: state.portalBurstTick + 1,
      };
    });
    get().addToast(`Entered Timeline: ${path.shortName}`, path.accentColor);
  },

  returnToHub: () => {
    set((state) => ({
      activePath: null,
      hoveredArtifact: null,
      yearProgress: 0,
      isPlaying: false,
      cameraPreset: 'overview',
      activeDilemma: null,
      lastChoiceOutcome: null,
      showEnding: false,
      parallelMode: false,
      portalBurstTick: state.portalBurstTick + 1,
    }));
  },

  setHoveredArtifact: (pathId) => set({ hoveredArtifact: pathId }),

  setYearProgress: (progress) => {
    const clamped = clamp(progress, 0, 10);
    set((state) => ({
      yearProgress: clamped,
      showEnding: clamped < 9.98 ? false : state.showEnding,
    }));
  },

  advanceTime: (deltaYears) => {
    const state = get();
    if (
      !state.isPlaying ||
      !state.activePath ||
      state.activeDilemma ||
      state.showEnding ||
      state.parallelMode ||
      deltaYears <= 0
    ) {
      return;
    }

    const prevProgress = state.yearProgress;
    const nextProgress = Math.min(10, prevProgress + deltaYears);

    const prevAgeFloor = Math.floor(18 + prevProgress);
    const nextAgeFloor = Math.floor(18 + nextProgress);

    // Check every integer age crossed so high playback speeds never skip a dilemma
    if (nextAgeFloor > prevAgeFloor) {
      for (let age = prevAgeFloor + 1; age <= nextAgeFloor; age += 1) {
        if (age >= 19 && age <= 27) {
          const dilemma = getDilemmaForAge(
            state.activePath,
            age,
            state.seenDilemmaIds
          );
          if (dilemma) {
            set({
              yearProgress: clamp(age - 18, 0, 10),
              activeDilemma: dilemma,
              isPlaying: false,
            });
            return;
          }
        }
      }
    }

    if (nextProgress >= 10) {
      set({
        yearProgress: 10,
        isPlaying: false,
        showEnding: true,
      });
      return;
    }

    set({ yearProgress: nextProgress });
  },

  togglePlaying: () => {
    const state = get();
    if (!state.activePath || state.activeDilemma || state.parallelMode) {
      return;
    }
    if (state.yearProgress >= 10) {
      set({
        yearProgress: 0,
        showEnding: false,
        seenDilemmaIds: [],
        modifiers: { ...ZERO_MODIFIERS },
        lastChoiceOutcome: null,
        isPlaying: true,
      });
      return;
    }
    set({ isPlaying: !state.isPlaying, showEnding: false });
  },

  setIsPlaying: (playing) => set({ isPlaying: playing }),

  setPlaybackSpeed: (speed) => {
    const normalized = PLAYBACK_SPEEDS.includes(speed as 0.5 | 1 | 2)
      ? speed
      : 1;
    set({ playbackSpeed: normalized });
  },

  cyclePlaybackSpeed: () => {
    const current = get().playbackSpeed;
    const idx = PLAYBACK_SPEEDS.indexOf(current as 0.5 | 1 | 2);
    const next = PLAYBACK_SPEEDS[(idx + 1) % PLAYBACK_SPEEDS.length];
    set({ playbackSpeed: next });
    get().addToast(`Timeline Speed: ${next}x`, '#38bdf8');
  },

  setCameraPreset: (preset) => set({ cameraPreset: preset }),

  toggleSound: () => {
    const next = !get().soundEnabled;
    set({ soundEnabled: next });
    get().addToast(next ? 'Audio Engine: ON' : 'Audio Engine: MUTED', '#94a3b8');
  },

  toggleVoice: () => {
    const next = !get().voiceEnabled;
    set({ voiceEnabled: next });
    get().addToast(
      next ? 'Voice Narrator: ON' : 'Voice Narrator: OFF',
      '#a855f7'
    );
  },

  cycleFanSpeed: () => {
    const current = get().fanSpeed;
    if (current === 99) {
      set({ fanSpeed: 2 });
      get().addToast('Pak Fan Disengaged Overclock → Speed 2', '#38bdf8');
      return;
    }
    const next = (current + 1) % 6;
    set({ fanSpeed: next });
    get().addToast(
      next === 0 ? 'Ceiling Fan: OFF' : `Pak Fan Dimmer: Speed ${next}/5`,
      '#38bdf8'
    );
  },

  setFanSpeed: (speed) => set({ fanSpeed: speed }),

  overclockFan: () => {
    const state = get();
    if (state.fanSpeed === 99) {
      set({ fanSpeed: 3 });
      get().addToast('Ceiling Fan Stabilized at Speed 3', '#38bdf8');
      return;
    }

    set((prev) => ({
      fanSpeed: 99,
      fanOverclocks: prev.fanOverclocks + 1,
      modifiers: {
        ...prev.modifiers,
        freedomDelta: prev.modifiers.freedomDelta + 3,
        sanityDelta: prev.modifiers.sanityDelta - 1,
      },
    }));
    get().addToast(
      'PAK FAN OVERCLOCKED (SPEED 99)! Ceiling Turbulence Active',
      '#f43f5e'
    );
  },

  toggleLoadShedding: () => {
    const next = !get().isLoadShedding;
    set((state) => ({
      isLoadShedding: next,
      loadSheddings: next ? state.loadSheddings + 1 : state.loadSheddings,
      modifiers: {
        ...state.modifiers,
        sanityDelta: state.modifiers.sanityDelta + (next ? -2 : 2),
      },
    }));

    if (next) {
      get().addToast('WAPDA STRIKE! UPS Emergency Beep Activated', '#f59e0b');
    } else {
      get().addToast('BIJLI AA GAYI! Power Restored Across Sector', '#10b981');
    }
  },

  toggleDeskLamp: () => {
    set((state) => ({ deskLampOn: !state.deskLampOn }));
  },

  sipChai: () => {
    const nextSip = get().chaiSips + 1;
    set((state) => ({
      chaiSips: nextSip,
      modifiers: {
        ...state.modifiers,
        sanityDelta: state.modifiers.sanityDelta + 4,
        freedomDelta: state.modifiers.freedomDelta + 2,
      },
    }));
    const msg = CHAI_TOASTS[(nextSip - 1) % CHAI_TOASTS.length];
    get().addToast(`#${nextSip} ${msg}`, '#f59e0b');
  },

  resolveDilemma: (choice) => {
    const state = get();
    const dilemmaId = state.activeDilemma?.id;
    const fx = choice.effects;

    set((prev) => ({
      modifiers: {
        monthlyIncomeDelta:
          prev.modifiers.monthlyIncomeDelta + (fx.monthlyIncomeDelta ?? 0),
        netWorthDelta: prev.modifiers.netWorthDelta + (fx.netWorthDelta ?? 0),
        sanityDelta: prev.modifiers.sanityDelta + (fx.sanityDelta ?? 0),
        familyApprovalDelta:
          prev.modifiers.familyApprovalDelta + (fx.familyApprovalDelta ?? 0),
        freedomDelta: prev.modifiers.freedomDelta + (fx.freedomDelta ?? 0),
        sleepDelta: prev.modifiers.sleepDelta + (fx.sleepDelta ?? 0),
        visaDelta: prev.modifiers.visaDelta + (fx.visaDelta ?? 0),
      },
      seenDilemmaIds:
        dilemmaId && !prev.seenDilemmaIds.includes(dilemmaId)
          ? [...prev.seenDilemmaIds, dilemmaId]
          : prev.seenDilemmaIds,
      lastChoiceOutcome: {
        text: choice.outcomeText,
        choiceLabel: choice.label,
      },
      activeDilemma: null,
      isPlaying: true,
    }));

    const accent =
      choice.sfx === 'doom'
        ? '#ef4444'
        : choice.sfx === 'cash'
          ? '#10b981'
          : choice.sfx === 'chai'
            ? '#f59e0b'
            : '#22d3ee';

    get().addToast(`Choice Locked: ${choice.tag}`, accent);
  },

  dismissChoiceOutcome: () => set({ lastChoiceOutcome: null }),

  triggerDilemma: (dilemma) =>
    set({
      activeDilemma: dilemma,
      isPlaying: false,
    }),

  openEnding: () => set({ showEnding: true, isPlaying: false }),
  closeEnding: () => set({ showEnding: false }),
  setShowEnding: (show) =>
    set((state) => ({
      showEnding: show,
      isPlaying: show ? false : state.isPlaying,
    })),

  toggleParallelMode: () => {
    const state = get();
    const next = !state.parallelMode;
    get().setParallelMode(next);
  },

  setParallelMode: (enabled) => {
    set((state) => {
      if (!enabled) {
        return { parallelMode: false };
      }
      const left = state.activePath ?? state.compareLeftPath;
      const right =
        state.compareRightPath === left
          ? pickAlternatePath(left)
          : state.compareRightPath;
      const year = state.activePath
        ? Math.round(state.yearProgress)
        : state.compareYear;

      return {
        parallelMode: true,
        isPlaying: false,
        compareLeftPath: left,
        compareRightPath: right,
        compareYear: clamp(year, 0, 10),
      };
    });
  },

  setCompareLeftPath: (pathId) => {
    set((state) => ({
      compareLeftPath: pathId,
      compareRightPath:
        state.compareRightPath === pathId
          ? pickAlternatePath(pathId)
          : state.compareRightPath,
    }));
  },

  setCompareRightPath: (pathId) => {
    set((state) => ({
      compareRightPath: pathId,
      compareLeftPath:
        state.compareLeftPath === pathId
          ? pickAlternatePath(pathId)
          : state.compareLeftPath,
    }));
  },

  setComparePaths: (left, right) => {
    const safeRight = left === right ? pickAlternatePath(left) : right;
    set({ compareLeftPath: left, compareRightPath: safeRight });
  },

  setCompareYear: (year) => set({ compareYear: clamp(year, 0, 10) }),

  resetTimeline: () => {
    set((state) => ({
      yearProgress: 0,
      isPlaying: false,
      modifiers: { ...ZERO_MODIFIERS },
      activeDilemma: null,
      seenDilemmaIds: [],
      lastChoiceOutcome: null,
      showEnding: false,
      portalBurstTick: state.portalBurstTick + 1,
    }));
    get().addToast('Timeline Rewound to Age 18 (2026)', '#22d3ee');
  },

  setActiveSubtitle: (subtitle) => {
    if (!subtitle) {
      set({ activeSubtitle: null });
      return;
    }
    const next: ActiveSubtitle = {
      id: subtitle.id ?? subtitleSeq++,
      persona: subtitle.persona,
      speakerLabel: subtitle.speakerLabel,
      text: subtitle.text,
      timestamp: subtitle.timestamp ?? Date.now(),
    };
    set({ activeSubtitle: next });
  },

  clearSubtitle: () => set({ activeSubtitle: null }),

  addToast: (text, color = '#22d3ee') => {
    const id = toastSeq++;
    const toast: FloatingToast = { id, text, color };

    set((state) => ({
      toasts: [...state.toasts.slice(-3), toast],
    }));

    const timer = setTimeout(() => {
      get().removeToast(id);
    }, 3400);
    toastTimers.set(id, timer);
  },

  removeToast: (id) => {
    const existingTimer = toastTimers.get(id);
    if (existingTimer) {
      clearTimeout(existingTimer);
      toastTimers.delete(id);
    }
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    }));
  },

  triggerPortalBurst: () => {
    set((state) => ({ portalBurstTick: state.portalBurstTick + 1 }));
  },

  setLastRoastIndex: (index) => set({ lastRoastIndex: index }),

  advanceRoastIndex: (totalRoasts) => {
    if (totalRoasts <= 0) return 0;
    const next = (get().lastRoastIndex + 1) % totalRoasts;
    set({ lastRoastIndex: next });
    return next;
  },
}));
