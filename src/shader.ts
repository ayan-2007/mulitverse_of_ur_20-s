// One physically based shader lights the whole world: GGX sun and moon, analytic sky reflections, real shadows, aerial haze.
import * as THREE from 'three';
import { SLOTS, CENTRE } from './art.ts';

const col = () => ({ value: new THREE.Color(0) });
const vec = (x = 0, y = 0, z = 0) => ({ value: new THREE.Vector3(x, y, z) });
const num = (v = 0) => ({ value: v });
const box = ([x, y, w, h]: number[]) => new THREE.Vector4((x + w / 2) / 1024, 1 - (y + h / 2) / 1024, w / 2048, h / 2048);

/** Shared by every material. Change a value once and the whole world follows. */
export const U = {
  uTime: num(), uNoise: { value: null as THREE.Texture | null },
  uTop: col(), uMid: col(), uHor: col(), uSun: col(), uSunDir: vec(0, 1, 0), uKey: col(), uKeyDir: vec(0, 1, 0), uBounce: col(),
  uNight: num(), uFog: num(150), uCloud: num(0.5), uPeak: num(0.2), uSnow: num(), uWet: num(), uMoss: num(1), uRock: col(),
  uTruck: vec(), uHeading: { value: new THREE.Vector2(0, 1) }, uHead: vec(), uHeadDir: vec(0, 0, -1), uBeam: num(1),
  uPaint: num(1), uLit: num(1), uCut: num(0.1), uReveal: { value: new Array(8).fill(1) as number[] }, uSlots: { value: [...SLOTS, CENTRE].map(box) },
};

const COMMON = /* glsl */ `
uniform sampler2D uNoise;
uniform float uTime, uNight, uFog, uCloud, uPeak, uSnow, uWet, uMoss, uPaint, uLit, uCut, uBeam;
uniform vec3 uTop, uMid, uHor, uSun, uSunDir, uKey, uKeyDir, uBounce, uRock, uTruck, uHead, uHeadDir;
uniform vec2 uHeading;
vec4 nz(vec2 p){ return texture2D(uNoise, p); }
vec3 skyBase(vec3 d){
  float h = max(d.y, 0.), m = max(dot(d, uSunDir), 0.);
  vec3 c = mix(uTop, uMid, exp(-h * 3.4));
  float low = smoothstep(.3, .02, uSunDir.y) * smoothstep(.5, -.7, dot(normalize(d.xz + 1e-4), normalize(uSunDir.xz + 1e-4))); // with the sun down, the far side of the sky goes cool
  c = mix(c, mix(uHor, uMid, .6*low), exp(-h * 10.));
  float up = smoothstep(-.12, .02, uSunDir.y);
  return c + uSun * up * (.10 * pow(m, 3.) * exp(-h * 2.5) + .28 * pow(m, 24.) + .9 * pow(m, 260.));
}
vec3 haze(vec3 v){ return skyBase(normalize(vec3(v.x, .012, v.z))); }`;

const VERT = /* glsl */ `
#include <common>
#include <shadowmap_pars_vertex>
attribute vec4 tone; // rgb + how much the instance colour tints it
attribute vec4 fx;   // glow, sway, metal, rough
varying vec3 vC, vN, vW, vP; varying vec4 vF; varying vec2 vUv; varying float vH;
void main(){
  vec4 p = vec4(position, 1.); vec3 n = normal; vP = position; vUv = uv; vF = fx; vC = tone.rgb; vH = position.y;
  #ifdef PEAKS
    p.y *= uPeak; n = vec3(n.x*uPeak, n.y, n.z*uPeak);
  #endif
  #ifdef USE_INSTANCING
    p.y *= smoothstep(uFog*.9 + 160., uFog*.9 + 60., length(instanceMatrix[3].xz - cameraPosition.xz)); // comes up out of the haze
    p = instanceMatrix * p; n = mat3(instanceMatrix) * n;
  #endif
  #ifdef USE_INSTANCING_COLOR
    vC *= mix(vec3(1.), instanceColor, tone.a);
  #endif
  vec4 w = modelMatrix * p; n = normalize(mat3(modelMatrix) * n);
  float gust = sin(uTime*.9 + w.x*.05 - w.z*.06) * .5 + .6;
  vec2 wind = vec2(sin(uTime*2.1 + w.x*.4 + w.z*.23), cos(uTime*1.7 + w.z*.36)) * .5 + vec2(.9, .25) * gust;
  w.xz += fx.y * wind * .16; w.y -= fx.y * fx.y * gust * .05;
  #ifdef GRASS
    vec2 away = w.xz - uTruck.xz; float near = exp(-dot(away, away) * .045);
    w.xz += normalize(away + .001) * near * fx.y * .75; w.y -= near * fx.y * .35;
  #endif
  vN = n; vW = w.xyz;
  vec4 worldPosition = w; vec3 transformedNormal = mat3(viewMatrix) * n;
  #include <shadowmap_vertex>
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const FRAG = /* glsl */ `
#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
varying vec3 vC, vN, vW, vP; varying vec4 vF; varying vec2 vUv; varying float vH;
#ifdef TEX
  uniform sampler2D map;
#endif
#ifdef TAIL
  uniform float uReveal[8]; uniform vec4 uSlots[8];
#endif

