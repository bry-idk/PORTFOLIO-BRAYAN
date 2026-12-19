import React, { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { Lang, ProjectData } from '../../types/portfolio'
import { mediaUrl } from '../../utils/mediaUrl'
import { playHoverTick } from '../../utils/synthAudio'
import { detectWebGLSupport, isLowPowerDevice } from '../../utils/webglSupport'
import { LiquidGlassPanel } from '../LiquidGlassPanel'
import { PanelTitle } from '../PanelTitle'

export interface ReminiscenciaCRTStageProps {
  project: ProjectData
  lang: Lang
  soundEnabled?: boolean
}

interface CRTInteractiveScreen {
  mesh: THREE.Mesh
  burstUniform: { value: number }
  hoverUniform: { value: number }
  haloHoverUniform: { value: number }
  haloBurstUniform: { value: number }
  material: THREE.ShaderMaterial
  captureIndex: number
  channelIndex: number
  nextSwitchAt: number
  switchSeed: number
}

const CRT_CAPTURES = [
  '/media/projects/reminiscencia/cyber-hall.webp',
  '/media/projects/reminiscencia/pyramid-chamber.webp',
  '/media/projects/reminiscencia/gravity-room.webp',
  '/media/projects/reminiscencia/corridor-kitchen.webp',
  '/media/projects/reminiscencia/inverted-void.webp',
  '/media/projects/reminiscencia/screenshots/01.webp',
  '/media/projects/reminiscencia/screenshots/02.webp',
  '/media/projects/reminiscencia/screenshots/03.webp',
  '/media/projects/reminiscencia/screenshots/04.webp',
  '/media/projects/reminiscencia/screenshots/05.webp',
  '/media/projects/reminiscencia/screenshots/08.webp',
  '/media/projects/reminiscencia/screenshots/12.webp',
] as const

const STATIC_CHANNEL_INDEX = CRT_CAPTURES.length
const TOTAL_CRT_CHANNELS = CRT_CAPTURES.length + 1

const CRT_SCREEN_VS = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vViewDirW;

  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vViewDirW = normalize(cameraPosition - wp.xyz);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`

const MONITOR_CRT_FS = /* glsl */ `
  precision highp float;

  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vViewDirW;

  uniform float uTime;
  uniform float uChannel;
  uniform float uGlitch;
  uniform float uBurst;
  uniform float uIntro;
  uniform float uBootDelay;
  uniform float uHover;
  uniform float uFogAmount;
  uniform vec3 uTint;
  uniform float uHasImage;
  uniform float uSignalMode;
  uniform float uImageAspect;
  uniform sampler2D uImageTex;
  uniform vec3 uPrimaryCol;
  uniform vec3 uSecondaryCol;
  uniform vec3 uHighlightCol;

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  vec2 coverUv(vec2 uv, float texAspect, float screenAspect) {
    vec2 c = uv - 0.5;
    if (texAspect > screenAspect) {
      c.x *= screenAspect / max(texAspect, 0.1);
    } else {
      c.y *= texAspect / max(screenAspect, 0.1);
    }
    return c + 0.5;
  }

  void main() {
    vec2 centered = vUv * 2.0 - 1.0;
    float r2 = dot(centered, centered);
    vec2 uv = centered * (1.0 + 0.15 * r2) * 0.5 + 0.5;

    // Rounded tube corner mask & barrel edge cutoff
    vec2 boxEdge = abs(uv - 0.5) * 2.0;
    float cornerDist = length(max(boxEdge - vec2(0.86, 0.84), 0.0));
    if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0 || cornerDist > 0.145) {
      gl_FragColor = vec4(0.010, 0.010, 0.024, 1.0);
      return;
    }

    float t = uTime;
    float ch = uChannel;
    float boot = clamp((uIntro - uBootDelay) / 0.38, 0.0, 1.0);
    float ndv = max(dot(normalize(vNormalW), normalize(vViewDirW)), 0.0);
    float fres = pow(1.0 - ndv, 3.3);
    vec3 glassSheen = mix(uPrimaryCol * 0.52, vec3(0.78, 0.88, 1.25), 0.45) * fres * 0.68;

    // Overhead studio softbox diagonal specular reflection
    float softboxSpec = exp(-pow((uv.x * 0.72 - uv.y * 0.88 + 0.22) * 5.2, 2.0))
                      * smoothstep(0.35, 0.95, uv.y) * (0.08 + fres * 0.16);
    glassSheen += vec3(0.72, 0.78, 1.12) * softboxSpec;

    if (boot <= 0.001) {
      vec3 offCol = vec3(0.012, 0.010, 0.026) + glassSheen * 0.45;
      offCol = mix(offCol, vec3(0.014, 0.009, 0.042), uFogAmount * 0.65);
      gl_FragColor = vec4(offCol, 1.0);
      return;
    }

    // Staggered CRT horizontal-then-vertical electron beam power-on
    float openX = smoothstep(0.0, 0.36, boot);
    float openY = smoothstep(0.18, 0.92, boot);
    vec2 powerUv = vec2(
      (uv.x - 0.5) / max(openX, 0.015) + 0.5,
      (uv.y - 0.5) / max(openY, 0.015) + 0.5
    );
    float inBeam = step(0.0, powerUv.x) * step(powerUv.x, 1.0)
                 * step(0.0, powerUv.y) * step(powerUv.y, 1.0);
    float powerFlash = exp(-abs(uv.y - 0.5) * mix(46.0, 4.5, openY))
                     * (1.0 - smoothstep(0.52, 1.0, boot));

    vec2 activeUv = clamp(powerUv, 0.001, 0.999);
    float gAmt = clamp(uGlitch + uBurst * 1.28, 0.0, 2.6);
    float qFast = floor(t * 24.0 + ch * 5.3);
    float qMed = floor(t * 7.5 + ch * 2.1);

    // Scanline tearing + subtle analog horizontal sync wobble
    float row = floor(activeUv.y * 76.0);
    float tearTrig = step(0.89 - gAmt * 0.07, hash12(vec2(row + 3.0, qMed)));
    float tear = (hash12(vec2(row, qFast)) - 0.5) * 0.032 * gAmt * tearTrig;
    float wobble = sin(activeUv.y * 28.0 + t * 4.6 + ch) * 0.002 * (0.4 + gAmt);

    // Bottom-edge VHS head-switching distortion band
    float headBand = smoothstep(0.065, 0.0, activeUv.y);
    float headSmear = headBand * (sin(activeUv.y * 240.0 + t * 38.0) * 0.018 + (hash12(vec2(floor(activeUv.y * 120.0), qFast)) - 0.5) * 0.045) * (0.55 + gAmt * 0.65);

    // Dual rolling tracking bands
    float trackY1 = fract(t * 0.09 + ch * 0.31);
    float trackY2 = fract(-t * 0.045 + ch * 0.17 + 0.52);
    float trackBand = exp(-pow((activeUv.y - trackY1) * 20.0, 2.0))
                    + exp(-pow((activeUv.y - trackY2) * 32.0, 2.0)) * 0.55;
    float snow = hash12(floor(activeUv * vec2(154.0, 114.0)) + vec2(qFast * 19.3, ch * 17.0));

    vec3 col;
    if (uSignalMode > 0.5) {
      // Stylized VHS Static & Signal-Loss Distortion Channel
      float rowCoarse = floor(activeUv.y * 28.0);
      float rowTear = floor(activeUv.y * 94.0);
      float snowFine = hash12(floor(activeUv * vec2(210.0, 148.0)) + vec2(qFast * 23.7, ch * 19.0));
      float snowCoarse = hash12(floor(activeUv * vec2(38.0, 26.0)) + vec2(qMed * 13.1, ch * 7.3));

      // Rolling VHS hum & sync-loss interference bars
      float humA = exp(-pow(fract(activeUv.y - t * 0.24 + ch * 0.17) - 0.5, 2.0) * 32.0);
      float humB = 0.5 + 0.5 * sin(activeUv.y * 18.0 + t * 6.5 + ch);

      // Jagged horizontal chromatic tear bands in violet, cyan, and acid-yellow
      float streakSeed = hash12(vec2(rowTear, qFast + ch * 3.0));
      float streakBand = step(0.84 - min(gAmt, 1.4) * 0.10, streakSeed);
      float blockMask = step(0.76, hash12(vec2(floor(activeUv.x * 8.0 + snowCoarse * 3.0), rowCoarse + qMed)));
      float tearPulse = streakBand * (0.45 + 0.55 * blockMask);

      // Flickering distorted horizontal sync / oscilloscope spike line
      float spikeEnv = exp(-abs(activeUv.y - 0.5 - sin(activeUv.x * 22.0 - t * 14.0 + ch) * (0.08 + 0.06 * gAmt)) * 34.0);
      float spikeJitter = hash12(vec2(floor(activeUv.x * 64.0), qFast)) * (0.4 + 0.6 * gAmt);

      col = vec3(0.014, 0.010, 0.038);
      col += mix(vec3(0.18, 0.14, 0.34), vec3(0.85, 0.88, 1.15), snowFine) * (0.18 + 0.28 * humB + 0.24 * humA);
      col += mix(uHighlightCol * 0.95, vec3(0.28, 0.82, 1.25), snowCoarse) * tearPulse * 0.72;
      col += uSecondaryCol * step(0.92, streakSeed) * smoothstep(0.45, 0.02, activeUv.y) * 0.95;
      col += mix(uHighlightCol, vec3(0.95, 0.98, 1.30), 0.55) * spikeEnv * (0.55 + spikeJitter * 0.65);

      // HDR highlight boost on brightest distortion glints for subtle bloom bleed
      col *= 1.0 + uBurst * 0.35;
      float staticLuma = dot(col, vec3(0.299, 0.587, 0.114));
      col += col * smoothstep(0.48, 1.05, staticLuma) * 0.55;
    } else if (uHasImage > 0.5) {
      vec2 baseUv = coverUv(vec2(activeUv.x + tear + wobble + headSmear, activeUv.y), uImageAspect, 1.18);
      float ca = (0.0024 + 0.0038 * gAmt) + trackBand * 0.0052 + uHover * 0.0014;
      col.r = texture2D(uImageTex, clamp(baseUv + vec2(ca, 0.0009), 0.002, 0.998)).r;
      col.g = texture2D(uImageTex, clamp(baseUv, 0.002, 0.998)).g;
      col.b = texture2D(uImageTex, clamp(baseUv - vec2(ca, -0.0009), 0.002, 0.998)).b;

      // Deepen darks & boost HDR highlights so UnrealBloomPass blooms brightest CRT accents
      col = pow(max(col, 0.0), vec3(1.18)) * 1.28;
      float luma = dot(col, vec3(0.299, 0.587, 0.114));
      col += col * smoothstep(0.26, 0.88, luma) * 1.35;

      // Tracking snow + head-switching static surge + click burst static
      col += vec3(0.86, 0.94, 1.24) * trackBand * snow * 0.44;
      col += vec3(0.78, 0.84, 1.16) * headBand * snow * (0.34 + 0.30 * gAmt);
      col += (snow - 0.48) * 0.062 * (0.55 + gAmt * 0.50);

      float burstStatic = clamp(uBurst * 0.58, 0.0, 0.82);
      vec3 staticBurstCol = mix(uPrimaryCol * 0.65, vec3(0.95, 0.98, 1.22), snow);
      col = mix(col, staticBurstCol, burstStatic * (0.45 + 0.55 * snow));

      // Crisp blinking HDR red REC indicator
      vec2 recD = activeUv - vec2(0.11, 0.865);
      float recBlink = step(0.42, fract(t * 0.85 + ch * 0.2)) + uHover * 0.45;
      float recDot = smoothstep(0.021, 0.010, length(recD)) * clamp(recBlink, 0.0, 1.0);
      col = mix(col, vec3(2.2, 0.14, 0.22), recDot);
    } else {
      float wave = exp(-abs(activeUv.y - 0.5 - sin(activeUv.x * 16.0 - t * 8.0 + ch) * 0.16) * 26.0);
      col = mix(vec3(0.012, 0.010, 0.036), uPrimaryCol * 0.72, snow * 0.50);
      col += mix(uHighlightCol, uSecondaryCol, mod(ch, 2.0)) * wave * 1.55;
    }

    // Pronounced retro RGB phosphor aperture grille triad + crisp horizontal scanlines
    float scan = 0.54 + 0.46 * sin(activeUv.y * 172.0 + t * 4.5);
    float grillePhase = activeUv.x * 260.0;
    vec3 grilleRgb = 0.84 + 0.16 * vec3(
      sin(grillePhase),
      sin(grillePhase + 2.094),
      sin(grillePhase + 4.188)
    );
    float vig = smoothstep(1.38, 0.40, r2);

    // Interactive hover lift + faint cyan-violet scan shimmer
    float hoverShimmer = uHover * exp(-abs(activeUv.y - fract(t * 0.85)) * 18.0) * 0.24;
    vec3 hoverCol = mix(uHighlightCol, vec3(0.42, 0.88, 1.0), 0.45) * hoverShimmer;

    vec3 emitCol = col * uTint * scan * grilleRgb * vig * (1.06 + uHover * 0.16 + uBurst * 0.26) * inBeam;
    emitCol += hoverCol * inBeam;
    emitCol += vec3(1.55, 1.65, 2.35) * powerFlash;

    vec3 finalCol = emitCol + glassSheen;
    // Subtle dark atmospheric studio haze blend for deeper monitors
    finalCol = mix(finalCol, vec3(0.014, 0.009, 0.042), clamp(uFogAmount, 0.0, 0.35));
    gl_FragColor = vec4(finalCol, 1.0);
  }
