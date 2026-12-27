export type CareerPathId = 'mbbs' | 'cs_remote' | 'abroad' | 'css' | 'startup';

export type CameraPreset = 'overview' | 'desk' | 'window' | 'portal' | 'ceiling';

export type WeatherMode = 'dusk' | 'monsoon' | 'snow' | 'night' | 'golden' | 'blackout';

export type VoicePersona = 'narrator' | 'parent' | 'future_you' | 'system';

export type RoomTheme =
  | 'pak_student'
  | 'hospital_grind'
  | 'tech_battlestation'
  | 'euro_studio'
  | 'css_fortress'
  | 'commissioner_office'
  | 'startup_loft';

export type LaptopScreenMode =
  | 'fsc_notes'
  | 'code_ide'
  | 'ecg_monitor'
  | 'visa_tracker'
  | 'dawn_news'
  | 'mrr_rocket'
  | 'linkedin_envy';

export type SfxType =
  | 'hover'
  | 'click'
  | 'portal'
  | 'chai'
  | 'cash'
  | 'doom'
  | 'levelup'
  | 'glitch'
  | 'breaker_off'
  | 'breaker_on'
  | 'fan_overclock'
  | 'dilemma_gong'
  | 'key_clack'
  | 'ecg_beep'
  | 'thunder';

export interface YearSnapshot {
  yearIndex: number; // 0..10 (Age 18..28)
  age: number;
  calendarYear: number; // 2026..2036
  title: string;
  headline: string;
  diaryLine: string;
  monthlyIncomePKR: number;
  netWorthPKR: number;
  sanity: number; // 0..100
  familyApproval: number; // 0..100
  freedom: number; // 0..100
  sleepHours: number; // 3.5..9.0
  visaProbability: number; // 0..100
  weather: WeatherMode;
  roomTheme: RoomTheme;
  laptopMode: LaptopScreenMode;
  voiceLine?: {
    persona: VoicePersona;
    text: string;
  };
}

export interface CareerPathConfig {
  id: CareerPathId;
  name: string;
  shortName: string;
  urduTag: string;
  tagline: string;
  artifactName: string;
  accentColor: string;
  secondaryColor: string;
  riskLabel: string;
  introVoice: {
    persona: VoicePersona;
    text: string;
  };
  parentReaction: string;
  years: YearSnapshot[]; // length 11 (yearIndex 0..10)
}

export interface DilemmaChoice {
  id: string;
  label: string;
  sublabel: string;
  tag: string;
  effects: {
    monthlyIncomeDelta?: number;
    netWorthDelta?: number;
    sanityDelta?: number;
    familyApprovalDelta?: number;
    freedomDelta?: number;
    sleepDelta?: number;
    visaDelta?: number;
  };
  outcomeText: string;
  voiceReaction: {
    persona: VoicePersona;
    text: string;
  };
  sfx: 'cash' | 'doom' | 'chai' | 'levelup' | 'glitch';
}

export interface DilemmaEvent {
  id: string;
  triggerAge: number;
  paths: CareerPathId[] | 'all';
  badge: string;
  title: string;
  description: string;
  narratorPrompt: string;
  choices: DilemmaChoice[];
}

export interface EndingArchetype {
  id: string;
  title: string;
  urduSubtitle: string;
  rarity: 'COMMON' | 'RARE' | 'EPIC' | 'MYTHIC' | 'CHAOTIC';
  badgeColor: string;
  summary: string;
  futureYouQuote: string;
  highlights: string[];
}

export interface LiveStats {
  monthlyIncomePKR: number;
  netWorthPKR: number;
  sanity: number;
  familyApproval: number;
  freedom: number;
  sleepHours: number;
  visaProbability: number;
}

export interface StatModifiers {
  monthlyIncomeDelta: number;
  netWorthDelta: number;
  sanityDelta: number;
  familyApprovalDelta: number;
  freedomDelta: number;
  sleepDelta: number;
  visaDelta: number;
}

export interface ActiveSubtitle {
  id: number;
  persona: VoicePersona;
  speakerLabel: string;
  text: string;
  timestamp: number;
}

export interface FloatingToast {
  id: number;
  text: string;
  color: string;
}
