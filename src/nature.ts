// Trees grown from branches and leaf clusters, grass in clumps, mountains from ridged noise.
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { canvas } from './art.ts';
import { merge, part, sheet, type V3 } from './build.ts';
import { clamp, lerp, smooth } from './path.ts';

/* ---------- noise ---------- */
export const rng = (seed: number) => { let a = (seed * 2654435761) >>> 0 || 1; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const TABLE = new Float32Array(65536); { const r = rng(77); for (let i = 0; i < 65536; i++) TABLE[i] = r(); }
export function vn(x: number, y: number) {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  const g = (p: number, q: number) => TABLE[((p & 255) << 8) | (q & 255)];
  return lerp(lerp(g(i, j), g(i + 1, j), a), lerp(g(i, j + 1), g(i + 1, j + 1), a), b);
}
export const fbm = (x: number, y: number, o: number) => { let s = 0, a = 0.5; for (let i = 0; i < o; i++) { s += a * vn(x, y); x = x * 2.03 + 17; y = y * 2.03 + 31; a *= 0.5; } return s; };
export const ridged = (x: number, y: number, o: number) => { let s = 0, a = 0.5, w = 1; for (let i = 0; i < o; i++) { const n = 1 - Math.abs(2 * vn(x, y) - 1), q = n * n * w; s += a * q; w = clamp(q * 1.8); x = x * 2.03 + 11; y = y * 2.03 + 7; a *= 0.5; } return s; };

/* ---------- leaf textures: clusters painted once, alpha edge bled so mip levels stay clean ---------- */
type Kind = 'broad' | 'blossom' | 'flame' | 'needle' | 'frond' | 'poplar';
const LEAF: Record<Kind, string[]> = {
  broad: ['#2c4a1a', '#3d6224', '#55782e', '#223c16', '#6b8a3a'], poplar: ['#3f6226', '#587c32', '#7a963f', '#2f4c1e'],
  blossom: ['#e7dcdf', '#f4ecec', '#d9c5cb', '#ffffff'], flame: ['#e8e0da', '#ffffff', '#cfc4bc'], needle: ['#16301f', '#22432b', '#2e5535'], frond: ['#3c5a24', '#55752f', '#6c8a3c', '#2c4419'],
};
function leafTexture(kind: Kind, seed: number) {
  const [, c] = canvas(512, 512), r = rng(seed), cols = LEAF[kind], pick = (a: string[]) => a[(r() * a.length) | 0];
  const W = 372;
  const blade = (x: number, y: number, a: number, l: number, w: number, col: string) => {
    c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(l * 0.45, -w, l, 0); c.quadraticCurveTo(l * 0.45, w, 0, 0); c.fillStyle = col; c.fill();
    c.globalAlpha = 0.35; c.strokeStyle = '#d8e0a0'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(0, 0); c.lineTo(l * 0.9, 0); c.stroke(); c.restore();
  };
  if (kind === 'frond') {
    c.strokeStyle = '#6a6a34'; c.lineWidth = 7; c.beginPath(); c.moveTo(W / 2, 512); c.lineTo(W / 2, 14); c.stroke();
    for (let i = 0; i < 70; i++) { const y = 500 - i * 7, l = (W / 2 - 6) * Math.sin(clamp(0.16 + (i / 70) * 0.92) * Math.PI) ** 0.6; for (const s of [-1, 1]) blade(W / 2, y, s > 0 ? -0.55 - r() * 0.12 : Math.PI + 0.55 + r() * 0.12, l * (0.9 + r() * 0.14), 5.5, pick(cols)); }
  } else {
    const twig = (x: number, y: number, a: number, l: number, d: number) => {
      const ex = x + Math.cos(a) * l, ey = y + Math.sin(a) * l; c.strokeStyle = '#3a2c1c'; c.lineWidth = d * 1.8 + 1; c.beginPath(); c.moveTo(x, y); c.lineTo(ex, ey); c.stroke();
      if (d > 0) for (let i = 0; i < 3; i++) twig(lerp(x, ex, 0.45 + i * 0.27), lerp(y, ey, 0.45 + i * 0.27), a + (r() - 0.5) * 1.7, l * 0.62, d - 1);
      const n = kind === 'needle' ? 46 : 17;
      for (let i = 0; i < n; i++) {
        const t = r(), px = lerp(x, ex, t) + (r() - 0.5) * 26, py = lerp(y, ey, t) + (r() - 0.5) * 26, col = pick(cols);
        if (px < 26 || px > W - 26 || py < 22 || py > 494) continue;
        if (kind === 'needle') blade(lerp(x, ex, t), lerp(y, ey, t), a + (r() - 0.5) * 2, 20 + r() * 15, 1.5, col);
        else if (kind === 'blossom' || kind === 'flame') { const R = kind === 'flame' ? 9 : 6.5; for (let k = 0; k < 5; k++) { c.beginPath(); c.ellipse(px + Math.cos(k * 1.257) * R * 0.7, py + Math.sin(k * 1.257) * R * 0.7, R * 0.68, R * 0.5, k * 1.257, 0, 7); c.fillStyle = col; c.fill(); } c.beginPath(); c.arc(px, py, 1.9, 0, 7); c.fillStyle = kind === 'flame' ? '#8a6a30' : '#b06a78'; c.fill(); }
        else blade(px, py, a + (r() - 0.5) * 2.6, kind === 'poplar' ? 15 + r() * 7 : 19 + r() * 11, kind === 'poplar' ? 8 : 6.5, col);
      }
    };
    for (let i = 0; i < 5; i++) twig(W / 2 + (i - 2) * 14, 470, -Math.PI / 2 + (i - 2) * 0.36, 190 - Math.abs(i - 2) * 14, 2);
  }
  // bark strip
  c.fillStyle = kind === 'poplar' ? '#8a8272' : '#4a3a2a'; c.fillRect(390, 0, 122, 512);
  for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(${r() < 0.5 ? '18,12,8' : '150,130,104'},${r() * 0.3})`; c.fillRect(390 + r() * 122, r() * 512, 1 + r() * 3, 8 + r() * 40); }
  const im = c.getImageData(0, 0, 512, 512), avg = new THREE.Color(cols[0]).convertLinearToSRGB(), d = im.data;
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 8) { d[i] = avg.r * 255; d[i + 1] = avg.g * 255; d[i + 2] = avg.b * 255; d[i + 3] = 0; }
  const t = new THREE.DataTexture(d, 512, 512); t.colorSpace = THREE.SRGBColorSpace; t.flipY = true; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}
const textures = new Map<Kind, THREE.DataTexture>();
export const leafMap = (k: Kind) => { if (!textures.has(k)) textures.set(k, leafTexture(k, k.length * 7 + 3)); return textures.get(k)!; };

/* ---------- trees ---------- */
interface Tree { kind: Kind; h: number; crown: V3; at: number; cards: number; size: number; limbs: number; trunk: number; lean?: number }
const TREES: Record<string, Tree> = {
  shisham: { kind: 'broad', h: 7.5, crown: [3.1, 2.7, 3.1], at: 5.6, cards: 200, size: 1.9, limbs: 7, trunk: 0.24, lean: 0.3 },
  kikar: { kind: 'broad', h: 5.2, crown: [3.4, 1.5, 3.4], at: 4.3, cards: 130, size: 1.6, limbs: 6, trunk: 0.17, lean: 0.6 },
  poplar: { kind: 'poplar', h: 13, crown: [1.15, 5.6, 1.15], at: 7.4, cards: 170, size: 1.6, limbs: 10, trunk: 0.17 },
  blossom: { kind: 'blossom', h: 4.8, crown: [2.5, 1.9, 2.5], at: 3.7, cards: 170, size: 1.45, limbs: 7, trunk: 0.16, lean: 0.3 },
  flame: { kind: 'flame', h: 6.6, crown: [4.3, 1.45, 4.3], at: 5.8, cards: 210, size: 1.8, limbs: 7, trunk: 0.24, lean: 0.4 },
};
function limb(p: THREE.BufferGeometry[], pts: V3[], r0: number, r1: number, sides: number) {
  const g = sheet(sides, pts.length - 1, (u, v) => {
    const i = Math.min(pts.length - 2, Math.floor(v * (pts.length - 1) + 1e-6)), t = v * (pts.length - 1) - i, a = u * Math.PI * 2, r = lerp(r0, r1, v);
    return [lerp(pts[i][0], pts[i + 1][0], t) + Math.cos(a) * r, lerp(pts[i][1], pts[i + 1][1], t), lerp(pts[i][2], pts[i + 1][2], t) - Math.sin(a) * r];
  }, '#fff', { glow: 0.7, rough: 0.9, tint: 0 });
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.79 + uv.getX(i) * 0.18, uv.getY(i) * 2 % 1 || 0.01);
  p.push(g);
}
/** One leaf cluster: a quad with outward normals so the whole crown shades like a soft volume. */
function card(p: THREE.BufferGeometry[], c: V3, dir: THREE.Vector3, size: number, roll: number, n: THREE.Vector3, ao: number, sway: number, bend = 0) {
  const g = new THREE.PlaneGeometry(size * 0.74, size, 1, bend ? 4 : 1), uv = g.attributes.uv, P = g.attributes.position; g.translate(0, size / 2, 0);
  for (let i = 0; i < uv.count; i++) { uv.setX(i, uv.getX(i) * 0.725); if (bend) { const t = P.getY(i) / size; P.setXYZ(i, P.getX(i), size * (t - t * t * 0.28 * bend), -bend * size * 0.55 * t * t - Math.abs(P.getX(i)) * 0.35); } }
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), roll));
  g.applyQuaternion(q); const o = part(g, '#fff', { p: c, glow: ao, sway, rough: 0.6 }), N = o.attributes.normal;
  for (let i = 0; i < N.count; i++) N.setXYZ(i, n.x, n.y, n.z); p.push(o);
}
export function tree(name: keyof typeof TREES | string, seed: number, density = 1) {
  const t = TREES[name], r = rng(seed), p: THREE.BufferGeometry[] = [], lean = (r() - 0.5) * (t.lean ?? 0.1) * 2, [cx, cy, cz] = t.crown;
  const mid: V3 = [lean * 0.4, t.at * 0.45, (r() - 0.5) * 0.3], top: V3 = [lean, t.at, (r() - 0.5) * 0.4];
  limb(p, [[0, -0.3, 0], [mid[0] * 0.3, t.at * 0.2, 0], mid, top], t.trunk, t.trunk * 0.5, 7);
  for (let i = 0; i < t.limbs; i++) {
    const a = i * 2.4 + r(), k = 0.4 + (i / t.limbs) * 0.5, s: V3 = [lerp(0, top[0], k), t.at * k, lerp(0, top[2], k)], e = 0.62 + r() * 0.25;
    const end: V3 = [top[0] + Math.cos(a) * cx * e, t.at + (r() - 0.25) * cy * 0.9, top[2] + Math.sin(a) * cz * e];
    limb(p, [s, [lerp(s[0], end[0], 0.45), lerp(s[1], end[1], 0.6), lerp(s[2], end[2], 0.45)], end], t.trunk * 0.42, 0.025, 5);
  }
  const d = new THREE.Vector3(), n = new THREE.Vector3();
  const count = Math.round(t.cards * density);
  for (let i = 0; i < count; i++) {
    const y = 1 - 2 * ((i + 0.5) / count), a = i * 2.39996, s = Math.sqrt(1 - y * y), k = (0.45 + 0.55 * Math.sqrt(r())) * (0.78 + 0.3 * vn(a * 1.3 + seed, y * 3 + 9));
    d.set(Math.cos(a) * s, y, Math.sin(a) * s); n.copy(d).multiply(new THREE.Vector3(1, 0.8, 1)).addScaledVector(new THREE.Vector3(0, 1, 0), 0.35).normalize();
    const c: V3 = [top[0] + d.x * cx * k, t.at + d.y * cy * k * (d.y < 0 ? 0.6 : 1), top[2] + d.z * cz * k];
    d.addScaledVector(new THREE.Vector3(r() - 0.5, r() * 0.7, r() - 0.5), 0.9).normalize();
    card(p, c, d, t.size * (0.7 + r() * 0.5) / Math.sqrt(density), r() * 6.28, n, clamp((k - 0.4) * 1.5 + y * 0.25), 0.35 + k * 0.4);
  }
  return merge(p);
}
export function pine(seed: number) {
  const r = rng(seed), p: THREE.BufferGeometry[] = [], H = 10.5; limb(p, [[0, -0.3, 0], [0, H * 0.5, 0], [0, H, 0]], 0.2, 0.02, 6);
  for (let i = 0; i < 15; i++) { const y = 1.5 + i * 0.6, R = 2.9 * (1 - i / 16) ** 0.85, m = 8 - (i >> 2); for (let k = 0; k < m; k++) { const a = (k / m) * 6.283 + i * 0.7 + r() * 0.4, d = new THREE.Vector3(Math.cos(a), 0.1 - 0.2 * (1 - i / 15), Math.sin(a)).normalize(); card(p, [0, y, 0], d, R * (0.9 + r() * 0.2), r() < 0.5 ? 0.3 : -0.3, new THREE.Vector3(d.x, 0.75, d.z).normalize(), 0.3 + i / 20, 0.22, 0.35); card(p, [0, y - 0.1, 0], d, R * 0.92, 1.571, new THREE.Vector3(d.x, 0.4, d.z).normalize(), 0.2 + i / 22, 0.22, 0); } }
  return merge(p);
}
export function palm(seed: number) {
  const r = rng(seed), p: THREE.BufferGeometry[] = [], H = 7.5 + r() * 1.5, l = (r() - 0.5) * 2; limb(p, [[0, -0.3, 0], [l * 0.1, H * 0.35, 0], [l * 0.42, H * 0.7, 0], [l, H, 0]], 0.24, 0.13, 8);
  for (let i = 0; i < 30; i++) { // arching fronds: young ones upright, old ones hanging dry
    const old = i / 30, a = i * 2.4 + r() * 0.3, e0 = 1.25 - old * 1.7, droop = 1.15 + r() * 0.7, L = 3.3 + r() * 0.9, ca = Math.cos(a), sa = Math.sin(a), arc: [number, number][] = [[0, 0]]; for (let k = 0; k < 7; k++) { const t = e0 - droop * ((k + 0.5) / 7) ** 1.3; arc.push([arc[k][0] + (Math.cos(t) * L) / 7, arc[k][1] + (Math.sin(t) * L) / 7]); }
    const g = sheet(2, 7, (u, v) => { const [d, y] = arc[Math.round(v * 7)], x = (u - 0.5) * 1.25, dip = Math.abs(x) * 0.5; return [l + ca * d - sa * x, H + y - dip, sa * d + ca * x]; }, old > 0.8 ? '#b89a68' : '#ffffff', { rough: 0.5 }), uv = g.attributes.uv, N = g.attributes.normal, f = g.attributes.fx;
    for (let k = 0; k < uv.count; k++) { const v = uv.getY(k); f.setX(k, 0.35 + 0.65 * v * (1 - old * 0.5)); f.setY(k, v * 0.9); uv.setX(k, uv.getX(k) * 0.725); N.setXYZ(k, ca * 0.45, 0.85, sa * 0.45); } p.push(g); }
  return merge(p);
}

/* ---------- ground cover ---------- */
export function clump(kind: 'grass' | 'mustard' | 'wheat', seed: number) {
  const r = rng(seed), P: number[] = [], N: number[] = [], T: number[] = [], F: number[] = [], root = new THREE.Color('#23301a'), white = new THREE.Color('#ffffff'), stem = new THREE.Color('#4c6a24');
  const UV: number[] = [];
  const v = (x: number, y: number, z: number, c: THREE.Color, tint: number, n: V3, h: number, u = 0, w = 0) => { UV.push(u, w); P.push(x, y, z); N.push(...n); T.push(c.r, c.g, c.b, tint); F.push(0, h * h * 1.1 + h * 0.15, 0, 0.6); };
  const n = kind === 'grass' ? 11 : 6;
  for (let i = 0; i < n; i++) {
    const a = r() * 6.283, x = (r() - 0.5) * 1.1, z = (r() - 0.5) * 1.1, h = (kind === 'grass' ? 0.42 : 0.82) * (0.6 + r() * 0.7), w = kind === 'grass' ? 0.022 : 0.016, c = Math.cos(a), s = Math.sin(a), b = (0.12 + r() * 0.3) * h;
    const nn: V3 = [s * 0.35, 0.88, -c * 0.35], A = kind === 'mustard' ? stem : white, k = kind === 'mustard' ? 0 : 1;
    const pt = (t: number, side: number): V3 => [x + c * w * side * (1 - t * 0.6) + s * b * t * t, h * t, z + s * w * side * (1 - t * 0.6) - c * b * t * t];
    const put = (q: V3, t: number) => v(q[0], q[1], q[2], t < 0.05 ? root : A, t < 0.05 ? 0.35 : k, nn, t * h * 1.15);
    const a0 = pt(0, -1), a1 = pt(0, 1), b0 = pt(0.55, -1), b1 = pt(0.55, 1), e = pt(1, 0);
    put(a0, 0); put(a1, 0); put(b1, 0.55); put(a0, 0); put(b1, 0.55); put(b0, 0.55); put(b0, 0.55); put(b1, 0.55); put(e, 1);
    if (kind !== 'grass') for (let k = 0; k < (kind === 'mustard' ? 3 : 1); k++) { // flower heads or ears
      const y = e[1] - k * 0.07 + 0.02, o = kind === 'mustard' ? 0.045 : 0.01, u = r() * 6.28, m = kind === 'mustard' ? 0.036 : 0.022, cx = e[0] + Math.cos(u) * o, cz = e[2] + Math.sin(u) * o, L = kind === 'mustard' ? m : 0.085;
      const tip = kind === 'mustard' ? 0.55 : 0, q = (dx: number, dy: number) => v(cx + dx * Math.cos(u) - dy * tip * Math.sin(u), y + dy * (1 - tip * 0.4), cz + dx * Math.sin(u) + dy * tip * Math.cos(u), white, 1, [0, 1, 0], h * 1.1, dx / m, kind === 'mustard' ? dy / L : 0); q(-m, -L); q(m, -L); q(m, L); q(-m, -L); q(m, L); q(-m, L);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setAttribute('tone', new THREE.Float32BufferAttribute(T, 4)); g.setAttribute('fx', new THREE.Float32BufferAttribute(F, 4));
  return mergeVertices(g);
}
export function rock(seed: number) {
  const g = new THREE.IcosahedronGeometry(1, 4), p = g.attributes.position; // displaced by direction, so shared corners stay welded
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 0.62 + 0.62 * ridged(x * 1.1 + seed + z * 0.6, y * 1.1 + z * 0.9 + seed * 2, 3) + 0.12 * vn(x * 5 + 9, z * 5 + y * 4); p.setXYZ(i, x * k * 1.25, Math.max(-0.25, y * k * 0.85), z * k); }
  const w = mergeVertices(new THREE.BufferGeometry().setAttribute('position', p)); w.computeVertexNormals(); return part(w, '#fff', { rough: 0.95, p: [0, 0.18, 0] }); // welded, so stone rounds instead of faceting
}

/* ---------- the far ranges: a real heightfield, folded round the horizon ---------- */
export function peaks() {
  const A = 300, B = 24, pos = new Float32Array(A * B * 3 + B * 3), idx: number[] = []; let o = 0;
  for (let i = 0; i <= A; i++) for (let j = 0; j < B; j++) {
    if (i === A) { pos.set(pos.subarray(j * 3, j * 3 + 3), o); o += 3; continue; }
    const a = (i / A) * Math.PI * 2, R = 430 * (1720 / 430) ** (j / (B - 1)), x = Math.cos(a) * R, z = Math.sin(a) * R, rise = smooth(480, 1050, R) * (1 - 0.35 * smooth(1300, 1720, R));
    const h = ridged(x * 0.0021 + 5, z * 0.0021 + 9, 6) * (0.55 + 0.9 * vn(x * 0.0011 + 40, z * 0.0011 + 3));
    pos[o++] = x; pos[o++] = lerp(-75, 0, smooth(430, 640, R)) + rise * h * 640; pos[o++] = z;
  }
  for (let i = 0; i < A; i++) for (let j = 0; j < B - 1; j++) { const a = i * B + j, b = a + B; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const n = pos.length / 3, tone = new Float32Array(n * 4).fill(1), fx = new Float32Array(n * 4);
  g.setAttribute('tone', new THREE.BufferAttribute(tone, 4)); g.setAttribute('fx', new THREE.BufferAttribute(fx, 4)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  return g;
}
