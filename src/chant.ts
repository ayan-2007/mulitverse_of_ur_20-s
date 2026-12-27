// The singing you pass on the road. No recordings and no speech engine: a throat, a mouth shape and a breath, for as many people as the place would have.
import type { BiomeId } from './story.ts';

/** `syllable:semitones:beats`. Pitches are pulled to the nearest note of the raag that is playing, so every song sits inside the score. */
interface Song { call: string; reply: string; lead: Who; all: Who; with?: Who; beat: string; far: number; band: number }
/** n people, `up` octaves, throat size, loudness, vibrato in cents. */
interface Who { n: number; up: number; size: number; v: number; vib: number }
const man: Who = { n: 1, up: 0, size: 1, v: 1, vib: 26 }, men: Who = { n: 5, up: 0, size: 1, v: 0.55, vib: 14 }, woman: Who = { n: 1, up: 1, size: 1.17, v: 0.8, vib: 20 }, women: Who = { n: 5, up: 1, size: 1.17, v: 0.42, vib: 12 };
const reed: Who = { n: 2, up: 1, size: 2, v: 0.34, vib: 30 }, bellows: Who = { n: 2, up: 0, size: 0.93, v: 0.3, vib: 0 }, bow: Who = { n: 1, up: 0, size: 1.3, v: 0.36, vib: 18 };

export const SONGS: Record<BiomeId, Song> = {
  // boliyan: one man throws a line, the ring throws it back
  fields: { lead: man, all: men, far: 0.45, band: 0.7, beat: 'D.xtD.x.', call: 'ho:12:3 o:11:1 ba:7:1 le:9:1 ba:7:1 le:5:1', reply: 'ba:4:1 le:5:1 ba:7:1 le:5:1 sha:4:1 va:2:1 sha:0:1 va:0:1' },
  village: { lead: man, all: men, far: 0.4, band: 0, beat: 'D.ctD.tc', call: 'a:7:3 a:8:1 a:7:2 a:4:2', reply: 'hu:0:2 hu:0:2 hu:4:2 hu:0:2' },
  bazaar: { lead: man, all: men, with: bellows, far: 0.3, band: 0.35, beat: 'X.x.X.x.', call: 'a:12:2 a:14:1 a:12:1 a:11:1 a:9:1 a:7:2', reply: 'a:7:1 a:9:1 a:7:1 a:5:1 a:4:2 a:0:2' },
  towers: { lead: man, all: men, far: 0.35, band: 0.35, beat: 'D.xDt.x.', call: 'ho:7:2 ja:9:1 ma:7:1 lo:5:4', reply: 'ho:4:2 ja:5:1 ma:4:1 lo:0:4' },
  snow: { lead: man, all: men, with: reed, far: 0.55, band: 0, beat: 'D..d..D.', call: 'ho:7:3 e:9:1 ho:7:4', reply: 'ho:4:3 e:2:1 ho:0:4' },
  coast: { lead: man, all: men, with: bow, far: 0.4, band: 0, beat: 'd...d...', call: 'a:12:3 li:10:1 lo:7:4', reply: 'a:7:2 li:5:1 lo:4:1 o:2:1 o:0:3' },
  orchard: { lead: man, all: men, with: reed, far: 0.45, band: 0, beat: 'D.tD.tDt', call: 'he:7:3 ho:9:3 he:7:2', reply: 'ho:5:3 he:4:3 ho:0:2' },
  gulmohar: { lead: woman, all: women, far: 0.3, band: 0.2, beat: 'x.xt.xt.', call: 'ma:7:1 hi:9:1 ya:7:2 ma:5:1 hi:7:1 ya:4:2', reply: 'o:2:1 ma:4:1 hi:5:1 ya:4:1 ya:2:1 ya:0:3' },
  desert: { lead: man, all: { ...man, v: 0.8 }, with: bow, far: 0.6, band: 0, beat: '........', call: 'a:12:4 a:10:1 a:12:1 a:7:2', reply: 'a:9:2 a:7:1 a:5:1 a:4:1 a:0:3' },
  lake: { lead: woman, all: { ...woman, n: 2, v: 0.5 }, far: 0.45, band: 0, beat: '........', call: 'lo:7:2 ri:5:2 lo:4:2 ri:5:2', reply: 'lo:4:1 o:2:1 ri:0:6' },
  pass: { lead: { ...man, v: 0.9, vib: 12 }, all: { ...man, v: 0.9, vib: 12 }, far: 0.2, band: 0, beat: '........', call: 'm:0:3 m:2:1 m:4:4', reply: 'm:5:2 m:4:1 m:2:1 m:0:4' },
};

/** Three resonances of the mouth for each vowel, then how loudly each of them (and the ring of an open throat) speaks. */
const MOUTH: Record<string, number[]> = { a: [720, 1180, 2600, 1, 0.85, 0.34, 0.26], o: [490, 860, 2500, 1, 0.5, 0.12, 0.12], u: [330, 760, 2350, 1, 0.24, 0.05, 0.04], e: [470, 1800, 2550, 1, 0.5, 0.4, 0.2], i: [310, 2150, 2900, 1, 0.34, 0.34, 0.2], m: [250, 1050, 2200, 0.9, 0.05, 0.015, 0] };
export interface Note { onset: string; vowel: string; semi: number; at: number; len: number }
export function parse(line: string): Note[] {
  let at = 0; return line.split(' ').map((w) => { const [syl, semi, beats] = w.split(':'), n: Note = { onset: syl.slice(0, -1), vowel: syl.slice(-1), semi: +semi, at, len: +beats }; at += n.len; return n; });
}
/** The note of the scale nearest to a pitch. */
export const snap = (semi: number, scale: number[]) => { let best = 0, d = 99; for (let o = -1; o < 3; o++) for (const s of scale) if (Math.abs(s + o * 12 - semi) < d) { d = Math.abs(s + o * 12 - semi); best = s + o * 12; } return best; };

