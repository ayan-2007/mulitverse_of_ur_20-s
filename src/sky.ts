// A life is one day. These are its hours, graded like film stock rather than painted.
import * as THREE from 'three';
import { U } from './shader.ts';
import { clamp, lerp } from './path.ts';

interface Hour { at: number; top: string; mid: string; hor: string; sky: number; sun: string; key: string; power: number; night: number; az: number; el: number; exp: number }
const h = (at: number, top: string, mid: string, hor: string, sky: number, sun: string, key: string, power: number, night: number, az: number, el: number, exp: number): Hour => ({ at, top, mid, hor, sky, sun, key, power, night, az, el, exp });
const HOURS: Hour[] = [
  h(-0.6, '#33488a', '#a67f8e', '#f3a468', 0.66, '#ffa254', '#ffb27a', 5.6, 0.55, 2.72, 0.11, 1.06), // title: last light, lamps just lit
  h(-0.4, '#141c38', '#3d3a5c', '#8a5a5c', 0.3, '#ff8a4d', '#8c9cd0', 0.5, 0.8, 2.72, -0.2, 1.2),
  h(-0.15, '#141c38', '#3d3a5c', '#8a5a5c', 0.3, '#ff8a4d', '#8c9cd0', 0.5, 0.8, -0.3, -0.2, 1.2),
  h(0.0, '#4d6a98', '#c4a59b', '#f5bd8a', 0.74, '#ffac62', '#ffb679', 4.6, 0.0, -0.32, 0.105, 0.98),
  h(0.12, '#3b6cab', '#a5bdd0', '#e8d9c0', 0.88, '#ffdba8', '#ffe2ba', 5.4, 0.0, -1.15, 0.38, 0.98),
  h(0.3, '#2c63ad', '#83abd2', '#cfdde4', 0.95, '#fff2dc', '#fff3e0', 6.2, 0.0, -2.1, 0.88, 1.0),
  h(0.46, '#3067ab', '#8fb0ce', '#d9dcd6', 0.92, '#ffecc8', '#ffeed2', 6.0, 0.0, -2.75, 0.72, 1.0),
  h(0.58, '#4170a8', '#b8b3a6', '#efcf9c', 0.84, '#ffcb84', '#ffcf96', 5.6, 0.0, -3.75, 0.29, 0.98),
  h(0.68, '#3f5a8c', '#a8917f', '#f2a360', 0.7, '#ff8f45', '#ff9a5a', 4.4, 0.34, -5.35, 0.085, 1.16),
  h(0.76, '#28447e', '#5f7aa6', '#e6a272', 0.74, '#ff7f3c', '#c4bccc', 2.2, 0.74, -5.75, -0.045, 1.3),
  h(0.85, '#14244c', '#324a74', '#6a708c', 0.42, '#ff6a3a', '#9cb0ea', 1.7, 0.95, -5.9, -0.25, 1.5),
  h(0.93, '#0d1836', '#22315a', '#42547c', 0.38, '#ff6a3a', '#a4b8f0', 2.3, 1.0, -6.0, -0.4, 1.55),
  h(1.0, '#0b1530', '#1f2e56', '#3f5480', 0.40, '#ff6a3a', '#a8bcf4', 2.9, 1.0, -6.1, -0.4, 1.6),
  h(1.15, '#2a3560', '#7a627e', '#d98a6c', 0.42, '#ff9a5a', '#c09ab0', 1.0, 0.4, -3.9, -0.04, 1.2),
  h(1.3, '#4a689a', '#c0a09c', '#f6bb88', 0.74, '#ffab60', '#ffb478', 4.8, 0.0, -3.72, 0.15, 0.98),
];
const A = new THREE.Color(), B = new THREE.Color(), POSE = new THREE.Vector3(0.86, 0.3, -0.5).normalize(), MOON = new THREE.Vector3(-0.5, 0.62, -0.42).normalize();

/** Set the hour. `tint` is local air: a colour washed over the horizon, and how strongly. Returns exposure. */
export function setHour(p: number, tint: THREE.Color, wash: number, ground: THREE.Color) {
  let i = 1;
  while (i < HOURS.length - 1 && HOURS[i].at < p) i++;
  const a = HOURS[i - 1], b = HOURS[i], t = clamp((p - a.at) / (b.at - a.at)), sky = lerp(a.sky, b.sky, t);
  const mix = (out: THREE.Color, k: 'top' | 'mid' | 'hor' | 'sun' | 'key', m: number) => out.copy(A.set(a[k])).lerp(B.set(b[k]), t).multiplyScalar(m);
  const night = (U.uNight.value = lerp(a.night, b.night, t));
  mix(U.uTop.value, 'top', sky); mix(U.uMid.value, 'mid', sky); mix(U.uHor.value, 'hor', sky); mix(U.uSun.value, 'sun', 1.6); mix(U.uKey.value, 'key', lerp(a.power, b.power, t));
  A.copy(tint).multiplyScalar(sky); const day = wash * (1 - night);
  U.uHor.value.lerp(A, day); U.uMid.value.lerp(A, day * 0.6); U.uTop.value.lerp(A, day * 0.3);
  const az = lerp(a.az, b.az, t), el = lerp(a.el, b.el, t);
  U.uSunDir.value.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
  const moon = clamp((0.02 - el) / 0.08); // the key light hands over to the moon once the sun is gone
  U.uKeyDir.value.copy(U.uSunDir.value).setY(Math.max(U.uSunDir.value.y, 0.05)).normalize().lerp(MOON, moon).normalize();
  if (p < -0.4) U.uKeyDir.value.lerp(POSE, clamp((-0.4 - p) / 0.15)).normalize(); // on the poster the key light comes round to the painted side
  // light bounced off the land: sun and sky, tinted by what it hits
  U.uBounce.value.copy(U.uKey.value).multiplyScalar(0.10 + 0.16 * Math.max(0, U.uKeyDir.value.y)).add(B.copy(U.uMid.value).multiplyScalar(0.55)).multiply(A.copy(ground).multiplyScalar(1.5).addScalar(0.12));
  return lerp(a.exp, b.exp, t);
}
