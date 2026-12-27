import * as THREE from 'three';
import type { WeatherMode } from '../types/multiverse';

export const WEATHER_MODE_INDEX: Record<WeatherMode, number> = {
  dusk: 0,
  monsoon: 1,
  snow: 2,
  night: 3,
  golden: 4,
  blackout: 5,
};

export function getWeatherModeIndex(mode: WeatherMode): number {
  return WEATHER_MODE_INDEX[mode] ?? 0;
}

// ============================================================================
// Shared GLSL ES 1.00 Procedural Noise Library (WebGL1 & WebGL2 Compatible)
// ============================================================================

const GLSL_NOISE_COMMON = /* glsl */ `
float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

vec2 hash22(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy);
}

vec3 mod289v3(vec3 x) {
  return x - floor(x * (1.0 / 289.0)) * 289.0;
}

vec2 mod289v2(vec2 x) {
  return x - floor(x * (1.0 / 289.0)) * 289.0;
}

vec3 permutev3(vec3 x) {
  return mod289v3(((x * 34.0) + 1.0) * x);
}

float snoise(vec2 v) {
  const vec4 C = vec4(
    0.211324865405187,
    0.366025403784439,
    -0.577350269189626,
    0.024390243902439
  );
  vec2 i = floor(v + dot(v, C.yy));
  vec2 x0 = v - i + dot(i, C.xx);

  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;

  i = mod289v2(i);
  vec3 p = permutev3(
    permutev3(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0)
  );

  vec3 m = max(
    0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)),
    0.0
  );
  m = m * m;
  m = m * m;

  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;

  m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);

  vec3 g;
  g.x = a0.x * x0.x + h.x * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}

float fbm4(vec2 p) {
  float value = 0.0;
  float amp = 0.5;
  mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
  for (int i = 0; i < 4; i++) {
    value += amp * (snoise(p) * 0.5 + 0.5);
    p = rot * p * 2.04 + vec2(13.7, 7.3);
    amp *= 0.5;
  }
  return value;
}
`;

// ============================================================================
// 1. Chai Steam Wispy Volumetric Shader
// ============================================================================

export const CHAI_STEAM_VERTEX_SHADER = /* glsl */ `
precision highp float;

uniform float uTime;

varying vec2 vUv;

void main() {
  vUv = uv;
  vec3 pos = position;

  // Soft rising ribbon undulation stronger toward the dispersing top
  float lift = uv.y;
  float swayX = sin(uTime * 1.55 + lift * 4.8 + position.z * 3.0) * 0.045 * lift;
  float swayZ = cos(uTime * 1.15 + lift * 3.9 + position.x * 3.0) * 0.035 * lift;
  pos.x += swayX;
  pos.z += swayZ;

  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
}
`;

export const CHAI_STEAM_FRAGMENT_SHADER = /* glsl */ `
precision highp float;

uniform float uTime;
uniform float uOpacity;
uniform vec3 uColor;
uniform vec3 uRimColor;

varying vec2 vUv;

${GLSL_NOISE_COMMON}

void main() {
  vec2 uv = vUv;

  // Gentle upward plume widening + horizontal curl warp
  float curl = snoise(vec2(uv.x * 2.4, uv.y * 2.2 - uTime * 0.55)) * (0.12 + uv.y * 0.14);
  vec2 warpedUv = vec2(uv.x + curl, uv.y);

  // Two counter-drifting rising FBM mist layers
  float n1 = fbm4(vec2(warpedUv.x * 3.2, warpedUv.y * 2.6 - uTime * 0.42));
  float n2 = fbm4(vec2(warpedUv.x * 5.6 + 4.1, warpedUv.y * 4.4 - uTime * 0.68));
  float mist = smoothstep(0.30, 0.86, n1 * 0.65 + n2 * 0.45);

  // Crisp wispy silk tendrils
  float tendril = smoothstep(0.42, 0.92, snoise(vec2(warpedUv.x * 4.2 + n1 * 1.2, warpedUv.y * 3.1 - uTime * 0.52)) * 0.5 + 0.5);
  float density = mix(mist, tendril, 0.35);

  // Silky feathering on all edges so zero quad/cylinder borders are ever visible
  float centerDist = abs(uv.x - 0.5) * 2.0;
  float edgeWidth = mix(0.55, 0.96, uv.y);
  float horizMask = 1.0 - smoothstep(edgeWidth * 0.25, edgeWidth, centerDist);
  float bottomFade = smoothstep(0.0, 0.16, uv.y);
  float topFade = 1.0 - smoothstep(0.32, 1.0, uv.y);

  float alpha = density * horizMask * bottomFade * topFade * uOpacity;

  // Warm tabletop lamp amber glow near cup rim transitioning to airy cream steam
  vec3 steamCol = mix(uRimColor, uColor, smoothstep(0.05, 0.72, uv.y));
  steamCol += vec3(0.08, 0.05, 0.02) * tendril;

  if (alpha < 0.004) discard;
  gl_FragColor = vec4(steamCol, alpha);
}
`;

