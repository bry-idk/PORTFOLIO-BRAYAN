export const STUDIO_DESK_Y = -0.82

export interface Transform3D {
  position: [number, number, number]
  rotation: [number, number, number]
  scale: number
}

export interface ActNarrativeState {
  activeAct: 0 | 1 | 2
  actOpacities: [number, number, number]
  actProgress: number
}

export interface PalenqueChoreographyFrame {
  macbook: Transform3D & { lidOpenRatio: number; visible: boolean }
  iphone: Transform3D & { visible: boolean }
  quest3: Transform3D & { visible: boolean }
  xboxSetup: Transform3D & { visible: boolean }
  surfaceOpacity: number
  camera: {
    position: [number, number, number]
    target: [number, number, number]
    fov: number
  }
  rimLightAngle: number
  narrative: ActNarrativeState
}

export interface ScrollActDescriptor {
  indexLabel: string
  kicker: { en: string; es: string }
  title: { en: string; es: string }
  shortTitle: { en: string; es: string }
  body: { en: string; es: string }
  deviceTag: { en: string; es: string }
}

export const PALENQUE_SCROLL_ACTS: readonly [
  ScrollActDescriptor,
  ScrollActDescriptor,
  ScrollActDescriptor,
] = [
  {
    indexLabel: '01',
    kicker: { en: 'MULTI-PLATFORM', es: 'MULTIPLATAFORMA' },
    title: { en: 'Sanctuary in Motion', es: 'El Santuario en Escena' },
    shortTitle: { en: 'Sanctuary in Motion', es: 'Santuario en Escena' },
    body: {
      en: 'Unity 6 lighting and PBR craft bring San Basilio de Palenque to life with luminous depth and historical reverence.',
      es: 'Iluminación en Unity 6 y materiales PBR dan vida a San Basilio de Palenque con profundidad lumínica y rigor histórico.',
    },
    deviceTag: { en: 'MacBook Pro 16"', es: 'MacBook Pro 16"' },
  },
  {
    indexLabel: '02',
    kicker: { en: 'MOBILE EDITION', es: 'EDICIÓN MÓVIL' },
    title: { en: 'Every World, Razor Sharp', es: 'Cada Mundo en Alta Definición' },
    shortTitle: { en: 'Every World, Razor Sharp', es: 'Mundos en Alta Definición' },
    body: {
      en: 'Adaptive HDR lighting and tactile mobile controls scale fluidly from golden sunlit groves to bioluminescent night ruins.',
      es: 'Iluminación HDR adaptativa y controles táctiles fluidos desde bosques dorados hasta ruinas nocturnas bioluminiscentes.',
    },
    deviceTag: { en: 'iPhone Pro · 19.5:9', es: 'iPhone Pro · 19.5:9' },
  },
  {
    indexLabel: '03',
    kicker: { en: 'FULL ECOSYSTEM', es: 'ECOSISTEMA COMPLETO' },
    title: { en: 'Built for Immersion', es: 'Diseñado para Inmersión' },
    shortTitle: { en: 'Built for Immersion', es: 'Inmersión Total' },
    body: {
      en: 'One living heritage world scaling across MacBook, iPhone, Meta Quest 3, and Xbox Series S on crisp 4K OLED displays.',
      es: 'Un mismo mundo vivo escalando entre MacBook, iPhone, Meta Quest 3 y Xbox Series S sobre pantallas OLED 4K.',
    },
    deviceTag: {
      en: 'PC · Mobile · VR · Console',
      es: 'PC · Móvil · VR · Consola',
    },
  },
] as const

const ACT1_END = 0.34
const ACT2_END = 0.66

const BASE_CAMERA_FOV = 38
const MOBILE_ASPECT_START = 0.85
const MOBILE_ASPECT_SPAN = 0.4
const MOBILE_FOV_BOOST = 6
const MOBILE_Z_PULLBACK_SINGLE = 3.25
const MOBILE_Z_PULLBACK_FULL = 1.95

interface Keyframe<T> {
  p: number
  v: T
}

function clamp01(value: number): number {
  return value < 0 ? 0 : value > 1 ? 1 : value
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

function smoothstep01(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / Math.max(1e-5, edge1 - edge0))
  return t * t * (3 - 2 * t)
}

/**
 * Exponential frame-rate independent damping (`damp`).
 */
export function dampValue(
  current: number,
  target: number,
  lambda: number,
  dt: number
): number {
  const safeDt = Math.max(0, Math.min(0.1, dt))
  return lerp(current, target, 1 - Math.exp(-lambda * safeDt))
}

