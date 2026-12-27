import * as THREE from 'three';
import { canvas, paintCab, paintCrest, paintCrown, paintSide, tailSteps, type TailPart } from './art.ts';
import { ball, box, cyl, lathe, merge, part, ring, sheet, slab, tube, type Finish, type V3 } from './build.ts';
import { U, glows, mat } from './shader.ts';
import { VERSES } from './story.ts';

const CHROME: Finish = { metal: 1, rough: 0.16 }, BRASS: Finish = { metal: 1, rough: 0.26 }, RUBBER: Finish = { rough: 0.88 }, IRON: Finish = { metal: 0.4, rough: 0.62 }, GLASS: Finish = { rough: 0.03 }, WOOD: Finish = { rough: 0.7 };
const cr = '#d9dbdd', br = '#d9a24a', rb = '#0d0d0e', ir = '#1b1c1f', gl = '#030506';
const on = (o: Finish, p: V3, r?: V3, s?: V3): Finish => ({ ...o, p, r, s });
export const REAR = 3.92;
const FLOOR = 1.08, TOP = 3.56, HALF = 1.26, FRONT = -1.6;

const crownAt = (u: number, v: number): V3 => {
  const x = u * 2 - 1, a = Math.abs(x);
  const h = 1.12 + 0.52 * Math.exp(-((x / 0.36) ** 2)) + 0.24 * Math.exp(-(((a - 0.8) / 0.17) ** 2)) - 0.3 * Math.max(0, a - 0.9) * 10 * 0.35;
  return [x * (1.27 + 0.2 * v), 2.98 + v * h, -2.5 - 1.15 * v ** 1.25 * (1 - 0.3 * x * x)];
};

function chassis() {
  const p = [slab(0.16, 0.24, 7.7, 0.03, ir, on(IRON, [-0.46, 0.8, 0])), slab(0.16, 0.24, 7.7, 0.03, ir, on(IRON, [0.46, 0.8, 0])), box(2.42, 0.12, 5.4, '#2a1d14', on(WOOD, [0, 1.0, 1.14]))];
  for (const z of [-2.85, 1.35, 2.55]) p.push(cyl(0.09, 0.09, 1.9, 10, ir, on(IRON, [0, 0.54, z], [0, 0, Math.PI / 2])), ball(0.24, ir, on(IRON, [0, 0.54, z])));
  for (const s of [-1, 1]) {
    p.push(cyl(0.29, 0.29, 1.25, 20, '#8f1d18', on({ rough: 0.35 }, [s * 0.92, 0.72, -0.55], [Math.PI / 2, 0, 0]))); // fuel tank
    for (const z of [-0.95, -0.15]) p.push(ring(0.297, 0.018, cr, on(CHROME, [s * 0.92, 0.72, z])));
    p.push(slab(0.5, 0.42, 0.7, 0.04, '#16507e', on({ rough: 0.4 }, [s * 0.92, 0.7, 0.55])), tube([[s * 1.16, 0.52, -1.3], [s * 1.18, 0.5, -0.4], [s * 1.18, 0.5, 0.7]], 0.026, cr, CHROME));
    p.push(sheet(16, 1, (u, v) => { const a = u * Math.PI; return [s * (0.72 + 0.56 * v), 0.56 + Math.sin(a) * 0.68, 1.95 - Math.cos(a) * 1.28]; }, '#111317', { ...IRON }), slab(0.5, 0.62, 0.03, 0.01, '#101010', on(RUBBER, [s * 0.94, 0.5, 3.5])));
    p.push(slab(0.42, 0.06, 0.34, 0.02, cr, on(CHROME, [s * 1.0, 0.62, -1.88])));
  }
  p.push(tube([[0.7, 0.62, -1.2], [0.75, 0.55, 1], [0.8, 0.5, 3.6]], 0.05, '#3a2a22', IRON));
  return p;
}

