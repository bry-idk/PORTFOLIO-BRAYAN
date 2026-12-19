import * as THREE from 'three'
import {
  collectArtifactUpdaters,
  createDichroicGlassMaterial,
  createEnergyFilamentMaterial,
  createObsidianSculptMaterial,
  createWingEmbers,
  createWireframeLineMaterial,
  createWireframeOverlay,
} from './artifactMaterials'
import {
  applyBilateralWingPose,
  disposeObject3D,
  ProjectWorldInstance,
} from './worldUtils'

const PAL_A = '#F59E0B' // Warm gold amber
const PAL_B = '#10B981' // Sanctuary emerald
const PAL_C = '#261D59' // Twilight indigo

interface AnimatedLeaf {
  group: THREE.Group
  phase: number
  baseScale: number
  startX: number
  depthOffset: number
  driftAmplitude: number
  driftSpeed: number
  fallSpeed: number
  flutterSpeed: number
}

interface LeafVariantBuffers {
  surfaceGeo: THREE.BufferGeometry
  lineGeo: THREE.BufferGeometry
}

interface LeafProfileStation {
  y: number
  halfW: number
  sweepY?: number
}

function makeFacetedLeafBuffers(
  stations: readonly LeafProfileStation[],
  vFoldFactor: number,
  stemY: number
): LeafVariantBuffers {
  const n = stations.length - 1
  const minY = stations[0].y
  const maxY = stations[n].y
  const spanY = Math.max(0.01, maxY - minY)

  const camberZ = (y: number): number => {
    const u = (y - minY) / spanY
    return Math.sin(u * Math.PI) * 0.055 - Math.pow(Math.max(0, u - 0.55), 2) * 0.14
  }

  const spinePts: THREE.Vector3[] = []
  const leftPts: THREE.Vector3[] = []
  const rightPts: THREE.Vector3[] = []

  for (let i = 0; i <= n; i++) {
    const st = stations[i]
    const sy = st.y + (st.sweepY ?? 0)
    const spinePt = new THREE.Vector3(0, st.y, camberZ(st.y))
    spinePts.push(spinePt)
    if (st.halfW > 0) {
      const lift = st.halfW * vFoldFactor
      const rimZ = camberZ(sy) + lift
      leftPts.push(new THREE.Vector3(-st.halfW, sy, rimZ))
      rightPts.push(new THREE.Vector3(st.halfW, sy, rimZ))
    } else {
      leftPts.push(spinePt.clone())
      rightPts.push(spinePt.clone())
    }
  }

  // Triangulate clean 3D faceted blade surface (two triangles per blade quad)
  const triPositions: number[] = []
  const triUvs: number[] = []
  const pushTri = (
    a: THREE.Vector3,
    b: THREE.Vector3,
    c: THREE.Vector3,
    ua: number,
    ub: number,
    uc: number
  ) => {
    triPositions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z)
    triUvs.push(
      ua,
      (a.y - minY) / spanY,
      ub,
      (b.y - minY) / spanY,
      uc,
      (c.y - minY) / spanY
    )
  }

  for (let i = 0; i < n; i++) {
    if (i === 0) {
      pushTri(spinePts[0], leftPts[1], spinePts[1], 0.5, 0.0, 0.5)
      pushTri(spinePts[0], spinePts[1], rightPts[1], 0.5, 0.5, 1.0)
    } else if (i === n - 1) {
      pushTri(spinePts[i], leftPts[i], spinePts[n], 0.5, 0.0, 0.5)
      pushTri(spinePts[i], spinePts[n], rightPts[i], 0.5, 0.5, 1.0)
    } else {
      pushTri(spinePts[i], leftPts[i], leftPts[i + 1], 0.5, 0.0, 0.0)
      pushTri(spinePts[i], leftPts[i + 1], spinePts[i + 1], 0.5, 0.0, 0.5)
      pushTri(spinePts[i], spinePts[i + 1], rightPts[i + 1], 0.5, 0.5, 1.0)
      pushTri(spinePts[i], rightPts[i + 1], rightPts[i], 0.5, 1.0, 1.0)
    }
  }

  const surfaceGeo = new THREE.BufferGeometry()
  surfaceGeo.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(triPositions, 3)
  )
  surfaceGeo.setAttribute('uv', new THREE.Float32BufferAttribute(triUvs, 2))
  surfaceGeo.computeVertexNormals()
  surfaceGeo.computeBoundingSphere()

  // Razor-clean wireframe segments lying strictly along surface creases & perimeter
  const linePositions: number[] = []
  const pushEdge = (a: THREE.Vector3, b: THREE.Vector3) => {
    linePositions.push(a.x, a.y, a.z, b.x, b.y, b.z)
  }

  // Petiole stem
  pushEdge(new THREE.Vector3(0, stemY, camberZ(minY) - 0.018), spinePts[0])

  for (let i = 0; i < n; i++) {
    // Central spine midrib
    pushEdge(spinePts[i], spinePts[i + 1])

    // Left & right perimeter contour
    if (i === 0) {
      pushEdge(spinePts[0], leftPts[1])
      pushEdge(spinePts[0], rightPts[1])
    } else if (i === n - 1) {
      pushEdge(leftPts[i], spinePts[n])
      pushEdge(rightPts[i], spinePts[n])
    } else {
      pushEdge(leftPts[i], leftPts[i + 1])
      pushEdge(rightPts[i], rightPts[i + 1])
      // Exact faceted diagonal crease from spine[i] to outer rim[i+1]
      pushEdge(spinePts[i], leftPts[i + 1])
      pushEdge(spinePts[i], rightPts[i + 1])
    }
  }

  const lineGeo = new THREE.BufferGeometry()
  lineGeo.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(linePositions, 3)
  )
  lineGeo.computeBoundingSphere()

  return { surfaceGeo, lineGeo }
}

