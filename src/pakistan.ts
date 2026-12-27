// Places and things you would actually pass, modelled from photographs: Multan, Lahore, Karachi, Islamabad, Makran, Hunza, Gojal, Skardu, Cholistan.
// Every builder faces +X, towards the road.
import * as THREE from 'three';
import { arch, onion } from './city.ts';
import { ball, box, cyl, lathe, merge, part, ring, sheet, slab, tube, type Finish, type V3 } from './build.ts';
import { ridged, rng, vn } from './nature.ts';

type G = THREE.BufferGeometry;
const H = Math.PI / 2, mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** A flat-sided drum: n faces, one of them square to the road. */
const prism = (n: number, r0: number, r1: number, h: number, c: string, o: Finish = {}) => { const g = new THREE.CylinderGeometry(r1, r0, h, n).toNonIndexed(); g.deleteAttribute('normal'); g.rotateY(Math.PI / n); g.computeVertexNormals(); return part(g, c, { rough: 0.85, ...o }); };
/** A pointed arch laid on a wall that faces `a`, d out from the middle. */
const niche = (w: number, h: number, c: string, a: number, d: number, y: number, o: Finish = {}, lean = 0, z = 0) => { const g: G = new THREE.ShapeGeometry(arch(w, h), 10); g.rotateX(-lean); g.translate(z, 0, 0); return part(g, c, { p: [Math.sin(a) * d, y, Math.cos(a) * d], r: [0, a, 0], ...o }); };
/** A limb or a body: rings of changing radius along a smooth line. `flat` squeezes it sideways. */
const taper = (pts: V3[], radii: number[], sides: number, c: string, o: Finish = {}, flat = 1) => {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), n = (pts.length - 1) * 3, T = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), P = new THREE.Vector3();
  return sheet(sides, n, (u, v): V3 => { const t = v * (radii.length - 1), i = Math.min(radii.length - 2, Math.floor(t)), k = t - i, r = mix(radii[i], radii[i + 1], k * k * (3 - 2 * k)); curve.getPoint(v, P); curve.getTangent(v, T); A.set(1, 0, 0).addScaledVector(T, -T.x).normalize(); B.crossVectors(T, A); const a = u * Math.PI * 2; return [P.x + (A.x * Math.cos(a) * flat + B.x * Math.sin(a)) * r, P.y + (A.y * Math.cos(a) * flat + B.y * Math.sin(a)) * r, P.z + (A.z * Math.cos(a) * flat + B.z * Math.sin(a)) * r]; }, c, { rough: 0.95, ...o });
};
const repaint = (g: G, f: (i: number, p: THREE.BufferAttribute) => THREE.Color) => { const t = g.attributes.tone as THREE.BufferAttribute, p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < t.count; i++) { const c = f(i, p); t.setXYZ(i, c.r, c.g, c.b); } return g; };
const flag = (x: number, z: number, h: number, c: string, w = 1.5, k = 0.9) => [cyl(0.035, 0.05, h, 6, '#6a5a44', { p: [x, h / 2, z] }), sheet(8, 3, (u, v): V3 => [x + 0.12 * Math.sin(u * 5), h - 0.15 - v * k * (1 - u * 0.55), z - u * w], c, { sway: 0.9, rough: 0.9 })];