export function createChaiSteamMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: CHAI_STEAM_VERTEX_SHADER,
    fragmentShader: CHAI_STEAM_FRAGMENT_SHADER,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0.72 },
      uColor: { value: new THREE.Color('#fff2dc') },
      uRimColor: { value: new THREE.Color('#f5b469') },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
}

// ============================================================================
// 2. Quantum Multiverse Portal / Event-Horizon Tesseract Vortex Shader
// ============================================================================

export const QUANTUM_PORTAL_VERTEX_SHADER = /* glsl */ `
precision highp float;

uniform float uTime;
uniform float uBurst;
uniform float uAudioLevel;

varying vec2 vUv;
varying vec3 vNormalDir;
varying vec3 vViewDir;

void main() {
  vUv = uv;
  vec3 pos = position;

  vec2 centered = (uv - 0.5) * 2.0;
  float r = length(centered);

  // Subtle gravitational lensing undulation reacting to audio & transition bursts
  float ripple = sin(r * 11.0 - uTime * 3.6) * (0.018 + uAudioLevel * 0.025 + uBurst * 0.065);
  pos += normal * ripple * (1.0 - smoothstep(0.65, 1.0, r));

  vec4 worldPos = modelMatrix * vec4(pos, 1.0);
  vNormalDir = normalize(mat3(modelMatrix) * normal);
  vViewDir = normalize(cameraPosition - worldPos.xyz);

  gl_Position = projectionMatrix * viewMatrix * worldPos;
}
`;

