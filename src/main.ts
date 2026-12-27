import * as THREE from 'three';
import './style.css';
import { makeSound } from './audio.ts';
import { URDU, canvas } from './art.ts';
import { END, START, ageAt, centre, clamp, forkAt, lerp, rise, smooth, turns } from './path.ts';
import { PX, U, film, glows } from './shader.ts';
import { setHour } from './sky.ts';
import { END_AGE, FORKS, MEMORIES, PLACES } from './story.ts';
import { makePoster } from './poster.ts';
import { BULBS, makeTruck } from './truck.ts';
import { land, makeWorld } from './world.ts';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const LOW = matchMedia('(pointer: coarse)').matches || (navigator.hardwareConcurrency ?? 8) <= 4;
const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const FONTS: [string, string][] = [['400 40px Rakkas', 'Safar'], ['700 40px "Noto Nastaliq Urdu"', 'سفر'], ['500 40px "Alegreya Sans"', 'a'], ['400 20px Alegreya', 'a']];

async function boot() {
  await Promise.race([Promise.all(FONTS.map(([f, t]) => document.fonts.load(f, t))), new Promise((r) => setTimeout(r, 3500))]);
  const renderer = new THREE.WebGLRenderer({ canvas: $<HTMLCanvasElement>('view'), antialias: false, powerPreference: 'high-performance', stencil: false });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.BasicShadowMap; renderer.shadowMap.autoUpdate = false;
  const aniso = Math.min(LOW ? 4 : 12, renderer.capabilities.getMaxAnisotropy());
  const lens = film(renderer, 4), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(42, 1, 0.25, 3800), sound = makeSound();
  const world = makeWorld(scene, { density: LOW ? 0.42 : 1, aniso }), truck = makeTruck(LOW ? 1 : 2, aniso); scene.add(truck.root);

  const REACH = 46, sun = new THREE.DirectionalLight(0xffffff, 1), map = LOW ? 1024 : 2048; sun.castShadow = true; sun.shadow.mapSize.set(map, map); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05; sun.shadow.radius = 2;
  Object.assign(sun.shadow.camera, { left: -REACH, right: REACH, top: REACH, bottom: -REACH, near: 1, far: 320 }); scene.add(sun, sun.target);

  /* ---------- state ---------- */
  type Phase = 'title' | 'drive' | 'end';
  const ALL = ['rose', 'kite', 'minar', 'heart', 'teapot', 'lamp', 'tree'];
  const S = { phase: 'title' as Phase, t: 0, s: START, u: -2.4, tu: -2.4, vu: 0, v: 0, hour: -0.6, lit: BULBS, picked: 0, near: 0, bars: 0, back: 9, paint: 1, paintTo: 1, paused: false, end: 0, beat: 0, dawn: false, honked: false, plate: 'سفر', since: 0 };
  let motifs: string[] = [...ALL], keyL = false, keyR = false, drag: { x: number; u: number; moved: boolean } | null = null;
  const reveal = U.uReveal.value, revealTo = reveal.map(() => 1);
  const cues: [at: number, fn: () => void][] = []; const cue = (d: number, fn: () => void) => cues.push([S.t + d, fn]);

  /* ---------- camera: every shot is an orbit round the truck, so moves between them swing instead of cutting through ---------- */
  interface Shot { az: number; d: number; h: number; look: THREE.Vector3; fov: number; sx: number; sy: number }
  const shot = (): Shot => ({ az: 0, d: 10, h: 3, look: new THREE.Vector3(), fov: 42, sx: 0, sy: 0 });
  const A = shot(), B = shot(), C = shot(); let rig = 'title', rigT = 1, rigLen = 1, tall = false, spin = 0, gaze = 0;
  const cut = (name: string, len: number) => { Object.assign(A, { ...C, look: C.look.clone() }); rig = name; rigT = 0; rigLen = len; };
  const X = () => centre(S.s) + S.u, HOME = new THREE.Vector3();
  function frame(o: Shot) {
    const k = tall ? 1 : 0; o.sx = o.sy = 0;
    if (rig === 'title') { const sway = CALM ? 0 : Math.sin(S.t * 0.09) * 0.16; o.az = lerp(2.5, 2.74, k) + sway + spin; o.d = lerp(15.2, 19.5, k); o.h = lerp(1.35, 1.6, k); o.look.set(0, 2.35, -0.6); o.fov = lerp(34, 38, k); o.sx = lerp(-0.13, 0, k); o.sy = lerp(-0.02, 0.1, k); }
    else if (rig === 'drive') {
      const n = smooth(0, 1, S.near), d = lerp(lerp(14.5, 19, k), lerp(11.6, 17, k), n), z = S.s - d, cx = centre(z) + S.u * lerp(0.62, 0.8, n) + lerp(0.9, 0.4, n);
      o.az = Math.atan2(cx - HOME.x, d); o.d = Math.hypot(cx - HOME.x, d); o.h = lerp(lerp(5.7, 7.2, k), 3.4, n) + rise(z) - rise(S.s); const a = lerp(20, 3, n);
      o.look.set(lerp(centre(S.s + a) + S.u * 0.35 - HOME.x, -Math.sign(S.u) * lerp(1.3, 0.35, k), n * lerp(0.8, 1, k)), lerp(lerp(2.2, 2.6, k), 2.35, n) + rise(S.s + a) - rise(S.s), -a); o.fov = lerp(lerp(46, 56, k), 40, n) + S.v * 0.12;
      const g = gaze * lerp(1, 0.45, k) * (1 - n); o.az -= g * 0.3; o.look.x += g * 6.5; o.look.y += Math.abs(g) * 1.3;
    } else if (rig === 'arrive') { o.az = -0.5 - S.end * 0.015; o.d = lerp(12, 17, k); o.h = 3; o.look.set(3, 1.6, -5); o.fov = 42; }
    else if (rig === 'valley') { const y = lerp(1.2, 1.0, k) + spin * 0.5 + (CALM ? 0 : Math.sin(S.t * 0.06) * 0.03); o.az = -0.9; o.d = 18; o.h = 13; o.look.set(-14.1 + Math.sin(y) * 38, 13 - lerp(9.8, 7.6, k), 11.2 - Math.cos(y) * 38); o.fov = lerp(55, 68, k); }
    else { o.az = 0.4 + spin + (CALM ? 0 : Math.sin(S.t * 0.1) * 0.08); o.d = lerp(13.2, 17.5, k); o.h = 2.6; o.look.set(0, 2.5, 1.2); o.fov = lerp(38, 42, k); o.sx = lerp(-0.17, 0, k); o.sy = lerp(0, 0.17, k); }
  }
  const pos = new THREE.Vector3(), look = new THREE.Vector3(); let W = 1, H = 1;
  function shoot(dt: number) {
    const m = rig === 'drive' && !CALM ? world.sight(S.s) : null; gaze += ((m ? m.k * m.side : 0) - gaze) * (1 - Math.exp(-dt * 1.6)); // turn to look at what is worth seeing
    HOME.set(X(), rise(S.s), -S.s); frame(B); rigT = Math.min(1, rigT + dt / rigLen); const k = rigT * rigT * rigT * (rigT * (rigT * 6 - 15) + 10); let da = B.az - A.az; if (rig !== 'title') da = Math.atan2(Math.sin(da), Math.cos(da));
    C.az = A.az + da * k; C.d = lerp(A.d, B.d, k); C.h = lerp(A.h, B.h, k); C.look.lerpVectors(A.look, B.look, k); C.fov = lerp(A.fov, B.fov, k); C.sx = lerp(A.sx, B.sx, k); C.sy = lerp(A.sy, B.sy, k);
    const j = CALM ? 0 : 1, sh = (0.012 + S.v * 0.0011) * j; pos.set(Math.sin(C.az) * C.d + Math.sin(S.t * 1.7) * sh, C.h + Math.sin(S.t * 2.3 + 1) * sh, Math.cos(C.az) * C.d).add(HOME); look.copy(C.look).add(HOME); look.y += Math.sin(S.t * 1.1) * sh;
    if (rig !== 'valley') pos.y = Math.max(pos.y, land(pos.x, -pos.z) + 0.7);
    cam.position.copy(pos); cam.lookAt(look); cam.rotateZ(-S.vu * 0.0045 * j); cam.fov = C.fov; cam.aspect = W / H;
    if (Math.abs(C.sx) + Math.abs(C.sy) > 0.001) cam.setViewOffset(W, H, C.sx * W, C.sy * H, W, H); else cam.clearViewOffset(); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  }
  const FLOOR = 0.75; let dpr = clamp(devicePixelRatio, 1, LOW ? 1.75 : 2);
  function resize() { W = innerWidth; H = innerHeight; tall = W / H < 0.85; renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); const w = Math.round(W * dpr), h = Math.round(H * dpr); lens.size(w, h); PX.value = h / 0.84; }
  addEventListener('resize', resize); resize();

  /* ---------- words ---------- */
  const say = (el: HTMLElement, text: string, hold: number, cls = '') => { el.className = 'line ' + cls; el.textContent = text; void el.offsetWidth; el.classList.add('in'); const mine = (el.dataset.k = String(S.t)); if (hold) cue(hold, () => el.dataset.k === mine && el.classList.remove('in')); };
  const caption = (t: string, hold: number, cls = '') => say($('caption'), t, hold, cls), memory = (t: string) => say($('memory'), t, 2.6);

  /* ---------- small things: lights to steer through ---------- */
  interface Spark { s: number; u: number; y: number; i: number; text: string; age: number; got: boolean }
  let sparks: Spark[] = [], laid = -1; const SP = 60, orbs = glows(SP), warm = new THREE.Color('#ffb45a'), rose = new THREE.Color('#ff6a7a'); scene.add(orbs.mesh);
  function lay(ch: number) {
    laid = ch; const a = ch ? forkAt(ch - 1) + 110 : START + 70, b = ch < FORKS.length ? forkAt(ch) - 175 : END - 190; sparks = sparks.filter((p) => p.s > S.s - 20);
    MEMORIES[ch].forEach((text, g) => { const s0 = lerp(a, b, g / 3), from = (g + ch) % 2 ? 2.4 : -2.4, to = g % 3 === 1 ? from : -from; for (let i = 0; i < 6; i++) sparks.push({ s: s0 + i * 6.5, u: lerp(from, to, smooth(0, 5, i)), y: 1.25 + 0.25 * Math.sin(i * 1.3), i, text, age: 0, got: false }); });
  }
  const dust: { p: THREE.Vector3; v: THREE.Vector3; life: number }[] = [];
  const glow = () => { S.lit = Math.min(BULBS, S.picked * 0.6 + turns.length * 9); };
  function tickSparks(dt: number) {
    const ch = turns.length; if (S.phase === 'drive' && laid < ch) lay(ch); let n = 0;
    for (const p of sparks) {
      if (n >= SP - 24) break; const ds = p.s - S.s; if (ds < -12 || ds > 190) continue; p.age += dt;
      if (!p.got && ds < 4.3 && ds > -3.5 && Math.abs(p.u - S.u) < 1.95) { p.got = true; S.picked++; glow(); sound.note(p.i, p.i === 5); if (p.i === 5) memory(p.text); for (let j = 0; j < (p.i === 5 ? 8 : 3); j++) dust.push({ p: new THREE.Vector3(centre(p.s) + p.u, rise(p.s) + p.y, -p.s), v: new THREE.Vector3((Math.random() - 0.5) * 5, 2 + Math.random() * 4, -S.v - 3 + Math.random() * 4), life: 1 }); }
      if (p.got) continue; const big = p.i === 5, f = clamp(p.age * 2) * smooth(190, 140, ds) * (0.85 + 0.15 * Math.sin(S.t * 4 + p.s)), c = big ? rose : warm;
      orbs.pos.setXYZ(n, centre(p.s) + p.u, rise(p.s) + p.y + Math.sin(S.t * 1.6 + p.s) * 0.12, -p.s); orbs.tint.setXYZ(n, c.r * f * 2, c.g * f * 2, c.b * f * 2); orbs.size.setX(n++, big ? 1.5 : 0.85);
    }
    for (let i = dust.length - 1; i >= 0; i--) { const d = dust[i]; d.life -= dt * 1.3; if (d.life <= 0) { dust.splice(i, 1); continue; } d.v.y -= 6 * dt; d.p.addScaledVector(d.v, dt); if (n < SP) { orbs.pos.setXYZ(n, d.p.x, d.p.y, d.p.z); orbs.tint.setXYZ(n, warm.r * d.life * 3, warm.g * d.life * 3, warm.b * d.life * 3); orbs.size.setX(n++, 0.3); } }
    orbs.mesh.geometry.setDrawRange(0, n); for (const a of [orbs.pos, orbs.tint, orbs.size]) a.needsUpdate = true;
  }

  /* the word itself, standing in the evening sky */
  const [wordC, wc] = canvas(1536, 1024), ink = wc.createLinearGradient(0, 200, 0, 860); ink.addColorStop(0, '#ffe9bd'); ink.addColorStop(1, '#ff9a4e'); wc.fillStyle = ink; wc.font = `700 460px ${URDU}`; wc.textAlign = 'center'; wc.textBaseline = 'middle'; wc.direction = 'rtl'; wc.fillText('سفر', 768, 500);
  const wordT = new THREE.CanvasTexture(wordC); wordT.colorSpace = THREE.SRGBColorSpace; wordT.anisotropy = aniso; const word = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1), new THREE.MeshBasicMaterial({ map: wordT, transparent: true, depthWrite: false, fog: false })); word.renderOrder = 10; scene.add(word);
  function tickWord(dt: number) {
    const m = word.material, to = S.phase === 'title' ? 1 : 0; m.opacity = clamp(m.opacity + clamp(to - m.opacity, -dt * 0.7, dt)); word.visible = m.opacity > 0.002; if (!word.visible || S.phase !== 'title') return;
    const a = tall ? 2.74 : 2.73, h = tall ? 25 : 37; word.position.set(HOME.x - Math.sin(a) * 58, HOME.y + (tall ? 16.3 : 14), HOME.z - Math.cos(a) * 58); word.scale.setScalar(h); word.rotation.y = tall ? 2.74 : 2.5; m.color.setRGB(2.1, 1.65, 1.15);
  }

  /* ---------- the air ---------- */
  const N = LOW ? 110 : 190, air = new THREE.BufferGeometry(), seeds = new Float32Array(N * 3); for (let i = 0; i < N * 3; i++) seeds[i] = Math.random(); air.setAttribute('position', new THREE.BufferAttribute(seeds, 3));
  const airU = { ...U, uPx: PX, uAt: { value: new THREE.Vector3() }, uFall: { value: new THREE.Vector4() }, uTint: { value: new THREE.Color() }, uOwn: { value: 0 }, uShow: { value: 1 } };
  const motes = new THREE.Points(air, new THREE.ShaderMaterial({ uniforms: airU, transparent: true, depthWrite: false,
    vertexShader: `uniform float uTime, uPx; uniform vec3 uAt; uniform vec4 uFall; varying float vA; void main(){ vec3 b = vec3(34.,15.,46.); vec3 p = position*b; p.y -= uTime*uFall.x*(.7+position.x*.6); p.x += sin(uTime*(.5+position.z)+position.y*40.)*uFall.y + uTime*uFall.z; p.z += cos(uTime*.4+position.x*30.)*uFall.y;
      p = mod(p - uAt, b) - b*vec3(.5,.25,.72) + uAt; vec4 v = viewMatrix*vec4(p,1.); gl_Position = projectionMatrix*v; float s = uFall.w*(.5+position.y)*uPx/max(-v.z,.5); vA = min(1., s*.4)*smoothstep(2.5,8.,-v.z)*(.55+.45*sin(uTime*2.+position.x*60.)); gl_PointSize = clamp(s, 1.5, 9.); }`,
    fragmentShader: `uniform vec3 uTint, uKey, uMid; uniform float uOwn, uShow; varying float vA; void main(){ float d = length(gl_PointCoord-.5)*2.; float a = smoothstep(1.,.2,d)*vA; gl_FragColor = vec4(mix(uTint*(uKey*.22+uMid*.7), uTint*5., uOwn), a*.4*uShow); }` })); motes.frustumCulled = false; motes.renderOrder = 11; scene.add(motes);
  const AIR = { mote: [0.12, 0.7, 0.25, 0.011, 0], snow: [2.3, 0.6, 1.1, 0.055, 0], petal: [0.9, 1.3, 1.2, 0.085, 0], firefly: [-0.05, 1.6, 0.1, 0.026, 1] } as const;

  /* ---------- the other you ---------- */
  const spirit = new THREE.ShaderMaterial({ uniforms: { uTime: U.uTime, a: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec3 vN, vV, vP; void main(){ vec4 p = vec4(position,1.); vec3 n = normal;\n#ifdef USE_INSTANCING\np = instanceMatrix*p;\n#endif\nvec4 w = modelMatrix*p; vP = w.xyz; vN = normalize(mat3(modelMatrix)*n); vV = normalize(cameraPosition-w.xyz); gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform float uTime, a; varying vec3 vN, vV, vP; void main(){ float f = pow(1.-abs(dot(normalize(vN),normalize(vV))), 2.2); float s = .75+.25*sin(vP.y*7.-uTime*3.); gl_FragColor = vec4(mix(vec3(1.,.62,.28), vec3(.7,.85,1.), f)*(f*1.5+.05)*s*a, 1.); }` });
  const twin = truck.root.clone(true), lamps = glows(4); twin.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.material = spirit; m.castShadow = false; } else if ((o as THREE.Points).isPoints) o.visible = false; }); lamps.pos.setXYZ(0, -0.9, 1.36, -4.2); lamps.pos.setXYZ(1, 0.9, 1.36, -4.2); lamps.pos.setXYZ(2, -0.9, 0.86, 4.1); lamps.pos.setXYZ(3, 0.9, 0.86, 4.1); twin.add(lamps.mesh); twin.visible = false; scene.add(twin);
  const ghost = { on: false, k: 0, dir: 1, s: 0, u: 0, from: 0 };
  function tickGhost(dt: number) {
    const k = turns.length; if (S.phase === 'drive' && k < FORKS.length && !ghost.on && S.s > forkAt(k) - 26) { ghost.on = true; ghost.k = k; ghost.s = S.s; ghost.from = S.s; }
    twin.visible = ghost.on; if (!ghost.on) return; const f = forkAt(ghost.k), done = turns.length > ghost.k; if (!done) ghost.dir = S.u >= 0 ? -1 : 1;
    ghost.s = done ? ghost.s + (S.v + 3.5) * dt : S.s; const tu = ghost.dir * 2.5; ghost.u = done ? lerp(ghost.u, tu, 1 - Math.exp(-dt * 2.4)) : lerp(S.u, tu, smooth(f - 26, f + 6, S.s)); const at = (s: number) => centre(s, ghost.k, s > f && done ? ghost.dir : 0) + ghost.u;
    const a = smooth(f - 26, f - 4, S.s) * smooth(f + 270, f + 190, ghost.s); twin.position.set(at(ghost.s), rise(ghost.s) + 0.08, -ghost.s); twin.rotation.y = Math.atan2(-(at(ghost.s + 1) - at(ghost.s)), 1); spirit.uniforms.a.value = a * 0.8;
    for (let i = 0; i < 4; i++) { lamps.tint.setXYZ(i, i < 2 ? 2.4 * a : 1.6 * a, i < 2 ? 1.9 * a : 0.12 * a, i < 2 ? 1.2 * a : 0.05 * a); lamps.size.setX(i, i < 2 ? 1.3 : 0.8); } lamps.tint.needsUpdate = lamps.size.needsUpdate = true; if (ghost.s > f + 272) ghost.on = false;
  }
  /* whoever you gave the keys to */
  const heir = truck.root.clone(true); heir.scale.setScalar(0.86); heir.visible = false; scene.add(heir); const son = { gap: -34, u: 2.4 };
  function tickHeir(dt: number) { const on = turns.length === 7 && turns[6] === 1; if (on && !heir.visible) { heir.visible = true; son.gap = -36; cue(4.5, () => sound.horn(0.25, 1.26)); } if (!on) { heir.visible = false; return; } son.gap = Math.min(17, son.gap + dt * (S.end ? 0 : 6.5)); son.u = lerp(son.u, son.gap > 8 ? -2.2 : S.u > 0 ? -2.5 : 2.5, 1 - Math.exp(-dt)); const s = S.s + son.gap; heir.position.set(centre(s) + son.u, rise(s) + 0.06, -s); heir.rotation.y = Math.atan2(-(centre(s + 1) - centre(s)), 1); }

  /* ---------- the valley of other lives ---------- */
  const LIVES = 128, valley = glows(LIVES), route = Array.from({ length: LIVES }, (_, i) => { const r = (n: number) => { const v = Math.sin(i * 91.7 + n * 47.3) * 43758.5; return v - Math.floor(v); }, lane = i % 11; return { x: 64 + lane * 24 + r(1) * 5, amp: 9 + lane * 1.7, w: 0.011 + lane * 0.0009, ph: lane * 1.7, s: r(2) * 460, v: (r(3) < 0.5 ? -1 : 1) * (3 + r(4) * 4), size: 2.4 + r(5) * 1.5, flash: 0 }; }); valley.mesh.visible = false; scene.add(valley.mesh);
  let mine = 0, chosen = -1; const at3 = new THREE.Vector3();
  function tickValley(dt: number, k: number) {
    valley.mesh.visible = k > 0.001; if (!valley.mesh.visible) return; const x0 = centre(END);
    route.forEach((r, i) => { r.s = (r.s + r.v * dt + 460) % 460; r.flash = Math.max(0, r.flash - dt * 0.55); const s = END - 130 + r.s, x = x0 + r.x + Math.sin(s * r.w + r.ph) * r.amp, f = i === mine ? 0 : smooth(0, 30, r.s) * smooth(460, 430, r.s) * smooth(i / 170, i / 170 + 0.25, k), g = (1 + r.flash * 5) * (chosen === i ? 3 : 1); valley.pos.setXYZ(i, x, land(x, s) + 1, -s); const back = r.v < 0; valley.tint.setXYZ(i, 1.7 * f * g, (back ? 1.2 : 1.05) * f * g, (back ? 0.75 : 0.5) * f * g); valley.size.setX(i, r.size * (1 + r.flash * 0.9 + (chosen === i ? 0.8 : 0))); });
    for (const a of [valley.pos, valley.tint, valley.size]) a.needsUpdate = true;
  }
  function meet(px: number, py: number) {
    let best = 34, id = -1; for (let i = 0; i < LIVES; i++) { if (i === mine) continue; at3.fromBufferAttribute(valley.pos, i).project(cam); if (at3.z > 1) continue; const d = Math.hypot((at3.x * 0.5 + 0.5) * W - px, (0.5 - at3.y * 0.5) * H - py); if (d < best) { best = d; id = i; } }
    if (id < 0) return false; chosen = id; route[id].flash = 1; sound.horn(0.7, 0.9 + (id % 7) * 0.06); const p = FORKS.map((f, k) => ((id >> k) & 1 ? f.right : f.left).past); caption(`This one ${p.slice(0, -1).join(', ')}, and ${p[6]}.`, 9, 'small'); return true;
  }

  /* ---------- story beats ---------- */
  function choose(k: number) {
    const dir = S.u >= 0 ? 1 : -1; turns.push(dir); const o = dir < 0 ? FORKS[k].left : FORKS[k].right, x = dir < 0 ? FORKS[k].right : FORKS[k].left; motifs.push(o.motif); glow(); hint(); sound.mood.hush = 0; sound.mood.drive = 1; S.tu = dir * 2.4;
    revealTo[7] = 0; reveal[k] = 0; revealTo[k] = 0; cue(0.4, () => { S.since = S.t; }); cue(0.8, () => truck.repaint(motifs, S.plate, false, ['panel', 'centre', 'verse'])); cue(1.1, () => { reveal[7] = 0; revealTo[7] = revealTo[k] = 1; S.paintTo = (k + 1) / FORKS.length; sound.brush(); }); cue(1.3, () => truck.setLoads(motifs)); cue(1.7, () => sound.horn(0.62, 0.94)); cue(1.3, () => caption(o.line, 4.6)); cue(6.6, () => caption(x.other, 5, 'other'));
  }
  const hint = (k = -1) => { const el = $('forks'); if (k < 0) return el.classList.remove('in'); $('goL').textContent = FORKS[k].left.sign; $('goR').textContent = FORKS[k].right.sign; el.classList.add('in'); };

  /** Where you are, and what they are singing there. */
  let here = '', sung = -1, placeT = 0;
  function tickPlace() {
    const id = world.where(S.s), el = $('place'), k = turns.length;
    if (id !== here && S.t - S.beat > 4) { here = id; placeT = S.t; const p = PLACES[id]; el.children[0].textContent = p.name; el.children[1].textContent = p.urdu; el.children[2].textContent = p.song; el.classList.remove('sung'); el.classList.add('in'); }
    if (sung !== k && S.s > (k ? forkAt(k - 1) + 110 : START + 170)) { sung = k; placeT = S.t + 5; sound.chant(id); el.classList.add('in', 'sung'); }
    if (S.t - placeT > 7) el.classList.remove('in');
  }

  function begin() {
    if (S.phase !== 'title') return; S.phase = 'drive'; document.body.dataset.phase = 'drive'; here = ''; sung = -1; void sound.start(); sound.ignition(); $('title').inert = true; motifs = []; turns.length = 0; S.beat = S.t; cut('drive', 5.2); S.paintTo = 0; revealTo.fill(0); S.lit = 0; S.picked = 0; laid = -1; sparks = []; truck.setLoads([]);
    cue(1.7, () => { S.back = 1; }); cue(2.6, () => { truck.repaint([], S.plate); }); cue(4.4, () => { sound.mood.drive = 0.75; }); cue(4.2, () => caption('Abba hands you the keys. The truck is bare.', 4)); cue(9, () => caption('Turnings will paint it. Small things will light it.', 4.6)); cue(5, () => { $('how').classList.add('in'); cue(9, () => $('how').classList.remove('in')); });
  }
  function finish() {
    S.end = 0.001; S.s = END; S.back = 4; $('age').textContent = String(END_AGE); document.body.dataset.phase = 'end'; S.phase = 'end'; mine = turns.reduce((m, d, k) => m | (d > 0 ? 1 << k : 0), 0); sound.mood.drive = 0; sound.off(); cut('arrive', 5); hint(); caption('Seventy-one.', 3.4); cue(4.2, () => caption('You turn the engine off.', 3.6)); cue(8.4, () => { cut('valley', 6.5); S.beat = S.t; }); cue(12.5, () => caption('Down there is every road you didn’t take.', 4.6)); cue(18, () => caption('A hundred and twenty-seven other yous, still driving.', 5)); cue(23.6, () => { document.body.dataset.ask = 'horn'; caption('Sound your horn.', 0, 'ask'); });
  }
  function answer() {
    S.honked = true; delete document.body.dataset.ask; caption('', 0); route.forEach((r, i) => cue(0.9 + (r.x - 60) / 105 + (i % 5) * 0.12, () => { r.flash = 1; })); for (let i = 0; i < 15; i++) sound.horn(0.55 + (i % 4) * 0.1, [0.75, 1, 0.84, 1.12, 0.94, 1.26][i % 6], 1 + i * 0.21 + (i % 3) * 0.09);
    cue(5.4, () => caption('Every one of them wonders about you.', 6.4)); cue(12.6, () => { document.body.dataset.ask = 'meet'; caption('Touch a light to meet them.', 5, 'small'); }); cue(60, sunrise);
  }
  function sunrise() {
    if (S.dawn) return; S.dawn = true; cues.length = 0; delete document.body.dataset.ask; chosen = -1; S.beat = S.t; cut('home', 8.5); caption('', 0); revealTo[7] = 0; cue(3, () => truck.repaint(motifs, S.plate, true, ['centre'])); cue(3.2, () => { reveal[7] = 0; revealTo[7] = 1; sound.brush(); }); cue(6.4, () => caption('Beyond the stars there are more worlds.', 6, 'verse')); cue(13.4, () => { document.body.dataset.ask = 'keep'; $('stat').textContent = `You stopped for ${S.picked} small thing${S.picked === 1 ? '' : 's'}.`; $('keep').inert = false; });
  }
  function again() { $('keep').inert = true; delete document.body.dataset.ask; S.since = 0; fadeTo = 1; cue(1.6, () => { cues.length = 0; turns.length = 0; Object.assign(S, { phase: 'title', s: START, u: -2.4, tu: -2.4, v: 0, hour: -0.6, near: 0, back: 9, end: 0, dawn: false, honked: false, lit: BULBS, paint: 1, paintTo: 1 }); motifs = [...ALL]; reveal.fill(1); revealTo.fill(1); truck.repaint(motifs, S.plate, true); truck.setLoads(motifs); ghost.on = false; world.reset(); world.update(S.s, S.back, 0, true); rig = 'title'; rigT = 1; spin = 0; frame(B); Object.assign(A, { ...B, look: B.look.clone() }); document.body.dataset.phase = 'title'; $('title').inert = false; fadeTo = 0; }); }
  const honk = () => { if (S.phase === 'title') return; sound.horn(); if (S.phase === 'end' && document.body.dataset.ask === 'horn') answer(); };

  /* ---------- hands ---------- */
  const pause = (p = !S.paused) => { if (S.phase === 'title') return; S.paused = p; sound.pause(p); document.body.classList.toggle('paused', p); $('pause').setAttribute('aria-pressed', String(p)); };
  let muted = false; const mute = () => { muted = !muted; sound.mute(muted); $('mute').setAttribute('aria-pressed', String(muted)); document.body.classList.toggle('muted', muted); };
  $('start').addEventListener('click', begin); $('horn').addEventListener('click', honk); $('pause').addEventListener('click', () => pause()); $('mute').addEventListener('click', mute); $('dawn').addEventListener('click', sunrise); $('again').addEventListener('click', again);
  $('goL').addEventListener('click', () => { S.tu = -2.6; }); $('goR').addEventListener('click', () => { S.tu = 2.6; });
  const name = $<HTMLInputElement>('name'); let typing = 0; const sign = (only?: ['name']) => { clearTimeout(typing); S.plate = name.value.trim() || 'سفر'; truck.repaint(motifs, S.plate, true, only); }; name.addEventListener('input', () => { clearTimeout(typing); typing = window.setTimeout(() => sign(['name']), 220); });
  $('save').addEventListener('click', () => { sign(); makePoster(truck.tailCanvas, S.plate, FORKS.map((f, k) => (turns[k] < 0 ? f.left : f.right).past), S.picked); });
  addEventListener('keydown', (e) => {
    if (e.target instanceof HTMLInputElement) return; const k = e.key.toLowerCase();
    if (k === 'arrowleft' || k === 'a') keyL = true; else if (k === 'arrowright' || k === 'd') keyR = true; else if (k === 'm') mute(); else if (k === 'p' || k === 'escape') pause(); else if (k === ' ' && !(e.target instanceof HTMLButtonElement) && !e.repeat) { e.preventDefault(); honk(); } else return; if (S.phase === 'drive') $('how').classList.remove('in');
  });
  addEventListener('keyup', (e) => { const k = e.key.toLowerCase(); if (k === 'arrowleft' || k === 'a') keyL = false; if (k === 'arrowright' || k === 'd') keyR = false; }); addEventListener('blur', () => { keyL = keyR = false; });
  const view = $('view'); view.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, u: S.tu, moved: false }; view.setPointerCapture(e.pointerId); if (S.paused) pause(false); });
  view.addEventListener('pointermove', (e) => { wake(); if (!drag) return; const dx = e.clientX - drag.x; if (Math.abs(dx) > 5) drag.moved = true; if (S.phase === 'drive') { S.tu = clamp(drag.u + (dx / Math.min(W, 620)) * 9.5, -3.2, 3.2); if (drag.moved) $('how').classList.remove('in'); } else { spin = clamp(spin - e.movementX * 0.004, -1.1, 1.1); } });
  view.addEventListener('pointerup', (e) => { if (drag && !drag.moved) { if (S.phase === 'drive') S.tu = e.clientX < W / 2 ? -2.5 : 2.5; else if (S.phase === 'end' && !S.dawn && S.honked) meet(e.clientX, e.clientY); } drag = null; }); view.addEventListener('pointercancel', () => { drag = null; });
  let idle = 0; const wake = () => { idle = 0; document.body.classList.remove('idle'); }; addEventListener('pointerdown', wake); addEventListener('keydown', wake);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (S.phase === 'drive' && !S.paused) pause(true); else sound.pause(true); } else if (!S.paused) sound.pause(false); });

  /* ---------- the clock ---------- */
  let fade = 1, fadeTo = 1, prev = 0, slow = 0, seen = 0, frames = 0, shownAge = -1; const right = new THREE.Vector3(), upv = new THREE.Vector3(), fwd = new THREE.Vector3();
  function advance(dt: number) {
    S.t += dt; U.uTime.value = S.t; for (let i = cues.length - 1; i >= 0; i--) if (cues[i] && cues[i][0] <= S.t) { const [, fn] = cues.splice(i, 1)[0]; fn(); }
    /* driving */
    if (S.phase === 'drive') {
      const k = turns.length, next = k < FORKS.length ? forkAt(k) : 1e9, gap = next - S.s, rolling = S.t - S.beat > 3.4; const want = !rolling ? 0 : gap < 165 && gap > -5 ? 15 : S.near > 0.4 ? 18 : 23; const stop = Math.sqrt(Math.max(0, 2 * 3.4 * (END - S.s)));
      S.v += clamp(Math.min(want, stop) - S.v, -7 * dt, 5 * dt); S.s = Math.min(END, S.s + S.v * dt); if (keyL) S.tu = Math.max(-3.2, S.tu - 7.5 * dt); if (keyR) S.tu = Math.min(3.2, S.tu + 7.5 * dt);
      if (gap < 150 && gap > 0) { if (!$('forks').classList.contains('in')) hint(k); const L = S.tu < 0; $('goL').classList.toggle('on', L); $('goR').classList.toggle('on', !L); sound.mood.hush = smooth(150, 70, gap) * 0.75; if (gap < 45 && Math.abs(S.tu) < 2) S.tu = lerp(S.tu, S.tu < 0 ? -2.4 : 2.4, 1 - Math.exp(-dt * 3)); }
      if (gap <= 0) choose(k); if (END - S.s < 60) S.tu = lerp(S.tu, 3, 1 - Math.exp(-dt)); if (END - S.s < 0.15) finish();
      const a = ageAt(S.s); if (a !== shownAge) { shownAge = a; $('age').textContent = String(a); }
      tickPlace();
      S.hour = lerp(S.hour, S.t - S.beat < 5 ? S.hour : (S.s - START) / (END - START), 1); if (S.t - S.beat < 5) S.hour = lerp(-0.6, 0, smooth(0, 5, S.t - S.beat));
    } else if (S.phase === 'end') { S.v = 0; S.end += dt; S.hour = S.dawn ? lerp(1, 1.3, smooth(0, 19, S.t - S.beat)) : 1; }
    const near = S.since && S.t - S.since < 6.4 ? 1 : 0; S.near += clamp(near - S.near, -dt * 0.45, dt * 0.6); S.bars = lerp(S.bars, S.phase === 'end' && !S.dawn ? 0.075 : S.near * 0.055, 1 - Math.exp(-dt * 2)) * (tall ? 0.6 : 1);
    S.vu += (26 * (S.tu - S.u) - 9.2 * S.vu) * dt * clamp(S.v / 8 + 0.1); S.u += S.vu * dt;
    S.paint += clamp(S.paintTo - S.paint, -dt * 0.42, dt * 0.09); U.uPaint.value = S.paint; for (let i = 0; i < 8; i++) reveal[i] += clamp(revealTo[i] - reveal[i], -dt * 1.8, dt * 0.42);
    /* the truck on its springs */
    const s = S.s, y = rise(s), head = Math.atan2(-(centre(s + 2) - centre(s - 2)), 4) - (S.vu / Math.max(S.v, 9)) * 0.8, b = CALM ? 0 : S.v / 24; truck.root.position.set(X(), y + 0.05, -s); truck.root.rotation.y = head; const i = S.phase === 'end' ? 0 : 1;
    truck.body.position.y = (Math.sin(S.t * 13.1) * 0.006 + Math.sin(S.t * 7.3) * 0.012) * b + Math.sin(S.t * 41) * 0.0022 * i; truck.body.rotation.z = S.vu * 0.011 + Math.sin(S.t * 5.1) * 0.0045 * b; truck.body.rotation.x = Math.sin(S.t * 6.2) * 0.003 * b; truck.tick(dt, S.v, S.lit);
    U.uTruck.value.copy(truck.root.position); U.uHeading.value.set(Math.sin(head), Math.cos(head)); U.uHeadDir.value.set(-Math.sin(head), -0.075, -Math.cos(head)).normalize(); U.uHead.value.copy(truck.root.position).addScaledVector(U.uHeadDir.value, 3.9); U.uHead.value.y += 1.5; U.uBeam.value = lerp(U.uBeam.value, S.phase === 'end' ? 0 : S.phase === 'title' ? 0.4 : 1, 1 - Math.exp(-dt * 1.5));
    world.update(s, S.back, dt); lens.look.exposure.value = setHour(S.hour, world.air.wash, world.air.k, world.air.ground); tickSparks(dt); tickGhost(dt); tickHeir(dt); tickValley(dt, S.phase === 'end' && rig !== 'arrive' ? (S.dawn ? 1 - smooth(0, 6, S.t - S.beat) : smooth(1.5, 8, S.t - S.beat)) : 0); sound.follow(S.hour, S.v, S.phase === 'drive');
  }
  function draw(dt: number) {
    shoot(dt); tickWord(dt); world.follow(cam.position, S.s);
    /* shadows cover the ground in front of the lens, snapped to whole texels so edges never crawl */
    fwd.subVectors(look, cam.position).setY(0).normalize(); sun.target.position.copy(HOME).addScaledVector(fwd, rig === 'drive' ? 24 : 2); const L = U.uKeyDir.value; right.crossVectors(upv.set(0, 1, 0), L).normalize(); upv.crossVectors(L, right); const tx = (REACH * 2) / map, a = sun.target.position.dot(right), c = sun.target.position.dot(upv); sun.target.position.addScaledVector(right, Math.round(a / tx) * tx - a).addScaledVector(upv, Math.round(c / tx) * tx - c); sun.position.copy(sun.target.position).addScaledVector(L, 150); renderer.shadowMap.needsUpdate = true;
    const [f, sway, w, size, own] = AIR[world.air.kind]; airU.uAt.value.copy(cam.position); const e = 1 - Math.exp(-dt * 0.8); airU.uFall.value.lerp(at4.set(f, sway, w, size), airU.uFall.value.w ? e : 1); airU.uTint.value.copy(world.air.tint); airU.uShow.value = lerp(airU.uShow.value, rig === 'valley' || rig === 'arrive' ? 0 : 1, e); airU.uOwn.value = lerp(airU.uOwn.value, own * U.uNight.value, e);
    fade += clamp(fadeTo - fade, -dt * 0.55, dt * 0.9); lens.look.fade.value = fade * fade; lens.look.bars.value = S.bars; lens.render(scene, cam); frames++;
  }
  const at4 = new THREE.Vector4();
  function loop(now: number) {
    requestAnimationFrame(loop); const raw = Math.min(0.1, (now - prev) / 1000 || 0.016); prev = now; if (S.paused) return; const dt = Math.min(raw, 1 / 20); advance(dt); draw(dt); if ((idle += raw) > 3.2 && S.phase === 'drive') document.body.classList.add('idle');
    if (++seen > 40 && raw < 0.099) { slow = lerp(slow || raw, raw, 0.05); if (seen % 50 === 0) { if (slow > 1 / 50 && (lens.msaa || dpr > FLOOR)) { if (lens.msaa) lens.light(); else { dpr = Math.max(FLOOR, dpr * 0.88); resize(); } slow = 0; } } }
  }

  /* first frame: build, compile and warm everything behind the black, so nothing hitches later */
  truck.repaint(motifs, S.plate, true); truck.setLoads(motifs); world.warm(); world.update(S.s, S.back, 0, true); frame(B); Object.assign(A, { ...B, look: B.look.clone() }); twin.visible = heir.visible = valley.mesh.visible = true; await lens.compile(scene, cam); advance(0.001); twin.visible = heir.visible = true; draw(0.001); world.settle(); ghost.on = false; advance(0.001); draw(0.001);
  /* time a few real frames and pick the best picture this device can hold at 60 */
  const gl = renderer.getContext(), px = new Uint8Array(4), flush = () => { renderer.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); };
  const clock = () => { for (let i = 0; i < 3; i++) draw(0.001); flush(); const t = performance.now(); for (let i = 0; i < 6; i++) draw(0.001); flush(); return (performance.now() - t) / 6; };
  const BUDGET = 11, top = dpr; let ms = clock(); if (ms > BUDGET) { lens.light(); ms = clock(); } if (ms > BUDGET) { dpr = clamp(dpr * (BUDGET / ms) ** 0.7, FLOOR, top); resize(); }
  view.addEventListener('webglcontextlost', (e) => { e.preventDefault(); location.reload(); });
  document.body.dataset.phase = 'title'; $('start').focus({ preventScroll: true }); fadeTo = 0; requestAnimationFrame((t) => { prev = t; loop(t); });
  if (import.meta.env.DEV) Object.assign(window, { safar: { S, turns, scene, cam, truck, motifs: () => motifs, begin, honk, sunrise, answer, finish, U, renderer, world, lens, THREE, /** jump ahead for testing */ at(d: number, t: number[], u = 2.4) { if (S.phase === 'title') begin(); for (let i = 0; i < 260; i++) advance(1 / 30); cues.length = 0; for (const l of document.querySelectorAll('.line.in, #forks.in')) l.classList.remove('in'); turns.length = 0; turns.push(...t); motifs = t.map((x, k) => (x < 0 ? FORKS[k].left : FORKS[k].right).motif); truck.repaint(motifs, S.plate); truck.setLoads(motifs); S.paint = S.paintTo = t.length / 7; for (let i = 0; i < 8; i++) reveal[i] = revealTo[i] = i < t.length || (i === 7 && t.length) ? 1 : 0; S.lit = t.length * 20; laid = -1; sparks = []; S.s = d; S.u = S.tu = u; S.v = 23; S.near = S.since = 0; ghost.on = false; world.reset(); world.update(S.s, S.back, 0, true); rigT = 1; return this.skip(1.2); }, skip(sec: number, steer?: number) { if (steer) S.tu = steer; rigT = Math.min(1, rigT + sec / rigLen); for (let i = 0; i < sec * 30; i++) advance(1 / 30); for (let i = 0; i < 40; i++) world.update(S.s, S.back, 0.05); fade = fadeTo; draw(0.4); return { s: S.s | 0, age: shownAge, phase: S.phase, turns: [...turns], tris: renderer.info.render.triangles }; } } });
}
boot().catch((e) => { console.error(e); document.body.dataset.phase = 'broken'; });
