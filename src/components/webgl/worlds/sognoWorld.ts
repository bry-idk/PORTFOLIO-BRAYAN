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

const SOGNO_A = '#A855F7' // Violet
const SOGNO_B = '#22D3EE' // Spatial Cyan
const SOGNO_C = '#FACC15' // Luminous Gold

interface TurningPage {
  mesh: THREE.Mesh
  phase: number
}

function buildCurvedFolioPage(
  width: number,
  height: number,
  curveDepth: number,
  segX: number,
  segY: number
): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(width, height, segX, segY)
  geo.translate(width * 0.5, 0, 0)
  const pos = geo.attributes.position as THREE.BufferAttribute
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const y = pos.getY(i)
    const u = x / width
    const bend = Math.sin(u * Math.PI) * curveDepth + Math.sin(u * 2.4 + y * 0.9) * 0.022
    pos.setZ(i, bend)
  }
  geo.computeVertexNormals()
  return geo
}

function createPageOutline(
  geometry: THREE.BufferGeometry,
  color: THREE.ColorRepresentation,
  opacity: number
): THREE.LineSegments {
  const material = new THREE.LineBasicMaterial({
    color,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
  material.userData.baseOpacity = Math.min(0.46, Math.max(0.16, opacity * 0.62))
  // Keep the page silhouette while filtering the triangulation used to bend it.
  return new THREE.LineSegments(new THREE.EdgesGeometry(geometry, 22), material)
}

function buildOpenWireframeBook(
  pageMaterial: THREE.ShaderMaterial,
  coverMaterial: THREE.ShaderMaterial,
  wireColors: THREE.ColorRepresentation[],
  coverWireColor: THREE.ColorRepresentation,
  lowPower: boolean
): { group: THREE.Group; turningPages: TurningPage[] } {
  const group = new THREE.Group()
  group.name = 'openWireframeBook'

  const pageWidth = 1.02
  const pageHeight = 1.72
  const pageGeo = buildCurvedFolioPage(
    pageWidth,
    pageHeight,
    0.10,
    lowPower ? 5 : 8,
    lowPower ? 6 : 9
  )

  // A narrow bound spine and two hard-cover halves make the open silhouette clear.
  const coverGeo = new THREE.BoxGeometry(pageWidth + 0.10, pageHeight + 0.12, 0.09)
  for (const side of [-1, 1]) {
    const cover = new THREE.Mesh(coverGeo, coverMaterial)
    cover.position.set(side * pageWidth * 0.5, 0, -0.07)
    cover.rotation.y = -side * 0.035
    cover.add(createWireframeOverlay(coverGeo, coverWireColor, 0.62, 10))
    group.add(cover)
  }

  const spineGeo = new THREE.BoxGeometry(0.16, pageHeight + 0.16, 0.14)
  const spine = new THREE.Mesh(spineGeo, coverMaterial)
  spine.position.z = -0.055
  spine.add(createWireframeOverlay(spineGeo, SOGNO_C, 0.72, 10))
  group.add(spine)

  // Layered resting sheets leave a visible spread on both sides of the spine.
  for (const side of [-1, 1]) {
    for (let layer = 0; layer < 3; layer++) {
      const page = new THREE.Mesh(pageGeo, pageMaterial)
      page.scale.x = side
      page.position.set(0, (layer - 1) * 0.018, 0.018 + layer * 0.006)
      page.rotation.y = side * (0.035 + layer * 0.018)
      page.add(
        createPageOutline(
          pageGeo,
          wireColors[(layer + (side < 0 ? 1 : 0)) % wireColors.length],
          0.58
        )
      )
      group.add(page)
    }
  }

  // Staggered leaves travel across the spine continuously, like a book being browsed.
  const turningPages: TurningPage[] = []
  for (let i = 0; i < 4; i++) {
    const page = new THREE.Mesh(pageGeo, pageMaterial)
    page.position.z = 0.048 + i * 0.006
    page.visible = false
    page.add(createPageOutline(pageGeo, wireColors[i % wireColors.length], 0.72))
    group.add(page)
    turningPages.push({ mesh: page, phase: i * 0.25 })
  }

  return { group, turningPages }
}

function addMagicTrail(
  book: THREE.Group,
  material: THREE.ShaderMaterial,
  direction: number,
  lowPower: boolean
): void {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.9, 0.12),
    new THREE.Vector3(direction * 0.28, -0.38, 0.36),
    new THREE.Vector3(direction * 0.34, 0.26, 0.24),
    new THREE.Vector3(direction * 0.08, 0.98, 0.42),
  ])
  const geometry = new THREE.TubeGeometry(curve, lowPower ? 20 : 32, 0.012, 6, false)
  book.add(new THREE.Mesh(geometry, material))
}