vec3 mirror(vec3 R, float rough){ // what a surface sees: sky above, land below, a broken treeline between
  float tree = nz(vec2(atan(R.z, R.x) * .9, .37)).r * .16;
  vec3 up = skyBase(normalize(vec3(R.x, max(R.y, .02), R.z)));
  vec3 land = mix(uBounce * .55, uBounce * 1.1, smoothstep(0., -.7, R.y));
  float e = rough * .55 + .015;
  return mix(land, up, smoothstep(tree - e, tree + e, R.y));
}
vec3 bump(vec3 P, vec3 N, float h, float k){
  vec3 dx = dFdx(P), dy = dFdy(P); vec3 a = cross(dy, N), b = cross(N, dx); float det = dot(dx, a);
  vec3 g = sign(det) * (dFdx(h) * a + dFdy(h) * b) * k;
  return normalize(abs(det) * N - g);
}
float shadow(float dist){
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
    if(dist > 105.) return 1.;
    vec3 q = vDirectionalShadowCoord[0].xyz / vDirectionalShadowCoord[0].w; q.z += directionalLightShadows[0].shadowBias;
    if(q.x < .002 || q.y < .002 || q.x > .998 || q.y > .998 || q.z > 1.) return 1.;
    float a = 6.2832*fract(52.9829*fract(dot(gl_FragCoord.xy, vec2(.06711,.00584)))), s = 0.; // five taps on a spiral, turned per pixel: soft for a third of the price
    vec2 px = 1./directionalLightShadows[0].shadowMapSize; mat2 turn = mat2(-.7374,.6755,-.6755,-.7374); vec2 o = vec2(cos(a), sin(a));
    for(int i=0;i<5;i++){ s += step(q.z, unpackRGBAToDepth(textureLod(directionalShadowMap[0], q.xy + o*px*(.5+.42*float(i)), 0.))); o = turn*o; }
    return mix(s*.2, 1., smoothstep(70., 105., dist));
  #endif
  return 1.;
}
float cloudShade(vec3 P){ // the clouds overhead drag their shade across the land
  float c = nz((P.xz + uKeyDir.xz/max(uKeyDir.y, .25)*90.)*.0021 + uTime*vec2(.0011,.0006)).r;
  return mix(1., mix(.46, 1.08, smoothstep(.60, .42, c)), uCloud*(1. - uNight)*.9);
}
float brickwork(vec2 q, out float id){ // 1 on brick, 0 in the mortar, averaged out before it can shimmer
  q /= vec2(.31, .105); float r = floor(q.y); q.x += .5*mod(r, 2.); vec2 f = abs(fract(q) - .5), w = fwidth(q); id = nz(vec2(floor(q.x), r)*.173).a;
  vec2 m = smoothstep(vec2(.5), vec2(.5) - vec2(.035,.10) - w, f); return mix(m.x*m.y, .8, smoothstep(.35, .9, w.y));
}
float D(float nh, float r){ float a = r*r*r*r; float q = nh*nh*(a-1.)+1.; return a / (3.1416*q*q); }

#ifdef PAINTED
vec3 bareSteel(vec2 p, out float r){
  float a = nz(p*.21).r, b = nz(p*.83).g, c = nz(p*3.1).a;
  float rust = smoothstep(.54, .68, a*.6 + b*.4);
  r = mix(.46, .86, rust);
  vec3 k = mix(vec3(.205,.225,.215), vec3(.135,.082,.052) * (.6+.9*c), rust*.8);
  return k * (.72 + .5*c) * (.7 + .3*smoothstep(0., .05, abs(fract(p.y*1.9)-.5)));
}
#endif