/** Multan: the tomb of Shah Rukn-e-Alam. Brick, turquoise tile, one white dome. */
export function rukn() {
  const brick = '#a4603c', tile = '#17808a', blue = '#1c3f88', wht = '#e2ded2', p: G[] = [prism(8, 12.4, 12.4, 13.2, '#8f5636', { p: [0, -5.4, 0] }), prism(8, 8.6, 8.05, 13, brick, { p: [0, 7.6, 0] }), prism(8, 6.4, 6.15, 7.6, brick, { p: [0, 17.8, 0] })];
  for (const [y, r] of [[2.2, 8.62], [4.9, 8.5], [7.7, 8.38], [10.6, 8.26], [13.3, 8.15], [14.7, 6.52], [17.4, 6.44], [20.9, 6.3]]) p.push(prism(8, r, r, 0.32, tile, { p: [0, y, 0], rough: 0.35 }), prism(8, r - 0.03, r - 0.03, 0.16, wht, { p: [0, y + 0.3, 0] }));
  for (let k = 0; k < 8; k++) {
    const a = k * (Math.PI / 4), b = a + Math.PI / 8, front = k === 2;
    p.push(niche(3.4, front ? 8.4 : 6.6, tile, a, 7.98, 1.3, { rough: 0.35 }, 0.04), niche(2.7, front ? 7.6 : 5.9, '#c98a5c', a, 8.02, 1.3, {}, 0.04), niche(1.7, front ? 4.6 : 3.8, front ? '#3a1c10' : blue, a, 8.06, 1.3, { rough: 0.4, glow: front ? 0.2 : 0 }, 0.04));
    p.push(niche(2.2, 4.6, wht, a, 5.98, 15.2, {}, 0.03), niche(1.7, 4, blue, a, 6.02, 15.2, { rough: 0.35 }, 0.03), niche(0.9, 2.5, '#d88a3a', a, 6.06, 15.3, { glow: 0.5 }, 0.03));
    p.push(cyl(0.85, 1.45, 15.4, 14, brick, { p: [Math.sin(b) * 8.5, 7.7, Math.cos(b) * 8.5], rough: 0.85 }), ball(0.95, wht, { p: [Math.sin(b) * 8.5, 15.5, Math.cos(b) * 8.5], s: [1, 1.15, 1], rough: 0.4 }), lathe([[0.001, 0], [0.09, 0.1], [0.03, 0.3], [0.001, 0.9]], 6, '#1c3f88', { p: [Math.sin(b) * 8.5, 16.5, Math.cos(b) * 8.5] }));
    for (const y of [4, 8, 12]) p.push(cyl(1.5 - y * 0.045, 1.5 - y * 0.045, 0.28, 14, tile, { p: [Math.sin(b) * 8.5, y, Math.cos(b) * 8.5], rough: 0.35 }));
    p.push(cyl(0.42, 0.55, 2.6, 10, wht, { p: [Math.sin(b) * 6.3, 22.4, Math.cos(b) * 6.3] }), ball(0.55, tile, { p: [Math.sin(b) * 6.3, 23.8, Math.cos(b) * 6.3], rough: 0.35 }, 10));
    for (let j = -2; j <= 2; j++) p.push(slab(0.24, 0.8, 0.8, 0.06, wht, { p: [Math.sin(a) * 7.45 + Math.cos(a) * j * 1.15, 14.5, Math.cos(a) * 7.45 - Math.sin(a) * j * 1.15], r: [0, a + H, 0] }));
  }
  p.push(cyl(6.05, 6.1, 1, 40, tile, { p: [0, 22, 0], rough: 0.35 }), lathe([[6.1, 0], [6.18, 1], [5.95, 2.6], [5.2, 4.3], [3.9, 5.7], [2.2, 6.7], [0.7, 7.1], [0.001, 7.15]], 40, wht, { p: [0, 22.4, 0], rough: 0.42 }), lathe([[0.001, 0], [0.24, 0.2], [0.08, 0.6], [0.3, 1.1], [0.06, 1.7], [0.001, 2.8]], 10, '#b98a3a', { p: [0, 29.4, 0], metal: 1, rough: 0.3 }));
  for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2; p.push(slab(0.12, i % 2 ? 1.5 : 0.95, 0.42, 0.05, i % 2 ? blue : tile, { p: [Math.sin(a) * 6.13, 23.5 - (i % 2 ? 0 : 0.2), Math.cos(a) * 6.13], r: [0, a + H, 0], rough: 0.35 })); }
  return merge(p);
}

/** Karachi: Mazar-e-Quaid. A leaning cube of white marble and a single dome. */
export function quaid() {
  const m = '#dad6ca', p: G[] = [slab(38, 14.6, 38, 0.1, '#c8c2b4', { p: [0, -4.7, 0] }), slab(29, 1.2, 29, 0.08, m, { p: [0, 3.1, 0] }), prism(4, 15.6, 14.1, 17, m, { p: [0, 12.2, 0], rough: 0.4 })];
  for (let i = 0; i < 9; i++) p.push(slab(0.6, 0.3, 9, 0.02, m, { p: [19.2 + i * 0.55, 2.45 - i * 0.29, 0] }));
  for (let k = 0; k < 4; k++) { const a = k * H; p.push(niche(7, 13.4, '#bdb7a8', a, 11.02, 3.72, { rough: 0.4 }, 0.062), niche(5.8, 12.2, '#4a2a18', a, 11.06, 3.72, { rough: 0.5, metal: 0.4 }, 0.062), niche(2.4, 5.6, '#e0a050', a, 11.1, 3.72, { glow: 0.7 }, 0.062)); for (let j = -4; j <= 4; j++) { const g: G = new THREE.BoxGeometry(0.08, 10.6 - Math.abs(j) * 0.95, 0.08); g.translate(j * 0.6, (10.6 - Math.abs(j) * 0.95) / 2, 0); g.rotateX(-0.062); p.push(part(g, '#7a4a28', { p: [Math.sin(a) * 11.13, 3.8, Math.cos(a) * 11.13], r: [0, a, 0], metal: 0.7, rough: 0.4 })); } for (const s of [-1, 1]) p.push(slab(0.5, 1.5, 5.6, 0.05, m, { p: [Math.sin(a) * 9.75 + Math.cos(a) * s * 7, 21.3, Math.cos(a) * 9.75 - Math.sin(a) * s * 7], r: [0, a + H, 0], rough: 0.4 })); }
  p.push(cyl(9, 9.2, 2.6, 40, m, { p: [0, 21.8, 0], rough: 0.4 }), lathe(Array.from({ length: 15 }, (_, i): [number, number] => { const t = (i / 14) * H; return [Math.max(0.001, 9.05 * Math.cos(t) * (1 + 0.03 * Math.sin(t * 2))), 9.6 * Math.sin(t)]; }), 44, m, { p: [0, 23, 0], rough: 0.35 }), cyl(0.04, 0.08, 2.4, 6, '#b98a3a', { p: [0, 33.6, 0], metal: 1, rough: 0.3 }));
  for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; p.push(niche(0.8, 1.6, '#2a2018', a, 9.14, 20.9, { glow: 0.1 })); }
  p.push(...flag(22, 9, 13, '#0b4a2c', 3.2, 2)); return merge(p);
}