function createLeafSharedAssets(): [LeafVariantBuffers, LeafVariantBuffers] {
  // Variant A: Slender lanceolate tropical Palenque leaf
  const lanceLeaf = makeFacetedLeafBuffers(
    [
      { y: -0.36, halfW: 0 },
      { y: -0.22, halfW: 0.13, sweepY: 0.04 },
      { y: -0.02, halfW: 0.19, sweepY: 0.05 },
      { y: 0.20, halfW: 0.15, sweepY: 0.05 },
      { y: 0.38, halfW: 0.08, sweepY: 0.03 },
      { y: 0.54, halfW: 0 },
    ],
    0.34,
    -0.50
  )

  // Variant B: Broad faceted origami-diamond sanctuary leaf
  const canopyLeaf = makeFacetedLeafBuffers(
    [
      { y: -0.32, halfW: 0 },
      { y: -0.14, halfW: 0.22, sweepY: 0.03 },
      { y: 0.08, halfW: 0.24, sweepY: 0.04 },
      { y: 0.28, halfW: 0.14, sweepY: 0.04 },
      { y: 0.48, halfW: 0 },
    ],
    0.40,
    -0.46
  )

  return [lanceLeaf, canopyLeaf]
}

function buildOrigamiLeaf(
  buffers: LeafVariantBuffers,
  glassMat: THREE.Material,
  lineMat: THREE.LineBasicMaterial
): THREE.Group {
  const group = new THREE.Group()
  const surface = new THREE.Mesh(buffers.surfaceGeo, glassMat)
  const wireframe = new THREE.LineSegments(buffers.lineGeo, lineMat)
  group.add(surface, wireframe)
  return group
}

