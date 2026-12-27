import type { CareerPathId, LiveStats, VoicePersona } from '../types/multiverse';

export interface VoiceCue {
  persona: VoicePersona;
  text: string;
}

export type ChaosEventKey =
  | 'loadShedding'
  | 'powerRestored'
  | 'fanOverclock'
  | 'chaiSip'
  | 'parallelMode'
  | 'endingUnlock';

export const SPEAKER_LABELS: Record<VoicePersona, string> = {
  narrator: 'MULTIVERSE NARRATOR',
  parent: 'ABU / PHUPPO RADAR',
  future_you: 'YOU (AGE 28)',
  system: 'QUANTUM OS',
};

export const WELCOME_VOICE: VoiceCue = {
  persona: 'narrator',
  text: 'Age eighteen. Warm Pakistani dusk. The ceiling fan is rattling, your result card just dropped, and five parallel futures are hovering over your desk. Touch an artifact — because the multiverse of your twenties begins tonight.',
};

export const ARTIFACT_HOVER_LINES: Record<CareerPathId, string> = {
  mbbs: 'The Stethoscope. Five years of anatomy, instant rishta prestige, and forgetting what eight hours of sleep feels like.',
  cs_remote:
    'The Mechanical Keyboard. Earn in dollars from your bedroom while your relatives still assume you repair printers.',
  abroad:
    'The Boarding Pass. European snow, spotless trains, part-time shifts, and replaying Ammi’s voice notes at midnight.',
  css: 'The Brass Fountain Pen. Twelve brutal exams, Dawn newspaper at sunrise, and one signature away from Deputy Commissioner.',
  startup:
    'The Glowing Prototype. Zero guaranteed salary, pitch decks at three A.M., and one wild shot at Pakistan’s next unicorn.',
};

export const AUNTY_ROASTS: string[] = [
  'Age {age}, earning {income}, and sanity at {sanity} percent? Beta, your cousin Bilal already bought a Honda Civic in Mississauga.',
  'Mashallah, {income} a month at age {age} — wait, is that before or after paying K-Electric and hosting three dawat dinners?',
  'Family approval is sitting at {approval} percent. Phuppo just muted your WhatsApp status and forwarded a rishta from DHA Phase 6.',
  'Only {sanity} percent sanity left at age {age}? Log kya kahenge? Take two Panadol, drink doodh patti, and post a motivational thread on LinkedIn.',
  'At age {age}, your uncle had a one-kanal plot, a pension, and zero hobbies. You have {income} a month and existential dread.',
  'Approval at {approval} percent? Good news: Ammi still packs parathas. Bad news: she is quietly checking doctors in the family group.',
  'Wait — {income} a month and {sanity} percent mental battery? Honestly, for someone running purely on chai and vibes at age {age}, that is impressive.',
  'Beta, age {age} is peak rishta season. With {approval} percent approval, even the shaadi aunty asked for a notarized salary slip.',
  'Across fourteen million Pakistani timelines at age {age}, {income} per month with {sanity} percent sanity is statistically brave and clinically reckless.',
  'Abu looked at your {income} statement, sighed in fluent Urdu, and asked why you did not just sit for CSS like a normal person.',
  'Dark circles visible from space, sanity at {sanity} percent, age {age} — yet you still tell everyone on Instagram that you are locked in.',
  'With {approval} percent family approval and {income} coming in, Phuppo is conflicted between giving you nazar and asking you for an iPhone from abroad.',
];

const AUNTY_ROAST_PERSONAS: VoicePersona[] = [
  'parent',
  'parent',
  'parent',
  'parent',
  'parent',
  'parent',
  'narrator',
  'parent',
  'narrator',
  'parent',
  'future_you',
  'parent',
];

const PATH_ROAST_KICKERS: Record<CareerPathId, string> = {
  mbbs: ' Also, check your uncle’s blood pressure before dinner, doctor sahib.',
  cs_remote: ' And please fix the Wi-Fi router since you work on computers.',
  abroad: ' Do not forget to bring Toblerone and Swiss watches when you visit.',
  css: ' At least everyone at the wedding will call you Officer Sahib.',
  startup: ' Still, nobody at the dining table understands what SaaS actually means.',
};

export function formatIncomeForSpeech(monthlyIncomePKR: number): string {
  const safe = Math.max(0, Math.round(monthlyIncomePKR));
  if (safe === 0) return 'zero rupees';
  if (safe >= 10_000_000) {
    const crore = (safe / 10_000_000).toFixed(1).replace(/\.0$/, '');
    return `${crore} crore rupees`;
  }
  if (safe >= 100_000) {
    const lakh = (safe / 100_000).toFixed(1).replace(/\.0$/, '');
    return `${lakh} lakh rupees`;
  }
  if (safe >= 1_000) {
    const k = Math.round(safe / 1_000);
    return `${k} thousand rupees`;
  }
  return `${safe} rupees`;
}

