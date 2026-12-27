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
  narrator: 'DESI NARRATOR · USTAD',
  parent: 'ABU & PHUPPO RADAR',
  future_you: 'FUTURE YOU (AGE 28)',
  system: 'QUANTUM CHAI OS',
};

export const WELCOME_VOICE: VoiceCue = {
  persona: 'narrator',
  text: 'Oye hero! Welcome to age eighteen, twenty twenty-six. Pak Fan chal raha hai, chai garam hai, aur pooray khandaan ki nazrein tum pe hain. Touch one floating artifact jaani — let us see what happens to your twenties!',
};

export const ARTIFACT_HOVER_LINES: Record<CareerPathId, string> = {
  mbbs: 'Mashallah, Doctor sahab! Abu khush, Phuppo khush, shaadi rishtay line mein — bas tumhari neend aur jawani, Allah hafiz.',
  cs_remote:
    'Wah ustad, coding aur dollaron ka scene on hai! Raat teen bajay chai, LeetCode, aur rishtedaar still asking you to fix their Wi-Fi.',
  abroad:
    'Haye, green passport aur Europe ka khwaab! Abu ka plot bikk raha hai ya Germany free scholarship? Snow mein bike chalani parray gi boss.',
  css: 'Uff, CSS officer ban’nay ka shauq! Dawn akhbaar ke pahar, do percent pass rate, aur teen saal kamray mein full underground.',
  startup:
    'Aray wah, Mark Zuckerberg of Gulberg! Zero guaranteed salary, full jugaad — Abu ko mat batana warna chappal seedha router pe lagay gi.',
};

export const AUNTY_ROASTS: string[] = [
  'Haye Allah, age {age}, earning {income}, aur sanity sirf {sanity} percent? Beta, tumharay mamu ka beta Bilal already bought a Civic in Canada!',
  'Mashallah, {income} per month at age {age}! Lekin beta, bijli ka bill aur teen dawat dinners ke baad kitna bachta hai?',
  'Family approval sirf {approval} percent? Phuppo ne tumhara WhatsApp status mute kar ke DHA Phase six se doctor rishta forward kar diya hai.',
  'Oye jaani, sirf {sanity} percent sanity bachi hai at age {age}? Do Panadol khao, kadak doodh patti piyo, aur LinkedIn pe likh do: humbled and thrilled.',
  'Tumhari age {age} pe tumharay abu ke paas ek kanal ka plot tha! Tumharay paas {income} mahina aur raat teen bajay ki overthinking hai.',
  'Approval {approval} percent? Good news: Ammi still makes anda paratha. Bad news: she is quietly praying you become a government officer.',
  'Yaar honestly, {income} a month with {sanity} percent dimaag left at age {age} — sirf chai aur duaon pe chal raha hai yeh banda, zabardast!',
  'Beta age {age} is peak rishta season! With {approval} percent family approval, even rishta aunty wants your six-month bank statement.',
  'Chaudah million Pakistani timelines dekhi hain ustad — age {age} pe {income} aur {sanity} percent sanity, full filmy aur thora sa pagal scene hai.',
  'Abu ne tumhari {income} ki slip dekhi, lambi saans li, aur poocha: beta, tum ne normal bachon ki tarah CSS kyun nahi diya?',
  'Aankhon ke neechay dark circles space se nazar aa rahay hain, sanity {sanity} percent — phir bhi Instagram story pe likha hai: locked in bhai.',
  'Mashallah, {income} aa raha hai aur approval {approval} percent! Phuppo confused hai ke nazar lagaye ya bahir se iPhone mangwaye.',
];

const AUNTY_ROAST_PERSONAS: VoicePersona[] = [
  'parent',
  'parent',
  'parent',
  'narrator',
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
  mbbs: ' Achha doctor sahab, khanay se pehlay chacha ka BP bhi check kar dena.',
  cs_remote: ' Aur haan beta, computer walay ho na, zara printer theek kar do.',
  abroad: ' Wapis aatay huay duty-free se Toblerone aur perfume zaroor lana!',
  css: ' Chalo shaadi mein sab AC sahab bol ke salaam toh karein ge.',
  startup: ' Par dining table pe aaj tak kisi ko samajh nahi aayi ke SaaS hota kya hai.',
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

  if (pathId && chosenIndex % 2 === 0) {
    text += PATH_ROAST_KICKERS[pathId];
  }

  return { persona, text };
}

