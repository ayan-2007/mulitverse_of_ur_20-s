// The whole script: seven forks, fourteen roads, and the small things between them.

export type BiomeId = 'fields' | 'village' | 'bazaar' | 'towers' | 'snow' | 'coast' | 'orchard' | 'gulmohar' | 'desert' | 'lake' | 'pass';

export interface Option {
  urdu: string;
  sign: string;
  /** What happens to you. */
  line: string;
  /** What happens to the other you, who took this road instead. */
  other: string;
  /** Fragment for the summit: "This one ___, ___, ___." */
  past: string;
  motif: string;
  biome: BiomeId;
}
export interface Fork { age: number; left: Option; right: Option; }

export const FORKS: Fork[] = [
  {
    age: 18,
    left: { urdu: 'گھر', sign: 'Stay home', motif: 'rose', biome: 'village', past: 'stayed home',
      line: 'You stay. Ammi makes aloo parathas and says nothing.',
      other: 'The other you stayed. They know every name on the street.' },
    right: { urdu: 'شہر', sign: 'Leave for the city', motif: 'eagle', biome: 'bazaar', past: 'left for the city',
      line: 'Two bags, one jar of achaar, and a hostel room with no fan.',
      other: 'The other you left. They call on Sundays. Then, on some Sundays.' },
  },
  {
    age: 22,
    left: { urdu: 'نوکری', sign: 'Take the safe job', motif: 'clock', biome: 'towers', past: 'took the safe job',
      line: 'The salary lands on the first. Abba tells the whole mosque.',
      other: 'The other you took the job. Their rent has never been late.' },
    right: { urdu: 'جنون', sign: 'Chase the mad idea', motif: 'kite', biome: 'bazaar', past: 'chased the mad idea',
      line: 'It nearly works. Then it doesn’t. Then, one Tuesday, it does.',
      other: 'The other you chased it. Broke twice. Bored never.' },
  },
  {
    age: 27,
    left: { urdu: 'شمال', sign: 'Go north', motif: 'plane', biome: 'snow', past: 'went north',
      line: 'One school, one heater, forty children. You meant to stay a year.',
      other: 'The other you went north. They can smell snow a day before it falls.' },
    right: { urdu: 'جنوب', sign: 'Go south', motif: 'minar', biome: 'coast', past: 'went south',
      line: 'The lights go out. You keep working by phone torch, with the sea outside.',
      other: 'The other you went south. There is still sand in everything they own.' },
  },
  {
    age: 31,
    left: { urdu: 'ان کی پسند', sign: 'Marry their choice', motif: 'parrots', biome: 'orchard', past: 'said yes over tea and samosas',
      line: 'You meet over tea and samosas. By winter you finish each other’s sentences.',
      other: 'The other you said yes over samosas. It surprised everyone, mostly them.' },
    right: { urdu: 'اپنی پسند', sign: 'Marry your choice', motif: 'heart', biome: 'gulmohar', past: 'married for love',
      line: 'It takes two years and one stubborn uncle. He dances the longest at the wedding.',
      other: 'The other you fought for it. Two years, one uncle, one enormous wedding.' },
  },
  {
    age: 38,
    left: { urdu: 'کام', sign: 'Stay late', motif: 'eyes', biome: 'towers', past: 'stayed late',
      line: 'You buy the big house. You mostly see it at night.',
      other: 'The other you stayed late. Their name is on a door.' },
    right: { urdu: 'گھر والے', sign: 'Home before dark', motif: 'teapot', biome: 'village', past: 'went home before dark',
      line: 'You miss a promotion. You don’t miss the first bicycle ride.',
      other: 'The other you left at five. Someone small runs to the gate every day.' },
  },
  {
    age: 52,
    left: { urdu: 'بیچ دو', sign: 'Sell Abba’s house', motif: 'key', biome: 'desert', past: 'sold Abba’s house',
      line: 'You lock the door. Then you stand there a while.',
      other: 'The other you sold it. The new people painted the gate green.' },
    right: { urdu: 'رکھ لو', sign: 'Keep Abba’s house', motif: 'lamp', biome: 'lake', past: 'kept Abba’s house',
      line: 'The roof leaks. The mango tree doesn’t know anyone has gone.',
      other: 'The other you kept the house. There are still too many mangoes.' },
  },
  {
    age: 64,
    left: { urdu: 'چلتے رہو', sign: 'Keep the keys', motif: 'moonroad', biome: 'pass', past: 'never stopped driving',
      line: 'One more trip, you say. You have said that for years.',
      other: 'The other you is still driving. Nobody can get the keys off them.' },
    right: { urdu: 'چابی دے دو', sign: 'Hand over the keys', motif: 'tree', biome: 'pass', past: 'handed over the keys',
      line: 'They drive too fast. So did you.',
      other: 'The other you gave the keys away, and comments from the passenger seat.' },
  },
];

