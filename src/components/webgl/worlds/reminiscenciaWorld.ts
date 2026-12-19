import * as THREE from 'three'
import {
  collectArtifactUpdaters,
  createEnergyFilamentMaterial,
  createObsidianSculptMaterial,
  createSharedWireframeOverlay,
  createWingEmbers,
  createWireframeLineMaterial,
  createWireframeShellMaterial,
} from './artifactMaterials'
import {
  applyBilateralWingPose,
  disposeObject3D,
  ProjectWorldInstance,
} from './worldUtils'

const REM_A = '#A855F7' // Psychological Violet
const REM_B = '#FACC15' // Amber Gold
const REM_C = '#1F478F' // Abyss Cobalt

const CRT_SCREEN_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const CRT_SCREEN_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  uniform float uTime;
  uniform float uReveal;
  uniform float uChannel;
  uniform vec3 uColorA;
  uniform vec3 uColorB;

  varying vec2 vUv;

  void main() {
    if (uReveal < 0.01) discard;

    vec2 p = vUv * 2.0 - 1.0;
    float edgeDist = max(abs(p.x), abs(p.y));
    float vignette = smoothstep(1.02, 0.42, edgeDist);
    float scanline = 0.68 + 0.32 * sin(vUv.y * 85.0 - uTime * 3.5);
    float sig = 0.0;

    if (uChannel < 0.5) {
      // Channel 0: Oscilloscope sine wave + horizontal axis
      float waveY = sin(p.x * 5.2 + uTime * 3.2) * 0.34 + sin(p.x * 11.0 - uTime * 4.5) * 0.12;
      float beam = exp(-abs(p.y - waveY) * 22.0);
      float axis = exp(-abs(p.y) * 44.0) * 0.35;
      sig = clamp(beam + axis + 0.08, 0.0, 1.0);
    } else if (uChannel < 1.5) {
      // Channel 1: Concentric expanding signal rings
      float d = length(p);
      float rings = pow(max(0.5 + 0.5 * cos(d * 18.0 - uTime * 4.0), 0.0001), 5.0);
      float core = exp(-d * 6.5) * 0.45;
      sig = clamp(rings * 0.85 + core + 0.08, 0.0, 1.0);
    } else if (uChannel < 2.5) {
      // Channel 2: Retro vertical bars + rolling scan bar
      float bar = smoothstep(0.65, 0.95, 0.5 + 0.5 * cos(vUv.x * 24.0 + uTime * 0.8));
      float roll = exp(-abs(fract(vUv.y - uTime * 0.25) - 0.5) * 14.0);
      sig = clamp(bar * 0.45 + roll * 0.72 + 0.10, 0.0, 1.0);
    } else {
      // Channel 3: Minimalist perspective corridor grid + center reticle
      vec2 grid = abs(fract(p * 3.5 + vec2(0.0, uTime * 0.35)) - 0.5);
      float lines = smoothstep(0.42, 0.49, max(grid.x, grid.y));
      float reticle = exp(-abs(length(p) - 0.42) * 24.0);
      sig = clamp(lines * 0.62 + reticle * 0.85 + 0.08, 0.0, 1.0);
    }

    vec3 col = mix(uColorA, uColorB, clamp(0.35 + 0.45 * vUv.y + 0.2 * sin(uTime * 1.1 + uChannel), 0.0, 1.0));
    col = mix(col, vec3(0.96, 0.98, 1.0), sig * 0.35);

    float alpha = clamp(sig * scanline * vignette * 0.42 * smoothstep(0.0, 0.85, uReveal), 0.0, 0.44);
    gl_FragColor = vec4(col * alpha * 1.35, alpha);
  }
