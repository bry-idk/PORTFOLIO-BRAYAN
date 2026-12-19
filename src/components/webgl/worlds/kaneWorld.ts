import * as THREE from 'three'
import {
  collectArtifactUpdaters,
  createDichroicGlassMaterial,
  createEnergyFilamentMaterial,
  createObsidianSculptMaterial,
  createSharedWireframeOverlay,
  createWingEmbers,
  createWireframeLineMaterial,
  createWireframeOverlay,
  createWireframeShellMaterial,
} from './artifactMaterials'
import {
  applyBilateralWingPose,
  disposeObject3D,
  ProjectWorldInstance,
} from './worldUtils'

const KANE_A = '#FA7085' // Blossom crimson-coral
const KANE_B = '#FABF24' // Ceremonial gilt gold
const KANE_C = '#172447' // Midnight indigo

interface CraneSharedAssets {
  bodyGeo: THREE.OctahedronGeometry
  bodyEdges: THREE.EdgesGeometry
  wingLGeo: THREE.BufferGeometry
  wingLEdges: THREE.EdgesGeometry
  wingRGeo: THREE.BufferGeometry
  wingREdges: THREE.EdgesGeometry
}

function makeOrigamiWingGeometry(sign: number): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry()
  const vertices = new Float32Array([
    0, 0, 0.05,
    sign * 0.26, 0.06, -0.02,
    0, 0, -0.10,
    0, 0, 0.05,
    sign * 0.16, -0.01, -0.11,
    sign * 0.26, 0.06, -0.02,
  ])
  const uvs = new Float32Array([
    0, 0.5,
    1, 0.9,
    0, 0,
    0, 0.5,
    0.7, 0.1,
    1, 0.9,
  ])
  geo.setAttribute('position', new THREE.BufferAttribute(vertices, 3))
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2))
  geo.computeVertexNormals()
  return geo
}

function createCraneSharedAssets(): CraneSharedAssets {
  const bodyGeo = new THREE.OctahedronGeometry(0.085, 0)
  const wingLGeo = makeOrigamiWingGeometry(-1)
  const wingRGeo = makeOrigamiWingGeometry(1)
  return {
    bodyGeo,
    bodyEdges: new THREE.EdgesGeometry(bodyGeo, 10),
    wingLGeo,
    wingLEdges: new THREE.EdgesGeometry(wingLGeo, 10),
    wingRGeo,
    wingREdges: new THREE.EdgesGeometry(wingRGeo, 10),
  }
}

/**
 * Faceted folded-crystal origami crane reusing shared GPU buffers and wireframe materials.
 */
function buildOrigamiCrane(
  glassMat: THREE.Material,
  shared: CraneSharedAssets,
  lineMat: THREE.LineBasicMaterial
): { group: THREE.Group; wingL: THREE.Mesh; wingR: THREE.Mesh } {
  const group = new THREE.Group()

  const bodyMesh = new THREE.Mesh(shared.bodyGeo, glassMat)
  bodyMesh.scale.set(0.45, 0.38, 1.55)
  bodyMesh.add(createSharedWireframeOverlay(shared.bodyEdges, lineMat))
  group.add(bodyMesh)

  const wingL = new THREE.Mesh(shared.wingLGeo, glassMat)
  const wingR = new THREE.Mesh(shared.wingRGeo, glassMat)
  wingL.add(createSharedWireframeOverlay(shared.wingLEdges, lineMat))
  wingR.add(createSharedWireframeOverlay(shared.wingREdges, lineMat))
  group.add(wingL, wingR)

  return { group, wingL, wingR }
}

