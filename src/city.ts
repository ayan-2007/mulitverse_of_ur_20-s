// Things people built: weathered plaster, brick, sandstone, glass.
import * as THREE from 'three';
import { URDU, canvas, fit } from './art.ts';
import { ball, box, cyl, lathe, merge, part, ring, sheet, slab, tube, type V3 } from './build.ts';
import { rng } from './nature.ts';

/* Facades: a 4 x 2 atlas on a 6 x 6 window grid. Alpha marks glass, so the shader knows what lights up at night. */
export function facades() {
  const [, c] = canvas(2048, 1024), [, m] = canvas(2048, 1024), r = rng(5), C = 512 / 6;
  m.fillStyle = '#fff'; m.fillRect(0, 0, 2048, 1024);
  const at = (i: number, fn: () => void) => { for (const k of [c, m]) { k.save(); k.translate((i % 4) * 512, (i >> 2) * 512); k.beginPath(); k.rect(0, 0, 512, 512); k.clip(); } fn(); c.restore(); m.restore(); };
  const glass = (x: number, y: number, w: number, h: number, arch = false) => {
    const g = c.createLinearGradient(x, y, x, y + h); g.addColorStop(0, '#0c1218'); g.addColorStop(1, '#1e262c'); 
    for (const [k, f] of [[c, g], [m, '#000']] as const) { k.fillStyle = f; k.beginPath(); if (arch) { k.moveTo(x, y + h); k.lineTo(x, y + w / 2); k.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); k.lineTo(x + w, y + h); } else k.rect(x, y, w, h); k.fill(); }
    c.strokeStyle = 'rgba(210,215,215,.25)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + w / 2, y + 2); c.lineTo(x + w / 2, y + h); c.moveTo(x, y + h * 0.45); c.lineTo(x + w, y + h * 0.45); c.stroke();
  };
  const wall = (base: string, brick = false) => {
    c.fillStyle = base; c.fillRect(0, 0, 512, 512);
    if (brick) for (let y = 0; y < 86; y++) for (let x = 0; x < 34; x++) { c.fillStyle = `rgba(${r() < 0.5 ? '40,16,10' : '220,150,120'},${r() * 0.28})`; c.fillRect(x * 15 + (y % 2) * 7, y * 6, 14, 5); }
    for (let i = 0; i < 46; i++) { const x = r() * 512, y = r() * 512, g = c.createLinearGradient(0, y, 0, y + 90); g.addColorStop(0, `rgba(30,22,16,${r() * 0.13})`); g.addColorStop(1, 'rgba(30,22,16,0)'); c.fillStyle = g; c.fillRect(x, y, 6 + r() * 26, 90); }
    for (let i = 0; i < 9; i++) { c.fillStyle = `rgba(120,84,62,${0.1 + r() * 0.16})`; c.beginPath(); c.ellipse(r() * 512, r() * 512, 4 + r() * 22, 3 + r() * 14, r() * 3, 0, 7); c.fill(); }
  };
  const ledge = (y: number, h = 9, col = '#e6dccb') => { c.fillStyle = 'rgba(0,0,0,.42)'; c.fillRect(0, y + h, 512, h * 1.3); c.fillStyle = col; c.fillRect(0, y, 512, h); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(0, y, 512, 2); };
  const win = (cx: number, cy: number, col: string, arch: boolean) => {
    const w = C * 0.58, h = C * 1.0, x = (cx + 0.5) * C - w / 2, y = (cy + 0.5) * C - h / 2 + 6;
    c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(x - 9, y - 9, w + 22, h + 22); c.fillStyle = '#d8ccb6'; c.fillRect(x - 10, y - 10, w + 20, h + 18); if (arch) { c.beginPath(); c.arc(x + w / 2, y - 2, w / 2 + 11, Math.PI, 0); c.fill(); }
    glass(x, y, w, h - 6, false);
    c.fillStyle = col; const open = r(); if (open < 0.75) { const s = open < 0.4 ? w / 2 - 1 : w * 0.24; c.fillRect(x, y, s, h - 6); c.fillRect(x + w - s, y, s, h - 6); m.fillStyle = '#fff'; m.fillRect(x, y, s, h - 6); m.fillRect(x + w - s, y, s, h - 6); c.fillStyle = 'rgba(0,0,0,.35)'; for (let i = 0; i < 12; i++) { c.fillRect(x, y + i * 7, s, 2); c.fillRect(x + w - s, y + i * 7, s, 2); } }
  };
  const SHOPS = ['حافظ سویٹس', 'لاہور بک ڈپو', 'مدینہ کلاتھ ہاؤس', 'نیو الفلاح میڈیکل', 'شاہی چائے', 'بابا دی ہٹی'];
  const shops = (k: number, y: number) => { for (let i = 0; i < 2; i++) { const x = i * 256 + 14; c.fillStyle = '#17120e'; c.fillRect(x, y + 62, 228, 512 - y - 62); if ((i + k) % 2) { c.fillStyle = '#5b6468'; c.fillRect(x + 4, y + 66, 220, 512); c.fillStyle = 'rgba(0,0,0,.35)'; for (let j = 0; j < 24; j++) c.fillRect(x + 4, y + 66 + j * 7, 220, 2); } else { glass(x + 8, y + 70, 212, 60); for (let j = 0; j < 40; j++) { c.fillStyle = ['#8a4a20', '#a88a3a', '#7a2a22', '#d0c0a0', '#2f5a52'][(r() * 5) | 0]; c.fillRect(x + 10 + r() * 200, y + 82 + r() * 46, 6 + r() * 12, 7 + r() * 9); } } const cols = ['#7a1c18', '#0e4a34', '#173a6a', '#8a5a10', '#4a1a4a', '#10484c']; c.fillStyle = cols[(k * 2 + i) % 6]; c.fillRect(x - 4, y + 8, 236, 52); c.strokeStyle = 'rgba(240,225,180,.7)'; c.lineWidth = 2; c.strokeRect(x + 1, y + 13, 226, 42); fit(c, SHOPS[(k * 2 + i) % 6], URDU, x + 114, y + 34, 180, 32, '#f0e4c4'); } };
  at(0, () => { wall('#cfc4b2'); for (const y of [0, 2]) for (let x = 0; x < 6; x++) if (x % 2 === 0 || y === 0) win(x, y + 0.2, '#2f5a50', true); ledge(2); ledge(C * 1.75); ledge(C * 3.6, 12); shops(0, C * 3.8); });
  at(1, () => { wall('#d6c6a8'); for (const y of [0, 2]) for (let x = 0; x < 6; x++) if ((x + y) % 3 !== 1) win(x, y + 0.2, '#6a3a1c', false); ledge(2, 14); ledge(C * 1.8, 7); ledge(C * 3.6, 12); c.fillStyle = '#5a3218'; c.fillRect(C * 2.1, C * 1.95, C * 1.8, C * 1.55); for (let i = 0; i < 3; i++) glass(C * (2.22 + i * 0.58), C * 2.2, C * 0.42, C * 0.95, true); shops(1, C * 3.8); });
  at(2, () => { wall('#c9c1b4'); for (const y of [0, 2, 4]) for (const x of [1, 4]) win(x, y + 0.2, '#48565c', false); ledge(2); for (let i = 0; i < 3; i++) { const x = r() * 400; c.strokeStyle = 'rgba(40,34,30,.6)'; c.lineWidth = 4; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 6, 512); c.stroke(); } });
  at(3, () => { wall('#8f4a34', true); for (const y of [0, 2]) for (let x = 0; x < 6; x += 2) win(x + 0.5, y + 0.2, '#22463c', true); ledge(2); ledge(C * 1.8, 8); ledge(C * 3.6, 12); shops(2, C * 3.8); });
  at(4, () => { c.fillStyle = '#39444c'; c.fillRect(0, 0, 512, 512); for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) { glass(x * C + 3, y * C + 5, C - 6, C - 18); c.fillStyle = `rgba(120,160,180,${0.05 + r() * 0.12})`; c.fillRect(x * C + 3, y * C + 5, C - 6, C - 18); } });
  at(5, () => { wall('#b9b4aa'); for (let y = 0; y < 6; y++) { for (let x = 0; x < 6; x++) glass(x * C + 9, y * C + 22, C - 18, C - 42); ledge(y * C + 3, 8, '#cfcac0'); } });
  at(7, () => { wall('#d6d0c4'); });
  const im = c.getImageData(0, 0, 2048, 1024), mk = m.getImageData(0, 0, 2048, 1024); for (let i = 3; i < im.data.length; i += 4) im.data[i] = mk.data[i - 3];
  const t = new THREE.DataTexture(im.data, 2048, 1024); t.colorSpace = THREE.SRGBColorSpace; t.flipY = true; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true; return t;
}
const PLAIN = 7;
const toTile = (g: THREE.BufferGeometry, tile: number, whole = false) => { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) { const u = whole ? uv.getX(i) : 0.3 + uv.getX(i) * 0.2, v = whole ? uv.getY(i) : 0.3 + uv.getY(i) * 0.2; uv.setXY(i, ((tile % 4) + 0.004 + u * 0.992) / 4, 1 - ((tile >> 2) + 1 - (0.004 + v * 0.992)) / 2); } return g; };
/** A wall facing `a` radians round, w wide and h tall, its foot at y. */
const wallQuad = (tile: number, w: number, h: number, d: number, a: number, y: number, x = 0, z = 0) => { const g = part(new THREE.PlaneGeometry(w, h), '#fff', { p: [x + Math.sin(a) * d, y + h / 2, z + Math.cos(a) * d], r: [0, a, 0], rough: 0.85 }); return toTile(g, tile, true); };
const trim = (g: THREE.BufferGeometry) => toTile(g, PLAIN);
const H = Math.PI / 2;

