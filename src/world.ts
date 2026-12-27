// The land, laid down in 40 m lengths just ahead of the wheels and taken up again behind them.
import * as THREE from 'three';
import { canvas, paintSign, paintStone } from './art.ts';
import { BIOMES, type Biome, type PropId } from './biomes.ts';
import { merge, slab, sheet } from './build.ts';
import * as City from './city.ts';
import * as Pak from './pakistan.ts';
import { clump, fbm, leafMap, palm, peaks, pine, ridged, rng, rock, tree, vn } from './nature.ts';
import { END, START, ageAt, centre, clamp, forkAt, landCentre, lerp, rise, roads, smooth, turns, type Road } from './path.ts';
import { U, mat, skyMesh } from './shader.ts';
import { FORKS } from './story.ts';

const LEN = 40, COUNT = 11, ROWS = 8;
export const SPAN = LEN * COUNT;
const NEAR = [...Array.from({ length: 26 }, (_, i) => (i + 1) * 3), 90, 104, 122, 146, 176, 215, 265, 330]; // even out to where a fork can carry the road
const COLS = [...NEAR.map((v) => -v).reverse(), 0, ...NEAR];
const WATER = -4.6;

const bm = (r: Road, k: keyof Biome) => lerp(BIOMES[r.from][k] as number, BIOMES[r.to][k] as number, r.t);

let pads: [x: number, s: number, r: number, y: number][] = []; // ground levelled for the great buildings

/** Land height. Flat where a road runs, rising into hills or falling to water away from it. */
export function land(x: number, s: number, rs = roads(s)) {
  let sum = 0, w = 0, near = 1e9;
  const n1 = fbm(x * 0.013 + 40, s * 0.013, 4), n2 = vn(x * 0.09, s * 0.09) - 0.5;
  for (const r of rs) {
    const d = Math.abs(x - r.x), k = 1 / (d * d + 9), hill = bm(r, 'hill'), drop = bm(r, 'drop'), right = drop > 0 && x > r.x ? smooth(0, 12, x - r.x) : 0;
    near = Math.min(near, d);
    const steep = hill > 60 ? smooth(11, 78, d) * (0.35 + 1.25 * ridged(x * 0.009 + 3, s * 0.009, 4)) : smooth(12, 120, d) * n1 * 1.5;
    const up = hill * steep, down = -drop * smooth(hill > 60 ? 10 : 11, hill > 100 ? 70 : 30, d) + (drop > 30 ? 26 * smooth(90, 260, d) * n1 : 0);
    sum += k * lerp(up, down, right); w += k;
  }
  const off = smooth(6.4, 11, near);
  let y = rise(s) + (sum / w) * smooth(6.5, 14, near) + off * (n2 * 0.7 + (n1 - 0.45) * 1.2 - 0.25 * smooth(12, 7, near)) - 0.1;
  for (const [px, ps, r, py] of pads) y = lerp(py, y, smooth(r, r * 1.5, Math.hypot(x - px, s - ps)));
  return y;
}

type Mark = { id: PropId; w: Biome['props'][number][1]; s: number; me: Road; side: number; r: Road; k0: number; x: number };
type Pool = { mesh: THREE.InstancedMesh; cap: number; at: THREE.Matrix4[][]; hue: THREE.Color[][]; near: number };

