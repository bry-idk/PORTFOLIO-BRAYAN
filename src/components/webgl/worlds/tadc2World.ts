import * as THREE from 'three'
import {
  collectArtifactUpdaters,
  createDichroicGlassMaterial,
  createEnergyFilamentMaterial,
  createObsidianSculptMaterial,
  createWingEmbers,
  createWireframeOverlay,
} from './artifactMaterials'
import {
  applyBilateralWingPose,
  disposeObject3D,
  ProjectWorldInstance,
} from './worldUtils'

const TADC_A = '#F04545' // Velvet Crimson
const TADC_B = '#D945F0' // Electric Magenta
const TADC_C = '#3B82F6' // Theatrical Cobalt

interface FloatingCircusProp {
  group: THREE.Group
  x: number
  y: number
  z: number
  rotX: number
  rotY: number
  rotZ: number
  phase: number
}

function addWireframedMesh(
  parent: THREE.Group,
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  wireColor: THREE.ColorRepresentation,
  opacity = 0.66
): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, material)
  mesh.add(createWireframeOverlay(geometry, wireColor, opacity, 10))
  parent.add(mesh)
  return mesh
}

function buildBigTop(
  lowPower: boolean,
  shellMaterial: THREE.ShaderMaterial,
  glassMaterial: THREE.ShaderMaterial,
  crimsonFilament: THREE.ShaderMaterial,
  cobaltFilament: THREE.ShaderMaterial
): THREE.Group {
  const tent = new THREE.Group()
  tent.name = 'floatingWireframeBigTop'

  const segmentCount = lowPower ? 8 : 12
  const canopyGeo = new THREE.ConeGeometry(0.72, 0.94, segmentCount, 2)
  const canopy = addWireframedMesh(tent, canopyGeo, shellMaterial, TADC_B, 0.62)
  canopy.position.y = 0.18

  const skirtGeo = new THREE.CylinderGeometry(0.72, 0.67, 0.26, segmentCount, 1, true)
  const skirt = addWireframedMesh(tent, skirtGeo, glassMaterial, TADC_A, 0.72)
  skirt.position.y = -0.34

  const baseGeo = new THREE.TorusGeometry(0.69, 0.035, 6, lowPower ? 24 : 36)
  const base = addWireframedMesh(tent, baseGeo, crimsonFilament, TADC_C, 0.72)
  base.rotation.x = Math.PI / 2
  base.position.y = -0.48

  const poleGeo = new THREE.CylinderGeometry(0.022, 0.032, 0.38, 6)
  const pole = addWireframedMesh(tent, poleGeo, glassMaterial, TADC_C, 0.72)
  pole.position.y = 0.82

  const pennantGeo = new THREE.ConeGeometry(0.13, 0.28, 3)
  const pennant = addWireframedMesh(tent, pennantGeo, cobaltFilament, '#FDF4FF', 0.82)
  pennant.position.set(0.12, 0.98, 0)
  pennant.rotation.z = -0.45

  // Radiating neon seams suggest the striped panels of a classic circus tent.
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2
    const x = Math.cos(angle) * 0.68
    const z = Math.sin(angle) * 0.68
    const seam = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.64, 0),
      new THREE.Vector3(x * 0.48, 0.28, z * 0.48),
      new THREE.Vector3(x, -0.29, z),
    ])
    const seamGeo = new THREE.TubeGeometry(seam, lowPower ? 7 : 10, 0.009, 4, false)
    tent.add(new THREE.Mesh(seamGeo, i % 2 === 0 ? crimsonFilament : cobaltFilament))
  }

  return tent
}