/** Islamabad: Faisal Mosque. A desert tent in white concrete, and four pencils. */
export function faisal() {
  const w = '#dcd9cf', p: G[] = [slab(66, 25.6, 66, 0.1, '#c9c4b6', { p: [0, -11.2, 0] })], A: V3 = [0, 23, 0], c = 21, y = 1.6;
  const tri = (a: V3, b: V3, d: V3, col: string, o: Finish = {}) => part(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...d], 3)), col, { rough: 0.42, ...o });
  const beam = (a: V3, b: V3, r: number, col = w) => p.push(tube([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], b], r, col, { rough: 0.42 }, 2, 4));
  for (let k = 0; k < 4; k++) {
    const R = (x: number, z: number): [number, number] => { const s = Math.sin(k * H), q = Math.cos(k * H); return [x * q + z * s, z * q - x * s]; }, P = (x: number, h: number, z: number): V3 => { const [X, Z] = R(x, z); return [X, h, Z]; };
    const L = P(c, y, c), M = P(c, y, -c), T = P(c + 1.5, 12.5, 0), I = P(c - 1.2, 11.4, 0), l = P(c - 1.2, y, c - 2.4), m = P(c - 1.2, y, 2.4 - c);
    p.push(tri(A, L, T, w), tri(A, T, M, w), tri(I, l, m, '#c07c34', { glow: 0.55, rough: 0.25 })); beam(A, L, 0.42); beam(L, T, 0.36); beam(M, T, 0.36); beam(A, T, 0.3);
    for (let i = -8; i <= 8; i++) { const h = 9.6 * (1 - Math.abs(i) / 9.2); if (h > 0.3) p.push(box(0.16, h, 0.16, w, { p: P(c - 1.05, y + h / 2, i * 2), r: [0, k * H, 0] })); }
    const [X, Z] = R(29, 29); p.push(prism(4, 1.7, 1.35, 36, w, { p: [X, y + 18, Z], rough: 0.42 }), prism(4, 1.75, 1.75, 0.5, w, { p: [X, y + 36, Z] }), prism(4, 1.25, 0.02, 15, w, { p: [X, y + 43.7, Z], rough: 0.42 }), lathe([[0.001, 0], [0.12, 0.2], [0.001, 1.8]], 6, '#c79a48', { p: [X, y + 50.6, Z], metal: 1, rough: 0.3 }));
    for (let f = 0; f < 4; f++) { const a = f * H; p.push(box(0.28, 34, 0.12, '#a8a498', { p: [X + Math.sin(a) * 1.13, y + 17, Z + Math.cos(a) * 1.13], r: [0, a, 0] })); }
  }
  p.push(ring(0.9, 0.12, '#c79a48', { p: [0, 24.6, 0], r: [0, H, 0], metal: 1, rough: 0.3 }, 4.6)); return merge(p);
}

