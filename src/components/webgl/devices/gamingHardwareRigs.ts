import * as THREE from 'three'
import {
  createAsymmetricRoundedSlabGeometry,
  createRoundedRectPlaneGeometry,
  disposeObject3DResources,
} from './appleDeviceRigs'

export interface MetaQuest3Rig {
  root: THREE.Group
  visorGroup: THREE.Group
  strapGroup: THREE.Group
  dispose: () => void
}

export interface XboxSeriesSSetupRig {
  root: THREE.Group
  consoleGroup: THREE.Group
  controllerGroup: THREE.Group
  tvGroup: THREE.Group
  tvScreenMesh: THREE.Mesh
  tvScreenAspect: number
  dispose: () => void
}

export interface StudioSurfaceRig {
  root: THREE.Group
  setOpacity: (opacity: number) => void
  dispose: () => void
}

export interface StudioPlinthRig {
  root: THREE.Group
  height: number
  setOpacity: (opacity: number) => void
  dispose: () => void
}

export interface DeviceContactShadow {
  mesh: THREE.Mesh
  setOpacity: (opacity: number) => void
  dispose: () => void
}

function clamp01(value: number): number {
  return value < 0 ? 0 : value > 1 ? 1 : value
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / Math.max(1e-5, edge1 - edge0))
  return t * t * (3 - 2 * t)
}

/**
 * High-contrast matte jet-black perforated circular cooling fan vent for Xbox Series S
 * synthesized in pure Uint8Array<ArrayBuffer> (safe in Vitest/jsdom without Canvas 2D).
 */
function createXboxCircularVentDataTexture(size = 256): THREE.DataTexture {
  const buffer = new ArrayBuffer(size * size * 4)
  const data = new Uint8Array(buffer)
  const center = (size - 1) * 0.5
  const maxRadius = size * 0.49

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = x - center
      const dy = y - center
      const r = Math.hypot(dx, dy)
      const normR = r / maxRadius
      const idx = (y * size + x) * 4

      if (normR > 1.0) {
        data[idx] = 14
        data[idx + 1] = 15
        data[idx + 2] = 18
        data[idx + 3] = 0
        continue
      }

      // Flush dark outer chamfer rim
      if (normR > 0.945) {
        data[idx] = 18
        data[idx + 1] = 19
        data[idx + 2] = 22
        data[idx + 3] = 255
        continue
      }

      // Concentric + staggered honeycomb vent perforation pattern over dark internal fan
      const angle = Math.atan2(dy, dx)
      const bladeWave = 0.5 + 0.5 * Math.sin(angle * 9 + normR * 3.4)
      const holePitch = size * 0.044
      const rowHeight = holePitch * 0.866
      const row = Math.round(y / rowHeight)
      const offsetX = (row & 1) !== 0 ? holePitch * 0.5 : 0
      const cellX = ((x + offsetX) % holePitch) - holePitch * 0.5
      const cellY = (y % rowHeight) - rowHeight * 0.5
      const holeDist = Math.hypot(cellX, cellY)
      const holeRadius = holePitch * 0.34

      const inHole = normR < 0.92 && holeDist < holeRadius
      const shade = inHole ? Math.round(2 + bladeWave * 4) : 16

      data[idx] = shade
      data[idx + 1] = shade
      data[idx + 2] = shade + 1
      data[idx + 3] = 255
    }
  }

  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.magFilter = THREE.LinearFilter
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.anisotropy = 4
  texture.needsUpdate = true
  return texture
}

/**
 * Iconic Xbox X-sphere glowing emblem DataTexture for console power & controller Guide buttons.
 */
function createXboxNexusButtonDataTexture(size = 128): THREE.DataTexture {
  const buffer = new ArrayBuffer(size * size * 4)
  const data = new Uint8Array(buffer)
  const center = (size - 1) * 0.5
  const radius = size * 0.46

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = (x - center) / radius
      const ny = (y - center) / radius
      const r = Math.hypot(nx, ny)
      const idx = (y * size + x) * 4

      if (r > 1.0) {
        data[idx] = 28
        data[idx + 1] = 30
        data[idx + 2] = 34
        data[idx + 3] = 255
        continue
      }

      // Bowed X slashes across sphere surface
      const diagA = Math.abs(ny - (nx * 0.88 - 0.16 * (1 - nx * nx)))
      const diagB = Math.abs(ny + (nx * 0.88 - 0.16 * (1 - nx * nx)))
      const upperSplit = ny > -0.68 && ny < 0.72
      const inSlash =
        upperSplit && (diagA < 0.17 || diagB < 0.17) && r < 0.92
      const rim = smoothstep(0.84, 0.99, r)

      let lum = inSlash ? 245 : 36
      lum = Math.round(lum * (1 - rim * 0.65))

      data[idx] = lum
      data[idx + 1] = Math.min(255, lum + (inSlash ? 4 : 0))
      data[idx + 2] = Math.min(255, lum + (inSlash ? 2 : 2))
      data[idx + 3] = 255
    }
  }

  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.magFilter = THREE.LinearFilter
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.needsUpdate = true
  return texture
}

/**
 * Smooth elliptical ambient-occlusion contact shadow DataTexture for grounded tabletop devices.
 */
function createContactShadowDataTexture(size = 128): THREE.DataTexture {
  const buffer = new ArrayBuffer(size * size * 4)
  const data = new Uint8Array(buffer)
  const center = (size - 1) * 0.5
  const invR = 1 / (size * 0.48)

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = (x - center) * invR
      const ny = (y - center) * invR
      const r = Math.hypot(nx, ny)
      const idx = (y * size + x) * 4

      const core = Math.exp(-3.6 * r * r)
      const edgeFade = 1 - smoothstep(0.42, 1.0, r)
      const alpha = Math.round(clamp01(core * edgeFade) * 255)

      data[idx] = 2
      data[idx + 1] = 4
      data[idx + 2] = 7
      data[idx + 3] = alpha
    }
  }

  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.magFilter = THREE.LinearFilter
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.needsUpdate = true
  return texture
}