function buildBalloon(
  index: number,
  lowPower: boolean,
  glassMaterial: THREE.ShaderMaterial,
  stringMaterial: THREE.ShaderMaterial,
  wireColor: THREE.ColorRepresentation
): THREE.Group {
  const balloon = new THREE.Group()
  balloon.name = `floatingWireframeBalloon-${index}`

  const sphereGeo = new THREE.SphereGeometry(0.29, lowPower ? 8 : 12, lowPower ? 6 : 9)
  const sphere = addWireframedMesh(balloon, sphereGeo, glassMaterial, wireColor, 0.78)
  sphere.scale.set(0.86, 1.08, 0.76)

  const knotGeo = new THREE.ConeGeometry(0.075, 0.16, 5)
  const knot = addWireframedMesh(balloon, knotGeo, glassMaterial, wireColor, 0.68)
  knot.position.y = -0.32
  knot.rotation.z = Math.PI

  const stringCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.37, 0),
    new THREE.Vector3(0.045, -0.52, 0.018),
    new THREE.Vector3(-0.025, -0.68, -0.01),
    new THREE.Vector3(0.025, -0.82, 0.015),
  ])
  const stringGeo = new THREE.TubeGeometry(stringCurve, lowPower ? 7 : 10, 0.009, 4, false)
  balloon.add(new THREE.Mesh(stringGeo, stringMaterial))

  return balloon
}

function buildTopHat(
  lowPower: boolean,
  shellMaterial: THREE.ShaderMaterial,
  glassMaterial: THREE.ShaderMaterial,
  filament: THREE.ShaderMaterial
): THREE.Group {
  const hat = new THREE.Group()
  hat.name = 'floatingWireframeMagiciansHat'

  const brimGeo = new THREE.CylinderGeometry(0.62, 0.62, 0.09, lowPower ? 10 : 14)
  const brim = addWireframedMesh(hat, brimGeo, shellMaterial, TADC_A, 0.72)
  brim.position.y = -0.12

  const crownGeo = new THREE.CylinderGeometry(0.38, 0.47, 0.78, lowPower ? 9 : 12, 2)
  const crown = addWireframedMesh(hat, crownGeo, shellMaterial, TADC_B, 0.68)
  crown.position.y = 0.29

  const ribbonGeo = new THREE.TorusGeometry(0.405, 0.045, 6, lowPower ? 20 : 28)
  const ribbon = addWireframedMesh(hat, ribbonGeo, filament, '#FDF4FF', 0.8)
  ribbon.position.y = 0.05

  const star = buildStar(lowPower, glassMaterial, TADC_C)
  star.scale.setScalar(0.25)
  star.position.set(0.34, 0.79, 0.02)
  hat.add(star)
  return hat
}

function buildJugglingClub(
  index: number,
  lowPower: boolean,
  shellMaterial: THREE.ShaderMaterial,
  filament: THREE.ShaderMaterial,
  wireColor: THREE.ColorRepresentation
): THREE.Group {
  const club = new THREE.Group()
  club.name = `floatingWireframeJugglingClub-${index}`

  const profile = [
    new THREE.Vector2(0, -0.56),
    new THREE.Vector2(0.045, -0.52),
    new THREE.Vector2(0.052, -0.20),
    new THREE.Vector2(0.095, 0.03),
    new THREE.Vector2(0.15, 0.25),
    new THREE.Vector2(0.135, 0.39),
    new THREE.Vector2(0.07, 0.49),
    new THREE.Vector2(0, 0.52),
  ]
  const clubGeo = new THREE.LatheGeometry(profile, lowPower ? 7 : 10)
  addWireframedMesh(club, clubGeo, shellMaterial, wireColor, 0.76)

  const bandGeo = new THREE.TorusGeometry(0.052, 0.018, 5, lowPower ? 10 : 14)
  const handleBand = addWireframedMesh(club, bandGeo, filament, '#FDF4FF', 0.82)
  handleBand.position.y = -0.38
  const bulbBandGeo = new THREE.TorusGeometry(0.126, 0.018, 5, lowPower ? 12 : 16)
  const bulbBand = addWireframedMesh(club, bulbBandGeo, filament, TADC_C, 0.78)
  bulbBand.position.y = 0.28

  return club
}