function animateTurningPages(
  pages: TurningPage[],
  elapsed: number,
  reducedMotion: boolean
): void {
  for (const page of pages) {
    if (reducedMotion) {
      page.mesh.visible = page.phase === 0
      page.mesh.rotation.set(0, 0, 0)
      continue
    }

    const cycle = (elapsed * 0.26 + page.phase) % 1
    const turnStart = 0.12
    const turnEnd = 0.52
    page.mesh.visible = cycle >= turnStart && cycle <= turnEnd
    const progress = THREE.MathUtils.clamp((cycle - turnStart) / (turnEnd - turnStart), 0, 1)
    const eased = progress * progress * (3 - 2 * progress)
    page.mesh.rotation.y = -Math.PI * eased
    page.mesh.rotation.x = Math.sin(eased * Math.PI) * 0.1
  }
}

export function createSognoWorld(lowPower: boolean): ProjectWorldInstance {
  const root = new THREE.Group()
  root.name = 'sognoWorld'
  root.visible = false

  const leftWing = new THREE.Group()
  leftWing.name = 'leftWing'
  const rightWing = new THREE.Group()
  rightWing.name = 'rightWing'
  root.add(leftWing, rightWing)

  const coverMaterial = createObsidianSculptMaterial({
    colorA: SOGNO_A,
    colorB: SOGNO_B,
    colorC: SOGNO_C,
    patternMode: 2,
    veinIntensity: 1.05,
    glassiness: 0.32,
  })
  const pageMaterial = createDichroicGlassMaterial({
    colorA: SOGNO_B,
    colorB: SOGNO_A,
    colorC: SOGNO_C,
    opacity: 0.8,
  })
  const cyanGoldFilament = createEnergyFilamentMaterial({
    colorA: SOGNO_B,
    colorB: SOGNO_C,
    opacity: 0.92,
    speed: 1.15,
  })
  const violetCyanFilament = createEnergyFilamentMaterial({
    colorA: SOGNO_A,
    colorB: SOGNO_B,
    opacity: 0.9,
    speed: 0.95,
    phaseOffset: 0.4,
  })

  const leftBook = buildOpenWireframeBook(
    pageMaterial,
    coverMaterial,
    [SOGNO_B, SOGNO_A, SOGNO_C],
    SOGNO_B,
    lowPower
  )
  const rightBook = buildOpenWireframeBook(
    pageMaterial,
    coverMaterial,
    [SOGNO_A, SOGNO_C, SOGNO_B],
    SOGNO_A,
    lowPower
  )
  addMagicTrail(leftBook.group, cyanGoldFilament, 1, lowPower)
  addMagicTrail(rightBook.group, violetCyanFilament, -1, lowPower)
  // Tilt each open spread toward the floor so the books read as resting flat.
  leftBook.group.rotation.x = -Math.PI / 3
  rightBook.group.rotation.x = -Math.PI / 3

  const leftMagic = createWingEmbers({
    count: lowPower ? 30 : 58,
    radiusX: 1.18,
    heightY: 2.7,
    radiusZ: 0.72,
    colorA: SOGNO_B,
    colorB: SOGNO_A,
    seed: 303,
  })
  const rightMagic = createWingEmbers({
    count: lowPower ? 30 : 58,
    radiusX: 1.18,
    heightY: 2.7,
    radiusZ: 0.72,
    colorA: SOGNO_C,
    colorB: SOGNO_B,
    seed: 313,
  })
  leftWing.add(leftBook.group, leftMagic)
  rightWing.add(rightBook.group, rightMagic)

  const updateMaterials = collectArtifactUpdaters(root)

  return {
    id: 'sogno',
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
      animateTurningPages(leftBook.turningPages, ctx.elapsed, ctx.reducedMotion)
      animateTurningPages(rightBook.turningPages, ctx.elapsed + 1.1, ctx.reducedMotion)
    },
    dispose() {
      disposeObject3D(root)
    },
  }
}