export function createPalenqueWorld(lowPower: boolean): ProjectWorldInstance {
  const root = new THREE.Group()
  root.name = 'palenqueWorld'
  root.visible = false

  const leftWing = new THREE.Group()
  leftWing.name = 'leftWing'
  const rightWing = new THREE.Group()
  rightWing.name = 'rightWing'
  root.add(leftWing, rightWing)

  const obsidianMat = createObsidianSculptMaterial({
    colorA: PAL_A,
    colorB: PAL_B,
    colorC: PAL_C,
    patternMode: 0,
    veinIntensity: 1.05,
    glassiness: 0.28,
  })
  const glassEmeraldMat = createDichroicGlassMaterial({
    colorA: PAL_B,
    colorB: PAL_A,
    colorC: PAL_C,
    opacity: 0.78,
  })
  const glassAmberMat = createDichroicGlassMaterial({
    colorA: PAL_A,
    colorB: PAL_B,
    colorC: PAL_C,
    opacity: 0.80,
  })
  const filamentGoldMat = createEnergyFilamentMaterial({
    colorA: PAL_A,
    colorB: PAL_B,
    opacity: 0.92,
    speed: 0.9,
  })

  // =========================================================================
  // LEFT WING: Faceted 3D Origami-Glass Sanctuary Leaves (Shared GPU Buffers)
  // =========================================================================
  const leafVariants = createLeafSharedAssets()
  const leafGlassMats = [glassEmeraldMat, glassAmberMat] as const
  const leafLineMats = [PAL_B, PAL_A, '#FEF3C7'].map((color) =>
    createWireframeLineMaterial(color, 0.72)
  )
  const leafFlock = new THREE.Group()
  leafFlock.name = 'animatedWireframeLeaves'
  const animatedLeaves: AnimatedLeaf[] = []
  const leafCount = lowPower ? 9 : 15

  for (let i = 0; i < leafCount; i++) {
    const baseScale = 0.36 + (i % 4) * 0.07
    const leaf = buildOrigamiLeaf(
      leafVariants[i % leafVariants.length],
      leafGlassMats[i % leafGlassMats.length],
      leafLineMats[i % leafLineMats.length]
    )
    leaf.scale.setScalar(baseScale)
    leafFlock.add(leaf)
    // Golden-ratio staggered phase avoids vertical clumping across wraparound
    const goldenPhase = (i * 0.6180339 + 0.11) % 1
    const spreadSlot = ((i % 5) - 2) * 0.24 + (i % 2 === 0 ? -0.05 : 0.04)
    animatedLeaves.push({
      group: leaf,
      phase: goldenPhase,
      baseScale,
      startX: THREE.MathUtils.clamp(spreadSlot, -0.58, 0.46),
      depthOffset: (((i * 3) % 5) - 2) * 0.12,
      driftAmplitude: 0.15 + (i % 4) * 0.045,
      driftSpeed: 0.36 + (i % 3) * 0.11,
      fallSpeed: 0.085 + (i % 5) * 0.014,
      flutterSpeed: 1.85 + (i % 4) * 0.35,
    })
  }

  const leftEmbers = createWingEmbers({
    count: lowPower ? 22 : 42,
    radiusX: 0.88,
    heightY: 3.4,
    radiusZ: 0.65,
    colorA: PAL_A,
    colorB: PAL_B,
    seed: 101,
  })
  leftWing.add(leafFlock, leftEmbers)

  // =========================================================================
  // RIGHT WING: Suspended Ritual Lantern Astrolabe + Gimbal Halos
  // =========================================================================
  const lanternGroup = new THREE.Group()

  // Lathe obsidian crown & base of the ritual sanctuary lantern
  const crownPoints = [
    new THREE.Vector2(0.01, 0.82),
    new THREE.Vector2(0.16, 0.68),
    new THREE.Vector2(0.42, 0.56),
    new THREE.Vector2(0.48, 0.48),
    new THREE.Vector2(0.38, 0.44),
  ]
  const basePoints = [
    new THREE.Vector2(0.36, -0.44),
    new THREE.Vector2(0.46, -0.50),
    new THREE.Vector2(0.28, -0.68),
    new THREE.Vector2(0.09, -0.92),
    new THREE.Vector2(0.01, -1.04),
  ]
  const latheSegs = lowPower ? 8 : 16
  const crownGeo = new THREE.LatheGeometry(crownPoints, latheSegs)
  const baseGeo = new THREE.LatheGeometry(basePoints, latheSegs)
  const crownMesh = new THREE.Mesh(crownGeo, obsidianMat)
  const baseMesh = new THREE.Mesh(baseGeo, obsidianMat)
  crownMesh.add(createWireframeOverlay(crownGeo, PAL_A, 0.4, 20))
  baseMesh.add(createWireframeOverlay(baseGeo, PAL_A, 0.4, 20))
  lanternGroup.add(crownMesh, baseMesh)

  // Smoked amber dichroic lantern vessel chamber
  const chamberGeo = new THREE.CylinderGeometry(0.34, 0.30, 0.90, 8, 1, true)
  const chamberMesh = new THREE.Mesh(chamberGeo, glassAmberMat)
  chamberMesh.add(createWireframeOverlay(chamberGeo, PAL_A, 0.34, 18))
  lanternGroup.add(chamberMesh)

  // 4 Carved Meridian Cage Ribs around the chamber
  const ribCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.36, -0.46, 0),
    new THREE.Vector3(0.52, 0.0, 0),
    new THREE.Vector3(0.40, 0.48, 0),
  ])
  const ribGeo = new THREE.TubeGeometry(ribCurve, lowPower ? 14 : 22, 0.032, 6, false)
  for (let i = 0; i < 4; i++) {
    const rib = new THREE.Mesh(ribGeo, obsidianMat)
    rib.rotation.y = (i * Math.PI) / 2
    rib.add(createWireframeOverlay(ribGeo, PAL_A, 0.45, 22))
    lanternGroup.add(rib)
  }

  // Vertical suspension rod bleeding upwards
  const spireRodGeo = new THREE.CylinderGeometry(0.022, 0.036, 1.05, 8)
  const spireRod = new THREE.Mesh(spireRodGeo, obsidianMat)
  spireRod.position.y = 1.32
  spireRod.add(createWireframeOverlay(spireRodGeo, PAL_A, 0.38, 12))
  lanternGroup.add(spireRod)

  // Levitating Flame-Crystal Core inside chamber
  const coreGeo = new THREE.OctahedronGeometry(0.22, 0)
  const coreMesh = new THREE.Mesh(coreGeo, glassAmberMat)
  coreMesh.scale.set(0.72, 1.48, 0.72)
  coreMesh.add(createWireframeOverlay(coreGeo, '#FDE68A', 0.85, 8))
  lanternGroup.add(coreMesh)

  // 2 Counter-Rotating Gimbal Halos
  const gimbalAGeo = new THREE.TorusGeometry(0.68, 0.015, 10, lowPower ? 40 : 72)
  const gimbalBGeo = new THREE.TorusGeometry(0.84, 0.012, 10, lowPower ? 40 : 72)
  const gimbalA = new THREE.Mesh(gimbalAGeo, filamentGoldMat)
  const gimbalB = new THREE.Mesh(gimbalBGeo, filamentGoldMat)
  gimbalA.rotation.set(0.85, 0.25, 0.35)
  gimbalB.rotation.set(-0.65, -0.4, 0.9)
  lanternGroup.add(gimbalA, gimbalB)

  // 4 Orbiting Carved Obsidian Relic Shards
  const shardGeo = new THREE.OctahedronGeometry(0.11, 0)
  const shards: THREE.Mesh[] = []
  for (let i = 0; i < 4; i++) {
    const shard = new THREE.Mesh(shardGeo, obsidianMat)
    shard.scale.set(0.65, 1.9, 0.55)
    shard.add(createWireframeOverlay(shardGeo, i % 2 === 0 ? PAL_A : PAL_B, 0.55, 12))
    lanternGroup.add(shard)
    shards.push(shard)
  }

  const rightEmbers = createWingEmbers({
    count: lowPower ? 22 : 42,
    radiusX: 0.88,
    heightY: 3.3,
    radiusZ: 0.65,
    colorA: PAL_B,
    colorB: PAL_A,
    seed: 109,
  })
  rightWing.add(lanternGroup, rightEmbers)

  const updateMaterials = collectArtifactUpdaters(root)

  return {
    id: 'cronicas-de-palenque',
    root,
    setActive(active) {
      root.visible = active
    },
    update(ctx) {
      const rev = applyBilateralWingPose(leftWing, rightWing, ctx, {
        leftY: -0.05,
        rightY: 0.05,
        baseScale: 0.82,
        mobileScale: 0.44,
        yawInward: 0.26,
      })
      updateMaterials(ctx.elapsed, rev, ctx.mouseX, ctx.mouseY, ctx.chapterProgress)

      const t = ctx.elapsed

      // Leaves descend at staggered intervals, drifting and fluttering in the breeze.
      const motionTime = ctx.reducedMotion ? 0 : t
      leafFlock.rotation.set(
        0,
        Math.sin(motionTime * 0.18) * 0.08,
        Math.sin(motionTime * 0.30) * 0.025
      )
      for (let i = 0; i < animatedLeaves.length; i++) {
        const leaf = animatedLeaves[i]
        const phase = (leaf.phase + motionTime * leaf.fallSpeed) % 1
        const edgeFade =
          Math.min(1, phase / 0.14) * Math.min(1, (1 - phase) / 0.14)
        const flutter = motionTime * leaf.flutterSpeed + leaf.phase * Math.PI * 2
        const sway = Math.sin(motionTime * leaf.driftSpeed + leaf.phase * Math.PI * 2)
        leaf.group.position.set(
          leaf.startX + sway * leaf.driftAmplitude,
          1.72 -
            phase * 3.44 +
            Math.sin(motionTime * 0.8 + leaf.phase * 7) * 0.04,
          leaf.depthOffset +
            Math.cos(motionTime * 0.45 + leaf.phase * 6) * 0.12
        )
        leaf.group.rotation.set(
          Math.sin(flutter * 0.55) * 0.42,
          Math.sin(motionTime * 0.65 + leaf.phase * 8) * 0.62,
          Math.sin(flutter) * 0.68
        )
        leaf.group.scale.setScalar(leaf.baseScale * (0.25 + 0.75 * edgeFade))
      }

      // Ritual Lantern Astrolabe motion
      lanternGroup.position.y = ctx.reducedMotion ? 0 : Math.sin(t * 0.75) * 0.07
      if (!ctx.reducedMotion) {
        coreMesh.rotation.y = -t * 0.8
        coreMesh.rotation.z = Math.sin(t * 1.1) * 0.14
        gimbalA.rotation.y = t * 0.42
        gimbalA.rotation.x = 0.85 + Math.sin(t * 0.5) * 0.18
        gimbalB.rotation.z = -t * 0.36
        gimbalB.rotation.y = -0.4 + Math.cos(t * 0.45) * 0.22
      }

      for (let i = 0; i < shards.length; i++) {
        const a = (i * Math.PI) / 2 + (ctx.reducedMotion ? 0 : t * 0.38)
        const rad = 0.72 + Math.sin(t * 0.9 + i) * 0.06
        shards[i].position.set(
          Math.cos(a) * rad,
          -0.25 + (i % 2 === 0 ? 0.35 : -0.15) + Math.sin(t * 1.1 + i * 1.5) * 0.12,
          Math.sin(a) * rad * 0.65
        )
        shards[i].rotation.y = -a
        shards[i].rotation.z = Math.sin(t * 0.7 + i) * 0.22
      }
    },
    dispose() {
      disposeObject3D(root)
    },
  }
}