function buildStar(
  lowPower: boolean,
  material: THREE.ShaderMaterial,
  wireColor: THREE.ColorRepresentation
): THREE.Group {
  const star = new THREE.Group()
  star.name = 'floatingWireframeStar'
  const shape = new THREE.Shape()
  const points = 10
  for (let i = 0; i < points; i++) {
    const angle = Math.PI / 2 + (i / points) * Math.PI * 2
    const radius = i % 2 === 0 ? 0.34 : 0.15
    const x = Math.cos(angle) * radius
    const y = Math.sin(angle) * radius
    if (i === 0) shape.moveTo(x, y)
    else shape.lineTo(x, y)
  }
  shape.closePath()
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.1,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.02,
    bevelSegments: lowPower ? 1 : 2,
  })
  geometry.center()
  addWireframedMesh(star, geometry, material, wireColor, 0.84)
  return star
}

function buildCarnivalRing(
  lowPower: boolean,
  filament: THREE.ShaderMaterial,
  wireColor: THREE.ColorRepresentation
): THREE.Group {
  const group = new THREE.Group()
  group.name = 'floatingWireframeCarnivalRing'
  const geometry = new THREE.TorusGeometry(0.52, 0.035, 7, lowPower ? 24 : 36)
  addWireframedMesh(group, geometry, filament, wireColor, 0.78)
  return group
}

function addFloatingProp(
  wing: THREE.Group,
  prop: THREE.Group,
  position: [number, number, number],
  scale: number,
  phase: number,
  props: FloatingCircusProp[]
): void {
  prop.position.set(position[0], position[1], position[2])
  prop.scale.setScalar(scale)
  wing.add(prop)
  props.push({
    group: prop,
    x: position[0],
    y: position[1],
    z: position[2],
    rotX: prop.rotation.x,
    rotY: prop.rotation.y,
    rotZ: prop.rotation.z,
    phase,
  })
}

function updateFloatingProps(props: FloatingCircusProp[], elapsed: number, reducedMotion: boolean): void {
  for (const prop of props) {
    const t = reducedMotion ? 0 : elapsed
    prop.group.position.set(
      prop.x + Math.sin(t * 0.52 + prop.phase) * 0.12,
      prop.y + Math.sin(t * 0.78 + prop.phase) * 0.17,
      prop.z + Math.cos(t * 0.64 + prop.phase) * 0.1
    )
    prop.group.rotation.set(
      prop.rotX + Math.sin(t * 0.46 + prop.phase) * 0.1,
      prop.rotY + Math.cos(t * 0.58 + prop.phase) * 0.16,
      prop.rotZ + Math.sin(t * 0.7 + prop.phase) * 0.12
    )
  }
}