export const QUANTUM_PORTAL_FRAGMENT_SHADER = /* glsl */ `
precision highp float;

uniform float uTime;
uniform vec3 uPrimaryColor;
uniform vec3 uSecondaryColor;
uniform float uIntensity;
uniform float uBurst;
uniform float uAudioLevel;

varying vec2 vUv;
varying vec3 vNormalDir;
varying vec3 vViewDir;

${GLSL_NOISE_COMMON}

float portalSpiralField(vec2 p, float t, float radialShift) {
  float r = length(p) + radialShift;
  float angle = atan(p.y, p.x + 0.0001);

  // Logarithmic gravitational spiral twist (using seamless cos/sin mapping: ZERO seam!)
  float twist = angle + 3.4 / (r + 0.16) - t * 1.45;
  vec2 spiralCoord = vec2(cos(twist), sin(twist)) * (1.4 + r * 3.2);

  float warp = fbm4(spiralCoord * 0.85 + vec2(t * 0.25, -t * 0.22));
  vec2 warped = spiralCoord + vec2(warp - 0.5, 0.5 - warp) * 1.6;
  float arms = fbm4(warped * 1.25 - vec2(t * 0.35, t * 0.18));

  // Secondary caustic filaments
  float caustic = sin(twist * 3.0 + warp * 5.2 - r * 8.0) * 0.5 + 0.5;
  return arms * 0.72 + pow(max(caustic, 0.0001), 2.4) * 0.38;
}

void main() {
  vec2 p = (vUv - 0.5) * 2.0;
  float r = length(p);
  float angle = atan(p.y, p.x + 0.0001);

  float t = uTime * (1.0 + uAudioLevel * 0.35 + uBurst * 1.4);

  // Chromatic iris dispersion: sample spiral plasma at 3 subtly offset radial layers
  float chromaSpread = 0.016 + uBurst * 0.032 + uAudioLevel * 0.012;
  float fieldR = portalSpiralField(p, t, -chromaSpread);
  float fieldG = portalSpiralField(p, t, 0.0);
  float fieldB = portalSpiralField(p, t, chromaSpread);

  // Event-horizon black hole core abyss + subtle inner tesseract star lattice
  float coreRadius = 0.23 + uAudioLevel * 0.025 - uBurst * 0.04;
  float singularityMask = smoothstep(coreRadius - 0.04, coreRadius + 0.11, r);

  // Faint rotating geometric tesseract grid shimmering deep inside singularity
  float gridRot = t * 0.45;
  mat2 rotMat = mat2(cos(gridRot), -sin(gridRot), sin(gridRot), cos(gridRot));
  vec2 tp = rotMat * (p * (6.5 + sin(t) * 0.8));
  vec2 tGrid = abs(fract(tp) - 0.5);
  float tLine = 1.0 - smoothstep(0.45, 0.495, max(tGrid.x, tGrid.y));
  float innerGlow = (1.0 - singularityMask) * tLine * 0.28 * (0.6 + 0.4 * sin(t * 2.5));

  // Blazing Photon Sphere / Fresnel Event-Horizon Ring
  float ringCenter = 0.38 + uAudioLevel * 0.03;
  float ringDist = abs(r - ringCenter);
  float photonRing = exp(-ringDist * (17.5 - uBurst * 6.0));
  float outerHalo = exp(-abs(r - 0.62) * 8.5) * 0.55;

  // View-dependent Fresnel sheen along portal plane
  float fresnel = pow(max(1.0 - abs(dot(normalize(vNormalDir), normalize(vViewDir))), 0.0001), 2.2);

  // Iridescent harmonic color shift between primary & secondary multiverse hues
  float irisShift = 0.5 + 0.5 * sin(angle * 2.0 - t * 1.6 + fieldG * 4.2);
  vec3 plasmaBase = mix(uPrimaryColor, uSecondaryColor, irisShift);

  // Apply chromatic dispersion tint across R/G/B plasma arms
  vec3 chromaPlasma = vec3(
    plasmaBase.r * (0.45 + fieldR * 1.35),
    plasmaBase.g * (0.45 + fieldG * 1.35),
    plasmaBase.b * (0.45 + fieldB * 1.35)
  );

  // Add spectral prism accent along photon ring
  vec3 prismTint = 0.5 + 0.5 * cos(vec3(0.0, 2.094, 4.188) + angle * 2.0 + t * 2.0);
  vec3 ringColor = mix(plasmaBase, vec3(1.0, 0.97, 0.92), 0.62) + prismTint * 0.28;

  // Shockwave burst wave expanding outward during career / timeline shifts
  float burstWavePos = mix(0.18, 0.95, uBurst);
  float burstWave = exp(-abs(r - burstWavePos) * 18.0) * sin(uBurst * 3.14159265);
  vec3 burstColor = mix(uSecondaryColor, vec3(1.0, 0.98, 0.9), 0.72) * burstWave * 2.4;

  // Compose final HDR portal radiance
  vec3 abyssCol = mix(vec3(0.01, 0.012, 0.025), uPrimaryColor * 0.22, innerGlow);
  vec3 color = mix(abyssCol, chromaPlasma * (0.85 + outerHalo), singularityMask);
  color += ringColor * photonRing * (1.35 + uAudioLevel * 0.75 + fresnel * 0.45);
  color += mix(uPrimaryColor, uSecondaryColor, 0.5) * outerHalo * (0.45 + fieldG * 0.65);
  color += burstColor;

  color *= uIntensity;

  // Clean circular alpha dissipation so the portal floats cleanly inside its ring frame
  float outerFade = 1.0 - smoothstep(0.66, 0.98, r);
  float alpha = clamp(outerFade * (0.96 * (1.0 - singularityMask) + (0.35 + fieldG * 0.75 + photonRing + burstWave) * singularityMask), 0.0, 1.0);

  if (alpha < 0.005) discard;
  gl_FragColor = vec4(color, alpha);
}
`;

export function createQuantumPortalMaterial(
  primaryHex: string,
  secondaryHex: string
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: QUANTUM_PORTAL_VERTEX_SHADER,
    fragmentShader: QUANTUM_PORTAL_FRAGMENT_SHADER,
    uniforms: {
      uTime: { value: 0 },
      uPrimaryColor: { value: new THREE.Color(primaryHex) },
      uSecondaryColor: { value: new THREE.Color(secondaryHex) },
      uIntensity: { value: 1.0 },
      uBurst: { value: 0.0 },
      uAudioLevel: { value: 0.0 },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.NormalBlending,
  });
}

// ============================================================================
// 3. Procedural Multi-Weather Window Sky Dome / Vista Shader
// ============================================================================

export const WINDOW_SKY_VERTEX_SHADER = /* glsl */ `
precision highp float;

varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const WINDOW_SKY_FRAGMENT_SHADER = /* glsl */ `
precision highp float;

uniform float uTime;
uniform float uWeatherFrom;
uniform float uWeatherTo;
uniform float uWeatherMix;
uniform float uLightning;

varying vec2 vUv;

${GLSL_NOISE_COMMON}

