import * as THREE from 'three'
import {
  collectArtifactUpdaters,
  createDichroicGlassMaterial,
  createEnergyFilamentMaterial,
  createWingEmbers,
  createWireframeOverlay,
} from './artifactMaterials'
import {
  applyBilateralWingPose,
  disposeObject3D,
  ProjectWorldInstance,
} from './worldUtils'

const NOTAS_A = '#ED4799' // Magenta Pink
const NOTAS_B = '#05B5D4' // Cyan
const NOTAS_C = '#85CC17' // Acid Lime

interface FloatingNote {
  group: THREE.Group
  baseX: number
  baseY: number
  baseZ: number
  baseRotX: number
  baseRotY: number
  baseRotZ: number
  phase: number
}

function addWireframedPart(
  group: THREE.Group,
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  color: THREE.ColorRepresentation,
  opacity = 0.62
): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, material)
  mesh.add(createWireframeOverlay(geometry, color, opacity, 12))
  group.add(mesh)
  return mesh
}

function buildMusicalNote(
  index: number,
  lowPower: boolean,
  noteMaterial: THREE.ShaderMaterial,
  flagMaterials: THREE.ShaderMaterial[],
  wireColors: THREE.ColorRepresentation[]
): THREE.Group {
  const note = new THREE.Group()
  note.name = `floatingWireframeNote-${index}`
  const wireColor = wireColors[index % wireColors.length]

  // Elliptical 3D note head and an upright stem create a readable musical glyph.
  const headGeo = new THREE.SphereGeometry(0.2, lowPower ? 8 : 12, lowPower ? 6 : 8)
  const head = addWireframedPart(note, headGeo, noteMaterial, wireColor, 0.82)
  head.position.set(0, -0.14, 0)
  head.scale.set(1.0, 0.63, 0.38)
  head.rotation.z = -0.28

  const stemGeo = new THREE.CylinderGeometry(0.015, 0.02, 0.9, lowPower ? 5 : 7)
  const stem = addWireframedPart(note, stemGeo, noteMaterial, wireColor, 0.7)
  stem.position.set(0.14, 0.29, 0.015)

  // Alternate quarter, eighth and sixteenth notes with curled luminous flags.
  const flagCount = index % 3
  const flagCurves = [
    [
      new THREE.Vector3(0.14, 0.73, 0.02),
      new THREE.Vector3(0.34, 0.68, 0.055),
      new THREE.Vector3(0.39, 0.48, 0.04),
      new THREE.Vector3(0.22, 0.39, 0.025),
    ],
    [
      new THREE.Vector3(0.14, 0.48, 0.025),
      new THREE.Vector3(0.31, 0.42, 0.055),
      new THREE.Vector3(0.35, 0.26, 0.04),
      new THREE.Vector3(0.21, 0.19, 0.025),
    ],
  ]

  for (let flag = 0; flag < flagCount; flag++) {
    const curve = new THREE.CatmullRomCurve3(flagCurves[flag])
    const flagGeo = new THREE.TubeGeometry(curve, lowPower ? 8 : 12, 0.018, 5, false)
    addWireframedPart(
      note,
      flagGeo,
      flagMaterials[(index + flag) % flagMaterials.length],
      wireColors[(index + flag + 1) % wireColors.length],
      0.74
    )
  }

  return note
}

function buildFloatingNoteCloud(
  lowPower: boolean,
  noteMaterial: THREE.ShaderMaterial,
  flagMaterials: THREE.ShaderMaterial[],
  wireColors: THREE.ColorRepresentation[],
  phaseOffset: number
): { group: THREE.Group; notes: FloatingNote[] } {
  const group = new THREE.Group()
  group.name = 'floatingWireframeNotes'
  const count = lowPower ? 4 : 6
  const notes: FloatingNote[] = []

  for (let i = 0; i < count; i++) {
    const note = buildMusicalNote(i, lowPower, noteMaterial, flagMaterials, wireColors)
    const u = i / Math.max(count - 1, 1)
    const scale = 0.54 + (i % 3) * 0.055
    const baseX = Math.sin(i * 2.35 + phaseOffset) * 0.48
    const baseY = THREE.MathUtils.lerp(-1.08, 1.08, u)
    const baseZ = Math.cos(i * 1.72 + phaseOffset) * 0.25
    const baseRotX = Math.sin(i * 1.4 + phaseOffset) * 0.2
    const baseRotY = Math.cos(i * 1.8 + phaseOffset) * 0.28
    const baseRotZ = (i % 2 === 0 ? -1 : 1) * (0.12 + (i % 3) * 0.06)

    note.scale.setScalar(scale)
    note.position.set(baseX, baseY, baseZ)
    note.rotation.set(baseRotX, baseRotY, baseRotZ)
    group.add(note)
    notes.push({
      group: note,
      baseX,
      baseY,
      baseZ,
      baseRotX,
      baseRotY,
      baseRotZ,
      phase: i * 1.17 + phaseOffset,
    })
  }

  return { group, notes }
}

