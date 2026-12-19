import * as THREE from 'three'
import { createSeededRandom, GLSL_NOISE } from './worldUtils'

export interface ObsidianSculptOptions {
  colorA: THREE.ColorRepresentation
  colorB: THREE.ColorRepresentation
  colorC: THREE.ColorRepresentation
  patternMode?: 0 | 1 | 2 | 3 | 4
  veinIntensity?: number
  glassiness?: number
  side?: THREE.Side
}

export interface DichroicGlassOptions {
  colorA: THREE.ColorRepresentation
  colorB: THREE.ColorRepresentation
  colorC: THREE.ColorRepresentation
  opacity?: number
}

export interface EnergyFilamentOptions {
  colorA: THREE.ColorRepresentation
  colorB: THREE.ColorRepresentation
  opacity?: number
  speed?: number
  phaseOffset?: number
}

export interface VolumetricBeamOptions {
  colorA: THREE.ColorRepresentation
  colorB: THREE.ColorRepresentation
  opacity?: number
}

export interface WingEmbersOptions {
  count: number
  radiusX: number
  heightY: number
  radiusZ: number
  colorA: THREE.ColorRepresentation
  colorB: THREE.ColorRepresentation
  seed: number
}

export interface WireframeShellOptions {
  colorA: THREE.ColorRepresentation
  colorB?: THREE.ColorRepresentation
  opacity?: number
}

const STUDIO_SHADER_COMMON = /* glsl */ `
  vec3 acesFilm(vec3 x) {
    float a = 2.51;
    float b = 0.03;
    float c = 2.43;
    float d = 0.59;
    float e = 0.14;
    return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
  }

  float ggxDistribution(float NdotH, float roughness) {
    float a = roughness * roughness;
    float a2 = a * a;
    float denom = (NdotH * NdotH) * (a2 - 1.0) + 1.0;
    return a2 / max(3.14159265 * denom * denom, 0.0001);
  }

  vec3 fresnelSchlick(float cosTheta, vec3 F0) {
    float f = pow(max(1.0 - cosTheta, 0.0001), 5.0);
    return F0 + (1.0 - F0) * f;
  }

  vec3 sampleStudioIBL(vec3 R, vec3 cA, vec3 cB, vec3 cC) {
    vec3 keyDir = normalize(vec3(0.54, 0.68, 0.49));
    float keyAlign = max(dot(R, keyDir), 0.0);
    float keySoftbox = smoothstep(0.74, 0.96, keyAlign) * 1.45 + pow(max(keyAlign, 0.0001), 22.0) * 0.85;
    vec3 keyCol = vec3(1.0, 0.985, 0.96) * keySoftbox;

    vec3 fillDir = normalize(vec3(-0.76, 0.18, 0.62));
    float fillAlign = max(dot(R, fillDir), 0.0);
    float fillPanel = smoothstep(0.55, 0.90, fillAlign) * 0.68 + pow(max(fillAlign, 0.0001), 9.0) * 0.45;
    vec3 fillCol = mix(cC, vec3(0.62, 0.84, 1.0), 0.55) * fillPanel;

    vec3 rimDir = normalize(vec3(-0.62, -0.45, -0.64));
    float rimAlign = max(dot(R, rimDir), 0.0);
    float rimStrip = pow(max(rimAlign, 0.0001), 12.0) * 1.05;
    vec3 rimCol = mix(cA, cB, 0.45) * rimStrip;

    float waveHorizon = sin(R.x * 3.4 + R.z * 2.1) * 0.14;
    float horizonBand = exp(-abs(R.y - waveHorizon) * 10.5) * 0.72;
    float upperDome = smoothstep(-0.25, 0.85, R.y) * 0.24;
    vec3 horizonCol = mix(cB, vec3(0.88, 0.94, 1.0), 0.42) * horizonBand + mix(cC, vec3(0.18, 0.22, 0.34), 0.5) * upperDome;

    return keyCol + fillCol + rimCol + horizonCol;
  }
`

