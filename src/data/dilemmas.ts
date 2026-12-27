import type { CareerPathId, DilemmaEvent } from '../types/multiverse';

export const DILEMMAS: DilemmaEvent[] = [
  // ======================== AGE 19 (PATH-SPECIFIC) ========================
  {
    id: 'cs_midterm_vs_gig',
    triggerAge: 19,
    paths: ['cs_remote'],
    badge: '1:00 AM CRISIS',
    title: 'FAST Data Structures Midterm vs $400 Urgent Client Gig',
    description:
      'Your brutal 8:30 AM DSA midterm is in seven hours. A panicked Austin startup founder just pinged: fix his broken Stripe checkout tonight for $400 cash via Wise.',
    narratorPrompt:
      'One hundred and twelve thousand rupees tonight, or protecting your fragile 2.8 GPA. Choose your sleepless poison.',
    choices: [
      {
        id: 'pull_all_nighter',
        label: 'Double Chai + 4 AM Hero Arc',
        sublabel: 'Ship the $400 fix AND walk into DSA on pure adrenaline',
        tag: '+PKR 1.1L • -SANITY',
        effects: {
          netWorthDelta: 112_000,
          monthlyIncomeDelta: 25_000,
          sanityDelta: -10,
          freedomDelta: 6,
          sleepDelta: -0.6,
        },
        outcomeText:
          'You crushed the Stripe webhook at 4:15 AM, got paid before sunrise, and somehow scraped a B- in DSA while hallucinating linked lists.',
        voiceReaction: {
          persona: 'narrator',
          text: 'One lakh in the bank before eight thirty AM, and your eye only twitches a little. Peak FAST student energy.',
        },
        sfx: 'cash',
      },
      {
        id: 'protect_gpa',
        label: 'Guard the Sacred GPA',
        sublabel: 'Decline the client politely and ace the exam cleanly',
        tag: '+SANITY • +APPROVAL',
        effects: {
          sanityDelta: 6,
          familyApprovalDelta: 5,
          sleepDelta: 0.4,
          visaDelta: 3,
        },
        outcomeText:
          'You topped the section with an A- and slept like a normal human—though checking the dollar rate next morning hurt slightly.',
        voiceReaction: {
          persona: 'parent',
          text: 'Shabash beta! Pehle degree pakki karo, paise toh baad mein bhi aa jayenge.',
        },
        sfx: 'chai',
      },
      {
        id: 'subcontract_roommate',
        label: 'Outsource to Hostel Roommate',
        sublabel: 'Offer him 35% + Student Biryani to debug while you study',
        tag: 'CEO ENERGY • +FREEDOM',
        effects: {
          netWorthDelta: 75_000,
          freedomDelta: 9,
          sanityDelta: 4,
        },
        outcomeText:
          'Your roommate solved it in 90 minutes, inhaled two plates of biryani, and you accidentally invented your first software agency.',
        voiceReaction: {
          persona: 'future_you',
          text: 'Delegation at nineteen for the price of one biryani. Honestly, you were born for leverage.',
        },
        sfx: 'levelup',
      },
    ],
  },

  {
    id: 'abroad_plot_vs_daad',
    triggerAge: 19,
    paths: ['abroad'],
    badge: 'FAMILY SAVINGS GAMBIT',
    title: 'Sell the Bahria Plot for UK Tuition vs Grind Free Germany DAAD',
    description:
      'The glossy Gulberg consultant promises a Manchester January intake if Abba sells his 5-marla plot. Meanwhile Germany is tuition-free—if you survive a 14-month embassy queue and A2 German.',
    narratorPrompt:
      'Fast flight with a mountain of debt, or a brutal German bureaucracy boss fight. What is the play?',
    choices: [
      {
        id: 'sell_plot_uk',
        label: 'Liquidate Plot & Fly to UK ASAP',
        sublabel: 'Instant Heathrow landing, massive family debt pressure',
        tag: '-PKR 35L • +VISA',
        effects: {
          netWorthDelta: -3_500_000,
          visaDelta: 10,
          sanityDelta: -8,
          freedomDelta: 6,
        },
        outcomeText:
          'You landed in rainy Manchester six months ahead of schedule—carrying Abba’s entire plot value on your shoulders like a motivational boulder.',
        voiceReaction: {
          persona: 'parent',
          text: 'Plot phir le lenge beta, tumhara mustaqbil zyada zaroori hai. Bas dil laga kar parhna.',
        },
        sfx: 'doom',
      },
      {
        id: 'grind_germany_free',
        label: 'Grind German & €11,904 Blocked Account',
        sublabel: 'Zero tuition fees, maximum bureaucracy trauma',
        tag: '+PKR 28L SAVED • -SANITY',
        effects: {
          netWorthDelta: 2_800_000,
          sanityDelta: -5,
          freedomDelta: 8,
          visaDelta: 4,
        },
        outcomeText:
          'You survived Goethe-Institut grammar and refreshed the embassy portal 640 times, landing in Munich completely tuition-free.',
        voiceReaction: {
          persona: 'future_you',
          text: 'Zero tuition debt in Europe while keeping the family plot intact. Future you owes you a standing ovation.',
        },
        sfx: 'levelup',
      },
      {
        id: 'earn_then_fly',
        label: 'Delay 1 Year & Stack Remote Dollars First',
        sublabel: 'Fund your own flight without touching parents’ retirement',
        tag: '+NET WORTH • +APPROVAL',
        effects: {
          netWorthDelta: 1_400_000,
          monthlyIncomeDelta: 60_000,
          familyApprovalDelta: 8,
          sanityDelta: 5,
          visaDelta: -4,
        },
        outcomeText:
          'Watching friends post airport selfies stung for a year, yet boarding your flight debt-free felt like pure royalty.',
        voiceReaction: {
          persona: 'narrator',
          text: 'Patience is rare at nineteen. You walked through airport security owing nobody a single rupee.',
        },
        sfx: 'cash',
      },
    ],
  },

  {
    id: 'mbbs_prof_vs_wedding',
    triggerAge: 19,
    paths: ['mbbs'],
    badge: 'KHANDAAN POLITICS',
    title: 'Cousin’s 4-Day Destination Shaadi During Anatomy Send-Ups',
    description:
      'Ammi declares the entire khandaan will boycott us if you miss Mehndi, Barat, and Walima. Your Anatomy HOD declares you will be detained if you miss Monday’s viva.',
    narratorPrompt:
      'Dance practice for Kala Chashma or memorizing the brachial plexus? Welcome to Pakistani medical school.',
    choices: [
      {
        id: 'attend_with_anki',
        label: 'Sherwani + Secret Phone Flashcards',
        sublabel: 'Attend every function while reviewing Anki behind the stage',
        tag: '+APPROVAL • -SLEEP',
        effects: {
          familyApprovalDelta: 9,
          sanityDelta: -7,
          sleepDelta: -0.5,
        },
        outcomeText:
          'You nailed the Barat dance, smiled for 400 photos, and somehow passed your viva on two hours of sleep and pure sheer luck.',
        voiceReaction: {
          persona: 'parent',
          text: 'Dekha! Humara doctor bacha kitna social aur zimmedar hai—sab rishtaydar tareef kar rahe thay!',
        },
        sfx: 'chai',
      },
      {
        id: 'fake_stomach_bug',
        label: 'Lock Hostel Door & Ace the Viva',
        sublabel: 'Claim tragic food poisoning, crush Anatomy with distinction',
        tag: '+SANITY • -APPROVAL',
        effects: {
          sanityDelta: 8,
          familyApprovalDelta: -8,
          freedomDelta: 6,
          visaDelta: 4,
        },
        outcomeText:
          'Phuppo called twice to verify your fever, yet your 88% Anatomy distinction shut down every critic by Tuesday.',
        voiceReaction: {
          persona: 'narrator',
          text: 'A tactical ghosting worthy of a chess grandmaster. Your GPA survived; Phuppo remains mildly suspicious.',
        },
        sfx: 'levelup',
      },
      {
        id: 'barat_food_sprint',
        label: '90-Minute Tactical Barat Food Raid',
        sublabel: 'Hug the groom, destroy the mutton qorma, sprint back to books',
        tag: 'BALANCED GENIUS',
        effects: {
          familyApprovalDelta: 4,
          sanityDelta: 4,
          freedomDelta: 4,
        },
        outcomeText:
          'Peak Pakistani diplomacy: visible in the family photo, full of qorma, and back at your desk by 10:45 PM.',
        voiceReaction: {
          persona: 'future_you',
          text: 'Maximum mutton, minimum drama. Truly a masterclass in boundary management.',
        },
        sfx: 'chai',
      },
    ],
  },

  {
    id: 'css_academy_cult',
    triggerAge: 19,
    paths: ['css'],
    badge: 'PREPARATION META',
    title: 'The "Guaranteed Top-10" Academy vs Self-Study Fortress',
    description:
      'A famed Lahore CSS academy demands PKR 1.4 Lakh for their "secret outline formula." Top PAS qualifiers on X warn academies kill original thinking.',
    narratorPrompt:
      'Join the assembly line of red-ink templates, or forge your own intellectual fortress?',
    choices: [
      {
        id: 'pay_academy',
        label: 'Pay PKR 1.4L for Academy Discipline',
        sublabel: 'Weekly mocks, rigid schedules, and legendary red-pen roasts',
        tag: '-PKR 1.4L • +STRUCTURE',
        effects: {
          netWorthDelta: -140_000,
          familyApprovalDelta: 6,
          sanityDelta: -4,
        },
        outcomeText:
          'The teacher shredded your first four essays in front of 80 students, yet your structure became razor-sharp.',
        voiceReaction: {
          persona: 'parent',
          text: 'Acha kiya academy join kar li—ghar baithe sab aalas kar jaate hain.',
        },
        sfx: 'chai',
      },
      {
        id: 'lone_wolf_dawn',
        label: 'Lone-Wolf Dawn & Economist Bunker',
        sublabel: 'Save the cash, read primary journals, build original voice',
        tag: '+FREEDOM • +SANITY',
        effects: {
          netWorthDelta: 140_000,
          freedomDelta: 9,
          sanityDelta: 6,
          visaDelta: 4,
        },
        outcomeText:
          'You saved 1.4 Lakh and developed a crisp, authentic writing style that stands miles apart from cookie-cutter essays.',
        voiceReaction: {
          persona: 'narrator',
          text: 'Zero cliché quotes, pure analytical firepower. Examiners quietly thank you in advance.',
        },
        sfx: 'levelup',
      },
      {
        id: 'chai_syndicate',
        label: 'Form a 3-Person Underground Study Syndicate',
        sublabel: 'Peer-grade each other’s mocks over midnight chai',
        tag: '+SANITY • +COMMUNITY',
        effects: {
          sanityDelta: 10,
          freedomDelta: 5,
          sleepDelta: 0.3,
        },
        outcomeText:
          'Your tiny syndicate kept everyone sane, brutally honest, and accountable for three straight years.',
        voiceReaction: {
          persona: 'future_you',
          text: 'Those two study partners will still be your closest friends a decade from now.',
        },
        sfx: 'chai',
      },
    ],
  },

  {
    id: 'startup_dropout_temptation',
    triggerAge: 19,
    paths: ['startup'],
    badge: 'FOUNDER DELUSION',
    title: 'The "Drop Out Like Zuckerberg" Delusion',
    description:
      'Your campus side hustle cleared PKR 95,000 this month. A Miami podcast bro insists university is obsolete. Abba is holding a metaphorical leather chappal.',
    narratorPrompt:
      'Burn the university boats dramatically, or keep a stealth degree safety net?',
    choices: [
      {
        id: 'burn_boats',
        label: 'Drop Out Dramatically—Full Founder Mode',
        sublabel: 'Zero exams, 100% hustle, nuclear family dinner silence',
        tag: '+INCOME • -APPROVAL',
        effects: {
          monthlyIncomeDelta: 90_000,
          netWorthDelta: 400_000,
          freedomDelta: 14,
          familyApprovalDelta: -22,
          visaDelta: -10,
        },
        outcomeText:
          'You gained 40 extra hours a week and grew revenues 3x—while your parents told relatives you are "on a research sabbatical."',
        voiceReaction: {
          persona: 'parent',
          text: 'Degree chor di?! Log kya kahenge?! Kal subah university wapas ja kar form jama karao!',
        },
        sfx: 'glitch',
      },
      {
        id: 'stealth_2_gpa',
        label: 'Coast on 2.4 GPA Autopilot & Build Nights',
        sublabel: 'Keep the degree parchment alive while scaling after sunset',
        tag: 'SMART HEDGE • -SLEEP',
        effects: {
          monthlyIncomeDelta: 45_000,
          familyApprovalDelta: 6,
          sleepDelta: -0.5,
          visaDelta: 6,
        },
        outcomeText:
          'You treated classes like a coworking space with free Wi-Fi, graduated with a degree AND a profitable startup.',
        voiceReaction: {
          persona: 'future_you',
          text: 'Quietly keeping global visa eligibility while building a company? That was veteran-level chess.',
        },
        sfx: 'levelup',
      },
      {
        id: 'fyp_startup_hack',
        label: 'Convince Your Dean to Count It as Your FYP',
        sublabel: 'Turn your startup into academic credits + free campus lab',
        tag: '+GENIUS JUGAAD',
        effects: {
          netWorthDelta: 250_000,
          sanityDelta: 8,
          familyApprovalDelta: 10,
          freedomDelta: 6,
        },
        outcomeText:
          'Peak Pakistani jugaad: you got university lab space, two eager junior interns, and an A in your project course.',
        voiceReaction: {
          persona: 'narrator',
          text: 'You convinced the administration to grade your own hustle. Zuckerberg could never.',
        },
        sfx: 'cash',
      },
    ],
  },

  // ======================== AGE 20 (ABROAD + UNIVERSAL WAPDA) ========================
  {
    id: 'abroad_winter_deliveroo',
    triggerAge: 20,
    paths: ['abroad'],
    badge: 'SUB-ZERO HUSTLE',
    title: '-3°C Freezing Sleet Surge Shift vs Tomorrow’s Exam',
    description:
      'Rent is due Friday morning. Deliveroo just flashed 2.3x storm surge pay in icy wind, while your morning exam starts in twelve hours.',
    narratorPrompt:
      'Frozen fingers for rent money, or warm blankets and plain daal for a week?',
    choices: [
      {
        id: 'ride_the_storm',
        label: 'Double Hoodies & Conquer the Sleet',
        sublabel: 'Bank £145 in five brutal hours, pray during the exam',
        tag: '+PKR 52k • -SANITY',
        effects: {
          netWorthDelta: 52_000,
          monthlyIncomeDelta: 25_000,
          sanityDelta: -9,
          sleepDelta: -0.6,
        },
        outcomeText:
          'Your eyelashes literally frosted over, yet rent cleared on time and you forged permanent main-character grit.',
        voiceReaction: {
          persona: 'narrator',
          text: 'Delivering hot burgers in sideways hail at twenty. Nobody in a comfy office can ever intimidate you again.',
        },
        sfx: 'cash',
      },
      {
        id: 'plain_daal_study',
        label: 'Skip the Shift, Eat Daal, Smash the Exam',
        sublabel: 'Protect your grades & ask landlord for a 4-day grace window',
        tag: '+SANITY • +GRADES',
        effects: {
          netWorthDelta: -45_000,
          sanityDelta: 8,
          sleepDelta: 0.4,
          visaDelta: 4,
        },
        outcomeText:
          'A week of budget lentils saved your scholarship GPA and kept you out of the clinic.',
        voiceReaction: {
          persona: 'parent',
          text: 'Beta sehat se barh kar kuch nahi hota—thandi baarish mein bahar mat nikla karo!',
        },
        sfx: 'chai',
      },
      {
        id: 'pakistani_senior_hookup',
        label: 'Call a Pakistani Senior for an Indoor Shift',
        sublabel: 'Tap the diaspora network for a warm university library desk job',
        tag: '+NETWORK • +FREEDOM',
        effects: {
          monthlyIncomeDelta: 55_000,
          sanityDelta: 7,
          freedomDelta: 6,
        },
        outcomeText:
          'One WhatsApp voice note to a Lahore senior landed you a warm library shift where you got paid to study for exams.',
        voiceReaction: {
          persona: 'future_you',
          text: 'Never underestimate the Pakistani diaspora WhatsApp network. Warm chair, paid study hours.',
        },
        sfx: 'levelup',
      },
    ],
  },

  {
    id: 'all_wapda_deadline',
    triggerAge: 20,
    paths: 'all',
    badge: 'WAPDA BOSS FIGHT',
    title: 'Load-Shedding + Fiber Cut 19 Minutes Before Midnight Deadline',
    description:
      'Classic July monsoon blackout. The UPS emits its terrifying flatline beep at 11:41 PM while your life-changing portal submission closes at midnight sharp.',
    narratorPrompt:
      'Battery at fourteen percent. Thunder rattling the windows. Initiate emergency Pakistani survival protocol.',
    choices: [
      {
        id: 'quetta_dhaba_sprint',
        label: 'Sprint to 24/7 Quetta Chai Dhaba',
        sublabel: 'Ankle-deep rain, generator plug, and emergency paratha morale',
        tag: '+CHAOS • +CHAI BUFF',
        effects: {
          sanityDelta: 6,
          freedomDelta: 6,
          sleepDelta: -0.2,
        },
        outcomeText:
          'You uploaded the file at 11:58:42 PM under a buzzing yellow bulb while sipping steaming doodh patti. Pure cinema.',
        voiceReaction: {
          persona: 'narrator',
          text: 'Submitted with seventy-eight seconds to spare beside a sizzling paratha tawa. Iconic Pakistani resilience.',
        },
        sfx: 'chai',
      },
      {
        id: 'emergency_hotspot',
        label: 'Load Emergency 4G Bundle & Climb to Roof',
        sublabel: 'Hold phone skyward in drizzle for two bars of signal',
        tag: '+GRIT • -SANITY',
        effects: {
          netWorthDelta: -3_000,
          sanityDelta: -4,
          freedomDelta: 3,
        },
        outcomeText:
          'Balancing a laptop on the water tank at 11:56 PM worked—your upload hit 100% three seconds before the battery died.',
        voiceReaction: {
          persona: 'system',
          text: 'Signal acquired at roof altitude. Submission verified. Battery critical at one percent.',
        },
        sfx: 'glitch',
      },
      {
        id: 'accept_destiny',
        label: 'Make Stove Chai & Draft an Oscar-Worthy Email',
        sublabel: 'Attach a dramatic photo of your dark street & request extension',
        tag: '+SLEEP • -RISK',
        effects: {
          sanityDelta: 5,
          sleepDelta: 0.5,
          familyApprovalDelta: -2,
        },
        outcomeText:
          'Your dramatic dark-street photo somehow moved the coordinator to grant everyone a 48-hour extension. You became a campus hero.',
        voiceReaction: {
          persona: 'future_you',
          text: 'Sometimes resting and sending one diplomatic email beats fighting thunder.',
        },
        sfx: 'chai',
      },
    ],
  },

  // ======================== AGE 21 (UNIVERSAL PHUPPO RISHTA) ========================
  {
    id: 'all_phuppo_rishta',
    triggerAge: 21,
    paths: 'all',
    badge: 'RED ALERT: DRAWING ROOM',
    title: 'Phuppo’s Surprise Rishta Ambush at Sunday Tea',
    description:
      'You wandered into the lounge in faded pajamas hunting for a samosa. Suddenly an entire delegation from Islamabad is silently scoring your posture, hairline, and career trajectory.',
    narratorPrompt:
      'Zero warning. Trays of dry fruit deployed. Every eye in the drawing room just locked onto you.',
    choices: [
      {
        id: 'diplomatic_rooh_afza',
        label: 'Deploy Elite Pakistani Politeness',
        sublabel: 'Pour tea smoothly, smile like a diplomat, survive 45 minutes',
        tag: '+APPROVAL • -FREEDOM',
        effects: {
          familyApprovalDelta: 12,
          sanityDelta: -6,
          freedomDelta: -4,
        },
        outcomeText:
          'You charmed everyone so effortlessly that Phuppo immediately started shortlisting banquet halls. Victory—at a steep price.',
        voiceReaction: {
          persona: 'parent',
          text: 'MashAllah kitna tameezdaar bacha hai! Dekha, maine kaha tha na sabko pasand aayega!',
        },
        sfx: 'chai',
      },
      {
        id: 'unconventional_roadmap',
        label: 'Drop Your "5-Year Unconventional Roadmap"',
        sublabel: 'Mention therapy, moving cities, and zero joint-family drama',
        tag: '+FREEDOM • -APPROVAL',
        effects: {
          freedomDelta: 12,
          sanityDelta: 7,
          familyApprovalDelta: -10,
        },
        outcomeText:
          'The drawing room fell dead silent for nine glorious seconds. Phuppo paused all rishta operations until at least age 25.',
        voiceReaction: {
          persona: 'narrator',
          text: 'You uttered the forbidden phrase "emotional boundaries" over biscuits. Phuppo needs three days to recover.',
        },
        sfx: 'levelup',
      },
      {
        id: 'fake_urgent_call',
        label: 'Stage an Emergency "International Call"',
        sublabel: 'Grab phone, whisper "Yes sir, deploying now!" and vanish',
        tag: '+STEALTH • +SANITY',
        effects: {
          sanityDelta: 6,
          freedomDelta: 6,
          familyApprovalDelta: 3,
        },
        outcomeText:
          'Not only did you escape in ninety seconds, the guests left deeply impressed by how busy and important you sounded.',
        voiceReaction: {
          persona: 'future_you',
          text: 'Oscar-level acting. Escaped the interrogation AND increased your street cred.',
        },
        sfx: 'glitch',
      },
    ],
  },

  // ======================== AGE 22 (PATH-SPECIFIC) ========================
  {
    id: 'mbbs_usmle_dollar_jump',
    triggerAge: 22,
    paths: ['mbbs'],
    badge: 'FOREX HEARTBREAK',
    title: 'USMLE Step 1 Fee vs Overnight Rupee Plunge',
    description:
      'You saved relentlessly for fourteen months to book ECFMG Step 1. Overnight, the exchange rate jumps and your exam booking just became PKR 95,000 pricier.',
    narratorPrompt:
      'The rupee just slid while you slept. Lock the American dream now or reroute?',
    choices: [
      {
        id: 'lock_usmle_now',
        label: 'Swipe & Lock USMLE Before It Climbs More',
        sublabel: 'Borrow from Abba’s reserve and commit 100% to the US match',
        tag: '-PKR 3.5L • +US VISA',
        effects: {
          netWorthDelta: -350_000,
          visaDelta: 12,
          familyApprovalDelta: 5,
          sanityDelta: -6,
        },
        outcomeText:
          'Booking that Prometric seat lit a wildfire under your discipline. You crushed Step 1 on the first pass.',
        voiceReaction: {
          persona: 'future_you',
          text: 'Expensive in rupees today, pocket change in attending dollars tomorrow. Courage pays.',
        },
        sfx: 'levelup',
      },
      {
        id: 'pivot_plab_uk',
        label: 'Pivot Smartly to PLAB / UK Pathway',
        sublabel: 'Lower upfront fee barrier, steadier NHS entry timeline',
        tag: '+SAVINGS • +SANITY',
        effects: {
          netWorthDelta: 650_000,
          sanityDelta: 8,
          visaDelta: 6,
          monthlyIncomeDelta: -120_000,
        },
        outcomeText:
          'Half the financial stress, zero sleepless forex panic, and a crisp path straight into British clinical training.',
        voiceReaction: {
          persona: 'narrator',
          text: 'Less glamorous at family dinners, infinitely kinder to your blood pressure and bank balance.',
        },
        sfx: 'chai',
      },
      {
        id: 'night_medical_scribing',
        label: 'Fund It Yourself via US Remote Medical Scribing',
        sublabel: 'Work 4-hour USD shifts online so Abba pays zero rupees',
        tag: '+INDEPENDENCE • -SLEEP',
        effects: {
          monthlyIncomeDelta: 95_000,
          netWorthDelta: 420_000,
          freedomDelta: 10,
          sleepDelta: -0.6,
        },
        outcomeText:
          'Earning dollars while prepping for Step 1 made you bulletproof—and you paid every exam invoice from your own account.',
        voiceReaction: {
          persona: 'parent',
          text: 'Khud kamaya aur khud exam diya? Beta, aaj tumne mera sar fakhr se ooncha kar diya.',
        },
        sfx: 'cash',
      },
    ],
  },

  {
    id: 'cs_ai_panic',
    triggerAge: 22,
    paths: ['cs_remote'],
    badge: 'TECH DOOMSCROLL',
    title: 'The "AI Just Replaced Junior Devs" Midnight Spiral',
    description:
      'A viral demo claims autonomous agents will erase web developers by winter. Your US startup CTO just asked if your team can ship twice as fast using AI pipelines.',
    narratorPrompt:
      'Fear the robot, or grab the steering wheel and pilot the robot yourself?',
    choices: [
      {
        id: 'become_ai_architect',
        label: 'Master AI Agents & Pitch Yourself as Lead',
        sublabel: 'Automate half the backlog and ask for a $1,000/mo raise',
        tag: '+PKR 2.8L/MO • +FREEDOM',
        effects: {
          monthlyIncomeDelta: 280_000,
          netWorthDelta: 1_200_000,
          freedomDelta: 8,
          sanityDelta: 5,
        },
        outcomeText:
          'Instead of getting replaced, you became the engineer orchestrating the AI stack—and doubled your hourly value overnight.',
        voiceReaction: {
          persona: 'future_you',
          text: 'Every wave looks terrifying until you learn to surf it. That raise just compounded for a decade.',
        },
        sfx: 'cash',
      },
      {
        id: 'deep_systems_infra',
        label: 'Go Deep into Distributed Infra & Security',
        sublabel: 'Build un-automatable backend systems people trust at 3 AM',
        tag: '+STABILITY • +VISA',
        effects: {
          monthlyIncomeDelta: 150_000,
          visaDelta: 8,
          sanityDelta: 4,
        },
        outcomeText:
          'When flashy AI wrappers broke in production, companies begged systems engineers like you to rescue their servers.',
        voiceReaction: {
          persona: 'narrator',
          text: 'Boring infrastructure quietly prints money while hype cycles burn out. Wise pivot.',
        },
        sfx: 'levelup',
      },
      {
        id: 'panic_buy_courses',
        label: 'Panic-Buy 4 Courses & Doomscroll Until 4 AM',
        sublabel: 'Watch 19 YouTube "TECH IS DEAD" thumbnails back-to-back',
        tag: '-SANITY • -SLEEP',
        effects: {
          netWorthDelta: -45_000,
          sanityDelta: -12,
          sleepDelta: -0.7,
        },
        outcomeText:
          'You learned zero new frameworks that week and stressed yourself into a headache—until realizing half the doom-posters were selling prompts.',
        voiceReaction: {
          persona: 'narrator',
          text: 'Congratulations, you funded three grifters’ Bali vacations and lost forty hours of REM sleep.',
        },
        sfx: 'doom',
      },
    ],
  },

  {
    id: 'abroad_rejection_wall',
    triggerAge: 22,
    paths: ['abroad'],
    badge: 'GRADUATE VISA CLOCK',
    title: '387 Automated Rejections & The Ticking Visa Timer',
    description:
      'Every morning starts with "Unfortunately we cannot provide visa sponsorship." Rent eats your savings, and your cousin back home keeps flexing his new Civic.',
    narratorPrompt:
      'Three hundred eighty-seven doors slammed shut. How do you break through wall number three eighty-eight?',
    choices: [
      {
        id: 'cold_dm_founders',
        label: 'Abandon Job Portals—Build Live Demos & Cold-DM CTOs',
        sublabel: 'Send 40 custom Loom videos fixing real bugs at target startups',
        tag: '+VISA • +INCOME',
        effects: {
          monthlyIncomeDelta: 180_000,
          visaDelta: 14,
          sanityDelta: 6,
          freedomDelta: 7,
        },
        outcomeText:
          'Three founders replied the same afternoon, bypassing HR completely. One signed your Skilled Worker sponsorship in ten days.',
        voiceReaction: {
          persona: 'future_you',
          text: 'Portals are black holes; proof of work is a skeleton key. You just broke the matrix.',
        },
        sfx: 'levelup',
      },
      {
        id: 'relocate_smaller_city',
        label: 'Move to a Smaller Industrial City With Lower Rent',
        sublabel: 'Less glamorous Instagram skyline, 5x higher sponsorship odds',
        tag: '+SAVINGS • +VISA',
        effects: {
          netWorthDelta: 900_000,
          visaDelta: 10,
          sanityDelta: 5,
          sleepDelta: 0.4,
        },
        outcomeText:
          'Leaving the crowded capital cut your rent in half and landed you a rock-solid sponsored role within six weeks.',
        voiceReaction: {
          persona: 'narrator',
          text: 'Quiet streets, half the rent, sponsored visa in your pocket. Smart beats flashy every time.',
        },
        sfx: 'cash',
      },
      {
        id: 'spiral_comparison',
        label: 'Obsess Over Friends’ Lahore Stories & Freeze',
        sublabel: 'Take dead-end cash shifts and postpone interview prep',
        tag: '-VISA • -SANITY',
        effects: {
          sanityDelta: -14,
          visaDelta: -10,
          netWorthDelta: -450_000,
        },
        outcomeText:
          'Six agonizing months slipped away in self-doubt before a brutal wake-up call forced you back into fighting stance.',
        voiceReaction: {
          persona: 'narrator',
          text: 'Comparison is the fastest way to burn visa time. Shake it off and get back in the ring.',
        },
        sfx: 'doom',
      },
    ],
  },

  {
    id: 'css_attempt_burnout',
    triggerAge: 22,
    paths: ['css'],
    badge: 'ATTEMPT #2 CROSSROADS',
    title: 'CSS Burnout vs Safe PKR 180k Bank Management Trainee Offer',
    description:
      'After missing Essay by a single mark, your nerves are frayed. A premier bank just offered you a shiny PKR 180k/month MTO track—starting Monday.',
    narratorPrompt:
      'Take the guaranteed paycheck, or put every chip back on the 1.8 percent roulette wheel?',
    choices: [
      {
        id: 'all_chips_css',
        label: 'Decline the Bank—Go All-In for Allocation',
        sublabel: 'Zero plan B, nuclear focus on English Essay & Precis',
        tag: '+APPROVAL • -NET WORTH',
        effects: {
          netWorthDelta: -350_000,
          familyApprovalDelta: 10,
          sanityDelta: -8,
          freedomDelta: 4,
        },
        outcomeText:
          'Burning plan B terrified everyone—until your name printed near the top of the PAS allocation sheet.',
        voiceReaction: {
          persona: 'parent',
          text: 'Himmat na haro beta! Allah mehnat kabhi zaya nahi karta—is baar zaroor hoga!',
        },
        sfx: 'levelup',
      },
      {
        id: 'bank_plus_weekend_css',
        label: 'Take the 180k Job & Prep CSS Nights/Weekends',
        sublabel: 'Financial dignity secured; sleep schedule permanently sacrificed',
        tag: '+PKR 1.8L/MO • -SLEEP',
        effects: {
          monthlyIncomeDelta: 120_000,
          netWorthDelta: 1_200_000,
          sleepDelta: -0.9,
          sanityDelta: -6,
          freedomDelta: 8,
        },
        outcomeText:
          'Banking by day, Dawn editorials by midnight. Exhausting beyond belief—yet walking into the viva financially independent made you fearless.',
        voiceReaction: {
          persona: 'future_you',
          text: 'Having your own salary killed the desperation in the interview room. Best hedge you ever made.',
        },
        sfx: 'cash',
      },
      {
        id: 'negotiate_deferral',
        label: 'Negotiate a 6-Month Deferred Joining Date',
        sublabel: 'Sit the February exams calmly, keep the corporate backup locked',
        tag: '+SANITY • +STRATEGY',
        effects: {
          netWorthDelta: 400_000,
          sanityDelta: 9,
          sleepDelta: 0.4,
          freedomDelta: 7,
        },
        outcomeText:
          'HR respected your honesty and held the seat—lifting a 500-kilo anxiety boulder right off your shoulders.',
        voiceReaction: {
          persona: 'narrator',
          text: 'Pure diplomatic judo before you even passed the exam. Definitely officer material.',
        },
        sfx: 'chai',
      },
    ],
  },

  {
    id: 'startup_cofounder_drama',
    triggerAge: 22,
    paths: ['startup'],
    badge: 'CAP TABLE WARFARE',
    title: 'Co-Founder Demands 50% Equity After 4 Months of Zero Commits',
    description:
      'Your university best friend hasn’t pushed code or closed a single user since October—yet just put "Co-Founder" in his Instagram bio and demands equal shares before investors sign.',
    narratorPrompt:
      'An uncomfortable chai conversation tonight, or a fatal lawsuit three years from now?',
    choices: [
      {
        id: 'four_year_vesting',
        label: 'Enforce Strict 4-Year Vesting & 1-Year Cliff',
        sublabel: 'Awkward dinner now, bulletproof cap table forever',
        tag: '+NET WORTH • +FREEDOM',
        effects: {
          netWorthDelta: 8_500_000,
          freedomDelta: 10,
          sanityDelta: 4,
        },
        outcomeText:
          'He sulked for two weeks, then voluntarily stepped down cleanly. Your Seed investors later thanked you for saving the company.',
        voiceReaction: {
          persona: 'future_you',
          text: 'That single awkward conversation just saved you eight crore in dead equity.',
        },
        sfx: 'levelup',
      },
      {
        id: 'clean_buyout',
        label: 'Offer a Clean PKR 5L Cash Buyout + Hug',
        sublabel: 'Keep the friendship intact and own 100% of the rocketship',
        tag: '-PKR 5L • +PEACE',
        effects: {
          netWorthDelta: 5_000_000,
          sanityDelta: 8,
          freedomDelta: 8,
        },
        outcomeText:
          'Expensive in the moment, priceless long-term. You stayed best friends AND kept your cap table spotless.',
        voiceReaction: {
          persona: 'narrator',
          text: 'Friendship preserved, cap table clean, zero legal landmines. Rare founder maturity.',
        },
        sfx: 'chai',
      },
      {
        id: 'avoid_conflict',
        label: 'Avoid Awkwardness & Sign 50/50 Anyway',
        sublabel: 'Save the vibe tonight; inherit a ticking time bomb',
        tag: '-NET WORTH • -SANITY',
        effects: {
          netWorthDelta: -18_000_000,
          sanityDelta: -15,
          freedomDelta: -12,
        },
        outcomeText:
          'Two years later, investors paused your term sheet over "dead equity" and forced a painful, expensive restructuring.',
        voiceReaction: {
          persona: 'narrator',
          text: 'Politeness on a cap table is the most expensive luxury in entrepreneurship.',
        },
        sfx: 'doom',
      },
    ],
  },

  // ======================== AGE 23 (UNIVERSAL LINKEDIN ENVY) ========================
  {
    id: 'all_linkedin_spiral',
    triggerAge: 23,
    paths: 'all',
    badge: '3:00 AM DOOMSCROLL',
    title: 'LinkedIn "Humbled & Thrilled to Announce" Envy Spiral',
    description:
      'The classmate who copied your semester lab assignments just posted a glowing selfie from Zurich: "Humbled to join Big Tech!" Meanwhile you are eating cold naan in the dark.',
    narratorPrompt:
      'Three AM. Blue screen light on your face. Envy can poison you—or turn into rocket fuel.',
    choices: [
      {
        id: 'mute_deep_work',
        label: 'Delete the App for 90 Days & Lock In',
        sublabel: 'Channel pure silent discipline into your own craft',
        tag: '+SANITY • +FREEDOM',
        effects: {
          sanityDelta: 11,
          freedomDelta: 8,
          sleepDelta: 0.5,
          monthlyIncomeDelta: 65_000,
        },
        outcomeText:
          'Ninety days of zero comparison did more for your career and mental clarity than two years of scrolling.',
        voiceReaction: {
          persona: 'future_you',
          text: 'Nobody posts their 3 AM panic attacks on LinkedIn. Best mute button you ever pressed.',
        },
        sfx: 'levelup',
      },
      {
        id: 'dm_for_referral',
        label: 'Swallow Ego & DM Him Genuinely for Intel',
        sublabel: 'Congratulate him warmly and ask how he cracked the loop',
        tag: '+VISA • +NETWORK',
        effects: {
          visaDelta: 9,
          monthlyIncomeDelta: 95_000,
          sanityDelta: 4,
        },
        outcomeText:
          'Shockingly, he replied with his entire prep doc AND offered an internal referral whenever you are ready.',
        voiceReaction: {
          persona: 'narrator',
          text: 'Turning jealousy into curiosity just unlocked a cheat code. Zero ego, maximum upside.',
        },
        sfx: 'cash',
      },
      {
        id: 'cringe_essay_post',
        label: 'Write a 600-Word "Why I Reject Linear Success" Post',
        sublabel: 'Add 14 line breaks and "Agree? 👇" at the bottom',
        tag: '-SANITY • CHAOS',
        effects: {
          sanityDelta: -7,
          familyApprovalDelta: 3,
          freedomDelta: -2,
        },
        outcomeText:
          'It got 84 likes (mostly uncles and bots), and you cringed physically whenever you remembered it for the next four years.',
        voiceReaction: {
          persona: 'narrator',
          text: 'Fourteen single-sentence paragraphs ending with "Agree?" Your future self wants to delete your account.',
        },
        sfx: 'glitch',
      },
    ],
  },

  // ======================== AGE 24 (PATH-SPECIFIC + UNIVERSAL MAMU) ========================
  {
    id: 'cs_overemployed_temptation',
    triggerAge: 24,
    paths: ['cs_remote'],
    badge: 'FORBIDDEN GLITCH',
    title: 'The "Two Remote US Jobs Simultaneously" Temptation',
    description:
      'Your $3.8k/month remote job only takes 3 focused hours a day. Another US startup just offered $4.2k/month async. Both use Slack. Your greed meter is vibrating audibly.',
    narratorPrompt:
      'Dual laptops, twenty-two lakh a month, and permanent meeting-overlap paranoia. Dare you?',
    choices: [
      {
        id: 'dual_laptop_quant',
        label: 'Run Dual Laptops—Print PKR 22L/Month!',
        sublabel: 'Two muted Zoom calls at once; maximum cash, maximum adrenaline',
        tag: '+PKR 6L/MO • -SANITY',
        effects: {
          monthlyIncomeDelta: 620_000,
          netWorthDelta: 8_500_000,
          sanityDelta: -16,
          sleepDelta: -1.1,
        },
        outcomeText:
          'You survived eleven wild months of dual Slack notifications, stacked an extra 85 Lakh, and nearly aged five years in the process.',
        voiceReaction: {
          persona: 'narrator',
          text: 'Two Silicon Valley paychecks hitting one Pakistani bedroom. Your heart rate may never return to normal, though.',
        },
        sfx: 'cash',
      },
      {
        id: 'stay_loyal_equity',
        label: 'Stay Singular, Negotiate Raise & Equity',
        sublabel: 'Protect your reputation, sleep 7.5 hours, and launch a micro-SaaS',
        tag: '+SANITY • +FREEDOM',
        effects: {
          monthlyIncomeDelta: 180_000,
          netWorthDelta: 2_500_000,
          sanityDelta: 10,
          freedomDelta: 9,
          sleepDelta: 0.6,
        },
        outcomeText:
          'Zero anxiety, promoted to Staff Engineer, and your evening side product quietly became an asset you actually own.',
        voiceReaction: {
          persona: 'future_you',
          text: 'Peace of mind and clean equity always outlast stress-money.',
        },
        sfx: 'levelup',
      },
      {
        id: 'transparent_advisory',
        label: 'Pitch Offer #2 as a Legal Weekend Advisory Retainer',
        sublabel: 'Full transparency, $1.5k/mo bonus, zero paranoia',
        tag: '+PKR 4.2L/MO • CLEAN',
        effects: {
          monthlyIncomeDelta: 380_000,
          netWorthDelta: 4_200_000,
          sanityDelta: 4,
          freedomDelta: 5,
        },
        outcomeText:
          'Both CTOs loved the honesty. Extra $1.5k/month completely above board, zero heart attacks.',
        voiceReaction: {
          persona: 'narrator',
          text: 'High-trust negotiation beats sneaky double-booking every single day of the week.',
        },
        sfx: 'cash',
      },
    ],
  },

  {
    id: 'abroad_home_vs_visa',
    triggerAge: 24,
    paths: ['abroad'],
    badge: 'HEART VS PASSPORT',
    title: 'Ammi’s Surgery vs Crucial Visa Renewal Lock-In',
    description:
      'Ammi needs an urgent minor procedure in Lahore right during your 6-week work permit renewal window. Leaving the country before stamping could void your application.',
    narratorPrompt:
      'The cruelest tax of living abroad just arrived on your WhatsApp screen.',
    choices: [
      {
        id: 'fly_home_now',
        label: 'Book Tonight’s Flight—Family Beats Every Visa',
        sublabel: 'Hold Ammi’s hand in Lahore, deal with embassy re-filing later',
        tag: '+APPROVAL • -VISA',
        effects: {
          familyApprovalDelta: 14,
          sanityDelta: 8,
          visaDelta: -12,
          netWorthDelta: -950_000,
        },
        outcomeText:
          'Re-stamping cost extra months and cash, yet sitting beside Ammi’s hospital bed left zero regret in your soul.',
        voiceReaction: {
          persona: 'parent',
          text: 'Tum aa gaye beta... tumhe dekh kar hi meri aadhi bimari theek ho gayi.',
        },
        sfx: 'chai',
      },
      {
        id: 'compassionate_remote',
        label: 'Negotiate Expedited Biometrics + Compassionate Remote',
        sublabel: 'Pay priority immigration fee & work 3 weeks from Lahore',
        tag: '+SMART • -PKR 4.5L',
        effects: {
          netWorthDelta: -450_000,
          familyApprovalDelta: 10,
          sanityDelta: 6,
          visaDelta: 2,
        },
        outcomeText:
          'Your manager stepped up like a legend, priority stamping cleared in 72 hours, and you made it home before surgery morning.',
        voiceReaction: {
          persona: 'future_you',
          text: 'Never be afraid to ask human beings for humanity. Sometimes the system actually bends.',
        },
        sfx: 'levelup',
      },
      {
        id: 'fund_top_care_wait',
        label: 'Fund VIP Care Remotely & Fly Right After Stamping',
        sublabel: 'Cover every private hospital bill, stay on FaceTime, fly day 1',
        tag: '+VISA • -SANITY',
        effects: {
          netWorthDelta: -600_000,
          visaDelta: 6,
          sanityDelta: -8,
          familyApprovalDelta: 4,
        },
        outcomeText:
          'The procedure went smoothly with the best surgeons in town—though staring at airport departure screens for three weeks broke your heart a little.',
        voiceReaction: {
          persona: 'narrator',
          text: 'The invisible price of diaspora life: wiring care across six thousand kilometers.',
        },
        sfx: 'chai',
      },
    ],
  },

  {
    id: 'mbbs_housejob_politics',
    triggerAge: 24,
    paths: ['mbbs'],
    badge: 'WARD POLITICS',
    title: 'Senior Registrar Dumps the 36-Hour Eid Call on You',
    description:
      'You haven’t spent Eid at home in two years. The senior grins and swaps your name onto the brutal Emergency roster so he can fly to Karachi.',
    narratorPrompt:
      'Swallow the exploitation for a recommendation letter, or draw a spine-straight line?',
    choices: [
      {
        id: 'smart_trade',
        label: 'Counter-Trade: Eid Day 1 for 6 Study Days Off',
        sublabel: 'Turn his favor into protected USMLE/FCPS prep leave',
        tag: '+STRATEGY • +VISA',
        effects: {
          visaDelta: 8,
          sanityDelta: 5,
          freedomDelta: 6,
        },
        outcomeText:
          'He agreed instantly. You survived one chaotic Eid ER shift and gained six uninterrupted study days that pushed your score over the top.',
        voiceReaction: {
          persona: 'future_you',
          text: 'Never give away your time for free—always trade up. Brilliant ward diplomacy.',
        },
        sfx: 'levelup',
      },
      {
        id: 'push_back_roster',
        label: 'Cite the Official MS Roster & Go Home for Eid',
        sublabel: 'Protect your mental health and eat sheer khurma with Ammi',
        tag: '+SANITY • +SLEEP',
        effects: {
          sanityDelta: 11,
          familyApprovalDelta: 7,
          sleepDelta: 0.6,
          freedomDelta: 7,
        },
        outcomeText:
          'The registrar grumbled for a week, yet silently respected you forever—and waking up at home on Eid morning healed your soul.',
        voiceReaction: {
          persona: 'parent',
          text: 'Eid mubarak mera doctor! Do saal baad ghar mein raunaq lagi hai!',
        },
        sfx: 'chai',
      },
      {
        id: 'absorb_double_shift',
        label: 'Absorb the 36-Hour Shift Silently for Goodwill',
        sublabel: 'Earn a glowing consultant reference at peak exhaustion',
        tag: '+VISA • -SLEEP',
        effects: {
          visaDelta: 9,
          sanityDelta: -11,
          sleepDelta: -0.7,
        },
        outcomeText:
          'You nearly fell asleep standing up by hour 33, yet the Department Head personally praised your grit in your fellowship letter.',
        voiceReaction: {
          persona: 'narrator',
          text: 'Thirty-six hours without horizontal gravity. Your stamina now borders on mythological.',
        },
        sfx: 'doom',
      },
    ],
  },

  {
    id: 'all_crypto_uncle',
    triggerAge: 24,
    paths: 'all',
    badge: 'FINANCIAL LABYRINTH',
    title: 'Mamu’s "400% Guaranteed" Ring Road File vs Boring Index Funds',
    description:
      'You finally stacked real savings. Suddenly Mamu whispers about a secret Ring Road housing file—while your university friend swears an AI meme coin will 10x before Fajr.',
    narratorPrompt:
      'Pakistani plot-file adrenaline, crypto roulette, or painfully boring compounding?',
    choices: [
      {
        id: 'boring_compounding',
        label: 'Park It in T-Bills, Global ETFs & USD Reserve',
        sublabel: 'Zero WhatsApp hype, relentless silent wealth compounding',
        tag: '+NET WORTH • +SANITY',
        effects: {
          netWorthDelta: 2_800_000,
          sanityDelta: 8,
          freedomDelta: 6,
        },
        outcomeText:
          'Two years later the meme coin rugged and the housing society faced an LDA stay order—while your boring portfolio quietly grew 42%.',
        voiceReaction: {
          persona: 'future_you',
          text: 'Boring wealth beats exciting bankruptcy ten times out of ten.',
        },
        sfx: 'cash',
      },
      {
        id: 'ring_road_plot',
        label: 'YOLO Half into Mamu’s Ring Road Plot File',
        sublabel: 'Pure Pakistani real-estate adrenaline—boom or litigation',
        tag: 'HIGH ROLL • +APPROVAL',
        effects: {
          netWorthDelta: 1_500_000,
          familyApprovalDelta: 8,
          sanityDelta: -5,
        },
        outcomeText:
          'After 18 months of heartburn and three society transfer queues, a new interchange actually got built—and you exited cleanly in profit!',
        voiceReaction: {
          persona: 'parent',
          text: 'Maine kaha tha na zameen kabhi dhoka nahi deti! Mamu ko mithai bhejo!',
        },
        sfx: 'cash',
      },
      {
        id: 'invest_in_self',
        label: 'Buy Mamu Mithai & Invest in Your Own Gear/Skills',
        sublabel: 'Upgrade laptop, health, mentors & asymmetric career leverage',
        tag: '+INCOME • +FREEDOM',
        effects: {
          monthlyIncomeDelta: 140_000,
          freedomDelta: 8,
          sanityDelta: 6,
        },
        outcomeText:
          'Zero financial scams touched you, and upgrading your core leverage multiplied your earning power every month afterward.',
        voiceReaction: {
          persona: 'narrator',
          text: 'The highest-ROI asset in your twenties is always sitting in your own chair.',
        },
        sfx: 'levelup',
      },
    ],
  },

  // ======================== AGE 25 (CSS + STARTUP HIGH STAKES) ========================
  {
    id: 'css_political_file',
    triggerAge: 25,
    paths: ['css'],
    badge: 'CONSCIENCE BOSS FIGHT',
    title: 'The 11 PM Phone Call Over an Illegal Housing Society File',
    description:
      'As Assistant Commissioner, a powerful local MPA rings your personal cell "just checking" on an illegal agricultural-land conversion file waiting for your stamp.',
    narratorPrompt:
      'One ink stroke buys comfort and favor. Refusing buys an instant transfer—and a spotless mirror.',
    choices: [
      {
        id: 'reject_clean_ink',
        label: 'Reject in Bold Black Ink & Take the OSD Transfer',
        sublabel: 'Zero compromise—let the newspaper write whatever it wants',
        tag: '+SANITY • +LEGEND',
        effects: {
          sanityDelta: 14,
          familyApprovalDelta: 8,
          freedomDelta: 8,
          monthlyIncomeDelta: -20_000,
        },
        outcomeText:
          'You were transferred by 9:15 AM—and local farmers lined the road outside your office holding flowers. Your name became synonymous with integrity.',
        voiceReaction: {
          persona: 'future_you',
          text: 'Transfers last six months; a clean conscience lasts your entire life. Proud of you, officer.',
        },
        sfx: 'levelup',
      },
      {
        id: 'chief_secretary_audit',
        label: 'Escalate Formally With Full Written Audit Trail',
        sublabel: 'Copy the Chief Secretary & anti-corruption wing by the book',
        tag: '+STRATEGY • +PRESTIGE',
        effects: {
          sanityDelta: 9,
          familyApprovalDelta: 6,
          visaDelta: 8,
        },
        outcomeText:
          'Putting everything on official record neutralized the pressure overnight—and caught the eye of senior reformers in Islamabad.',
        voiceReaction: {
          persona: 'narrator',
          text: 'Weaponized paperwork. The most devastating martial art in civil service history.',
        },
        sfx: 'levelup',
      },
      {
        id: 'bureaucratic_purgatory',
        label: 'Bury It in an 18-Month Inter-Departmental Committee',
        sublabel: 'Say "we are examining statutes" until the MPA forgets it exists',
        tag: '+SURVIVAL • MASTER CSP',
        effects: {
          sanityDelta: 5,
          freedomDelta: 6,
          monthlyIncomeDelta: 30_000,
        },
        outcomeText:
          'You saved the farmland, avoided an OSD transfer, and unlocked the secret grandmaster tier of Pakistani bureaucracy.',
        voiceReaction: {
          persona: 'narrator',
          text: 'Three sub-committees and one missing NOC later, the illegal scheme quietly dissolved into thin air.',
        },
        sfx: 'chai',
      },
    ],
  },

  {
    id: 'startup_predatory_termsheet',
    triggerAge: 25,
    paths: ['startup'],
    badge: 'TERM SHEET DUEL',
    title: 'Predatory VC Term Sheet vs Bootstrapped Ramen Rocket',
    description:
      'A slick investor offers $350k cash—demanding 38% equity, full board veto, and a flashy Gulberg office. Meanwhile your SaaS just crossed $14k MRR organically.',
    narratorPrompt:
      'Take shiny diluted cash today, or keep sovereign control of your rocketship?',
    choices: [
      {
        id: 'reject_shark',
        label: 'Walk Out & Bootstrap to $100k MRR Sovereign',
        sublabel: 'Keep 100% ownership, grow from real customer revenue',
        tag: '+PKR 4Cr EQUITY • +FREEDOM',
        effects: {
          netWorthDelta: 40_000_000,
          freedomDelta: 14,
          sanityDelta: 9,
        },
        outcomeText:
          'Turning down bad money gave you unstoppable focus. Twelve months later global Tier-1 funds chased YOU at 4x the valuation.',
        voiceReaction: {
          persona: 'future_you',
          text: 'Walking away from a 38% shark sheet was the sharpest business move of your twenties.',
        },
        sfx: 'cash',
      },
      {
        id: 'counter_12_percent',
        label: 'Counter Coldly: 12% Max, Clean SAFE, Take It or Leave It',
        sublabel: 'Show them real unit economics and let silence do the talking',
        tag: '+FUEL • +POWER',
        effects: {
          netWorthDelta: 22_000_000,
          monthlyIncomeDelta: 250_000,
          freedomDelta: 6,
        },
        outcomeText:
          'They blinked first and settled at 14% on founder-friendly terms—giving you rocket fuel without handing over the cockpit.',
        voiceReaction: {
          persona: 'narrator',
          text: 'Ice in your veins across a Gulberg espresso table. You just out-negotiated a room twice your age.',
        },
        sfx: 'levelup',
      },
      {
        id: 'take_cash_blitz',
        label: 'Sign Fast & Blitz-Scale Before Clones Appear',
        sublabel: 'Big press release, massive hiring spree, heavy investor breathing',
        tag: '-FREEDOM • -SANITY',
        effects: {
          netWorthDelta: -25_000_000,
          freedomDelta: -14,
          sanityDelta: -10,
          familyApprovalDelta: 6,
        },
        outcomeText:
          'The TechCrunch headline looked awesome on Abba’s WhatsApp, though spending every Friday defending burn-rate slides drained your joy.',
        voiceReaction: {
          persona: 'narrator',
          text: 'Congratulations—you quit your 9-to-5 so you could report to three board members seven days a week.',
        },
        sfx: 'doom',
      },
    ],
  },

  // ======================== AGE 27 (UNIVERSAL QUARTER-LIFE ROOFTOP CHECK-IN) ========================
  {
    id: 'all_quarter_life_crisis',
    triggerAge: 27,
    paths: 'all',
    badge: 'ROOFTOP AT DUSK',
    title: 'The Age-27 Terrace Check-In: Whose Scoreboard Are You Playing?',
    description:
      'Half your FSc class is married with toddlers, a quarter live in Toronto, and one guy started a crypto podcast. You stand on the terrace with evening chai asking what the final stretch of your 20s is really for.',
    narratorPrompt:
      'One year left until twenty-eight. Decide what actually matters before the decade closes.',
    choices: [
      {
        id: 'retire_parents',
        label: 'Lock In & Retire Your Parents Ahead of Schedule',
        sublabel: 'Pay off every family burden & build generational calm',
        tag: '+APPROVAL • +NET WORTH',
        effects: {
          netWorthDelta: 4_500_000,
          familyApprovalDelta: 12,
          sanityDelta: 6,
        },
        outcomeText:
          'Handing Abba the keys and telling him he never has to stress over bills again became the single proudest moment of your twenties.',
        voiceReaction: {
          persona: 'parent',
          text: 'Beta, aaj hamari saari zindagi ki mehnat wasool ho gayi. Allah tumhe hamesha khush rakhe.',
        },
        sfx: 'levelup',
      },
      {
        id: 'skardu_sabbatical',
        label: 'Take a 3-Week Offline Reset in Skardu & Hunza',
        sublabel: 'Zero Slack, glacier rivers, woodfire chai, full nervous-system heal',
        tag: '+SANITY • +SLEEP • +FREEDOM',
        effects: {
          netWorthDelta: -280_000,
          sanityDelta: 16,
          freedomDelta: 12,
          sleepDelta: 1.0,
        },
        outcomeText:
          'Watching stars above Shangrila with zero notifications rewired your brain. You returned sharper, calmer, and finally present in your own life.',
        voiceReaction: {
          persona: 'future_you',
          text: 'You cannot pour from an empty cup. Those mountain mornings gave you back your twenties.',
        },
        sfx: 'chai',
      },
      {
        id: 'invest_relationships',
        label: 'Drop the Comparison Game—Invest in People You Love',
        sublabel: 'Dinner with old friends, healthy routines, zero status traps',
        tag: '+BALANCE • +JOY',
        effects: {
          sanityDelta: 12,
          familyApprovalDelta: 7,
          freedomDelta: 8,
          sleepDelta: 0.6,
        },
        outcomeText:
          'You stopped running someone else’s race and realized you were already standing inside the life your 18-year-old self prayed for.',
        voiceReaction: {
          persona: 'narrator',
          text: 'Plot twist: winning your twenties was never about impressing the drawing room. It was about liking who you became.',
        },
        sfx: 'levelup',
      },
    ],
  },
];

export function getDilemmaForAge(
  pathId: CareerPathId,
  age: number,
  seenIds: string[]
): DilemmaEvent | null {
  const seen = new Set(seenIds);

  // 1. Prioritize path-specific dilemma for this exact age
  const pathSpecific = DILEMMAS.find(
    (d) =>
      d.triggerAge === age &&
      d.paths !== 'all' &&
      d.paths.includes(pathId) &&
      !seen.has(d.id)
  );
  if (pathSpecific) {
    return pathSpecific;
  }

  // 2. Fall back to universal ('all') dilemma for this age
  const universal = DILEMMAS.find(
    (d) => d.triggerAge === age && d.paths === 'all' && !seen.has(d.id)
  );
  return universal ?? null;
}