const RATE = 100; // control points a second
/** One line, sung by a group. Everyone breathes, drifts and slides on their own. */
export function sing(ctx: AudioContext, noise: AudioBuffer, dest: (g: AudioNode, pan: number) => void, line: Note[], who: Who, t0: number, beat: number, sa: number, scale: number[], vol: number, reedy = false) {
  const end = line[line.length - 1], N = Math.ceil((end.at + end.len) * beat * RATE) + 12, len = N / RATE;
  for (let v = 0; v < who.n; v++) {
    const r = () => Math.random() * 2 - 1, solo = who.n === 1, off = solo ? 0 : r() * 0.028 + 0.03, size = who.size * (1 + (solo ? 0 : r() * 0.06)), tune = solo ? 0 : r() * 11, rate = 5 + r() * 0.5;
    const f = new Float32Array(N), g = new Float32Array(N), br = new Float32Array(N), F = MOUTH.a.map(() => new Float32Array(N)); let i = 0, pitch = snap(line[0].semi, scale) - 1.6, drift = 0, amp = 0, shake = 0; const m = [...MOUTH[line[0].vowel]];
    for (let k = 0; k < N; k++) {
      const t = k / RATE; while (i < line.length - 1 && t >= line[i + 1].at * beat) i++;
      const n = line[i], into = t - n.at * beat, left = (n.at + n.len) * beat - t, c = n.onset, voiced = 'lmrvj'.includes(c[0] ?? '-');
      const grace = !reedy && i > 0 && n.len > 1 && into < 0.085 ? 2.2 : solo && who.vib > 15 && n.len > 2 && Math.abs(into - n.len * beat * 0.62) < 0.05 ? 2.2 : 0; // touched from above, the way this music is sung
      pitch += (snap(n.semi + grace, scale) - pitch) * (reedy ? 0.4 : 0.16 + (into < 0.05 ? 0 : 0.05)); drift += r() * 1.6 - drift * 0.04;
      const wob = who.vib * Math.min(1, Math.max(0, (into - 0.28) * 2.2)) * Math.sin(t * rate * 6.283);
      f[k] = sa * 2 ** (who.up + pitch / 12 + (tune + drift + wob) / 1200);
      let a = i === line.length - 1 ? Math.min(1, Math.max(0, left / Math.min(0.5, n.len * beat * 0.5))) : 1; // the last note of a line is let go, not cut
      if (c && into < 0.075) a *= voiced ? 0.34 : 0.03; else if (!c && into < 0.05 && i > 0) a *= 0.8; a *= 0.86 + 0.14 * Math.min(1, into * 3);
      amp += (a - amp) * (a > amp ? 0.26 : 0.42); shake += (r() * 0.16 - shake) * 0.3; g[k] = amp * (1 + shake); br[k] = (c[0] === 'h' && into < 0.09 ? 0.1 : c === 'sh' && into < 0.08 ? 0.4 : reedy ? 0.004 : 0.012) * (0.3 + amp * 0.7);
      const M = MOUTH[c && voiced && into < 0.055 ? 'm' : c === 'y' && into < 0.09 ? 'i' : n.vowel]; for (let q = 0; q < 7; q++) { m[q] += (M[q] - m[q]) * 0.2; F[q][k] = q < 3 ? m[q] * size : m[q] * (q % 2 ? 1 : -1); }
    }
    g[N - 1] = br[N - 1] = 0; const T = t0 + off, o = ctx.createOscillator(), src = ctx.createGain(), sum = ctx.createGain(), hiss = ctx.createBufferSource(), hg = ctx.createGain();
    o.type = 'sawtooth'; o.frequency.setValueCurveAtTime(f, T, len); src.gain.value = 0; src.gain.setValueCurveAtTime(g, T, len); o.connect(src); hiss.buffer = noise; hiss.loop = true; hg.gain.value = 0; hg.gain.setValueCurveAtTime(br, T, len); hiss.connect(hg);
    const soft = ctx.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 1700; soft.Q.value = -7; src.connect(soft); // a throat is duller than a sawtooth
    for (let q = 0; q < 4; q++) { const b = ctx.createBiquadFilter(), bg = ctx.createGain(); b.type = 'bandpass'; if (q < 3) b.frequency.setValueCurveAtTime(F[q], T, len); else b.frequency.value = 3350 * size; b.Q.value = reedy ? 3 : [7, 9, 13, 11][q]; bg.gain.value = 0; bg.gain.setValueCurveAtTime(F[3 + q], T, len); soft.connect(b); hg.connect(b); b.connect(bg); bg.connect(sum); }
    const low = ctx.createGain(); low.gain.value = 0.12; soft.connect(low); low.connect(sum); sum.gain.value = who.v * vol; dest(sum, solo ? 0 : (v / (who.n - 1) - 0.5) * 0.9);
    o.start(T); hiss.start(T, Math.random()); o.stop(T + len); hiss.stop(T + len);
  }
}