const ARTIFACT_VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;
  varying vec3 vLocalPos;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 localPos = position;
    vec3 localNormal = normal;

    #ifdef USE_INSTANCING
      mat4 instMat = instanceMatrix;
      vec4 instPos = instMat * vec4(localPos, 1.0);
      vec3 instNorm = normalize((instMat * vec4(localNormal, 0.0)).xyz + vec3(0.00001));
      vLocalPos = instPos.xyz;
      vec4 worldPos = modelMatrix * instPos;
      vWorldNormal = normalize((modelMatrix * vec4(instNorm, 0.0)).xyz + vec3(0.00001));
    #else
      vLocalPos = localPos;
      vec4 worldPos = modelMatrix * vec4(localPos, 1.0);
      vWorldNormal = normalize((modelMatrix * vec4(localNormal, 0.0)).xyz + vec3(0.00001));
    #endif

    vWorldPos = worldPos.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`

const OBSIDIAN_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  uniform float uTime;
  uniform float uReveal;
  uniform vec2 uMouse;
  uniform float uScroll;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uColorC;
  uniform float uPatternMode;
  uniform float uVeinIntensity;
  uniform float uGlassiness;

  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;
  varying vec3 vLocalPos;
  varying vec2 vUv;

  ${GLSL_NOISE}
  ${STUDIO_SHADER_COMMON}

  float fbm2Fast(vec2 p) {
    float v = 0.62 * noise2D(p);
    mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
    p = rot * p * 2.02;
    v += 0.31 * noise2D(p);
    return v;
  }

  void main() {
    if (uReveal < 0.01) discard;

    vec3 N = normalize(vWorldNormal);
    if (!gl_FrontFacing) N = -N;
    vec3 V = normalize(cameraPosition - vWorldPos + vec3(0.00001));
    float NdotV = clamp(dot(N, V), 0.001, 1.0);

    float fresnelBroad = pow(max(1.0 - NdotV, 0.0001), 2.4);
    float razorRim = pow(max(1.0 - NdotV, 0.0001), 4.8);

    // Procedural micro-surface pattern relief & luminous hairline veins
    float relief = 0.0;
    float veinMask = 0.0;
    float checkerChrome = 0.0;

    if (uPatternMode < 0.5) {
      // 0: Sanctuary Veins (Palenque / Harmonic Spire)
      float flute = sin(atan(vLocalPos.z, vLocalPos.x) * 16.0);
      float bandA = exp(-abs(fract(vLocalPos.y * 1.45 + 0.12 * sin(vLocalPos.x * 3.0 + uTime * 0.4)) - 0.5) * 26.0);
      float flow = fbm2Fast(vec2(vUv.x * 4.5, vLocalPos.y * 2.2 - uTime * 0.18));
      float seam = exp(-abs(flow - 0.52) * 32.0);
      relief = flute * 0.14;
      veinMask = clamp(bandA * 0.75 + seam * 0.65, 0.0, 1.0);
    } else if (uPatternMode < 1.5) {
      // 1: Seigaiha & Acoustic Grooves (Kane / Harmonic Louvers)
      vec2 waveUv = vec2(vUv.x * 8.0, vUv.y * 4.0);
      vec2 cell = fract(waveUv) - vec2(0.5, 0.0);
      float arcs = sin(length(cell) * 22.0);
      float microRings = pow(max(0.5 + 0.5 * sin(vLocalPos.y * 38.0 + uScroll * 4.0), 0.0001), 10.0);
      relief = arcs * 0.10;
      veinMask = clamp(microRings * 0.65 + smoothstep(0.86, 0.98, arcs) * 0.45, 0.0, 1.0);
    } else if (uPatternMode < 2.5) {
      // 2: Spatial LiDAR & Brutalist Grid (SOGNO / Reminiscencia)
      vec2 grid = abs(fract(vUv * vec2(12.0, 18.0)) - 0.5);
      float fineLine = smoothstep(0.455, 0.495, max(grid.x, grid.y));
      float scanPhase = fract(uTime * 0.22 + uScroll * 0.65) * 3.8 - 1.9;
      float scanBand = exp(-abs(vLocalPos.y - scanPhase) * 9.5);
      relief = (fineLine - 0.2) * 0.12;
      veinMask = clamp(fineLine * 0.38 + scanBand * (0.65 + fineLine * 0.45), 0.0, 1.0);
    } else if (uPatternMode < 3.5) {
      // 3: Op-Art Glossy Obsidian Checker (TADC2)
      vec2 chkCoord = floor(vUv * vec2(8.0, 16.0));
      float parity = mod(chkCoord.x + chkCoord.y, 2.0);
      vec2 chkEdge = abs(fract(vUv * vec2(8.0, 16.0)) - 0.5);
      float seamLine = smoothstep(0.455, 0.495, max(chkEdge.x, chkEdge.y));
      checkerChrome = parity;
      relief = (parity - 0.5) * 0.18;
      veinMask = clamp(seamLine * 0.72, 0.0, 1.0);
    } else {
      // 4: Pre-Columbian Grecas & Molten Kintsugi (Vestigio)
      float stepBand = smoothstep(0.72, 0.92, abs(sin(vLocalPos.y * 12.0 + floor(vUv.x * 16.0) * 0.78)));
      float kintsugiNoise = abs(fbm2Fast(vLocalPos.xy * 3.1 + vec2(0.0, uTime * 0.05)) - 0.5);
      float goldCrack = exp(-kintsugiNoise * 42.0);
      float rimCollar = exp(-abs(vLocalPos.y - 0.52) * 28.0) + exp(-abs(vLocalPos.y + 0.48) * 28.0);
      relief = stepBand * 0.16;
      veinMask = clamp(goldCrack * 1.15 + rimCollar * 0.68 + stepBand * 0.22, 0.0, 1.0);
    }

    vec3 reflDir = reflect(-V, N);
    vec3 refrDir = refract(-V, N, 1.0 / 1.48);
    float envMix = clamp(fresnelBroad * 0.8 + 0.22 + uGlassiness * 0.25, 0.0, 1.0);
    vec3 envDir = length(refrDir) > 0.001 ? normalize(mix(refrDir, reflDir, envMix)) : reflDir;
    vec3 baseIBL = sampleStudioIBL(envDir, uColorA, uColorB, uColorC);
    vec3 dispersedIBL = baseIBL * vec3(1.0 + fresnelBroad * 0.14, 1.0, 1.0 + razorRim * 0.16) +
                        vec3(fresnelBroad * 0.04, 0.0, razorRim * 0.05) * (uColorA + uColorB) * 0.5;

    float filmThickness = 1.6 * NdotV + vLocalPos.y * 1.3 + relief * 1.8 + uTime * 0.08;
    vec3 thinFilm = 0.5 + 0.5 * cos(6.28318 * filmThickness + vec3(0.0, 2.094, 4.188));
    vec3 themeGradient = mix(uColorA, uColorB, clamp(fresnelBroad * 0.72 + (vLocalPos.y * 0.28 + 0.5) * 0.45, 0.0, 1.0));
    vec3 iridescent = mix(themeGradient, mix(themeGradient, uColorC, 0.35) + thinFilm * 0.42, 0.48);

    // Cursor-reactive 3-Point GGX Specular + Clearcoat
    vec3 keyLight = normalize(vec3(2.2 + (uMouse.x - 0.5) * 2.8, 3.0 - (uMouse.y - 0.5) * 2.0, 3.6));
    vec3 fillLight = normalize(vec3(-2.6, 0.9, 2.4));
    vec3 rimLight = normalize(vec3(-2.4, -1.3, -2.0));

    vec3 Hkey = normalize(keyLight + V);
    vec3 Hfill = normalize(fillLight + V);
    vec3 Hrim = normalize(rimLight + V);

    float NdotHKey = max(dot(N, Hkey), 0.0);
    float NdotLKey = max(dot(N, keyLight), 0.0);
    float NdotHFill = max(dot(N, Hfill), 0.0);
    float NdotLFill = max(dot(N, fillLight), 0.0);
    float NdotHRim = max(dot(N, Hrim), 0.0);

    float ccKey = ggxDistribution(NdotHKey, 0.08) * NdotLKey * 0.065;
    float ccFill = ggxDistribution(NdotHFill, 0.12) * NdotLFill * 0.025;
    vec3 clearcoatF = fresnelSchlick(NdotV, vec3(0.07 + checkerChrome * 0.14));
    vec3 clearcoatSpec = vec3(1.0, 0.99, 0.97) * ccKey * (0.65 + clearcoatF.r * 1.45) +
                         mix(uColorC, vec3(0.78, 0.92, 1.0), 0.62) * ccFill;

    float metKey = ggxDistribution(NdotHKey, 0.28) * NdotLKey * (0.38 + checkerChrome * 0.44);
    float metRim = ggxDistribution(NdotHRim, 0.24) * 0.44;
    vec3 metallicF = fresnelSchlick(NdotV, mix(vec3(0.24), iridescent, 0.65));
    vec3 satinMetallic = metallicF * metKey + mix(uColorB, uColorA, 0.42) * metRim;

    // Dark obsidian / smoked-chrome surface base
    vec3 obsidianBase = mix(
      vec3(0.016, 0.019, 0.030) + uColorC * 0.065,
      vec3(0.08, 0.09, 0.13) + uColorC * 0.14,
      checkerChrome * 0.85 + max(relief, 0.0) * 0.5
    );

    float veinPulse = 0.78 + 0.22 * sin(uTime * 1.9 + vLocalPos.y * 3.5);
    vec3 veinColor = mix(uColorA, uColorB, clamp(0.25 + 0.5 * sin(vLocalPos.y * 2.2 + uTime * 0.7), 0.0, 1.0));
    vec3 emissiveVeins = veinColor * veinMask * uVeinIntensity * veinPulse +
                         vec3(0.96, 0.98, 1.0) * pow(max(veinMask, 0.0001), 2.8) * 0.24 * uVeinIntensity;

    vec3 col = mix(obsidianBase, iridescent * (0.42 + uGlassiness * 0.26), clamp(fresnelBroad * 0.58 + uGlassiness * 0.16, 0.0, 1.0));
    col += dispersedIBL * mix(vec3(0.75, 0.84, 0.96), iridescent, 0.52) * (0.40 + fresnelBroad * 0.75 + checkerChrome * 0.28) * 0.68;
    col += (clearcoatSpec + satinMetallic) * 0.68;
    col += emissiveVeins * 0.68;
    col += mix(uColorA, uColorB, 0.5) * razorRim * 0.65;

    vec3 toneMapped = acesFilm(col * 0.86);
    float revealAlpha = smoothstep(0.0, 0.92, uReveal);
    float alpha = clamp(revealAlpha * (0.05 + fresnelBroad * 0.28 + veinMask * 0.16), 0.0, 0.42);
    gl_FragColor = vec4(toneMapped, alpha);
  }
`

