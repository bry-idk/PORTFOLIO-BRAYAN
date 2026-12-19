import * as THREE from 'three'
import {
  collectArtifactUpdaters,
  createDichroicGlassMaterial,
  createEnergyFilamentMaterial,
  createObsidianSculptMaterial,
  createWingEmbers,
  createWireframeOverlay,
  createWireframeShellMaterial,
} from './artifactMaterials'
import {
  applyBilateralWingPose,
  disposeObject3D,
  ProjectWorldInstance,
} from './worldUtils'

const VES_A = '#F59E0B' // Molten Pre-Columbian Gold
const VES_B = '#C74038' // Terracotta Ochre
const VES_C = '#382914' // Smoked Obsidian Clay

export function createVestigioWorld(lowPower: boolean): ProjectWorldInstance {
  const root = new THREE.Group()
  root.name = 'vestigioWorld'
  root.visible = false

  const leftWing = new THREE.Group()
  leftWing.name = 'leftWing'
  const rightWing = new THREE.Group()
  rightWing.name = 'rightWing'
  root.add(leftWing, rightWing)

  const obsidianClayMat = createObsidianSculptMaterial({
    colorA: VES_A,
    colorB: VES_B,
    colorC: VES_C,
    patternMode: 4,
    veinIntensity: 1.15,
    glassiness: 0.24,
    side: THREE.DoubleSide,
  })
  const glassGoldAuraMat = createDichroicGlassMaterial({
    colorA: VES_A,
    colorB: VES_B,
    colorC: VES_C,
    opacity: 0.72,
  })
  const filamentGoldMat = createEnergyFilamentMaterial({
    colorA: VES_A,
    colorB: '#FDE68A',
    opacity: 0.94,
    speed: 1.0,
  })

  // =========================================================================
  // LEFT WING: Monumental Obsidian-Clay & Molten-Gold Ceremonial Amphora
  // =========================================================================
  const amphoraGroup = new THREE.Group()

  // Smooth pre-Columbian ceremonial amphora silhouette (~2.45 tall)
  const amphoraProfile = [
    new THREE.Vector2(0.01, -1.16),
    new THREE.Vector2(0.28, -1.14),
    new THREE.Vector2(0.32, -1.04),
    new THREE.Vector2(0.24, -0.92),
    new THREE.Vector2(0.56, -0.45),
    new THREE.Vector2(0.72, 0.05),
    new THREE.Vector2(0.64, 0.52),
    new THREE.Vector2(0.36, 0.84),
    new THREE.Vector2(0.29, 1.02),
    new THREE.Vector2(0.42, 1.24),
    new THREE.Vector2(0.46, 1.32),
    new THREE.Vector2(0.39, 1.34),
    new THREE.Vector2(0.34, 1.22),
  ]
  const latheSegs = lowPower ? 26 : 48
  const wireCeramicMat = createWireframeShellMaterial({
    colorA: VES_A,
    colorB: VES_B,
    opacity: 0.30,
  })
  const amphoraGeo = new THREE.LatheGeometry(amphoraProfile, latheSegs)
  const amphoraMesh = new THREE.Mesh(amphoraGeo, obsidianClayMat)
  amphoraMesh.add(createWireframeOverlay(amphoraGeo, VES_A, 0.24, 34))
  amphoraMesh.add(new THREE.Mesh(amphoraGeo, wireCeramicMat))
  amphoraGroup.add(amphoraMesh)

  // Smoked-gold Fresnel Dichroic Aura Shell hugging the amphora
  const auraMesh = new THREE.Mesh(amphoraGeo, glassGoldAuraMat)
  auraMesh.scale.set(1.06, 1.03, 1.06)
  amphoraGroup.add(auraMesh)

  // Levitating Obsidian-Gold Ritual Pedestal Ring below base
  const plinthGeo = new THREE.CylinderGeometry(0.48, 0.58, 0.14, lowPower ? 24 : 40)
  const plinthMesh = new THREE.Mesh(plinthGeo, obsidianClayMat)
  plinthMesh.position.y = -1.42
  plinthMesh.add(createWireframeOverlay(plinthGeo, VES_A, 0.55, 22))
  amphoraGroup.add(plinthMesh)

  // Inclined Hand-Tracking Constellation Halo Ring + 7 Luminous Landmark Nodes
  const gestureRingGroup = new THREE.Group()
  gestureRingGroup.rotation.set(0.95, 0.25, -0.35)
  const gestureHaloGeo = new THREE.TorusGeometry(0.96, 0.013, 10, lowPower ? 40 : 72)
  const gestureHalo = new THREE.Mesh(gestureHaloGeo, filamentGoldMat)
  gestureRingGroup.add(gestureHalo)

  const landmarkGeo = new THREE.OctahedronGeometry(0.055, 0)
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2
    const node = new THREE.Mesh(landmarkGeo, glassGoldAuraMat)
    node.position.set(Math.cos(a) * 0.96, Math.sin(a) * 0.96, 0)
    node.add(createWireframeOverlay(landmarkGeo, '#FDE68A', 0.9, 10))
    gestureRingGroup.add(node)
  }
  amphoraGroup.add(gestureRingGroup)

  const leftEmbers = createWingEmbers({
    count: lowPower ? 24 : 44,
    radiusX: 0.92,
    heightY: 3.4,
    radiusZ: 0.68,
    colorA: VES_A,
    colorB: VES_B,
    seed: 707,
  })
  leftWing.add(amphoraGroup, leftEmbers)

  // =========================================================================
  // RIGHT WING: Deconstructed Archaeological Bowl + Orbiting Shards
  // =========================================================================
  const bowlGroup = new THREE.Group()

  const bowlProfile = [
    new THREE.Vector2(0.01, -0.58),
    new THREE.Vector2(0.24, -0.56),
    new THREE.Vector2(0.28, -0.46),
    new THREE.Vector2(0.62, -0.18),
    new THREE.Vector2(0.76, 0.16),
    new THREE.Vector2(0.68, 0.34),
    new THREE.Vector2(0.62, 0.34),
    new THREE.Vector2(0.68, 0.14),
    new THREE.Vector2(0.48, -0.22),
    new THREE.Vector2(0.01, -0.34),
  ]
  const bowlGeo = new THREE.LatheGeometry(bowlProfile, latheSegs)
  const bowlMesh = new THREE.Mesh(bowlGeo, obsidianClayMat)
  bowlMesh.add(createWireframeOverlay(bowlGeo, VES_A, 0.32, 30))
  bowlMesh.add(new THREE.Mesh(bowlGeo, wireCeramicMat))
  bowlGroup.add(bowlMesh)

  const bowlAura = new THREE.Mesh(bowlGeo, glassGoldAuraMat)
  bowlAura.scale.set(1.06, 1.05, 1.06)
  bowlGroup.add(bowlAura)

  // Inner Glowing Kintsugi Essence Crystal suspended inside the bowl
  const essenceGeo = new THREE.OctahedronGeometry(0.19, 0)
  const essenceMesh = new THREE.Mesh(essenceGeo, glassGoldAuraMat)
  essenceMesh.position.y = 0.34
  essenceMesh.scale.set(0.75, 1.35, 0.75)
  essenceMesh.add(createWireframeOverlay(essenceGeo, '#FDE68A', 0.9, 8))
  bowlGroup.add(essenceMesh)

  // Dual Concentric Orbital Filament Rings
  const bowlRingAGeo = new THREE.TorusGeometry(0.92, 0.013, 10, lowPower ? 38 : 68)
  const bowlRingBGeo = new THREE.TorusGeometry(0.74, 0.010, 10, lowPower ? 36 : 60)
  const bowlRingA = new THREE.Mesh(bowlRingAGeo, filamentGoldMat)
  const bowlRingB = new THREE.Mesh(bowlRingBGeo, filamentGoldMat)
  bowlRingA.rotation.set(1.18, 0.25, 0)
  bowlRingB.rotation.set(0.72, -0.45, 0.5)
  bowlGroup.add(bowlRingA, bowlRingB)

  // 7 Floating Curved Ceramic Vessel Shards orbiting in magnetic spiral
  const shardArcGeo = new THREE.CylinderGeometry(
    0.72,
    0.66,
    0.42,
    lowPower ? 6 : 10,
    1,
    true,
    -0.28,
    0.56
  )
  const shardList: Array<{ mesh: THREE.Mesh; baseAngle: number; yOffset: number; radius: number }> = []
  for (let i = 0; i < 7; i++) {
    const shard = new THREE.Mesh(shardArcGeo, obsidianClayMat)
    shard.add(createWireframeOverlay(shardArcGeo, VES_A, 0.65, 18))
    bowlGroup.add(shard)
    shardList.push({
      mesh: shard,
      baseAngle: (i / 7) * Math.PI * 2,
      yOffset: (i - 3) * 0.28,
      radius: 0.22 + (i % 3) * 0.08,
    })
  }

  const rightEmbers = createWingEmbers({
    count: lowPower ? 24 : 44,
    radiusX: 0.94,
    heightY: 3.4,
    radiusZ: 0.68,
    colorA: '#FDE68A',
    colorB: VES_A,
    seed: 719,
  })
  rightWing.add(bowlGroup, rightEmbers)

  const updateMaterials = collectArtifactUpdaters(root)

  return {
    id: 'vestigio',
    root,
    setActive(active) {
      root.visible = active
    },
    update(ctx) {
      const rev = applyBilateralWingPose(leftWing, rightWing, ctx, {
        leftY: -0.02,
        rightY: 0.04,
        baseScale: 0.80,
        mobileScale: 0.43,
        yawInward: 0.26,
      })
      updateMaterials(ctx.elapsed, rev, ctx.mouseX, ctx.mouseY, ctx.chapterProgress)

      const t = ctx.elapsed
      const hover = ctx.reducedMotion ? 0 : Math.sin(t * 0.85) * 0.05

      amphoraMesh.position.y = hover
      auraMesh.position.y = hover
      if (!ctx.reducedMotion) {
        amphoraGroup.rotation.y = t * 0.24
        gestureRingGroup.rotation.z = -0.35 + t * 0.36
        gestureRingGroup.rotation.x = 0.95 + Math.sin(t * 0.45) * 0.14

        bowlMesh.rotation.y = -t * 0.28
        bowlAura.rotation.y = -t * 0.28
        essenceMesh.rotation.y = t * 0.8
        bowlRingA.rotation.z = t * 0.34
        bowlRingB.rotation.z = -t * 0.42
      }

      const spiralSpread = 1.0 - ctx.chapterProgress * 0.35
      for (let i = 0; i < shardList.length; i++) {
        const s = shardList[i]
        const theta = s.baseAngle + (ctx.reducedMotion ? 0 : t * 0.38)
        s.mesh.position.set(
          Math.cos(theta) * s.radius * spiralSpread,
          s.yOffset * spiralSpread + (ctx.reducedMotion ? 0 : Math.sin(t * 1.1 + i) * 0.06),
          Math.sin(theta) * s.radius * spiralSpread
        )
        s.mesh.rotation.y = -theta
        s.mesh.rotation.x = Math.sin(t * 0.6 + i) * 0.16
      }
    },
    dispose() {
      disposeObject3D(root)
    },
  }
}
