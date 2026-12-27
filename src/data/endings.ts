import type {
  CareerPathId,
  EndingArchetype,
  LiveStats,
} from '../types/multiverse';

export const ENDINGS: EndingArchetype[] = [
  {
    id: 'overclocked_chaos_gremlin',
    title: 'The Overclocked Chaos Gremlin',
    urduSubtitle: 'پنکھا اور بجلی کا بادشاہ',
    rarity: 'CHAOTIC',
    badgeColor: '#f43f5e',
    summary:
      'You spun a ceiling fan past FAA airspace limits, flipped the WAPDA breaker for pure entertainment, and somehow still stumbled across the Age-28 finish line victorious.',
    futureYouQuote:
      'Honestly, I do not know how the ceiling plaster survived our twenties—or how we still ended up thriving.',
    highlights: [
      'Achieved Mach-2 Pak Fan turbulence inside a residential bedroom',
      'Treated electrical infrastructure like a personal DJ mixer',
      'Powered purely by chaotic curiosity and zero chill',
    ],
  },
  {
    id: 'wapda_dark_knight',
    title: 'The UPS Dark Knight',
    urduSubtitle: 'اندھیرے کا محافظ',
    rarity: 'CHAOTIC',
    badgeColor: '#6366f1',
    summary:
      'Born in load-shedding, molded by inverter beeps. While others panic when the lights vanish, you unlock peak productivity at 11% laptop battery in pitch darkness.',
    futureYouQuote:
      'They merely adopted the dark mode. We built an entire career by emergency LED tube light.',
    highlights: [
      'Thrived through repeated WAPDA blackout boss fights',
      'Immune to loud inverter low-battery alarms',
      'Developed natural night vision around keyboard shortcuts',
    ],
  },
  {
    id: 'chai_philosopher',
    title: 'The Unbothered Chai Philosopher',
    urduSubtitle: 'چائے کا صوفی',
    rarity: 'RARE',
    badgeColor: '#d97706',
    summary:
      'Currencies fluctuated, AI disrupted industries, and relatives debated rishtas—and through every storm you calmly raised another steaming cup of doodh patti.',
    futureYouQuote:
      'Turns out 90% of twenty-something panic dissolves after one slow cup of cardamom chai and an honest breath.',
    highlights: [
      'Consumed legendary quantities of medicinal doodh patti',
      'Preserved elite sanity despite decade-long pressure',
      'Mastered unshakeable Pakistani stoicism',
    ],
  },
  {
    id: 'burnt_out_linkedin_legend',
    title: 'The Burnt-Out LinkedIn Legend',
    urduSubtitle: 'تھکا ہوا کامیاب',
    rarity: 'COMMON',
    badgeColor: '#ef4444',
    summary:
      'Your CV makes drawing-room uncles emotional with pride, yet your left eyelid twitches automatically at Slack sounds and your body runs on 4 hours of sleep and spite.',
    futureYouQuote:
      'We won the resume game, champ—now please close all 47 tabs, drink water, and sleep for eleven hours.',
    highlights: [
      'Impressive milestones purchased with brutal sleep debt',
      'Officially fueled by caffeine and existential deadlines',
      'Urgent Skardu offline sabbatical strongly prescribed',
    ],
  },
  {
    id: 'gulberg_unicorn_founder',
    title: 'The Silicon Valley of Gulberg Founder',
    urduSubtitle: 'گلبرگ کا جادوگر',
    rarity: 'MYTHIC',
    badgeColor: '#f43f5e',
    summary:
      'You turned a load-shedding bedroom hustle into a global software juggernaut worth crores—proving world-class companies can be forged right out of Pakistan.',
    futureYouQuote:
      'Every cousin who called it "internet time-pass" now asks if we are hiring. Build boldly, always.',
    highlights: [
      'Built generational wealth & global ARR before 30',
      'Created dozens of high-paying local tech careers',
      'Survived near-death runway troughs without folding',
    ],
  },
  {
    id: 'ramen_profitable_maverick',
    title: 'The Bootstrapped Ramen Maverick',
    urduSubtitle: 'خود مختار بانی',
    rarity: 'EPIC',
    badgeColor: '#fb923c',
    summary:
      'No corporate leash, no predatory investors breathing down your neck—just fierce Pakistani jugaad scaled into real ownership and total personal sovereignty.',
    futureYouQuote:
      'We did not need anyone’s permission slip or corner office. Owning our own time was the real exit.',
    highlights: [
      'Survived multiple pivots with grit and cashflow discipline',
      'Zero boss, maximum creative and calendar autonomy',
      'Walked the hardest entrepreneurial road on your own terms',
    ],
  },
  {
    id: 'dollar_printing_ghost',
    title: 'The Dollar-Printing Nocturnal Ghost',
    urduSubtitle: 'ڈالر چھاپ جن',
    rarity: 'MYTHIC',
    badgeColor: '#22d3ee',
    summary:
      'Earning San Francisco USD in comfortable shalwar kameez at 2 AM while spending Lahore PKR. Economists, tax consultants, and jealous neighbors are still studying your blueprint.',
    futureYouQuote:
      'Global income, solar backup, zero Silicon Valley rent, and Ammi’s biryani downstairs. Truly the forbidden cheat code.',
    highlights: [
      'Mastered peak USD-to-PKR geographic arbitrage',
      'Achieved crore-tier wealth & elite freedom before 28',
      'Relatives finally stopped asking you to fix Wi-Fi printers',
    ],
  },
  {
    id: 'solar_powered_techie',
    title: 'The Solar-Powered Code Architect',
    urduSubtitle: 'سولر کوڈر',
    rarity: 'EPIC',
    badgeColor: '#06b6d4',
    summary:
      '10kW hybrid solar on the roof, dual fiber lines, ergonomic chair, and a rock-solid engineering reputation that quietly pays for every family dream.',
    futureYouQuote:
      'We survived FAST GPA trauma and local software-house traps to engineer a calm, ridiculously comfortable life.',
    highlights: [
      'Load-shedding permanently defeated via hybrid solar',
      'Respected international engineering career with steady USD',
      'Zero drama, high leverage, quiet generational upgrade',
    ],
  },
  {
    id: 'usmle_survivor',
    title: 'The USMLE Immortal',
    urduSubtitle: 'سفید کوٹ کا فاتح',
    rarity: 'MYTHIC',
    badgeColor: '#10b981',
    summary:
      'You conquered MDCAT, Robbins, 36-hour ward calls, and dollar-denominated Step exams to claim a prestigious US residency. Phuppo has officially retired undefeated.',
    futureYouQuote:
      'Ten years of delayed gratification felt endless in the dark—yet standing here in this white coat, every sacrifice shines.',
    highlights: [
      'Matched abroad against brutal international odds',
      '100% undefeated drawing-room and family prestige',
      'Debt melted with attending-level earnings ahead',
    ],
  },
  {
    id: 'healer_of_the_wards',
    title: 'The People’s Doctor',
    urduSubtitle: 'عوام کا مسیحا',
    rarity: 'EPIC',
    badgeColor: '#34d399',
    summary:
      'Through endless ER nights and modest early stipends, you never lost your humanity. Hundreds of families whisper genuine prayers for you every morning.',
    futureYouQuote:
      'Spreadsheets cannot measure the prayers of a mother whose child you stabilized at 4 AM. Carry that honor proudly.',
    highlights: [
      'Endured South Asia’s heaviest clinical training with grace',
      'Earned unbreakable family pride and lifelong purpose',
      'Built deep resilience that no economy can take away',
    ],
  },
  {
    id: 'blue_passport_emperor',
    title: 'The Blue Passport Sovereign',
    urduSubtitle: 'نیلے پاسپورٹ کا شہنشاہ',
    rarity: 'MYTHIC',
    badgeColor: '#38bdf8',
    summary:
      'From snow-cycling deliveries and 387 rejections to citizenship and 188 visa-free borders. You repaid every rupee of family debt and flew your parents across Europe.',
    futureYouQuote:
      'Every freezing bicycle shift and lonely winter evening forged the bridge we now walk across freely.',
    highlights: [
      'Unlocked global visa-free mobility before age 30',
      'Cleared massive foreign tuition debt completely',
      'Bridged two homelands with courage and perseverance',
    ],
  },
  {
    id: 'snow_cycling_visa_warrior',
    title: 'The Snow-Cycling Visa Warrior',
    urduSubtitle: 'برف کا مجاہد',
    rarity: 'RARE',
    badgeColor: '#60a5fa',
    summary:
      'Battled sub-zero sleet, ruthless rent, embassy queues, and homesickness—and emerged forged in titanium with stories nobody back home could ever fathom.',
    futureYouQuote:
      'The climb was steeper than every consultant brochure promised, yet nothing in this world scares us anymore.',
    highlights: [
      'Survived foreign winter hustle & solo adulthood at 19',
      'Conquered brutal visa sponsorship uncertainty',
      'Built iron-clad global independence from scratch',
    ],
  },
  {
    id: 'philosopher_bureaucrat',
    title: 'The Uncorruptible CSP Reformer',
    urduSubtitle: 'بے داغ افسر',
    rarity: 'MYTHIC',
    badgeColor: '#f59e0b',
    summary:
      'Beat the 1.8% CSS gauntlet AND kept your signature spotless under political pressure. You proved authority can still serve citizens with dignity.',
    futureYouQuote:
      'Power tests who you really are when nobody is watching. You kept your conscience clean—and that is true greatness.',
    highlights: [
      'Conquered Pakistan’s toughest competitive examination',
      'Stood firm on ethics despite political transfer threats',
      'Commanded unmatched social respect and public impact',
    ],
  },
  {
    id: 'accidental_bureaucrat',
    title: 'The Dawn-Reading Iron Bureaucrat',
    urduSubtitle: 'اخبار کا جنگجو',
    rarity: 'RARE',
    badgeColor: '#eab308',
    summary:
      'You speak naturally in numbered policy bullets, silence crowded rooms by clearing your throat, and still secretly check Dawn editorials before morning tea.',
    futureYouQuote:
      'Four years in the study bunker paid off—every uncle in a three-district radius now knows your name.',
    highlights: [
      'Survived Attempt #1 heartbreak to claim the brass crest',
      'Unlocked legendary Pakistani family & social prestige',
      'Mastered institutional strategy and public administration',
    ],
  },
  {
    id: 'phuppos_golden_child',
    title: 'Phuppo’s Undefeated Golden Child',
    urduSubtitle: 'پھپھو کا چہیتا',
    rarity: 'EPIC',
    badgeColor: '#a855f7',
    summary:
      'You achieved the mathematically impossible Pakistani trifecta: massive financial success, peaceful sleep, AND a unanimous 100% family WhatsApp approval rating.',
    futureYouQuote:
      'Somehow we made serious wealth, stayed genuinely happy, and became the cousin every aunt uses as an example.',
    highlights: [
      'Near-perfect family approval paired with serious net worth',
      'Zero burnout—slept peacefully while compounding success',
      'Permanently neutralized all Sunday-tea interrogations',
    ],
  },
  {
    id: 'balanced_multiverse_sage',
    title: 'The Quietly Rich Multiverse Sage',
    urduSubtitle: 'سکون کا مسافر',
    rarity: 'COMMON',
    badgeColor: '#94a3b8',
    summary:
      'You refused to trade your nervous system for clout. By age 28 you possess genuine peace, real friendships, strong autonomy, and zero comparison anxiety.',
    futureYouQuote:
      'Everybody chases loud status in their twenties—only the wise notice that peace, health, and freedom were the real jackpot.',
    highlights: [
      'Elite sanity, restful sleep, and high personal autonomy',
      'Escaped the 3 AM LinkedIn comparison trap early',
      'Entering your thirties energized instead of exhausted',
    ],
  },
];