float starField(vec2 uv, float scale, float t) {
  vec2 gv = uv * scale;
  vec2 id = floor(gv);
  vec2 f = fract(gv) - 0.5;
  vec2 rnd = hash22(id);

  // Sparse star placement
  if (rnd.x < 0.72) return 0.0;

  vec2 offset = (rnd - 0.5) * 0.65;
  float d = length(f - offset);
  float size = mix(0.025, 0.068, fract(rnd.y * 17.3));
  float star = smoothstep(size, 0.0, d);
  float twinkle = 0.6 + 0.4 * sin(t * (1.8 + rnd.x * 4.5) + rnd.y * 28.0);
  return star * twinkle;
}

vec3 evalWeatherSky(float modeIdx, vec2 uv, float t, float lightning) {
  float h = clamp(uv.y, 0.0, 1.0);
  float cloudSlow = fbm4(vec2(uv.x * 3.4 + t * 0.022, uv.y * 4.6 + 1.2));
  float cloudDetail = fbm4(vec2(uv.x * 7.2 - t * 0.036, uv.y * 8.5 + cloudSlow * 0.8));
  float clouds = smoothstep(0.36, 0.82, cloudSlow * 0.65 + cloudDetail * 0.35);

  // Mode 0: DUSK — Warm Lahore violet-rose-amber sunset + early stars
  if (modeIdx < 0.5) {
    vec3 zenith = vec3(0.08, 0.05, 0.19);
    vec3 midSky = vec3(0.44, 0.16, 0.36);
    vec3 horizon = vec3(0.96, 0.48, 0.24);
    vec3 col = mix(horizon, midSky, smoothstep(0.06, 0.52, h));
    col = mix(col, zenith, smoothstep(0.45, 0.96, h));

    // Glowing setting sun haze near horizon
    float sunDist = length((uv - vec2(0.54, 0.18)) * vec2(1.45, 1.0));
    col += vec3(1.0, 0.64, 0.30) * exp(-sunDist * 4.2) * 0.58;

    // Rose-gold sunlit clouds
    vec3 cloudCol = mix(vec3(0.24, 0.12, 0.28), vec3(1.0, 0.62, 0.38), smoothstep(0.25, 0.8, 1.0 - h));
    col = mix(col, cloudCol, clouds * 0.52 * smoothstep(0.08, 0.35, h));

    // Early emerging twilight stars near zenith
    float stars = starField(uv, 26.0, t) * smoothstep(0.55, 0.92, h);
    col += vec3(0.92, 0.95, 1.0) * stars * 0.72;
    return col;
  }

  // Mode 1: MONSOON — Brooding Sawan storm clouds + volumetric lightning
  if (modeIdx < 1.5) {
    vec3 stormTop = vec3(0.05, 0.07, 0.13);
    vec3 stormLow = vec3(0.16, 0.21, 0.29);
    vec3 col = mix(stormLow, stormTop, smoothstep(0.05, 0.92, h));

    float billow = fbm4(vec2(uv.x * 4.5 + t * 0.085, uv.y * 5.2 - t * 0.015));
    float underbelly = smoothstep(0.28, 0.85, billow);
    col = mix(col, vec3(0.07, 0.09, 0.15), underbelly * 0.72);
    col += vec3(0.14, 0.19, 0.26) * smoothstep(0.62, 0.92, cloudDetail) * 0.32;

    // Dramatic lightning cloud-flash + procedural jagged sky bolt
    float flashCenter = exp(-length((uv - vec2(0.62, 0.66)) * vec2(1.1, 1.3)) * 2.6);
    vec3 flashTint = vec3(0.76, 0.86, 1.0);
    col += flashTint * lightning * (0.45 + flashCenter * 1.15 + (1.0 - underbelly) * 0.55);

    if (lightning > 0.2) {
      float jag = snoise(vec2(uv.y * 14.0, floor(t * 9.0))) * 0.06;
      float boltDist = abs(uv.x - (0.64 + jag));
      float bolt = exp(-boltDist * 85.0) * smoothstep(0.18, 0.55, uv.y) * smoothstep(0.95, 0.7, uv.y);
      col += vec3(0.92, 0.96, 1.0) * bolt * lightning * 2.2;
    }
    return col;
  }

  // Mode 2: SNOW — Cold Nordic / European winter twilight + drifting snow mist
  if (modeIdx < 2.5) {
    vec3 topCol = vec3(0.11, 0.17, 0.26);
    vec3 midCol = vec3(0.32, 0.42, 0.53);
    vec3 lowCol = vec3(0.58, 0.67, 0.76);
    vec3 col = mix(lowCol, midCol, smoothstep(0.05, 0.55, h));
    col = mix(col, topCol, smoothstep(0.48, 0.98, h));

    // Soft pale overcast snow clouds
    col = mix(col, vec3(0.68, 0.76, 0.84), clouds * 0.36);

    // Subtle drifting distant snow flurries
    vec2 snowUv1 = vec2(uv.x + sin(t * 0.4 + uv.y * 3.0) * 0.03, uv.y + t * 0.14);
    vec2 snowUv2 = vec2(uv.x * 1.4 - t * 0.03, uv.y * 1.4 + t * 0.21);
    float flakes = starField(snowUv1, 22.0, t * 0.5) * 0.45 + starField(snowUv2, 34.0, t * 0.7) * 0.35;
    col += vec3(0.88, 0.94, 1.0) * flakes * 0.55;
    return col;
  }

  // Mode 3: NIGHT — Deep velvet indigo + crisp starfield + luminous crescent moon
  if (modeIdx < 3.5) {
    vec3 zenith = vec3(0.015, 0.025, 0.08);
    vec3 horizon = vec3(0.07, 0.11, 0.23);
    vec3 col = mix(horizon, zenith, smoothstep(0.04, 0.88, h));

    // Subtle nocturnal clouds
    col = mix(col, vec3(0.09, 0.13, 0.25), clouds * 0.26 * smoothstep(0.1, 0.5, h));

    // Two-layer twinkling starfield
    float starsFar = starField(uv, 36.0, t);
    float starsNear = starField(uv + vec2(0.37, 0.19), 20.0, t * 1.3);
    col += vec3(0.84, 0.90, 1.0) * starsFar * 0.85;
    col += vec3(1.0, 0.95, 0.85) * starsNear * 1.05;

    // Crisp luminous crescent moon + soft lunar atmospheric halo
    vec2 moonCenter = vec2(0.74, 0.74);
    vec2 mp = (uv - moonCenter) * vec2(1.45, 1.0);
    float moonDisk = smoothstep(0.072, 0.064, length(mp));
    float moonCut = smoothstep(0.064, 0.056, length(mp - vec2(0.026, 0.014)));
    float crescent = clamp(moonDisk - moonCut, 0.0, 1.0);
    float moonHalo = exp(-length(mp) * 5.2) * 0.38;

    col += vec3(0.75, 0.86, 1.0) * moonHalo;
    col += vec3(1.0, 0.98, 0.90) * crescent * 1.4;
    return col;
  }

  // Mode 4: GOLDEN — Radiant victory sunrise + solar corona + sunlit cirrus
  if (modeIdx < 4.5) {
    vec3 zenith = vec3(0.18, 0.36, 0.58);
    vec3 midSky = vec3(0.92, 0.62, 0.34);
    vec3 horizon = vec3(1.0, 0.92, 0.72);
    vec3 col = mix(horizon, midSky, smoothstep(0.05, 0.48, h));
    col = mix(col, zenith, smoothstep(0.46, 0.98, h));

    // Warm rising sun corona
    vec2 sp = (uv - vec2(0.46, 0.24)) * vec2(1.35, 1.0);
    float sunGlow = exp(-length(sp) * 3.8);
    float sunCore = smoothstep(0.095, 0.045, length(sp));
    col += vec3(1.0, 0.88, 0.56) * sunGlow * 0.75;
    col += vec3(1.0, 0.97, 0.88) * sunCore * 0.85;

    // Warm golden sunlit clouds
    col = mix(col, vec3(1.0, 0.86, 0.64), clouds * 0.46);
    return col;
  }

  // Mode 5: BLACKOUT — Eerie deep load-shedding night blue
  vec3 blackoutTop = vec3(0.008, 0.014, 0.036);
  vec3 blackoutLow = vec3(0.028, 0.045, 0.095);
  vec3 bCol = mix(blackoutLow, blackoutTop, smoothstep(0.0, 0.9, h));
  bCol = mix(bCol, vec3(0.04, 0.06, 0.12), clouds * 0.3);
  bCol += vec3(0.55, 0.68, 0.92) * starField(uv, 28.0, t * 0.6) * 0.35;
  return bCol;
}