export function getDynamicRoast(
  stats: LiveStats,
  age: number,
  pathId: CareerPathId | null = null,
  index?: number
): VoiceCue {
  const total = AUNTY_ROASTS.length;
  let chosenIndex: number;

  if (typeof index === 'number' && Number.isFinite(index)) {
    chosenIndex = ((Math.floor(index) % total) + total) % total;
  } else {
    // Pick contextually resonant roast indices first, with natural variety
    const candidateIndices: number[] = [];
    if (stats.familyApproval < 55) candidateIndices.push(2, 5, 7, 9);
    if (stats.sanity < 45) candidateIndices.push(3, 6, 8, 10);
    if (stats.monthlyIncomePKR >= 400_000) candidateIndices.push(1, 11, 6);
    if (stats.monthlyIncomePKR < 100_000) candidateIndices.push(0, 4, 9);
    const pool = candidateIndices.length > 0 ? candidateIndices : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
    chosenIndex = pool[Math.floor(Math.random() * pool.length)];
  }

  const template = AUNTY_ROASTS[chosenIndex];
  const persona = AUNTY_ROAST_PERSONAS[chosenIndex] ?? 'parent';

  const incomeStr = formatIncomeForSpeech(stats.monthlyIncomePKR);
  const sanityStr = String(Math.round(Math.max(0, Math.min(100, stats.sanity))));
  const approvalStr = String(Math.round(Math.max(0, Math.min(100, stats.familyApproval))));
  const ageStr = String(Math.round(age));

  let text = template
    .replace(/\{income\}/g, incomeStr)
    .replace(/\{sanity\}/g, sanityStr)
    .replace(/\{approval\}/g, approvalStr)
    .replace(/\{age\}/g, ageStr);

  // Add a sharp path-specific kicker on every third roast for extra flavor
  if (pathId && chosenIndex % 3 === 0) {
    text += PATH_ROAST_KICKERS[pathId];
  }

  return { persona, text };
}

export const CHAOS_LINES: Record<ChaosEventKey, VoiceCue> = {
  loadShedding: {
    persona: 'parent',
    text: 'Light chali gayi! Switch off the AC, pray the UPS battery survives, and save your work before the router dies.',
  },
  powerRestored: {
    persona: 'system',
    text: 'Grid voltage stabilized. Stabilizer click confirmed. Ceiling fan returning to normal Pakistani turbulence.',
  },
  fanOverclock: {
    persona: 'system',
    text: 'Warning: Pak Fan regulator breached level ninety-nine. Ceiling turbine approaching Mach one. Hold onto your F.Sc notes.',
  },
  chaiSip: {
    persona: 'narrator',
    text: 'Emergency doodh patti deployed. Cardamom levels optimal. Sanity temporarily restored by sheer caffeine and nostalgia.',
  },
  parallelMode: {
    persona: 'system',
    text: 'Quantum split engaged. Comparing two parallel versions of your twenties side by side. Brace for severe FOMO.',
  },
  endingUnlock: {
    persona: 'future_you',
    text: 'Age twenty-eight. Look back at that glowing desk from ten years ago. Every chaotic turn brought us right here.',
  },
};

export const CHAOS_LINE_VARIANTS: Record<ChaosEventKey, VoiceCue[]> = {
  loadShedding: [
    CHAOS_LINES.loadShedding,
    {
      persona: 'narrator',
      text: 'Blackout protocol active. Just the fifty-hertz UPS hum, a glowing laptop screen, and pure determination.',
    },
    {
      persona: 'parent',
      text: 'K-Electric struck again! Somebody check the inverter water before the fan stops completely.',
    },
  ],
  powerRestored: [
    CHAOS_LINES.powerRestored,
    {
      persona: 'narrator',
      text: 'Light aa gayi! Collective cheer across the mohalla. The multiverse resumes in full voltage.',
    },
  ],
  fanOverclock: [
    CHAOS_LINES.fanOverclock,
    {
      persona: 'narrator',
      text: 'Maximum fan velocity achieved. Your ceiling is now a Boeing seven-forty-seven preparing for takeoff.',
    },
  ],
  chaiSip: [
    CHAOS_LINES.chaiSip,
    {
      persona: 'future_you',
      text: 'Honestly, half our biggest breakthroughs happened at two A.M. over a chipped cup of kadak chai.',
    },
    {
      persona: 'parent',
      text: 'Another cup of chai at this hour? Fine, make one for me too — less sugar, extra patti.',
    },
  ],
  parallelMode: [
    CHAOS_LINES.parallelMode,
    {
      persona: 'narrator',
      text: 'Two roads diverged in a humid Pakistani bedroom. Now you get to stare at both timelines at once.',
    },
  ],
  endingUnlock: [
    CHAOS_LINES.endingUnlock,
    {
      persona: 'narrator',
      text: 'Timeline complete. Ten years compressed into one unforgettable portrait of who you became.',
    },
  ],
};

export function getChaosLine(key: ChaosEventKey, iteration = 0): VoiceCue {
  const variants = CHAOS_LINE_VARIANTS[key];
  if (!variants || variants.length === 0) return CHAOS_LINES[key];
  const idx = ((Math.floor(iteration) % variants.length) + variants.length) % variants.length;
  return variants[idx];
}