const DICHROIC_GLASS_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  uniform float uTime;
  uniform float uReveal;
  uniform vec2 uMouse;
  uniform float uScroll;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uColorC;
  uniform float uOpacity;

  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;
  varying vec3 vLocalPos;
  varying vec2 vUv;

  ${GLSL_NOISE}
  ${STUDIO_SHADER_COMMON}

  float fbm2Fast(vec2 p) {
    float v = 0.62 * noise2D(p);
    mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
    p = rot * p * 2.02;
    v += 0.31 * noise2D(p);
    return v;
  }

  void main() {
    if (uReveal < 0.01) discard;

    vec3 N = normalize(vWorldNormal);
    if (!gl_FrontFacing) N = -N;
    vec3 V = normalize(cameraPosition - vWorldPos + vec3(0.00001));
    float NdotV = clamp(dot(N, V), 0.001, 1.0);

    float fresnelBroad = pow(max(1.0 - NdotV, 0.0001), 2.1);
    float razorRim = pow(max(1.0 - NdotV, 0.0001), 4.4);

    vec3 reflDir = reflect(-V, N);
    vec3 refrDir = refract(-V, N, 1.0 / 1.46);
    float envMix = clamp(fresnelBroad * 0.72 + 0.18, 0.0, 1.0);
    vec3 envDir = length(refrDir) > 0.001 ? normalize(mix(refrDir, reflDir, envMix)) : reflDir;
    vec3 baseIBL = sampleStudioIBL(envDir, uColorA, uColorB, uColorC);
    vec3 dispersedIBL = baseIBL * vec3(1.0 + fresnelBroad * 0.14, 1.0, 1.0 + razorRim * 0.16) +
                        vec3(fresnelBroad * 0.04, 0.0, razorRim * 0.05) * (uColorA + uColorB) * 0.5;

    float causticFlow = fbm2Fast(vUv * 4.2 + vec2(uTime * 0.14, -uScroll * 0.8));
    float causticLine = exp(-abs(causticFlow - 0.5) * 18.0);
    vec3 film = 0.5 + 0.5 * cos(6.28318 * (1.8 * NdotV + causticFlow * 0.9 + uTime * 0.09) + vec3(0.0, 2.094, 4.188));

    vec3 keyLight = normalize(vec3(2.4 + (uMouse.x - 0.5) * 2.4, 3.2 - (uMouse.y - 0.5) * 1.8, 3.6));
    vec3 Hkey = normalize(keyLight + V);
    float ccSpec = ggxDistribution(max(dot(N, Hkey), 0.0), 0.065) * max(dot(N, keyLight), 0.0) * 0.09;

    vec3 tint = mix(uColorA, uColorB, clamp(0.35 + 0.65 * fresnelBroad + 0.2 * sin(vLocalPos.y * 3.0 + uTime * 0.6), 0.0, 1.0));
    vec3 col = mix(uColorC * 0.22, tint, 0.45 + fresnelBroad * 0.55);
    col += dispersedIBL * mix(vec3(0.86, 0.92, 1.0), film, 0.48) * (0.58 + fresnelBroad * 0.72);
    col += vec3(1.0, 0.99, 0.97) * ccSpec;
    col += mix(uColorA, vec3(0.96, 0.98, 1.0), 0.4) * causticLine * 0.34;
    col += mix(uColorA, uColorB, 0.5) * razorRim * 1.15;

    float alpha = clamp((0.05 + fresnelBroad * 0.26 + causticLine * 0.06) * uOpacity * smoothstep(0.0, 0.92, uReveal), 0.0, 0.40);
    gl_FragColor = vec4(acesFilm(col * 0.88), alpha);
  }