void main() {
  vec2 uv = vUv;
  float blend = smoothstep(0.0, 1.0, clamp(uWeatherMix, 0.0, 1.0));

  vec3 skyA = evalWeatherSky(uWeatherFrom, uv, uTime, uLightning);
  vec3 skyB = (blend > 0.001) ? evalWeatherSky(uWeatherTo, uv, uTime, uLightning) : skyA;
  vec3 finalColor = mix(skyA, skyB, blend);

  // Subtle distant urban skyline mist veil along bottom 10% of the window vista
  float horizonMist = 1.0 - smoothstep(0.0, 0.11, uv.y);
  finalColor = mix(finalColor, finalColor * 0.55 + vec3(0.04, 0.04, 0.07), horizonMist * 0.5);

  gl_FragColor = vec4(finalColor, 1.0);
}
`;

export function createWindowSkyMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: WINDOW_SKY_VERTEX_SHADER,
    fragmentShader: WINDOW_SKY_FRAGMENT_SHADER,
    uniforms: {
      uTime: { value: 0 },
      uWeatherFrom: { value: 0 },
      uWeatherTo: { value: 0 },
      uWeatherMix: { value: 0 },
      uLightning: { value: 0 },
    },
    side: THREE.DoubleSide,
    depthWrite: true,
    transparent: false,
  });
}

// ============================================================================
// 4. Animated Raindrop Streaks & Winter Frost Glass Shader
// ============================================================================

export const RAIN_GLASS_VERTEX_SHADER = /* glsl */ `
precision highp float;

varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const RAIN_GLASS_FRAGMENT_SHADER = /* glsl */ `
precision highp float;

uniform float uTime;
uniform float uIntensity;
uniform float uFrost;
uniform vec3 uTint;
uniform float uLightning;

varying vec2 vUv;

${GLSL_NOISE_COMMON}

// Returns vec2(dropletMask, trailingStreakMask)
vec2 rainLayer(vec2 uv, float cols, float speed, float t) {
  vec2 grid = vec2(cols, cols * 0.34);
  vec2 st = uv * grid;
  float colId = floor(st.x);
  float colSeed = hash21(vec2(colId, cols));

  // Vertical gravity slide with staggered column offsets
  st.y += t * speed * (0.75 + colSeed * 0.55) + colSeed * 19.0;
  vec2 cellId = floor(st);
  vec2 cellUv = fract(st) - 0.5;

  vec2 rnd = hash22(cellId + colSeed * 11.3);

  // Sinuous wiggle path as droplet glides down glass
  float wiggle = sin(st.y * 6.28318 + rnd.x * 12.0) * 0.14;
  float dropX = (rnd.x - 0.5) * 0.42 + wiggle;
  float dropY = sin(t * speed * 1.8 + rnd.y * 6.28318) * 0.16;

  vec2 dVec = cellUv - vec2(dropX, dropY);
  // Slightly elongated teardrop aspect
  float dropDist = length(vec2(dVec.x * 2.1, dVec.y * 1.15));
  float mainDrop = smoothstep(0.18, 0.04, dropDist);

  // Micro-droplet bead wake left behind above the sliding droplet
  float aboveMask = smoothstep(dropY - 0.02, dropY + 0.06, cellUv.y);
  float trailX = abs(cellUv.x - dropX);
  float trailBeads = smoothstep(0.065, 0.015, trailX) * aboveMask;
  float beadChop = smoothstep(0.3, 0.85, sin(cellUv.y * 34.0 + rnd.y * 10.0) * 0.5 + 0.5);
  float trail = trailBeads * beadChop * 0.55;

  return vec2(mainDrop, trail);
}

void main() {
  if (uIntensity <= 0.002 && uFrost <= 0.002) {
    discard;
  }

  vec2 uv = vUv;
  float t = uTime;

  // Two layered sliding monsoon raindrop fields
  vec2 layerA = rainLayer(uv, 14.0, 0.58, t);
  vec2 layerB = rainLayer(uv + vec2(0.31, 0.17), 24.0, 0.36, t * 0.85);

  float drops = clamp(layerA.x + layerB.x * 0.72, 0.0, 1.0);
  float trails = clamp(layerA.y + layerB.y * 0.65, 0.0, 1.0);

  // Fine static mist condensation beads
  vec2 mistCell = fract(uv * 54.0) - 0.5;
  vec2 mistId = floor(uv * 54.0);
  float mistRnd = hash21(mistId);
  float fineMist = smoothstep(0.18, 0.04, length(mistCell)) * step(0.62, mistRnd) * 0.25;

  // Crystalline European winter rim frost creeping from window pane edges
  vec2 edgeDist = min(uv, 1.0 - uv);
  float border = 1.0 - smoothstep(0.02, 0.28, min(edgeDist.x, edgeDist.y));
  float frostNoise = fbm4(uv * 9.5);
  float frostMask = clamp(border * smoothstep(0.32, 0.74, frostNoise + border * 0.45), 0.0, 1.0) * uFrost;

  float rainVis = (drops * 0.85 + trails * 0.45 + fineMist) * uIntensity * (1.0 - uFrost * 0.55);

  // Specular moonlight / streetlamp / lightning catch on curved droplets
  float spec = pow(max(drops, 0.0001), 2.2) * (0.65 + uLightning * 1.4);
  vec3 dropCol = mix(uTint, vec3(0.95, 0.98, 1.0), clamp(spec + frostMask * 0.5, 0.0, 1.0));
  vec3 frostCol = vec3(0.84, 0.93, 1.0);

  vec3 col = mix(dropCol, frostCol, clamp(frostMask * 0.8, 0.0, 1.0));
  col += vec3(0.75, 0.88, 1.0) * uLightning * (drops + trails) * 0.85;

  float alpha = clamp(rainVis * 0.58 + frostMask * 0.46 + spec * 0.24 * uIntensity, 0.0, 0.78);
  if (alpha < 0.004) discard;

  gl_FragColor = vec4(col, alpha);
}
`;