/** Lahore: Minar-e-Pakistan, rising out of its petals. */
export function minar() {
  const w = '#d6d1c4', p: G[] = [prism(5, 17, 16.4, 9, '#a8583c', { p: [0, -3.5, 0] }), prism(5, 13.5, 13, 1, '#b8b2a4', { p: [0, 1.5, 0] }), prism(5, 10.5, 10, 1, w, { p: [0, 2.5, 0] })];
  for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; p.push(sheet(8, 8, (u, v): V3 => { const r = 2.5 + 7.2 * v ** 2.1, s = (u - 0.5) * 0.62 * (1 - v * v * 0.55) * 1.9, b = a + s / Math.max(1.6, r) * 1.7, h = 3 + 8.5 * (1 - (1 - v) ** 2.2) - v * v * 2.2; return [Math.sin(b) * r, h, Math.cos(b) * r]; }, w, { rough: 0.5 })); }
  for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; p.push(taper([[Math.sin(a) * 2.9, 3, Math.cos(a) * 2.9], [Math.sin(a) * 2.2, 14, Math.cos(a) * 2.2], [Math.sin(a) * 1.75, 28, Math.cos(a) * 1.75], [Math.sin(a) * 1.5, 42, Math.cos(a) * 1.5]], [0.4, 0.3, 0.26, 0.22], 6, w, { rough: 0.5 })); }
  p.push(cyl(1.15, 1.9, 40, 12, '#b9b3a4', { p: [0, 22, 0] })); for (let i = 0; i < 7; i++) p.push(cyl(2.55 - i * 0.13, 2.55 - i * 0.13, 0.35, 20, w, { p: [0, 11 + i * 5, 0] }));
  p.push(cyl(2.7, 1.7, 1.6, 20, w, { p: [0, 42.6, 0] }), cyl(1.5, 1.5, 3, 10, '#8a8478', { p: [0, 45, 0], glow: 0.35 }), cyl(2, 1.7, 0.4, 20, w, { p: [0, 46.6, 0] }), ball(1.5, '#c9ced0', { p: [0, 47, 0], metal: 0.9, rough: 0.25 }, 18), cyl(0.03, 0.12, 4, 6, '#c9ced0', { p: [0, 50, 0], metal: 0.9, rough: 0.3 }));
  return merge(p);
}

/* ---------- Makran ---------- */
const cliff = (R: number, h: number, seed: number, c: string) => sheet(72, 16, (u, v): V3 => { // clay cut into organ pipes by rare rain
  const a = u * Math.PI * 2, x = Math.cos(a), z = Math.sin(a), fl = ridged(x * 2.4 + seed, z * 2.4 + 7, 3), k = 0.62 + 0.66 * vn(x * 1.3 + seed + 5, z * 1.3 + 3), r = R * k * (1 - 0.74 * v ** 0.62) * (0.66 + 0.5 * fl) * (1 - v ** 9);
  return [x * r, h * v ** 1.1 * (0.55 + 0.75 * vn(x * 1.9 + seed + 9, z * 1.9 + v * 0.6)) * (0.86 + 0.22 * fl) - 0.6, z * r];
}, c, { rough: 1 });
export const butte = (seed: number) => merge([cliff(15, 19, seed, '#b0926a'), cliff(9, 11, seed + 20, '#a5875e'), cliff(11, 8, seed + 40, '#bb9d74')].map((g, i) => g.translate(0, 0, i * (i % 2 ? 13 : -7))));
/** The Princess of Hope: wind did this. */
export function princess() {
  const top = lathe([[1.9, 0], [1.35, 1.8], [1.0, 3.4], [0.78, 4.6], [1.2, 5.5], [1.12, 6.4], [0.62, 7], [0.5, 7.3], [0.82, 7.8], [0.86, 8.4], [0.7, 8.9], [0.95, 9.1], [0.55, 9.5], [0.001, 9.6]], 22, '#b89a70', { rough: 1 }), q = top.attributes.position;
  for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), k = 0.78 + 0.5 * vn(x * 1.6 + 3 + y * 0.4, z * 1.6 + y * 1.3); q.setXYZ(i, x * k, y, z * k * 0.8); } top.computeVertexNormals(); top.translate(0, 9.6, 0);
  return merge([cliff(10, 15, 61, '#b3956a'), top]);
}

/** Gojal: the Passu Cones, a cathedral with sixty spires. */
export function passu() {
  const r = rng(12), spires = Array.from({ length: 46 }, () => { const u = 0.03 + r() * 0.94; return [u, 0.012 + r() * 0.04, 0.012 + r() * 0.05, (0.34 + r() ** 1.6 * 0.72) * (0.5 + 0.5 * Math.sin(u * Math.PI))]; }), dark = new THREE.Color('#5c4e42'), pale = new THREE.Color('#a39480'), c = new THREE.Color();
  const crest = (u: number) => spires.reduce((m, [a, l, w, h]) => Math.max(m, h * Math.max(0, 1 - Math.abs(u - a) / (u < a ? l : w)) ** 1.25 + 0.1 * h), 0.3 * Math.sin(u * Math.PI)) * (0.84 + 0.3 * ridged(u * 70, 4, 3)); // leaning, broken, no two the same
  const g = sheet(340, 22, (u, v): V3 => { const s = 1 - Math.abs(v * 2 - 1), gl = ridged(u * 30, v * 3 + 3, 4), low = 0.34 * Math.sin(u * Math.PI) ** 0.6 * (0.7 + 0.6 * vn(u * 14, 2)), h = mix(low * s ** 0.8 * 1.6, crest(u), s ** 2.4); return [(0.5 - v) * 90 + (gl - 0.5) * 15 * (1 - s), h * 100 * (0.8 + 0.32 * gl) - 4, (u - 0.5) * 210 + (gl - 0.5) * 3]; }, '#fff', { rough: 1 });
  return repaint(g, (i, p) => c.copy(pale).lerp(dark, Math.min(1, Math.max(0, p.getY(i) / 34 + (vn(p.getX(i) * 0.2, p.getZ(i) * 0.2) - 0.5)))));
}