`

const FILAMENT_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;

  void main() {
    vUv = uv;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPos.xyz;
    vWorldNormal = normalize((modelMatrix * vec4(normal, 0.0)).xyz + vec3(0.00001));
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`

const FILAMENT_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  uniform float uTime;
  uniform float uReveal;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform float uOpacity;
  uniform float uSpeed;
  uniform float uPhaseOffset;

  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;

  void main() {
    if (uReveal < 0.01) discard;

    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(cameraPosition - vWorldPos + vec3(0.00001));
    float fresnel = pow(max(1.0 - abs(dot(N, V)), 0.0001), 1.55);

    float speed = 0.20 * uSpeed;
    float arcPhase = fract(vUv.x - uTime * speed + uPhaseOffset);
    float comet = exp(-abs(arcPhase - 0.5) * 18.0) * 1.45;
    float cometB = exp(-abs(fract(arcPhase + 0.5) - 0.5) * 24.0) * 0.85;
    float ticks = pow(max(0.5 + 0.5 * cos(vUv.x * 62.8318), 0.0001), 16.0) * 0.42;
    float tubeCore = sin(clamp(vUv.y, 0.0, 1.0) * 3.14159265);

    vec3 baseCol = mix(uColorA, uColorB, 0.5 + 0.5 * sin(vUv.x * 6.28318 + uTime * 0.7));
    vec3 col = mix(baseCol, vec3(0.98, 0.99, 1.0), clamp(comet * 0.52 + fresnel * 0.22, 0.0, 1.0));
    float energy = (0.34 + fresnel * 0.72 + comet + cometB + ticks) * mix(0.65, 1.0, tubeCore);
    float alpha = clamp(energy * uOpacity * 0.56 * smoothstep(0.0, 0.85, uReveal), 0.0, 1.0);

    gl_FragColor = vec4(col * energy * 0.72, alpha);
  }