function cabTrim() {
  const p: THREE.BufferGeometry[] = [];
  // grille, lamps, bumper
  p.push(slab(1.42, 0.64, 0.08, 0.06, cr, on(CHROME, [0, 1.36, -3.98])), box(1.3, 0.52, 0.04, '#050506', on(RUBBER, [0, 1.36, -4.015])));
  for (let i = 0; i < 15; i++) p.push(cyl(0.017, 0.017, 0.54, 8, cr, on(CHROME, [-0.6 + i * 0.0857, 1.36, -4.04])));
  p.push(slab(1.36, 0.05, 0.05, 0.02, br, on(BRASS, [0, 1.36, -4.06])), cyl(0.15, 0.15, 0.05, 24, br, on(BRASS, [0, 1.36, -4.08], [Math.PI / 2, 0, 0])), part(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 5), '#8f1d18', on({ rough: 0.3 }, [0, 1.36, -4.11], [Math.PI / 2, 0, 0])));
  for (const s of [-1, 1]) {
    p.push(lathe([[0, 0], [0.19, 0], [0.215, 0.05], [0.2, 0.1], [0.16, 0.11]], 26, cr, on(CHROME, [s * 0.9, 1.36, -3.93], [-Math.PI / 2, 0, 0])), ball(0.162, '#fff0cf', on({ ...GLASS, glow: 1 }, [s * 0.9, 1.36, -4.0], undefined, [1, 1, 0.42]), 18), ring(0.24, 0.022, br, on(BRASS, [s * 0.9, 1.36, -3.97])));
    p.push(ball(0.06, '#ff7a10', on({ ...GLASS, glow: 0.7 }, [s * 0.9, 1.7, -3.93])), slab(0.05, 0.3, 0.06, 0.02, cr, on(CHROME, [s * 0.62, 0.62, -4.08])));
    // fender lip over the wheel, door furniture, glass
    p.push(ring(0.67, 0.05, cr, on(CHROME, [s * 1.09, 0.6, -2.85], [0, Math.PI / 2, 0]), Math.PI, 26));
    p.push(slab(0.03, 0.05, 0.17, 0.015, cr, on(CHROME, [s * 1.1, 1.86, -1.98])), part(new THREE.ShapeGeometry(sideGlass()), gl, on(GLASS, [s * 1.082, 0, 0], [0, -Math.PI / 2, 0])));
    p.push(tube([[s * 1.09, 2.18, -1.86], [s * 1.09, 2.2, -2.9], [s * 1.09, 2.94, -2.68], [s * 1.09, 2.94, -1.86], [s * 1.09, 2.18, -1.86]], 0.016, cr, CHROME, 40));
    // mirrors with parandas: black tassels against the evil eye
    p.push(tube([[s * 1.06, 2.3, -2.95], [s * 1.42, 2.42, -3.02], [s * 1.46, 2.8, -3.0], [s * 1.08, 2.92, -2.75]], 0.018, cr, CHROME), slab(0.05, 0.42, 0.24, 0.03, cr, on(CHROME, [s * 1.46, 2.58, -3.01], [0, s * 0.18, 0])));
    for (let i = 0; i < 9; i++) p.push(cyl(0.004, 0.012, 0.62, 4, '#050505', on({ ...RUBBER, sway: 0.8 }, [s * 1.44 + Math.cos(i * 0.7) * 0.025, 2.03, -3.0 + Math.sin(i * 0.7) * 0.025])));
    p.push(ball(0.045, '#a3142a', on(RUBBER, [s * 1.44, 2.35, -3.0])));
  }
  p.push(slab(2.46, 0.27, 0.17, 0.06, cr, on(CHROME, [0, 0.76, -4.16])), slab(0.62, 0.18, 0.02, 0.01, '#d8b23a', on({ rough: 0.4 }, [0, 0.77, -4.255])));
  for (let i = 0; i < 6; i++) p.push(slab(0.13, 0.27, 0.176, 0.02, i % 2 ? '#8f1d18' : '#c98a16', on({ rough: 0.35 }, [(i < 3 ? -1.13 : 0.83) + (i % 3) * 0.15, 0.76, -4.162])));
  // split windscreen, visor, wipers
  const lean: V3 = [-0.366, 0, 0];
  for (const s of [-1, 1]) p.push(slab(0.92, 0.84, 0.02, 0.06, gl, on(GLASS, [s * 0.49, 2.6, -2.985], lean)), cyl(0.008, 0.008, 0.6, 5, '#111', on(IRON, [s * 0.42, 2.44, -3.07], [-0.366, 0, s * 0.9])));
  p.push(slab(0.06, 0.9, 0.04, 0.02, cr, on(CHROME, [0, 2.6, -2.995], lean)), slab(2.06, 0.05, 0.05, 0.02, cr, on(CHROME, [0, 2.18, -3.15])));
  p.push(sheet(20, 3, (u, v) => { const x = u * 2 - 1; return [x * 1.08, 3.05 - v * 0.1 - v * v * 0.05, -2.82 - v * 0.34]; }, '#7a1814', { rough: 0.3 }));
  // garland across the glass
  for (let i = 0; i < 38; i++) { const x = i / 37 * 2 - 1; p.push(ball(0.036, i % 5 ? '#d97a08' : '#a3142a', on({ rough: 0.9, sway: 0.25 }, [x * 0.94, 2.9 - (1 - x * x) * 0.2 - 0.04 * Math.abs(Math.sin(x * 6.3)), -3.04]), 6)); }
  // air horns
  for (const [x, l] of [[-0.62, 0.62], [-0.4, 0.5], [0.4, 0.5], [0.62, 0.62]]) p.push(lathe([[0.018, 0], [0.02, l * 0.55], [0.035, l * 0.8], [0.075, l * 0.96], [0.095, l]], 16, cr, on(CHROME, [x, 3.2, -2.25], [-Math.PI / 2, 0, 0])));
  return p;
}
const sideGlass = () => { const s = new THREE.Shape(); s.moveTo(-1.86, 2.2); s.lineTo(-2.9, 2.22); s.lineTo(-2.68, 2.94); s.lineTo(-1.86, 2.94); return s; };