/** Where each stretch of road really is, and what you hear there. */
export const PLACES: Record<BiomeId, { name: string; urdu: string; song: string }> = {
  fields: { name: 'Punjab', urdu: 'پنجاب', song: 'boliyan from a tractor, two fields over' },
  village: { name: 'Multan', urdu: 'ملتان', song: 'a malang singing at the shrine' },
  bazaar: { name: 'Lahore', urdu: 'لاہور', song: 'qawwali, two streets away' },
  towers: { name: 'Karachi', urdu: 'کراچی', song: 'dhamaal under a flyover' },
  snow: { name: 'Skardu', urdu: 'سکردو', song: 'men calling a dance in the snow' },
  coast: { name: 'Makran', urdu: 'مکران', song: 'a fisherman’s zahirok' },
  orchard: { name: 'Hunza', urdu: 'ہنزہ', song: 'surnai and drums, somebody’s wedding' },
  gulmohar: { name: 'Islamabad', urdu: 'اسلام آباد', song: 'aunties singing at a dholki' },
  desert: { name: 'Cholistan', urdu: 'چولستان', song: 'one voice, a long way off' },
  lake: { name: 'Gojal', urdu: 'گوجال', song: 'a lullaby across the water' },
  pass: { name: 'Khunjerab', urdu: 'خنجراب', song: 'your own humming' },
};

export const START_AGE = 16;
export const END_AGE = 71;

export const VERSES: [number, string][] = [
  [0, 'ماں کی دعا جنت کی ہوا'],
  [2, 'پپو یار تنگ نہ کر'],
  [4, 'دیکھ مگر پیار سے'],
  [7, 'ستاروں سے آگے جہاں اور بھی ہیں'], // Iqbal, public domain
];

/** One memory per garland, four garlands per stretch of road. */
export const MEMORIES: string[][] = [
  ['cricket until the streetlight came on', 'mangoes in a bucket of ice', 'Eid morning, new shoes', 'cousins asleep in one long row'],
  ['the first room that was only yours', 'gol gappay, far too spicy', 'chai at 2am with someone who got it', 'load-shedding, everyone on the roof'],
  ['the last seat on the bus', 'Abba laughing at his own joke', 'halwa puri, no plans', 'a song everyone in the car knew'],
  ['snow or sea, seen for the first time', 'a voice note you kept', 'your name in someone’s dua', 'the smell of the first rain'],
  ['mehndi still on your hands', 'chand raat traffic, windows down', 'a cup of tea you didn’t ask for', 'learning which stair creaks'],
  ['a tooth under a pillow', 'a drawing of you with four fingers', 'falling asleep mid-story', 'Ammi teaching them your song'],
  ['Abba’s watch, still running', 'an old friend, same bad jokes', 'nowhere to be by nine', 'the recipe finally tasting right'],
  ['a small hand in yours', 'every star, no phone', 'someone telling your stories wrong', 'the engine, warm, ticking'],
];