/* ---------- the north: stone, timber and snow ---------- */
const WOOD = '#463120', courses = (p: G[], w: number, h: number, d: number, y: number, c: string, x = 0, z = 0) => { p.push(slab(w, h, d, 0.06, c, { p: [x, y + h / 2, z] })); for (let k = 0.55; k < h; k += 0.85) p.push(box(w + 0.1, 0.13, d + 0.1, WOOD, { p: [x, y + k, z] })); };
const frame = (p: G[], x: number, y: number, z: number, w = 0.8, h = 1.1, glow = 0.7) => p.push(slab(0.14, h + 0.26, w + 0.26, 0.03, WOOD, { p: [x, y, z] }), box(0.06, h, w, '#d99a4c', { p: [x + 0.06, y, z], glow, rough: 0.3 }), box(0.09, h, 0.05, WOOD, { p: [x + 0.08, y, z] }), box(0.09, 0.05, w, WOOD, { p: [x + 0.08, y + 0.1, z] }));
export function stonehouse() {
  const p: G[] = [], r = rng(9), st = '#766a5e'; courses(p, 6.4, 3, 9, 0, st); courses(p, 5, 2.8, 7.6, 3.2, '#80746a', -0.7);
  p.push(slab(7.6, 0.24, 9.8, 0.05, WOOD, { p: [0.2, 3.1, 0] }), slab(6.8, 0.26, 8.8, 0.05, WOOD, { p: [-0.3, 6.15, 0] })); for (let i = 0; i < 11; i++) p.push(cyl(0.09, 0.1, 7.6, 7, '#54402c', { p: [-0.1, 5.96, -3.9 + i * 0.78], r: [0, 0, H] }));
  for (let i = 0; i < 6; i++) { const z = -3.6 + i * 1.44; p.push(slab(0.17, 2.6, 0.17, 0.03, WOOD, { p: [2.7, 4.5, z] }), slab(0.2, 0.3, 0.7, 0.05, WOOD, { p: [2.7, 5.7, z] })); if (i < 5) { p.push(box(0.07, 0.08, 1.44, WOOD, { p: [2.75, 4.15, z + 0.72] })); for (let j = 0; j < 7; j++) p.push(box(0.05, 0.8, 0.06, '#5a422c', { p: [2.75, 3.72, z + 0.15 + j * 0.2] })); } }
  for (const z of [-2.2, 0.6, 2.6]) frame(p, 1.85, 4.6, z); for (const z of [-3, 2.8]) frame(p, 3.24, 1.7, z, 0.7, 0.8); p.push(slab(0.16, 2.2, 1.3, 0.03, '#3a2616', { p: [3.24, 1.1, 0] }), niche(0.95, 1.9, '#5a3a20', H, 3.33, 0.1));
  for (let i = 0; i < 26; i++) p.push(cyl(0.1, 0.1, 0.9, 6, i % 3 ? '#5c4630' : '#6e563c', { p: [3.7, 0.14 + (i % 4) * 0.2, 3.1 + (i >> 2) * 0.2 + r() * 0.05], r: [0, 0, H] })); return merge(p);
}
/** Hunza: Baltit Fort on its rock, timber bays leaning out over the valley. */
export function baltit() {
  const wh = '#d8d2c4', p: G[] = [part(prism(4, 16.5, 11.2, 21, '#857868'), '#857868', { p: [0, -5.5, 0], s: [0.9, 1, 1.35] })];
  const block = (w: number, h: number, d: number, x: number, y: number, z: number) => { p.push(slab(w, h, d, 0.12, wh, { p: [x, y + h / 2, z] }), slab(w + 0.7, 0.35, d + 0.7, 0.05, '#4a3626', { p: [x, y + h, z] })); for (let k = 1.4; k < h; k += 2.1) p.push(box(w + 0.06, 0.16, d + 0.06, '#5a4430', { p: [x, y + k, z] })); };
  block(12, 8, 20, 0, 5, 0); block(9, 5, 7, -1, 13, -5.6); block(8, 3.6, 8, -1.4, 13, 5); block(5, 3, 4.6, -2, 18, -6);
  for (const [y, z, w] of [[9.6, 0, 5], [10, -7.4, 3.6], [10, 7.2, 3.6], [15.4, -5.6, 3.8]]) { const x = y > 14 ? 3.5 : 6; p.push(slab(2.4, 0.22, w + 0.4, 0.04, WOOD, { p: [x + 1.1, y, z] }), slab(2.8, 0.26, w + 0.9, 0.05, WOOD, { p: [x + 1.1, y + 2.9, z] }), box(0.1, 0.95, w, '#5e4028', { p: [x + 2.2, y + 0.55, z] })); const n = Math.round(w / 0.9); for (let i = 0; i <= n; i++) p.push(box(0.14, 2.8, 0.14, WOOD, { p: [x + 2.2, y + 1.4, z - w / 2 + (i / n) * w] })); for (let i = 0; i < n; i++) p.push(niche(0.66, 1.5, '#d8924a', H, x + 2.12, y + 1.05, { glow: 0.5 }, 0, -(z - w / 2 + ((i + 0.5) / n) * w))); for (const s of [-1, 1]) p.push(tube([[x + 2, y, z + s * w * 0.42], [x + 1, y - 1.8, z + s * w * 0.42], [x, y - 3.4, z + s * w * 0.42]], 0.12, WOOD)); }
  for (let i = 0; i < 9; i++) for (const y of [7.2, 11.6]) if (Math.abs(i - 4) > 1 || y < 8) p.push(slab(0.12, 0.8, 0.6, 0.02, '#241a12', { p: [6.02, y, -8 + i * 2], glow: 0 })); p.push(...flag(-2, -6, 26, '#0b4a2c', 1.8, 1.1)); return merge(p);
}
/** A terrace wall, laid dry: every stone its own face, dark where they meet. */
export function drywall() {
  const r = rng(31), L = 13.6, p: G[] = [box(0.5, 1.2, L, '#2c2722', { p: [-0.34, 0.5, 0], rough: 1 })], c = new THREE.Color(), joint = new THREE.Color('#2c2722'), tones = ['#7d746a', '#90867a', '#6a6259', '#9a8f7e', '#7a6a58'].map((t) => new THREE.Color(t));
  for (let y = -0.12, row = 0; row < 6; row++) { const h = 0.2 + r() * 0.08; for (let z = -L / 2; z < L / 2;) {
    const w = Math.min(0.3 + r() * 0.6, L / 2 - z + 0.02), z0 = z, y0 = y, out = 0.05 + r() * 0.09, lean = (r() - 0.5) * 0.07, top = row === 5 ? (r() - 0.3) * 0.12 : 0, tone = tones[(r() * 5) | 0];
    const g = sheet(4, 4, (u, v): V3 => { const e = (1 - Math.abs(u * 2 - 1) ** 4) * (1 - Math.abs(v * 2 - 1) ** 4); return [out * e ** 0.5 - row * 0.03 - (v === 1 && row === 5 ? 0.5 : 0), y0 + v * h + (u - 0.5) * lean * e + top * v, z0 + (1 - u) * w]; }, '#fff', { rough: 0.95 }), uv = g.attributes.uv;
    p.push(repaint(g, (k) => c.copy(joint).lerp(tone, Math.min(uv.getX(k), 1 - uv.getX(k), uv.getY(k), 1 - uv.getY(k)) < 0.01 ? 0.15 : 1))); z += w; } y += h; }
  return merge(p);
}