/**
 * Shape-preserving monotonic cubic (Fritsch–Carlson PCHIP) for scalar keyframe tracks.
 */
function sampleMonotonicScalarTrack(
  keys: readonly Keyframe<number>[],
  p: number
): number {
  const n = keys.length
  if (n === 0) return 0
  if (n === 1) return keys[0].v
  if (p <= keys[0].p) return keys[0].v
  if (p >= keys[n - 1].p) return keys[n - 1].v

  let seg = 0
  for (let i = 0; i < n - 1; i++) {
    if (p >= keys[i].p && p <= keys[i + 1].p) {
      seg = i
      break
    }
  }

  const h: number[] = []
  const delta: number[] = []
  for (let i = 0; i < n - 1; i++) {
    const dx = Math.max(1e-5, keys[i + 1].p - keys[i].p)
    h.push(dx)
    delta.push((keys[i + 1].v - keys[i].v) / dx)
  }

  const d: number[] = new Array<number>(n).fill(0)
  d[0] = delta[0]
  d[n - 1] = delta[n - 2]

  for (let i = 1; i < n - 1; i++) {
    if (delta[i - 1] * delta[i] <= 0) {
      d[i] = 0
    } else {
      const w1 = 2 * h[i] + h[i - 1]
      const w2 = h[i] + 2 * h[i - 1]
      d[i] = (w1 + w2) / (w1 / delta[i - 1] + w2 / delta[i])
    }
  }

  const x0 = keys[seg].p
  const hSeg = h[seg]
  const t = (p - x0) / hSeg
  const t2 = t * t
  const t3 = t2 * t

  const h00 = 2 * t3 - 3 * t2 + 1
  const h10 = t3 - 2 * t2 + t
  const h01 = -2 * t3 + 3 * t2
  const h11 = t3 - t2

  return (
    h00 * keys[seg].v +
    h10 * hSeg * d[seg] +
    h01 * keys[seg + 1].v +
    h11 * hSeg * d[seg + 1]
  )
}

function sampleVec3Track(
  keys: readonly Keyframe<readonly [number, number, number]>[],
  p: number
): [number, number, number] {
  const x = sampleMonotonicScalarTrack(
    keys.map((k) => ({ p: k.p, v: k.v[0] })),
    p
  )
  const y = sampleMonotonicScalarTrack(
    keys.map((k) => ({ p: k.p, v: k.v[1] })),
    p
  )
  const z = sampleMonotonicScalarTrack(
    keys.map((k) => ({ p: k.p, v: k.v[2] })),
    p
  )
  return [x, y, z]
}

// --- ACT 1 (0.00 -> 0.34): MacBook Pro 16" grounded on surface -> Act 3 Left Desk Wing ---
const MACBOOK_POS_TRACK: readonly Keyframe<readonly [number, number, number]>[] = [
  { p: 0.0, v: [0.0, STUDIO_DESK_Y + 0.04, -0.35] },
  { p: 0.18, v: [0.0, STUDIO_DESK_Y + 0.046, -0.05] },
  { p: 0.32, v: [-0.24, STUDIO_DESK_Y + 0.046, -0.08] },
  { p: 0.48, v: [-2.45, -0.2, -1.65] },
  { p: 0.78, v: [-1.7, STUDIO_DESK_Y + 0.044, 0.18] },
  { p: 1.0, v: [-1.7, STUDIO_DESK_Y + 0.044, 0.18] },
]

const MACBOOK_ROT_TRACK: readonly Keyframe<readonly [number, number, number]>[] = [
  { p: 0.0, v: [-0.08, 0.38, 0.0] },
  { p: 0.18, v: [0.0, 0.08, 0.0] },
  { p: 0.32, v: [0.0, -0.14, 0.0] },
  { p: 0.48, v: [0.04, 0.36, 0.0] },
  { p: 0.78, v: [0.0, 0.36, 0.0] },
  { p: 1.0, v: [0.0, 0.36, 0.0] },
]

const MACBOOK_SCALE_TRACK: readonly Keyframe<number>[] = [
  { p: 0.0, v: 0.74 },
  { p: 0.18, v: 0.82 },
  { p: 0.32, v: 0.8 },
  { p: 0.48, v: 0.52 },
  { p: 0.78, v: 0.5 },
  { p: 1.0, v: 0.5 },
]