`

function createCrtScreenMaterial(channel: 0 | 1 | 2 | 3): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: CRT_SCREEN_VERTEX_SHADER,
    fragmentShader: CRT_SCREEN_FRAGMENT_SHADER,
    uniforms: {
      uTime: { value: 0 },
      uReveal: { value: 0 },
      uChannel: { value: channel },
      uColorA: { value: new THREE.Color(REM_A) },
      uColorB: { value: new THREE.Color(REM_B) },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
  })
}

interface CrtSharedAssets {
  width: number
  height: number
  depth: number
  frontDepth: number
  rearDepth: number
  cabinetGeo: THREE.BoxGeometry
  cabinetEdges: THREE.EdgesGeometry
  rearGeo: THREE.CylinderGeometry
  rearEdges: THREE.EdgesGeometry
  screenGeo: THREE.PlaneGeometry
  screenEdges: THREE.EdgesGeometry
  dialGeo: THREE.CylinderGeometry
  dialEdges: THREE.EdgesGeometry
  antLen: number
  antGeo: THREE.CylinderGeometry
  antEdges: THREE.EdgesGeometry
  tipGeo: THREE.OctahedronGeometry
  tipEdges: THREE.EdgesGeometry
  tipLineMat: THREE.LineBasicMaterial
}

function createCrtSharedAssets(lowPower: boolean): CrtSharedAssets {
  const width = 0.76
  const height = 0.60
  const depth = 0.62
  const frontDepth = depth * 0.56
  const rearDepth = depth * 0.46

  const cabinetGeo = new THREE.BoxGeometry(width, height, frontDepth)
  const cabinetEdges = new THREE.EdgesGeometry(cabinetGeo, 12)

  const frontBaseR = Math.min(width, height) * 0.58
  const rearTailR = Math.min(width, height) * 0.24
  const rearGeo = new THREE.CylinderGeometry(frontBaseR, rearTailR, rearDepth, 4, 1)
  rearGeo.rotateY(Math.PI * 0.25)
  rearGeo.rotateX(Math.PI * 0.5)
  const rearEdges = new THREE.EdgesGeometry(rearGeo, 12)

  const screenSegs = lowPower ? 4 : 8
  const screenGeo = new THREE.PlaneGeometry(width * 0.72, height * 0.74, screenSegs, screenSegs)
  const pos = screenGeo.attributes.position as THREE.BufferAttribute
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i) / (width * 0.36)
    const v = pos.getY(i) / (height * 0.37)
    const bulge = Math.max(0, 1 - (u * u + v * v) * 0.65) * (depth * 0.065)
    pos.setZ(i, bulge)
  }
  screenGeo.computeVertexNormals()
  const screenEdges = new THREE.EdgesGeometry(screenGeo, 12)

  const dialGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.04, 8)
  dialGeo.rotateX(Math.PI * 0.5)
  const dialEdges = new THREE.EdgesGeometry(dialGeo, 12)

  const antLen = height * 0.68
  const antGeo = new THREE.CylinderGeometry(0.008, 0.013, antLen, 6)
  const antEdges = new THREE.EdgesGeometry(antGeo, 12)

  const tipGeo = new THREE.OctahedronGeometry(0.022, 0)
  const tipEdges = new THREE.EdgesGeometry(tipGeo, 10)
  const tipLineMat = createWireframeLineMaterial(REM_B, 0.72)

  return {
    width,
    height,
    depth,
    frontDepth,
    rearDepth,
    cabinetGeo,
    cabinetEdges,
    rearGeo,
    rearEdges,
    screenGeo,
    screenEdges,
    dialGeo,
    dialEdges,
    antLen,
    antGeo,
    antEdges,
    tipGeo,
    tipEdges,
    tipLineMat,
  }
}

interface WireframeCrtOptions {
  shared: CrtSharedAssets
  withAntennas: boolean
  edgeLineMat: THREE.LineBasicMaterial
  chassisMat: THREE.Material
  wireShellMat: THREE.Material
  screenMat: THREE.Material
}

function buildWireframeCrtTv(opts: WireframeCrtOptions): THREE.Group {
  const tv = new THREE.Group()
  const { shared, edgeLineMat, chassisMat, wireShellMat, screenMat } = opts
  const { width: w, height: h, depth: d, frontDepth, rearDepth } = shared

  // 1. Front boxy cabinet shell + wireframe contour
  const cabinetMesh = new THREE.Mesh(shared.cabinetGeo, chassisMat)
  cabinetMesh.add(createSharedWireframeOverlay(shared.cabinetEdges, edgeLineMat))
  cabinetMesh.add(new THREE.Mesh(shared.cabinetGeo, wireShellMat))
  tv.add(cabinetMesh)

  // 2. Tapered CRT cathode-ray rear frustum
  const rearMesh = new THREE.Mesh(shared.rearGeo, chassisMat)
  rearMesh.position.z = -frontDepth * 0.5 - rearDepth * 0.5
  rearMesh.scale.set((w / Math.min(w, h)) * 0.88, (h / Math.min(w, h)) * 0.88, 1.0)
  rearMesh.add(createSharedWireframeOverlay(shared.rearEdges, edgeLineMat))
  tv.add(rearMesh)

  // 3. Slightly curved recessed CRT glass screen
  const screenMesh = new THREE.Mesh(shared.screenGeo, screenMat)
  screenMesh.position.set(-w * 0.08, 0, frontDepth * 0.5 + 0.008)
  screenMesh.add(createSharedWireframeOverlay(shared.screenEdges, edgeLineMat))
  tv.add(screenMesh)

  // 4. Two rotary channel dials on the right bezel strip
  const dialTop = new THREE.Mesh(shared.dialGeo, chassisMat)
  const dialBot = new THREE.Mesh(shared.dialGeo, chassisMat)
  dialTop.position.set(w * 0.37, h * 0.14, frontDepth * 0.5 + 0.015)
  dialBot.position.set(w * 0.37, -h * 0.08, frontDepth * 0.5 + 0.015)
  dialTop.add(createSharedWireframeOverlay(shared.dialEdges, edgeLineMat))
  dialBot.add(createSharedWireframeOverlay(shared.dialEdges, edgeLineMat))
  tv.add(dialTop, dialBot)

  // 5. Optional V-shaped rabbit-ear antennas on top
  if (opts.withAntennas) {
    for (const sign of [-1, 1] as const) {
      const antPivot = new THREE.Group()
      antPivot.position.set(sign * w * 0.06, h * 0.5, -d * 0.06)
      antPivot.rotation.z = sign * -0.44
      antPivot.rotation.x = -0.14

      const rod = new THREE.Mesh(shared.antGeo, chassisMat)
      rod.position.y = shared.antLen * 0.5
      rod.add(createSharedWireframeOverlay(shared.antEdges, edgeLineMat))

      const tip = new THREE.Mesh(shared.tipGeo, screenMat)
      tip.position.y = shared.antLen
      tip.add(createSharedWireframeOverlay(shared.tipEdges, shared.tipLineMat))

      antPivot.add(rod, tip)
      tv.add(antPivot)
    }
  }

  return tv
}

export function createReminiscenciaWorld(lowPower: boolean): ProjectWorldInstance {
  const root = new THREE.Group()
  root.name = 'reminiscenciaWorld'
  root.visible = false

  const leftWing = new THREE.Group()
  leftWing.name = 'leftWing'
  const rightWing = new THREE.Group()
  rightWing.name = 'rightWing'
  root.add(leftWing, rightWing)

  const obsidianBrutalistMat = createObsidianSculptMaterial({
    colorA: REM_A,
    colorB: REM_B,
    colorC: REM_C,
    patternMode: 2,
    veinIntensity: 0.95,
    glassiness: 0.26,
    side: THREE.DoubleSide,
  })
  const wireShellMat = createWireframeShellMaterial({
    colorA: REM_A,
    colorB: REM_B,
    opacity: 0.28,
  })
  const filamentVioletMat = createEnergyFilamentMaterial({
    colorA: REM_A,
    colorB: REM_B,
    opacity: 0.88,
    speed: 0.9,
  })
  const filamentGoldMat = createEnergyFilamentMaterial({
    colorA: REM_B,
    colorB: REM_A,
    opacity: 0.88,
    speed: 1.05,
    phaseOffset: 0.4,
  })
  const screenMats: [
    THREE.ShaderMaterial,
    THREE.ShaderMaterial,
    THREE.ShaderMaterial,
    THREE.ShaderMaterial,
  ] = [
    createCrtScreenMaterial(0),
    createCrtScreenMaterial(1),
    createCrtScreenMaterial(2),
    createCrtScreenMaterial(3),
  ]

  const crtShared = createCrtSharedAssets(lowPower)
  const tvEdgeLineMats: [THREE.LineBasicMaterial, THREE.LineBasicMaterial] = [
    createWireframeLineMaterial(REM_A, 0.48),
    createWireframeLineMaterial(REM_B, 0.48),
  ]

  interface FloatingTvItem {
    group: THREE.Group
    baseX: number
    baseY: number
    baseZ: number
    rotX: number
    rotY: number
    rotZ: number
    spreadIndex: number
    phase: number
  }
  const floatingTvs: FloatingTvItem[] = []

  // =========================================================================
  // LEFT WING: Anti-Gravity Constellation of Wireframe CRT TVs
  // =========================================================================
  const leftTvSpecs: Array<{
    x: number
    y: number
    z: number
    scale: number
    rotX: number
    rotY: number
    rotZ: number
    ch: 0 | 1 | 2 | 3
    ant: boolean
  }> = [
    { x: -0.06, y: 1.16, z: 0.04, scale: 0.72, rotX: 0.14, rotY: 0.22, rotZ: -0.08, ch: 0, ant: true },
    { x: 0.14, y: 0.36, z: 0.16, scale: 0.92, rotX: -0.08, rotY: -0.18, rotZ: 0.06, ch: 1, ant: false },
    { x: -0.14, y: -0.46, z: -0.06, scale: 0.80, rotX: 0.10, rotY: 0.26, rotZ: -0.05, ch: 2, ant: true },
    { x: 0.12, y: -1.18, z: 0.10, scale: 0.64, rotX: -0.16, rotY: -0.14, rotZ: 0.10, ch: 3, ant: false },
  ]
  const leftCount = lowPower ? 3 : leftTvSpecs.length
  for (let i = 0; i < leftCount; i++) {
    const sp = leftTvSpecs[i]
    const tv = buildWireframeCrtTv({
      shared: crtShared,
      withAntennas: sp.ant,
      edgeLineMat: tvEdgeLineMats[i % 2],
      chassisMat: obsidianBrutalistMat,
      wireShellMat,
      screenMat: screenMats[sp.ch],
    })
    tv.scale.setScalar(sp.scale)
    tv.position.set(sp.x, sp.y, sp.z)
    tv.rotation.set(sp.rotX, sp.rotY, sp.rotZ)
    leftWing.add(tv)
    floatingTvs.push({
      group: tv,
      baseX: sp.x,
      baseY: sp.y,
      baseZ: sp.z,
      rotX: sp.rotX,
      rotY: sp.rotY,
      rotZ: sp.rotZ,
      spreadIndex: i - (leftCount - 1) * 0.5,
      phase: i * 1.6,
    })
  }

  // Thin curved violet signal filament linking the left CRT stack
  const leftCableCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.18, -1.55, -0.16),
    new THREE.Vector3(0.24, -0.68, -0.22),
    new THREE.Vector3(-0.22, 0.25, -0.18),
    new THREE.Vector3(0.14, 1.38, -0.14),
  ])
  const leftCableGeo = new THREE.TubeGeometry(leftCableCurve, lowPower ? 22 : 36, 0.011, 6, false)
  leftWing.add(new THREE.Mesh(leftCableGeo, filamentVioletMat))

  const leftEmbers = createWingEmbers({
    count: lowPower ? 22 : 40,
    radiusX: 0.76,
    heightY: 3.4,
    radiusZ: 0.58,
    colorA: REM_A,
    colorB: REM_B,
    seed: 606,
  })
  leftWing.add(leftEmbers)

  // =========================================================================
  // RIGHT WING: Cascading Anti-Gravity Cluster of Wireframe CRT TVs
  // =========================================================================
  const rightTvSpecs: Array<{
    x: number
    y: number
    z: number
    scale: number
    rotX: number
    rotY: number
    rotZ: number
    ch: 0 | 1 | 2 | 3
    ant: boolean
  }> = [
    { x: 0.10, y: 1.22, z: -0.04, scale: 0.66, rotX: 0.12, rotY: -0.24, rotZ: 0.08, ch: 2, ant: true },
    { x: -0.14, y: 0.62, z: 0.14, scale: 0.86, rotX: -0.06, rotY: 0.18, rotZ: -0.06, ch: 3, ant: false },
    { x: 0.16, y: -0.02, z: 0.06, scale: 0.90, rotX: 0.08, rotY: -0.20, rotZ: 0.04, ch: 0, ant: true },
    { x: -0.12, y: -0.68, z: 0.12, scale: 0.74, rotX: -0.12, rotY: 0.16, rotZ: -0.09, ch: 1, ant: false },
    { x: 0.10, y: -1.24, z: -0.06, scale: 0.58, rotX: 0.15, rotY: -0.18, rotZ: 0.07, ch: 2, ant: true },
  ]
  const rightCount = lowPower ? 3 : rightTvSpecs.length
  for (let i = 0; i < rightCount; i++) {
    const sp = rightTvSpecs[i]
    const tv = buildWireframeCrtTv({
      shared: crtShared,
      withAntennas: sp.ant,
      edgeLineMat: tvEdgeLineMats[(i + 1) % 2],
      chassisMat: obsidianBrutalistMat,
      wireShellMat,
      screenMat: screenMats[sp.ch],
    })
    tv.scale.setScalar(sp.scale)
    tv.position.set(sp.x, sp.y, sp.z)
    tv.rotation.set(sp.rotX, sp.rotY, sp.rotZ)
    rightWing.add(tv)
    floatingTvs.push({
      group: tv,
      baseX: sp.x,
      baseY: sp.y,
      baseZ: sp.z,
      rotX: sp.rotX,
      rotY: sp.rotY,
      rotZ: sp.rotZ,
      spreadIndex: i - (rightCount - 1) * 0.5,
      phase: i * 1.45 + 0.9,
    })
  }

  // Thin curved gold-violet signal filament linking the right CRT cluster
  const rightCableCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.20, -1.52, -0.18),
    new THREE.Vector3(-0.22, -0.58, -0.14),
    new THREE.Vector3(0.24, 0.32, -0.20),
    new THREE.Vector3(-0.14, 1.44, -0.12),
  ])
  const rightCableGeo = new THREE.TubeGeometry(rightCableCurve, lowPower ? 22 : 36, 0.011, 6, false)
  rightWing.add(new THREE.Mesh(rightCableGeo, filamentGoldMat))

  const rightEmbers = createWingEmbers({
    count: lowPower ? 22 : 40,
    radiusX: 0.76,
    heightY: 3.4,
    radiusZ: 0.58,
    colorA: REM_B,
    colorB: REM_A,
    seed: 616,
  })
  rightWing.add(rightEmbers)

  const updateMaterials = collectArtifactUpdaters(root)

  return {
    id: 'reminiscencia',
    root,
    setActive(active) {
      root.visible = active
    },
    update(ctx) {
      const rev = applyBilateralWingPose(leftWing, rightWing, ctx, {
        leftY: 0.0,
        rightY: 0.0,
        baseScale: 0.72,
        mobileScale: 0.39,
        yawInward: 0.28,
      })
      updateMaterials(ctx.elapsed, rev, ctx.mouseX, ctx.mouseY, ctx.chapterProgress)

      const t = ctx.elapsed
      const scrollSpread = ctx.chapterProgress * 0.14

      for (let i = 0; i < floatingTvs.length; i++) {
        const item = floatingTvs[i]
        const bob = ctx.reducedMotion ? 0 : Math.sin(t * 0.85 + item.phase) * 0.045
        const swayX = ctx.reducedMotion ? 0 : Math.cos(t * 0.55 + item.phase) * 0.025
        item.group.position.set(
          item.baseX + swayX,
          item.baseY + bob - item.spreadIndex * scrollSpread,
          item.baseZ
        )
        if (!ctx.reducedMotion) {
          item.group.rotation.set(
            item.rotX + Math.sin(t * 0.48 + item.phase) * 0.06,
            item.rotY + Math.cos(t * 0.42 + item.phase) * 0.09,
            item.rotZ + Math.sin(t * 0.62 + item.phase) * 0.05
          )
        }
      }
    },
    dispose() {
      disposeObject3D(root)
    },
  }
}