function cabShell() {
  const s = new THREE.Shape();
  s.moveTo(-1.72, 0.86); s.lineTo(-2.2, 0.86); s.absarc(-2.85, 0.6, 0.66, 0.4, Math.PI - 0.4, false); s.lineTo(-3.72, 0.86);
  s.quadraticCurveTo(-3.96, 0.86, -3.96, 1.1); s.lineTo(-3.96, 1.72); s.quadraticCurveTo(-3.95, 2.0, -3.7, 2.06); s.lineTo(-3.14, 2.16); s.lineTo(-2.84, 2.98); s.quadraticCurveTo(-2.79, 3.12, -2.62, 3.12); s.lineTo(-1.72, 3.14); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 2.0, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.07, bevelSegments: 4, curveSegments: 14 });
  g.translate(0, 0, -1); g.rotateY(-Math.PI / 2);
  const P = g.attributes.position, N = g.attributes.normal, uv = g.attributes.uv; // livery projected from the side, or the front for the nose
  for (let i = 0; i < P.count; i++) {
    const side = Math.abs(N.getX(i)) > 0.6, v = (P.getY(i) - 0.8) / 2.4;
    uv.setXY(i, side ? ((P.getZ(i) + 4.05) / 2.4) * 0.5 : 0.5 + ((P.getX(i) + 1.1) / 2.2) * 0.5, v);
  }
  return part(g, '#fff', { rough: 0.4 });
}