const MACBOOK_LID_TRACK: readonly Keyframe<number>[] = [
  { p: 0.0, v: 0.08 },
  { p: 0.14, v: 0.92 },
  { p: 0.32, v: 0.98 },
  { p: 0.66, v: 1.0 },
  { p: 1.0, v: 1.0 },
]

// --- ACT 2 (0.34 -> 0.66): iPhone Pro Hero -> Act 3 Propped Right Foreground ---
const IPHONE_POS_TRACK: readonly Keyframe<readonly [number, number, number]>[] = [
  { p: 0.24, v: [3.8, -0.28, -0.8] },
  { p: 0.44, v: [0.04, 0.0, 0.22] },
  { p: 0.58, v: [-0.04, 0.02, 0.22] },
  { p: 0.8, v: [1.62, STUDIO_DESK_Y + 0.252, 0.74] },
  { p: 1.0, v: [1.62, STUDIO_DESK_Y + 0.252, 0.74] },
]

const IPHONE_ROT_TRACK: readonly Keyframe<readonly [number, number, number]>[] = [
  { p: 0.24, v: [-0.12, -0.58, -0.1] },
  { p: 0.44, v: [-0.05, -0.14, 0.04] },
  { p: 0.58, v: [-0.03, 0.14, -0.04] },
  { p: 0.8, v: [-0.46, -0.36, 0.0] },
  { p: 1.0, v: [-0.46, -0.36, 0.0] },
]

const IPHONE_SCALE_TRACK: readonly Keyframe<number>[] = [
  { p: 0.24, v: 0.74 },
  { p: 0.44, v: 1.08 },
  { p: 0.58, v: 1.1 },
  { p: 0.8, v: 0.5 },
  { p: 1.0, v: 0.5 },
]

// --- ACT 3 (0.66 -> 1.00): Meta Quest 3 Elevated on Architectural Obsidian Plinth ---
const QUEST_POS_TRACK: readonly Keyframe<readonly [number, number, number]>[] = [
  { p: 0.58, v: [3.8, STUDIO_DESK_Y + 0.22, -1.2] },
  { p: 0.8, v: [1.62, STUDIO_DESK_Y + 0.22, -0.2] },
  { p: 1.0, v: [1.62, STUDIO_DESK_Y + 0.22, -0.2] },
]

const QUEST_ROT_TRACK: readonly Keyframe<readonly [number, number, number]>[] = [
  { p: 0.58, v: [0.0, -0.78, 0.0] },
  { p: 0.8, v: [0.0, -0.44, 0.0] },
  { p: 1.0, v: [0.0, -0.42, 0.0] },
]

const QUEST_SCALE_TRACK: readonly Keyframe<number>[] = [
  { p: 0.58, v: 0.68 },
  { p: 0.8, v: 0.98 },
  { p: 1.0, v: 0.98 },
]

// --- ACT 3 (0.66 -> 1.00): Xbox Series S + Controller + 4K OLED TV Grounded Center ---
const XBOX_POS_TRACK: readonly Keyframe<readonly [number, number, number]>[] = [
  { p: 0.58, v: [0.04, STUDIO_DESK_Y, -2.6] },
  { p: 0.8, v: [0.04, STUDIO_DESK_Y, -0.14] },
  { p: 1.0, v: [0.04, STUDIO_DESK_Y, -0.14] },
]

const XBOX_ROT_TRACK: readonly Keyframe<readonly [number, number, number]>[] = [
  { p: 0.58, v: [0.0, 0.14, 0.0] },
  { p: 0.8, v: [0.0, 0.02, 0.0] },
  { p: 1.0, v: [0.0, 0.02, 0.0] },
]

const XBOX_SCALE_TRACK: readonly Keyframe<number>[] = [
  { p: 0.58, v: 0.68 },
  { p: 0.8, v: 0.98 },
  { p: 1.0, v: 0.98 },
]

const SURFACE_OPACITY_TRACK: readonly Keyframe<number>[] = [
  { p: 0.0, v: 0.86 },
  { p: 0.28, v: 0.86 },
  { p: 0.48, v: 0.14 },
  { p: 0.76, v: 1.0 },
  { p: 1.0, v: 1.0 },
]

const CAMERA_POS_TRACK: readonly Keyframe<readonly [number, number, number]>[] = [
  { p: 0.0, v: [0.0, 0.56, 4.9] },
  { p: 0.34, v: [0.0, 0.42, 4.35] },
  { p: 0.52, v: [0.0, 0.14, 3.45] },
  { p: 0.8, v: [0.0, 0.86, 5.95] },
  { p: 1.0, v: [0.0, 0.86, 5.95] },
]