`

const VOLUMETRIC_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying vec3 vNormalW;
  varying vec3 vViewDirW;

  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vViewDirW = normalize(cameraPosition - wp.xyz);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`

const VHS_BACKDROP_FS = /* glsl */ `
  precision highp float;
  varying vec2 vUv;

  uniform float uTime;
  uniform float uGlitch;
  uniform float uBurst;
  uniform vec3 uPrimaryCol;
  uniform vec3 uSecondaryCol;
  uniform vec3 uHighlightCol;

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x),
      mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float streakFbm(vec2 p) {
    float v = 0.0;
    float a = 0.52;
    for (int i = 0; i < 3; i++) {
      v += a * vnoise(p);
      p = p * vec2(1.85, 2.35) + vec2(13.7, 7.3);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 uv = vUv;
    float t = uTime;
    float qFast = floor(t * 20.0);
    float qMed = floor(t * 7.0);
    float gAmt = clamp(uGlitch + uBurst * 1.1, 0.0, 2.2);

    float rowFine = floor(uv.y * 260.0);
    float rowMed = floor(uv.y * 86.0);
    float rowCoarse = floor(uv.y * 24.0);

    float shear = (hash12(vec2(rowCoarse, qMed)) - 0.5) * 0.06 * gAmt
                * step(0.90 - gAmt * 0.04, hash12(vec2(rowCoarse + 5.0, qFast)));
    vec2 wuv = vec2(uv.x + shear, uv.y);

    // Velvet obsidian cyclorama base with seamless lower floor-horizon fade
    vec3 col = vec3(0.001, 0.001, 0.004);
    float floorHorizonFade = smoothstep(0.18, 0.42, uv.y);
    float radialStudio = exp(-dot((uv - vec2(0.50, 0.46)) * vec2(1.35, 1.45), (uv - vec2(0.50, 0.46)) * vec2(1.35, 1.45)) * 1.8);

    // Subtle procedural architectural studio ribs & distant vertical light baffles
    float archBand = smoothstep(0.24, 0.72, uv.y) * smoothstep(0.92, 0.58, uv.y);
    float ribMask = smoothstep(0.62, 0.96, abs(sin(uv.x * 26.0))) * archBand;
    float baffleMask = smoothstep(0.84, 0.98, 0.5 + 0.5 * cos((uv.x - 0.5) * 14.0)) * archBand;
    col += mix(uPrimaryCol * 0.08, uHighlightCol * 0.14, baffleMask) * (ribMask * 0.22 + baffleMask * 0.28) * radialStudio;

    // Focused violet-indigo sanctuary halo behind the central CRT monolith
    vec2 haloDiff = (uv - vec2(0.50, 0.46)) * vec2(1.05, 1.75);
    col += mix(uPrimaryCol, uHighlightCol, 0.46) * exp(-dot(haloDiff, haloDiff) * 4.2) * 0.28 * floorHorizonFade;

    // Restrained high-contrast horizontal VHS signal glints
    float warpX = vnoise(vec2(wuv.x * 1.4 + t * 0.09, wuv.y * 16.0)) * 0.26;
    float streakWide = streakFbm(vec2(wuv.x * 1.15 + warpX - t * 0.14, wuv.y * 24.0));
    float streakSharp = vnoise(vec2(wuv.x * 2.0 + t * 0.26, rowMed * 0.65));
    float streakNeedle = vnoise(vec2(wuv.x * 3.2 - t * 0.55, rowFine * 0.90));
    float sliceCut = smoothstep(0.42, 0.84, streakSharp * 0.58 + streakNeedle * 0.52);

    float topRight = smoothstep(0.30, 0.94, wuv.x + (streakWide - 0.45) * 0.40) * smoothstep(0.48, 0.92, wuv.y);
    float rightFlank = smoothstep(0.60, 0.96, wuv.x + (streakWide - 0.45) * 0.34) * smoothstep(0.24, 0.60, wuv.y);
    float vZone = clamp(topRight * 0.72 + rightFlank * 0.52, 0.0, 1.0) * radialStudio;
    float bandVoid = smoothstep(0.32, 0.74, vnoise(vec2(wuv.x * 1.05 + t * 0.05, rowCoarse * 0.82)));
    float vVal = vZone * (0.18 + 0.82 * sliceCut) * (0.20 + 0.80 * bandVoid) + vZone * pow(streakNeedle, 3.6) * 0.32;

    vec3 icyViolet = mix(uPrimaryCol, uHighlightCol, smoothstep(0.42, 1.0, vVal));
    col += mix(uPrimaryCol * 0.32, icyViolet, smoothstep(0.10, 0.90, vVal)) * vVal * 0.54 * floorHorizonFade;

    // Subtle lower-left amber & lower-right cobalt rim scatter
    float yZone = smoothstep(0.40, 0.08, wuv.x - (streakNeedle - 0.42) * 0.28)
                * smoothstep(0.50, 0.24, wuv.y) * smoothstep(0.18, 0.32, wuv.y);
    col += uSecondaryCol * yZone * (0.22 + 0.78 * sliceCut) * 0.20 * floorHorizonFade;

    float bZone = smoothstep(0.60, 0.92, wuv.x) * smoothstep(0.52, 0.24, wuv.y) * smoothstep(0.18, 0.32, wuv.y);
    col += vec3(0.06, 0.18, 0.52) * bZone * 0.20 * floorHorizonFade;

    // Final horizon & upper-corner velvet vignette
    col *= floorHorizonFade;
    col = mix(vec3(0.001, 0.001, 0.004), col, smoothstep(0.02, 0.28, radialStudio + 0.15));

    gl_FragColor = vec4(col, 1.0);
  }
`

const VOLUMETRIC_SMOKE_FS = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  varying vec3 vWorldPos;

  uniform float uTime;
  uniform float uBurst;
  uniform float uFogDensity;
  uniform float uFloorY;
  uniform float uLayerSeed;
  uniform float uOpacity;
  uniform float uFogMode;
  uniform float uSpeed;
  uniform vec3 uPrimaryCol;
  uniform vec3 uSecondaryCol;
  uniform vec3 uHighlightCol;

  vec2 hash22(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
    p3 += dot(p3, p3.yzx + 33.33);
    return -1.0 + 2.0 * fract((p3.xx + p3.yz) * p3.zy);
  }

  float gnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = dot(hash22(i + vec2(0.0, 0.0)), f - vec2(0.0, 0.0));
    float b = dot(hash22(i + vec2(1.0, 0.0)), f - vec2(1.0, 0.0));
    float c = dot(hash22(i + vec2(0.0, 1.0)), f - vec2(0.0, 1.0));
    float d = dot(hash22(i + vec2(1.0, 1.0)), f - vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y) * 0.5 + 0.5;
  }

  float fbmFog(vec2 p) {
    float v = 0.0;
    float a = 0.55;
    mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
    for (int i = 0; i < 3; i++) {
      v += a * gnoise(p);
      p = rot * p * 2.04 + vec2(3.7, 8.1);
      a *= 0.45;
    }
    return v;
  }

  void main() {
    float t = uTime * uSpeed;
    vec2 uv = vUv;
    vec2 p = uv * vec2(2.65, 1.95);
    vec2 flowA = vec2(t * 0.14, -t * 0.06);
    vec2 flowB = vec2(-t * 0.10, t * 0.08);

    float broad = fbmFog(p * 0.78 + flowA + vec2(uLayerSeed, uLayerSeed * 0.7));
    float detail = fbmFog(
      p * 1.62 + flowB + vec2(uLayerSeed * 1.7, 5.2 + uLayerSeed) + (broad - 0.5) * 0.85
    );
    float density = clamp(broad * 0.62 + detail * 0.56 - 0.10, 0.0, 1.0);
    float selfLit = clamp(0.46 + (detail - broad) * 1.55, 0.18, 1.0);

    float plume = smoothstep(0.16, 0.74, density);
    vec2 c = uv - 0.5;
    float radialFade;
    float heightEnvelope = 1.0;

    // Tighter studio spotlight pool so outer corners fall off into deep darkness
    float centerSpot = exp(-dot(c * vec2(2.35, 1.95), c * vec2(2.35, 1.95)) * 1.65);

    if (uFogMode > 0.5 && uFogMode < 1.5) {
      // Mode 1.0: Wide horizontal dry-ice floor mist pool
      float r = length(c * vec2(2.0, 2.25));
      radialFade = exp(-r * r * 2.15) * smoothstep(0.95, 0.16, r);
    } else if (uFogMode >= 1.5) {
      // Mode 2.0: Ground-hugging foreground/midground dry-ice bank peaking near floor
      float edgeX = smoothstep(0.46, 0.16, abs(c.x));
      float edgeY = smoothstep(0.48, 0.14, abs(c.y));
      radialFade = edgeX * edgeY * (0.28 + 0.72 * centerSpot);
      heightEnvelope = smoothstep(uFloorY - 0.15, uFloorY + 0.20, vWorldPos.y)
                     * smoothstep(uFloorY + 1.48, uFloorY + 0.26, vWorldPos.y);
    } else {
      // Mode 0.0: Focused backlit sanctuary veil behind central monolith
      float edgeX = smoothstep(0.46, 0.16, abs(c.x));
      float edgeY = smoothstep(0.46, 0.16, abs(c.y));
      radialFade = edgeX * edgeY * (0.20 + 0.80 * centerSpot);
      heightEnvelope = smoothstep(uFloorY - 0.10, uFloorY + 0.55, vWorldPos.y);
    }

    float mask = plume * radialFade * heightEnvelope;
    if (mask < 0.004) discard;

    float beamScatter = exp(-pow((uv.x - 0.50 + (uv.y - 0.5) * 0.10) * 2.4, 2.0));
    float leftWarm = smoothstep(0.44, 0.08, uv.x) * smoothstep(0.66, 0.14, uv.y);
    float rightCool = smoothstep(0.56, 0.92, uv.x) * smoothstep(0.70, 0.14, uv.y);

    vec3 shadowCol = mix(vec3(0.006, 0.004, 0.022), uPrimaryCol * 0.18, 0.42);
    vec3 litCol = mix(vec3(0.11, 0.06, 0.28), vec3(0.28, 0.18, 0.56), 0.35 + 0.65 * beamScatter);
    litCol = mix(litCol, vec3(0.32, 0.28, 0.04), leftWarm * 0.28);
    litCol = mix(litCol, vec3(0.04, 0.15, 0.38), rightCool * 0.26);

    float thinRim = smoothstep(0.76, 0.24, plume) * 0.40;
    vec3 smokeCol = mix(shadowCol, litCol, clamp(selfLit * 0.80 + thinRim + beamScatter * 0.28, 0.0, 1.0));
    smokeCol += vec3(0.34, 0.25, 0.64) * pow(selfLit, 3.0) * beamScatter * 0.32;

    float alpha = clamp(mask * uOpacity * uFogDensity * (1.0 + uBurst * 0.24), 0.0, 0.52);
    gl_FragColor = vec4(smokeCol, alpha);
  }