void main(){
  vec3 P = vW, V = cameraPosition - P; float dist = length(V); V /= dist;
  vec3 N = normalize(vN);
  #if !defined(LEAF) && !defined(GRASS)
    if(!gl_FrontFacing) N = -N;
  #endif
  vec3 alb = vC; float glow = vF.x * uNight, metal = vF.z, rough = vF.w, ao = 1., trans = 0., alpha = 1., glint = 0., coat = 0., foam = 0.; vec3 emit = vec3(0.);

  #ifdef LEAF
    vec4 t = texture2D(map, vUv); alpha = t.a * (1. + dist*.012);
    alpha = (alpha - .5) / max(fwidth(alpha), .001) + .5; if(alpha < uCut) discard;
    alb *= t.rgb; trans = .85 * step(vUv.x, .74); rough = .5; metal = 0.;
    ao = .45 + .55 * vF.x; glow = 0.; float snowed = smoothstep(.85, 1., uSnow);
    if(vUv.x > .74){ // bark: long ridges, moss low on the damp side
      float ridge = textureLod(uNoise, vec2((P.x + P.z)*.85, P.y*.10), 1.).b; alb *= .42 + 1.25*ridge; alb = mix(alb, vec3(.10,.135,.045), smoothstep(1.7, .1, vH)*smoothstep(.2, .7, N.x*.5 + .5)*.55*(1.-snowed)); rough = .95; ao = .55 + .45*ridge;
    } else { float hue = nz(vec2(P.x + P.y*.7, P.z - P.y*.5)*.085).g; alb *= mix(vec3(.74,.86,.80), vec3(1.26,1.12,.82), smoothstep(.3, .7, hue)); alb = mix(alb, vec3(.72,.78,.86), snowed*smoothstep(.15, .75, N.y + (hue-.5)*.9)); }
  #endif

  #ifdef SIGN
    alb *= texture2D(map, vUv).rgb;
  #endif

  #ifdef GRASS
  {
    float pr = length(vUv); if(pr * (1.12 - .42*abs(cos(2.*atan(vUv.y, vUv.x + 1e-4)))) > .8) discard; // four-petalled heads
    trans = .9; metal = 0.; glow = 0.; ao = smoothstep(-.1, .75, vF.y) * (1. - .35*smoothstep(.3,0.,pr)*step(.001,pr));
    alb *= .75 + .5 * nz(P.xz * .013).r;
    if(pr < .001){ float tip = smoothstep(.05, .8, vF.y), dry = smoothstep(.46, .66, nz(P.xz*.047).g); alb *= mix(vec3(.55,.62,.5), vec3(1.22,1.16,.92), tip); alb = mix(alb, vec3(.34,.25,.10)*(.6+.8*tip), dry*tip*.6); } // dark at the root, bleached at the tip
    rough = .5;
  }
  #endif

  #ifdef PLASTER // walls, mud, stone, brick: stains run down, corners hold dirt
  {
    vec2 q = abs(N.x) > .7 ? P.zy : abs(N.z) > .7 ? P.xy : P.xz;
    vec4 a = nz(q*.03), b = nz(q*vec2(.21,.05)), c = nz(q*.47);
    float st = a.r*.45 + b.g*.35 + c.a*.2;
    float age = smoothstep(.36, .72, rough); alb *= mix(1., mix(.55, 1.12, smoothstep(.28, .66, st)), .18 + .82*age); ao *= mix(.55, 1., smoothstep(0., 2.2, vH)); // marble and tile stay clean, mud and brick do not
    float fis = smoothstep(.03, 0., abs(a.b - .42)) * smoothstep(.4, .6, b.r), grit = nz(q*.19).a;
    fis *= age; grit = mix(.5, grit, age); alb *= (1. - .55*fis*exp(-dist*.02)) * mix(1., .72 + .56*grit, exp(-dist*.04)); // hairline cracks and grit
    float damp = smoothstep(.45, .62, a.g*.6 + c.r*.4), snowed = smoothstep(.85, 1., uSnow);
    alb = mix(alb, vec3(.13,.15,.055)*(.6+.8*c.r), damp*(smoothstep(1.3, 0., vH)*.5 + smoothstep(.45, .9, N.y)*.4)*uMoss*(1.-snowed)); // moss and lichen where water sits
    N = bump(P, N, (c.a*.02 + a.g*.05 + grit*.012 - fis*.02)*age, .8 * exp(-dist*.02));
    alb = mix(alb, vec3(.76,.82,.9), snowed*smoothstep(.34, .72, N.y + (c.r-.5)*.6));
  }
  #endif

  #ifdef FACADE
  {
    vec4 t = texture2D(map, vUv); vec4 a = nz(P.xz*.02 + P.y*.03), b = nz(vec2(dot(P.xz, vec2(.13,.12)), P.y*.07)), g = nz(vec2(dot(P.xz, vec2(.37,.35)), P.y*.31));
    alb *= t.rgb * mix(.72, 1.12, smoothstep(.28, .7, a.r*.45 + b.g*.4 + g.r*.15)); alb = mix(alb, alb*vec3(.62,.56,.50), smoothstep(.58,.72, g.b*.5 + b.r*.5)*.6); ao *= mix(.5, 1., smoothstep(0., 3., vH));
    float win = smoothstep(.55, .75, 1. - t.a); rough = mix(.85, .12, win * step(alb.g, .08));
    float on = step(.42, nz(floor(vUv*vec2(24., 12.))*.137 + floor(P.xz*.12)*.071).a);
    emit += win * on * uNight * mix(vec3(3.4,1.75,.62), vec3(1.9,2.2,2.6), step(.62, nz(floor(P.xz*.12)*.19).g)) * (.35 + .65*t.g);
    float upright = step(abs(N.y), .5), plain = smoothstep(.30, .48, min(t.r, min(t.g, t.b))) * upright * (1. - step(.75, vUv.x)*step(vUv.y, .5)), peel = nz(vec2(dot(P.xz, vec2(.071,.069)), P.y*.083)).g*.62 + nz(vec2(dot(P.xz, vec2(.23,.21)), P.y*.29)).r*.38;
    peel += .10*smoothstep(3.2, .4, vH) - .16*smoothstep(7., 16., vH); float gone = smoothstep(.605, .615, peel)*plain, lip = smoothstep(.035, 0., abs(peel - .607))*plain;
    float id, br = brickwork(abs(N.x) > abs(N.z) ? P.zy : P.xy, id); vec3 bk = mix(vec3(.30,.26,.21), mix(vec3(.30,.105,.055), vec3(.42,.19,.10), id), br) * (.6 + .6*g.g);
    alb = mix(alb, bk, gone); alb *= 1. - .45*lip*(1.-gone)*exp(-dist*.02); rough = mix(rough, .92, gone); // plaster drops off and shows the brick behind it
    N = bump(P, N, dot(t.rgb, vec3(.4)) + (br*.25 - 1.)*gone*.7, .05 * exp(-dist*.03));
    alb = mix(alb, vec3(.76,.82,.9), smoothstep(.85, 1., uSnow)*smoothstep(.38, .62, N.y + (g.r-.5)*.5));
  }
  #endif

  #ifdef PAINTED // enamel over steel, with embossed steel and brass where the painter left metal
  {
    vec2 q = abs(vP.x) > 1.18 ? vP.zy : vP.xy;
    #ifdef TEX
      vec3 t = texture2D(map, vUv).rgb; vec3 tx = texture2D(map, vUv + dFdx(vUv)*1.2).rgb, ty = texture2D(map, vUv + dFdy(vUv)*1.2).rgb;
    #else
      vec3 t = vC, tx = vC, ty = vC;
    #endif
    float steel = smoothstep(.34, .6, min(t.r, min(t.g, t.b)));
    float brass = smoothstep(.72, .92, t.r) * smoothstep(.34, .5, t.g) * smoothstep(.2, .05, t.b);
    float fine = nz(q*2.7).a, broad = nz(q*.17).r, streak = nz(vec2(q.x*1.3, q.y*.09)).g;
    vec3 paint = t * mix(vec3(.62), vec3(.9), fine) * (.8 + .3*nz(q*.6).b);
    paint = mix(paint, vec3(.60,.61,.60), steel * .92); paint = mix(paint, vec3(.74,.50,.17), brass * .85);
    float pm = max(steel*.95, brass*.9), pr = mix(.34 + .2*fine, .26 + .16*fine, max(steel, brass));
    float dusty = smoothstep(1.9, .7, vP.y + broad*.9) * .75 + smoothstep(.56,.74, streak*.6 + broad*.4) * .32;
    paint = mix(paint, vec3(.30,.235,.17), dusty*.62); pm *= 1. - dusty*.8; pr = mix(pr, .85, dusty);
    float scratch = smoothstep(.735, .76, nz(q*vec2(.5, 3.7)).a * .7 + broad*.3); paint = mix(paint, vec3(.12,.09,.07), scratch*.7); pm *= 1.-scratch;
    float br; vec3 raw = bareSteel(q, br);
    float edge = nz(q*vec2(.16,.5)).r*.17 + nz(q*vec2(.7,2.3)).g*.07 + (3.9 - vP.z)/8.2*.76; float lim = uPaint*1.03 + .09*smoothstep(0., .05, uPaint) - .03; // life by life the paint creeps from tailgate to crown
    float on = smoothstep(lim + .012, lim, edge) * step(.001, uPaint);
    float wet = smoothstep(.07, 0., abs(edge - lim)) * step(.001, uPaint) * step(uPaint, .999);
    #ifdef TAIL
      float slot = 0., ring = 0.;
      for(int i = 0; i < 8; i++){
        vec2 d = (vUv - uSlots[i].xy) / uSlots[i].zw; float m = max(abs(d.x), abs(d.y));
        float inside = step(m, 1.1), r = length(d)*.74 + nz(vUv*2.1 + float(i)*.13).g*.3, v = uReveal[i]*1.5;
        slot += inside * smoothstep(v, v - .02, r); ring += inside * smoothstep(.09, 0., abs(r-v)) * step(.001, uReveal[i]) * step(uReveal[i], .999);
        float chalk = smoothstep(.022, .008, abs(m - .97)) * smoothstep(.42, .56, nz(vUv*9.).a);
        raw = mix(raw, vec3(.42,.41,.37), inside * chalk * .7); on = mix(on, 0., inside);
      }
      on = max(on, clamp(slot, 0., 1.)); wet = max(wet, ring);
    #endif
    alb = mix(raw, paint, on); metal = mix(.35 * step(br, .6), pm, on); rough = mix(br, pr, on);
    coat = on * (1.-dusty*.85) * (1.-pm) * (1.-scratch); rough = mix(rough, .06, wet); emit += wet * vec3(.9,.5,.16) * .35;
    vec3 l = vec3(.5,.35,.15); float h0 = dot(t,l);
    vec3 dx = dFdx(P), dy = dFdy(P), aa = cross(dy, N), bb = cross(N, dx); float det = dot(dx, aa);
    N = normalize(abs(det)*N - sign(det)*((dot(tx,l)-h0)*aa + (dot(ty,l)-h0)*bb) * .013 * on);
    N = normalize(N + (vec3(nz(q*1.1).r, nz(q*1.1+.3).g, nz(q*1.1+.6).r) - .5) * .05);
    ao *= mix(.62, 1., smoothstep(.5, 1.5, vP.y));
  }
  #endif

  #ifdef GROUND
  {
    vec4 a = nz(P.xz*.011), b = nz(P.xz*.083), c = nz(P.xz*.61);
    float slope = 1. - N.y, lush = smoothstep(-.02, .2, 1. - vC.r/max(vC.g, .01)), tuft = nz(P.xz*vec2(1.7,1.3)).a*.6 + nz(P.xz*.37).b*.4;
    alb *= 1. + lush*(tuft-.42)*1.5*exp(-dist*.010)*smoothstep(1., 14., dist);
    alb *= .55 + .62*a.r + .35*(b.g-.5) + .5*(c.a-.5)*exp(-dist*.02);
    float rk = smoothstep(.16, .34, slope + (b.r-.5)*.24);
    vec3 rock = uRock * (.45 + .8*nz(vec2(P.x*.02+P.z*.017, P.y*.09)).b + .5*(c.g-.5)*exp(-dist*.014));
    vec4 st = nz(vec2(dot(P.xz, vec2(.047,.051)), P.y*.21)), fc = nz(vec2(dot(P.xz, vec2(.16,.15)), P.y*.13)); rock *= (.55 + .75*st.g) * (.62 + .62*fc.b); // strata, then the broken faces between them
    alb = mix(alb, rock, rk); float near = exp(-dist*.035), sand = smoothstep(.14, .30, vC.r - vC.b)*(1.-rk)*(1.-lush), grain = nz(P.xz*.2).a, stones = smoothstep(.60, .68, grain)*(1.-rk)*near;
    alb *= mix(1., .80 + .5*nz(P.xz*.33).a, near); alb = mix(alb, uRock*(.7 + .9*c.g), stones*.55*(1.-sand*.6)); // pebbles and clods near the wheels
    float rip = (.5 + .5*sin(dot(P.xz, vec2(4.6,2.1)) + a.r*46. + b.r*9.))*sand*exp(-dist*.022); alb *= 1. + (rip-.4)*.16*sand; // wind ripples in sand
    float sn = uSnow * smoothstep(.34,.12, slope + (b.g-.5)*.3) * smoothstep(.34, .5, a.g + P.y*mix(.02, .007, uSnow) - (1.-uSnow)*.95), drift = nz(vec2(P.x*.11 + P.z*.03, P.z*.021)).b;
    alb = mix(alb, mix(vec3(.62,.72,.88), vec3(.84,.87,.91), smoothstep(.1, .7, drift*.6 + b.r*.4)), sn); stones *= 1.-sn;
    glint = sn * smoothstep(.70, .76, nz(P.xz*.61 + V.xz*.35).a) * exp(-dist*.05); // ice crystals catching the sun one by one
    ao *= 1. - .35*rk*(1.-fc.b); N = bump(P, N, a.b*1.1 + b.r*.36 + c.a*.018*near + rip*.05 + stones*.03 + drift*.22*sn + (st.g*.5 + fc.b*.7)*rk, .75*exp(-dist*.011)); rough = mix(.93, .62, sn); metal = 0.;
  }
  #endif

  #ifdef PEAKS
  {
    vec2 q = P.xz - cameraPosition.xz; vec4 a = nz(q*.0016), b = nz(q*.0071 + P.y*.002), c = nz(q*.029); float slope = 1. - N.y + (b.g-.5)*.22;
    vec2 e = vec2(9., 0.); // relief from real differences: screen derivatives break into blocks this far away
    #define RELIEF(p) (nz((p)*.0016).b*30. + nz((p)*.0071).b*15. + nz((p)*.023).b*4.5)
    float r0 = RELIEF(q); N = normalize(N - vec3(RELIEF(q+e.xy)-r0, 0., RELIEF(q+e.yx)-r0)/e.x*.85);
    alb = mix(uRock*.55, uRock*1.15, b.r) * (.7 + .5*c.a);
    float line = mix(150., 20., uSnow) + (a.r-.5)*110. + (b.g-.5)*60.;
    alb = mix(alb, vec3(.80,.85,.93), smoothstep(line-14., line+22., P.y) * smoothstep(.72,.42, slope)); rough = .95; metal = 0.;
  }
  #endif

  #ifdef ROAD
  {
    float x = vUv.x, ax = abs(x), s = vUv.y; vec4 a = nz(P.xz*.021), b = nz(P.xz*.17), c = nz(P.xz*1.3);
    float tracks = exp(-pow((ax-1.55)*1.6,2.)) + exp(-pow((ax-3.35)*1.6,2.));
    alb = vec3(.070,.067,.066) * (.62 + .55*a.r + .75*(c.a-.35)*exp(-dist*.05) + .25) * (1. - .22*tracks);
    float patchy = smoothstep(.60,.63, nz(P.xz*vec2(.013,.009)+.4).g); alb *= 1. - .42*patchy;
    float crack = smoothstep(.011, 0., abs(nz(P.xz*.11).r-.5)) * smoothstep(.52,.64, a.g); alb *= 1. - .6*crack*exp(-dist*.05);
    float chip = nz(P.xz*.45).a, close = exp(-dist*.055); alb *= mix(1., .55 + .95*chip, close*.8); // stones in the tar
    float tar = smoothstep(.016, .006, abs(nz(P.xz*.037 + .21).g - .52)) * smoothstep(.45, .6, a.b + .25); alb = mix(alb, vec3(.018), tar*.75*exp(-dist*.02)); // sealed seams
    float oil = exp(-pow((ax-2.45)*1.7, 2.)) * smoothstep(.40, .66, nz(vec2(x*.09, s*.013)).r*.6 + c.g*.4); alb *= 1. - .5*oil; // what every engine before you dripped
    rough = .74 - .16*tracks - .1*patchy - .34*tar - .22*oil;
    float worn = smoothstep(.36,.52, c.g*.5 + b.g*.5 + .06);
    float edgeL = smoothstep(.10,.06, abs(ax-4.75)) * (x > 0. ? vF.y : vF.x);
    float dash = smoothstep(.085,.05, ax) * step(fract(s/9.), .42) * min(vF.x, vF.y);
    float line = max(edgeL, dash) * worn; alb = mix(alb, vec3(.62,.60,.54), line*.85);
    float pud = uWet * smoothstep(.56,.64, a.r*.65 + b.b*.35); rough = mix(rough, .04, pud); alb *= 1. - .5*max(pud, uWet*.6); rough = mix(rough, .3, uWet*.5*(1.-pud));
    float dirt = smoothstep(4.95, 5.9, ax + (b.g-.5)*1.1 + (c.a-.5)*.5); alb = mix(alb, mix(vC, vec3(.74,.79,.87), smoothstep(.85, 1., uSnow)*.9)*(.7+.5*c.a), dirt); rough = mix(rough, .95, dirt);
    N = bump(P, N, (c.a*.010 + chip*.006*close - crack*.004 + tar*.003) * (1.-pud) + dirt*.05, exp(-dist*.045)); metal = 0.; glow = 0.;
    emit += line * vec3(1.,.93,.8) * .0;
  }
  #endif

  #ifdef WATER
  {
    vec2 w1 = nz(P.xz*.021 + uTime*vec2(.006,.011)).rg - .5, w2 = nz(P.xz*.085 - uTime*vec2(.017,.009)).ga - .5, w3 = nz(P.xz*.33 + uTime*vec2(.03,.02)).rg - .5;
    float k = exp(-dist*.006); N = normalize(vec3((w1*.32 + w2*.30*k + w3*.22*k*k).x, 1., (w1*.32 + w2*.30*k + w3*.22*k*k).y));
    rough = mix(.16, .07, k); metal = 0.; foam = smoothstep(.60, .74, nz(P.xz*vec2(.031,.012) + uTime*.004).g*.55 + nz(P.xz*.23 - uTime*.01).b*.5)*k; alb = mix(vC*(.28 + .2*nz(P.xz*.006).r), vec3(.7,.76,.78), foam*.5); glint = smoothstep(.72, .78, nz(P.xz*.19 + w3*.4 + uTime*.02).a) * pow(max(dot(reflect(-V, vec3(0.,1.,0.)), uKeyDir), 0.), 10.) * k * 3.;
  }
  #endif

  // contact shadow under the truck, so it sits on the road with real weight
  #if defined(ROAD) || defined(GROUND)
    vec2 dv = P.xz - uTruck.xz; vec2 lo = abs(vec2(dv.x*uHeading.y + dv.y*uHeading.x, dv.y*uHeading.y - dv.x*uHeading.x)) - vec2(1.0, 3.7);
    ao *= 1. - .86*exp(-3.2*length(max(lo, 0.)))*step(-1., P.y - uTruck.y + 2.);
  #endif

  #ifdef PEAKS
    float sh = cloudShade(P*.35);
  #else
    vec3 nx = dFdx(N), ny = dFdy(N); rough = sqrt(min(1., rough*rough + min(.18, .5*(dot(nx,nx) + dot(ny,ny))))); // wider highlights where the surface is busier than a pixel, so nothing sparkles
    float sh = shadow(dist) * cloudShade(P);
  #endif
  float nl = dot(N, uKeyDir), d = max(nl, 0.), nv = clamp(dot(N, V), .02, 1.);
  vec3 H = normalize(uKeyDir + V), F0 = mix(vec3(.04), alb, metal), dif = alb * (1. - metal);
  float vis = .25 / mix(d*nv*2. + .02, max(d, nv), .6);
  vec3 F = F0 + (1.-F0) * pow(1. - max(dot(uKeyDir, H), 0.), 5.);
  vec3 c = (dif * .3183 + min(D(max(dot(N,H),0.), max(rough,.05)) * vis, 40.) * F * (1.-trans*.8)) * d * uKey * sh;
  if(trans > 0.) c += dif * vec3(1.05,1.1,.55) * .3183 * uKey * trans * (.28*max(-nl*.6+.4, 0.) + 1.35*pow(max(dot(-V, uKeyDir), 0.), 5.)) * mix(.3, 1., sh);
  vec3 amb = mix(uBounce, mix(uHor, uTop, .55) * .95 + uMid * .25, N.y*.5+.5);
  c += dif * amb * ao;
  // reflections
  vec3 R = reflect(-V, N); vec4 r4 = rough * vec4(-1,-.0275,-.572,.022) + vec4(1,.0425,1.04,-.04);
  float a004 = min(r4.x*r4.x, exp2(-9.28*nv))*r4.x + r4.y; vec2 ab = vec2(-1.04,1.04)*a004 + r4.zw;
  vec3 spec = (F0*ab.x + ab.y) * (1.-trans*.7);
  c += mirror(R, rough) * spec * ao * mix(1., .35, rough); c += uKey * glint * sh * 1.6;
  #ifdef PAINTED // a coat of clear lacquer over the enamel
    c = c*(1.-coat*.06) + coat * (.04 + .96*pow(1.-nv, 5.)) * (mirror(R, .02) * .9 * ao + min(D(max(dot(N,H),0.), .16)*.12, 24.) * d * uKey * sh);
  #endif
  #ifdef WATER
    float fres = .03 + .97*pow(1.-nv, 5.); c = mix(alb*amb*1.6 + alb*uKey*.12, mirror(normalize(vec3(R.x, abs(R.y)+.01, R.z)), .06), fres) + min(D(max(dot(N,H),0.), rough)*.1, 30.)*uKey*fres*2. + uKey*(glint + foam*.10)*sh;
  #endif
  // headlights
  if(uNight > .01){
    vec3 h = P - uHead; float hd = length(h); h /= hd; float co = dot(h, uHeadDir);
    float beam = (smoothstep(.80,.985,co)*.45 + smoothstep(.955,.998,co)*1.5) * smoothstep(1.5, 5., hd) / (1. + hd*hd*.0035);
    vec3 lc = vec3(1.,.80,.52) * 3.4 * beam * uNight * uBeam;
    c += lc * (dif * (.25 + .75*max(dot(N,-h),0.)) + spec * D(max(dot(N, normalize(V-h)),0.), max(rough,.25)) * .25);
    #ifdef SIGN
      c += alb * lc * 2.6; // retroreflective sheeting throws the beam straight back
    #endif
  }
  #ifdef PAINTED // every small thing you stopped for now lights the painting
    vec2 fe = min(vUv, 1.-vUv); c += dif * vec3(1.,.70,.40) * uLit * uNight * (.55 + 1.3*exp(-min(fe.x, fe.y)*8.));
  #endif
  #ifdef FACADE
    c += alb * glow * 5.5 + emit;
  #else
    c += vC * glow * 5.5 + emit;
  #endif
  float f = 1. - exp(-pow(dist / uFog, 1.45));
  #ifdef PEAKS
    f = mix(.90, .52, smoothstep(0., 260., P.y));
  #endif
  #ifdef GROUND // the land dissolves before it ends, and mist lies in the valleys
    float low = smoothstep(-12., -58., P.y) * smoothstep(50., 190., dist); f = max(f, max(smoothstep(225., 322., dist), low * (.25 + .85*smoothstep(.3, .7, nz(P.xz*.0045 + uTime*vec2(.0016,.0009)).r))));
  #endif
  #ifndef PEAKS
    vec3 air = mix(haze(-V), skyBase(-V), smoothstep(150., 330., dist) * smoothstep(.45, .12, uPeak)); // far things melt into the sky behind them
  #else
    vec3 air = haze(-V);
  #endif
  c = mix(c, air, f * (1. - .35*clamp(glow + dot(emit, vec3(.2)), 0., 1.)));
  gl_FragColor = vec4(c, alpha);
}`;

type Opt = { map?: THREE.Texture; side?: THREE.Side };
export function mat(flags = '', o: Opt = {}) {
  const defines: Record<string, string> = {};
  for (const f of flags.split(' ')) if (f) defines[f] = '';
  if (o.map) defines.TEX = '';
  const leafy = 'LEAF' in defines;
  return new THREE.ShaderMaterial({
    defines, side: o.side ?? THREE.FrontSide, lights: true, alphaToCoverage: leafy,
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.lights), ...U, ...(o.map ? { map: { value: o.map } } : {}) },
    vertexShader: COMMON + VERT, fragmentShader: COMMON + FRAG,
  });
}

/* ---------- sky ---------- */

export function skyMesh() {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1800, 32, 20), new THREE.ShaderMaterial({
    uniforms: U, side: THREE.BackSide, depthWrite: false,
    vertexShader: `varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
    fragmentShader: COMMON + /* glsl */ `
    varying vec3 vD;
    float hs(vec3 p){ p = fract(p*.1031); p += dot(p, p.zyx+31.32); return fract((p.x+p.y)*p.z); }
    float cloud(vec2 p){ vec2 w = nz(p*.31 + uTime*.0004).rg - .5; p += w*.55; return nz(p*.13).r*.50 + nz(p*.33 + uTime*.0011).g*.27 + nz(p*.9).r*.15 + nz(p*2.3).a*.08; }
    void main(){
      vec3 d = normalize(vD); vec3 c = skyBase(d); float up = smoothstep(-.1,.02,uSunDir.y);
      float a = acos(clamp(dot(d, uSunDir), -1., 1.)), veil = 0.;
      vec3 stars = vec3(0.);
      if(uNight > .02 && d.y > -.02){
        for(int i=0;i<2;i++){ float k = i==0 ? 170. : 390.; vec3 q = d*k, id = floor(q); float h = hs(id + float(i)*7.);
          float s = step(i==0 ? .991 : .982, h) * smoothstep(.5,.0,length(fract(q)-.5)); s *= s * (.7+.3*sin(uTime*(2.+h*9.)+h*400.));
          stars += s * mix(vec3(1.,.82,.66), vec3(.72,.84,1.), fract(h*91.)) * (i==0 ? 2.6 : .8); }
        vec3 ax = normalize(vec3(.72,.40,.56)); float b = dot(d, ax); vec2 mw = vec2(atan(d.y, dot(d, normalize(cross(ax, vec3(0,1,0)))))*.35, b*.8);
        float core = exp(-b*b*16.), n = nz(mw*1.7).r*.55 + nz(mw*5.).g*.45, rift = smoothstep(.52,.62, nz(mw*2.6+.3).r*.6 + nz(mw*7.).g*.4)*exp(-b*b*90.);
        stars += core * pow(n,2.4) * vec3(.20,.19,.27) * 1.5 * (1.-rift*.85); stars *= smoothstep(-.01,.22,d.y);
        vec3 md = normalize(vec3(-.40,.33,-.86)); float mr = .021; vec3 o = d - md*dot(d,md); float r = length(o)/mr;
        if(r < 1. && dot(d,md) > 0.){ vec3 rx = normalize(cross(vec3(0,1,0), md)), uy = cross(md, rx); vec3 nn = vec3(dot(o,rx)/mr, dot(o,uy)/mr, sqrt(1.-r*r));
          float lit = smoothstep(-.02,.25,dot(nn, normalize(vec3(.86,-.35,-.36)))); stars = vec3(1.,.95,.84)*(lit*3.4*(.7+.5*nz(nn.xy*.21).r) + .025); }
        else stars += vec3(.55,.62,.8)*exp(-length(d-md)*16.)*.10;
      }
      if(d.y > .0){
        vec2 p = d.xz/(d.y+.09); float lo = mix(.60,.40,uCloud), dn = smoothstep(lo, lo+.24, cloud(p));
        vec2 toSun = normalize(uKeyDir.xz+.001)*.38; float dl = smoothstep(lo, lo+.24, cloud(p + toSun));
        float fade = smoothstep(.0,.13,d.y); veil = dn*fade;
        float m = max(dot(d,uSunDir),0.);
        vec3 lit = uKey*.30 + uSun*up*(.10+.5*pow(m,8.)), dark = mix(uHor,uTop,.45)*.62 + uBounce*.12;
        vec3 cc = mix(lit, dark, clamp(dl*.75 + dn*.18, 0., 1.)); cc += uSun*up*pow(m,10.)*.9*(1.-dn)*dn*4.*.35;
        c = mix(c, mix(cc, c, .25*(1.-fade)), veil*.88);
      }
      c += stars*uNight*(1.-veil);
      c += uSun*up*(smoothstep(.0135,.0115,a)*26. + exp(-a*26.)*.7)*(1.-veil*.85);
      c = mix(c, haze(d), smoothstep(.0,-.05,d.y));
      gl_FragColor = vec4(c, 1.);
    }`,
  }));
  m.renderOrder = 9; m.frustumCulled = false; // last of the opaque things, so hidden sky is never shaded
  return m;
}