const CAMERA_TARGET_TRACK: readonly Keyframe<readonly [number, number, number]>[] = [
  { p: 0.0, v: [0.0, -0.18, 0.0] },
  { p: 0.52, v: [0.0, 0.0, 0.05] },
  { p: 1.0, v: [0.0, -0.34, 0.04] },
]

const RIM_LIGHT_TRACK: readonly Keyframe<number>[] = [
  { p: 0.0, v: -0.65 },
  { p: 0.34, v: -0.1 },
  { p: 0.66, v: 0.45 },
  { p: 1.0, v: 0.95 },
]

function lerpVec3(
  a: readonly [number, number, number],
  b: readonly [number, number, number],
  t: number
): [number, number, number] {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]
}

function computeNarrativeState(p: number): ActNarrativeState {
  let activeAct: 0 | 1 | 2 = 0
  let actProgress = 0

  if (p < ACT1_END) {
    activeAct = 0
    actProgress = clamp01(p / ACT1_END)
  } else if (p < ACT2_END) {
    activeAct = 1
    actProgress = clamp01((p - ACT1_END) / (ACT2_END - ACT1_END))
  } else {
    activeAct = 2
    actProgress = clamp01((p - ACT2_END) / (1 - ACT2_END))
  }

  const fade = 0.07
  const op0 = 1 - clamp01((p - (ACT1_END - fade)) / (fade * 2))
  const op1In = clamp01((p - (ACT1_END - fade)) / (fade * 2))
  const op1Out = 1 - clamp01((p - (ACT2_END - fade)) / (fade * 2))
  const op1 = Math.min(op1In, op1Out)
  const op2 = clamp01((p - (ACT2_END - fade)) / (fade * 2))

  const sum = Math.max(0.0001, op0 + op1 + op2)

  return {
    activeAct,
    actOpacities: [op0 / sum, op1 / sum, op2 / sum],
    actProgress,
  }
}