`

const CONTACT_SHADOW_FS = /* glsl */ `
  precision highp float;
  varying vec2 vUv;

  void main() {
    vec2 uv = vUv;
    // Soft ambient-occlusion shadow footprints under center, left, right & foreground CRT clusters
    vec2 dCenter = (uv - vec2(0.50, 0.68)) * vec2(3.6, 7.2);
    vec2 dLeft = (uv - vec2(0.30, 0.58)) * vec2(3.8, 6.8);
    vec2 dFarLeft = (uv - vec2(0.18, 0.42)) * vec2(5.2, 7.8);
    vec2 dRight = (uv - vec2(0.70, 0.60)) * vec2(3.8, 6.8);
    vec2 dFarRight = (uv - vec2(0.82, 0.42)) * vec2(5.0, 7.8);
    vec2 dFront = (uv - vec2(0.38, 0.34)) * vec2(6.4, 9.2);

    float shadow = 0.0;
    shadow = max(shadow, exp(-dot(dCenter, dCenter) * 1.45) * 0.78);
    shadow = max(shadow, exp(-dot(dLeft, dLeft) * 1.55) * 0.72);
    shadow = max(shadow, exp(-dot(dFarLeft, dFarLeft) * 1.65) * 0.64);
    shadow = max(shadow, exp(-dot(dRight, dRight) * 1.55) * 0.72);
    shadow = max(shadow, exp(-dot(dFarRight, dFarRight) * 1.65) * 0.64);
    shadow = max(shadow, exp(-dot(dFront, dFront) * 1.75) * 0.68);

    float edgeFade = smoothstep(0.50, 0.14, abs(uv.x - 0.5)) * smoothstep(0.50, 0.14, abs(uv.y - 0.5));
    gl_FragColor = vec4(0.002, 0.001, 0.006, clamp(shadow * edgeFade, 0.0, 0.85));
  }
`

const FLOOR_GLOW_FS = /* glsl */ `
  precision highp float;
  varying vec2 vUv;

  uniform float uTime;
  uniform float uBurst;
  uniform vec3 uPrimaryCol;
  uniform vec3 uSecondaryCol;
  uniform vec3 uHighlightCol;

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x),
      mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  void main() {
    vec2 uv = vUv;
    float t = uTime;
    float shimmer = 0.86 + 0.14 * sin(t * 2.8 + uv.x * 10.0);
    float ripple = 0.62 + 0.48 * vnoise(uv * vec2(16.0, 26.0) + vec2(t * 0.14, -t * 0.10));

    // Elongated vertical wet-floor CRT screen reflections below each cluster
    vec2 dCenter = (uv - vec2(0.50, 0.52)) * vec2(4.2, 2.35);
    float poolCenter = exp(-dot(dCenter, dCenter) * 2.1);

    vec2 dLeft = (uv - vec2(0.32, 0.46)) * vec2(4.8, 2.65);
    float poolLeft = exp(-dot(dLeft, dLeft) * 2.3);

    vec2 dFarLeft = (uv - vec2(0.21, 0.36)) * vec2(5.8, 3.1);
    float poolFarLeft = exp(-dot(dFarLeft, dFarLeft) * 2.6);

    vec2 dRight = (uv - vec2(0.68, 0.47)) * vec2(4.8, 2.65);
    float poolRight = exp(-dot(dRight, dRight) * 2.3);

    vec2 dFront = (uv - vec2(0.40, 0.30)) * vec2(7.0, 3.8);
    float poolFront = exp(-dot(dFront, dFront) * 2.8);

    vec3 col = mix(uHighlightCol, vec3(0.75, 0.72, 1.0), 0.35) * poolCenter * 0.44;
    col += mix(uSecondaryCol, uHighlightCol, 0.50) * poolLeft * 0.34;
    col += mix(uSecondaryCol, uPrimaryCol, 0.35) * poolFarLeft * 0.24;
    col += mix(vec3(0.18, 0.54, 1.0), uHighlightCol, 0.42) * poolRight * 0.36;
    col += mix(uSecondaryCol, vec3(0.95, 0.88, 0.35), 0.4) * poolFront * 0.26;

    float edgeFade = smoothstep(0.50, 0.18, abs(uv.x - 0.5)) * smoothstep(0.50, 0.16, abs(uv.y - 0.5));
    col *= shimmer * ripple * edgeFade * (1.0 + uBurst * 0.45);
    gl_FragColor = vec4(col, 1.0);
  }
`

const SCREEN_HALO_FS = /* glsl */ `
  precision highp float;
  varying vec2 vUv;

  uniform float uTime;
  uniform float uIntro;
  uniform float uBootDelay;
  uniform float uHover;
  uniform float uBurst;
  uniform vec3 uHaloCol;

  void main() {
    float boot = clamp((uIntro - uBootDelay) / 0.38, 0.0, 1.0);
    if (boot <= 0.01) discard;

    vec2 c = (vUv - 0.5) * 2.0;
    float r2 = dot(c * vec2(1.05, 1.15), c * vec2(1.05, 1.15));
    float glow = exp(-r2 * 2.8) * smoothstep(1.15, 0.15, r2);
    float flick = 0.92 + 0.08 * sin(uTime * 19.0 + uBootDelay * 14.0);
    float energy = smoothstep(0.15, 0.95, boot) * (0.15 + uHover * 0.24 + uBurst * 0.32) * flick;
    vec3 col = uHaloCol * glow * energy;
    gl_FragColor = vec4(col, glow * energy);
  }
`

const GODRAY_BEAM_FS = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying vec3 vNormalW;
  varying vec3 vViewDirW;

  uniform float uTime;
  uniform float uBurst;
  uniform float uFogDensity;
  uniform float uFloorY;
  uniform float uIntensity;
  uniform vec3 uBeamCol;
  uniform vec3 uHighlightCol;

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x),
      mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  void main() {
    float ndv = abs(dot(normalize(vNormalW), normalize(vViewDirW)));
    float softEdge = pow(ndv, 2.2);
    float verticalFade = smoothstep(0.0, 0.38, vUv.y) * smoothstep(1.0, 0.62, vUv.y);
    float floorFeather = smoothstep(uFloorY + 0.04, uFloorY + 1.40, vWorldPos.y);

    float s1 = vnoise(vec2(vUv.x * 11.0 + uTime * 0.11, vUv.y * 5.0 - uTime * 0.16));
    float s2 = vnoise(vec2(vUv.x * 22.0 - uTime * 0.14, vUv.y * 9.0 - uTime * 0.08));
    float rays = pow(0.5 + 0.5 * sin(vUv.x * 38.0 + s1 * 3.2), 2.2);
    float smokeInBeam = smoothstep(0.22, 0.85, s1 * 0.6 + s2 * 0.4);
    float flick = 0.94 + 0.06 * sin(uTime * 11.0);

    vec3 col = mix(uBeamCol, uHighlightCol, 0.40 + 0.32 * vUv.y);
    float alpha = softEdge * verticalFade * floorFeather * (0.28 + 0.72 * smokeInBeam) * rays * flick * uIntensity * uFogDensity * (1.0 + uBurst * 0.28);
    gl_FragColor = vec4(col * alpha, alpha);
  }
`

const BOKEH_DUST_VS = /* glsl */ `
  attribute float aScale;
  attribute float aPhase;
  attribute float aColorType;
  attribute float aShapeType;
  attribute vec3 aDrift;

  uniform float uTime;
  uniform float uBurst;
  uniform float uPixelRatio;
  uniform vec3 uPrimaryCol;
  uniform vec3 uSecondaryCol;
  uniform vec3 uHighlightCol;

  varying vec3 vColor;
  varying float vAlpha;
  varying float vShapeType;

  void main() {
    float t = uTime;
    vec3 pos = position;
    vShapeType = aShapeType;

    // Slow organic laminar convection drift inside studio spotlight volume
    float swirlX = sin(t * 0.36 + pos.y * 0.75 + aPhase) * 0.24;
    float swirlZ = cos(t * 0.30 + pos.x * 0.65 + aPhase) * 0.22;
    float glintTwitch = aShapeType >= 0.72
      ? (sin(t * 18.0 + aPhase * 17.0) * 0.06 + uBurst * 0.22 * sin(aPhase * 11.0))
      : 0.0;

    pos.x = mod(pos.x + t * aDrift.x + swirlX + glintTwitch + 4.4, 8.8) - 4.4;
    pos.y = mod(pos.y + t * aDrift.y + 1.4, 3.9) - 1.4;
    pos.z += swirlZ;

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    float dist = max(-mvPos.z, 0.8);

    // Strict point-size caps: ultra-fine dust motes vs razor-thin horizontal VHS scan glints
    if (aShapeType < 0.72) {
      gl_PointSize = clamp((aScale * 26.0 * uPixelRatio) / dist, 1.3, 7.5 * uPixelRatio);
    } else {
      gl_PointSize = clamp((aScale * 58.0 * uPixelRatio) / dist, 3.0, 16.0 * uPixelRatio);
    }
    gl_Position = projectionMatrix * mvPos;

    // Refined atmospheric studio palette (icy lavender-white, violet-cyan, pale warm-amber)
    if (aColorType < 0.50) {
      vColor = vec3(0.76, 0.72, 1.15);
    } else if (aColorType < 0.84) {
      vColor = mix(uHighlightCol, vec3(0.45, 0.88, 1.25), fract(aPhase * 3.1));
    } else {
      vColor = vec3(1.05, 0.96, 0.48);
    }

    float beamLit = 0.22 + 0.78 * exp(-pos.x * pos.x * 0.14);
    float nearFade = smoothstep(1.8, 3.4, dist) * smoothstep(12.5, 4.8, dist);
    float twinkle = aShapeType >= 0.72
      ? (0.15 + 0.85 * pow(0.5 + 0.5 * sin(t * (3.6 + aDrift.z * 5.2) + aPhase * 15.0), 4.0))
      : (0.42 + 0.58 * sin(t * (1.4 + aDrift.z * 2.2) + aPhase * 9.0));

    vAlpha = twinkle * beamLit * nearFade * (aShapeType >= 0.72 ? 0.68 : 0.52);
  }
`