`

const BEAM_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  uniform float uTime;
  uniform float uReveal;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform float uOpacity;

  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;

  void main() {
    if (uReveal < 0.01) discard;

    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(cameraPosition - vWorldPos + vec3(0.00001));
    float edgeSoft = pow(max(abs(dot(N, V)), 0.0001), 1.7);

    float verticalFade = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.14, vUv.y);
    float shimmer = 0.78 + 0.22 * sin(vUv.x * 18.84 + uTime * 1.15 - vUv.y * 4.5);

    vec3 col = mix(uColorA, uColorB, clamp(vUv.y * 0.85, 0.0, 1.0));
    float alpha = clamp(edgeSoft * verticalFade * shimmer * uOpacity * 0.48 * smoothstep(0.0, 0.85, uReveal), 0.0, 0.48);

    gl_FragColor = vec4(col * alpha * 1.6, alpha);
  }
`

const WING_EMBERS_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uReveal;
  uniform float uHeightY;
  uniform float uPixelRatio;

  attribute float aScale;
  attribute float aPhase;
  attribute vec3 aRandom;

  varying float vAlpha;
  varying float vMix;

  void main() {
    float drift = fract(aPhase + uTime * (0.045 + aRandom.x * 0.055));
    vec3 p = position;
    p.y = (drift - 0.5) * uHeightY;
    float orbit = uTime * (0.28 + aRandom.y * 0.25) + aPhase * 6.28318;
    p.x += sin(orbit) * (0.08 + aRandom.z * 0.14);
    p.z += cos(orbit) * (0.08 + aRandom.z * 0.14);

    vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float envelope = sin(drift * 3.14159265);
    float twinkle = 0.65 + 0.35 * sin(uTime * 2.8 + aPhase * 19.0);
    vAlpha = envelope * twinkle * smoothstep(0.0, 0.85, uReveal);
    vMix = aRandom.y;

    float baseSize = aScale * uPixelRatio * (1.0 + 0.25 * twinkle);
    gl_PointSize = clamp(baseSize * (5.0 / max(-mvPos.z, 1.2)), 1.5, 22.0);
  }
