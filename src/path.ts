// The road as pure maths: x as a function of distance s. Forks shift the centre line smoothly.
import { FORKS, START_AGE, END_AGE, type BiomeId } from './story.ts';

export const START = 440;
const GAP = 520;
export const forkAt = (i: number) => START + 430 + i * GAP;
export const END = forkAt(FORKS.length - 1) + 660;
const SPREAD = 62;
const RUN = 260;

/** -1 left, 1 right, in the order they were chosen. */
export const turns: number[] = [];

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const curve = (s: number) => 13 * Math.sin(s * 0.0061) + 6 * Math.sin(s * 0.0143 + 1);
export const rise = (s: number) => 1.6 * Math.sin(s * 0.0088);
const shift = (i: number, s: number) => SPREAD * smooth(forkAt(i), forkAt(i) + RUN, s);

/** Centre of the road taken. `dir` asks about a branch of the last fork reached instead. */
export function centre(s: number, i = turns.length, dir = 0) {
  let x = curve(s);
  for (let k = 0; k < Math.min(i, turns.length); k++) x += turns[k] * shift(k, s);
  return dir ? x + dir * shift(i, s) : x;
}
/** Middle of the terrain strip. Lags behind the forks so chunks built before and after a choice still meet. */
export const landCentre = (s: number) =>
  turns.reduce((x, d, k) => x + d * SPREAD * smooth(forkAt(k) + 350, forkAt(k) + 560, s), curve(s));

const biomeAfter = (k: number, dir: number): BiomeId => (k < 0 ? 'fields' : dir < 0 ? FORKS[k].left.biome : FORKS[k].right.biome);

export interface Road { x: number; from: BiomeId; to: BiomeId; t: number; dir: number; gap: number; taken: boolean }

/** Every road that exists at distance s: one normally, two around a fork. */
export function roads(s: number): Road[] {
  let k = -1;
  while (k + 1 < FORKS.length && s >= forkAt(k + 1)) k++;
  const before = (n: number) => biomeAfter(n, turns[n] ?? 1);
  if (k < 0) return [{ x: centre(s), from: 'fields', to: 'fields', t: 0, dir: 0, gap: 99, taken: true }];
  const chosen = turns[k];
  const t = smooth(forkAt(k) + 35, forkAt(k) + 95, s);
  const make = (dir: number): Road => ({ x: centre(s, k, dir), from: before(k - 1), to: biomeAfter(k, dir), t, dir, gap: 2 * shift(k, s), taken: dir === chosen });
  if (chosen && s > forkAt(k) + RUN + 110) return [{ ...make(chosen), gap: 99 }];
  return chosen === 1 ? [make(1), make(-1)] : [make(-1), make(1)];
}

const AGES: [number, number][] = [[START, START_AGE], ...FORKS.map((f, i): [number, number] => [forkAt(i), f.age]), [END, END_AGE]];
export function ageAt(s: number) {
  const i = clamp(AGES.findIndex(([d]) => d > s), 1, AGES.length - 1) || AGES.length - 1;
  if (s >= END) return END_AGE;
  const [a, x] = AGES[i - 1], [b, y] = AGES[i];
  return Math.floor(lerp(x, y, clamp((s - a) / (b - a))) + 1e-6);
}