export function shophouse(tile: number, seed: number, floors = 1) {
  const r = rng(seed), W = 9, h = 11.5, p: THREE.BufferGeometry[] = [], roof = h + floors * 7.6;
  for (const [a, t] of [[H, tile], [0, 2], [Math.PI, 2], [-H, 2]] as const) { p.push(wallQuad(t, W, h, W / 2, a, 0)); for (let f = 0; f < floors; f++) { const g = wallQuad(t, W, 7.6, W / 2, a, h + f * 7.6), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) { const v0 = 1 - (tile >> 2) / 2; if (t === tile) uv.setY(i, uv.getY(i) > v0 - 0.25 ? v0 - 0.004 : v0 - 0.5 * 0.6); } p.push(g); } }
  p.push(trim(slab(W + 0.1, 0.3, W + 0.1, 0.04, '#b8ac98', { p: [0, roof, 0] })));
  for (const s of [-1, 1]) p.push(trim(box(0.22, 0.95, W, '#c4b8a4', { p: [s * W / 2, roof + 0.5, 0] })), trim(box(W, 0.95, 0.22, '#c4b8a4', { p: [0, roof + 0.5, s * W / 2] })));
  p.push(trim(box(3, 2.6, 3, '#b8ac98', { p: [-2, roof + 1.3, -2 + r() * 3] })), trim(lathe([[0.75, 0], [0.78, 0.15], [0.74, 1.1], [0.5, 1.35], [0.2, 1.42], [0.001, 1.44]], 14, '#1d3f66', { p: [1.6, roof + 0.2, 1.4 - r() * 3], rough: 0.5 })));
  for (let k = 0; k < 2 + floors; k++) { // balconies, railings, washing, air conditioners
    const y = 4.6 + k * 3.75, z = (r() - 0.5) * 2.4, w = 3.6 + r() * 2; if (y > roof - 2) break;
    if (tile < 2 && k % 2 === 0) { jharokha(p, W / 2, y, z * 0.6, 3.4); continue; }
    p.push(trim(slab(1.05, 0.15, w, 0.03, '#a89c88', { p: [W / 2 + 0.5, y, z] })), trim(box(0.05, 0.05, w, '#2c2822', { p: [W / 2 + 0.98, y + 0.95, z] })));
    for (let i = 0; i <= 11; i++) p.push(trim(box(0.03, 0.9, 0.03, '#2c2822', { p: [W / 2 + 0.98, y + 0.5, z - w / 2 + (i / 11) * w] })));
    if (r() < 0.6) for (let i = 0; i < 4; i++) p.push(trim(box(0.02, 0.62 + r() * 0.3, 0.42, ['#7a2620', '#c9c2b0', '#24506a', '#a87a2a'][(r() * 4) | 0], { p: [W / 2 + 1.02, y + 0.62, z - w * 0.32 + i * 0.62], sway: 0.25 })));
    p.push(trim(slab(0.4, 0.55, 0.85, 0.05, '#b9b7ae', { p: [W / 2 + 0.2, y + 1.6, z + w * 0.5 + 0.5], rough: 0.5 })));
  }
  p.push(trim(sheet(10, 3, (u, v): V3 => [W / 2 + v * 1.9, 3.75 - v * 0.62 - 0.1 * Math.sin(v * Math.PI), (0.5 - u) * W * 0.94], ['#6a1f1a', '#1f4a3a', '#7a6a48'][seed % 3], { rough: 0.95, sway: 0.08 })));
  for (const [y, z, k] of [[4.7, 2.6, 0], [6.9, -2.9, 1]]) for (const s of [0, 1]) { // painted boards hung out over the street
    const g = part(new THREE.PlaneGeometry(2.3, 0.62), '#fff', { p: [W / 2 + 1.35, y, z + s * 0.08], r: [0, s ? 0 : Math.PI, 0], rough: 0.5, glow: 0.35 }), uv = g.attributes.uv, C = 512 / 6; for (let i = 0; i < uv.count; i++) uv.setXY(i, (tile % 4 + (k * 256 + 12 + uv.getX(i) * 232) / 512) / 4, 1 - ((tile >> 2) + (C * 3.8 + 60 - uv.getY(i) * 52) / 512) / 2); p.push(g); }
  p.push(tube([[W / 2 + 0.1, roof, -W / 2 + 0.3], [W / 2 + 0.12, 6, -W / 2 + 0.34], [W / 2 + 0.1, 0, -W / 2 + 0.3]], 0.05, '#3a342c', {}, 4, 5)); trim(p[p.length - 1]);
  return merge(p);
}
/** The carved timber window of old Lahore: a room hung over the street. */
function jharokha(p: THREE.BufferGeometry[], x: number, y: number, z: number, w: number) {
  const d = '#4a2d18', l = '#6a4324', n = 5; p.push(trim(slab(1.3, 0.16, w + 0.3, 0.04, d, { p: [x + 0.62, y, z] })), trim(box(1.1, 1, w, l, { p: [x + 0.55, y + 0.55, z] })), trim(slab(1.7, 0.12, w + 0.8, 0.03, d, { p: [x + 0.75, y + 3, z], r: [0, 0, -0.14] })), trim(box(1.1, 0.5, w, l, { p: [x + 0.55, y + 2.72, z] })), trim(box(0.9, 1.6, w - 0.2, '#1a100a', { p: [x + 0.5, y + 1.75, z] })));
  for (let i = 0; i <= n; i++) p.push(trim(slab(0.14, 2.9, 0.14, 0.03, d, { p: [x + 1.12, y + 1.45, z - w / 2 + (i / n) * w] })));
  for (let i = 0; i < n; i++) { const c = z - w / 2 + ((i + 0.5) / n) * w; p.push(trim(part(new THREE.ShapeGeometry(arch(w / n - 0.2, 1.35), 6), '#d8903e', { p: [x + 1.02, y + 1.08, c], r: [0, H, 0], glow: i % 2 ? 0.25 : 0.7 }))); for (let j = 0; j < 3; j++) p.push(trim(slab(0.06, 0.26, w / n - 0.26, 0.03, j % 2 ? d : '#7d5230', { p: [x + 1.13, y + 0.22 + j * 0.3, c] }))); }
  for (const s of [-1, 0, 1]) p.push(trim(tube([[x + 1.05, y - 0.05, z + s * w * 0.42], [x + 0.7, y - 0.5, z + s * w * 0.42], [x + 0.05, y - 1.1, z + s * w * 0.42]], 0.09, d, {}, 6, 6))); p.push(trim(lathe(onion.map(([a, b]): [number, number] => [a * 0.62, b * 0.42]), 14, l, { p: [x + 0.55, y + 3.05, z] })));
}
export function tower(tile: number, w: number, h: number) {
  const p: THREE.BufferGeometry[] = [], n = Math.round(h / 14), m = Math.max(1, Math.round(w / 14)), th = h / n, tw = w / m;
  for (let f = 0; f < n; f++) for (let k = 0; k < 4; k++) for (let j = 0; j < m; j++) { const a = k * H, o = (j - (m - 1) / 2) * tw; p.push(wallQuad(tile, tw, th, w / 2, a, f * th, Math.cos(a) * o, -Math.sin(a) * o)); }
  p.push(trim(slab(w + 0.4, 0.7, w + 0.4, 0.1, '#9a968e', { p: [0, h + 0.3, 0] })), trim(box(w * 0.5, 3.4, w * 0.4, '#8a867e', { p: [0, h + 2, 0] })), trim(cyl(0.06, 0.16, 9, 6, '#7a7a7a', { p: [w * 0.2, h + 7, 0] })), trim(slab(w + 1, 4.2, w + 1, 0.2, '#6d6860', { p: [0, 2.1, 0] })), trim(ball(0.3, '#ff2a18', { p: [w * 0.2, h + 11.6, 0], glow: 1 }, 8)));
  for (let i = -2; i <= 2; i++) for (const s of [-1, 1]) p.push(trim(box(0.25, h, 0.35, '#8d8a82', { p: [s * (w / 2 + 0.1), h / 2, i * w * 0.24] })));
  return merge(p);
}
export const arch = (w: number, h: number) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(-w / 2, h * 0.62); s.quadraticCurveTo(-w / 2, h * 0.9, 0, h); s.quadraticCurveTo(w / 2, h * 0.9, w / 2, h * 0.62); s.lineTo(w / 2, 0); return s; };
export const onion: [number, number][] = [[0.86, 0], [0.98, 0.12], [1.06, 0.34], [1.05, 0.6], [0.92, 0.88], [0.66, 1.14], [0.36, 1.32], [0.14, 1.46], [0.05, 1.62], [0.001, 1.8]];
export function mosque() {
  const red = '#8f4630', wht = '#d9d2c4', dk = '#1c1310', p: THREE.BufferGeometry[] = [box(18, 9, 34, red, { p: [0, 4.5, 0] }), slab(18.6, 0.7, 34.6, 0.1, wht, { p: [0, 9.2, 0] }), box(4, 13, 11, red, { p: [8.4, 6.5, 0] }), slab(4.4, 0.6, 11.5, 0.1, wht, { p: [8.4, 13.2, 0] })];
  const niche = (z: number, w: number, h: number, x: number, glow = 0.35) => p.push(part(new THREE.ShapeGeometry(arch(w + 0.8, h + 0.6), 10), wht, { p: [x + 0.03, 0.1, z], r: [0, H, 0] }), part(new THREE.ShapeGeometry(arch(w, h), 10), dk, { p: [x + 0.07, 0.1, z], r: [0, H, 0] }), part(new THREE.ShapeGeometry(arch(w * 0.6, h * 0.6), 8), '#c98a40', { p: [x + 0.1, 0.1, z], r: [0, H, 0], glow }));
  niche(0, 6, 10.5, 10.4); for (const z of [-13.6, -10, 10, 13.6]) niche(z, 2.5, 6.2, 9.0);
  for (let i = 0; i < 40; i++) p.push(slab(0.5, 0.9, 0.5, 0.12, wht, { p: [9, 9.9, -16.8 + i * 0.862] }));
  for (const [z, k] of [[0, 4.3], [-10.5, 3.1], [10.5, 3.1]]) p.push(cyl(k * 0.9, k * 0.92, 2.2, 28, wht, { p: [-1, 10.4, z] }), lathe(onion.map(([x, y]): [number, number] => [x * k, y * k]), 32, wht, { p: [-1, 11.4, z], rough: 0.45 }), lathe([[0.001, 0], [0.12, 0.1], [0.05, 0.4], [0.16, 0.7], [0.03, 1], [0.001, 1.7]], 8, '#b98a3a', { p: [-1, 11.2 + k * 1.75, z], metal: 1, rough: 0.3 }));
  for (const x of [-9.5, 9.5]) for (const z of [-17.5, 17.5]) p.push(cyl(1.15, 1.55, 24, 8, red, { p: [x, 12, z] }), ...[8, 16, 24].map((y) => cyl(1.75, 1.3, 0.7, 8, wht, { p: [x, y, z] })), ...Array.from({ length: 6 }, (_, i) => cyl(0.12, 0.12, 2, 6, wht, { p: [x + Math.cos(i * 1.047) * 1.05, 25.3, z + Math.sin(i * 1.047) * 1.05] })), lathe(onion.map(([a, b]): [number, number] => [a * 1.3, b * 1.3]), 16, wht, { p: [x, 26.3, z], rough: 0.45 }));
  return merge(p);
}
export function fort() { // Derawar's bastions
  const c = '#a5703f', p: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 8; i++) { const z = (i - 3.5) * 11; p.push(lathe([[4.1, 0], [3.7, 4], [3.35, 12], [3.2, 19], [3.45, 20.4], [3.3, 21], [3.3, 21.6], [0.001, 21.6]], 20, c, { p: [0, 0, z], rough: 0.95 })); for (let k = 0; k < 12; k++) p.push(slab(0.75, 1.1, 0.6, 0.1, c, { p: [Math.cos(k * 0.5236) * 3.15, 22, z + Math.sin(k * 0.5236) * 3.15], r: [0, -k * 0.5236, 0] })); if (i < 7) p.push(box(3, 17.5, 6, '#96633a', { p: [-1.4, 8.7, z + 5.5] })); for (let b = 0; b < 5; b++) p.push(ring(3.52 - b * 0.02, 0.09, '#7d5230', { p: [0, 14 + b * 0.8, z], r: [H, 0, 0] })); }
  return merge(p);
}
export function mudhouse(seed: number) {
  const r = rng(seed), c = '#9a7350', p: THREE.BufferGeometry[] = [slab(6.4, 3.3, 5.6, 0.22, c, { p: [0, 1.6, 0] }), slab(6.8, 0.35, 6, 0.14, '#8a6544', { p: [0, 3.3, 0] }), slab(4.6, 2.9, 4, 0.2, '#a27b56', { p: [-0.6, 1.4, 4.6] })];
  for (const y of [-0.9, 0.7, 2.3]) p.push(cyl(0.09, 0.09, 7.4, 7, '#4a3422', { p: [0.2, 3.05, y], r: [0, 0, H] }));
  p.push(slab(0.12, 2.1, 1.1, 0.03, '#2b5450', { p: [3.2, 1.06, 0.8], rough: 0.6 }), slab(0.1, 0.85, 0.85, 0.03, '#d99a48', { p: [3.21, 1.7, -1.3], glow: 0.75 }), ...[-0.2, 0, 0.2].map((z) => cyl(0.015, 0.015, 0.9, 5, '#241a12', { p: [3.29, 1.7, -1.3 + z] })), slab(5, 1.25, 0.34, 0.14, c, { p: [5.4, 0.6, 3.6] }), slab(5, 1.25, 0.34, 0.14, c, { p: [5.4, 0.6, -2.9] }));
  p.push(lathe([[0.001, 0.9], [0.24, 0.86], [0.42, 0.5], [0.5, 0], [0.55, 0]], 14, '#7a4a30', { p: [5.4, 0, 2.2] }), lathe([[0.001, 0], [0.16, 0], [0.28, 0.2], [0.24, 0.42], [0.12, 0.5], [0.15, 0.56], [0.001, 0.56]], 14, '#8a4a2a', { p: [4, 0, 2.6] }));
  for (let i = 0; i < 14; i++) p.push(ball(0.15, '#5a4224', { p: [3.24, 0.5 + r() * 1.2, 1.7 + r() * 1.0], s: [0.3, 1, 1] }, 5)); // dung cakes drying on the wall
  return merge(p);
}
export const kiln = () => merge([lathe([[2.6, 0], [2.2, 6], [1.55, 26], [1.7, 27], [1.7, 28], [1.35, 28]], 18, '#7f3b28', { rough: 0.95 }), lathe([[15, 0], [13.4, 2.6], [11, 3], [0.001, 3]], 30, '#8a5a3e', { rough: 1 }), ...Array.from({ length: 14 }, (_, i) => box(1.8 + (i % 3), 1.2, 1.1, '#8f4630', { p: [Math.cos(i * 0.7) * 19, 0.6, Math.sin(i * 0.7) * 19], r: [0, i, 0] }))]);
export function boat(sail = true) { // a dhow off Karachi, or without the sail a ferry on Attabad
  const p: THREE.BufferGeometry[] = [];
  for (const [k, c, y] of [[1, '#1f4f6e', 0], [0.97, '#6b4a2e', 0.02]] as const) p.push(sheet(20, 8, (u, v): V3 => { const z = u * 2 - 1, w = (1 - Math.abs(z) ** 2.6) * k, a = v * Math.PI; return [Math.cos(a) * 1.55 * w, 1.15 + 0.7 * z * z - Math.sin(a) * 1.45 * (0.25 + 0.75 * w) + y, z * 5.2]; }, c, { rough: 0.6 }));
  p.push(slab(2.4, 0.08, 6.4, 0.02, '#7a5a3a', { p: [0, 0.95, 0] }), slab(1.7, 1.5, 2, 0.08, '#c9b99a', { p: [0, 1.7, 2.6] }), slab(2, 0.1, 2.4, 0.03, '#7a2a20', { p: [0, 2.5, 2.6] }));
  if (sail) p.push(cyl(0.06, 0.1, 7.5, 8, '#5a4028', { p: [0, 4.6, -0.6] }), sheet(8, 8, (u, v): V3 => [0.35 * Math.sin(u * 2.6) * (1 - v), 8.1 - u * 5.6, -0.6 + 4.6 * u * (1 - v * 0.999)], '#cdbfa2', { rough: 0.95, sway: 0.25 }), tube([[0, 2.4, 4], [0, 5.4, 2.2], [0, 8.2, -0.6]], 0.05, '#4a3420'));
  for (let i = 0; sail && i < 8; i++) p.push(box(0.02, 0.34, 0.44, ['#7a1c18', '#0e4a34', '#b8892a'][i % 3], { p: [0, 7.9 - i * 0.62, -0.9 - i * 0.55], sway: 0.6 }));
  if (!sail) { p.push(slab(2.5, 0.08, 5.4, 0.03, '#1c6a86', { p: [0, 3, -0.6] }), slab(2.6, 0.22, 5.5, 0.04, '#c9862a', { p: [0, 2.9, -0.6] })); for (const x of [-1.05, 1.05]) for (const z of [-3, -1.4, 0.2, 1.8]) p.push(cyl(0.035, 0.035, 2, 6, '#d8d2c4', { p: [x, 1.95, z] })); }
  return merge(p);
}
export function pole() {
  const p: THREE.BufferGeometry[] = [cyl(0.12, 0.19, 9.4, 8, '#5a5046', { p: [0, 4.6, 0], rough: 0.9 }), slab(2.3, 0.13, 0.11, 0.02, '#4a4038', { p: [0, 8.6, 0] }), lathe([[0.001, 0], [0.36, 0], [0.38, 0.1], [0.36, 0.95], [0.2, 1.04], [0.001, 1.04]], 12, '#6a7070', { p: [0.48, 6.7, 0], metal: 0.4, rough: 0.5 })];
  for (const x of [-1, -0.35, 0.35, 1]) { p.push(lathe([[0.001, 0], [0.05, 0.02], [0.035, 0.07], [0.055, 0.1], [0.001, 0.16]], 8, '#5a3a2a', { p: [x, 8.66, 0], rough: 0.2 })); p.push(tube(Array.from({ length: 9 }, (_, i): V3 => [x, 8.8 - 4 * 1.05 * (i / 8) * (1 - i / 8), -i * 5]), 0.014, '#14120f', { rough: 0.6 }, 16, 3)); }
  return merge(p);
}
export const streetlamp = () => merge([lathe([[0.17, 0], [0.17, 0.5], [0.1, 0.62], [0.075, 5.6]], 12, '#2a2c2e', { metal: 0.6, rough: 0.5 }), tube([[0, 5.5, 0], [0.2, 6.3, 0], [0.9, 6.7, 0], [1.7, 6.7, 0]], 0.05, '#2a2c2e', { metal: 0.6, rough: 0.5 }), slab(0.7, 0.12, 0.26, 0.05, '#2a2c2e', { p: [1.8, 6.68, 0], metal: 0.5, rough: 0.5 }), slab(0.5, 0.03, 0.18, 0.01, '#ffce86', { p: [1.8, 6.6, 0], glow: 1 })]);
export function dhaba() { // roadside tea: charpais, tin roof, tube lights
  const p: THREE.BufferGeometry[] = [slab(9, 3.6, 4.6, 0.08, '#2f6a66', { p: [-2, 1.8, 0] }), slab(0.1, 2.1, 5.2, 0.02, '#1a1512', { p: [2.52, 1.7, 0] }), slab(0.06, 1.6, 2.2, 0.02, '#e6a85a', { p: [2.58, 1.9, 0.4], glow: 0.85 })];
  p.push(sheet(40, 1, (u, v): V3 => [2.4 + v * 4.6, 3.75 - v * 0.75 + 0.05 * Math.sin(u * 150), (0.5 - u) * 8.6], '#6c6660', { metal: 0.6, rough: 0.55 }), slab(0.1, 1.1, 8.6, 0.02, '#7a1c18', { p: [7.05, 3.3, 0] })); for (const z of [-4, 0, 4]) p.push(cyl(0.06, 0.06, 3.2, 8, '#5a4a38', { p: [6.8, 1.6, z] }));
  for (const [x, z] of [[8.6, -3], [8.8, 0.2], [4.8, -2.4], [8.4, 3.4]]) { for (const a of [-0.45, 0.45]) for (const b of [-0.9, 0.9]) p.push(cyl(0.04, 0.03, 0.55, 7, '#6a3414', { p: [x + a, 0.27, z + b] })); p.push(slab(1, 0.05, 1.9, 0.02, '#b8a274', { p: [x, 0.5, z] })); }
  for (let i = 0; i < 18; i++) p.push(ball(0.06, ['#ff5030', '#ffc050', '#50e080'][i % 3], { p: [7.12, 3.95 - 0.4 * Math.sin((i / 17) * Math.PI), (i / 17 - 0.5) * 8.4], glow: 1 }, 7));
  p.push(lathe([[0.001, 0], [0.3, 0.02], [0.42, 0.3], [0.4, 0.5]], 16, '#8a8a86', { p: [3.6, 1, 2.6], metal: 0.9, rough: 0.35 }), slab(1.2, 1, 1.4, 0.05, '#6a4a36', { p: [3.6, 0.5, 2.6] })); return merge(p);
}
/** The motorway gantry at every fork. */
export function gantry(span: number) {
  const st = { metal: 0.7, rough: 0.45 }, p: THREE.BufferGeometry[] = [];
  for (const s of [-1, 1]) for (const z of [-0.35, 0.35]) p.push(cyl(0.11, 0.14, 9.3, 10, '#8a9092', { ...st, p: [s * span, 4.6, z] }));
  for (const y of [8.1, 9.1]) for (const z of [-0.35, 0.35]) p.push(cyl(0.07, 0.07, span * 2, 8, '#8a9092', { ...st, p: [0, y, z], r: [0, 0, H] }));
  const n = 18; for (let i = 0; i < n; i++) for (const z of [-0.35, 0.35]) { const x = -span + ((i + 0.5) / n) * span * 2, a = Math.atan2(1, (span * 2) / n) * (i % 2 ? 1 : -1); p.push(cyl(0.035, 0.035, Math.hypot(1, (span * 2) / n), 6, '#8a9092', { ...st, p: [x, 8.6, z], r: [0, 0, H + a] })); }
  return merge(p);
}
/** A fruit seller's cart, piled high under a cloth umbrella. */
export function stall(seed: number) {
  const r = rng(seed), p: THREE.BufferGeometry[] = [slab(1.3, 0.1, 2.5, 0.02, '#6a4426', { p: [0, 0.92, 0] }), slab(1.36, 0.2, 2.56, 0.03, '#1f5a4a', { p: [0, 0.84, 0] }), slab(1, 0.06, 2.1, 0.02, '#4a3018', { p: [0, 0.42, 0] })];
  for (const x of [-0.5, 0.5]) for (const z of [-0.95, 0.95]) p.push(ring(0.33, 0.028, '#1a1816', { p: [x, 0.34, z], r: [0, H, 0] }, Math.PI * 2, 18), ...[0, 1, 2].map((k) => cyl(0.008, 0.008, 0.64, 4, '#9a9a96', { p: [x, 0.34, z], r: [k * 1.05, 0, 0], metal: 0.8, rough: 0.4 })), cyl(0.03, 0.03, 0.5, 6, '#4a3018', { p: [x, 0.62, z] }));
  [['#c8590c', 0.085], ['#9a1a12', 0.075], ['#a8a02a', 0.07]].forEach(([c, R], h) => { const z = (h - 1) * 0.8, q = R as number; for (let l = 0; l < 4; l++) for (let i = 0; i < 4 - l; i++) for (let j = 0; j < 4 - l; j++) p.push(ball(q, c as string, { p: [(i - (3 - l) / 2) * q * 2.05 + (r() - 0.5) * 0.02, 1.04 + l * q * 1.5, z + (j - (3 - l) / 2) * q * 2.05], rough: 0.45 }, 7)); });
  p.push(cyl(0.025, 0.025, 1.9, 6, '#8a8a84', { p: [-0.5, 1.8, 0], metal: 0.7, rough: 0.4 }), sheet(16, 4, (u, v): V3 => { const a = u * 6.283, d = v * 1.65, s = 1 - 0.07 * Math.abs(Math.sin(a * 4)) * v; return [Math.cos(a) * d * s, 2.85 - v * v * 0.62, Math.sin(a) * d * s]; }, seed % 2 ? '#234a6a' : '#8a2a1c', { rough: 0.95, sway: 0.12 }), ball(0.055, '#ffcf8a', { p: [0.2, 2.1, 0.3], glow: 1 }, 8), cyl(0.006, 0.006, 0.6, 4, '#111', { p: [0.2, 2.42, 0.3] }));
  return merge(p);
}
/** An auto rickshaw, waiting for a fare. Nose along the road. */
export function rickshaw() {
  const g = '#1c5a34', y = '#b88a14', k = '#15130f', p: THREE.BufferGeometry[] = [slab(1.25, 0.62, 1.75, 0.12, g, { p: [0, 0.68, 0.55], rough: 0.35 }), slab(1.27, 0.16, 1.77, 0.05, y, { p: [0, 0.98, 0.55], rough: 0.35 }), slab(1.15, 0.12, 1.1, 0.04, k, { p: [0, 0.42, -0.6] }), slab(1.05, 0.95, 0.34, 0.14, g, { p: [0, 0.82, -1.18], r: [0.2, 0, 0], rough: 0.35 }), slab(1.1, 0.16, 0.3, 0.05, y, { p: [0, 1.16, -1.12], r: [0.2, 0, 0], rough: 0.35 })];
  p.push(sheet(10, 5, (u, v): V3 => { const a = Math.PI * v; return [Math.cos(a) * 0.66, 1.9 + Math.sin(a) ** 0.6 * 0.2, lerpN(-0.95, 1.45, u)]; }, k, { rough: 0.85 }), slab(1.24, 0.95, 0.06, 0.02, k, { p: [0, 1.5, 1.42], rough: 0.85 }), slab(0.3, 0.2, 0.07, 0.02, '#4a5860', { p: [0, 1.62, 1.44], rough: 0.1 }), slab(1.05, 0.7, 0.02, 0.01, '#27323a', { p: [0, 1.55, -1.0], r: [0.16, 0, 0], rough: 0.08 }), slab(1.05, 0.32, 0.5, 0.08, '#5a1812', { p: [0, 1.02, 0.7] }), slab(1.05, 0.5, 0.12, 0.05, '#5a1812', { p: [0, 1.35, 1.05] }));
  for (const x of [-0.6, 0.6]) p.push(cyl(0.022, 0.022, 0.92, 6, k, { p: [x, 1.46, -0.9], r: [0.16, 0, 0] }), cyl(0.022, 0.022, 0.92, 6, k, { p: [x, 1.46, -0.05] }));
  for (const [x, z] of [[-0.56, 0.85], [0.56, 0.85], [0, -1.2]]) p.push(ring(0.2, 0.075, '#121110', { p: [x, 0.27, z], r: [0, H, 0], rough: 0.9 }, Math.PI * 2, 16), cyl(0.13, 0.13, 0.1, 12, '#8a8a86', { p: [x, 0.27, z], r: [0, 0, H], metal: 0.8, rough: 0.35 }));
  p.push(ball(0.11, '#fff0c8', { p: [0, 0.98, -1.42], rough: 0.1, glow: 0.4 }, 10), slab(0.4, 0.12, 0.03, 0.01, '#d8cfae', { p: [0, 0.62, 1.44] }), ball(0.05, '#ff2a18', { p: [-0.5, 0.75, 1.44], glow: 0.8 }, 6), ball(0.05, '#ff2a18', { p: [0.5, 0.75, 1.44], glow: 0.8 }, 6)); return merge(p);
}
const lerpN = (a: number, b: number, t: number) => a + (b - a) * t;
/** Paper flags and bulbs strung between two roofs. */
export function bunting() {
  const p: THREE.BufferGeometry[] = [], n = 30, sag = (u: number) => 9.6 - 6.4 * u * (1 - u), cols = ['#a3142a', '#0e5a3c', '#c8960e', '#d8d2c4', '#1d4a86']; p.push(tube(Array.from({ length: 9 }, (_, i): V3 => [(i / 8 - 0.5) * 20.4, sag(i / 8), 0]), 0.012, '#1a1612', {}, 20, 3));
  for (let i = 1; i < n; i++) { const u = i / n, x = (u - 0.5) * 20.4, y = sag(u), g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([x - 0.2, y, 0, x + 0.2, y, 0, x, y - 0.52, 0.03], 3)); p.push(part(g, cols[i % 5], { sway: 0.55, rough: 0.8 })); if (i % 2) p.push(ball(0.05, '#ffc870', { p: [x + 0.34, y - 0.05, 0], glow: 1 }, 6)); }
  return merge(p);
}
export const kite = (a: string, b: string) => { const t = (q: number[], c: string) => part(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([...q, ...q.slice(0, 3), ...q.slice(6, 9), ...q.slice(3, 6)], 3)), c, { sway: 2.4, rough: 0.7 }); return merge([t([0, 0.62, 0, -0.52, 0, 0.07, 0, -0.5, 0], a), t([0, 0.62, 0, 0, -0.5, 0, 0.52, 0, 0.07], b), t([0, -0.45, 0, -0.18, -0.8, 0, 0.18, -0.8, 0], b)]); };