`

const WING_EMBERS_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  uniform vec3 uColorA;
  uniform vec3 uColorB;

  varying float vAlpha;
  varying float vMix;

  void main() {
    if (vAlpha < 0.01) discard;
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c) * 2.0;
    if (d > 1.0) discard;

    float core = exp(-d * d * 7.5);
    float halo = smoothstep(1.0, 0.15, d) * 0.35;
    vec3 col = mix(uColorA, uColorB, vMix);
    col = mix(col, vec3(1.0, 0.99, 0.96), core * 0.55);
    float alpha = (core + halo) * vAlpha * 0.58;

    gl_FragColor = vec4(col * alpha, alpha);
  }
`

const WIREFRAME_SHELL_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  uniform float uTime;
  uniform float uReveal;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform float uOpacity;

  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;
  varying vec3 vLocalPos;
  varying vec2 vUv;

  void main() {
    if (uReveal < 0.01) discard;
    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(cameraPosition - vWorldPos + vec3(0.00001));
    float fresnel = pow(max(1.0 - abs(dot(N, V)), 0.0001), 1.6);
    float sweep = 0.72 + 0.28 * sin(vLocalPos.y * 3.0 - uTime * 1.4);

    vec3 col = mix(uColorA, uColorB, clamp(0.35 + 0.5 * sin(vUv.x * 6.28318 + uTime * 0.5), 0.0, 1.0));
    col = mix(col, vec3(0.96, 0.98, 1.0), fresnel * 0.35);

    float alpha = clamp((0.18 + fresnel * 0.55) * sweep * uOpacity * smoothstep(0.0, 0.85, uReveal), 0.0, 0.52);
    gl_FragColor = vec4(col * alpha * 1.25, alpha);
  }