function updateFloatingNotes(notes: FloatingNote[], elapsed: number, reducedMotion: boolean): void {
  for (const note of notes) {
    if (reducedMotion) {
      note.group.position.set(note.baseX, note.baseY, note.baseZ)
      note.group.rotation.set(note.baseRotX, note.baseRotY, note.baseRotZ)
      continue
    }

    const t = elapsed
    const phase = note.phase
    note.group.position.set(
      note.baseX + Math.sin(t * 0.62 + phase) * 0.13,
      note.baseY + Math.sin(t * 0.86 + phase) * 0.18,
      note.baseZ + Math.cos(t * 0.7 + phase) * 0.11
    )
    note.group.rotation.set(
      note.baseRotX + Math.sin(t * 0.48 + phase) * 0.12,
      note.baseRotY + Math.cos(t * 0.56 + phase) * 0.16,
      note.baseRotZ + Math.sin(t * 0.72 + phase) * 0.08
    )
  }
}

export function createNotasWorld(lowPower: boolean): ProjectWorldInstance {
  const root = new THREE.Group()
  root.name = 'notasWorld'
  root.visible = false

  const leftWing = new THREE.Group()
  leftWing.name = 'leftWing'
  const rightWing = new THREE.Group()
  rightWing.name = 'rightWing'
  root.add(leftWing, rightWing)

  const glassNoteMat = createDichroicGlassMaterial({
    colorA: NOTAS_A,
    colorB: NOTAS_B,
    colorC: NOTAS_C,
    opacity: 0.86,
  })
  const filamentMagentaMat = createEnergyFilamentMaterial({
    colorA: NOTAS_A,
    colorB: NOTAS_B,
    opacity: 0.92,
    speed: 1.2,
  })
  const filamentCyanMat = createEnergyFilamentMaterial({
    colorA: NOTAS_B,
    colorB: NOTAS_C,
    opacity: 0.9,
    speed: 0.95,
    phaseOffset: 0.35,
  })

  const leftCloud = buildFloatingNoteCloud(
    lowPower,
    glassNoteMat,
    [filamentMagentaMat, filamentCyanMat],
    [NOTAS_A, NOTAS_B, NOTAS_C],
    0.2
  )
  const rightCloud = buildFloatingNoteCloud(
    lowPower,
    glassNoteMat,
    [filamentCyanMat, filamentMagentaMat],
    [NOTAS_B, NOTAS_C, NOTAS_A],
    1.45
  )

  const leftEmbers = createWingEmbers({
    count: lowPower ? 24 : 44,
    radiusX: 0.96,
    heightY: 3.2,
    radiusZ: 0.72,
    colorA: NOTAS_A,
    colorB: NOTAS_B,
    seed: 404,
  })
  const rightEmbers = createWingEmbers({
    count: lowPower ? 24 : 44,
    radiusX: 0.96,
    heightY: 3.2,
    radiusZ: 0.72,
    colorA: NOTAS_B,
    colorB: NOTAS_C,
    seed: 414,
  })
  leftWing.add(leftCloud.group, leftEmbers)
  rightWing.add(rightCloud.group, rightEmbers)

  const updateMaterials = collectArtifactUpdaters(root)

  return {
    id: 'notas-y-colores',
    root,
    setActive(active) {
      root.visible = active
    },
    update(ctx) {
      const rev = applyBilateralWingPose(leftWing, rightWing, ctx, {
        leftY: 0.0,
        rightY: 0.0,
        baseScale: 0.82,
        mobileScale: 0.44,
        yawInward: 0.28,
      })
      updateMaterials(ctx.elapsed, rev, ctx.mouseX, ctx.mouseY, ctx.chapterProgress)
      updateFloatingNotes(leftCloud.notes, ctx.elapsed, ctx.reducedMotion)
      updateFloatingNotes(rightCloud.notes, ctx.elapsed + 0.8, ctx.reducedMotion)
    },
    dispose() {
      disposeObject3D(root)
    },
  }
}