const BOKEH_DUST_FS = /* glsl */ `
  precision highp float;
  varying vec3 vColor;
  varying float vAlpha;
  varying float vShapeType;

  void main() {
    vec2 c = gl_PointCoord * 2.0 - 1.0;
    float a = 0.0;

    if (vShapeType < 0.72) {
      // Delicate pinpoint dust mote (soft Gaussian, zero bokeh rings)
      float r = length(c);
      if (r > 1.0) discard;
      a = (exp(-r * r * 9.5) + exp(-r * r * 3.4) * 0.22) * vAlpha;
    } else {
      // Razor-thin horizontal analog VHS scan-spark dash
      float streak = exp(-c.x * c.x * 4.5) * exp(-c.y * c.y * 58.0);
      float core = exp(-c.x * c.x * 16.0) * exp(-c.y * c.y * 95.0) * 0.65;
      a = (streak + core) * vAlpha;
      if (a < 0.004) discard;
    }

    gl_FragColor = vec4(vColor * a, a);
  }
`

function createChassisGrainTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  const img = ctx.createImageData(256, 256)
  const data = img.data
  for (let y = 0; y < 256; y++) {
    for (let x = 0; x < 256; x++) {
      const idx = (y * 256 + x) * 4
      const n =
        Math.sin(x * 12.9898 + y * 78.233) * 43758.5453 -
        Math.floor(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453)
      const streak = Math.sin(y * 0.9) * 8
      const v = Math.min(255, Math.max(0, Math.round(135 + (n - 0.5) * 62 + streak)))
      data[idx] = v
      data[idx + 1] = v
      data[idx + 2] = v
      data[idx + 3] = 255
    }
  }
  ctx.putImageData(img, 0, 0)

  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(2, 2)
  tex.needsUpdate = true
  return tex
}

function createWetFloorTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  ctx.fillStyle = '#5a5a5a'
  ctx.fillRect(0, 0, 256, 256)

  for (let i = 0; i < 64; i++) {
    const s1 = Math.sin(i * 19.37 + 1.1) * 43758.5453
    const s2 = Math.sin(i * 41.83 + 2.7) * 43758.5453
    const s3 = Math.sin(i * 73.19 + 4.3) * 43758.5453
    const rx = (s1 - Math.floor(s1)) * 256
    const ry = (s2 - Math.floor(s2)) * 256
    const rad = 18 + (s3 - Math.floor(s3)) * 46
    const shade = i % 2 === 0 ? 45 : 145
    const g = ctx.createRadialGradient(rx, ry, 2, rx, ry, rad)
    g.addColorStop(0, `rgba(${shade},${shade},${shade},0.28)`)
    g.addColorStop(1, `rgba(${shade},${shade},${shade},0)`)
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(rx, ry, rad, 0, Math.PI * 2)
    ctx.fill()
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(4, 3)
  tex.needsUpdate = true
  return tex
}

interface CRTSharedMaterials {
  chassisMat: THREE.MeshStandardMaterial
  bezelMat: THREE.MeshStandardMaterial
  darkMetalMat: THREE.MeshStandardMaterial
  rubberMat: THREE.MeshStandardMaterial
  glassShieldMat: THREE.MeshPhysicalMaterial
  dispose: () => void
}

function createCRTSharedMaterials(
  grainTex: THREE.CanvasTexture | null
): CRTSharedMaterials {
  const chassisMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#1b1d30'),
    roughness: 0.52,
    metalness: 0.38,
    roughnessMap: grainTex ?? undefined,
    bumpMap: grainTex ?? undefined,
    bumpScale: 0.008,
  })
  const bezelMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#0e0f1c'),
    roughness: 0.38,
    metalness: 0.52,
    roughnessMap: grainTex ?? undefined,
    bumpMap: grainTex ?? undefined,
    bumpScale: 0.008,
  })
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#252a48'),
    roughness: 0.28,
    metalness: 0.88,
  })
  const rubberMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#06060c'),
    roughness: 0.88,
    metalness: 0.1,
  })
  const glassShieldMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#8896ff'),
    roughness: 0.05,
    metalness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    transparent: true,
    opacity: 0.08,
    depthWrite: false,
  })
  return {
    chassisMat,
    bezelMat,
    darkMetalMat,
    rubberMat,
    glassShieldMat,
    dispose: () => {
      chassisMat.dispose()
      bezelMat.dispose()
      darkMetalMat.dispose()
      rubberMat.dispose()
      glassShieldMat.dispose()
    },
  }
}

interface StudioCRTMonitorOpts {
  width: number
  height: number
  depth: number
  ledColor: string
  withAntennas?: boolean
  screenMat: THREE.ShaderMaterial
  haloMat?: THREE.ShaderMaterial
  shared: CRTSharedMaterials
  unitGeos: {
    box: THREE.BoxGeometry
    cyl: THREE.CylinderGeometry
    sphere: THREE.SphereGeometry
  }
  disposables: { geometries: THREE.BufferGeometry[]; materials: THREE.Material[] }
}

function buildCRTMonitorRig({
  width,
  height,
  depth,
  ledColor,
  withAntennas = false,
  screenMat,
  haloMat,
  shared,
  unitGeos,
  disposables,
}: StudioCRTMonitorOpts): {
  group: THREE.Group
  halfHeight: number
  screenMesh: THREE.Mesh
} {
  const group = new THREE.Group()
  const mainDepth = depth * 0.68

  const body = new THREE.Mesh(unitGeos.box, shared.chassisMat)
  body.scale.set(width, height, mainDepth)
  body.position.z = -depth * 0.12
  group.add(body)

  const rear = new THREE.Mesh(unitGeos.box, shared.chassisMat)
  rear.scale.set(width * 0.68, height * 0.64, depth * 0.42)
  rear.position.set(0, 0.02 * height, -mainDepth * 0.5 - depth * 0.22)
  group.add(rear)

  // 4 rubber isolation feet underneath cabinet
  const footOffsets = [
    [-width * 0.38, -depth * 0.34],
    [width * 0.38, -depth * 0.34],
    [-width * 0.38, depth * 0.12],
    [width * 0.38, depth * 0.12],
  ] as const
  for (const [fx, fz] of footOffsets) {
    const foot = new THREE.Mesh(unitGeos.cyl, shared.rubberMat)
    foot.scale.set(0.042, 0.022, 0.042)
    foot.position.set(fx, -height * 0.5 - 0.011, fz)
    group.add(foot)
  }

  // Cooling vent ribs
  for (let i = 0; i < 4; i++) {
    const vent = new THREE.Mesh(unitGeos.box, shared.bezelMat)
    vent.scale.set(width + 0.012, 0.014, mainDepth * 0.5)
    vent.position.set(0, height * 0.34 - i * (height * 0.09), -depth * 0.14)
    group.add(vent)
  }

  // Recessed 4-bar broadcast front bezel
  const frameDepth = depth * 0.18
  const bezelZ = mainDepth * 0.5 - depth * 0.12 + frameDepth * 0.45
  const topBarH = height * 0.095
  const botBarH = height * 0.165
  const sideBarW = width * 0.088
  const innerH = height - topBarH - botBarH
  const innerCenterY = (botBarH - topBarH) * 0.5

  const topBar = new THREE.Mesh(unitGeos.box, shared.bezelMat)
  topBar.scale.set(width, topBarH, frameDepth)
  topBar.position.set(0, height * 0.5 - topBarH * 0.5, bezelZ)
  group.add(topBar)

  const botBar = new THREE.Mesh(unitGeos.box, shared.bezelMat)
  botBar.scale.set(width, botBarH, frameDepth)
  botBar.position.set(0, -height * 0.5 + botBarH * 0.5, bezelZ)
  group.add(botBar)

  const leftBar = new THREE.Mesh(unitGeos.box, shared.bezelMat)
  leftBar.scale.set(sideBarW, innerH, frameDepth)
  leftBar.position.set(-width * 0.5 + sideBarW * 0.5, innerCenterY, bezelZ)
  group.add(leftBar)

  const rightBar = new THREE.Mesh(unitGeos.box, shared.bezelMat)
  rightBar.scale.set(sideBarW, innerH, frameDepth)
  rightBar.position.set(width * 0.5 - sideBarW * 0.5, innerCenterY, bezelZ)
  group.add(rightBar)

  // Inner chamfered metallic trim frame around the recessed screen cavity
  const frontFaceZ = bezelZ + frameDepth * 0.5
  const innerW = width - sideBarW * 2
  const rimThick = 0.014
  const rimZ = frontFaceZ - frameDepth * 0.24

  const innerRimTop = new THREE.Mesh(unitGeos.box, shared.darkMetalMat)
  innerRimTop.scale.set(innerW + rimThick * 2, rimThick, 0.018)
  innerRimTop.position.set(0, innerCenterY + innerH * 0.5 - rimThick * 0.35, rimZ)
  group.add(innerRimTop)

  const innerRimBot = new THREE.Mesh(unitGeos.box, shared.darkMetalMat)
  innerRimBot.scale.set(innerW + rimThick * 2, rimThick, 0.018)
  innerRimBot.position.set(0, innerCenterY - innerH * 0.5 + rimThick * 0.35, rimZ)
  group.add(innerRimBot)

  const innerRimLeft = new THREE.Mesh(unitGeos.box, shared.darkMetalMat)
  innerRimLeft.scale.set(rimThick, innerH, 0.018)
  innerRimLeft.position.set(-innerW * 0.5 + rimThick * 0.35, innerCenterY, rimZ)
  group.add(innerRimLeft)

  const innerRimRight = new THREE.Mesh(unitGeos.box, shared.darkMetalMat)
  innerRimRight.scale.set(rimThick, innerH, 0.018)
  innerRimRight.position.set(innerW * 0.5 - rimThick * 0.35, innerCenterY, rimZ)
  group.add(innerRimRight)

  // Tiny metallic studio tally badge on top bezel
  const badge = new THREE.Mesh(unitGeos.box, shared.darkMetalMat)
  badge.scale.set(width * 0.16, topBarH * 0.34, 0.01)
  badge.position.set(0, height * 0.5 - topBarH * 0.5, frontFaceZ + 0.004)
  group.add(badge)

  // Curved convex 3D CRT phosphor screen + glass shield
  const screenW = width - sideBarW * 1.92
  const screenH = innerH * 1.02
  const screenGeo = new THREE.PlaneGeometry(screenW, screenH, 14, 12)
  const pos = screenGeo.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const nx = pos.getX(i) / (screenW * 0.5)
    const ny = pos.getY(i) / (screenH * 0.5)
    const bulge = Math.max(0, 1.0 - (nx * nx * 0.48 + ny * ny * 0.48)) * 0.068
    pos.setZ(i, bulge)
  }
  screenGeo.computeVertexNormals()
  disposables.geometries.push(screenGeo)

  const screenMesh = new THREE.Mesh(screenGeo, screenMat)
  screenMesh.position.set(0, innerCenterY, bezelZ - frameDepth * 0.16)
  group.add(screenMesh)

  const shieldMesh = new THREE.Mesh(screenGeo, shared.glassShieldMat)
  shieldMesh.position.set(0, innerCenterY, bezelZ - frameDepth * 0.16 + 0.005)
  group.add(shieldMesh)

  // Per-monitor phosphor light-spill halo
  if (haloMat) {
    const haloGeo = new THREE.PlaneGeometry(width * 1.65, height * 1.55)
    disposables.geometries.push(haloGeo)
    const haloMesh = new THREE.Mesh(haloGeo, haloMat)
    haloMesh.position.set(0, innerCenterY, frontFaceZ + 0.025)
    haloMesh.renderOrder = 3
    group.add(haloMesh)
  }

  // Broadcast front control chin: metal inlay plate, speaker grille, knobs & power LED
  const chinY = -height * 0.5 + botBarH * 0.5

  const plate = new THREE.Mesh(unitGeos.box, shared.darkMetalMat)
  plate.scale.set(width * 0.86, botBarH * 0.54, 0.012)
  plate.position.set(0, chinY, frontFaceZ + 0.002)
  group.add(plate)

  for (let k = 0; k < 3; k++) {
    const knob = new THREE.Mesh(unitGeos.cyl, shared.bezelMat)
    knob.rotation.x = Math.PI * 0.5
    knob.scale.set(0.024, 0.024, 0.024)
    knob.position.set(-width * 0.34 + k * 0.072, chinY, frontFaceZ + 0.012)
    group.add(knob)
  }

  // Recessed horizontal speaker grille slots on right side of chin
  for (let s = 0; s < 3; s++) {
    const slot = new THREE.Mesh(unitGeos.box, shared.rubberMat)
    slot.scale.set(width * 0.16, 0.008, 0.006)
    slot.position.set(width * 0.16, chinY + (s - 1) * 0.018, frontFaceZ + 0.009)
    group.add(slot)
  }

  const ledMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(ledColor).multiplyScalar(2.4),
    toneMapped: false,
  })
  disposables.materials.push(ledMat)
  const led = new THREE.Mesh(unitGeos.sphere, ledMat)
  led.scale.setScalar(0.016)
  led.position.set(width * 0.36, chinY, frontFaceZ + 0.01)
  group.add(led)

  // Optional V-shaped chrome rabbit-ear VHF antennas on crown monitors
  if (withAntennas) {
    const antMount = new THREE.Mesh(unitGeos.cyl, shared.darkMetalMat)
    antMount.scale.set(0.055, 0.025, 0.055)
    antMount.position.set(0, height * 0.5 + 0.012, -depth * 0.14)
    group.add(antMount)

    const antLen = height * 0.78
    const tipMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(ledColor).multiplyScalar(2.4),
      toneMapped: false,
    })
    disposables.materials.push(tipMat)

    for (const side of [-1, 1] as const) {
      const pivot = new THREE.Group()
      pivot.position.set(side * 0.025, height * 0.5 + 0.02, -depth * 0.14)
      pivot.rotation.z = -side * 0.44
      pivot.rotation.x = -0.14

      const rod = new THREE.Mesh(unitGeos.cyl, shared.darkMetalMat)
      rod.scale.set(0.0085, antLen, 0.0085)
      rod.position.y = antLen * 0.5
      pivot.add(rod)

      const tip = new THREE.Mesh(unitGeos.sphere, tipMat)
      tip.scale.setScalar(0.019)
      tip.position.y = antLen
      pivot.add(tip)

      group.add(pivot)
    }
  }

  return { group, halfHeight: height * 0.5 + 0.022, screenMesh }
}