export function createKaneWorld(lowPower: boolean): ProjectWorldInstance {
  const root = new THREE.Group()
  root.name = 'kaneWorld'
  root.visible = false

  const leftWing = new THREE.Group()
  leftWing.name = 'leftWing'
  const rightWing = new THREE.Group()
  rightWing.name = 'rightWing'
  root.add(leftWing, rightWing)

  const obsidianMat = createObsidianSculptMaterial({
    colorA: KANE_A,
    colorB: KANE_B,
    colorC: KANE_C,
    patternMode: 1,
    veinIntensity: 1.0,
    glassiness: 0.24,
    side: THREE.DoubleSide,
  })
  const glassCrimsonMat = createDichroicGlassMaterial({
    colorA: KANE_A,
    colorB: KANE_B,
    colorC: KANE_C,
    opacity: 0.84,
  })
  const filamentGoldMat = createEnergyFilamentMaterial({
    colorA: KANE_B,
    colorB: KANE_A,
    opacity: 0.94,
    speed: 1.1,
  })
  const acousticRingMatA = createEnergyFilamentMaterial({
    colorA: KANE_A,
    colorB: KANE_B,
    opacity: 0.88,
    speed: 1.25,
    phaseOffset: 0.0,
  })
  const acousticRingMatB = createEnergyFilamentMaterial({
    colorA: KANE_B,
    colorB: KANE_A,
    opacity: 0.72,
    speed: 0.95,
    phaseOffset: 0.35,
  })

  // =========================================================================
  // LEFT WING: Compact Wireframe Bonsho Bell + Rising Flock of Origami Cranes
  // =========================================================================
  const bellRig = new THREE.Group()
  bellRig.position.set(-0.08, 0.58, 0)
  bellRig.scale.setScalar(0.46)

  // Sleek cantilevered obsidian suspension yoke above the bell
  const yokeGeo = new THREE.BoxGeometry(1.18, 0.09, 0.14)
  const yokeMesh = new THREE.Mesh(yokeGeo, obsidianMat)
  yokeMesh.position.y = 1.38
  yokeMesh.add(createWireframeOverlay(yokeGeo, KANE_B, 0.55, 18))
  bellRig.add(yokeMesh)

  const hangarGeo = new THREE.CylinderGeometry(0.03, 0.045, 0.42, 8)
  const hangarMesh = new THREE.Mesh(hangarGeo, obsidianMat)
  hangarMesh.position.y = 1.15
  hangarMesh.add(createWireframeOverlay(hangarGeo, KANE_B, 0.38, 12))
  bellRig.add(hangarMesh)

  // Clean hollow Bonsho bell body (LatheGeometry, zero inner cone artifact)
  const bellProfile = [
    new THREE.Vector2(0.01, 0.96),
    new THREE.Vector2(0.18, 0.92),
    new THREE.Vector2(0.32, 0.78),
    new THREE.Vector2(0.37, 0.52),
    new THREE.Vector2(0.41, 0.16),
    new THREE.Vector2(0.45, -0.26),
    new THREE.Vector2(0.51, -0.58),
    new THREE.Vector2(0.56, -0.78),
    new THREE.Vector2(0.50, -0.82),
  ]
  const bellGeo = new THREE.LatheGeometry(bellProfile, lowPower ? 22 : 40)
  const bellMesh = new THREE.Mesh(bellGeo, obsidianMat)
  bellMesh.position.y = 0.12
  bellMesh.add(createWireframeOverlay(bellGeo, KANE_A, 0.28, 30))
  const bellWireMat = createWireframeShellMaterial({
    colorA: KANE_A,
    colorB: KANE_B,
    opacity: 0.34,
  })
  bellMesh.add(new THREE.Mesh(bellGeo, bellWireMat))
  bellRig.add(bellMesh)

  // Illuminated gilt bands circling the bell shoulder & mouth
  const collarRingGeo = new THREE.TorusGeometry(0.39, 0.014, 10, lowPower ? 32 : 56)
  const collarRing = new THREE.Mesh(collarRingGeo, filamentGoldMat)
  collarRing.rotation.x = Math.PI * 0.5
  collarRing.position.y = 0.58
  bellRig.add(collarRing)

  // Glowing inner resonant striker orb beneath the bell cavity
  const clapperGeo = new THREE.OctahedronGeometry(0.14, 0)
  const clapperMesh = new THREE.Mesh(clapperGeo, glassCrimsonMat)
  clapperMesh.position.y = -0.62
  clapperMesh.add(createWireframeOverlay(clapperGeo, KANE_B, 0.85, 8))
  bellRig.add(clapperMesh)

  // 3 Concentric Expanding Acoustic Resonance Halos
  const waveRings: THREE.Mesh[] = []
  const waveBaseRadii = [0.64, 0.82, 1.02]
  for (let i = 0; i < 3; i++) {
    const rGeo = new THREE.TorusGeometry(
      waveBaseRadii[i],
      0.011 - i * 0.002,
      10,
      lowPower ? 36 : 64
    )
    const rMesh = new THREE.Mesh(rGeo, i % 2 === 0 ? acousticRingMatA : acousticRingMatB)
    rMesh.rotation.x = Math.PI * 0.5
    rMesh.position.y = -0.78 - i * 0.22
    bellRig.add(rMesh)
    waveRings.push(rMesh)
  }

  const leftEmbers = createWingEmbers({
    count: lowPower ? 22 : 42,
    radiusX: 0.88,
    heightY: 3.3,
    radiusZ: 0.65,
    colorA: KANE_A,
    colorB: KANE_B,
    seed: 202,
  })
  interface AnimatedCrane {
    group: THREE.Group
    wingL: THREE.Mesh
    wingR: THREE.Mesh
    angleOffset: number
    radius: number
    yBase: number
    originX: number
    speed: number
    flapSpeed: number
    phase: number
  }
  const animatedCranes: AnimatedCrane[] = []
  const edgePalette = [KANE_B, KANE_A, '#FFF7ED'] as const
  const craneAssets = createCraneSharedAssets()
  const craneLineMats = edgePalette.map((color) =>
    createWireframeLineMaterial(color, 0.72)
  )

  // Left-wing flock of wireframe origami cranes streaming gracefully below & around the small bell
  const leftCraneSpecs = [
    { yBase: -1.12, radius: 0.48, scale: 0.88, angleOffset: 0.4, speed: 0.44, flapSpeed: 3.6 },
    { yBase: -0.76, radius: 0.68, scale: 0.74, angleOffset: 1.8, speed: 0.38, flapSpeed: 4.1 },
    { yBase: -0.34, radius: 0.42, scale: 0.92, angleOffset: 3.1, speed: 0.50, flapSpeed: 3.4 },
    { yBase: 0.12, radius: 0.72, scale: 0.66, angleOffset: 4.5, speed: 0.36, flapSpeed: 4.4 },
    { yBase: 0.52, radius: 0.58, scale: 0.78, angleOffset: 5.4, speed: 0.46, flapSpeed: 3.9 },
    { yBase: 0.95, radius: 0.36, scale: 0.58, angleOffset: 2.5, speed: 0.54, flapSpeed: 4.6 },
  ]
  const leftCraneCount = lowPower ? 4 : leftCraneSpecs.length
  for (let i = 0; i < leftCraneCount; i++) {
    const spec = leftCraneSpecs[i]
    const built = buildOrigamiCrane(
      glassCrimsonMat,
      craneAssets,
      craneLineMats[i % craneLineMats.length]
    )
    built.group.scale.setScalar(spec.scale)
    leftWing.add(built.group)
    animatedCranes.push({
      ...built,
      angleOffset: spec.angleOffset,
      radius: spec.radius,
      yBase: spec.yBase,
      originX: -0.06,
      speed: spec.speed,
      flapSpeed: spec.flapSpeed,
      phase: i * 1.45,
    })
  }

  leftWing.add(bellRig, leftEmbers)

  // =========================================================================
  // RIGHT WING: Deconstructed Torii Crest + Lunar Glass Disc + Origami Cranes
  // =========================================================================
  const toriiCrestGroup = new THREE.Group()

  // Towering fluted obsidian Torii column anchored toward the outer right
  const pillarGeo = new THREE.CylinderGeometry(0.11, 0.135, 3.25, 12)
  const pillarMesh = new THREE.Mesh(pillarGeo, obsidianMat)
  pillarMesh.position.set(0.24, -0.05, 0)
  pillarMesh.add(createWireframeOverlay(pillarGeo, KANE_A, 0.42, 20))
  toriiCrestGroup.add(pillarMesh)

  // Sweeping curved kasagi lintel crossing gracefully inward
  const kasagiCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.78, 1.38, 0),
    new THREE.Vector3(-0.22, 1.24, 0),
    new THREE.Vector3(0.28, 1.24, 0),
    new THREE.Vector3(0.76, 1.39, 0),
  ])
  const kasagiGeo = new THREE.TubeGeometry(kasagiCurve, lowPower ? 18 : 30, 0.068, 8, false)
  const kasagiMesh = new THREE.Mesh(kasagiGeo, obsidianMat)
  kasagiMesh.add(createWireframeOverlay(kasagiGeo, KANE_A, 0.62, 18))
  toriiCrestGroup.add(kasagiMesh)

  // Lower nuki tie-beam with crimson filament underline
  const nukiGeo = new THREE.BoxGeometry(1.18, 0.065, 0.09)
  const nukiMesh = new THREE.Mesh(nukiGeo, obsidianMat)
  nukiMesh.position.set(-0.02, 0.86, 0)
  nukiMesh.add(createWireframeOverlay(nukiGeo, KANE_B, 0.48, 18))
  toriiCrestGroup.add(nukiMesh)

  // Translucent Crimson-Gold Dichroic Lunar Disc
  const moonGeo = new THREE.CylinderGeometry(0.68, 0.68, 0.028, lowPower ? 28 : 48)
  const moonMesh = new THREE.Mesh(moonGeo, glassCrimsonMat)
  moonMesh.rotation.x = Math.PI * 0.5
  moonMesh.position.set(-0.08, 0.18, -0.22)
  moonMesh.add(createWireframeOverlay(moonGeo, KANE_B, 0.42, 28))
  toriiCrestGroup.add(moonMesh)

  const moonHaloGeo = new THREE.TorusGeometry(0.76, 0.012, 10, lowPower ? 40 : 68)
  const moonHalo = new THREE.Mesh(moonHaloGeo, filamentGoldMat)
  moonHalo.position.set(-0.08, 0.18, -0.20)
  toriiCrestGroup.add(moonHalo)

  // Rich flock of faceted wireframe origami cranes orbiting the Torii crest & lunar disc
  const rightCraneSpecs = [
    { yBase: -1.16, radius: 0.56, scale: 0.92, angleOffset: 0.2, speed: 0.42, flapSpeed: 3.5 },
    { yBase: -0.88, radius: 0.74, scale: 0.78, angleOffset: 1.3, speed: 0.36, flapSpeed: 4.0 },
    { yBase: -0.54, radius: 0.42, scale: 0.96, angleOffset: 2.4, speed: 0.48, flapSpeed: 3.3 },
    { yBase: -0.22, radius: 0.78, scale: 0.64, angleOffset: 3.5, speed: 0.34, flapSpeed: 4.3 },
    { yBase: 0.14, radius: 0.62, scale: 0.86, angleOffset: 4.4, speed: 0.45, flapSpeed: 3.8 },
    { yBase: 0.46, radius: 0.48, scale: 0.72, angleOffset: 5.3, speed: 0.52, flapSpeed: 4.2 },
    { yBase: 0.78, radius: 0.70, scale: 0.80, angleOffset: 0.9, speed: 0.39, flapSpeed: 3.7 },
    { yBase: 1.06, radius: 0.38, scale: 0.56, angleOffset: 2.9, speed: 0.58, flapSpeed: 4.6 },
    { yBase: 0.02, radius: 0.50, scale: 0.68, angleOffset: 5.9, speed: 0.44, flapSpeed: 3.9 },
  ]
  const rightCraneCount = lowPower ? 6 : rightCraneSpecs.length
  for (let i = 0; i < rightCraneCount; i++) {
    const spec = rightCraneSpecs[i]
    const built = buildOrigamiCrane(
      glassCrimsonMat,
      craneAssets,
      craneLineMats[(i + 1) % craneLineMats.length]
    )
    built.group.scale.setScalar(spec.scale)
    toriiCrestGroup.add(built.group)
    animatedCranes.push({
      ...built,
      angleOffset: spec.angleOffset,
      radius: spec.radius,
      yBase: spec.yBase,
      originX: -0.08,
      speed: spec.speed,
      flapSpeed: spec.flapSpeed,
      phase: i * 1.7 + 0.8,
    })
  }

  const rightEmbers = createWingEmbers({
    count: lowPower ? 22 : 42,
    radiusX: 0.88,
    heightY: 3.3,
    radiusZ: 0.65,
    colorA: KANE_B,
    colorB: KANE_A,
    seed: 211,
  })
  rightWing.add(toriiCrestGroup, rightEmbers)

  const updateMaterials = collectArtifactUpdaters(root)

  return {
    id: 'kane-no-hibiki',
    root,
    setActive(active) {
      root.visible = active
    },
    update(ctx) {
      const rev = applyBilateralWingPose(leftWing, rightWing, ctx, {
        leftY: -0.04,
        rightY: -0.02,
        baseScale: 0.78,
        mobileScale: 0.42,
        yawInward: 0.28,
      })
      updateMaterials(ctx.elapsed, rev, ctx.mouseX, ctx.mouseY, ctx.chapterProgress)

      const t = ctx.elapsed

      // Subtle pendulum swing of the Bonsho bell + ultrasonic pulse ripples
      if (!ctx.reducedMotion) {
        bellRig.rotation.z = Math.sin(t * 0.65) * 0.035
        bellMesh.rotation.y = Math.sin(t * 0.28) * 0.14
        clapperMesh.rotation.y = t * 0.9
      }

      for (let i = 0; i < waveRings.length; i++) {
        const pulse = ctx.reducedMotion ? 0 : ((t * 0.45 + i * 0.33) % 1)
        const ringScale = 0.88 + pulse * 0.34
        waveRings[i].scale.set(ringScale, ringScale, 1)
        waveRings[i].position.y = -0.72 - pulse * 0.58
      }

      // Flock of wireframe origami cranes banking gracefully across both flanks
      if (!ctx.reducedMotion) {
        moonHalo.rotation.z = t * 0.22
      }
      for (let i = 0; i < animatedCranes.length; i++) {
        const c = animatedCranes[i]
        const theta = c.angleOffset + (ctx.reducedMotion ? 0 : t * c.speed)
        c.group.position.set(
          c.originX + Math.cos(theta) * c.radius,
          c.yBase + Math.sin(theta * 1.35 + (ctx.reducedMotion ? 0 : t * 0.55)) * 0.14,
          -0.06 + Math.sin(theta) * 0.32
        )
        c.group.rotation.y = -theta + Math.PI * 0.5
        c.group.rotation.x = ctx.reducedMotion ? 0 : Math.cos(theta * 1.2) * 0.14
        c.group.rotation.z = ctx.reducedMotion ? 0 : Math.sin(theta) * 0.12
        const flap = ctx.reducedMotion ? 0.18 : Math.sin(t * c.flapSpeed + c.phase) * 0.46
        c.wingL.rotation.z = flap
        c.wingR.rotation.z = -flap
      }
    },
    dispose() {
      disposeObject3D(root)
    },
  }
}