/* ---------- Cholistan and Thar ---------- */
const RALLI = ['#7d1a16', '#c98f12', '#124f3a', '#141c3c', '#dcd2bc', '#a8440f'].map((c) => new THREE.Color(c));
/** A ralli: patchwork, stitched by hand, no two alike. */
const ralli = (w: number, h: number, seed: number, at: (u: number, v: number) => V3) => {
  const n = 14, m = Math.max(6, Math.round((n * h) / w)), pos: number[] = [], who: number[] = []; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = at(i / n, j / m), b = at((i + 1) / n, j / m), c = at((i + 1) / n, (j + 1) / m), d = at(i / n, (j + 1) / m), x = Math.abs(i - (n - 1) / 2), y = Math.abs(j - (m - 1) / 2), rim = i === 0 || j === 0 || i === n - 1 || j === m - 1, k = rim ? 0 : ((((x + y + seed) | 0) % 4) + ((x * y) | 0) % 2 + 1) % 6, l = rim ? 0 : (k + ((i + j) % 2 ? 0 : 3)) % 6; pos.push(...a, ...b, ...c, ...a, ...c, ...d); who.push(k, k, k, l, l, l); }
  return repaint(part(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)), '#fff', { sway: 0.3, rough: 0.95 }), (i) => RALLI[who[i]]);
};
export function chaunra() { // round, mud-walled, and cool inside at fifty degrees
  const p: G[] = [], r = rng(4), hut = (x: number, z: number, k: number) => {
    p.push(lathe([[2.6 * k, 0], [2.52 * k, 0.9], [2.4 * k, 2.1 * k]], 26, '#a9835a', { p: [x, 0, z], rough: 0.95 }), lathe([[2.75 * k, 0], [2.7 * k, 0.28], [2.5 * k, 0.32]], 26, '#8f6c48', { p: [x, 0, z], rough: 0.95 })); for (const y of [0.55, 1.5]) p.push(ring(2.55 * k - y * 0.03, 0.035, '#e2d8c4', { p: [x, y * k, z], r: [H, 0, 0] }));
    for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283; p.push(slab(0.04, 0.34, 0.2, 0.01, i % 2 ? '#e2d8c4' : '#8a2c18', { p: [x + Math.cos(a) * 2.5 * k, 1.03 * k, z + Math.sin(a) * 2.5 * k], r: [0.7, -a, 0] })); }
    p.push(part(new THREE.ShapeGeometry(arch(1.1 * k, 1.75 * k), 8), '#2a1a10', { p: [x + 2.62 * k, 0.05, z], r: [0, H, 0] }));
    p.push(sheet(90, 9, (u, v): V3 => { const a = u * 6.283, s = 0.96 + 0.07 * vn(Math.floor(u * 90) * 3.7, v * 2) + 0.03 * Math.sin(v * 40), R = (0.05 + 3.5 * v ** 0.92) * k * s; return [x + Math.cos(a) * R, (5.4 - 3.65 * v ** 1.08 - 0.22 * r() * v) * k, z + Math.sin(a) * R]; }, '#8d7442', { rough: 1 })); for (const v of [0.3, 0.55, 0.8]) p.push(ring((0.05 + 3.5 * v ** 0.92) * k * 1.02, 0.04, '#5c4826', { p: [x, (5.42 - 3.65 * v ** 1.08) * k, z], r: [H, 0, 0] })); p.push(cyl(0.05, 0.16, 0.7, 8, '#6c5630', { p: [x, 5.6 * k, z] }));
  };
  hut(0, 0, 1); hut(-1.6, 7.2, 0.86); hut(-5.4, 3, 0.94);
  for (const z of [-7.2, -3.8]) p.push(cyl(0.06, 0.07, 2.3, 6, '#5a4228', { p: [3.6, 1.1, z] })); p.push(tube([[3.6, 2.15, -7.2], [3.6, 2.05, -5.5], [3.6, 2.15, -3.8]], 0.015, '#3a2c1c'), ralli(1.45, 1.6, 1, (u, v) => [3.63 + 0.04 * Math.sin(u * 9), 2.09 - v * 1.6, -7.05 + u * 1.45]), ralli(1.45, 1.6, 3, (u, v) => [3.63 + 0.04 * Math.sin(u * 8), 2.09 - v * 1.6, -5.45 + u * 1.45]));
  for (const [x, z, s] of [[3.7, 2.6, 1], [4.2, 3.2, 0.8], [3.4, 3.5, 0.9]]) p.push(lathe([[0.001, 0], [0.16, 0], [0.3, 0.22], [0.26, 0.44], [0.12, 0.54], [0.16, 0.6], [0.001, 0.6]].map(([a, b]): [number, number] => [a * s, b * s]), 16, '#8e4e2c', { p: [x, 0, z] })); return merge(p);
}
const legs = (p: G[], c: string, at: [number, number, number][], top: number, r: number) => { for (const [x, z, k] of at) p.push(taper([[x * 0.8, top, z], [x, top * 0.55, z + k * 0.5], [x, top * 0.12, z + k * 0.2 + Math.abs(k) * 0.3], [x, 0.03, z + k * 0.1 + Math.abs(k) * 0.3]], [r, r * 0.46, r * 0.32, r * 0.5], 8, c)); };
export function camel() {
  const c = '#a07c4c', p: G[] = [taper([[0, 1.55, 1.02], [0, 1.6, 0.72], [0, 1.62, 0.2], [0, 1.6, -0.35], [0, 1.6, -0.82], [0, 1.52, -1.2], [0, 1.62, -1.55], [0, 1.98, -1.76], [0, 2.34, -1.84], [0, 2.44, -2.02], [0, 2.36, -2.26], [0, 2.3, -2.42]], [0.06, 0.34, 0.47, 0.5, 0.4, 0.24, 0.18, 0.14, 0.12, 0.15, 0.11, 0.06], 14, c, {}, 0.82), ball(0.5, c, { p: [0, 2.0, 0.1], s: [0.55, 0.86, 1], rough: 0.95 }, 14)];
  legs(p, c, [[0.24, -0.72, -0.24], [-0.24, -0.66, 0.2], [0.24, 0.72, 0.22], [-0.24, 0.8, -0.2]], 1.5, 0.17); for (const s of [-1, 1]) p.push(ball(0.05, c, { p: [s * 0.1, 2.56, -1.95], s: [0.6, 1.5, 0.7] }, 6)); p.push(taper([[0, 1.6, 1.05], [0, 1.3, 1.14], [0, 1.02, 1.12]], [0.03, 0.022, 0.05], 5, '#5c4428'));
  p.push(ralli(1.5, 1.1, 2, (u, v) => { const a = (v - 0.5) * 3.5, h = Math.cos(a) > 0 ? Math.cos(a) : Math.cos(a) * 1.1; return [Math.sin(a) * (0.5 + 0.03 * Math.sin(u * 20)), 1.72 + h * (0.76 - 0.32 * Math.abs(u - 0.42) * 2), -0.55 + u * 1.3]; })); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) p.push(cyl(0.02, 0.035, 0.18, 5, i % 2 ? '#c98f12' : '#7d1a16', { p: [s * 0.5, 1.42, -0.5 + i * 0.145], sway: 0.3 })); return merge(p);
}
export function buffalo() {
  const c = '#24201e', o = { rough: 0.55 }, p: G[] = [taper([[0, 1.12, 1.12], [0, 1.12, 0.85], [0, 1.05, 0.3], [0, 1.03, -0.3], [0, 1.12, -0.8], [0, 1.14, -1.15], [0, 1.1, -1.42], [0, 1.0, -1.68], [0, 0.88, -1.88]], [0.08, 0.4, 0.52, 0.54, 0.44, 0.3, 0.22, 0.19, 0.12], 14, c, o, 0.86)]; legs(p, c, [[0.27, -0.72, 0.05], [-0.27, -0.66, 0.1], [0.27, 0.82, -0.06], [-0.27, 0.78, 0.08]], 0.95, 0.19);
  for (const s of [-1, 1]) p.push(taper([[s * 0.13, 1.24, -1.46], [s * 0.36, 1.26, -1.36], [s * 0.46, 1.36, -1.16], [s * 0.34, 1.46, -1.04]], [0.06, 0.05, 0.035, 0.01], 7, '#3c3630', { rough: 0.4 }), ball(0.1, c, { p: [s * 0.25, 1.12, -1.42], s: [1.5, 0.5, 0.7] }, 8)); p.push(taper([[0, 1.25, 1.14], [0, 0.95, 1.22], [0, 0.55, 1.2]], [0.035, 0.022, 0.05], 5, c)); return merge(p);
}

