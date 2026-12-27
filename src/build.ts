// Turn primitives into parts of one merged mesh. tone = colour + tint mask, fx = glow, sway, metal, rough.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export type V3 = [number, number, number];
export interface Finish { p?: V3; r?: V3; s?: V3; glow?: number; sway?: number; metal?: number; rough?: number; tint?: number }
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();

export function part(g: THREE.BufferGeometry, color: string, o: Finish = {}): THREE.BufferGeometry {
  const b = g; // stays indexed: shared corners are shaded once, which is most of the frame on a small GPU
  if (!b.index) b.setIndex(Array.from({ length: b.attributes.position.count }, (_, i) => i));
  if (!b.attributes.normal) b.computeVertexNormals();
  b.applyMatrix4(M.compose(new THREE.Vector3(...(o.p ?? [0, 0, 0])), Q.setFromEuler(E.set(...(o.r ?? [0, 0, 0]))), new THREE.Vector3(...(o.s ?? [1, 1, 1]))));
  const n = b.attributes.position.count, c = new THREE.Color(color), tone = new Float32Array(n * 4), fx = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { tone.set([c.r, c.g, c.b, o.tint ?? 1], i * 4); fx.set([o.glow ?? 0, o.sway ?? 0, o.metal ?? 0, o.rough ?? 0.7], i * 4); }
  b.setAttribute('tone', new THREE.BufferAttribute(tone, 4)); b.setAttribute('fx', new THREE.BufferAttribute(fx, 4));
  if (!b.attributes.uv) b.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  for (const k of Object.keys(b.attributes)) if (!['position', 'normal', 'uv', 'tone', 'fx'].includes(k)) b.deleteAttribute(k);
  return b;
}
export const merge = (p: THREE.BufferGeometry[]) => mergeGeometries(p)!;

export const box = (w: number, h: number, d: number, c: string, o?: Finish) => part(new THREE.BoxGeometry(w, h, d), c, o);
export const slab = (w: number, h: number, d: number, r: number, c: string, o?: Finish) => part(mergeVertices(new RoundedBoxGeometry(w, h, d, 1, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), 1e-3), c, o);
export const cyl = (a: number, b: number, h: number, n: number, c: string, o?: Finish) => part(new THREE.CylinderGeometry(a, b, h, n), c, o);
export const ball = (r: number, c: string, o?: Finish, n = 12) => part(new THREE.SphereGeometry(r, n, Math.ceil(n * 0.6)), c, o);
export const ring = (R: number, r: number, c: string, o?: Finish, arc = Math.PI * 2, n = 28) => part(new THREE.TorusGeometry(R, r, 6, n, arc), c, o);
export const lathe = (pts: [number, number][], n: number, c: string, o?: Finish) => part(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n), c, o);
export const tube = (pts: V3[], r: number, c: string, o?: Finish, n = 24, sides = 6) => part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), n, r, sides), c, o);

/** Parametric sheet: f(u, v) with u, v in 0..1. uv comes straight through. */
export function sheet(nu: number, nv: number, f: (u: number, v: number) => V3, c: string, o?: Finish) {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { pos.push(...f(i / nu, j / nv)); uv.push(i / nu, j / nv); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, d = a + nu + 1, e = d + 1; idx.push(a, b, e, a, e, d); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return part(g, c, o);
}