function bodyTrim() {
  const p: THREE.BufferGeometry[] = [], L = REAR - FRONT, mid = (REAR + FRONT) / 2;
  const fret = new THREE.Shape(); fret.moveTo(0, 0); // pierced boards along the top
  const n = 26, w = L / n; for (let i = 0; i < n; i++) { fret.lineTo(i * w + 0.012, 0.1); fret.absarc((i + 0.5) * w, 0.12, w / 2 - 0.012, Math.PI, 0, true); fret.lineTo((i + 1) * w, 0); } fret.closePath();
  for (let i = 0; i < n; i++) { const h = new THREE.Path(); h.absarc((i + 0.5) * w, 0.11, 0.045, 0, Math.PI * 2, true); fret.holes.push(h); }
  for (const s of [-1, 1]) {
    p.push(slab(0.13, 0.15, L + 0.1, 0.035, '#9a1c18', on({ rough: 0.35 }, [s * HALF, TOP, mid])), slab(0.13, 0.15, L + 0.1, 0.035, '#0e5c34', on({ rough: 0.35 }, [s * HALF, FLOOR, mid])));
    p.push(tube([[s * 1.335, TOP, FRONT], [s * 1.335, TOP, mid], [s * 1.335, TOP, REAR]], 0.02, br, BRASS), tube([[s * 1.335, FLOOR, FRONT], [s * 1.335, FLOOR, mid], [s * 1.335, FLOOR, REAR]], 0.02, cr, CHROME));
    p.push(part(new THREE.ExtrudeGeometry(fret, { depth: 0.035, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 1, curveSegments: 7 }), '#8a1a16', on({ rough: 0.34 }, [s * 1.27, TOP + 0.06, REAR], [0, Math.PI / 2, 0])));
    for (const f of [0, 0.255, 0.4985, 0.742, 1]) { // turned posts between the painted panels
      const z = lathe([[0.001, 0], [0.05, 0], [0.056, 0.1], [0.036, 0.2], [0.03, 0.6], [0.045, 0.72], [0.034, 0.84], [0.034, 1.64], [0.045, 1.76], [0.03, 1.88], [0.036, 2.28], [0.056, 2.38], [0.05, 2.46], [0.001, 2.46]], 12, f % 1 ? cr : br, on(f % 1 ? CHROME : BRASS, [s * 1.29, FLOOR + 0.02, REAR - f * L]));
      p.push(z);
    }
    for (let i = 0; i < 3; i++) p.push(ball(0.07, i === 1 ? '#ff8a10' : '#ff1208', on({ ...GLASS, glow: 1 }, [s * (1.02 - i * 0.19), 0.86, REAR + 0.13], undefined, [1, 1, 0.5])), ring(0.078, 0.014, cr, on(CHROME, [s * (1.02 - i * 0.19), 0.86, REAR + 0.13])));
    p.push(slab(0.09, 2.62, 0.12, 0.03, '#9a1c18', on({ rough: 0.34 }, [s * 1.27, (FLOOR + TOP) / 2, REAR + 0.01])));
    for (const y of [1.6, 2.35, 3.1]) p.push(slab(0.3, 0.05, 0.03, 0.012, cr, on(CHROME, [s * 1.12, y, REAR + 0.045])), cyl(0.032, 0.032, 0.16, 10, br, on(BRASS, [s * 1.24, y, REAR + 0.07])));
  }
  for (const y of [FLOOR, TOP]) p.push(slab(2.62, 0.12, 0.12, 0.03, '#9a1c18', on({ rough: 0.34 }, [0, y, REAR + 0.01])), tube([[-1.3, y, REAR + 0.08], [0, y, REAR + 0.08], [1.3, y, REAR + 0.08]], 0.017, br, BRASS));
  p.push(slab(2.5, 0.2, 0.14, 0.05, cr, on(CHROME, [0, 0.86, REAR + 0.05])), slab(0.6, 0.2, 0.03, 0.01, '#d8b23a', on({ rough: 0.4 }, [0, 0.62, REAR + 0.08])));
  p.push(box(2.46, 2.4, 0.04, '#24180f', on(WOOD, [0, 2.32, FRONT])));
  // the load, under canvas and rope
  const swell = (u: number, v: number) => 0.5 * (1 - (u * 2 - 1) ** 4) * Math.min(1, v * 9, (1 - v) * 9) + 0.06 * Math.sin(u * 9 + v * 13) * Math.sin(v * 21);
  p.push(sheet(26, 44, (u, v) => [(u * 2 - 1) * 1.2, TOP - 0.06 + swell(u, v), REAR - 0.1 - v * (L - 0.2)], '#5a5235', { rough: 0.95 }));
  for (let i = 0; i < 6; i++) { const v = 0.1 + i * 0.16; p.push(tube([0, 0.15, 0.35, 0.5, 0.65, 0.85, 1].map((u): V3 => [(u * 2 - 1) * 1.21, TOP - 0.03 + swell(u, v) * 0.96, REAR - 0.1 - v * (L - 0.2)]), 0.016, '#b79a62', { rough: 0.95 })); }
  // crown rim, finials, stays
  const rim = Array.from({ length: 33 }, (_, i): V3 => crownAt(i / 32, 1)); p.push(tube(rim, 0.034, br, BRASS, 90, 8));
  for (let i = 0; i <= 16; i++) { const [x, y, z] = crownAt(i / 16, 1); p.push(lathe([[0.001, 0], [0.022, 0.01], [0.012, 0.03], [0.032, 0.07], [0.014, 0.115], [0.001, 0.13]], 8, i % 2 ? cr : br, on(i % 2 ? CHROME : BRASS, [x, y, z], [-0.5, 0, 0]))); }
  for (const s of [-1, 1]) p.push(tube([[s * 0.8, 4.2, -3.2], [s * 0.9, 3.95, -2.2], [s * 1.0, 3.6, -1.5]], 0.028, cr, CHROME), tube([crownAt(s > 0 ? 1 : 0, 0), crownAt(s > 0 ? 1 : 0, 0.5), crownAt(s > 0 ? 1 : 0, 1)], 0.034, br, BRASS));
  return p;
}

function wheel() {
  const R = 0.54;
  return merge([
    lathe([[0.3, -0.13], [0.42, -0.15], [0.5, -0.145], [R, -0.1], [R, -0.06], [R - 0.018, -0.055], [R - 0.018, -0.035], [R, -0.03], [R, 0.03], [R - 0.018, 0.035], [R - 0.018, 0.055], [R, 0.06], [R, 0.1], [0.5, 0.145], [0.42, 0.15], [0.3, 0.13]], 36, rb, on(RUBBER, [0, 0, 0], [0, 0, -Math.PI / 2])),
    ...[-1, 1].flatMap((s) => [
      lathe([[0.31, 0.125], [0.3, 0.09], [0.23, 0.05], [0.12, 0.06], [0.11, 0.13], [0.06, 0.17], [0.001, 0.18]].map(([x, y]): [number, number] => [x, y * s]), 30, '#a01d18', on({ rough: 0.38 }, [0, 0, 0], [0, 0, -Math.PI / 2])),
      ring(0.305, 0.017, cr, on(CHROME, [s * 0.125, 0, 0], [0, Math.PI / 2, 0])), ring(0.21, 0.012, '#d9a514', on({ rough: 0.4 }, [s * 0.062, 0, 0], [0, Math.PI / 2, 0])),
      ...Array.from({ length: 8 }, (_, i) => cyl(0.021, 0.021, 0.05, 6, cr, on(CHROME, [s * 0.075, Math.cos(i * 0.785) * 0.16, Math.sin(i * 0.785) * 0.16], [0, 0, Math.PI / 2]))),
    ]),
  ]);
}