export function evaluatePalenqueChoreography(
  progress: number,
  viewportAspect: number,
  pointerX = 0,
  pointerY = 0,
  reducedMotion = false
): PalenqueChoreographyFrame {
  const effectiveProgress = reducedMotion ? 0.96 : clamp01(progress)
  const safeAspect = Math.max(0.35, viewportAspect)
  const portraitRatio = clamp01(
    (MOBILE_ASPECT_START - safeAspect) / MOBILE_ASPECT_SPAN
  )

  const clampedPtrX = reducedMotion ? 0 : Math.max(-1, Math.min(1, pointerX))
  const clampedPtrY = reducedMotion ? 0 : Math.max(-1, Math.min(1, pointerY))

  const macBasePos = sampleVec3Track(MACBOOK_POS_TRACK, effectiveProgress)
  const macBaseRot = sampleVec3Track(MACBOOK_ROT_TRACK, effectiveProgress)
  const macBaseScale = sampleMonotonicScalarTrack(
    MACBOOK_SCALE_TRACK,
    effectiveProgress
  )
  const macLid = sampleMonotonicScalarTrack(MACBOOK_LID_TRACK, effectiveProgress)

  const iphoneBasePos = sampleVec3Track(IPHONE_POS_TRACK, effectiveProgress)
  const iphoneBaseRot = sampleVec3Track(IPHONE_ROT_TRACK, effectiveProgress)
  const iphoneBaseScale = sampleMonotonicScalarTrack(
    IPHONE_SCALE_TRACK,
    effectiveProgress
  )

  const questBasePos = sampleVec3Track(QUEST_POS_TRACK, effectiveProgress)
  const questBaseRot = sampleVec3Track(QUEST_ROT_TRACK, effectiveProgress)
  const questBaseScale = sampleMonotonicScalarTrack(
    QUEST_SCALE_TRACK,
    effectiveProgress
  )

  const xboxBasePos = sampleVec3Track(XBOX_POS_TRACK, effectiveProgress)
  const xboxBaseRot = sampleVec3Track(XBOX_ROT_TRACK, effectiveProgress)
  const xboxBaseScale = sampleMonotonicScalarTrack(
    XBOX_SCALE_TRACK,
    effectiveProgress
  )

  const surfaceOpacity = reducedMotion
    ? 1.0
    : sampleMonotonicScalarTrack(SURFACE_OPACITY_TRACK, effectiveProgress)

  const camBasePos = sampleVec3Track(CAMERA_POS_TRACK, effectiveProgress)
  const camTarget = sampleVec3Track(CAMERA_TARGET_TRACK, effectiveProgress)

  const act3Blend = reducedMotion
    ? 1
    : smoothstep01(0.6, 0.82, effectiveProgress)
  const portraitStackWeight = portraitRatio * act3Blend

  const macSingleScale = macBaseScale * lerp(1, 0.68, portraitRatio)
  const iphoneSingleScale = iphoneBaseScale * lerp(1, 0.82, portraitRatio)

  // Act 3 Portrait: All 4 hardware assemblies grounded at STUDIO_DESK_Y in depth rows
  const finalMacPos = lerpVec3(
    macBasePos,
    [-0.5, STUDIO_DESK_Y + 0.02, 0.45],
    portraitStackWeight
  )
  const finalMacRot = lerpVec3(
    macBaseRot,
    [0.0, 0.28, 0.0],
    portraitStackWeight
  )
  const finalMacScale = lerp(macSingleScale, 0.36, portraitStackWeight)

  const finalIphonePos = lerpVec3(
    iphoneBasePos,
    [0.0, STUDIO_DESK_Y + 0.27, 1.65],
    portraitStackWeight
  )
  const finalIphoneRot = lerpVec3(
    iphoneBaseRot,
    [-0.52, 0.06, 0.0],
    portraitStackWeight
  )
  const finalIphoneScale = lerp(iphoneSingleScale, 0.52, portraitStackWeight)

  const finalQuestPos = lerpVec3(
    questBasePos,
    [0.6, STUDIO_DESK_Y + 0.22, 0.35],
    portraitStackWeight
  )
  const finalQuestRot = lerpVec3(
    questBaseRot,
    [0.0, -0.38, 0.0],
    portraitStackWeight
  )
  const finalQuestScale = lerp(questBaseScale, 0.68, portraitStackWeight)

  const finalXboxPos = lerpVec3(
    xboxBasePos,
    [0.0, STUDIO_DESK_Y, -1.55],
    portraitStackWeight
  )
  const finalXboxRot = lerpVec3(
    xboxBaseRot,
    [0.0, 0.0, 0.0],
    portraitStackWeight
  )
  const finalXboxScale = lerp(xboxBaseScale, 0.82, portraitStackWeight)

  const portraitZPullback = lerp(
    MOBILE_Z_PULLBACK_SINGLE,
    MOBILE_Z_PULLBACK_FULL,
    act3Blend
  )
  const finalCamY = lerp(camBasePos[1], 2.45, portraitStackWeight)
  const finalCamTarget = lerpVec3(
    camTarget,
    [0.0, -0.46, 0.15],
    portraitStackWeight
  )

  return {
    macbook: {
      position: finalMacPos,
      rotation: [
        finalMacRot[0] + clampedPtrY * 0.02,
        finalMacRot[1] + clampedPtrX * 0.05,
        finalMacRot[2],
      ],
      scale: finalMacScale,
      lidOpenRatio: macLid,
      visible: true,
    },
    iphone: {
      position: finalIphonePos,
      rotation: [
        finalIphoneRot[0] - clampedPtrY * 0.04,
        finalIphoneRot[1] + clampedPtrX * 0.06,
        finalIphoneRot[2],
      ],
      scale: finalIphoneScale,
      visible: reducedMotion || effectiveProgress >= 0.24,
    },
    quest3: {
      position: finalQuestPos,
      rotation: [
        finalQuestRot[0] + clampedPtrY * 0.02,
        finalQuestRot[1] + clampedPtrX * 0.06,
        finalQuestRot[2],
      ],
      scale: finalQuestScale,
      visible: reducedMotion || effectiveProgress >= 0.58,
    },
    xboxSetup: {
      position: finalXboxPos,
      rotation: [
        finalXboxRot[0] + clampedPtrY * 0.015,
        finalXboxRot[1] + clampedPtrX * 0.045,
        finalXboxRot[2],
      ],
      scale: finalXboxScale,
      visible: reducedMotion || effectiveProgress >= 0.58,
    },
    surfaceOpacity,
    camera: {
      position: [
        camBasePos[0] + clampedPtrX * 0.08,
        finalCamY - clampedPtrY * 0.04,
        camBasePos[2] + portraitRatio * portraitZPullback,
      ],
      target: finalCamTarget,
      fov: BASE_CAMERA_FOV + portraitRatio * MOBILE_FOV_BOOST,
    },
    rimLightAngle: sampleMonotonicScalarTrack(RIM_LIGHT_TRACK, effectiveProgress),
    narrative: computeNarrativeState(effectiveProgress),
  }
}