export function createRainGlassMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: RAIN_GLASS_VERTEX_SHADER,
    fragmentShader: RAIN_GLASS_FRAGMENT_SHADER,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0.0 },
      uFrost: { value: 0.0 },
      uTint: { value: new THREE.Color('#b6d6f2') },
      uLightning: { value: 0.0 },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.NormalBlending,
  });
}

// ============================================================================
// 5. Volumetric Hologram Beam & Scanline Rim Glow Shader
// ============================================================================

export const HOLOGRAM_BEAM_VERTEX_SHADER = /* glsl */ `
precision highp float;

uniform float uTime;
uniform float uGlitch;

varying vec2 vUv;
varying vec3 vWorldNormal;
varying vec3 vViewDir;

void main() {
  vUv = uv;
  vec3 pos = position;

  // Optional horizontal hologram signal tear glitch
  if (uGlitch > 0.01) {
    float band = step(0.82, fract(sin(floor(uv.y * 18.0 + uTime * 24.0) * 91.7) * 43758.5453));
    float offset = (fract(sin(uTime * 67.3) * 1938.2) - 0.5) * 0.08 * uGlitch * band;
    pos.x += offset;
  }

  vec4 worldPos = modelMatrix * vec4(pos, 1.0);
  vWorldNormal = normalize(mat3(modelMatrix) * normal);
  vViewDir = normalize(cameraPosition - worldPos.xyz);

  gl_Position = projectionMatrix * viewMatrix * worldPos;
}
`;

export const HOLOGRAM_BEAM_FRAGMENT_SHADER = /* glsl */ `
precision highp float;

uniform float uTime;
uniform vec3 uColor;
uniform vec3 uSecondaryColor;
uniform float uOpacity;
uniform float uGlitch;

varying vec2 vUv;
varying vec3 vWorldNormal;
varying vec3 vViewDir;

void main() {
  vec3 N = normalize(vWorldNormal);
  vec3 V = normalize(vViewDir);

  // Crisp 3D Fresnel rim glow
  float ndotv = abs(dot(N, V));
  float fresnel = pow(max(1.0 - ndotv, 0.0001), 2.1);

  // Fine scrolling CRT scanlines
  float scanFine = 0.65 + 0.35 * sin(vUv.y * 140.0 - uTime * 9.0);
  // Slow luminous upward data sweep pulse
  float sweepPos = fract(vUv.y - uTime * 0.38);
  float dataSweep = exp(-abs(sweepPos - 0.5) * 14.0);

  // Vertical volumetric falloff (stronger near projector emitter base, tapering gently upward)
  float baseFade = smoothstep(0.0, 0.12, vUv.y);
  float topFade = 1.0 - smoothstep(0.62, 1.0, vUv.y);
  float beamProfile = baseFade * (0.35 + 0.65 * topFade);

  // Subtle holographic voltage flicker
  float flicker = 0.92 + 0.08 * sin(uTime * 27.0) * sin(uTime * 11.3);

  // Glitch interference strip
  float glitchFlash = 0.0;
  if (uGlitch > 0.01) {
    glitchFlash = step(0.86, fract(sin(floor(vUv.y * 32.0 + uTime * 19.0) * 53.1) * 4123.7)) * uGlitch;
  }

  float energy = (0.24 + fresnel * 1.15 + dataSweep * 0.65 + glitchFlash * 0.85) * scanFine * beamProfile * flicker;
  vec3 color = mix(uColor, uSecondaryColor, clamp(fresnel * 0.55 + dataSweep * 0.45 + glitchFlash * 0.6, 0.0, 1.0));
  color *= 1.25; // Slight HDR boost for selective Bloom

  float alpha = clamp(energy * uOpacity, 0.0, 0.92);
  if (alpha < 0.005) discard;

  gl_FragColor = vec4(color, alpha);
}
`;

export function createHologramBeamMaterial(colorHex: string): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: HOLOGRAM_BEAM_VERTEX_SHADER,
    fragmentShader: HOLOGRAM_BEAM_FRAGMENT_SHADER,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(colorHex) },
      uSecondaryColor: { value: new THREE.Color('#e0f7ff') },
      uOpacity: { value: 0.65 },
      uGlitch: { value: 0.0 },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
}