/**
 * Smooth matte studio tabletop plane with radial elliptical fade, subtle reflection sheen,
 * and obsidian-slate grading so grounded hardware sits cleanly on a physical surface.
 */
export function createStudioSurfaceRig(lowPower = false): StudioSurfaceRig {
  const root = new THREE.Group()
  root.name = 'StudioTabletopSurface'

  const segs = lowPower ? 16 : 32
  const geo = new THREE.PlaneGeometry(14.5, 8.2, segs, Math.max(8, segs / 2))
  geo.rotateX(-Math.PI * 0.5)

  const uniforms = {
    uOpacity: { value: 0.95 },
  }

  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      void main() {
        vec2 centered = (vUv - 0.5) * 2.0;
        float ellipDist = length(vec2(centered.x * 0.92, centered.y * 1.05));
        float edgeMask = 1.0 - smoothstep(0.32, 0.98, ellipDist);
        if (edgeMask <= 0.002 || uOpacity <= 0.002) discard;

        // Rich gallery-grade obsidian surface with warm/emerald screen bounce & subtle tabletop specular
        float stagePool = exp(-dot(centered * vec2(1.12, 1.38), centered * vec2(1.12, 1.38)) * 1.65);
        float leftBounce = exp(-dot((centered - vec2(-0.34, 0.04)) * vec2(2.6, 3.2), (centered - vec2(-0.34, 0.04)) * vec2(2.6, 3.2)));
        float centerBounce = exp(-dot((centered - vec2(0.0, -0.04)) * vec2(2.4, 2.8), (centered - vec2(0.0, -0.04)) * vec2(2.4, 2.8)));
        float rightBounce = exp(-dot((centered - vec2(0.34, 0.14)) * vec2(2.8, 3.4), (centered - vec2(0.34, 0.14)) * vec2(2.8, 3.4)));

        vec3 baseObsidian = vec3(0.008, 0.011, 0.016);
        vec3 studioMid = vec3(0.026, 0.032, 0.036);
        vec3 col = mix(baseObsidian, studioMid, stagePool * 0.78);

        // Localized colored bounce reflections cast onto matte tabletop from active hardware screens
        col += vec3(0.032, 0.048, 0.036) * leftBounce * 0.65;
        col += vec3(0.046, 0.042, 0.024) * centerBounce * 0.75;
        col += vec3(0.028, 0.044, 0.032) * rightBounce * 0.62;

        // Crisp subtle studio Fresnel sheen near tabletop horizon
        float viewGrazing = clamp(1.0 - abs(normalize(cameraPosition - vWorldPos).y), 0.0, 1.0);
        col += vec3(0.032, 0.04, 0.046) * pow(viewGrazing, 2.8) * stagePool;

        float alpha = edgeMask * mix(0.76, 0.96, stagePool) * uOpacity;
        gl_FragColor = vec4(col, alpha);
        #include <colorspace_fragment>
      }
    `,
  })

  const planeMesh = new THREE.Mesh(geo, material)
  planeMesh.name = 'StudioTabletopPlane'
  planeMesh.renderOrder = 0
  root.add(planeMesh)

  // Real-time PCF directional shadow catcher overlaid directly onto studio surface
  const shadowGeo = new THREE.PlaneGeometry(14.0, 7.8)
  shadowGeo.rotateX(-Math.PI * 0.5)
  const shadowMat = new THREE.ShadowMaterial({
    color: new THREE.Color('#010204'),
    opacity: 0.58,
  })
  const shadowCatcher = new THREE.Mesh(shadowGeo, shadowMat)
  shadowCatcher.name = 'StudioShadowCatcher'
  shadowCatcher.position.set(0, 0.0015, 0)
  shadowCatcher.receiveShadow = true
  shadowCatcher.renderOrder = 1
  root.add(shadowCatcher)

  return {
    root,
    setOpacity: (opacity: number) => {
      const clamped = clamp01(opacity)
      uniforms.uOpacity.value = clamped
      shadowMat.opacity = clamped * 0.58
      root.visible = clamped > 0.005
    },
    dispose: () => {
      disposeObject3DResources(root)
    },
  }
}

/**
 * Chamfered architectural obsidian gallery plinth riser (`height = 0.22`) elevating
 * Meta Quest 3 cleanly above the foreground iPhone Pro in the full ecosystem act.
 */
export function createStudioPlinthRig(lowPower = false): StudioPlinthRig {
  const height = 0.22
  const cornerSegs = lowPower ? 4 : 7
  const root = new THREE.Group()
  root.name = 'StudioDisplayPlinth'

  const plinthShadow = createDeviceContactShadow(1.44, 1.08, 0.72)
  plinthShadow.mesh.position.set(0, 0.003, 0)
  root.add(plinthShadow.mesh)

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#090b10'),
    roughness: 0.48,
    metalness: 0.28,
    clearcoat: 0.16,
    clearcoatRoughness: 0.36,
    envMapIntensity: 0.38,
    transparent: true,
    opacity: 1,
  })

  const rimMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#1c222e'),
    roughness: 0.3,
    metalness: 0.72,
    envMapIntensity: 0.52,
    transparent: true,
    opacity: 1,
  })

  const bodyGeo = createAsymmetricRoundedSlabGeometry(
    1.22,
    0.86,
    height,
    0.048,
    0.014,
    0.01,
    cornerSegs,
    2,
    2
  )
  bodyGeo.rotateX(-Math.PI * 0.5)
  const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat)
  bodyMesh.position.set(0, height * 0.5, 0)
  bodyMesh.castShadow = !lowPower
  bodyMesh.receiveShadow = !lowPower
  root.add(bodyMesh)

  const topDeckGeo = createRoundedRectPlaneGeometry(
    1.16,
    0.8,
    0.036,
    cornerSegs
  )
  topDeckGeo.rotateX(-Math.PI * 0.5)
  const topDeck = new THREE.Mesh(topDeckGeo, rimMat)
  topDeck.position.set(0, height + 0.0008, 0)
  topDeck.receiveShadow = !lowPower
  root.add(topDeck)

  return {
    root,
    height,
    setOpacity: (opacity: number) => {
      const clamped = clamp01(opacity)
      bodyMat.opacity = clamped
      rimMat.opacity = clamped
      plinthShadow.setOpacity(clamped)
      root.visible = clamped > 0.005
    },
    dispose: () => {
      disposeObject3DResources(root)
    },
  }
}

/**
 * Elliptical soft contact shadow plane placed at `y = +0.003` over the studio tabletop.
 */
export function createDeviceContactShadow(
  width: number,
  depth: number,
  baseOpacity = 0.62
): DeviceContactShadow {
  const tex = createContactShadowDataTexture(128)
  const geo = new THREE.PlaneGeometry(width, depth)
  geo.rotateX(-Math.PI * 0.5)

  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity: clamp01(baseOpacity),
    depthWrite: false,
  })

  const mesh = new THREE.Mesh(geo, mat)
  mesh.name = 'DeviceContactShadow'
  mesh.renderOrder = 1

  return {
    mesh,
    setOpacity: (opacity: number) => {
      const finalOpacity = clamp01(opacity * baseOpacity)
      mat.opacity = finalOpacity
      mesh.visible = finalOpacity > 0.005
    },
    dispose: () => {
      geo.dispose()
      mat.dispose()
      tex.dispose()
    },
  }
}

function createSharedHardwareMaterials() {
  // Authentic Robot White / Quest Pearl Polycarbonate tuned so directional key/shadow sculpting reads crisply
  const pearlWhite = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#e4e6ec'),
    roughness: 0.34,
    metalness: 0.03,
    clearcoat: 0.22,
    clearcoatRoughness: 0.36,
    envMapIntensity: 0.34,
  })

  const warmGreyPlastic = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#bfc5cf'),
    roughness: 0.5,
    metalness: 0.06,
    envMapIntensity: 0.32,
  })

  // Woven soft strap ribbon fabric on Quest 3
  const wovenStrapWhite = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#cfd3dc'),
    roughness: 0.9,
    metalness: 0.02,
    envMapIntensity: 0.24,
  })

  // Quest 3 breathable cool-grey fabric facial gasket cushion
  const fabricGasketGrey = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#2b2f38'),
    roughness: 0.94,
    metalness: 0.02,
    envMapIntensity: 0.18,
  })

  // Deep matte charcoal elastomer for grips, thumbsticks, D-pad & rubber feet
  const matteCharcoalElastomer = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#0f1116'),
    roughness: 0.8,
    metalness: 0.04,
    envMapIntensity: 0.2,
  })

  // Brushed dark obsidian anodized metal (OLED TV frame/stand + micro trims)
  const darkAnodizedMetal = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#0c0e13'),
    roughness: 0.34,
    metalness: 0.72,
    clearcoat: 0.24,
    clearcoatRoughness: 0.34,
    envMapIntensity: 0.62,
  })

  // Gloss jet-black sensor pills & Xbox LB/RB bumpers + ABXY domes
  const glossJetBlack = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#040507'),
    roughness: 0.12,
    metalness: 0.12,
    clearcoat: 0.92,
    clearcoatRoughness: 0.08,
    envMapIntensity: 0.88,
  })

  // Dark AR camera optic sapphire lens glass
  const arCameraOptic = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#071d33'),
    roughness: 0.04,
    metalness: 0.2,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    envMapIntensity: 1.6,
  })

  const lensRingMetal = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#272b34'),
    roughness: 0.28,
    metalness: 0.82,
    envMapIntensity: 0.68,
  })

  const ledGlowWhite = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#f0f7f4'),
  })

  return {
    pearlWhite,
    warmGreyPlastic,
    wovenStrapWhite,
    fabricGasketGrey,
    matteCharcoalElastomer,
    darkAnodizedMetal,
    glossJetBlack,
    arCameraOptic,
    lensRingMetal,
    ledGlowWhite,
  }
}

/**
 * Curved wraparound front visor housing with cylindrical arc & subtle bottom nose arch
 * matching real-world Meta Quest 3 industrial design.
 */
function buildCurvedVisorGeometry(
  width: number,
  height: number,
  depth: number,
  nx: number,
  ny: number
): THREE.BufferGeometry {
  const geo = new THREE.BoxGeometry(width, height, depth, nx, ny, 4)
  const pos = geo.attributes.position
  const hw = width * 0.5
  const hh = height * 0.5
  const cornerR = 0.145
  const innerX = hw - cornerR
  const innerY = hh - cornerR

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i)
    let y = pos.getY(i)
    let z = pos.getZ(i)

    // Smoothly project outer vertices onto rounded-rectangle envelope in XY
    const ax = Math.abs(x)
    const ay = Math.abs(y)
    if (ax > innerX && ay > innerY) {
      const dx = ax - innerX
      const dy = ay - innerY
      const dist = Math.hypot(dx, dy)
      if (dist > cornerR) {
        const scale = cornerR / dist
        x = Math.sign(x) * (innerX + dx * scale)
        y = Math.sign(y) * (innerY + dy * scale)
      }
    }

    // Smooth front bezel crown + gentle rear taper
    const radialNorm = Math.min(1, Math.hypot(x / hw, y / hh))
    if (z > 0) {
      z *= 1 - 0.18 * Math.pow(radialNorm, 2.4)
    }

    // Wraparound cylindrical face curvature + slight nose-bridge upward contour
    const xRatio = x / hw
    z -= 0.145 * xRatio * xRatio

    if (y < -hh * 0.42 && Math.abs(x) < 0.18) {
      const noseBlend =
        (1 - smoothstep(0.02, 0.18, Math.abs(x))) *
        smoothstep(-hh * 0.42, -hh, y)
      y += noseBlend * 0.058
    }

    pos.setXYZ(i, x, y, z)
  }

  geo.computeVertexNormals()
  return geo
}

/**
 * Curved woven ribbon strip along a 3D spline for authentic Meta Quest 3 soft Y-strap.
 */
function buildWovenStrapRibbonGeometry(
  curve: THREE.CatmullRomCurve3,
  halfWidth: number,
  segments: number,
  curveNormalBias = new THREE.Vector3(0, 1, 0)
): THREE.BufferGeometry {
  const points = curve.getPoints(segments)
  const positions: number[] = []
  const uvs: number[] = []
  const indices: number[] = []

  const side = new THREE.Vector3()
  const tangent = new THREE.Vector3()

  for (let i = 0; i <= segments; i++) {
    const t = i / segments
    const pt = points[i]
    tangent.copy(curve.getTangentAt(t)).normalize()
    side.crossVectors(tangent, curveNormalBias)
    if (side.lengthSq() < 1e-4) {
      side.set(0, 1, 0)
    }
    side.normalize()

    const left = pt.clone().addScaledVector(side, halfWidth)
    const right = pt.clone().addScaledVector(side, -halfWidth)

    positions.push(left.x, left.y, left.z, right.x, right.y, right.z)
    uvs.push(0, t, 1, t)
  }

  for (let i = 0; i < segments; i++) {
    const a = i * 2
    const b = a + 1
    const c = a + 2
    const d = a + 3
    indices.push(a, b, c, b, d, c)
  }

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

/**
 * Pure-hardware Meta Quest 3 VR headset grounded cleanly at `y = 0` in local space,
 * featuring curved pearl-white wraparound visor, triple gloss-black camera/depth pills,
 * cool-grey fabric facial interface, rigid speaker arms, woven Y-strap & contact shadow.
 */
export function createMetaQuest3Rig(lowPower = false): MetaQuest3Rig {
  const cornerSegs = lowPower ? 5 : 8
  const radialSegs = lowPower ? 14 : 24
  const mats = createSharedHardwareMaterials()

  const root = new THREE.Group()
  root.name = 'MetaQuest3Rig'

  // Ground contact shadow centered cleanly under visor + rear Y-strap
  const questShadow = createDeviceContactShadow(1.38, 1.18, 0.56)
  questShadow.mesh.position.set(0, 0.003, -0.22)
  root.add(questShadow.mesh)

  const visorGroup = new THREE.Group()
  visorGroup.name = 'MetaQuest3Visor'
  // Visor center positioned at y = 0.24 so bottom rests cleanly on tabletop y = 0
  visorGroup.position.set(0, 0.235, 0)

  const visorGeo = buildCurvedVisorGeometry(
    1.04,
    0.455,
    0.22,
    lowPower ? 14 : 22,
    lowPower ? 8 : 14
  )
  const visorMesh = new THREE.Mesh(visorGeo, mats.pearlWhite)
  visorGroup.add(visorMesh)

  // Flush Triple Gloss-Black Mixed-Reality Sensor Pills following visor curvature
  const pillGeo = createAsymmetricRoundedSlabGeometry(
    0.068,
    0.188,
    0.022,
    0.033,
    0.009,
    0.004,
    cornerSegs,
    2,
    1
  )
  const lensBezelGeo = new THREE.CylinderGeometry(
    0.021,
    0.021,
    0.009,
    radialSegs
  )
  lensBezelGeo.rotateX(Math.PI * 0.5)
  const lensCoreGeo = new THREE.CylinderGeometry(
    0.015,
    0.015,
    0.011,
    radialSegs
  )
  lensCoreGeo.rotateX(Math.PI * 0.5)

  const visorHw = 0.52
  const pillPlacements = [
    { x: -0.255, y: 0.006, rotY: -0.24 },
    { x: 0.0, y: 0.012, rotY: 0.0 },
    { x: 0.255, y: 0.006, rotY: 0.24 },
  ]

  pillPlacements.forEach((cfg, idx) => {
    const xRatio = cfg.x / visorHw
    const frontSurfaceZ = 0.11 - 0.145 * xRatio * xRatio
    const pillGroup = new THREE.Group()
    pillGroup.position.set(cfg.x, cfg.y, frontSurfaceZ)
    pillGroup.rotation.y = cfg.rotY

    const pillBody = new THREE.Mesh(pillGeo, mats.glossJetBlack)
    pillGroup.add(pillBody)

    const lensYs = idx === 1 ? [0.036, -0.044] : [0.048, -0.048]
    for (const ly of lensYs) {
      const ring = new THREE.Mesh(lensBezelGeo, mats.lensRingMetal)
      ring.position.set(0, ly, 0.008)
      pillGroup.add(ring)

      const glass = new THREE.Mesh(lensCoreGeo, mats.arCameraOptic)
      glass.position.set(0, ly, 0.01)
      pillGroup.add(glass)
    }

    visorGroup.add(pillGroup)
  })

  // Lower-corner tracking sensors tucked unobtrusively along curved lower cheeks
  const sideCamGeo = new THREE.CylinderGeometry(0.016, 0.016, 0.012, 16)
  sideCamGeo.rotateX(Math.PI * 0.5)
  for (const xSign of [-1, 1]) {
    const sx = xSign * 0.435
    const xRatio = sx / visorHw
    const sz = 0.088 - 0.145 * xRatio * xRatio
    const sideCam = new THREE.Mesh(sideCamGeo, mats.glossJetBlack)
    sideCam.position.set(sx, -0.148, sz)
    sideCam.rotation.set(0.24, xSign * 0.48, 0)
    visorGroup.add(sideCam)
  }

  // Cool-grey breathable fabric facial gasket interface curving behind visor
  const gasketGeo = buildCurvedVisorGeometry(
    0.96,
    0.42,
    0.175,
    lowPower ? 12 : 18,
    lowPower ? 6 : 10
  )
  const gasketMesh = new THREE.Mesh(gasketGeo, mats.fabricGasketGrey)
  gasketMesh.position.set(0, 0.002, -0.155)
  visorGroup.add(gasketMesh)

  // Dual interior pancake optic rings inside facial cavity
  const pancakeRingGeo = new THREE.CylinderGeometry(
    0.125,
    0.105,
    0.022,
    radialSegs
  )
  pancakeRingGeo.rotateX(Math.PI * 0.5)
  for (const xSign of [-1, 1]) {
    const optic = new THREE.Mesh(pancakeRingGeo, mats.lensRingMetal)
    optic.position.set(xSign * 0.2, 0.005, -0.23)
    visorGroup.add(optic)
  }

  // Bottom IPD wheel & subtle volume rocker
  const ipdWheel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.024, 0.024, 0.018, radialSegs),
    mats.matteCharcoalElastomer
  )
  ipdWheel.position.set(0.16, -0.215, 0.01)
  visorGroup.add(ipdWheel)

  const volumeRocker = new THREE.Mesh(
    createAsymmetricRoundedSlabGeometry(0.095, 0.014, 0.018, 0.006, 0.003, 0.003, 3, 1, 1),
    mats.warmGreyPlastic
  )
  volumeRocker.position.set(-0.22, -0.218, -0.02)
  visorGroup.add(volumeRocker)

  root.add(visorGroup)

  // Pearl-White Rigid Speaker Arms + Woven White Y-Strap resting cleanly toward y = 0
  const strapGroup = new THREE.Group()
  strapGroup.name = 'MetaQuest3Strap'
  strapGroup.position.set(0, 0.235, 0)

  const armGeo = createAsymmetricRoundedSlabGeometry(
    0.038,
    0.105,
    0.34,
    0.018,
    0.01,
    0.01,
    lowPower ? 3 : 5,
    2,
    2
  )
  const hingeCapGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.018, 18)
  hingeCapGeo.rotateZ(Math.PI * 0.5)

  for (const xSign of [-1, 1]) {
    const armAnchor = new THREE.Group()
    armAnchor.position.set(xSign * 0.528, -0.005, -0.21)
    armAnchor.rotation.y = xSign * 0.04

    const arm = new THREE.Mesh(armGeo, mats.pearlWhite)
    armAnchor.add(arm)

    const cap = new THREE.Mesh(hingeCapGeo, mats.warmGreyPlastic)
    cap.position.set(xSign * 0.015, 0, 0.095)
    armAnchor.add(cap)

    // Subtle speaker slit + power/USB-C details
    const portSlit = new THREE.Mesh(
      new THREE.BoxGeometry(0.006, 0.014, 0.042),
      mats.matteCharcoalElastomer
    )
    portSlit.position.set(xSign * 0.019, -0.02, -0.02)
    armAnchor.add(portSlit)

    strapGroup.add(armAnchor)
  }

  // Tiny white status LED on left temple arm
  const led = new THREE.Mesh(
    new THREE.SphereGeometry(0.007, 10, 8),
    mats.ledGlowWhite
  )
  led.position.set(-0.548, -0.02, -0.18)
  strapGroup.add(led)

  // Wide flat woven white rear Y-strap + top crown strap (authentic Quest 3 soft harness)
  const weaveDoubleMat = mats.wovenStrapWhite.clone()
  weaveDoubleMat.side = THREE.DoubleSide

  const lowerWrapCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.525, -0.01, -0.37),
    new THREE.Vector3(-0.46, -0.07, -0.64),
    new THREE.Vector3(0.0, -0.12, -0.78),
    new THREE.Vector3(0.46, -0.07, -0.64),
    new THREE.Vector3(0.525, -0.01, -0.37),
  ])
  const lowerRibbonGeo = buildWovenStrapRibbonGeometry(
    lowerWrapCurve,
    0.046,
    lowPower ? 18 : 30,
    new THREE.Vector3(0, 1, 0)
  )
  const lowerRibbon = new THREE.Mesh(lowerRibbonGeo, weaveDoubleMat)
  strapGroup.add(lowerRibbon)

  // Signature rear Y-fork branches rising from temple corners toward top crown junction
  for (const xSign of [-1, 1]) {
    const forkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(xSign * 0.51, 0.02, -0.37),
      new THREE.Vector3(xSign * 0.34, 0.11, -0.64),
      new THREE.Vector3(0.0, 0.14, -0.74),
    ])
    const forkGeo = buildWovenStrapRibbonGeometry(
      forkCurve,
      0.036,
      lowPower ? 10 : 16,
      new THREE.Vector3(0, 0.7, 0.7)
    )
    const forkMesh = new THREE.Mesh(forkGeo, weaveDoubleMat)
    strapGroup.add(forkMesh)
  }

  // Center soft crown strap arching from visor top brow to rear junction
  const crownCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.215, 0.01),
    new THREE.Vector3(0, 0.31, -0.32),
    new THREE.Vector3(0, 0.23, -0.62),
    new THREE.Vector3(0, 0.14, -0.74),
  ])
  const crownGeo = buildWovenStrapRibbonGeometry(
    crownCurve,
    0.038,
    lowPower ? 12 : 20,
    new THREE.Vector3(1, 0, 0)
  )
  const crownMesh = new THREE.Mesh(crownGeo, weaveDoubleMat)
  strapGroup.add(crownMesh)

  // Matte pearl-grey Y-junction buckle clip on back center
  const buckle = new THREE.Mesh(
    createAsymmetricRoundedSlabGeometry(0.11, 0.095, 0.018, 0.025, 0.005, 0.005, 4, 1, 1),
    mats.warmGreyPlastic
  )
  buckle.position.set(0, 0.02, -0.765)
  buckle.rotation.x = -0.32
  strapGroup.add(buckle)

  root.add(strapGroup)

  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.name !== 'DeviceContactShadow') {
      obj.castShadow = !lowPower
      obj.receiveShadow = !lowPower
    }
  })

  return {
    root,
    visorGroup,
    strapGroup,
    dispose: () => {
      disposeObject3DResources(root)
    },
  }
}

/**
 * Ergonomic continuous Xbox Series X|S Wireless Controller shell via THREE.Shape + smooth
 * multi-segment ExtrudeGeometry bevels (no disconnected capsule limbs).
 */
function buildXboxControllerShellGeometry(
  bevelSegments: number,
  curveSegments: number
): THREE.BufferGeometry {
  const shape = new THREE.Shape()

  // Sculpted silhouette traced clockwise in XY (width ~0.48, height ~0.33)
  shape.moveTo(0.0, 0.138)
  shape.bezierCurveTo(0.085, 0.142, 0.155, 0.132, 0.192, 0.086)
  shape.bezierCurveTo(0.228, 0.042, 0.252, -0.048, 0.242, -0.118)
  shape.bezierCurveTo(0.235, -0.158, 0.205, -0.172, 0.174, -0.164)
  shape.bezierCurveTo(0.142, -0.155, 0.114, -0.112, 0.072, -0.086)
  shape.bezierCurveTo(0.038, -0.068, -0.038, -0.068, -0.072, -0.086)
  shape.bezierCurveTo(-0.114, -0.112, -0.142, -0.155, -0.174, -0.164)
  shape.bezierCurveTo(-0.205, -0.172, -0.235, -0.158, -0.242, -0.118)
  shape.bezierCurveTo(-0.252, -0.048, -0.228, 0.042, -0.192, 0.086)
  shape.bezierCurveTo(-0.155, 0.132, -0.085, 0.142, 0.0, 0.138)

  const extrudeGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.056,
    bevelEnabled: true,
    bevelThickness: 0.028,
    bevelSize: 0.022,
    bevelOffset: -0.008,
    bevelSegments,
    curveSegments,
  })
  extrudeGeo.center()
  return extrudeGeo
}

/**
 * Concave lathe profile for Xbox Wireless Controller sculpted thumbsticks.
 */
function buildConcaveThumbstickGeometry(radialSegs: number): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.0, 0.02),
    new THREE.Vector2(0.022, 0.022),
    new THREE.Vector2(0.032, 0.027),
    new THREE.Vector2(0.034, 0.021),
    new THREE.Vector2(0.019, 0.012),
    new THREE.Vector2(0.016, 0.0),
  ]
  const geo = new THREE.LatheGeometry(pts, radialSegs)
  geo.rotateX(Math.PI * 0.5)
  return geo
}

/**
 * Grounded real-product console + controller + 4K OLED TV rig (`y = 0` tabletop baseline):
 *  - Ultra-slim 4K OLED TV (`tvGroup` at back, displaying caller-provided `tvScreenMaterial`)
 *  - Robot White Xbox Series S (`consoleGroup` front-left with flush matte black circular vent)
 *  - Sculpted Robot White Xbox Wireless Controller (`controllerGroup` front-right resting at `y = 0`)
 */
export function createXboxSeriesSSetupRig(
  tvScreenMaterial: THREE.Material,
  lowPower = false
): XboxSeriesSSetupRig {
  const cornerSegs = lowPower ? 5 : 8
  const radialSegs = lowPower ? 16 : 28
  const mats = createSharedHardwareMaterials()

  const ventTexture = createXboxCircularVentDataTexture(lowPower ? 128 : 256)
  const ventDiscMat = new THREE.MeshStandardMaterial({
    map: ventTexture,
    roughness: 0.78,
    metalness: 0.04,
    envMapIntensity: 0.24,
  })

  const xboxNexusTex = createXboxNexusButtonDataTexture(128)
  const xboxNexusMat = new THREE.MeshBasicMaterial({
    map: xboxNexusTex,
  })

  const root = new THREE.Group()
  root.name = 'XboxSeriesSSetupRig'

  // =========================================================================
  // 1. ULTRA-SLIM 4K OLED TV BEHIND CONSOLE & CONTROLLER (Grounded at y = 0)
  // =========================================================================
  const tvGroup = new THREE.Group()
  tvGroup.name = 'UltraSlimOledTv'
  tvGroup.position.set(0.0, 0.0, -0.68)

  const tvShadow = createDeviceContactShadow(1.16, 0.58, 0.62)
  tvShadow.mesh.position.set(0, 0.003, 0.0)
  tvGroup.add(tvShadow.mesh)

  // Flat brushed-obsidian tabletop pedestal base resting flush on y = 0
  const tvBaseGeo = createAsymmetricRoundedSlabGeometry(
    0.88,
    0.024,
    0.34,
    0.022,
    0.008,
    0.006,
    cornerSegs,
    2,
    1
  )
  const tvBase = new THREE.Mesh(tvBaseGeo, mats.darkAnodizedMetal)
  tvBase.position.set(0, 0.012, 0.01)
  tvGroup.add(tvBase)

  const tvNeckGeo = createAsymmetricRoundedSlabGeometry(
    0.16,
    0.34,
    0.046,
    0.018,
    0.008,
    0.008,
    3,
    1,
    1
  )
  const tvNeck = new THREE.Mesh(tvNeckGeo, mats.darkAnodizedMetal)
  tvNeck.position.set(0, 0.18, -0.04)
  tvGroup.add(tvNeck)

  const tvWidth = 1.98
  const tvHeight = 1.12
  const tvScreenAspect = 16 / 9
  const screenWidth = 1.92
  const screenHeight = screenWidth / tvScreenAspect // 1.08
  const tvCenterY = 0.88

  const tvChassisGeo = createAsymmetricRoundedSlabGeometry(
    tvWidth,
    tvHeight,
    0.036,
    0.022,
    0.008,
    0.012,
    cornerSegs,
    2,
    2
  )
  const tvChassis = new THREE.Mesh(tvChassisGeo, mats.darkAnodizedMetal)
  tvChassis.position.set(0, tvCenterY, 0)
  tvGroup.add(tvChassis)

  const tvRearModuleGeo = createAsymmetricRoundedSlabGeometry(
    1.12,
    0.46,
    0.034,
    0.03,
    0.008,
    0.014,
    cornerSegs,
    1,
    2
  )
  const tvRearModule = new THREE.Mesh(tvRearModuleGeo, mats.matteCharcoalElastomer)
  tvRearModule.position.set(0, tvCenterY - 0.24, -0.028)
  tvGroup.add(tvRearModule)

  const tvPowerDot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.007, 0.007, 0.008, 10),
    mats.ledGlowWhite
  )
  tvPowerDot.rotation.x = Math.PI * 0.5
  tvPowerDot.position.set(0, tvCenterY - tvHeight * 0.5 + 0.009, 0.018)
  tvGroup.add(tvPowerDot)

  const tvScreenGeo = createRoundedRectPlaneGeometry(
    screenWidth,
    screenHeight,
    0.012,
    cornerSegs
  )
  const tvScreenMesh = new THREE.Mesh(tvScreenGeo, tvScreenMaterial)
  tvScreenMesh.name = 'OledTvScreen'
  tvScreenMesh.position.set(0, tvCenterY + 0.004, 0.02)
  tvGroup.add(tvScreenMesh)

  root.add(tvGroup)

  // =========================================================================
  // 2. ROBOT WHITE XBOX SERIES S CONSOLE (Grounded at y = 0, front-left)
  // =========================================================================
  const consoleGroup = new THREE.Group()
  consoleGroup.name = 'XboxSeriesSConsole'
  consoleGroup.position.set(-0.62, 0.0, 0.04)
  consoleGroup.rotation.set(0, 0.28, 0)

  const consoleShadow = createDeviceContactShadow(1.06, 0.66, 0.64)
  consoleShadow.mesh.position.set(0, 0.003, 0)
  consoleGroup.add(consoleShadow.mesh)

  // 4 subtle matte rubber feet holding console 0.006 units off the surface
  const footGeo = new THREE.CylinderGeometry(0.024, 0.026, 0.006, 12)
  for (const [fx, fz] of [
    [-0.36, -0.18],
    [0.36, -0.18],
    [-0.36, 0.18],
    [0.36, 0.18],
  ]) {
    const foot = new THREE.Mesh(footGeo, mats.matteCharcoalElastomer)
    foot.position.set(fx, 0.003, fz)
    consoleGroup.add(foot)
  }

  // Sharp architectural Robot White unibody (0.84w x 0.462d x 0.194h) with rounded XZ plan corners
  const xboxBodyGeo = createAsymmetricRoundedSlabGeometry(
    0.84,
    0.462,
    0.194,
    0.022,
    0.008,
    0.008,
    cornerSegs,
    2,
    2
  )
  xboxBodyGeo.rotateX(-Math.PI * 0.5)
  const xboxBody = new THREE.Mesh(xboxBodyGeo, mats.pearlWhite)
  xboxBody.position.set(0, 0.103, 0)
  consoleGroup.add(xboxBody)

  // Flush matte-black circular cooling fan vent (circle on top right half)
  const ventCapGeo = new THREE.CircleGeometry(0.182, radialSegs)
  ventCapGeo.rotateX(-Math.PI * 0.5)
  const ventCap = new THREE.Mesh(ventCapGeo, ventDiscMat)
  ventCap.position.set(0.185, 0.201, 0)
  consoleGroup.add(ventCap)

  // Recessed side air intake strip slots on left & right flanks
  const sideIntakeGeo = new THREE.BoxGeometry(0.008, 0.11, 0.31)
  for (const xSign of [-1, 1]) {
    const sideIntake = new THREE.Mesh(sideIntakeGeo, mats.matteCharcoalElastomer)
    sideIntake.position.set(xSign * 0.418, 0.103, 0)
    consoleGroup.add(sideIntake)
  }

  // Front face details: glowing Xbox X-sphere power button (upper-left) + tiny Pair button + USB-A port (lower-right)
  const powerBtnMesh = new THREE.Mesh(
    new THREE.CircleGeometry(0.023, 24),
    xboxNexusMat
  )
  powerBtnMesh.position.set(-0.305, 0.15, 0.232)
  consoleGroup.add(powerBtnMesh)

  const pairDot = new THREE.Mesh(
    new THREE.CircleGeometry(0.008, 14),
    mats.matteCharcoalElastomer
  )
  pairDot.position.set(0.205, 0.056, 0.232)
  consoleGroup.add(pairDot)

  const usbFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.052, 0.017, 0.006),
    mats.matteCharcoalElastomer
  )
  usbFrame.position.set(0.275, 0.056, 0.23)
  consoleGroup.add(usbFrame)

  const usbTongue = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 0.005, 0.007),
    mats.warmGreyPlastic
  )
  usbTongue.position.set(0.275, 0.058, 0.231)
  consoleGroup.add(usbTongue)

  root.add(consoleGroup)

  // =========================================================================
  // 3. SCULPTED ROBOT WHITE XBOX WIRELESS CONTROLLER (Grounded at y = 0, front-right)
  // =========================================================================
  const controllerGroup = new THREE.Group()
  controllerGroup.name = 'XboxWirelessController'
  controllerGroup.position.set(0.52, 0.0, 0.44)
  controllerGroup.rotation.set(0, -0.26, 0)

  const ctrlShadow = createDeviceContactShadow(0.7, 0.58, 0.62)
  ctrlShadow.mesh.position.set(0, 0.003, -0.02)
  controllerGroup.add(ctrlShadow.mesh)

  // Pivot tilted back naturally so lower palm horns + rear trigger back rest flush on tabletop y = 0
  const ctrlPivot = new THREE.Group()
  ctrlPivot.position.set(0, 0.076, 0)
  ctrlPivot.rotation.set(-1.14, 0, 0)

  const shellGeo = buildXboxControllerShellGeometry(
    lowPower ? 3 : 6,
    lowPower ? 12 : 20
  )
  const shellMesh = new THREE.Mesh(shellGeo, mats.pearlWhite)
  shellMesh.scale.set(1.06, 1.02, 1.0)
  ctrlPivot.add(shellMesh)

  // Matte-black upper shoulder trim collar + contoured LB/RB bumpers & LT/RT triggers
  const shoulderBridge = new THREE.Mesh(
    createAsymmetricRoundedSlabGeometry(0.28, 0.056, 0.054, 0.024, 0.01, 0.01, 5, 2, 2),
    mats.matteCharcoalElastomer
  )
  shoulderBridge.position.set(0, 0.145, -0.002)
  ctrlPivot.add(shoulderBridge)

  const bumperGeo = createAsymmetricRoundedSlabGeometry(
    0.135,
    0.03,
    0.054,
    0.014,
    0.009,
    0.008,
    4,
    2,
    1
  )
  const triggerGeo = createAsymmetricRoundedSlabGeometry(
    0.088,
    0.044,
    0.042,
    0.018,
    0.01,
    0.01,
    4,
    2,
    2
  )
  for (const xSign of [-1, 1]) {
    const bumper = new THREE.Mesh(bumperGeo, mats.glossJetBlack)
    bumper.position.set(xSign * 0.138, 0.132, 0.006)
    bumper.rotation.set(-0.08, 0, xSign * -0.22)
    ctrlPivot.add(bumper)

    const trigger = new THREE.Mesh(triggerGeo, mats.matteCharcoalElastomer)
    trigger.position.set(xSign * 0.148, 0.138, -0.042)
    trigger.rotation.set(0.32, xSign * 0.1, xSign * -0.18)
    ctrlPivot.add(trigger)
  }

  // Sculpted concave asymmetric thumbsticks (upper-left + lower-right)
  const stickGeo = buildConcaveThumbstickGeometry(radialSegs)
  const stickRingGeo = new THREE.RingGeometry(0.036, 0.043, radialSegs)
  for (const [sx, sy] of [
    [-0.122, 0.034],
    [0.068, -0.052],
  ]) {
    const ring = new THREE.Mesh(stickRingGeo, mats.warmGreyPlastic)
    ring.position.set(sx, sy, 0.051)
    ctrlPivot.add(ring)

    const stick = new THREE.Mesh(stickGeo, mats.matteCharcoalElastomer)
    stick.position.set(sx, sy, 0.052)
    ctrlPivot.add(stick)
  }

  // Faceted 8-way Hybrid D-Pad dish (lower-left) with crisp raised + cross bars
  const dpadDish = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.048, 0.012, radialSegs),
    mats.matteCharcoalElastomer
  )
  dpadDish.rotation.x = Math.PI * 0.5
  dpadDish.position.set(-0.066, -0.052, 0.054)
  ctrlPivot.add(dpadDish)

  const crossBarV = new THREE.Mesh(
    new THREE.BoxGeometry(0.019, 0.068, 0.009),
    mats.glossJetBlack
  )
  crossBarV.position.set(-0.066, -0.052, 0.061)
  ctrlPivot.add(crossBarV)

  const crossBarH = new THREE.Mesh(
    new THREE.BoxGeometry(0.068, 0.019, 0.009),
    mats.glossJetBlack
  )
  crossBarH.position.set(-0.066, -0.052, 0.061)
  ctrlPivot.add(crossBarH)

  // 4 Glossy Jet-Black Domed ABXY Face Buttons with color-coded letter dots (upper-right)
  const faceDomeGeo = new THREE.SphereGeometry(0.016, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6)
  faceDomeGeo.rotateX(Math.PI * 0.5)
  const dotGeo = new THREE.CircleGeometry(0.0052, 10)
  const abxySpecs: ReadonlyArray<{ x: number; y: number; color: string }> = [
    { x: 0.122, y: 0.004, color: '#22c55e' }, // A bottom (green)
    { x: 0.154, y: 0.036, color: '#ef4444' }, // B right (red)
    { x: 0.09, y: 0.036, color: '#3b82f6' }, // X left (blue)
    { x: 0.122, y: 0.068, color: '#eab308' }, // Y top (yellow)
  ]
  for (const b of abxySpecs) {
    const dome = new THREE.Mesh(faceDomeGeo, mats.glossJetBlack)
    dome.position.set(b.x, b.y, 0.05)
    ctrlPivot.add(dome)

    const letterDotMat = new THREE.MeshBasicMaterial({ color: b.color })
    const dot = new THREE.Mesh(dotGeo, letterDotMat)
    dot.position.set(b.x, b.y, 0.066)
    ctrlPivot.add(dot)
  }

  // Glowing Xbox Nexus Guide sphere + View / Share pill / Menu center cluster
  const guideDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.023, 22),
    xboxNexusMat
  )
  guideDisc.position.set(0, 0.088, 0.053)
  ctrlPivot.add(guideDisc)

  for (const bx of [-0.034, 0.034]) {
    const micro = new THREE.Mesh(
      new THREE.CylinderGeometry(0.009, 0.009, 0.008, 12),
      mats.matteCharcoalElastomer
    )
    micro.rotation.x = Math.PI * 0.5
    micro.position.set(bx, 0.044, 0.053)
    ctrlPivot.add(micro)
  }

  const sharePill = new THREE.Mesh(
    createAsymmetricRoundedSlabGeometry(0.024, 0.013, 0.008, 0.006, 0.002, 0.002, 3, 1, 1),
    mats.matteCharcoalElastomer
  )
  sharePill.position.set(0, 0.022, 0.053)
  ctrlPivot.add(sharePill)

  controllerGroup.add(ctrlPivot)
  root.add(controllerGroup)

  root.traverse((obj) => {
    if (
      obj instanceof THREE.Mesh &&
      obj.name !== 'DeviceContactShadow' &&
      obj.name !== 'OledTvScreen'
    ) {
      obj.castShadow = !lowPower
      obj.receiveShadow = !lowPower
    }
  })

  return {
    root,
    consoleGroup,
    controllerGroup,
    tvGroup,
    tvScreenMesh,
    tvScreenAspect,
    dispose: () => {
      const skipMaterials = new Set<THREE.Material>([tvScreenMaterial])
      disposeObject3DResources(root, skipMaterials)
    },
  }
}