/* ---------- additive points: bulbs, lanterns, the valley of other lives ---------- */

export const PX = num(800);
export function glows(n: number) {
  const g = new THREE.BufferGeometry();
  const pos = new THREE.BufferAttribute(new Float32Array(n * 3), 3), tint = new THREE.BufferAttribute(new Float32Array(n * 3), 3), size = new THREE.BufferAttribute(new Float32Array(n), 1);
  g.setAttribute('position', pos); g.setAttribute('tint', tint); g.setAttribute('size', size);
  const mesh = new THREE.Points(g, new THREE.ShaderMaterial({
    uniforms: { ...U, uPx: PX }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform float uPx; attribute vec3 tint; attribute float size; varying vec3 vC;
      void main(){ vC = tint; vec4 v = modelViewMatrix*vec4(position,1.); gl_Position = projectionMatrix*v; float s = size*uPx/max(-v.z,.1); vC *= min(1., s*s*.25+.15); gl_PointSize = clamp(s, 2., uPx*.3); }`,
    fragmentShader: `varying vec3 vC; void main(){ float d = length(gl_PointCoord-.5)*2.; if(d>1.) discard; float a = 1.-d; gl_FragColor = vec4(vC*(a*a*a*.35 + smoothstep(.26,.10,d)*5.), 1.); }`,
  }));
  mesh.frustumCulled = false; mesh.renderOrder = 12;
  return { mesh, pos, tint, size };
}

/* ---------- film pipeline: HDR, bloom, sun shafts, grade, grain ---------- */

const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
quad.frustumCulled = false;
const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const pass = (uniforms: Record<string, THREE.IUniform>, fragmentShader: string, extra: object = {}) =>
  new THREE.ShaderMaterial({ uniforms, depthTest: false, depthWrite: false, vertexShader: `varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }`, fragmentShader: 'varying vec2 v;\n' + fragmentShader, ...extra });

export function film(renderer: THREE.WebGLRenderer, samples: number) {
  const draw = (m: THREE.Material, to: THREE.WebGLRenderTarget | null) => { quad.material = m; renderer.setRenderTarget(to); renderer.render(quad, flat); };

  // tiling fbm noise, baked once on the GPU: r,g smooth, b ridged, a fine grit
  const noise = new THREE.WebGLRenderTarget(512, 512, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, depthBuffer: false });
  noise.texture.anisotropy = 4;
  draw(pass({}, /* glsl */ `
    float h(vec2 p, float s){ vec3 q = fract(vec3(p.xyx)*.1031 + s*.071); q += dot(q, q.yzx+33.33); return fract((q.x+q.y)*q.z); }
    float n(vec2 p, float w, float s){ vec2 i = floor(p), f = fract(p); f = f*f*f*(f*(f*6.-15.)+10.); 
      return mix(mix(h(mod(i,w),s), h(mod(i+vec2(1,0),w),s), f.x), mix(h(mod(i+vec2(0,1),w),s), h(mod(i+vec2(1,1),w),s), f.x), f.y); }
    void main(){ vec4 o = vec4(0.); float a = .5, w = 5., r = .5;
      for(int i=0;i<7;i++){ o.r += a*n(v*w,w,1.); o.g += a*n(v*w,w,9.); float q = 1.-abs(2.*n(v*w,w,5.)-1.); o.b += a*q*q*(i==0?1.:clamp(r*1.6,0.,1.)); r = q; a *= .5; w *= 2.; }
      o.a = n(v*96.,96.,3.)*.35 + n(v*192.,192.,4.)*.35 + n(v*256.,256.,6.)*.3;
      gl_FragColor = vec4((o.rg-.5)*1.5+.5, o.b, o.a); }`), noise);
  U.uNoise.value = noise.texture;

  const thin = <T extends THREE.WebGLRenderTarget>(t: T) => { t.texture.format = THREE.RGBFormat; t.texture.internalFormat = 'R11F_G11F_B10F'; return t; }; // half the memory traffic of RGBA16F
  const opt = { type: THREE.HalfFloatType, depthBuffer: false };
  const scene = thin(new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples }));
  const mips = [0, 1, 2, 3].map(() => thin(new THREE.WebGLRenderTarget(4, 4, opt)));
  const rays = thin(new THREE.WebGLRenderTarget(4, 4, opt));
  const src = { value: null as THREE.Texture | null }, texel = { value: new THREE.Vector2() }, first = num(1), sunAt = { value: new THREE.Vector3() };
  const down = pass({ src, texel, first }, /* glsl */ `uniform sampler2D src; uniform vec2 texel; uniform float first;
    vec3 s(float x, float y){ vec3 c = min(texture2D(src, v+texel*vec2(x,y)).rgb, vec3(24.)); if(first>.5){ float l = max(c.r,max(c.g,c.b)); c *= smoothstep(.85, 2.6, l) / (1.+l*.06); } return c; }
    void main(){ gl_FragColor = vec4((s(-1.,-1.)+s(1.,-1.)+s(-1.,1.)+s(1.,1.))*.25, 1.); }`);
  const up = pass({ src, texel }, `uniform sampler2D src; uniform vec2 texel; void main(){ vec3 c = vec3(0.);
    for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) c += texture2D(src, v+texel*vec2(x,y)).rgb * (x==0?2.:1.)*(y==0?2.:1.); gl_FragColor = vec4(c/16.*.82, 1.); }`, { blending: THREE.AdditiveBlending, transparent: true });
  const shafts = pass({ src, sunAt }, `uniform sampler2D src; uniform vec3 sunAt; void main(){ vec2 d = (sunAt.xy - v)/14.*.92, p = v; vec3 c = vec3(0.); float w = 1.;
    p += d*fract(52.98*fract(dot(gl_FragCoord.xy, vec2(.0671,.00584)))); for(int i=0;i<14;i++){ c += texture2D(src, p).rgb*w; p += d; w *= .91; } gl_FragColor = vec4(c/14.*sunAt.z, 1.); }`);
  const look = { hdr: { value: scene.texture }, bloom: { value: mips[0].texture }, rays: { value: rays.texture }, exposure: num(1), fade: num(0), bars: num(0), aspect: num(1), edge: { value: new THREE.Vector3() }, uTime: U.uTime, night: U.uNight };
  const grade = pass(look, /* glsl */ `uniform sampler2D hdr, bloom, rays; uniform float exposure, fade, bars, aspect, uTime, night; uniform vec3 edge;
    vec3 T(vec2 p){ vec3 c = texture2D(hdr, p).rgb*exposure; return c/(1.+max(c.r,max(c.g,c.b))); } float L(vec3 c){ return dot(c, vec3(.3,.59,.11)); }
    vec3 smoothed(vec2 p){ // edges get FXAA, flat areas get sharpened instead, for GPUs where multisampling costs half the frame
      vec2 e = edge.xy; vec3 ca = T(p+vec2(-e.x,e.y)), cb = T(p+e), cc = T(p-e), cd = T(p+vec2(e.x,-e.y)), cm = T(p); float a = L(ca), b = L(cb), c = L(cc), d = L(cd), m = L(cm), lo = min(m,min(min(a,b),min(c,d))), hi = max(m,max(max(a,b),max(c,d)));
      vec2 r = vec2((c+d)-(a+b), (a+c)-(b+d)); r = clamp(r/(min(abs(r.x),abs(r.y)) + max((a+b+c+d)*.03125, .0078)), -8., 8.)*e;
      vec3 A = .5*(T(p-r*.1667)+T(p+r*.1667)), B = A*.5 + .25*(T(p-r*.5)+T(p+r*.5)); float l = L(B); vec3 o = l < lo || l > hi ? A : B;
      vec3 crisp = clamp(cm + (cm*4.-ca-cb-cc-cd)*.17, 0., .985); o = mix(crisp, o, smoothstep(.05, .13, (hi-lo)/max(hi, .12))); return o/(1.-max(o.r,max(o.g,o.b)))/exposure; }
    vec3 aces(vec3 x){ x = mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*x; x = (x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081); return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*x, 0., 1.); }
    void main(){
      vec2 e = v-.5; float r2 = dot(e*vec2(min(aspect,1.4),1.), e*vec2(min(aspect,1.4),1.));
      vec3 c = vec3(texture2D(hdr, v+e*r2*.004).r, texture2D(hdr, v).g, texture2D(hdr, v-e*r2*.004).b);
      if(edge.z > .5){ vec3 s = smoothed(v), m = texture2D(hdr, v).rgb; c = s + (c-m)*smoothstep(.12,.4,r2); }
      vec3 bl = texture2D(bloom, v).rgb; c += bl*.085 + bl.r*vec3(.022,.005,.001) + texture2D(rays, v).rgb*.34; // bloom, then halation: red light leaking back through the film
      c *= exposure*1.25*(1.-r2*.62); c = aces(c);
      float l = dot(c, vec3(.2126,.7152,.0722)); c = mix(vec3(l), c, 1.10); c += (vec3(.004,.010,.022)*(1.-l) + vec3(.014,.006,-.010)*l);
      c = pow(max(c,0.), vec3(1./2.2)); c += (fract(52.9829*fract(dot(gl_FragCoord.xy + fract(uTime)*61., vec2(.06711,.00584))))-.5)*(.030 + .012*night);
      c *= 1.-fade; c *= step(bars, v.y)*step(v.y, 1.-bars); gl_FragColor = vec4(c, 1.); }`);
  const proj = new THREE.Vector3();
  return {
    look,
    size(w: number, h: number) {
      scene.setSize(w, h); look.aspect.value = w / h; look.edge.value.set(0.75 / w, 0.75 / h, look.edge.value.z);
      mips.forEach((m, i) => m.setSize(Math.max(2, w >> (i + 2)), Math.max(2, h >> (i + 2)))); rays.setSize(Math.max(2, w >> 3), Math.max(2, h >> 3));
    },
    get msaa() { return scene.samples > 0; },
    /** Trade multisampling for the edge filter. */
    light() { scene.samples = 0; scene.dispose(); look.edge.value.z = 1; U.uCut.value = 0.5; },
    /** Hand every shader to the driver at once, so it can compile them side by side while the page stays awake. */
    async compile(world: THREE.Scene, cam: THREE.PerspectiveCamera) {
      renderer.setRenderTarget(scene); const jobs = [renderer.compileAsync(world, cam)];
      for (const [m, to] of [[down, mips[0]], [up, mips[0]], [shafts, rays], [grade, null]] as const) { quad.material = m; renderer.setRenderTarget(to); jobs.push(renderer.compileAsync(quad, flat)); }
      await Promise.all(jobs);
    },
    render(world: THREE.Scene, cam: THREE.PerspectiveCamera) {
      renderer.setRenderTarget(scene); renderer.render(world, cam);
      const step = (from: THREE.WebGLRenderTarget) => { src.value = from.texture; texel.value.set(1 / from.width, 1 / from.height); };
      first.value = 1; mips.forEach((m, i) => { step(i ? mips[i - 1] : scene); draw(down, m); first.value = 0; });
      proj.copy(U.uSunDir.value).multiplyScalar(1000).add(cam.position).project(cam);
      const facing = U.uSunDir.value.dot(cam.getWorldDirection(new THREE.Vector3())), k = Math.max(0, Math.min(1, facing * 2 - 0.7)) * Math.max(0, Math.min(1, U.uSunDir.value.y * 14 + 0.4)) * Math.max(0, 1 - U.uSunDir.value.y * 1.6);
      sunAt.value.set(proj.x * 0.5 + 0.5, proj.y * 0.5 + 0.5, k); step(mips[0]); draw(shafts, rays);
      renderer.autoClear = false; for (let i = 2; i >= 0; i--) { step(mips[i + 1]); draw(up, mips[i]); } renderer.autoClear = true;
      draw(grade, null);
    },
  };
}