export function createTadc2World(lowPower: boolean): ProjectWorldInstance {
  const root = new THREE.Group()
  root.name = 'tadc2World'
  root.visible = false

  const leftWing = new THREE.Group()
  leftWing.name = 'leftWing'
  const rightWing = new THREE.Group()
  rightWing.name = 'rightWing'
  root.add(leftWing, rightWing)

  const shellMaterial = createObsidianSculptMaterial({
    colorA: TADC_A,
    colorB: TADC_B,
    colorC: TADC_C,
    patternMode: 3,
    veinIntensity: 0.95,
    glassiness: 0.34,
    side: THREE.DoubleSide,
  })
  const glassMaterial = createDichroicGlassMaterial({
    colorA: TADC_B,
    colorB: TADC_A,
    colorC: TADC_C,
    opacity: 0.88,
  })
  const crimsonFilament = createEnergyFilamentMaterial({
    colorA: TADC_A,
    colorB: TADC_B,
    opacity: 0.92,
    speed: 1.15,
  })
  const cobaltFilament = createEnergyFilamentMaterial({
    colorA: TADC_C,
    colorB: TADC_B,
    opacity: 0.9,
    speed: 0.95,
    phaseOffset: 0.45,
  })

  const leftProps: FloatingCircusProp[] = []
  addFloatingProp(
    leftWing,
    buildBigTop(lowPower, shellMaterial, glassMaterial, crimsonFilament, cobaltFilament),
    [0, -0.05, 0],
    0.68,
    0.2,
    leftProps
  )
  addFloatingProp(
    leftWing,
    buildBalloon(0, lowPower, glassMaterial, cobaltFilament, TADC_B),
    [-0.52, 0.92, 0.18],
    0.76,
    1.1,
    leftProps
  )
  addFloatingProp(
    leftWing,
    buildBalloon(1, lowPower, glassMaterial, crimsonFilament, TADC_C),
    [0.55, 0.64, -0.18],
    0.62,
    2.4,
    leftProps
  )
  addFloatingProp(leftWing, buildStar(lowPower, glassMaterial, TADC_C), [-0.56, -1.0, 0.2], 0.72, 3.1, leftProps)
  addFloatingProp(leftWing, buildStar(lowPower, glassMaterial, TADC_A), [0.54, -0.92, -0.1], 0.54, 4.0, leftProps)

  const rightProps: FloatingCircusProp[] = []
  addFloatingProp(
    rightWing,
    buildTopHat(lowPower, shellMaterial, glassMaterial, crimsonFilament),
    [0, 0.63, 0],
    0.72,
    0.6,
    rightProps
  )
  addFloatingProp(
    rightWing,
    buildJugglingClub(0, lowPower, shellMaterial, cobaltFilament, TADC_A),
    [-0.55, -0.33, 0.12],
    0.72,
    1.3,
    rightProps
  )
  addFloatingProp(
    rightWing,
    buildJugglingClub(1, lowPower, shellMaterial, crimsonFilament, TADC_B),
    [0.54, -0.22, -0.12],
    0.64,
    2.5,
    rightProps
  )
  addFloatingProp(
    rightWing,
    buildJugglingClub(2, lowPower, glassMaterial, cobaltFilament, TADC_C),
    [0.08, -1.2, 0.1],
    0.56,
    3.4,
    rightProps
  )
  const hoop = buildCarnivalRing(lowPower, crimsonFilament, '#FDF4FF')
  hoop.rotation.set(0.8, 0.25, -0.18)
  addFloatingProp(rightWing, hoop, [0.52, 1.34, -0.2], 0.72, 4.1, rightProps)
  addFloatingProp(rightWing, buildStar(lowPower, glassMaterial, TADC_B), [-0.5, 1.3, 0.14], 0.55, 4.8, rightProps)

  const leftConfetti = createWingEmbers({
    count: lowPower ? 24 : 44,
    radiusX: 1.0,
    heightY: 3.4,
    radiusZ: 0.72,
    colorA: TADC_A,
    colorB: TADC_B,
    seed: 505,
  })
  const rightConfetti = createWingEmbers({
    count: lowPower ? 24 : 44,
    radiusX: 1.0,
    heightY: 3.4,
    radiusZ: 0.72,
    colorA: TADC_B,
    colorB: TADC_C,
    seed: 515,
  })
  leftWing.add(leftConfetti)
  rightWing.add(rightConfetti)

  const updateMaterials = collectArtifactUpdaters(root)

  return {
    id: 'the-amazing-digital-circus-2',
    root,
    setActive(active) {
      root.visible = active
    },
    update(ctx) {
      const rev = applyBilateralWingPose(leftWing, rightWing, ctx, {
        leftY: 0.0,
        rightY: 0.0,
        baseScale: 0.8,
        mobileScale: 0.43,
        yawInward: 0.28,
      })
      updateMaterials(ctx.elapsed, rev, ctx.mouseX, ctx.mouseY, ctx.chapterProgress)
      updateFloatingProps(leftProps, ctx.elapsed, ctx.reducedMotion)
      updateFloatingProps(rightProps, ctx.elapsed + 0.6, ctx.reducedMotion)
    },
    dispose() {
      disposeObject3D(root)
    },
  }
}