/* ---------- what you carry: one thing on the roof for every fork ---------- */

const leg = (x: number, z: number, h: number, c: string) => cyl(0.028, 0.022, h, 8, c, on({ rough: 0.4 }, [x, h / 2, z]));
const bike = () => {
  const f = '#8f1d18', p: THREE.BufferGeometry[] = [];
  for (const x of [-0.36, 0.36]) { p.push(ring(0.25, 0.018, rb, on(RUBBER, [x, 0.26, 0])), ring(0.235, 0.007, cr, on(CHROME, [x, 0.26, 0]))); for (let i = 0; i < 8; i++) p.push(cyl(0.003, 0.003, 0.47, 4, cr, on(CHROME, [x, 0.26, 0], [0, 0, i * 0.3927]))); }
  const T = (a: V3, b: V3) => p.push(tube([a, a.map((v, i) => (v + b[i]) / 2) as V3, b], 0.013, f, { rough: 0.35 }, 2));
  T([-0.36, 0.26, 0], [-0.05, 0.26, 0]); T([-0.05, 0.26, 0], [-0.12, 0.6, 0]); T([-0.36, 0.26, 0], [-0.11, 0.55, 0]); T([-0.11, 0.55, 0], [0.26, 0.56, 0]); T([-0.05, 0.26, 0], [0.27, 0.5, 0]); T([0.36, 0.26, 0], [0.25, 0.66, 0]);
  p.push(tube([[0.2, 0.7, -0.17], [0.25, 0.67, 0], [0.2, 0.7, 0.17]], 0.012, cr, CHROME), slab(0.18, 0.04, 0.1, 0.02, '#1c120c', on({ rough: 0.6 }, [-0.13, 0.63, 0]))); return merge(p);
};
const garland = (a: string, b: string) => {
  const p: THREE.BufferGeometry[] = [];
  const hang = (n: number, f: (t: number) => V3) => { for (let i = 0; i <= n; i++) p.push(ball(0.05, i % 6 ? a : b, on({ rough: 0.92, sway: 0.2 }, f(i / n)), 7)); };
  hang(64, (t) => [(t * 2 - 1) * 1.28, 3.74 - 0.14 * Math.abs(Math.sin(t * Math.PI * 3)), REAR + 0.13]);
  for (const s of [-1, 1]) hang(26, (t) => [s * 1.3, 3.74 - t * 1.4, REAR + 0.14]);
  hang(70, (t) => { const [x, y, z] = crownAt(t, 0.86); return [x, y - 0.12 * Math.abs(Math.sin(t * Math.PI * 5)), z - 0.09]; });
  return merge(p);
};
type Load = { at: V3; turn?: number; build: () => THREE.BufferGeometry };
const TARP = TOP + 0.43;
export const LOADS: Record<string, Load> = {
  rose: { at: [0, TARP, 2.7], build: () => { // charpai
    const p = [[-0.42, -0.85], [0.42, -0.85], [-0.42, 0.85], [0.42, 0.85]].map(([x, z]) => leg(x, z, 0.4, '#9a4a14')); for (const x of [-0.42, 0.42]) p.push(cyl(0.025, 0.025, 1.7, 8, '#7a3a12', on(WOOD, [x, 0.33, 0], [Math.PI / 2, 0, 0]))); for (const z of [-0.85, 0.85]) p.push(cyl(0.025, 0.025, 0.84, 8, '#7a3a12', on(WOOD, [0, 0.33, z], [0, 0, Math.PI / 2])));
    for (let i = 0; i < 15; i++) p.push(box(0.045, 0.012, 1.68, i % 2 ? '#d8c8a0' : '#b79a62', on({ rough: 0.95 }, [-0.385 + i * 0.055, 0.34, 0]))); for (let i = 0; i < 28; i++) p.push(box(0.82, 0.01, 0.034, '#cdb98c', on({ rough: 0.95 }, [0, 0.347, -0.8 + i * 0.0593]))); return merge(p); } },
  eagle: { at: [0.1, TARP, 2.8], turn: 0.12, build: () => merge([slab(1.0, 0.34, 0.6, 0.05, '#5a3418', on({ rough: 0.5 }, [0, 0.17, 0])), slab(0.78, 0.26, 0.5, 0.05, '#1c3550', on({ rough: 0.55 }, [0.04, 0.48, 0.02], [0, 0.2, 0])), ...[-0.28, 0.28].map((x) => slab(0.06, 0.36, 0.62, 0.02, '#2a160a', on({ rough: 0.6 }, [x, 0.17, 0]))), slab(0.16, 0.05, 0.03, 0.01, br, on(BRASS, [0, 0.24, 0.31])), cyl(0.1, 0.1, 0.24, 14, '#a8641c', on({ ...GLASS }, [-0.4, 0.47, 0.1])), cyl(0.105, 0.105, 0.04, 14, br, on(BRASS, [-0.4, 0.61, 0.1]))]) },
  clock: { at: [-0.55, TARP, 1.55], turn: -0.1, build: () => merge([slab(0.5, 0.86, 0.5, 0.02, '#54605c', on({ metal: 0.3, rough: 0.45 }, [0, 0.26, 0], [Math.PI / 2, 0, 0])), ...[-0.26, 0.02, 0.28].map((z) => slab(0.42, 0.02, 0.24, 0.01, '#6a7773', on({ metal: 0.3, rough: 0.4 }, [0, 0.52, z]))), ...[-0.26, 0.02, 0.28].map((z) => slab(0.14, 0.02, 0.03, 0.008, cr, on(CHROME, [0, 0.54, z])))]) },
  kite: { at: [-0.5, TARP, 1.5], build: () => { const q = (c: string, a: V3, b: V3, d: V3) => part(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...d, ...a, ...d, ...b], 3)), c, { rough: 0.6, sway: 1.6, p: [0, 1.7, 0.5], r: [0.5, 0.3, 0.2] }); const t: V3 = [0, 0.62, 0], l: V3 = [-0.55, 0.08, 0.05], r: V3 = [0.55, 0.08, 0.05], b: V3 = [0, -0.55, 0]; return merge([q('#b3125a', t, l, b), q('#d9a514', t, b, r), tube([[0, 1.6, 0.4], [0.05, 0.9, 0.2], [0, 0.05, 0]], 0.005, '#ddd', { sway: 0.5 }), cyl(0.09, 0.09, 0.2, 16, '#c98a16', on(WOOD, [0, 0.1, 0], [0, 0, Math.PI / 2]))]); } },
  plane: { at: [0.5, TARP, 1.5], turn: 0.2, build: () => merge([slab(0.72, 0.5, 0.42, 0.06, '#8a2a2a', on({ rough: 0.35 }, [0, 0.27, 0])), ...[-0.2, 0, 0.2].map((x) => slab(0.025, 0.5, 0.44, 0.01, '#6a1c1c', on({ rough: 0.35 }, [x, 0.27, 0]))), tube([[-0.14, 0.52, 0], [-0.12, 0.72, 0], [0.12, 0.72, 0], [0.14, 0.52, 0]], 0.013, cr, CHROME), slab(0.12, 0.17, 0.006, 0.01, '#ece8dc', on({ rough: 0.8, sway: 0.2 }, [0.2, 0.44, 0.225]))]) },
  minar: { at: [0.95, TOP + 0.1, 3.6], build: () => merge([cyl(0.018, 0.022, 1.9, 8, cr, on(CHROME, [0, 0.95, 0])), ball(0.04, br, on(BRASS, [0, 1.92, 0])), sheet(14, 8, (u, v) => [0, 1.86 - v * 0.62, u * 0.98 + 0.01], '#0a4d2a', { rough: 0.8, sway: 1.1 }), sheet(4, 8, (u, v) => [0.004, 1.86 - v * 0.62, u * 0.25 + 0.01], '#e8e8e2', { rough: 0.8, sway: 1.1 }), sheet(4, 8, (u, v) => [-0.004, 1.86 - v * 0.62, 0.26 - u * 0.25], '#e8e8e2', { rough: 0.8, sway: 1.1 })]) },
  parrots: { at: [0, 0, 0], build: () => garland('#d9780a', '#c8a00c') }, heart: { at: [0, 0, 0], build: () => garland('#9a0f22', '#e0d2c0') },
  eyes: { at: [0.55, TARP, 0.4], turn: 0.5, build: () => merge([lathe([[0.001, 0], [0.2, 0.02], [0.36, 0.08], [0.46, 0.17]], 26, '#c4c8ca', on({ metal: 0.5, rough: 0.4 }, [0, 0.42, 0], [0.9, 0, 0])), cyl(0.02, 0.02, 0.42, 6, ir, on(IRON, [0, 0.21, 0])), ...[0, 2.1, 4.2].map((a) => cyl(0.01, 0.01, 0.5, 5, cr, on(CHROME, [Math.cos(a) * 0.1, 0.6, 0.22 + Math.sin(a) * 0.1], [0.9, 0, 0])))]) },
  teapot: { at: [0.42, TARP, 0.35], turn: 1.45, build: bike },
  key: { at: [-0.35, TARP, -0.5], turn: 0.06, build: () => merge([slab(0.86, 0.09, 1.7, 0.02, '#0e5c34', on({ rough: 0.55 }, [0, 0.05, 0])), ...[-0.42, 0.42].flatMap((z) => [-0.2, 0.2].map((x) => slab(0.3, 0.04, 0.6, 0.015, '#0a4527', on({ rough: 0.55 }, [x, 0.1, z])))), ring(0.05, 0.012, br, on(BRASS, [0.33, 0.14, 0.05], [Math.PI / 2, 0, 0]))]) },
  lamp: { at: [-0.45, TARP, -0.4], build: () => { const p = [lathe([[0.001, 0], [0.16, 0], [0.23, 0.26], [0.25, 0.3], [0.22, 0.3], [0.2, 0.25], [0.001, 0.25]], 18, '#8a4524', { rough: 0.85 }), cyl(0.014, 0.026, 0.62, 7, '#4a3420', on({ rough: 0.9 }, [0, 0.55, 0]))]; for (let i = 0; i < 90; i++) { const a = i * 2.4, e = Math.sqrt(i / 90), y = 0.98 + (1 - e) * 0.4 - (i % 7) * 0.03; p.push(part(new THREE.PlaneGeometry(0.05, 0.22), i % 3 ? '#1f4a16' : '#356a1e', { rough: 0.45, sway: 0.7, p: [Math.cos(a) * e * 0.36, y, Math.sin(a) * e * 0.36], r: [1.1 + (i % 5) * 0.12, a, 0.4] })); } return merge(p); } },
  moonroad: { at: [0.45, TARP, -0.75], build: () => part(wheel(), '#ffffff', { r: [0, 0, Math.PI / 2 - 0.1], p: [0, 0.17, 0], rough: 0.7 }) },
};