`

export function createObsidianSculptMaterial(
  opts: ObsidianSculptOptions
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: ARTIFACT_VERTEX_SHADER,
    fragmentShader: OBSIDIAN_FRAGMENT_SHADER,
    uniforms: {
      uTime: { value: 0 },
      uReveal: { value: 0 },
      uMouse: { value: new THREE.Vector2(0.5, 0.5) },
      uScroll: { value: 0 },
      uColorA: { value: new THREE.Color(opts.colorA) },
      uColorB: { value: new THREE.Color(opts.colorB) },
      uColorC: { value: new THREE.Color(opts.colorC) },
      uPatternMode: { value: opts.patternMode ?? 0 },
      uVeinIntensity: { value: opts.veinIntensity ?? 0.95 },
      uGlassiness: { value: opts.glassiness ?? 0.25 },
    },
    transparent: true,
    depthWrite: false,
    side: opts.side ?? THREE.FrontSide,
  })
}

export function createDichroicGlassMaterial(
  opts: DichroicGlassOptions
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: ARTIFACT_VERTEX_SHADER,
    fragmentShader: DICHROIC_GLASS_FRAGMENT_SHADER,
    uniforms: {
      uTime: { value: 0 },
      uReveal: { value: 0 },
      uMouse: { value: new THREE.Vector2(0.5, 0.5) },
      uScroll: { value: 0 },
      uColorA: { value: new THREE.Color(opts.colorA) },
      uColorB: { value: new THREE.Color(opts.colorB) },
      uColorC: { value: new THREE.Color(opts.colorC) },
      uOpacity: { value: opts.opacity ?? 0.82 },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  })
}

export function createEnergyFilamentMaterial(
  opts: EnergyFilamentOptions
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: FILAMENT_VERTEX_SHADER,
    fragmentShader: FILAMENT_FRAGMENT_SHADER,
    uniforms: {
      uTime: { value: 0 },
      uReveal: { value: 0 },
      uColorA: { value: new THREE.Color(opts.colorA) },
      uColorB: { value: new THREE.Color(opts.colorB) },
      uOpacity: { value: opts.opacity ?? 0.88 },
      uSpeed: { value: opts.speed ?? 1.0 },
      uPhaseOffset: { value: opts.phaseOffset ?? 0.0 },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  })
}

export function createVolumetricBeamMaterial(
  opts: VolumetricBeamOptions
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: FILAMENT_VERTEX_SHADER,
    fragmentShader: BEAM_FRAGMENT_SHADER,
    uniforms: {
      uTime: { value: 0 },
      uReveal: { value: 0 },
      uColorA: { value: new THREE.Color(opts.colorA) },
      uColorB: { value: new THREE.Color(opts.colorB) },
      uOpacity: { value: opts.opacity ?? 0.34 },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  })
}

export function createWireframeLineMaterial(
  colorHex: THREE.ColorRepresentation,
  baseOpacity = 0.45
): THREE.LineBasicMaterial {
  const mat = new THREE.LineBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
  mat.userData.baseOpacity = Math.min(0.46, Math.max(0.16, baseOpacity * 0.62))
  return mat
}

export function createSharedWireframeOverlay(
  edgesGeo: THREE.EdgesGeometry,
  mat: THREE.LineBasicMaterial
): THREE.LineSegments {
  return new THREE.LineSegments(edgesGeo, mat)
}

export function createWireframeOverlay(
  geometry: THREE.BufferGeometry,
  colorHex: THREE.ColorRepresentation,
  baseOpacity = 0.45,
  thresholdAngle = 14
): THREE.LineSegments {
  const edges = new THREE.EdgesGeometry(geometry, Math.min(thresholdAngle, 14))
  const mat = createWireframeLineMaterial(colorHex, baseOpacity)
  return createSharedWireframeOverlay(edges, mat)
}

export function createWireframeShellMaterial(
  opts: WireframeShellOptions
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: ARTIFACT_VERTEX_SHADER,
    fragmentShader: WIREFRAME_SHELL_FRAGMENT_SHADER,
    uniforms: {
      uTime: { value: 0 },
      uReveal: { value: 0 },
      uColorA: { value: new THREE.Color(opts.colorA) },
      uColorB: { value: new THREE.Color(opts.colorB ?? opts.colorA) },
      uOpacity: { value: opts.opacity ?? 0.34 },
    },
    wireframe: true,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
}

export function createWingEmbers(opts: WingEmbersOptions): THREE.Points {
  const rng = createSeededRandom(opts.seed)
  const positions = new Float32Array(opts.count * 3)
  const scales = new Float32Array(opts.count)
  const phases = new Float32Array(opts.count)
  const randoms = new Float32Array(opts.count * 3)

  for (let i = 0; i < opts.count; i++) {
    const i3 = i * 3
    const angle = rng() * Math.PI * 2
    const rad = 0.25 + Math.pow(rng(), 0.7) * opts.radiusX
    positions[i3] = Math.cos(angle) * rad
    positions[i3 + 1] = (rng() - 0.5) * opts.heightY
    positions[i3 + 2] = Math.sin(angle) * (rad * (opts.radiusZ / Math.max(opts.radiusX, 0.01)))

    scales[i] = 4.5 + rng() * 6.5
    phases[i] = rng()
    randoms[i3] = rng()
    randoms[i3 + 1] = rng()
    randoms[i3 + 2] = rng()
  }

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geo.setAttribute('aScale', new THREE.BufferAttribute(scales, 1))
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1))
  geo.setAttribute('aRandom', new THREE.BufferAttribute(randoms, 3))

  const mat = new THREE.ShaderMaterial({
    vertexShader: WING_EMBERS_VERTEX_SHADER,
    fragmentShader: WING_EMBERS_FRAGMENT_SHADER,
    uniforms: {
      uTime: { value: 0 },
      uReveal: { value: 0 },
      uHeightY: { value: opts.heightY },
      uPixelRatio: { value: 1.0 },
      uColorA: { value: new THREE.Color(opts.colorA) },
      uColorB: { value: new THREE.Color(opts.colorB) },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })

  return new THREE.Points(geo, mat)
}

export function collectArtifactUpdaters(
  root: THREE.Object3D
): (
  elapsed: number,
  reveal: number,
  mouseX: number,
  mouseY: number,
  scroll: number
) => void {
  const shaderMats = new Set<THREE.ShaderMaterial>()
  const lineMats = new Set<THREE.LineBasicMaterial>()

  root.traverse((obj) => {
    const matProp = (obj as THREE.Mesh).material
    if (!matProp) return
    const list = Array.isArray(matProp) ? matProp : [matProp]
    for (const mat of list) {
      if ((mat as THREE.ShaderMaterial).isShaderMaterial) {
        shaderMats.add(mat as THREE.ShaderMaterial)
      } else if ((mat as THREE.LineBasicMaterial).isLineBasicMaterial) {
        lineMats.add(mat as THREE.LineBasicMaterial)
      }
    }
  })

  const shaderList = Array.from(shaderMats)
  const lineList = Array.from(lineMats)

  return (elapsed, reveal, mouseX, mouseY, scroll) => {
    const invMouseY = 1.0 - mouseY
    for (let i = 0; i < shaderList.length; i++) {
      const u = shaderList[i].uniforms
      if (u.uTime) u.uTime.value = elapsed
      if (u.uReveal) u.uReveal.value = reveal
      if (u.uMouse) {
        ;(u.uMouse.value as THREE.Vector2).set(mouseX, invMouseY)
      }
      if (u.uScroll) u.uScroll.value = scroll
    }
    for (let i = 0; i < lineList.length; i++) {
      const m = lineList[i]
      const baseOp =
        typeof m.userData.baseOpacity === 'number' ? m.userData.baseOpacity : 0.45
      m.opacity = baseOp * reveal
    }
  }
}