export const ReminiscenciaCRTStage: React.FC<ReminiscenciaCRTStageProps> = ({
  project,
  lang,
  soundEnabled = false,
}) => {
  const hostRef = useRef<HTMLDivElement>(null)
  const viewportRef = useRef<HTMLDivElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [webglOk, setWebglOk] = useState(true)
  const [inView, setInView] = useState(false)
  const [contextLost, setContextLost] = useState(false)

  const stateRef = useRef({
    mouseX: 0.5,
    mouseY: 0.5,
    pointerDirty: false,
    glitch: 1.18,
    burst: 0,
    intro: 0,
    clickPending: false,
  })

  // Track viewport visibility cleanly
  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    if (typeof IntersectionObserver === 'undefined') {
      setInView(true)
      return
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry) setInView(entry.isIntersecting)
      },
      { rootMargin: '160px 0px', threshold: 0.02 }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (!inView || !webglOk) return
    const host = hostRef.current
    if (!host) return

    if (!detectWebGLSupport()) {
      setWebglOk(false)
      return
    }

    const lowPower = isLowPowerDevice()
    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !lowPower,
        powerPreference: lowPower ? 'default' : 'high-performance',
        alpha: false,
      })
    } catch {
      setWebglOk(false)
      return
    }

    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, lowPower ? 0.9 : 1.25)
    )
    const width = Math.max(host.clientWidth, 320)
    const height = Math.max(host.clientHeight, 220)
    renderer.setSize(width, height, false)
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.05
    renderer.domElement.style.width = '100%'
    renderer.domElement.style.height = '100%'
    renderer.domElement.style.display = 'block'
    host.innerHTML = ''
    host.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    scene.background = new THREE.Color('#020108')
    scene.fog = new THREE.FogExp2('#050313', 0.052)

    const camera = new THREE.PerspectiveCamera(37, width / height, 0.1, 45)
    camera.position.set(0, 0.12, 6.1)
    const raycaster = new THREE.Raycaster()
    const pointerNdc = new THREE.Vector2()

    // Half-resolution selective HDR UnrealBloomPass on standard devices (~75% lower bloom cost)
    let composer: EffectComposer | null = null
    let bloomPass: UnrealBloomPass | null = null
    let outputPass: OutputPass | null = null
    if (!lowPower) {
      composer = new EffectComposer(renderer)
      const renderPass = new RenderPass(scene, camera)
      bloomPass = new UnrealBloomPass(
        new THREE.Vector2(
          Math.max(160, Math.floor(width * 0.5)),
          Math.max(110, Math.floor(height * 0.5))
        ),
        0.56,
        0.64,
        0.48
      )
      outputPass = new OutputPass()
      composer.addPass(renderPass)
      composer.addPass(bloomPass)
      composer.addPass(outputPass)
    }

    // Dramatic chiaroscuro studio lighting with strong left/right rim separation
    const hemi = new THREE.HemisphereLight('#283078', '#030208', 0.48)
    const keyLight = new THREE.DirectionalLight('#a5b4ff', 1.25)
    keyLight.position.set(2.2, 5.2, 5.6)
    const rimLightLeft = new THREE.DirectionalLight('#e879f9', 2.1)
    rimLightLeft.position.set(-5.2, 3.6, -2.8)
    const rimLightRight = new THREE.DirectionalLight('#38bdf8', 1.85)
    rimLightRight.position.set(5.2, 3.2, -2.6)
    const acidGlow = new THREE.PointLight('#d9e824', 2.8, 16, 1.7)
    acidGlow.position.set(-2.8, 0.7, 1.8)
    const violetGlow = new THREE.PointLight('#8b5cf6', 3.2, 16, 1.7)
    violetGlow.position.set(2.8, 1.2, 1.7)
    const centerScreenLight = new THREE.PointLight('#c4b5fd', 2.8, 14, 1.8)
    centerScreenLight.position.set(0, 0.45, 1.5)
    scene.add(
      hemi,
      keyLight,
      rimLightLeft,
      rimLightRight,
      acidGlow,
      violetGlow,
      centerScreenLight
    )

    const FLOOR_Y = -1.62
    const disposables: {
      geometries: THREE.BufferGeometry[]
      materials: THREE.Material[]
      textures: THREE.Texture[]
    } = {
      geometries: [],
      materials: [],
      textures: [],
    }

    const chassisGrainTex = createChassisGrainTexture()
    if (chassisGrainTex) disposables.textures.push(chassisGrainTex)
    const wetFloorTex = createWetFloorTexture()
    if (wetFloorTex) disposables.textures.push(wetFloorTex)

    const shared = createCRTSharedMaterials(chassisGrainTex)
    const unitGeos = {
      box: new THREE.BoxGeometry(1, 1, 1),
      cyl: new THREE.CylinderGeometry(1, 1, 1, 10),
      sphere: new THREE.SphereGeometry(1, 8, 8),
    }
    disposables.geometries.push(unitGeos.box, unitGeos.cyl, unitGeos.sphere)

    // Fallback 1x1 DataTexture bound to CRT screens until .webp captures load
    const fallbackTex = new THREE.DataTexture(
      new Uint8Array([10, 8, 28, 255]),
      1,
      1,
      THREE.RGBAFormat
    )
    fallbackTex.colorSpace = THREE.SRGBColorSpace
    fallbackTex.needsUpdate = true
    disposables.textures.push(fallbackTex)

    // Sleek glossy obsidian studio floor with organic wet/matte breakup
    const floorGeo = new THREE.PlaneGeometry(36, 26)
    const floorMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#04040c'),
      roughness: 0.32,
      metalness: 0.72,
      roughnessMap: wetFloorTex ?? undefined,
      bumpMap: wetFloorTex ?? undefined,
      bumpScale: 0.012,
    })
    disposables.geometries.push(floorGeo)
    disposables.materials.push(floorMat)
    const floorMesh = new THREE.Mesh(floorGeo, floorMat)
    floorMesh.rotation.x = -Math.PI * 0.5
    floorMesh.position.set(0, FLOOR_Y, -1.4)
    floorMesh.renderOrder = -1
    scene.add(floorMesh)

    // Shared shader uniforms driven per frame
    const sharedUniforms = {
      uTime: { value: 0 },
      uGlitch: { value: stateRef.current.glitch },
      uBurst: { value: 0 },
      uIntro: { value: 0 },
      uFogDensity: { value: 1.15 },
      uPrimaryCol: { value: new THREE.Color(0.14, 0.05, 0.48) },
      uSecondaryCol: { value: new THREE.Color(0.95, 0.92, 0.12) },
      uHighlightCol: { value: new THREE.Color(0.36, 0.24, 0.88) },
    }

    // Grounding ambient-occlusion contact shadows beneath monitor clusters
    const contactShadowGeo = new THREE.PlaneGeometry(12, 6)
    const contactShadowMat = new THREE.ShaderMaterial({
      vertexShader: VOLUMETRIC_VERTEX_SHADER,
      fragmentShader: CONTACT_SHADOW_FS,
      transparent: true,
      depthTest: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      toneMapped: false,
    })
    disposables.geometries.push(contactShadowGeo)
    disposables.materials.push(contactShadowMat)
    const contactShadowMesh = new THREE.Mesh(contactShadowGeo, contactShadowMat)
    contactShadowMesh.rotation.x = -Math.PI * 0.5
    contactShadowMesh.position.set(0, FLOOR_Y + 0.005, -0.55)
    contactShadowMesh.renderOrder = 0
    scene.add(contactShadowMesh)

    // Wet studio floor elongated CRT screen reflections
    const floorGlowGeo = new THREE.PlaneGeometry(15, 10)
    const floorGlowMat = new THREE.ShaderMaterial({
      vertexShader: VOLUMETRIC_VERTEX_SHADER,
      fragmentShader: FLOOR_GLOW_FS,
      uniforms: {
        uTime: sharedUniforms.uTime,
        uBurst: sharedUniforms.uBurst,
        uPrimaryCol: sharedUniforms.uPrimaryCol,
        uSecondaryCol: sharedUniforms.uSecondaryCol,
        uHighlightCol: sharedUniforms.uHighlightCol,
      },
      transparent: true,
      depthTest: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    })
    disposables.geometries.push(floorGlowGeo)
    disposables.materials.push(floorGlowMat)
    const floorGlowMesh = new THREE.Mesh(floorGlowGeo, floorGlowMat)
    floorGlowMesh.rotation.x = -Math.PI * 0.5
    floorGlowMesh.position.set(0, FLOOR_Y + 0.012, -0.45)
    floorGlowMesh.renderOrder = 1
    scene.add(floorGlowMesh)

    // ---- SEAMLESS DARK STUDIO CYCLORAMA + ARCHITECTURAL FRAMING ----
    const backdropGeo = new THREE.PlaneGeometry(34, 19)
    const backdropMat = new THREE.ShaderMaterial({
      vertexShader: VOLUMETRIC_VERTEX_SHADER,
      fragmentShader: VHS_BACKDROP_FS,
      uniforms: {
        uTime: sharedUniforms.uTime,
        uGlitch: sharedUniforms.uGlitch,
        uBurst: sharedUniforms.uBurst,
        uPrimaryCol: sharedUniforms.uPrimaryCol,
        uSecondaryCol: sharedUniforms.uSecondaryCol,
        uHighlightCol: sharedUniforms.uHighlightCol,
      },
      depthWrite: false,
      toneMapped: false,
    })
    disposables.geometries.push(backdropGeo)
    disposables.materials.push(backdropMat)
    const backdropMesh = new THREE.Mesh(backdropGeo, backdropMat)
    backdropMesh.position.set(0, 0.9, -8.8)
    backdropMesh.renderOrder = -2
    scene.add(backdropMesh)

    // Overhead dark studio lighting truss + 2 spotlight canisters + HDR lens discs
    const trussBar = new THREE.Mesh(unitGeos.box, shared.darkMetalMat)
    trussBar.scale.set(7.4, 0.12, 0.14)
    trussBar.position.set(0, 2.62, -2.15)
    scene.add(trussBar)

    const spotLensMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#c4b5fd').multiplyScalar(2.4),
      toneMapped: false,
    })
    disposables.materials.push(spotLensMat)

    const spotConfigs = [
      { x: 0.15, rotZ: 0.1 },
      { x: 1.75, rotZ: -0.22 },
    ] as const
    for (const sc of spotConfigs) {
      const can = new THREE.Group()
      can.position.set(sc.x, 2.48, -2.05)
      can.rotation.set(0.18, 0, sc.rotZ)

      const housing = new THREE.Mesh(unitGeos.cyl, shared.bezelMat)
      housing.scale.set(0.14, 0.28, 0.14)
      can.add(housing)

      const lens = new THREE.Mesh(unitGeos.cyl, spotLensMat)
      lens.scale.set(0.11, 0.02, 0.11)
      lens.position.y = -0.14
      can.add(lens)

      scene.add(can)
    }

    // 2 tall dark brutalist studio monolith columns far back-left & back-right for 3D parallax
    for (const colX of [-4.9, 4.9] as const) {
      const pillar = new THREE.Mesh(unitGeos.box, shared.bezelMat)
      pillar.scale.set(0.68, 8.0, 0.68)
      pillar.position.set(colX, FLOOR_Y + 4.0, -4.2)
      scene.add(pillar)
    }

    // ---- SCULPTED 4-LAYER LOW-OVERDRAW VOLUMETRIC FOG + SHARPER GOD RAYS + BOKEH DUST ----
    const smokeSpecs = [
      // 1. Backlit sanctuary mist behind monolith
      {
        w: 18,
        h: 6.4,
        pos: [0, FLOOR_Y + 2.35, -3.2] as const,
        rotX: 0,
        seed: 15.2,
        opacity: 0.32,
        speed: 0.55,
        mode: 0,
        order: 1,
      },
      // 2. Interleaved depth mist between monolith & flanks
      {
        w: 15,
        h: 4.0,
        pos: [0, FLOOR_Y + 1.2, -1.12] as const,
        rotX: 0,
        seed: 22.8,
        opacity: 0.26,
        speed: 0.66,
        mode: 2,
        order: 2,
      },
      // 3. Horizontal dry-ice floor mist pool
      {
        w: 20,
        h: 14,
        pos: [0, FLOOR_Y + 0.08, -0.25] as const,
        rotX: -Math.PI * 0.5,
        seed: 1.7,
        opacity: 0.36,
        speed: 0.78,
        mode: 1,
        order: 2,
      },
      ...(lowPower
        ? []
        : [
            // 4. Foreground low dry-ice tendrils
            {
              w: 13,
              h: 2.4,
              pos: [0, FLOOR_Y + 0.72, 0.92] as const,
              rotX: 0,
              seed: 31.4,
              opacity: 0.22,
              speed: 0.86,
              mode: 2,
              order: 5,
            },
          ]),
    ]

    for (const sp of smokeSpecs) {
      const smokeGeo = new THREE.PlaneGeometry(sp.w, sp.h)
      const smokeMat = new THREE.ShaderMaterial({
        vertexShader: VOLUMETRIC_VERTEX_SHADER,
        fragmentShader: VOLUMETRIC_SMOKE_FS,
        uniforms: {
          uTime: sharedUniforms.uTime,
          uBurst: sharedUniforms.uBurst,
          uFogDensity: sharedUniforms.uFogDensity,
          uFloorY: { value: FLOOR_Y },
          uLayerSeed: { value: sp.seed },
          uOpacity: { value: sp.opacity },
          uFogMode: { value: sp.mode },
          uSpeed: { value: sp.speed },
          uPrimaryCol: sharedUniforms.uPrimaryCol,
          uSecondaryCol: sharedUniforms.uSecondaryCol,
          uHighlightCol: sharedUniforms.uHighlightCol,
        },
        transparent: true,
        depthTest: true,
        depthWrite: false,
        blending: THREE.NormalBlending,
        side: THREE.DoubleSide,
        toneMapped: false,
      })
      disposables.geometries.push(smokeGeo)
      disposables.materials.push(smokeMat)
      const smokeMesh = new THREE.Mesh(smokeGeo, smokeMat)
      smokeMesh.position.set(sp.pos[0], sp.pos[1], sp.pos[2])
      smokeMesh.rotation.x = sp.rotX
      smokeMesh.renderOrder = sp.order
      scene.add(smokeMesh)
    }

    const beamSpecs = [
      // Center lavender-violet hero beam
      {
        topR: 0.38,
        botR: 4.1,
        h: 8.6,
        pos: [0.05, 2.95, -1.05] as const,
        rot: [0.08, 0, 0.08] as const,
        intensity: 0.24,
        col: new THREE.Color(0.42, 0.30, 1.0),
      },
      // Upper-right cobalt-cyan shaft
      {
        topR: 0.3,
        botR: 3.3,
        h: 8.2,
        pos: [1.8, 2.88, -1.55] as const,
        rot: [0.06, 0, -0.22] as const,
        intensity: 0.17,
        col: new THREE.Color(0.20, 0.56, 1.0),
      },
      ...(lowPower
        ? []
        : [
            // Lower-left warm acid-gold grazing rim beam
            {
              topR: 0.28,
              botR: 3.1,
              h: 8.0,
              pos: [-1.8, 2.78, -1.55] as const,
              rot: [0.05, 0, 0.24] as const,
              intensity: 0.14,
              col: new THREE.Color(0.92, 0.94, 0.22),
            },
          ]),
    ]
    for (const bm of beamSpecs) {
      const beamGeo = new THREE.CylinderGeometry(bm.topR, bm.botR, bm.h, 24, 1, true)
      const beamMat = new THREE.ShaderMaterial({
        vertexShader: VOLUMETRIC_VERTEX_SHADER,
        fragmentShader: GODRAY_BEAM_FS,
        uniforms: {
          uTime: sharedUniforms.uTime,
          uBurst: sharedUniforms.uBurst,
          uFogDensity: sharedUniforms.uFogDensity,
          uFloorY: { value: FLOOR_Y },
          uIntensity: { value: bm.intensity },
          uBeamCol: { value: bm.col },
          uHighlightCol: sharedUniforms.uHighlightCol,
        },
        transparent: true,
        depthTest: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        toneMapped: false,
      })
      disposables.geometries.push(beamGeo)
      disposables.materials.push(beamMat)
      const beamMesh = new THREE.Mesh(beamGeo, beamMat)
      beamMesh.position.set(bm.pos[0], bm.pos[1], bm.pos[2])
      beamMesh.rotation.set(bm.rot[0], bm.rot[1], bm.rot[2])
      beamMesh.renderOrder = 4
      scene.add(beamMesh)
    }

    const dustCount = lowPower ? 55 : 110
    const dustPositions = new Float32Array(dustCount * 3)
    const dustScale = new Float32Array(dustCount)
    const dustPhase = new Float32Array(dustCount)
    const dustColorType = new Float32Array(dustCount)
    const dustShapeType = new Float32Array(dustCount)
    const dustDrift = new Float32Array(dustCount * 3)
    const pseudoRnd = (seed: number) => {
      const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453123
      return s - Math.floor(s)
    }
    for (let i = 0; i < dustCount; i++) {
      dustPositions[i * 3] = (pseudoRnd(i * 1.17 + 0.3) - 0.5) * 8.8
      dustPositions[i * 3 + 1] = -1.4 + pseudoRnd(i * 2.41 + 0.9) * 3.9
      dustPositions[i * 3 + 2] = -2.8 + pseudoRnd(i * 3.73 + 1.5) * 4.6
      dustScale[i] = 0.65 + pseudoRnd(i * 4.19) * 1.15
      dustPhase[i] = pseudoRnd(i * 5.07) * Math.PI * 2
      dustColorType[i] = pseudoRnd(i * 6.31)
      dustShapeType[i] = pseudoRnd(i * 10.17)
      dustDrift[i * 3] = (pseudoRnd(i * 7.13) - 0.5) * 0.14
      dustDrift[i * 3 + 1] = 0.03 + pseudoRnd(i * 8.27) * 0.09
      dustDrift[i * 3 + 2] = pseudoRnd(i * 9.43)
    }
    const dustGeo = new THREE.BufferGeometry()
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3))
    dustGeo.setAttribute('aScale', new THREE.BufferAttribute(dustScale, 1))
    dustGeo.setAttribute('aPhase', new THREE.BufferAttribute(dustPhase, 1))
    dustGeo.setAttribute('aColorType', new THREE.BufferAttribute(dustColorType, 1))
    dustGeo.setAttribute('aShapeType', new THREE.BufferAttribute(dustShapeType, 1))
    dustGeo.setAttribute('aDrift', new THREE.BufferAttribute(dustDrift, 3))
    const dustMat = new THREE.ShaderMaterial({
      vertexShader: BOKEH_DUST_VS,
      fragmentShader: BOKEH_DUST_FS,
      uniforms: {
        uTime: sharedUniforms.uTime,
        uBurst: sharedUniforms.uBurst,
        uPixelRatio: { value: renderer.getPixelRatio() },
        uPrimaryCol: sharedUniforms.uPrimaryCol,
        uSecondaryCol: sharedUniforms.uSecondaryCol,
        uHighlightCol: sharedUniforms.uHighlightCol,
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    })
    disposables.geometries.push(dustGeo)
    disposables.materials.push(dustMat)
    const dustPoints = new THREE.Points(dustGeo, dustMat)
    dustPoints.renderOrder = 6
    scene.add(dustPoints)

    // ---- SOLE 3D SCENE: 3-CLUSTER ASYMMETRIC GALLERY CRT COMPOSITION ----
    const studioScreens: CRTInteractiveScreen[] = []
    const studioGroup = new THREE.Group()
    scene.add(studioGroup)

    interface StudioMonitorSpec {
      pos: readonly [number, number]
      rotX?: number
      rotY: number
      rotZ?: number
      w: number
      h: number
      d: number
      ch: number
      led: string
      haloCol: string
      tint: readonly [number, number, number]
      bootDelay: number
      fogAmount: number
      cap: number
      stackOn: number
      withAntennas?: boolean
      yLift?: number
    }

    const studioSpecs: StudioMonitorSpec[] = [
      // 0..2: Center Hero Monolith (3-tier spire)
      {
        pos: [0.0, -1.35],
        rotY: 0.02,
        w: 1.72,
        h: 1.4,
        d: 1.06,
        ch: 0,
        led: '#effa26',
        haloCol: '#a78bfa',
        tint: [1.0, 0.99, 1.04],
        bootDelay: 0.0,
        fogAmount: 0.07,
        cap: 0,
        stackOn: -1,
      },
      {
        pos: [-0.08, -1.42],
        rotY: -0.06,
        rotZ: -0.016,
        w: 1.42,
        h: 1.16,
        d: 0.92,
        ch: 1,
        led: '#7a94ff',
        haloCol: '#c4b5fd',
        tint: [0.98, 1.0, 1.05],
        bootDelay: 0.1,
        fogAmount: 0.06,
        cap: 1,
        stackOn: 0,
      },
      {
        pos: [0.06, -1.46],
        rotY: 0.08,
        rotZ: 0.02,
        w: 1.08,
        h: 0.88,
        d: 0.78,
        ch: 2,
        led: '#effa26',
        haloCol: '#e9d5ff',
        tint: [1.03, 1.02, 0.98],
        bootDelay: 0.22,
        fogAmount: 0.05,
        cap: 2,
        stackOn: 1,
        withAntennas: true,
      },
      // 3..5: Left Flanking Cluster (negative-space gap from center for rim light & mist)
      {
        pos: [-1.96, -0.82],
        rotY: 0.36,
        w: 1.48,
        h: 1.22,
        d: 0.96,
        ch: 3,
        led: '#effa26',
        haloCol: '#facc15',
        tint: [1.04, 1.02, 0.94],
        bootDelay: 0.08,
        fogAmount: 0.05,
        cap: 3,
        stackOn: -1,
      },
      {
        pos: [-2.0, -0.88],
        rotY: 0.44,
        rotZ: -0.028,
        w: 1.18,
        h: 0.98,
        d: 0.82,
        ch: 4,
        led: '#a0b4ff',
        haloCol: '#a78bfa',
        tint: [0.98, 0.97, 1.06],
        bootDelay: 0.2,
        fogAmount: 0.04,
        cap: 4,
        stackOn: 3,
      },
      {
        pos: [-3.12, 0.1],
        rotY: 0.62,
        w: 1.12,
        h: 0.92,
        d: 0.8,
        ch: 1,
        led: '#effa26',
        haloCol: '#facc15',
        tint: [1.04, 1.01, 0.95],
        bootDelay: 0.16,
        fogAmount: 0.02,
        cap: STATIC_CHANNEL_INDEX,
        stackOn: -1,
      },
      // 6..7: Right Flanking Cluster (asymmetric counterpoint)
      {
        pos: [1.92, -0.88],
        rotY: -0.34,
        w: 1.46,
        h: 1.2,
        d: 0.96,
        ch: 5,
        led: '#7a94ff',
        haloCol: '#38bdf8',
        tint: [0.94, 1.0, 1.06],
        bootDelay: 0.12,
        fogAmount: 0.05,
        cap: 5,
        stackOn: -1,
      },
      {
        pos: [1.98, -0.94],
        rotY: -0.42,
        rotZ: 0.025,
        w: 1.2,
        h: 0.98,
        d: 0.84,
        ch: 0,
        led: '#effa26',
        haloCol: '#a855f7',
        tint: [1.01, 0.98, 1.04],
        bootDelay: 0.26,
        fogAmount: 0.04,
        cap: 6,
        stackOn: 6,
      },
      ...(lowPower
        ? []
        : [
            // 8: Right Mini-Crown with antennas
            {
              pos: [1.86, -0.98] as const,
              rotY: -0.24,
              rotZ: -0.026,
              w: 0.88,
              h: 0.74,
              d: 0.66,
              ch: 3,
              led: '#7a94ff',
              haloCol: '#818cf8',
              tint: [0.97, 1.0, 1.06] as const,
              bootDelay: 0.36,
              fogAmount: 0.04,
              cap: 9,
              stackOn: 7,
              withAntennas: true,
            },
            // 9: Far-Right Forward CRT
            {
              pos: [3.08, 0.06] as const,
              rotY: -0.6,
              w: 1.16,
              h: 0.94,
              d: 0.82,
              ch: 2,
              led: '#7a94ff',
              haloCol: '#38bdf8',
              tint: [0.95, 1.01, 1.06] as const,
              bootDelay: 0.18,
              fogAmount: 0.02,
              cap: 8,
              stackOn: -1,
            },
            // 10: Foreground-Left Tilted Reference CRT in negative-space gap
            {
              pos: [-1.06, 0.34] as const,
              rotX: -0.14,
              rotY: 0.24,
              w: 0.88,
              h: 0.72,
              d: 0.66,
              ch: 5,
              led: '#effa26',
              haloCol: '#facc15',
              tint: [1.04, 1.02, 0.96] as const,
              bootDelay: 0.42,
              fogAmount: 0.02,
              cap: 11,
              stackOn: -1,
              yLift: 0.03,
            },
          ]),
    ]

    let disposed = false
    const texLoader = new THREE.TextureLoader()
    const captureTextures: Array<THREE.Texture | null> = Array(
      CRT_CAPTURES.length
    ).fill(null)
    const builtMonitors: Array<{ topY: number }> = []

    studioSpecs.forEach((spec, idx) => {
      const clickBurst = { value: 0 }
      const hoverUniform = { value: 0 }
      const haloHoverUniform = { value: 0 }
      const haloBurstUniform = { value: 0 }
      const captureIndex = spec.cap % TOTAL_CRT_CHANNELS

      const mat = new THREE.ShaderMaterial({
        vertexShader: CRT_SCREEN_VS,
        fragmentShader: MONITOR_CRT_FS,
        uniforms: {
          uTime: sharedUniforms.uTime,
          uChannel: { value: spec.ch },
          uGlitch: sharedUniforms.uGlitch,
          uBurst: clickBurst,
          uIntro: sharedUniforms.uIntro,
          uBootDelay: { value: spec.bootDelay },
          uHover: hoverUniform,
          uFogAmount: { value: spec.fogAmount },
          uTint: { value: new THREE.Vector3(spec.tint[0], spec.tint[1], spec.tint[2]) },
          uHasImage: { value: 0 },
          uSignalMode: { value: captureIndex === STATIC_CHANNEL_INDEX ? 1 : 0 },
          uImageAspect: { value: 16 / 9 },
          uImageTex: { value: fallbackTex },
          uPrimaryCol: sharedUniforms.uPrimaryCol,
          uSecondaryCol: sharedUniforms.uSecondaryCol,
          uHighlightCol: sharedUniforms.uHighlightCol,
        },
        toneMapped: false,
      })
      disposables.materials.push(mat)

      const haloMat = new THREE.ShaderMaterial({
        vertexShader: VOLUMETRIC_VERTEX_SHADER,
        fragmentShader: SCREEN_HALO_FS,
        uniforms: {
          uTime: sharedUniforms.uTime,
          uIntro: sharedUniforms.uIntro,
          uBootDelay: { value: spec.bootDelay },
          uHover: haloHoverUniform,
          uBurst: haloBurstUniform,
          uHaloCol: { value: new THREE.Color(spec.haloCol) },
        },
        transparent: true,
        depthTest: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      })
      disposables.materials.push(haloMat)

      const tv = buildCRTMonitorRig({
        width: spec.w,
        height: spec.h,
        depth: spec.d,
        ledColor: spec.led,
        withAntennas: spec.withAntennas,
        screenMat: mat,
        haloMat,
        shared,
        unitGeos,
        disposables,
      })

      const yPos =
        spec.stackOn >= 0 && builtMonitors[spec.stackOn]
          ? builtMonitors[spec.stackOn].topY + tv.halfHeight - 0.025
          : FLOOR_Y + tv.halfHeight + (spec.yLift ?? 0)
      builtMonitors.push({ topY: yPos + tv.halfHeight })

      tv.group.position.set(spec.pos[0], yPos, spec.pos[1])
      tv.group.rotation.set(spec.rotX ?? 0, spec.rotY, spec.rotZ ?? 0)
      studioGroup.add(tv.group)

      studioScreens.push({
        mesh: tv.screenMesh,
        burstUniform: clickBurst,
        hoverUniform,
        haloHoverUniform,
        haloBurstUniform,
        material: mat,
        captureIndex,
        channelIndex: spec.ch,
        nextSwitchAt: 3.2 + pseudoRnd(idx * 3.71 + 1.9) * 8.5,
        switchSeed: idx * 17.3 + 2.1,
      })
    })

    const applyCaptureToScreen = (
      screen: CRTInteractiveScreen,
      captureIndex: number
    ) => {
      const mat = screen.material
      if (captureIndex === STATIC_CHANNEL_INDEX) {
        mat.uniforms.uSignalMode.value = 1
        mat.uniforms.uHasImage.value = 0
        return
      }
      const texture = captureTextures[captureIndex]
      mat.uniforms.uSignalMode.value = 0
      if (!texture) return
      mat.uniforms.uImageTex.value = texture
      mat.uniforms.uImageAspect.value =
        texture.image && texture.image.height
          ? texture.image.width / texture.image.height
          : 16 / 9
      mat.uniforms.uHasImage.value = 1
    }

    // Load each distinct capture once, then reuse it across all CRT materials.
    CRT_CAPTURES.forEach((capturePath, captureIndex) => {
      texLoader.load(mediaUrl(capturePath), (tex) => {
        if (disposed) {
          tex.dispose()
          return
        }
        tex.colorSpace = THREE.SRGBColorSpace
        tex.minFilter = lowPower
          ? THREE.LinearFilter
          : THREE.LinearMipmapLinearFilter
        tex.magFilter = THREE.LinearFilter
        tex.anisotropy = Math.min(
          lowPower ? 1 : 4,
          renderer.capabilities.getMaxAnisotropy()
        )
        tex.generateMipmaps = !lowPower
        disposables.textures.push(tex)
        captureTextures[captureIndex] = tex
        studioScreens.forEach((screen) => {
          if (screen.captureIndex === captureIndex) {
            applyCaptureToScreen(screen, captureIndex)
          }
        })
      })
    })

    // 3 organic, slack-curved coaxial studio cables + floor power/signal splitter box
    const cableCurves = [
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-2.1, FLOOR_Y + 0.02, -0.78),
        new THREE.Vector3(-1.45, FLOOR_Y + 0.018, 0.06),
        new THREE.Vector3(-0.42, FLOOR_Y + 0.018, 0.36),
        new THREE.Vector3(0.65, FLOOR_Y + 0.02, 0.52),
      ]),
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(2.96, FLOOR_Y + 0.02, 0.02),
        new THREE.Vector3(2.18, FLOOR_Y + 0.018, 0.44),
        new THREE.Vector3(1.24, FLOOR_Y + 0.018, 0.24),
        new THREE.Vector3(0.65, FLOOR_Y + 0.02, 0.52),
      ]),
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.02, FLOOR_Y + 0.02, -1.2),
        new THREE.Vector3(0.28, FLOOR_Y + 0.018, -0.32),
        new THREE.Vector3(0.48, FLOOR_Y + 0.018, 0.14),
        new THREE.Vector3(0.65, FLOOR_Y + 0.02, 0.52),
      ]),
    ]
    for (const curve of cableCurves) {
      const cableGeo = new THREE.TubeGeometry(curve, 24, 0.02, 6, false)
      disposables.geometries.push(cableGeo)
      scene.add(new THREE.Mesh(cableGeo, shared.rubberMat))
    }

    const splitterBox = new THREE.Mesh(unitGeos.box, shared.bezelMat)
    splitterBox.scale.set(0.22, 0.065, 0.16)
    splitterBox.position.set(0.65, FLOOR_Y + 0.032, 0.52)
    splitterBox.rotation.y = 0.28
    scene.add(splitterBox)

    const splitterLedMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#effa26').multiplyScalar(2.2),
      toneMapped: false,
    })
    disposables.materials.push(splitterLedMat)
    const splitterLed = new THREE.Mesh(unitGeos.sphere, splitterLedMat)
    splitterLed.scale.setScalar(0.012)
    splitterLed.position.set(0.68, FLOOR_Y + 0.066, 0.55)
    scene.add(splitterLed)

    const screenMeshes = studioScreens.map((screen) => screen.mesh)
    let hoveredScreen: CRTInteractiveScreen | null = null
    let lastCursorPointer = false

    let smoothCamX = 0
    let smoothCamY = 0.12
    let lastTimeMs = 0
    let lastRenderMs = 0
    let rafId = 0
    let paused = document.hidden
    let lost = false

    const renderLoop = (nowMs: number) => {
      if (disposed || paused || lost) {
        rafId = 0
        return
      }

      const rawDt = lastTimeMs > 0 ? (nowMs - lastTimeMs) * 0.001 : 0.016
      lastTimeMs = nowMs
      const dt = Math.min(0.05, Math.max(0.001, rawDt))

      const st = stateRef.current
      sharedUniforms.uTime.value += dt
      sharedUniforms.uGlitch.value = THREE.MathUtils.lerp(
        sharedUniforms.uGlitch.value,
        st.glitch,
        1 - Math.exp(-8 * dt)
      )
      st.burst *= Math.pow(0.05, dt)
      if (st.burst < 0.002) st.burst = 0
      sharedUniforms.uBurst.value = st.burst

      if (st.intro < 1) {
        st.intro = Math.min(1, st.intro + dt * 0.95)
      }
      sharedUniforms.uIntro.value = st.intro

      // Subtle CRT-synced live ambient light shimmer
      const tNow = sharedUniforms.uTime.value
      const burstBoost = 1 + st.burst * 0.4
      centerScreenLight.intensity =
        (2.8 + Math.sin(tNow * 14.0) * 0.22 + Math.sin(tNow * 5.2) * 0.14) * burstBoost
      acidGlow.intensity = (2.8 + Math.sin(tNow * 7.5 + 1.3) * 0.24) * burstBoost
      violetGlow.intensity = (3.2 + Math.cos(tNow * 8.4 + 0.6) * 0.26) * burstBoost

      const targetX = (st.mouseX - 0.5) * 1.45
      const targetY = 0.12 + (0.5 - st.mouseY) * 0.46
      const damp = 1 - Math.exp(-6.5 * dt)
      smoothCamX += (targetX - smoothCamX) * damp
      smoothCamY += (targetY - smoothCamY) * damp

      camera.position.set(smoothCamX, smoothCamY, 6.1)
      camera.lookAt(0, 0.02, -0.85)

      // Smooth hover detection (only raycast when pointer moved or click pending)
      if (st.pointerDirty || st.clickPending) {
        st.pointerDirty = false
        pointerNdc.set(st.mouseX * 2 - 1, 1 - st.mouseY * 2)
        camera.updateMatrixWorld()
        scene.updateMatrixWorld(true)
        raycaster.setFromCamera(pointerNdc, camera)
        const hit = raycaster.intersectObjects(screenMeshes, false)[0]
        hoveredScreen = hit
          ? studioScreens.find((screen) => screen.mesh === hit.object) ?? null
          : null

        const isPointer = hoveredScreen !== null
        if (isPointer !== lastCursorPointer) {
          lastCursorPointer = isPointer
          const vp = viewportRef.current
          if (vp) {
            vp.classList.toggle('cursor-pointer', isPointer)
            vp.classList.toggle('cursor-grab', !isPointer)
          }
        }
      }

      if (st.clickPending) {
        st.clickPending = false
        if (hoveredScreen) {
          hoveredScreen.burstUniform.value = 1.95
          hoveredScreen.haloBurstUniform.value = 1.95
          const nextCapture =
            (hoveredScreen.captureIndex + 1) % TOTAL_CRT_CHANNELS
          hoveredScreen.captureIndex = nextCapture
          applyCaptureToScreen(hoveredScreen, nextCapture)
          hoveredScreen.nextSwitchAt = tNow + 6.5
        }
      }

      const hoverDamp = 1 - Math.exp(-10 * dt)
      const burstDecay = Math.pow(0.045, dt)
      let anyScreenBurst = false
      for (let i = 0; i < studioScreens.length; i++) {
        const screen = studioScreens[i]

        // Autonomous organic CRT channel switching after intro boot completes
        if (st.intro >= 0.99 && tNow >= screen.nextSwitchAt) {
          if (screen === hoveredScreen) {
            screen.nextSwitchAt = tNow + 2.2
          } else {
            let staticCount = 0
            for (let j = 0; j < studioScreens.length; j++) {
              if (studioScreens[j].captureIndex === STATIC_CHANNEL_INDEX) {
                staticCount++
              }
            }
            screen.switchSeed += 1.37
            const pick = pseudoRnd(screen.switchSeed + i * 7.13)
            let nextSlot: number
            if (
              pick < 0.18 &&
              screen.captureIndex !== STATIC_CHANNEL_INDEX &&
              staticCount < 2
            ) {
              nextSlot = STATIC_CHANNEL_INDEX
            } else {
              nextSlot = Math.floor(
                pseudoRnd(screen.switchSeed * 2.13 + i * 5.7) *
                  CRT_CAPTURES.length
              )
              if (nextSlot === screen.captureIndex) {
                nextSlot = (nextSlot + 1) % CRT_CAPTURES.length
              }
            }
            screen.captureIndex = nextSlot
            applyCaptureToScreen(screen, nextSlot)
            screen.burstUniform.value = 1.45
            screen.haloBurstUniform.value = 1.45
            screen.nextSwitchAt =
              tNow + 5.0 + pseudoRnd(screen.switchSeed * 3.1 + i) * 9.5
          }
        }

        screen.burstUniform.value *= burstDecay
        if (screen.burstUniform.value < 0.002) screen.burstUniform.value = 0
        else anyScreenBurst = true
        screen.haloBurstUniform.value = screen.burstUniform.value

        const targetHover = screen === hoveredScreen ? 1 : 0
        screen.hoverUniform.value +=
          (targetHover - screen.hoverUniform.value) * hoverDamp
        screen.haloHoverUniform.value = screen.hoverUniform.value
      }

      const isActiveMotion =
        st.burst > 0.01 ||
        anyScreenBurst ||
        st.intro < 0.99 ||
        Math.abs(targetX - smoothCamX) > 0.008 ||
        Math.abs(targetY - smoothCamY) > 0.008 ||
        Math.abs(sharedUniforms.uGlitch.value - st.glitch) > 0.005

      if (isActiveMotion || lastRenderMs === 0 || nowMs - lastRenderMs >= 32) {
        lastRenderMs = nowMs
        if (composer) {
          composer.render()
        } else {
          renderer.render(scene, camera)
        }
      }

      rafId = requestAnimationFrame(renderLoop)
    }

    const startLoop = () => {
      if (!disposed && !paused && !lost && rafId === 0) {
        lastTimeMs = 0
        rafId = requestAnimationFrame(renderLoop)
      }
    }

    const stopLoop = () => {
      if (rafId !== 0) {
        cancelAnimationFrame(rafId)
        rafId = 0
      }
    }

    const onVisibilityChange = () => {
      paused = document.hidden
      if (paused) stopLoop()
      else startLoop()
    }

    const onContextLost = (e: Event) => {
      e.preventDefault()
      lost = true
      setContextLost(true)
      stopLoop()
    }

    const onContextRestored = () => {
      lost = false
      setContextLost(false)
      startLoop()
    }

    let roTimer = 0
    let ro: ResizeObserver | null = null
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => {
        if (roTimer) window.clearTimeout(roTimer)
        roTimer = window.setTimeout(() => {
          if (disposed || !host) return
          const w = Math.max(host.clientWidth, 320)
          const h = Math.max(host.clientHeight, 220)
          camera.aspect = w / h
          camera.updateProjectionMatrix()
          renderer.setSize(w, h, false)
          if (composer) {
            composer.setSize(w, h)
            bloomPass?.resolution.set(
              Math.max(160, Math.floor(w * 0.5)),
              Math.max(110, Math.floor(h * 0.5))
            )
          }
        }, 120)
      })
      ro.observe(host)
    }

    document.addEventListener('visibilitychange', onVisibilityChange)
    renderer.domElement.addEventListener('webglcontextlost', onContextLost, false)
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored, false)
    startLoop()

    return () => {
      disposed = true
      stopLoop()
      if (roTimer) window.clearTimeout(roTimer)
      ro?.disconnect()
      document.removeEventListener('visibilitychange', onVisibilityChange)
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost)
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored)
      for (const geo of disposables.geometries) geo.dispose()
      for (const mat of disposables.materials) mat.dispose()
      for (const tex of disposables.textures) tex.dispose()
      shared.dispose()
      bloomPass?.dispose()
      outputPass?.dispose()
      composer?.dispose()
      renderer.dispose()
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement)
      }
    }
  }, [inView, webglOk])

  const handlePointer = (clientX: number, clientY: number) => {
    const rect = hostRef.current?.getBoundingClientRect()
    if (!rect || rect.width <= 0 || rect.height <= 0) return
    stateRef.current.mouseX = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width))
    stateRef.current.mouseY = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height))
    stateRef.current.pointerDirty = true
  }

  const handleTriggerBurst = (clientX: number, clientY: number) => {
    handlePointer(clientX, clientY)
    stateRef.current.burst = 1.0
    stateRef.current.clickPending = true
    playHoverTick(soundEnabled)
  }

  return (
    <div ref={containerRef} data-testid="reminiscencia-crt-studio">
      <LiquidGlassPanel
        accentHex={project.theme.accentHex}
        tint={0.44}
        blur={7}
        className="overflow-hidden rounded-3xl p-4 sm:p-6"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 right-10 h-56 w-56 rounded-full opacity-25 blur-3xl"
          style={{ background: project.theme.accentHex }}
        />

        <PanelTitle
          accentHex={project.theme.accentHex}
          size="compact"
          showRule={false}
          className="relative z-10 mb-5"
        >
          {project.interactiveLab.title[lang]}
        </PanelTitle>

        {/* 3D CRT Studio Viewport */}
        <div
          ref={viewportRef}
          data-glass-skip=""
          data-cursor="ORBIT"
          style={{
            touchAction: 'pan-y',
            boxShadow: `inset 0 0 0 1px rgba(255,255,255,0.06), 0 0 36px -14px ${project.theme.glowRgba}`,
          }}
          onMouseMove={(e) => handlePointer(e.clientX, e.clientY)}
          onTouchMove={(e) => {
            if (e.touches[0]) {
              handlePointer(e.touches[0].clientX, e.touches[0].clientY)
            }
          }}
          onClick={(e) => handleTriggerBurst(e.clientX, e.clientY)}
          className="portfolio-panel-shadow relative z-10 aspect-[16/9] w-full cursor-grab overflow-hidden rounded-xl border border-white/[0.12] bg-[#020108] active:cursor-grabbing"
        >
          {(!inView || !webglOk || contextLost) && (
            <img
              src={mediaUrl('/media/projects/reminiscencia/cyber-hall.webp')}
              alt={project.title}
              className="absolute inset-0 h-full w-full object-cover opacity-80"
            />
          )}
          <div
            ref={hostRef}
            className="pointer-events-none absolute inset-0 h-full w-full"
          />
          <div
            aria-hidden="true"
            style={{
              backgroundImage:
                'repeating-linear-gradient(0deg, rgba(0, 0, 0, 0.24) 0px, rgba(0, 0, 0, 0.24) 1px, transparent 1px, transparent 3px)',
            }}
            className="pointer-events-none absolute inset-0 opacity-65"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_46%,rgba(2,1,8,0.74)_100%)]"
          />
        </div>

        {/* Footer Instructions */}
        <div className="relative z-10 mt-4">
          <p className="max-w-xl text-xs leading-relaxed text-zinc-400">
            {lang === 'en'
              ? 'Move to orbit the CRT Studio. Click any television to cycle its memory capture and trigger a VHS static burst.'
              : 'Mueve el cursor para orbitar el Estudio CRT. Haz clic en cualquier televisor para cambiar su captura y activar un pulso de estática VHS.'}
          </p>
        </div>
      </LiquidGlassPanel>
    </div>
  )
}