/* ---------- assembly ---------- */

export interface Truck { root: THREE.Group; body: THREE.Group; /** All at once, or only the named parts, a piece per frame. */ repaint(motifs: string[], plate: string, final?: boolean, only?: TailPart[]): void; setLoads(motifs: string[]): void; tick(dt: number, speed: number, lit: number): void; tailCanvas: HTMLCanvasElement; spin: THREE.Object3D[] }

export function makeTruck(res: number, aniso: number): Truck {
  const tex = (w: number, h: number, fn: (c: CanvasRenderingContext2D) => void, soft = false) => {
    const k = soft ? 1 : res, [el, c] = canvas(w * k, h * k, soft); c.scale(k, k); // the tailgate repaints while you drive, so it stays small
    fn(c);
    const t = new THREE.CanvasTexture(el); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return { el, c, t };
  };
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const add = (g: THREE.BufferGeometry, m: THREE.Material, to: THREE.Object3D = body) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; to.add(o); return o; };
  const metal = mat('', { side: THREE.DoubleSide });
  add(merge([...chassis(), ...cabTrim(), ...bodyTrim()]), metal);

  const white = (g: THREE.BufferGeometry) => g, side = tex(1024, 512, (c) => paintSide(c, '#0d3f7a')), cab = tex(1024, 512, (c) => paintCab(c, '#0d3f7a')), crown = tex(1024, 512, paintCrown), crest = tex(512, 128, paintCrest), tail = tex(1024, 1024, () => {}, true);
  const both = (t: THREE.Texture) => mat('PAINTED', { map: t, side: THREE.DoubleSide });
  const L = REAR - FRONT;
  add(merge([1, -1].map((s) => white(sheet(20, 8, (u, v) => [s * 1.275, FLOOR + v * (TOP - FLOOR), s > 0 ? REAR - u * L : FRONT + u * L], '#fff')))), both(side.t));
  add(cabShell(), both(cab.t));
  add(sheet(48, 14, crownAt, '#fff'), both(crown.t));
  add(sheet(40, 5, (u, v) => { const x = u * 2 - 1; return [x * 1.3, TOP + 0.04 + v * (0.3 + 0.34 * Math.exp(-((x / 0.4) ** 2)) + 0.06 * Math.abs(Math.sin(u * Math.PI * 8))), REAR + 0.02 + 0.1 * v]; }, '#fff'), both(crest.t));
  add(sheet(8, 8, (u, v) => [(u * 2 - 1) * 1.24, FLOOR + v * (TOP - FLOOR), REAR], '#fff'), mat('PAINTED TAIL', { map: tail.t }));

  const wg = wheel(), spin: THREE.Object3D[] = [];
  for (const s of [-1, 1]) for (const [x, z] of [[0.95, -2.85], [0.98, 1.35], [0.68, 1.35], [0.98, 2.55], [0.68, 2.55]]) { const w = add(wg, metal, root); w.position.set(s * x, 0.54, z); spin.push(w); }

  // chains of steel leaves that swing and glint
  const drop = merge([lathe([[0.001, 0], [0.012, -0.01], [0.012, -0.05], [0.034, -0.1], [0.028, -0.15], [0.001, -0.19]], 6, cr, { metal: 1, rough: 0.2, sway: 0.35, s: [1, 1, 0.35] })]);
  const spots: V3[] = [];
  for (const s of [-1, 1]) for (let i = 0; i < 62; i++) spots.push([s * 1.31, FLOOR - 0.06, FRONT + 0.05 + (i / 61) * (L - 0.1)]);
  for (let i = 0; i < 28; i++) spots.push([-1.2 + (i / 27) * 2.4, 0.77, REAR + 0.1], [-1.18 + (i / 27) * 2.36, 0.63, -4.17]);
  const drops = new THREE.InstancedMesh(drop, metal, spots.length), m4 = new THREE.Matrix4();
  spots.forEach(([x, y, z], i) => drops.setMatrixAt(i, m4.makeRotationY(Math.abs(z) > REAR ? 0 : Math.PI / 2).setPosition(x, y, z)));
  drops.castShadow = true; drops.receiveShadow = true; drops.frustumCulled = false; body.add(drops);

  // bulbs: each small thing you stop for lights a few more
  const at: V3[] = [];
  for (let i = 0; i <= 26; i++) { const [x, y, z] = crownAt(i / 26, 0.955); at.push([x, y, z - 0.05], [x, y, z + 0.06]); }
  for (let i = 0; i < 16; i++) at.push([-1.2 + i * 0.16, TOP, REAR + 0.12]);
  for (const s of [-1, 1]) { for (let i = 0; i < 14; i++) at.push([s * 1.34, FLOOR + 0.12 + i * 0.175, REAR + 0.1]); for (let i = 0; i < 24; i++) at.push([s * 1.36, TOP + 0.06, REAR - i * 0.235]); }
  const order = at.map((_, i) => (i * 61) % at.length), rank = new Array<number>(at.length); order.forEach((v, i) => (rank[v] = i));
  const bulbs = glows(at.length), HUES = ['#ff3a1c', '#ffb02a', '#38d860', '#ff4aa0', '#4aa8ff'].map((h) => new THREE.Color(h));
  at.forEach((p, i) => { bulbs.pos.setXYZ(i, ...p); bulbs.size.setX(i, 0.17); }); body.add(bulbs.mesh);

  const loads = new THREE.Group(); body.add(loads); const cache = new Map<string, THREE.Mesh>(); let t = 0, work: (() => void)[] = [];
  return {
    root, body, spin, tailCanvas: tail.el,
    repaint(motifs, plate, final = false, only) {
      const verse = [...VERSES].reverse().find(([n]) => motifs.length >= n)![1];
      const steps = tailSteps(tail.c, motifs, final ? 'peacock' : motifs[motifs.length - 1], plate, verse, '#0d3f7a', only);
      if (only) work.push(...steps.map((f) => () => { f(); tail.c.getImageData(0, 0, 1, 1); }), () => { tail.t.needsUpdate = true; }); // reading a pixel makes the canvas do its painting now, not all of it at the upload
      else { work = []; for (const f of steps) f(); tail.t.needsUpdate = true; }
    },
    setLoads(motifs) {
      for (const o of [...loads.children]) if (!motifs.includes(o.name)) loads.remove(o);
      for (const m of motifs) if (LOADS[m] && !loads.getObjectByName(m)) {
        const l = LOADS[m]; let o = cache.get(m);
        if (!o) { o = add(l.build(), metal, loads); o.name = m; o.position.set(...l.at); o.rotation.y = l.turn ?? 0; cache.set(m, o); }
        o.userData.fall = 1; loads.add(o);
      }
    },
    tick(dt, speed, lit) {
      work.shift()?.(); U.uLit.value = lit / BULBS;
      t += dt; for (const w of spin) w.rotation.x -= (speed * dt) / 0.54;
      for (const o of loads.children) if (o.userData.fall > 0) { const f = (o.userData.fall = Math.max(0, o.userData.fall - dt * 1.5)), k = 1 - f; o.position.y = LOADS[o.name].at[1] + 2.2 * f * f * Math.abs(Math.cos(k * k * 7.8)); o.scale.setScalar(Math.min(1, k * 5 + 0.01)); }
      const night = 0.12 + U.uNight.value * 0.88;
      for (let i = 0; i < at.length; i++) { const on = rank[i] < lit ? night * (0.62 + 0.38 * Math.sin(t * 3.2 + i * 0.9)) * 1.5 : 0, h = HUES[i % 5]; bulbs.tint.setXYZ(i, h.r * on, h.g * on, h.b * on); }
      bulbs.tint.needsUpdate = true;
    },
  };
}
export const BULBS = 54 + 16 + 28 + 48;