/** A saint's grave by the road: whitewash, a green dome, flags, small lamps. */
export function mazar() {
  const w = '#dcded2', g = '#0e6446', p: G[] = [slab(7.6, 0.6, 7.6, 0.06, '#c4beb0', { p: [0, 0.3, 0] }), slab(4.4, 3.5, 4.4, 0.06, w, { p: [0, 2.3, 0] }), slab(4.8, 0.24, 4.8, 0.05, g, { p: [0, 4.1, 0] }), cyl(1.75, 1.8, 0.7, 24, w, { p: [0, 4.5, 0] }), lathe(onion.map(([x, y]): [number, number] => [x * 1.75, y * 1.6]), 28, g, { p: [0, 4.8, 0], rough: 0.35 }), lathe([[0.001, 0], [0.09, 0.1], [0.03, 0.3], [0.1, 0.5], [0.001, 1.1]], 8, '#b98a3a', { p: [0, 7.55, 0], metal: 1, rough: 0.3 })];
  for (let k = 0; k < 4; k++) p.push(niche(1.9, 2.9, g, k * H, 2.22, 0.62), niche(1.45, 2.5, k === 1 ? '#c8803a' : '#a9b7a6', k * H, 2.25, 0.62, { glow: k === 1 ? 0.7 : 0 })); for (const x of [-2.1, 2.1]) for (const z of [-2.1, 2.1]) p.push(cyl(0.2, 0.26, 1.2, 10, w, { p: [x, 4.7, z] }), ball(0.27, g, { p: [x, 5.4, z], s: [1, 1.3, 1], rough: 0.35 }, 10));
  p.push(...flag(3.4, -3.3, 8.4, '#0c5c3a', 1.9, 1.1), ...flag(3.4, 3.3, 7.4, '#8c1420', 1.7, 1), ...flag(-3.2, -3, 9, '#8c1420', 1.8, 1), ...flag(-3.2, 3.2, 8, '#0c5c3a', 1.7, 1)); p.push(tube([[3.4, 6.6, -3.3], [3.4, 5.5, 0], [3.4, 6.2, 3.3]], 0.012, '#1a1612'));
  for (let i = 1; i < 14; i++) { const u = i / 14; p.push(ball(0.06, ['#ffb648', '#48e088', '#ff5038'][i % 3], { p: [3.4, mix(6.6, 6.2, u) - 3.4 * u * (1 - u), -3.3 + u * 6.6], glow: 1 }, 6)); } for (let i = 0; i < 9; i++) p.push(lathe([[0.001, 0], [0.09, 0], [0.12, 0.06]], 8, '#8e4e2c', { p: [3.6, 0.6, -2.8 + i * 0.7] }), ball(0.05, '#ffb040', { p: [3.6, 0.72, -2.8 + i * 0.7], s: [0.7, 1.5, 0.7], glow: 1 }, 6)); return merge(p);
}