function findEnding(id: string): EndingArchetype {
  return ENDINGS.find((e) => e.id === id) ?? ENDINGS[ENDINGS.length - 1];
}

export function evaluateEnding(
  pathId: CareerPathId,
  stats: LiveStats,
  chaosCounts: {
    chaiSips: number;
    fanOverclocks: number;
    loadSheddings: number;
  }
): EndingArchetype {
  // 1. Secret Room-Interaction Chaos / Easter Egg Endings
  if (
    chaosCounts.fanOverclocks >= 2 ||
    (chaosCounts.fanOverclocks >= 1 && chaosCounts.loadSheddings >= 2)
  ) {
    return findEnding('overclocked_chaos_gremlin');
  }

  if (chaosCounts.loadSheddings >= 3) {
    return findEnding('wapda_dark_knight');
  }

  if (chaosCounts.chaiSips >= 5 && stats.sanity >= 65) {
    return findEnding('chai_philosopher');
  }

  // 2. Severe Burnout Override
  if (stats.sanity <= 38 || stats.sleepHours <= 4.6) {
    return findEnding('burnt_out_linkedin_legend');
  }

  // 3. Cross-Path Rare Trifecta ("Phuppo's Golden Child")
  if (
    stats.familyApproval >= 98 &&
    stats.netWorthPKR >= 40_000_000 &&
    stats.sleepHours >= 7.8
  ) {
    return findEnding('phuppos_golden_child');
  }

  // 4. Cross-Path Ultra-Zen Fallback
  if (
    stats.sanity >= 90 &&
    stats.sleepHours >= 8.0 &&
    stats.freedom >= 90 &&
    stats.netWorthPKR < 35_000_000
  ) {
    return findEnding('balanced_multiverse_sage');
  }

  // 5. Path-Signature Archetypes (Mythic vs Epic/Rare branches)
  switch (pathId) {
    case 'startup':
      if (stats.netWorthPKR >= 120_000_000) {
        return findEnding('gulberg_unicorn_founder');
      }
      return findEnding('ramen_profitable_maverick');

    case 'cs_remote':
      if (stats.monthlyIncomePKR >= 1_800_000 && stats.freedom >= 85) {
        return findEnding('dollar_printing_ghost');
      }
      if (stats.familyApproval >= 97 && stats.netWorthPKR >= 50_000_000) {
        return findEnding('phuppos_golden_child');
      }
      return findEnding('solar_powered_techie');

    case 'mbbs':
      if (stats.visaProbability >= 80 && stats.familyApproval >= 90) {
        return findEnding('usmle_survivor');
      }
      return findEnding('healer_of_the_wards');

    case 'abroad':
      if (stats.visaProbability >= 95 && stats.netWorthPKR >= 15_000_000) {
        return findEnding('blue_passport_emperor');
      }
      return findEnding('snow_cycling_visa_warrior');

    case 'css':
      if (stats.familyApproval >= 95 && stats.sanity >= 65) {
        return findEnding('philosopher_bureaucrat');
      }
      return findEnding('accidental_bureaucrat');
  }
}
