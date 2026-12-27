// The score, synthesised live. Each hour of the day plays the raag that belongs to it.
import type { BiomeId } from './story.ts';
import { SONGS, parse, sing } from './chant.ts';
import { clamp } from './path.ts';

const SA = 146.83; // D
const RAAG: [until: number, notes: number[]][] = [
  [-0.3, [0, 2, 4, 6, 7, 9, 11]], // title, dusk: Yaman
  [0.16, [0, 1, 4, 5, 7, 8, 11]], // dawn: Bhairav
  [0.5, [0, 2, 5, 7, 10]], //        noon: Sarang
  [0.76, [0, 2, 4, 6, 7, 9, 11]], // evening: Yaman
  [1.04, [0, 3, 5, 8, 10]], //       deep night: Malkauns
  [9, [0, 1, 3, 5, 7, 8, 10]], //    the last raag of any concert: Bhairavi
];
const BEAT = 60 / 86 / 2, VOICE = 0.46;

export function makeSound() {
  let ctx: AudioContext | null = null, out: GainNode, wet: GainNode, dry: GainNode, drums: GainNode, tone: BiquadFilterNode, engine: GainNode, hum: OscillatorNode[] = [], wind: GainNode;
  let step = 0, next = 0, scale = RAAG[0][1], muted = false, seed = 7;
  const mood = { drive: 0, hush: 0, bars: 0 }, plucks = new Map<number, AudioBuffer>(); let noiseB: AudioBuffer;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const hz = (deg: number, oct = 0) => { const n = scale.length, d = ((deg % n) + n) % n; return SA * 2 ** ((scale[d] + 12 * (Math.floor(deg / n) + oct)) / 12); };

  const pluckBuffer = (f: number, dur: number, damp: number, bright: number) => { // a plucked string, Karplus and Strong
    const sr = ctx!.sampleRate, n = Math.floor(sr * dur), b = ctx!.createBuffer(1, n, sr), d = b.getChannelData(0), P = Math.max(2, Math.round(sr / f)), ringB = new Float32Array(P); let lp = 0;
    for (let i = 0; i < P; i++) { lp += ((Math.random() * 2 - 1) - lp) * bright; ringB[i] = lp; }
    for (let i = 0, k = 0; i < n; i++) { const a = ringB[k], c = ringB[(k + 1) % P]; d[i] = a; ringB[k] = (a * 0.5 + c * 0.5) * damp; k = (k + 1) % P; }
    let peak = 0; for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(d[i])); for (let i = 0; i < n; i++) d[i] = (d[i] / peak) * Math.min(1, (n - i) / (sr * 0.15)); return b;
  };
  const to = (g: AudioNode, send: number, pan = 0) => { const p = ctx!.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(tone); const s = ctx!.createGain(); s.gain.value = send; p.connect(s); s.connect(wet); };
  const pluck = (f: number, t: number, vel: number, send = 0.35, pan = 0) => {
    const o = clamp(Math.round(Math.log2(f / SA) + 1), 0, 3), base = SA * 2 ** (o - 1);
    const s = ctx!.createBufferSource(), g = ctx!.createGain(); s.buffer = plucks.get(o)!; s.playbackRate.value = f / base; g.gain.value = vel; s.connect(g); to(g, send, pan); s.start(t);
  };
  const env = (g: AudioParam, t: number, a: number, peak: number, d: number) => { g.setValueAtTime(0.0001, t); g.exponentialRampToValueAtTime(peak, t + a); g.exponentialRampToValueAtTime(0.0001, t + a + d); };
  const hit = (t: number, f0: number, f1: number, dur: number, v: number, click: number) => {
    const o = ctx!.createOscillator(), g = ctx!.createGain(); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.5); env(g.gain, t, 0.003, v, dur); o.connect(g); g.connect(drums); o.start(t); o.stop(t + dur + 0.05);
    if (click) burst(t, click, 0.03, 1800, 0.9, drums);
  };
  const burst = (t: number, v: number, d: number, f: number, q: number, dest: AudioNode) => { const s = ctx!.createBufferSource(), b = ctx!.createBiquadFilter(), g = ctx!.createGain(); s.buffer = noiseB; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; env(g.gain, t, 0.002, v, d); s.connect(b); b.connect(g); g.connect(dest); s.start(t, rnd() * 1.5); s.stop(t + d + 0.05); };
  const flute = (f: number, t: number, d: number, v: number, from: number) => {
    const o = ctx!.createOscillator(), o2 = ctx!.createOscillator(), g = ctx!.createGain(), l = ctx!.createOscillator(), lg = ctx!.createGain(), g2 = ctx!.createGain(); o.type = 'sine'; o2.type = 'triangle'; g2.gain.value = 0.18;
    for (const x of [o, o2]) { x.frequency.setValueAtTime(from, t); x.frequency.exponentialRampToValueAtTime(f, t + 0.11); } l.frequency.value = 5.1; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.007, t + d * 0.7); l.connect(lg); lg.connect(o.frequency); lg.connect(o2.frequency);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.09); g.gain.setValueAtTime(v, t + d * 0.7); g.gain.linearRampToValueAtTime(0.0001, t + d); o.connect(g); o2.connect(g2); g2.connect(g); to(g, 0.75, 0.15); burst(t, v * 0.22, d * 0.4, f * 2, 2, wet); for (const x of [o, o2, l]) { x.start(t); x.stop(t + d + 0.05); }
  };
  const pad = (deg: number, t: number, d: number) => { for (const [k, v] of [[0, 1], [2, 0.6], [4, 0.75]]) for (const det of [-5, 6]) { const o = ctx!.createOscillator(), g = ctx!.createGain(), f = ctx!.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = hz(deg + k); o.detune.value = det; f.type = 'lowpass'; f.frequency.setValueAtTime(260, t); f.frequency.linearRampToValueAtTime(620, t + d * 0.5); f.frequency.linearRampToValueAtTime(240, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.02 * v, t + d * 0.35); g.gain.linearRampToValueAtTime(0, t + d * 1.15); o.connect(f); f.connect(g); to(g, 0.5, det / 12); o.start(t); o.stop(t + d * 1.2); } };

  let deg = 7, last = SA * 2, lead: [number, number][] = [];
  const phrase = () => { const n = 3 + Math.floor(rnd() * 4), p: [number, number][] = []; for (let i = 0; i < n; i++) { deg = clamp(deg + [-2, -1, -1, 1, 1, 2, 3][Math.floor(rnd() * 7)], scale.length - 1, scale.length * 2 + 2); p.push([deg, i === n - 1 ? 6 : [1, 2, 2, 3][Math.floor(rnd() * 4)]]); } p[n - 1][0] = rnd() < 0.6 ? scale.length : scale.length + (scale.length > 5 ? 4 : 3); return p; };
  /* a song from the place you are passing: a line, the answer, and both again with everyone in */
  let asked: BiomeId | null = null, singing = 0, band = 1;
  const perform = (id: BiomeId, t: number) => {
    const s = SONGS[id], bar = BEAT * 8, call = parse(s.call), reply = parse(s.reply), air = ctx!.createBiquadFilter(), near = ctx!.createGain(), away = ctx!.createGain(); air.type = 'lowpass'; air.frequency.value = 5200 - s.far * 4600; near.gain.value = 1 - s.far; away.gain.value = 0.35 + s.far; air.connect(near); near.connect(dry); air.connect(away); away.connect(wet);
    const at = (g: AudioNode, pan: number) => { const p = ctx!.createStereoPanner(); p.pan.value = pan * (1 - s.far * 0.6); g.connect(p); p.connect(air); }, go = (line: ReturnType<typeof parse>, who: typeof s.lead, b: number, v: number, reedy = false) => sing(ctx!, noiseB, at, line, who, t + b * bar, BEAT, SA, scale, v * VOICE, reedy);
    go(call, s.lead, 0, 1); go(reply, s.all, 1, 1); go(call, s.lead, 2, 1); go(call, s.all, 2, 0.7); go(reply, s.lead, 3, 0.8); go(reply, s.all, 3, 1.1); if (s.with) { go(reply, s.with, 1, 1, true); go(call, s.with, 2, 0.8, true); go(reply, s.with, 3, 1, true); }
    for (let i = 0; i < 32; i++) { const c = s.beat[i % 8], u = t + i * BEAT, v = i < 8 ? 0.6 : 1; if (c === 'D' || c === 'X') { hit(u, 104, 54, 0.5, 0.42 * v, 0.06 * v); } if (c === 'd') hit(u, 78, 48, 0.7, 0.3 * v, 0); if (c === 't') hit(u, 365, 350, 0.12, 0.13 * v, 0.08 * v); if (c === 'c') burst(u, 0.05 * v, 0.09, 7400, 2.5, drums); if (c === 'x' || c === 'X') for (let h = 0; h < 5; h++) burst(u + rnd() * 0.022, 0.13 * v, 0.035 + rnd() * 0.03, 1100 + rnd() * 1100, 1.6, air); }
    singing = 32; band = s.band; lead = []; wait = 40;
  };
  let wait = 8;
  const tick = (t: number) => {
    const s = step % 8, bar = Math.floor(step / 8), D = mood.drive * (1 - mood.hush) * (singing > 0 ? band : 1), sw = s % 2 ? BEAT * 0.09 : 0;
    if (asked && s === 0 && !singing) { perform(asked, t); asked = null; } else if (singing) singing--;
    if (step % 4 === 0) pluck([hz(scale.length > 5 ? 4 : 3, -1), hz(0), hz(0), hz(0, -1)][(step / 4) % 4], t, 0.085, 0.45, (step % 8) / 16 - 0.2); // tanpura
    if (step % 32 === 0) pad([0, scale.length > 5 ? 3 : 2, 0, scale.length > 5 ? 4 : 3][(step / 32) % 4], t, BEAT * 32);
    if (D > 0.05) {
      const v = D * 0.9; // keherwa: dha ge na ti na ka dhi na
      if (s === 0 || s === 6) { hit(t, 118, 62, 0.42, 0.42 * v, 0.1 * v); hit(t, 330, 312, 0.16, 0.12 * v, 0); } if (s === 1) hit(t + sw, 82, 96, 0.26, 0.24 * v, 0);
      if (s === 2 || s === 4 || s === 7) hit(t + sw, 372, 356, 0.13, 0.12 * v, 0.09 * v); if (s === 3 || s === 5) burst(t + sw, 0.09 * v, 0.045, s === 3 ? 2400 : 900, 3, drums);
      burst(t + sw, (s % 2 ? 0.02 : 0.034) * v, 0.05, 8200, 1.4, drums); if (bar % 4 === 3 && s > 4) hit(t + BEAT / 2, 400 - s * 14, 380 - s * 14, 0.1, 0.09 * v, 0.05 * v);
      if (s === 0 || s === 3 || s === 6) pluck(hz(s === 3 ? (scale.length > 5 ? 4 : 3) : 0, -1), t + sw, 0.17 * v, 0.08);
      if (bar % 8 > 1) { const a = [0, 2, 4, 2, 5, 4, 2, 1][(step + (bar % 2) * 3) % 8]; if (rnd() < 0.72) pluck(hz(a + scale.length), t + sw, 0.055 * v * (0.7 + rnd() * 0.5), 0.4, 0.35 - (s % 3) * 0.3); }
    }
    if (lead.length) { if (wait-- <= 0) { const [d, l] = lead.shift()!, f = hz(d); flute(f, t, l * BEAT * 1.05, 0.075, last); last = f; wait = l - 1; if (!lead.length) wait = 14 + Math.floor(rnd() * 22); } } else if (wait-- <= 0) { lead = phrase(); wait = 0; }
    step++;
  };

  const trumpet = (f: number, t: number, d: number, v: number, dest: AudioNode, bend = 0) => { for (const [m, k] of [[1, 1], [1.005, 0.8], [2, 0.25]]) { const o = ctx!.createOscillator(), g = ctx!.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * m, t); if (bend) o.frequency.linearRampToValueAtTime(f * m * (1 + bend), t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * k, t + 0.012); g.gain.setValueAtTime(v * k, t + d * 0.8); g.gain.linearRampToValueAtTime(0, t + d); o.connect(g); g.connect(dest); o.start(t); o.stop(t + d + 0.02); } };

  return {
    mood,
    get on() { return !!ctx && !muted; },
    async start() {
      if (ctx) return void ctx.resume();
      ctx = new AudioContext({ latencyHint: 'playback' });
      const sr = ctx.sampleRate, comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3; comp.release.value = 0.3;
      out = ctx.createGain(); out.gain.value = 0; const half = ctx.createGain(), knee = ctx.createWaveShaper(); half.gain.value = 0.5; // peaks bend over above 0.7 instead of clipping
      knee.curve = Float32Array.from({ length: 2049 }, (_, i) => { const y = (i / 1024 - 1) * 2, m = Math.abs(y); return Math.sign(y) * (m < 0.7 ? m : 0.7 + 0.25 * Math.tanh((m - 0.7) / 0.25)); });
      out.connect(comp); comp.connect(half); half.connect(knee); knee.connect(ctx.destination); tone = ctx.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 9000; dry = ctx.createGain(); dry.gain.value = 0.9; tone.connect(dry); dry.connect(out);
      const ir = ctx.createBuffer(2, sr * 3.4, sr); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let l = 0; for (let i = 0; i < d.length; i++) { const x = i / d.length; l += ((Math.random() * 2 - 1) - l) * (0.7 - 0.6 * x); d[i] = l * (1 - x) ** 3.2; } }
      const cv = ctx.createConvolver(); cv.buffer = ir; wet = ctx.createGain(); wet.gain.value = 0.8; wet.connect(cv); cv.connect(out); drums = ctx.createGain(); drums.gain.value = 0.85; drums.connect(tone); const ds = ctx.createGain(); ds.gain.value = 0.12; drums.connect(ds); ds.connect(wet);
      noiseB = ctx.createBuffer(1, sr * 2, sr); const nd = noiseB.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
      const loop = (type: BiquadFilterType, f: number, q: number) => { const s = ctx!.createBufferSource(), b = ctx!.createBiquadFilter(), g = ctx!.createGain(); s.buffer = noiseB; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b); b.connect(g); g.connect(out); s.start(); return g; };
      wind = loop('bandpass', 420, 0.5); const rumble = loop('lowpass', 110, 0.8); engine = ctx.createGain(); engine.gain.value = 0; const ef = ctx.createBiquadFilter(); ef.type = 'lowpass'; ef.frequency.value = 170; engine.connect(ef); ef.connect(out); rumble.gain.value = 0; rumble.disconnect(); rumble.connect(engine); rumble.gain.value = 1.1;
      hum = [31, 46.5, 62.3].map((f, i) => { const o = ctx!.createOscillator(), g = ctx!.createGain(); o.type = 'sawtooth'; o.frequency.value = f; g.gain.value = [0.5, 0.3, 0.2][i]; o.connect(g); g.connect(engine); o.start(); return o; });
      out.gain.linearRampToValueAtTime(muted ? 0 : 2.1, ctx.currentTime + 2.5); next = ctx.currentTime + 0.15;
      for (let o = 0; o < 4; o++) plucks.set(o, pluckBuffer(SA * 2 ** (o - 1), 2.6, [0.9985, 0.9972, 0.995, 0.991][o], [0.35, 0.45, 0.6, 0.8][o])); // strung before the first note, not during it
      setInterval(() => { if (!ctx || ctx.state !== 'running') return; if (next < ctx.currentTime) next = ctx.currentTime + 0.05; while (next < ctx.currentTime + 0.35) { tick(next); next += BEAT; } }, 90);
    },
    mute(m: boolean) { muted = m; if (ctx) out.gain.setTargetAtTime(m ? 0 : 2.1, ctx.currentTime, 0.12); },
    pause(p: boolean) { if (ctx) void (p ? ctx.suspend() : ctx.resume()); },
    /** Ask for the song of a region; it comes in on the next bar. */
    chant(id: BiomeId) { asked = id; },
    /** Once a frame: hour of the day, road speed, how hushed the band is. */
    follow(p: number, speed: number, alive: boolean) {
      if (!ctx) return; const n = RAAG.find(([u]) => p < u)![1]; if (n !== scale && step % 8 === 0 && !singing) { deg = Math.round((deg / scale.length) * n.length); scale = n; lead = []; }
      const t = ctx.currentTime, v = speed / 24; tone.frequency.setTargetAtTime(9000 - mood.hush * 7600, t, 0.4); engine.gain.setTargetAtTime(alive ? 0.05 + v * 0.055 : 0, t, 0.35); wind.gain.setTargetAtTime(0.008 + v * 0.022, t, 0.5); hum.forEach((o, i) => o.frequency.setTargetAtTime([31, 46.5, 62.3][i] * (0.72 + v * 0.62), t, 0.3));
    },
    /** One small thing, picked up: the next note of the melody. */
    note(i: number, big: boolean) { if (!ctx) return; const t = ctx.currentTime, up = [0, 1, 2, 4, 3, 5][i % 6] + scale.length; pluck(hz(up), t, 0.3, 0.6, 0.1); if (big) [0, 2, 4, scale.length].forEach((k, j) => pluck(hz(k + scale.length), t + 0.07 + j * 0.075, 0.2, 0.8, j * 0.2 - 0.3)); },
    ignition() { if (!ctx) return; const t = ctx.currentTime + 0.05; for (let i = 0; i < 9; i++) burst(t + i * 0.105, 0.16, 0.08, 210 + (i % 2) * 60, 1.4, out); hit(t + 1.0, 90, 38, 0.7, 0.7, 0.2); burst(t + 1.0, 0.25, 0.5, 130, 0.7, out); },
    off() { if (!ctx) return; const t = ctx.currentTime; for (let i = 0; i < 5; i++) hit(t + i * 0.12, 70 - i * 7, 34, 0.16, 0.35 / (i + 1), 0.05); },
    brush() { if (ctx) for (let i = 0; i < 6; i++) burst(ctx.currentTime + i * 0.2, 0.03, 0.17, 2600 + (i % 2) * 900, 0.8, tone); },
    /** Pressure horn. `far` 0..1 is another you, somewhere else. */
    horn(far = 0, pitch = 1, delay = 0) {
      if (!ctx) return; const t = ctx.currentTime + delay, f = ctx.createBiquadFilter(), g = ctx.createGain(), s = ctx.createGain(), p = ctx.createStereoPanner(); f.type = 'bandpass'; f.frequency.value = 1150 - far * 620; f.Q.value = 0.55; g.gain.value = 0.22 * (1 - far * 0.9); s.gain.value = 0.12 + far * 0.35; p.pan.value = far ? rnd() * 1.6 - 0.8 : 0; f.connect(p); p.connect(g); g.connect(out); p.connect(s); s.connect(wet);
      const run = far > 0.5 ? [0, 4, 2, 0] : [0, 2, 4, 7, 4, 7]; run.forEach((d, i) => trumpet(hz(scale.length > 5 ? d : Math.round(d * 0.72)) * 2 * pitch, t + i * 0.115, i === run.length - 1 ? 0.5 : 0.13, 0.34, f, far ? -0.02 : 0));
    },
  };
}
export type Sound = ReturnType<typeof makeSound>;