export const CHAOS_LINES: Record<ChaosEventKey, VoiceCue> = {
  loadShedding: {
    persona: 'parent',
    text: 'Lo jee! Light chali gayi! AC band karo, UPS check karo, aur laptop save karo warna sara kaam zaya!',
  },
  powerRestored: {
    persona: 'narrator',
    text: 'Oye light aa gayi! Pooray mohallay mein khushi ki lehar. Stabilizer ne click mara — scene phir se on hai!',
  },
  fanOverclock: {
    persona: 'narrator',
    text: 'Oye bas kar yaar! Pak Fan regulator level ninety-nine pe chala gaya! Chhat urr jaye gi, yeh helicopter ban chuka hai!',
  },
  chaiSip: {
    persona: 'narrator',
    text: 'Aaaah... kadak doodh patti seedha rooh mein utar gayi. Tension kam hui, zindagi phir track pe aa gayi ustad.',
  },
  parallelMode: {
    persona: 'narrator',
    text: 'Do parallel zindagiyan saamnay aa gayin! Abu ki choice versus tumhara apna raasta — ab khud dekh lo asli hisaab.',
  },
  endingUnlock: {
    persona: 'future_you',
    text: 'Age twenty-eight aa gayi jaani. Peeche murr ke dekho uss eighteen saal ke kamray ko — itni tension li thi, phir bhi hum yahan pohanch gaye.',
  },
};

export const CHAOS_LINE_VARIANTS: Record<ChaosEventKey, VoiceCue[]> = {
  loadShedding: [
    CHAOS_LINES.loadShedding,
    {
      persona: 'narrator',
      text: 'WAPDA strikes again bhai! Sirf UPS ki bhin-bhin, flashlight, aur Pakistani sabar bacha hai.',
    },
    {
      persona: 'parent',
      text: 'Haye K-Electric! Beta inverter ka paani check kiya tha? Fan band honay wala hai!',
    },
  ],
  powerRestored: [
    CHAOS_LINES.powerRestored,
    {
      persona: 'narrator',
      text: 'Shukar Alhamdulillah, bijli wapis aa gayi! AC phir se chala do hero.',
    },
  ],
  fanOverclock: [
    CHAOS_LINES.fanOverclock,
    {
      persona: 'parent',
      text: 'Beta regulator torr diya kya?! Poora kamra toofan ban gaya hai, notes urr rahay hain!',
    },
  ],
  chaiSip: [
    CHAOS_LINES.chaiSip,
    {
      persona: 'future_you',
      text: 'Sachi bataon? Hamaray aadhay baray faislay raat do bajay isi chai ke cup pe huay thay.',
    },
    {
      persona: 'parent',
      text: 'Iss waqt phir chai?! Chalo meray liye bhi bana do — kam cheeni, tez patti!',
    },
  ],
  parallelMode: [
    CHAOS_LINES.parallelMode,
    {
      persona: 'narrator',
      text: 'Parallel universe khul gaya boss! Ab compare karo ke konsa raasta zyada sukoon aur paisa deta hai.',
    },
  ],
  endingUnlock: [
    CHAOS_LINES.endingUnlock,
    {
      persona: 'narrator',
      text: 'Das saal pooray huay hero! Lo dekho apna twenty thirty-six ka asli multiverse result card.',
    },
  ],
};

export function getChaosLine(key: ChaosEventKey, iteration = 0): VoiceCue {
  const variants = CHAOS_LINE_VARIANTS[key];
  if (!variants || variants.length === 0) return CHAOS_LINES[key];
  const idx = ((Math.floor(iteration) % variants.length) + variants.length) % variants.length;
  return variants[idx];
}