export function makeWorld(scene: THREE.Scene, q: { density: number; aniso: number }) {
  const sky = skyMesh(); scene.add(sky);
  const far = new THREE.Mesh(peaks(), mat('PEAKS')); far.frustumCulled = false; scene.add(far);

  /* props */
  const fac = City.facades(), F = mat('FACADE', { map: fac, side: THREE.DoubleSide }), W = mat('PLASTER', { side: THREE.DoubleSide }), PLAIN = mat('', { side: THREE.DoubleSide });
  const leafy = new Map<string, THREE.ShaderMaterial>(), depth = new Map<string, THREE.MeshDepthMaterial>();
  const leaf = (k: Parameters<typeof leafMap>[0]) => { if (!leafy.has(k)) { leafy.set(k, mat('LEAF', { map: leafMap(k), side: THREE.DoubleSide })); depth.set(k, new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: leafMap(k), alphaTest: 0.45, side: THREE.DoubleSide })); } return leafy.get(k)!; };
  const D = q.density < 1 ? 0.55 : 1;
  type Def = [cap: number, geo: () => THREE.BufferGeometry, m: () => THREE.Material, depth?: string];
  const DEFS: Record<PropId, Def> = {
    shisham: [6, () => tree('shisham', 3, D), () => leaf('broad'), 'broad'], kikar: [5, () => tree('kikar', 8, D), () => leaf('broad'), 'broad'], poplar: [8, () => tree('poplar', 5, D), () => leaf('poplar'), 'poplar'],
    blossom: [16, () => tree('blossom', 4, D * 0.8), () => leaf('blossom'), 'blossom'], flame: [12, () => tree('flame', 6, D * 0.9), () => leaf('flame'), 'flame'], palm: [8, () => palm(2), () => leaf('frond'), 'frond'], pine: [16, () => pine(4), () => leaf('needle'), 'needle'],
    rock: [20, () => rock(3), () => W], shopA: [3, () => City.shophouse(0, 1, 1), () => F], shopB: [3, () => City.shophouse(1, 2, 0), () => F], shopC: [5, () => City.shophouse(3, 3, 2), () => F],
    towerA: [3, () => City.tower(5, 15, 42), () => F], towerB: [4, () => City.tower(4, 22, 70), () => F], mosque: [1, City.mosque, () => W], fort: [1, City.fort, () => W], mud: [5, () => City.mudhouse(2), () => W], kiln: [1, City.kiln, () => W],
    boat: [5, () => City.boat(), () => PLAIN], ferry: [2, () => City.boat(false), () => PLAIN],
    rukn: [1, Pak.rukn, () => W], quaid: [1, Pak.quaid, () => W], faisal: [1, Pak.faisal, () => W], minar: [1, Pak.minar, () => W], butte: [3, () => Pak.butte(3), () => W], princess: [1, Pak.princess, () => W], passu: [1, Pak.passu, () => W], stonehouse: [3, Pak.stonehouse, () => W], baltit: [1, Pak.baltit, () => W], drywall: [14, Pak.drywall, () => W],
    chaunra: [1, Pak.chaunra, () => W], camel: [3, Pak.camel, () => PLAIN], buffalo: [3, Pak.buffalo, () => PLAIN], mazar: [1, Pak.mazar, () => PLAIN], pole: [1, City.pole, () => PLAIN], lamp: [2, City.streetlamp, () => PLAIN], dhaba: [1, City.dhaba, () => PLAIN], kiteA: [6, () => City.kite('#a3142a', '#d9a514'), () => PLAIN], kiteB: [6, () => City.kite('#14306a', '#d8d2c4'), () => PLAIN],
    stall: [3, () => City.stall(4), () => PLAIN], rickshaw: [2, City.rickshaw, () => PLAIN], bunting: [2, City.bunting, () => PLAIN],
  };
  const pools = new Map<PropId, Pool>(), O = new THREE.Matrix4().makeScale(0, 0, 0), white = new THREE.Color(1, 1, 1);
  const pool = (id: PropId) => {
    let p = pools.get(id);
    if (!p) {
      const [cap, geo, m, d] = DEFS[id], mesh = new THREE.InstancedMesh(geo(), m(), cap * COUNT);
      mesh.setColorAt(0, white); mesh.setMatrixAt(0, O); mesh.count = 1;
      mesh.castShadow = !id.startsWith('kite') && id !== 'boat'; mesh.receiveShadow = true; mesh.frustumCulled = false; if (d) mesh.customDepthMaterial = depth.get(d); scene.add(mesh); pools.set(id, (p = { mesh, cap, near: 1, at: Array.from({ length: COUNT }, () => []), hue: Array.from({ length: COUNT }, () => []) }));
      const me = p; let full = 0; mesh.onBeforeShadow = () => { full = mesh.count; mesh.count = Math.max(me.near, warming ? 1 : 0); }; mesh.onAfterShadow = () => { mesh.count = full; };
    }
    return p;
  };

  /* chunks */
  const landIdx: number[] = []; for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS.length - 1; c++) { const a = r * COLS.length + c, b = a + COLS.length; landIdx.push(a, a + 1, b, a + 1, b + 1, b); }
  const buf = (n: number, k: number) => new THREE.BufferAttribute(new Float32Array(n * k), k);
  const blank = (n: number, idx: number[]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', buf(n, 3)); g.setAttribute('normal', buf(n, 3)); g.setAttribute('tone', buf(n, 4)); g.setAttribute('fx', buf(n, 4)); g.setAttribute('uv', buf(n, 2)); g.setIndex(idx); return g; };
  const LANE = [-7.6, -6.2, -5, -2.5, 0, 2.5, 5, 6.2, 7.6], ROAD_ROWS = 14, roadIdx: number[] = [];
  for (let r = 0; r < ROAD_ROWS; r++) for (let c = 0; c < LANE.length - 1; c++) { const a = r * LANE.length + c, b = a + LANE.length; roadIdx.push(a, a + 1, b, a + 1, b + 1, b); }
  const GROUND = mat('GROUND'), ROAD = mat('ROAD'), GRASS = mat('GRASS', { side: THREE.DoubleSide }), SEA = mat('WATER');
  const covers = { grass: [clump('grass', 1), 1500], mustard: [clump('mustard', 2), 1000], wheat: [clump('wheat', 3), 700] } as const;
  const seaG = sheet(1, 1, (u, v) => [u, 0, -v], '#ffffff'); 
  const chunks = Array.from({ length: COUNT }, () => {
    const mk = (g: THREE.BufferGeometry, m: THREE.Material) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.receiveShadow = true; scene.add(o); return o; };
    const grass = (Object.keys(covers) as (keyof typeof covers)[]).map((k) => { const cap = Math.round(covers[k][1] * q.density), m = new THREE.InstancedMesh(covers[k][0], GRASS, cap); for (let i = 0; i < cap; i++) m.setColorAt(i, white); m.boundingSphere = new THREE.Sphere(); m.receiveShadow = true; m.count = 0; m.userData.n = 0; m.userData.kind = k; scene.add(m); return m; });
    return { i: -1, marks: [] as Mark[], land: mk(blank((ROWS + 1) * COLS.length, landIdx), GROUND), roads: [0, 1].map(() => mk(blank((ROAD_ROWS + 1) * LANE.length, roadIdx), ROAD)), sea: mk(seaG.clone(), SEA), grass };
  });

  const cA = new THREE.Color(), cB = new THREE.Color(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), v3 = new THREE.Vector3(), sc = new THREE.Vector3();
  const heading = (r: Road, s: number) => { const n = roads(s + 1).find((o) => o.dir === r.dir) ?? r; return Math.atan2(-(n.x - r.x), 1); };

  function build(slot: number, i: number) {
    const ch = chunks[slot], s0 = i * LEN, rnd = rng(i * 13 + 7), mid = roads(s0 + LEN / 2), last = roads(s0 + LEN); ch.i = i;
    /* the one-of-a-kind places, each on the outer side of its own road, with the ground levelled under them */
    let k0 = -1; while (k0 + 1 < FORKS.length && s0 >= forkAt(k0 + 1)) k0++;
    const marks = mid.flatMap((r) => BIOMES[r.to].props.filter(([, w]) => w.mark && (w.fork ?? k0) === k0).map(([id, w]) => { const s = (k0 < 0 ? START : forkAt(k0)) + w.mark!, me = roads(s).find((o) => o.dir === r.dir) ?? roads(s)[0], side = w.side ?? (r.dir || 1); return { id, w, s, me, side, r, k0, x: me.x + side * w.near }; })); ch.marks = marks.filter((m) => m.s >= s0 && m.s < s0 + LEN);
    pads = []; pads = marks.filter((m) => m.w.pad).map((m) => [m.x, m.s, m.w.pad!, clamp(land(m.x, m.s), rise(m.s) - 1, rise(m.s) + 5)]);
    /* land */
    const n = COLS.length, H: number[][] = [];
    for (let r = -1; r <= ROWS + 1; r++) { const s = s0 + (r / ROWS) * LEN, rs = roads(Math.max(s, 0)), c = landCentre(s); H.push(COLS.map((x) => land(c + x, s, rs))); }
    const G = ch.land.geometry, P = G.attributes.position as THREE.BufferAttribute, N = G.attributes.normal as THREE.BufferAttribute, T = G.attributes.tone as THREE.BufferAttribute;
    for (let r = 0; r <= ROWS; r++) {
      const s = s0 + (r / ROWS) * LEN, rs = roads(s), c = landCentre(s);
      for (let k = 0; k < n; k++) {
        const x = c + COLS[k], h = H[r + 1], a = Math.max(0, k - 1), b = Math.min(n - 1, k + 1), dx = (h[b] - h[a]) / (COLS[b] - COLS[a]), dz = -(H[r + 2][k] - H[r][k]) / ((2 * LEN) / ROWS);
        P.setXYZ(r * n + k, x, h[k], -s); v3.set(-dx, 1, -dz).normalize(); N.setXYZ(r * n + k, v3.x, v3.y, v3.z);
        const near = rs.length > 1 && Math.abs(rs[1].x - x) < Math.abs(rs[0].x - x) ? rs[1] : rs[0], m = clamp((fbm(x * 0.03, s * 0.03, 3) - 0.3) * 2.6);
        cA.set(BIOMES[near.from].ground).lerp(cB.set(BIOMES[near.from].ground2), m); const e = new THREE.Color(BIOMES[near.to].ground).lerp(cB.set(BIOMES[near.to].ground2), m); cA.lerp(e, near.t);
        T.setXYZW(r * n + k, cA.r, cA.g, cA.b, 1);
      }
    }
    for (const k of ['position', 'normal', 'tone']) G.attributes[k].needsUpdate = true;
    /* roads */
    ch.roads.forEach((mesh, b) => {
      const ref = last[b] ?? mid[b]; mesh.visible = !!ref; if (!ref) return;
      const g = mesh.geometry, p = g.attributes.position as THREE.BufferAttribute, nn = g.attributes.normal as THREE.BufferAttribute, t = g.attributes.tone as THREE.BufferAttribute, f = g.attributes.fx as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute;
      for (let r = 0; r <= ROAD_ROWS; r++) {
        const s = s0 + (r / ROAD_ROWS) * LEN, all = roads(s), me = all.find((o) => o.dir === ref.dir) ?? all[0], open = smooth(9.4, 11.5, me.gap), biome = BIOMES[me.t > 0.5 ? me.to : me.from]; cA.set(biome.ground2);
        LANE.forEach((x, k) => { const j = r * LANE.length + k; p.setXYZ(j, me.x + x, rise(s) + 0.06 - Math.abs(x) * 0.012 - (Math.abs(x) > 7 ? 0.42 : Math.abs(x) > 6 ? 0.1 : 0) - b * 0.012, -s); nn.setXYZ(j, 0, 1, 0); t.setXYZW(j, cA.r, cA.g, cA.b, 1); f.setXYZW(j, me.dir > 0 ? open : 1, me.dir < 0 ? open : 1, 0, 0.8); uv.setXY(j, x, s); });
      }
      for (const a of [p, nn, t, f, uv]) a.needsUpdate = true;
    });
    /* water */
    const wet = mid.find((r) => BIOMES[r.t > 0.5 ? r.to : r.from].water); ch.sea.visible = !!wet;
    if (wet) { ch.sea.position.set(wet.x + 8, WATER, -s0); ch.sea.scale.set(460, 1, LEN); const c = cA.set(BIOMES[wet.t > 0.5 ? wet.to : wet.from].water!), t = ch.sea.geometry.attributes.tone as THREE.BufferAttribute; for (let k = 0; k < t.count; k++) t.setXYZW(k, c.r, c.g, c.b, 1); t.needsUpdate = true; }
    /* props */
    for (const p of pools.values()) p.at[slot].length = p.hue[slot].length = 0;
    const put = (id: PropId, x: number, y: number, s: number, turn: number, scale: number, tint?: string, flat = false) => {
      const p = pool(id); if (p.at[slot].length >= p.cap) return;
      M.compose(v3.set(x, y, -s), Q.setFromAxisAngle(UP, turn), sc.set(scale, scale * (flat ? 1 : 0.92 + rnd() * 0.2), scale)); p.at[slot].push(M.clone()); p.hue[slot].push(tint ? new THREE.Color(tint) : white);
    };
    for (const m of ch.marks) put(m.id, m.x, m.w.y?.[0] ?? land(m.x, m.s) - 0.5, m.s, heading(m.me, m.s) + (m.side > 0 ? Math.PI : 0), m.w.s?.[0] ?? 1, undefined, true);
    for (const r of mid) for (const [id, w] of BIOMES[rnd() < r.t ? r.to : r.from].props) {
      if (w.mark) continue;
      if (w.every && i % w.every !== (w.at ?? 0) % w.every) continue;
      const count = mid.length > 1 ? Math.ceil(w.n * 0.6) : w.n, half = w.side ? count : Math.ceil(count / 2);
      for (let k = 0; k < count; k++) {
        const side = w.side ?? (k % 2 ? 1 : -1), s = w.row ? s0 + ((Math.floor(w.side ? k : k / 2) + 0.5) / half) * LEN : s0 + rnd() * LEN, all = roads(s), me = all.find((o) => o.dir === r.dir) ?? all[0];
        const d = lerp(w.near, w.far, w.near === w.far ? 0 : rnd() ** 1.5), x = me.x + side * d, clear = Math.min(...all.map((o) => Math.abs(o.x - x))), size = w.s ? lerp(w.s[0], w.s[1], rnd()) : 0.85 + rnd() * 0.35;
        if (mid.length > 1 && side === -me.dir && d > me.gap * 0.42) continue; // each road keeps to its own country
        if (clear < w.near - 0.6 || (Math.abs(x - me.x) > 9.5 && marks.some((m) => Math.hypot(x - m.x, (s - m.s) * (s < m.s ? 0.5 : 1)) < (m.w.room ?? 0)))) continue;
        const h = heading(me, s), y = w.y ? lerp(w.y[0], w.y[1], rnd()) : (id === 'rock' ? Math.min(...[-1, 1].flatMap((o) => [land(x + o * size, s, all), land(x, s + o * size, all)])) - 0.1 * size : land(x, s, all)) - 0.12; // stones settle to their lowest edge
        if (!w.y && y < WATER - 0.4 && id !== 'boat') continue;
        put(id, x, y, s, w.face ? h + (side > 0 ? Math.PI : 0) + (w.row ? 0 : (rnd() - 0.5) * 0.35) : id === 'pole' ? h : rnd() * 6.28, id === 'pole' || id === 'lamp' ? 1 : size, w.tint?.[(rnd() * w.tint.length) | 0], !!w.row);
      }
    }
    /* grass, thick at the verge and thinning away */
    for (const g of ch.grass) {
      const cap = g.instanceMatrix.count; let k = 0;
      for (const r of mid) for (const [kind, tints, dens] of BIOMES[rnd() < r.t ? r.to : r.from].cover) if (kind === g.userData.kind) for (let j = 0, m = (cap * Math.min(1, dens)) / mid.length; j < m && k < cap; j++) {
        const s = s0 + rnd() * LEN, all = roads(s), me = all.find((o) => o.dir === r.dir) ?? all[0], x = me.x + (rnd() < 0.5 ? -1 : 1) * (kind === 'grass' ? 6 + rnd() ** 2.1 * 32 : 8.4 + rnd() ** 1.4 * 34); if (Math.min(...all.map((o) => Math.abs(o.x - x))) < 6) continue;
        const y = land(x, s, all); if (y < WATER + 0.3) continue; const size = 0.8 + rnd() * 0.75;
        M.compose(v3.set(x, y - 0.04, -s), Q.setFromAxisAngle(UP, rnd() * 6.28), sc.set(size * 1.25, size, size * 1.25)); g.setMatrixAt(k, M); g.setColorAt(k, cA.set(tints[(rnd() * tints.length) | 0])); k++;
      }
      g.boundingSphere!.set(v3.set(mid[0].x, 0, -(s0 + LEN / 2)), mid.length > 1 ? 170 : 52); g.userData.n = k; g.instanceMatrix.needsUpdate = true; if (g.instanceColor) g.instanceColor.needsUpdate = true;
    }
  }

  function pack(first: number) { // only what exists is drawn, nearest first, so shadows can stop early
    for (const p of pools.values()) {
      let n = 0; p.near = 0;
      for (let k = 0; k < COUNT; k++) { const slot = (first + k) % COUNT; p.at[slot].forEach((m, j) => { p.mesh.setMatrixAt(n, m); p.mesh.setColorAt(n++, p.hue[slot][j]); }); if (k < 3) p.near = n; }
      p.mesh.count = n; p.mesh.visible = n > 0; p.mesh.instanceMatrix.needsUpdate = p.mesh.instanceColor!.needsUpdate = true;
    }
  }

  /* signs at the fork, and kilometre stones that count your age */
  const board = () => { const [el, c] = canvas(1024, 512), t = new THREE.CanvasTexture(el); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = q.aniso; const m = new THREE.Mesh(sheet(1, 1, (u, v) => [(u - 0.5) * 5.6, v * 2.8, 0], '#ffffff', { rough: 0.5 }), mat('SIGN', { map: t })); m.receiveShadow = true; m.frustumCulled = false; return { m, c, t }; };
  const gate = new THREE.Group(), boards = [board(), board()], frame = new THREE.Mesh(City.gantry(8.2), PLAIN); frame.castShadow = true; frame.receiveShadow = true;
  boards.forEach((b, k) => { b.m.position.set(k ? 3.6 : -3.6, 7.3, 0.5); gate.add(b.m); const back = new THREE.Mesh(slab(5.6, 2.8, 0.06, 0.02, '#6a7072', { metal: 0.6, rough: 0.5 }), PLAIN); back.position.set(k ? 3.6 : -3.6, 8.7, 0.45); back.castShadow = true; gate.add(back); }); gate.add(frame); scene.add(gate);
  const [se, sctx] = canvas(256, 384), stoneT = new THREE.CanvasTexture(se); stoneT.colorSpace = THREE.SRGBColorSpace; stoneT.anisotropy = q.aniso;
  const stone = new THREE.Group(), slabM = new THREE.Mesh(merge([slab(0.62, 1.2, 0.24, 0.12, '#cfc8b8', { p: [0, 0.5, 0] }), slab(1, 0.2, 0.6, 0.05, '#8a8478', { p: [0, 0.02, 0] })]), W), face = new THREE.Mesh(sheet(1, 1, (u, v) => [(u - 0.5) * 0.54, 0.12 + v * 0.9, 0.125], '#ffffff', { rough: 0.8 }), mat('SIGN', { map: stoneT })); slabM.castShadow = true; stone.add(slabM, face); for (const o of [slabM, face]) { o.receiveShadow = true; o.frustumCulled = false; } scene.add(stone);
  let gateAt = -1, stoneAt = -1, warming = false;

  /* local air, eased towards wherever the truck is */
  const air = { wash: new THREE.Color('#e8c49a'), k: 0.1, ground: new THREE.Color('#5a6428'), kind: 'mote' as Biome['air'][0], tint: new THREE.Color('#ffe2a8') };
  const target = (s: number) => { const r = roads(s).find((o) => o.taken) ?? roads(s)[0]; return BIOMES[r.t > 0.4 ? r.to : r.from]; };
  return {
    air, chunks,
    /** Keep the land under the camera. `back` lengths stay behind it. */
    update(s: number, back: number, dt: number, snap = false) {
      const first = Math.max(0, Math.floor(s / LEN) - back); let budget = snap ? 99 : 1; // one length per frame, so there is never a hitch
      const order = Array.from({ length: COUNT }, (_, k) => first + k);
      let fresh = false; for (const i of order) { const slot = i % COUNT; if (chunks[slot].i !== i && budget-- > 0) { build(slot, i); fresh = true; } }
      if (fresh && !warming) pack(first + Math.max(0, back - 2));
      for (const c of chunks) { const d = Math.abs(c.i * LEN + LEN / 2 - s) / LEN; for (const g of c.grass) { g.count = Math.floor(g.userData.n * clamp(1.28 - d * 0.32, 0.05, 1) * (d > 6 ? 0 : 1)); g.visible = g.count > 0; } }
      const b = target(s + 10), k = snap ? 1 : 1 - Math.exp(-dt * 0.55), ease = (u: { value: number }, v: number) => { u.value = lerp(u.value, v, k); };
      ease(U.uFog, b.fog); ease(U.uPeak, b.peak * (1 - 0.77 * smooth(forkAt(6) + 330, END - 40, s))); ease(U.uSnow, b.snow); ease(U.uCloud, b.cloud); ease(U.uWet, b.wet); ease(U.uMoss, b.cover.some(([c, , n]) => c === 'grass' && n > 0.75) ? 1 : 0); U.uRock.value.lerp(cA.set(b.rock), k);
      air.wash.lerp(cA.set(b.wash[0]), k); air.k = lerp(air.k, b.wash[1], k); air.ground.lerp(cA.set(b.ground), k); air.kind = b.air[0]; air.tint.lerp(cA.set(b.air[1]), k);
      const f = Math.min(turns.length, FORKS.length - 1), g = s > forkAt(f) + 30 && turns.length <= f ? f + 1 : f;
      if (g < FORKS.length && g !== gateAt && (snap || s > (g ? forkAt(g - 1) + 60 : -1))) {
        gateAt = g; const at = forkAt(g) + 6; gate.position.set(centre(at), rise(at), -at); gate.rotation.y = heading(roads(at - 7)[0], at - 7);
        (['left', 'right'] as const).forEach((d, i) => { paintSign(boards[i].c, FORKS[g][d].urdu, FORKS[g][d].sign, i ? 1 : -1); boards[i].t.needsUpdate = true; });
      }
      const st = Math.ceil((s - 6) / 130) * 130; if (st !== stoneAt) { stoneAt = st; const r = roads(st).find((o) => o.taken) ?? roads(st)[0], side = r.dir < 0 ? -1 : r.dir > 0 ? 1 : -1; const x = r.x + side * 6.7; stone.position.set(x, land(x, st) - 0.05, -st); stone.rotation.y = -side * 0.25; paintStone(sctx, ageAt(st)); stoneT.needsUpdate = true; }
    },
    /** The landmark worth turning your head for, if one is coming up: where it is, and how much to look. */
    sight(s: number) {
      for (const c of chunks) for (const m of c.marks) if ((m.w.room ?? 0) >= 20 && (m.k0 < 0 || turns[m.k0] === m.r.dir)) { const n = m.w.near, d = m.s - s, k = smooth(2.9 * n, 2.1 * n, d) * smooth(0.6 * n, 1.2 * n, d); if (k > 0) return { side: m.side, k }; }
      return null;
    },
    /** The region the wheels are in. */
    where(s: number) { const r = roads(s).find((o) => o.taken) ?? roads(s)[0]; return r.t > 0.6 ? r.to : r.from; },
    follow(cam: THREE.Vector3, s: number) { sky.position.copy(cam); far.position.set(cam.x, 0, cam.z); far.rotation.y = s * 0.00022; },
    /** Make every prop and shader now, while the screen is still black. */
    warm() { warming = true; for (const id of Object.keys(DEFS) as PropId[]) pool(id); for (const c of chunks) { c.sea.visible = true; for (const g of c.grass) { g.count = 1; g.visible = true; } } },
    settle() { warming = false; pack(0); },
    reset() { for (const c of chunks) c.i = -1; gateAt = stoneAt = -1; },
  };
}
export type World = ReturnType<typeof makeWorld>;