// ============================================================================
// 6. Real-Time Scrolling Cardiac ECG Waveform Shader
// ============================================================================

export const ECG_WAVEFORM_VERTEX_SHADER = /* glsl */ `
precision highp float;

varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const ECG_WAVEFORM_FRAGMENT_SHADER = /* glsl */ `
precision highp float;

uniform float uTime;
uniform vec3 uColor;
uniform float uHeartRate;
uniform float uOpacity;

varying vec2 vUv;

float gaussian(float x, float center, float width) {
  float d = (x - center) / width;
  return exp(-d * d);
}

// Authentic P-QRS-T cardiac depolarization signal
float ecgSignal(float phase) {
  float p = fract(phase);
  float pWave = 0.055 * gaussian(p, 0.16, 0.036);
  float qDip = -0.065 * gaussian(p, 0.275, 0.011);
  float rSpike = 0.340 * gaussian(p, 0.305, 0.013);
  float sDip = -0.125 * gaussian(p, 0.338, 0.013);
  float tWave = 0.095 * gaussian(p, 0.515, 0.056);
  return 0.44 + pWave + qDip + rSpike + sDip + tWave;
}

void main() {
  vec2 uv = vUv;

  // Clinical dark phosphor telemetry screen + dual-scale calibration grid
  vec3 bg = vec3(0.008, 0.032, 0.044);
  vec2 minorGrid = abs(fract(uv * vec2(25.0, 12.0)) - 0.5);
  vec2 majorGrid = abs(fract(uv * vec2(5.0, 3.0)) - 0.5);
  float minorLine = smoothstep(0.46, 0.5, max(minorGrid.x, minorGrid.y));
  float majorLine = smoothstep(0.47, 0.5, max(majorGrid.x, majorGrid.y));
  bg += uColor * (minorLine * 0.055 + majorLine * 0.12);

  // Beat frequency scaled dynamically by heart rate BPM
  float bpm = clamp(uHeartRate, 40.0, 190.0);
  float beatsPerSec = bpm / 60.0;
  float beatsAcrossScreen = 2.6 * (bpm / 78.0);

  // Moving ICU oscilloscope sweep beam left-to-right
  float sweepX = fract(uTime * 0.32 * (beatsPerSec / 1.3));
  float distBehind = fract(sweepX - uv.x);

  // Phosphor persistence decay + dark erase window right ahead of the beam
  float eraseGap = smoothstep(0.01, 0.065, 1.0 - distBehind);
  float trailDecay = exp(-distBehind * 2.4) * eraseGap;

  // Evaluate waveform height & analytic distance to curve
  float samplePhase = uv.x * beatsAcrossScreen;
  float waveY = ecgSignal(samplePhase);
  float waveYNext = ecgSignal(samplePhase + 0.004 * beatsAcrossScreen);
  float slope = (waveYNext - waveY) / 0.004;

  // Slope-compensated perpendicular distance keeps the steep R-spike razor-uniform!
  float distToWave = abs(uv.y - waveY) / sqrt(1.0 + slope * slope * 0.09);

  float coreLine = smoothstep(0.015, 0.003, distToWave);
  float glowHalo = exp(-distToWave * 36.0) * 0.72;

  // Bright leading phosphor scanhead dot at (sweepX, ecgSignal(sweepX))
  float headY = ecgSignal(sweepX * beatsAcrossScreen);
  float headDist = length((uv - vec2(sweepX, headY)) * vec2(1.5, 1.0));
  float scanDot = exp(-headDist * 38.0) * 1.45;

  // Hot white-tinted core on recent trace fading into pure phosphor emerald/cyan
  vec3 traceCol = mix(uColor, vec3(0.95, 1.0, 0.98), clamp(coreLine * 0.65 * trailDecay, 0.0, 1.0));
  vec3 color = bg + traceCol * (coreLine * 1.35 + glowHalo) * trailDecay;
  color += mix(uColor, vec3(1.0), 0.7) * scanDot;

  // Soft monitor bezel vignette
  vec2 vigUv = (uv - 0.5) * 2.0;
  float vig = 1.0 - dot(vigUv, vigUv) * 0.16;
  color *= vig;

  gl_FragColor = vec4(color, uOpacity);
}
`;

export function createEcgWaveformMaterial(colorHex: string): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: ECG_WAVEFORM_VERTEX_SHADER,
    fragmentShader: ECG_WAVEFORM_FRAGMENT_SHADER,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(colorHex) },
      uHeartRate: { value: 78.0 },
      uOpacity: { value: 1.0 },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}
