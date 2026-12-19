import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

export interface MacBookRig {
  root: THREE.Group
  lidPivot: THREE.Group
  screenMesh: THREE.Mesh
  screenAspect: number
  setLidOpenRatio: (ratio: number) => void
  dispose: () => void
}

export interface IPhoneRig {
  root: THREE.Group
  screenMesh: THREE.Mesh
  screenAspect: number
  dispose: () => void
}

const MACBOOK_CLOSED_ANGLE = 1.28 // ~16.6 deg open from flat
const MACBOOK_OPEN_ANGLE = -0.28 // ~106 deg ergonomic open angle
const MACBOOK_SCREEN_ASPECT = 16 / 10 // 1.6 exact
const IPHONE_SCREEN_ASPECT = 19.5 / 9

function clampUnit(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.min(1, Math.max(0, value))
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clampUnit((x - edge0) / Math.max(1e-6, edge1 - edge0))
  return t * t * (3 - 2 * t)
}

/**
 * Generates an ordered counter-clockwise 2D rounded-rectangle perimeter with
 * exact unit outward normals for analytical-normal bevel sweeping.
 */
function buildRoundedRectContour(
  width: number,
  height: number,
  cornerRadius: number,
  cornerSegments: number
): Array<{ x: number; y: number; nx: number; ny: number }> {
  const segs = Math.max(2, Math.floor(cornerSegments))
  const maxCorner = Math.min(width, height) * 0.5 - 0.0005
  const r = Math.max(0.001, Math.min(cornerRadius, maxCorner))
  const cx = width * 0.5 - r
  const cy = height * 0.5 - r

  const corners: Array<{ ox: number; oy: number; start: number; end: number }> = [
    { ox: cx, oy: cy, start: 0, end: Math.PI * 0.5 },
    { ox: -cx, oy: cy, start: Math.PI * 0.5, end: Math.PI },
    { ox: -cx, oy: -cy, start: Math.PI, end: Math.PI * 1.5 },
    { ox: cx, oy: -cy, start: Math.PI * 1.5, end: Math.PI * 2 },
  ]

  const pts: Array<{ x: number; y: number; nx: number; ny: number }> = []
  for (const c of corners) {
    for (let i = 0; i <= segs; i++) {
      const t = i / segs
      const angle = c.start + (c.end - c.start) * t
      const nx = Math.cos(angle)
      const ny = Math.sin(angle)
      pts.push({
        x: c.ox + r * nx,
        y: c.oy + r * ny,
        nx,
        ny,
      })
    }
  }
  return pts
}

/**
 * Analytical-normal rounded-rectangle slab supporting independent front (+Z)
 * and back (-Z) bevel radii & segment densities while keeping vertical outer
 * walls locked to exact `width × height` with concentric corner curvature.
 * Produces authentic Apple CNC top deck edges paired with curved bottom bellies.
 */
export function createAsymmetricRoundedSlabGeometry(
  width: number,
  height: number,
  depth: number,
  cornerRadius: number,
  frontBevelRadius: number,
  backBevelRadius: number,
  cornerSegments: number,
  frontBevelSegments: number,
  backBevelSegments: number
): THREE.BufferGeometry {
  const fSegs = Math.max(1, Math.floor(frontBevelSegments))
  const bSegs = Math.max(1, Math.floor(backBevelSegments))
  const maxCorner = Math.min(width, height) * 0.5 - 0.001
  const clampedCorner = Math.max(0.002, Math.min(cornerRadius, maxCorner))

  let fBevel = Math.max(0.0005, Math.min(frontBevelRadius, clampedCorner - 0.001))
  let bBevel = Math.max(0.0005, Math.min(backBevelRadius, clampedCorner - 0.001))
  const maxBevelSum = Math.max(0.0012, depth - 0.0008)
  if (fBevel + bBevel > maxBevelSum) {
    const scale = maxBevelSum / (fBevel + bBevel)
    fBevel *= scale
    bBevel *= scale
  }

  // Exact outer side wall perimeter; each ring insets along -normal concentrically
  const contour = buildRoundedRectContour(
    width,
    height,
    clampedCorner,
    cornerSegments
  )
  const n = contour.length

  interface ProfileRing {
    inset: number
    z: number
    nRadial: number
    nZ: number
  }

  const rings: ProfileRing[] = []
  const backZ0 = -depth * 0.5 + bBevel
  const frontZ0 = depth * 0.5 - fBevel

  // Back bevel: -PI/2 (flat back cap) -> 0 (outer vertical side wall)
  for (let k = 0; k <= bSegs; k++) {
    const phi = -Math.PI * 0.5 + (k / bSegs) * (Math.PI * 0.5)
    const cosP = Math.cos(phi)
    const sinP = Math.sin(phi)
    rings.push({
      inset: bBevel * (1 - cosP),
      z: backZ0 + bBevel * sinP,
      nRadial: cosP,
      nZ: sinP,
    })
  }

  // Front bevel: 0 (outer vertical side wall) -> +PI/2 (flat front cap)
  for (let k = 0; k <= fSegs; k++) {
    const phi = (k / fSegs) * (Math.PI * 0.5)
    const cosP = Math.cos(phi)
    const sinP = Math.sin(phi)
    rings.push({
      inset: fBevel * (1 - cosP),
      z: frontZ0 + fBevel * sinP,
      nRadial: cosP,
      nZ: sinP,
    })
  }

  const positions: number[] = []
  const normals: number[] = []
  const uvs: number[] = []
  const indices: number[] = []

  const invW = 1 / width
  const invH = 1 / height

  for (let r = 0; r < rings.length; r++) {
    const ring = rings[r]
    for (let i = 0; i < n; i++) {
      const p = contour[i]
      const vx = p.x - p.nx * ring.inset
      const vy = p.y - p.ny * ring.inset
      const vz = ring.z
      positions.push(vx, vy, vz)
      normals.push(p.nx * ring.nRadial, p.ny * ring.nRadial, ring.nZ)
      uvs.push(vx * invW + 0.5, vy * invH + 0.5)
    }
  }

  // Stitch consecutive rings (outward CCW winding)
  for (let r = 0; r < rings.length - 1; r++) {
    const rowA = r * n
    const rowB = (r + 1) * n
    for (let i = 0; i < n; i++) {
      const iNext = (i + 1) % n
      const a = rowA + i
      const b = rowA + iNext
      const c = rowB + i
      const d = rowB + iNext
      indices.push(a, b, c)
      indices.push(b, d, c)
    }
  }

  // Front flat cap (+Z)
  const frontZ = depth * 0.5
  const frontCenterIdx = positions.length / 3
  positions.push(0, 0, frontZ)
  normals.push(0, 0, 1)
  uvs.push(0.5, 0.5)

  const frontRingStart = positions.length / 3
  for (let i = 0; i < n; i++) {
    const p = contour[i]
    const vx = p.x - p.nx * fBevel
    const vy = p.y - p.ny * fBevel
    positions.push(vx, vy, frontZ)
    normals.push(0, 0, 1)
    uvs.push(vx * invW + 0.5, vy * invH + 0.5)
  }
  for (let i = 0; i < n; i++) {
    const iNext = (i + 1) % n
    indices.push(frontCenterIdx, frontRingStart + i, frontRingStart + iNext)
  }

  // Back flat cap (-Z)
  const backZ = -depth * 0.5
  const backCenterIdx = positions.length / 3
  positions.push(0, 0, backZ)
  normals.push(0, 0, -1)
  uvs.push(0.5, 0.5)

  const backRingStart = positions.length / 3
  for (let i = 0; i < n; i++) {
    const p = contour[i]
    const vx = p.x - p.nx * bBevel
    const vy = p.y - p.ny * bBevel
    positions.push(vx, vy, backZ)
    normals.push(0, 0, -1)
    uvs.push(1 - (vx * invW + 0.5), vy * invH + 0.5)
  }
  for (let i = 0; i < n; i++) {
    const iNext = (i + 1) % n
    indices.push(backCenterIdx, backRingStart + iNext, backRingStart + i)
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geometry.setIndex(indices)
  geometry.computeBoundingBox()
  geometry.computeBoundingSphere()
  return geometry
}

/**
 * Planar rounded-rectangle surface facing +Z with clean distortion-free affine
 * UVs mapping bottom-left (-w/2, -h/2) -> (0, 0) to top-right (+w/2, +h/2) -> (1, 1).
 */
export function createRoundedRectPlaneGeometry(
  width: number,
  height: number,
  cornerRadius: number,
  cornerSegments: number
): THREE.BufferGeometry {
  const contour = buildRoundedRectContour(
    width,
    height,
    cornerRadius,
    cornerSegments
  )
  const n = contour.length

  const positions: number[] = [0, 0, 0]
  const normals: number[] = [0, 0, 1]
  const uvs: number[] = [0.5, 0.5]
  const indices: number[] = []

  const invW = 1 / width
  const invH = 1 / height

  for (let i = 0; i < n; i++) {
    const p = contour[i]
    positions.push(p.x, p.y, 0)
    normals.push(0, 0, 1)
    uvs.push(p.x * invW + 0.5, p.y * invH + 0.5)
  }

  for (let i = 0; i < n; i++) {
    const iNext = (i + 1) % n
    indices.push(0, 1 + i, 1 + iNext)
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geometry.setIndex(indices)
  geometry.computeBoundingBox()
  geometry.computeBoundingSphere()
  return geometry
}

/**
 * Planar tab facing +Z with sharp top corners (flush with bezel) and smooth
 * rounded bottom corners, matching the iconic MacBook Pro Display Camera Notch.
 */
function createBottomRoundedTabGeometry(
  width: number,
  height: number,
  bottomRadius: number,
  cornerSegments: number
): THREE.BufferGeometry {
  const segs = Math.max(2, Math.floor(cornerSegments))
  const hw = width * 0.5
  const hh = height * 0.5
  const r = Math.max(0.001, Math.min(bottomRadius, hw - 0.001, height - 0.001))

  const pts: Array<[number, number]> = []
  // Counter-clockwise starting at top-right -> top-left -> bottom-left arc -> bottom-right arc
  pts.push([hw, hh])
  pts.push([-hw, hh])

  // Bottom-left arc: PI -> 1.5 * PI
  const blOx = -hw + r
  const blOy = -hh + r
  for (let i = 0; i <= segs; i++) {
    const angle = Math.PI + (i / segs) * (Math.PI * 0.5)
    pts.push([blOx + r * Math.cos(angle), blOy + r * Math.sin(angle)])
  }

  // Bottom-right arc: 1.5 * PI -> 2 * PI
  const brOx = hw - r
  const brOy = -hh + r
  for (let i = 0; i <= segs; i++) {
    const angle = Math.PI * 1.5 + (i / segs) * (Math.PI * 0.5)
    pts.push([brOx + r * Math.cos(angle), brOy + r * Math.sin(angle)])
  }

  const positions: number[] = [0, 0, 0]
  const normals: number[] = [0, 0, 1]
  const uvs: number[] = [0.5, 0.5]
  const indices: number[] = []
  const invW = 1 / width
  const invH = 1 / height

  for (let i = 0; i < pts.length; i++) {
    const [x, y] = pts[i]
    positions.push(x, y, 0)
    normals.push(0, 0, 1)
    uvs.push(x * invW + 0.5, y * invH + 0.5)
  }

  const n = pts.length
  for (let i = 0; i < n; i++) {
    const iNext = (i + 1) % n
    indices.push(0, 1 + i, 1 + iNext)
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geometry.setIndex(indices)
  geometry.computeBoundingBox()
  geometry.computeBoundingSphere()
  return geometry
}

/**
 * Lean 26-triangle open-bottom beveled keycap mesh (unit 1×height×1 footprint)
 * with crisp angled side walls, chamfered top bezel, and flat +Y top cap mapped
 * cleanly to [0..1] UVs for procedural keycap legends & backlit edge rim.
 * Cuts keyboard geometry cost by >85% vs RoundedBoxGeometry across 78 keys.
 */
function createBeveledKeycapGeometry(
  height: number,
  topInset = 0.06,
  bevelHeight = 0.0032
): THREE.BufferGeometry {
  const halfH = height * 0.5
  const yBot = -halfH
  const yMid = halfH - Math.min(bevelHeight, height * 0.45)
  const yTop = halfH
  const sBot = 0.5
  const sMid = 0.485
  const sTop = Math.max(0.25, 0.5 - topInset)

  const positions: number[] = []
  const normals: number[] = []
  const uvs: number[] = []
  const indices: number[] = []

  const addQuad = (
    a: [number, number, number],
    b: [number, number, number],
    c: [number, number, number],
    d: [number, number, number],
    uvA: [number, number],
    uvB: [number, number],
    uvC: [number, number],
    uvD: [number, number]
  ) => {
    const ux = b[0] - a[0]
    const uy = b[1] - a[1]
    const uz = b[2] - a[2]
    const vx = d[0] - a[0]
    const vy = d[1] - a[1]
    const vz = d[2] - a[2]
    let nx = uy * vz - uz * vy
    let ny = uz * vx - ux * vz
    let nz = ux * vy - uy * vx
    const len = Math.hypot(nx, ny, nz) || 1
    nx /= len
    ny /= len
    nz /= len

    const base = positions.length / 3
    positions.push(...a, ...b, ...c, ...d)
    normals.push(nx, ny, nz, nx, ny, nz, nx, ny, nz, nx, ny, nz)
    uvs.push(...uvA, ...uvB, ...uvC, ...uvD)
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3)
  }

  // Corner ordering looking from +Y (CCW): front-left, front-right, back-right, back-left
  const dirs: Array<[number, number]> = [
    [-1, 1],
    [1, 1],
    [1, -1],
    [-1, -1],
  ]

  // 4 lower vertical-taper walls (dark side UV) + 4 upper bevel chamfers (backlit edge UV)
  for (let i = 0; i < 4; i++) {
    const [dx0, dz0] = dirs[i]
    const [dx1, dz1] = dirs[(i + 1) % 4]

    const b0: [number, number, number] = [dx0 * sBot, yBot, dz0 * sBot]
    const b1: [number, number, number] = [dx1 * sBot, yBot, dz1 * sBot]
    const m1: [number, number, number] = [dx1 * sMid, yMid, dz1 * sMid]
    const m0: [number, number, number] = [dx0 * sMid, yMid, dz0 * sMid]
    const t1: [number, number, number] = [dx1 * sTop, yTop, dz1 * sTop]
    const t0: [number, number, number] = [dx0 * sTop, yTop, dz0 * sTop]

    // Side wall (samples subtle backlit lower skirt UV near 0.03)
    addQuad(b0, b1, m1, m0, [0.02, 0.02], [0.02, 0.02], [0.1, 0.1], [0.1, 0.1])
    // Chamfered top rim (samples matte edge UV)
    addQuad(m0, m1, t1, t0, [0.12, 0.12], [0.12, 0.12], [0.14, 0.14], [0.14, 0.14])
  }

  // Flat top cap (+Y normal, full [0..1] UV for centered legend & subtle backlight)
  addQuad(
    [-sTop, yTop, sTop],
    [sTop, yTop, sTop],
    [sTop, yTop, -sTop],
    [-sTop, yTop, -sTop],
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1]
  )

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geometry.setIndex(indices)
  geometry.computeBoundingBox()
  geometry.computeBoundingSphere()
  return geometry
}

/**
 * Procedural Uint8Array DataTexture rendering authentic MacBook Pro staggered
 * CNC micro-perforated acoustic speaker holes over Space Gray aluminum.
 * Runs identically in browser & jsdom with zero canvas.getContext('2d') dependency.
 */
function createSpeakerPerforationDataTexture(): THREE.DataTexture {
  const size = 64
  const data = new Uint8Array(size * size * 4)

  // Jet obsidian anodized aluminum base (#040507) + deep acoustic bore (#010102)
  const bgR = 4
  const bgG = 5
  const bgB = 7
  const holeR = 1
  const holeG = 1
  const holeB = 2

  const centers: Array<[number, number]> = [
    [0.25, 0.25],
    [0.75, 0.75],
    [0.75, 0.25],
    [0.25, 0.75],
  ]

  for (let y = 0; y < size; y++) {
    const v = (y + 0.5) / size
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5) / size

      // Staggered hexagonal-feel grid (only alternate parity holes active)
      let minDist = 1
      for (let c = 0; c < 2; c++) {
        const [cx, cy] = centers[c]
        let du = Math.abs(u - cx)
        let dv = Math.abs(v - cy)
        if (du > 0.5) du = 1 - du
        if (dv > 0.5) dv = 1 - dv
        const d = Math.hypot(du, dv)
        if (d < minDist) minDist = d
      }

      // Crisp micro-hole with subtle chamfer shadow halo
      const holeFactor = 1 - smoothstep(0.145, 0.19, minDist)
      const rimShade = 1 - (1 - smoothstep(0.18, 0.25, minDist)) * 0.14

      const idx = (y * size + x) * 4
      data[idx] = Math.round((bgR * rimShade) * (1 - holeFactor) + holeR * holeFactor)
      data[idx + 1] = Math.round((bgG * rimShade) * (1 - holeFactor) + holeG * holeFactor)
      data[idx + 2] = Math.round((bgB * rimShade) * (1 - holeFactor) + holeB * holeFactor)
      data[idx + 3] = 255
    }
  }

  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(5, 22)
  tex.minFilter = THREE.LinearMipmapLinearFilter
  tex.magFilter = THREE.LinearFilter
  tex.generateMipmaps = true
  tex.anisotropy = 4
  tex.needsUpdate = true
  return tex
}

/**
 * Procedural Uint8Array DataTextures for matte black Apple Magic Keyboard
 * keycaps: subtle laser-etched centered legend & delicate perimeter backlit glow.
 */
function createKeycapDataTextures(): {
  albedoMap: THREE.DataTexture
  emissiveMap: THREE.DataTexture
} {
  const size = 64
  const albedo = new Uint8Array(size * size * 4)
  const emissive = new Uint8Array(size * size * 4)

  for (let y = 0; y < size; y++) {
    const v = (y + 0.5) / size
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5) / size
      const idx = (y * size + x) * 4

      // Subtle concave dish shading toward keycap center
      const dishDist = Math.hypot(u - 0.5, v - 0.5)
      const dishShade = 0.88 + 0.18 * smoothstep(0.12, 0.52, dishDist)

      // Minimalist centered laser-etched glyph mark (reads crisply at distance)
      const gx = Math.abs(u - 0.5)
      const gy = Math.abs(v - 0.52)
      const glyphMask =
        (1 - smoothstep(0.11, 0.145, gx)) * (1 - smoothstep(0.028, 0.052, gy))

      // Delicate warm-white backlit key skirt rim around outer border
      const edgeDist = Math.min(u, 1 - u, v, 1 - v)
      const backlightRim = 1 - smoothstep(0.015, 0.06, edgeDist)

      // Albedo: matte jet-black #060709 + subtle crisp backlit legend
      const baseR = 6 * dishShade
      const baseG = 7 * dishShade
      const baseB = 9 * dishShade
      albedo[idx] = Math.min(255, Math.round(baseR + glyphMask * 110))
      albedo[idx + 1] = Math.min(255, Math.round(baseG + glyphMask * 118))
      albedo[idx + 2] = Math.min(255, Math.round(baseB + glyphMask * 132))
      albedo[idx + 3] = 255

      // Emissive: backlit perimeter halo + subtle legend glow
      const glow = clampUnit(backlightRim * 0.72 + glyphMask * 0.58)
      emissive[idx] = Math.round(glow * 210)
      emissive[idx + 1] = Math.round(glow * 226)
      emissive[idx + 2] = Math.round(glow * 255)
      emissive[idx + 3] = 255
    }
  }

  const configure = (buf: Uint8Array<ArrayBuffer>): THREE.DataTexture => {
    const tex = new THREE.DataTexture(buf, size, size, THREE.RGBAFormat)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.wrapS = THREE.ClampToEdgeWrapping
    tex.wrapT = THREE.ClampToEdgeWrapping
    tex.minFilter = THREE.LinearMipmapLinearFilter
    tex.magFilter = THREE.LinearFilter
    tex.generateMipmaps = true
    tex.needsUpdate = true
    return tex
  }

  return {
    albedoMap: configure(albedo),
    emissiveMap: configure(emissive),
  }
}

/**
 * Disposes every BufferGeometry, non-skipped Material (and its owned Textures),
 * and InstancedMesh buffer under `root`, while keeping caller-owned materials
 * in `skipMaterials` completely intact.
 */
export function disposeObject3DResources(
  root: THREE.Object3D,
  skipMaterials?: Set<THREE.Material>
): void {
  const geometries = new Set<THREE.BufferGeometry>()
  const materials = new Set<THREE.Material>()
  const textures = new Set<THREE.Texture>()
  const instancedMeshes = new Set<THREE.InstancedMesh>()

  root.traverse((obj) => {
    const renderable = obj as THREE.Mesh & {
      isInstancedMesh?: boolean
      dispose?: () => void
    }

    if (renderable.isInstancedMesh) {
      instancedMeshes.add(obj as THREE.InstancedMesh)
    }

    if (renderable.geometry) {
      geometries.add(renderable.geometry)
    }

    if (renderable.material) {
      const materialList = Array.isArray(renderable.material)
        ? renderable.material
        : [renderable.material]

      for (const mat of materialList) {
        if (!mat || skipMaterials?.has(mat)) continue
        materials.add(mat)

        const record = mat as unknown as Record<string, unknown>
        for (const key of Object.keys(record)) {
          const val = record[key]
          if (val && typeof val === 'object' && (val as THREE.Texture).isTexture) {
            textures.add(val as THREE.Texture)
          }
        }

        const shaderMat = mat as THREE.ShaderMaterial
        if (shaderMat.uniforms) {
          for (const key of Object.keys(shaderMat.uniforms)) {
            const uniform = shaderMat.uniforms[key]
            if (
              uniform?.value &&
              typeof uniform.value === 'object' &&
              (uniform.value as THREE.Texture).isTexture
            ) {
              textures.add(uniform.value as THREE.Texture)
            }
          }
        }
      }
    }
  })

  for (const tex of textures) tex.dispose()
  for (const mat of materials) mat.dispose()
  for (const geo of geometries) geo.dispose()
  for (const inst of instancedMeshes) inst.dispose()
}

interface KeycapDescriptor {
  x: number
  z: number
  width: number
  depth: number
}

function buildMacBookKeyboardLayout(
  wellWidth: number,
  wellDepth: number
): { keys: KeycapDescriptor[]; touchIdPos: { x: number; z: number } } {
  const totalUnitsX = 14.5
  const rowSpecs: Array<{ heightWeight: number; widths: number[]; hasArrows?: boolean }> = [
    // Row 0: Full-height Function row (Esc, F1-F12, Touch ID) — MacBook Pro M-series signature
    {
      heightWeight: 0.88,
      widths: [1.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    },
    // Row 1: Number row (` through Delete)
    {
      heightWeight: 1.0,
      widths: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5],
    },
    // Row 2: QWERTY row
    {
      heightWeight: 1.0,
      widths: [1.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    },
    // Row 3: Home row (Caps through Return)
    {
      heightWeight: 1.0,
      widths: [1.75, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.75],
    },
    // Row 4: Shift row
    {
      heightWeight: 1.0,
      widths: [2.25, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.25],
    },
    // Row 5: Modifiers, Spacebar, and Inverted-T arrows (last 3u)
    {
      heightWeight: 1.08,
      widths: [1, 1, 1, 1.25, 5.0, 1.25, 1],
      hasArrows: true,
    },
  ]

  const unitX = wellWidth / totalUnitsX
  const totalWeightZ = rowSpecs.reduce((acc, r) => acc + r.heightWeight, 0)
  const unitZ = wellDepth / totalWeightZ
  const gapX = unitX * 0.135
  const gapZ = unitZ * 0.145

  const keys: KeycapDescriptor[] = []
  let touchIdPos = { x: 0, z: 0 }
  let cursorZ = -wellDepth * 0.5

  for (let rowIdx = 0; rowIdx < rowSpecs.length; rowIdx++) {
    const spec = rowSpecs[rowIdx]
    const rowSpanZ = spec.heightWeight * unitZ
    const rowCenterZ = cursorZ + rowSpanZ * 0.5
    const keyDepth = Math.max(0.02, rowSpanZ - gapZ)

    let cursorX = -wellWidth * 0.5
    for (let colIdx = 0; colIdx < spec.widths.length; colIdx++) {
      const wUnits = spec.widths[colIdx]
      const spanX = wUnits * unitX
      const keyX = cursorX + spanX * 0.5
      const keyW = Math.max(0.02, spanX - gapX)

      keys.push({
        x: keyX,
        z: rowCenterZ,
        width: keyW,
        depth: keyDepth,
      })

      if (rowIdx === 0 && colIdx === spec.widths.length - 1) {
        touchIdPos = { x: keyX, z: rowCenterZ }
      }

      cursorX += spanX
    }

    if (spec.hasArrows) {
      const arrowKeyW = Math.max(0.02, unitX - gapX)
      const halfArrowDepth = Math.max(0.015, (keyDepth - gapZ * 0.65) * 0.5)
      const upperZ = rowCenterZ - (halfArrowDepth + gapZ * 0.65) * 0.5
      const lowerZ = rowCenterZ + (halfArrowDepth + gapZ * 0.65) * 0.5

      const leftX = cursorX + unitX * 0.5
      const midX = cursorX + unitX * 1.5
      const rightX = cursorX + unitX * 2.5

      // Inverted-T arrows: Left, Up, Down, Right
      keys.push({ x: leftX, z: lowerZ, width: arrowKeyW, depth: halfArrowDepth })
      keys.push({ x: midX, z: upperZ, width: arrowKeyW, depth: halfArrowDepth })
      keys.push({ x: midX, z: lowerZ, width: arrowKeyW, depth: halfArrowDepth })
      keys.push({ x: rightX, z: lowerZ, width: arrowKeyW, depth: halfArrowDepth })
    }

    cursorZ += rowSpanZ
  }

  return { keys, touchIdPos }
}

/**
 * Constructs a high-precision Apple MacBook Pro 16" procedural rig centered at
 * the origin, facing +Z, featuring Space Gray satin anodized aluminum, curved
 * asymmetric unibody belly, jet-black recessed Magic Keyboard well with backlit
 * beveled keycaps, micro-perforated stereo speaker grilles, satin Force Touch
 * trackpad, razor-thin Liquid Retina XDR bezels, and iconic Display Camera Notch.
 */
export function createMacBookProRig(
  screenMaterial: THREE.Material,
  lowPower = false
): MacBookRig {
  const cornerSegs = lowPower ? 5 : 12
  const frontBevelSegs = lowPower ? 1 : 2
  const backBevelSegs = lowPower ? 2 : 5
  const radialSegs = lowPower ? 12 : 24

  // Authentic MacBook Pro 16" proportions (centered at origin, facing +Z)
  const BASE_WIDTH = 3.2
  const BASE_DEPTH = 2.2
  const BASE_HEIGHT = 0.092
  const BASE_TOP_Y = BASE_HEIGHT * 0.5
  const BASE_BOTTOM_Y = -BASE_HEIGHT * 0.5
  const HINGE_OFFSET = 0.072

  // Wafer-thin CNC machined lid
  const LID_WIDTH = 3.18
  const LID_HEIGHT = 2.09
  const LID_THICKNESS = 0.032
  const LID_BOTTOM_CLEARANCE = 0.032
  const LID_CENTER_Y = LID_BOTTOM_CLEARANCE + LID_HEIGHT * 0.5

  // Razor-thin Liquid Retina XDR 16:10 display (3.09 / 1.93125 === 1.6 exact)
  const SCREEN_WIDTH = 3.09
  const SCREEN_HEIGHT = SCREEN_WIDTH / MACBOOK_SCREEN_ASPECT
  const TOP_BEZEL = 0.045
  const SCREEN_TOP_Y = LID_BOTTOM_CLEARANCE + LID_HEIGHT - TOP_BEZEL
  const SCREEN_CENTER_Y = SCREEN_TOP_Y - SCREEN_HEIGHT * 0.5

  // --- Materials (True Jet-Black Anodized Aluminum + Matte Black Magic Keyboard) ---
  const anodizedAluminum = new THREE.MeshPhysicalMaterial({
    color: '#020204',
    metalness: 0.58,
    roughness: 0.38,
    clearcoat: 0.04,
    clearcoatRoughness: 0.42,
    envMapIntensity: 0.24,
  })

  const chamferMetal = new THREE.MeshPhysicalMaterial({
    color: '#0e1015',
    metalness: 0.84,
    roughness: 0.24,
    clearcoat: 0.1,
    clearcoatRoughness: 0.24,
    envMapIntensity: 0.52,
  })

  const mirrorChromeMat = new THREE.MeshPhysicalMaterial({
    color: '#222630',
    metalness: 0.94,
    roughness: 0.08,
    clearcoat: 0.4,
    clearcoatRoughness: 0.08,
    envMapIntensity: 0.95,
  })

  // Anti-reflective pitch-black display bezel & notch (zero white glare block)
  const obsidianDisplayGlass = new THREE.MeshPhysicalMaterial({
    color: '#010102',
    metalness: 0.02,
    roughness: 0.28,
    clearcoat: 0.08,
    clearcoatRoughness: 0.32,
    reflectivity: 0.25,
    envMapIntensity: 0.14,
  })

  // Deep pitch-black anodized keyboard well
  const keyboardWellMat = new THREE.MeshStandardMaterial({
    color: '#010102',
    metalness: 0.08,
    roughness: 0.88,
    envMapIntensity: 0.12,
  })

  const { albedoMap: keycapAlbedo, emissiveMap: keycapEmissive } =
    createKeycapDataTextures()

  const keycapMat = new THREE.MeshPhysicalMaterial({
    color: '#ffffff',
    map: keycapAlbedo,
    emissive: new THREE.Color('#bfd6ff'),
    emissiveMap: keycapEmissive,
    emissiveIntensity: 0.22,
    metalness: 0.04,
    roughness: 0.68,
    clearcoat: 0.01,
    clearcoatRoughness: 0.7,
    envMapIntensity: 0.18,
  })

  // Deep matte-black Force Touch glass trackpad matching jet-black deck
  const trackpadGlass = new THREE.MeshPhysicalMaterial({
    color: '#020203',
    metalness: 0.18,
    roughness: 0.46,
    clearcoat: 0.02,
    clearcoatRoughness: 0.48,
    envMapIntensity: 0.18,
  })

  const speakerPerforationTex = createSpeakerPerforationDataTexture()
  const speakerGrilleMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: speakerPerforationTex,
    metalness: 0.3,
    roughness: 0.58,
    envMapIntensity: 0.22,
  })

  const darkCavityMat = new THREE.MeshStandardMaterial({
    color: '#050608',
    metalness: 0.2,
    roughness: 0.8,
    envMapIntensity: 0.3,
  })

  const cameraLensGlass = new THREE.MeshPhysicalMaterial({
    color: '#071828',
    metalness: 0.22,
    roughness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    envMapIntensity: 1.85,
  })

  const root = new THREE.Group()
  root.name = 'MacBookProRig'

  // --- Unibody Base Assembly ---
  const baseGroup = new THREE.Group()
  baseGroup.name = 'MacBookBase'
  root.add(baseGroup)

  // Asymmetric slab rotated -PI/2 on X: +Z frontBevel (0.006) -> crisp +Y top CNC edge;
  // -Z backBevel (0.036) -> iconic sweeping curved MacBook Pro underside belly
  const baseGeo = createAsymmetricRoundedSlabGeometry(
    BASE_WIDTH,
    BASE_DEPTH,
    BASE_HEIGHT,
    0.115,
    0.006,
    0.036,
    cornerSegs,
    frontBevelSegs,
    backBevelSegs
  )
  baseGeo.rotateX(-Math.PI * 0.5)
  const baseMesh = new THREE.Mesh(baseGeo, anodizedAluminum)
  baseMesh.name = 'MacBookUnibodyChassis'
  baseMesh.castShadow = !lowPower
  baseMesh.receiveShadow = !lowPower
  baseGroup.add(baseMesh)

  // Full-Black Recessed Magic Keyboard Well + 78 Beveled Backlit Keycaps
  const KEYBOARD_WELL_W = 2.48
  const KEYBOARD_WELL_D = 0.98
  const KEYBOARD_CENTER_Z = -0.17

  // Crisp machined dark recessed collar around keyboard well
  const keyboardRimGeo = createRoundedRectPlaneGeometry(
    KEYBOARD_WELL_W + 0.024,
    KEYBOARD_WELL_D + 0.024,
    0.048,
    lowPower ? 3 : 6
  )
  keyboardRimGeo.rotateX(-Math.PI * 0.5)
  const keyboardRim = new THREE.Mesh(keyboardRimGeo, chamferMetal)
  keyboardRim.name = 'MacBookKeyboardRim'
  keyboardRim.position.set(0, BASE_TOP_Y + 0.0005, KEYBOARD_CENTER_Z)
  baseGroup.add(keyboardRim)

  const keyboardFloorGeo = createRoundedRectPlaneGeometry(
    KEYBOARD_WELL_W,
    KEYBOARD_WELL_D,
    0.038,
    lowPower ? 3 : 6
  )
  keyboardFloorGeo.rotateX(-Math.PI * 0.5)
  const keyboardFloor = new THREE.Mesh(keyboardFloorGeo, keyboardWellMat)
  keyboardFloor.name = 'MacBookKeyboardWell'
  keyboardFloor.position.set(0, BASE_TOP_Y + 0.0014, KEYBOARD_CENTER_Z)
  baseGroup.add(keyboardFloor)

  const KEY_HEIGHT = 0.0135
  const { keys, touchIdPos } = buildMacBookKeyboardLayout(
    KEYBOARD_WELL_W - 0.056,
    KEYBOARD_WELL_D - 0.056
  )
  const keycapGeo = createBeveledKeycapGeometry(KEY_HEIGHT, 0.058, 0.0034)
  const keycapsMesh = new THREE.InstancedMesh(keycapGeo, keycapMat, keys.length)
  keycapsMesh.name = 'MacBookKeyboardKeycaps'
  keycapsMesh.receiveShadow = !lowPower

  const dummy = new THREE.Object3D()
  const keycapCenterY = BASE_TOP_Y + 0.0014 + KEY_HEIGHT * 0.5
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i]
    dummy.position.set(k.x, keycapCenterY, KEYBOARD_CENTER_Z + k.z)
    dummy.rotation.set(0, 0, 0)
    dummy.scale.set(k.width, 1, k.depth)
    dummy.updateMatrix()
    keycapsMesh.setMatrixAt(i, dummy.matrix)
  }
  keycapsMesh.instanceMatrix.needsUpdate = true
  keycapsMesh.computeBoundingBox()
  keycapsMesh.computeBoundingSphere()
  baseGroup.add(keycapsMesh)

  // Recessed circular Touch ID sensor ring on top-right function key
  const touchIdRingGeo = new THREE.RingGeometry(0.032, 0.04, radialSegs)
  touchIdRingGeo.rotateX(-Math.PI * 0.5)
  const touchIdRing = new THREE.Mesh(touchIdRingGeo, chamferMetal)
  touchIdRing.name = 'MacBookTouchIdRing'
  touchIdRing.position.set(
    touchIdPos.x,
    keycapCenterY + KEY_HEIGHT * 0.5 + 0.0006,
    KEYBOARD_CENTER_Z + touchIdPos.z
  )
  baseGroup.add(touchIdRing)

  // Left & Right Micro-Perforated Stereo Speaker Grilles flanking black keyboard well
  const speakerGeo = new THREE.PlaneGeometry(0.23, KEYBOARD_WELL_D - 0.015)
  speakerGeo.rotateX(-Math.PI * 0.5)
  for (const side of [-1, 1] as const) {
    const speaker = new THREE.Mesh(speakerGeo, speakerGrilleMat)
    speaker.name = side < 0 ? 'MacBookSpeakerLeft' : 'MacBookSpeakerRight'
    speaker.position.set(side * 1.405, BASE_TOP_Y + 0.0008, KEYBOARD_CENTER_Z)
    baseGroup.add(speaker)
  }

  // Satin-Etched Glass Force Touch Trackpad with hair-thin recessed dark seam
  const TRACKPAD_W = 1.3
  const TRACKPAD_D = 0.7
  const TRACKPAD_Z = 0.695

  const trackpadSeamGeo = createRoundedRectPlaneGeometry(
    TRACKPAD_W + 0.016,
    TRACKPAD_D + 0.016,
    0.042,
    lowPower ? 3 : 6
  )
  trackpadSeamGeo.rotateX(-Math.PI * 0.5)
  const trackpadSeam = new THREE.Mesh(trackpadSeamGeo, darkCavityMat)
  trackpadSeam.name = 'MacBookTrackpadRim'
  trackpadSeam.position.set(0, BASE_TOP_Y + 0.0005, TRACKPAD_Z)
  baseGroup.add(trackpadSeam)

  const trackpadGeo = createRoundedRectPlaneGeometry(
    TRACKPAD_W,
    TRACKPAD_D,
    0.036,
    lowPower ? 3 : 6
  )
  trackpadGeo.rotateX(-Math.PI * 0.5)
  const trackpadMesh = new THREE.Mesh(trackpadGeo, trackpadGlass)
  trackpadMesh.name = 'MacBookTrackpad'
  trackpadMesh.position.set(0, BASE_TOP_Y + 0.0011, TRACKPAD_Z)
  baseGroup.add(trackpadMesh)

  // Sculpted Front CNC Thumb-Scoop Indent on +Z lip
  const thumbNotchGeo = new RoundedBoxGeometry(0.46, 0.019, 0.032, 1, 0.008)
  const thumbNotch = new THREE.Mesh(thumbNotchGeo, darkCavityMat)
  thumbNotch.name = 'MacBookThumbNotch'
  thumbNotch.position.set(0, BASE_TOP_Y - 0.009, BASE_DEPTH * 0.5 - 0.007)
  baseGroup.add(thumbNotch)

  const thumbNotchLipGeo = new RoundedBoxGeometry(0.48, 0.004, 0.02, 1, 0.002)
  const thumbNotchLip = new THREE.Mesh(thumbNotchLipGeo, chamferMetal)
  thumbNotchLip.name = 'MacBookThumbNotchLip'
  thumbNotchLip.position.set(0, BASE_TOP_Y - 0.019, BASE_DEPTH * 0.5 - 0.003)
  baseGroup.add(thumbNotchLip)

  // Rear Hinge Clutch Bar & Thermal Exhaust Recess
  const hingeBarGeo = new RoundedBoxGeometry(2.4, 0.038, 0.068, 1, 0.016)
  const hingeBar = new THREE.Mesh(hingeBarGeo, darkCavityMat)
  hingeBar.name = 'MacBookHingeClutch'
  hingeBar.position.set(0, BASE_TOP_Y + 0.005, -BASE_DEPTH * 0.5 + 0.064)
  baseGroup.add(hingeBar)

  const hingeCapGeo = new RoundedBoxGeometry(0.038, 0.036, 0.062, 1, 0.01)
  for (const side of [-1, 1] as const) {
    const cap = new THREE.Mesh(hingeCapGeo, chamferMetal)
    cap.name = side < 0 ? 'MacBookHingeCapLeft' : 'MacBookHingeCapRight'
    cap.position.set(side * 1.2, BASE_TOP_Y + 0.005, -BASE_DEPTH * 0.5 + 0.064)
    baseGroup.add(cap)
  }

  // Side I/O Ports (Left: MagSafe 3 + 2x Thunderbolt/USB-C + 3.5mm; Right: HDMI + USB-C + SDXC)
  const portSlotGeo = new RoundedBoxGeometry(0.006, 0.02, 0.074, 1, 0.006)
  const portCollarGeo = new RoundedBoxGeometry(0.004, 0.026, 0.082, 1, 0.008)
  const widePortGeo = new RoundedBoxGeometry(0.006, 0.024, 0.114, 1, 0.007)
  const wideCollarGeo = new RoundedBoxGeometry(0.004, 0.031, 0.124, 1, 0.009)
  const sdSlotGeo = new RoundedBoxGeometry(0.006, 0.014, 0.165, 1, 0.004)
  const audioJackGeo = new THREE.CylinderGeometry(0.013, 0.013, 0.008, radialSegs)
  audioJackGeo.rotateZ(Math.PI * 0.5)
  const audioRingGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.005, radialSegs)
  audioRingGeo.rotateZ(Math.PI * 0.5)

  const addSidePort = (
    name: string,
    side: -1 | 1,
    zPos: number,
    slotGeo: THREE.BufferGeometry,
    collarGeo?: THREE.BufferGeometry
  ): void => {
    const wallX = side * (BASE_WIDTH * 0.5)
    if (collarGeo) {
      const collar = new THREE.Mesh(collarGeo, chamferMetal)
      collar.name = `${name}Collar`
      collar.position.set(wallX - side * 0.0002, 0.006, zPos)
      baseGroup.add(collar)
    }
    const cavity = new THREE.Mesh(slotGeo, darkCavityMat)
    cavity.name = name
    cavity.position.set(wallX + side * 0.0005, 0.006, zPos)
    baseGroup.add(cavity)
  }

  // Left side ports (-X)
  addSidePort('MacBookMagSafe3', -1, -0.74, widePortGeo, wideCollarGeo)
  addSidePort('MacBookUsbCLeft1', -1, -0.51, portSlotGeo, portCollarGeo)
  addSidePort('MacBookUsbCLeft2', -1, -0.34, portSlotGeo, portCollarGeo)
  addSidePort('MacBookAudioJack', -1, -0.17, audioJackGeo, audioRingGeo)

  // Right side ports (+X)
  addSidePort('MacBookHdmi', 1, -0.68, widePortGeo, wideCollarGeo)
  addSidePort('MacBookUsbCRight', 1, -0.46, portSlotGeo, portCollarGeo)
  addSidePort('MacBookSdxcSlot', 1, -0.22, sdSlotGeo)

  // Subtle side underside intake thermal vents along curved lower belly
  const intakeVentGeo = new RoundedBoxGeometry(0.006, 0.012, 0.62, 1, 0.004)
  for (const side of [-1, 1] as const) {
    const vent = new THREE.Mesh(intakeVentGeo, darkCavityMat)
    vent.name = side < 0 ? 'MacBookThermalVentLeft' : 'MacBookThermalVentRight'
    vent.position.set(side * (BASE_WIDTH * 0.5 - 0.018), BASE_BOTTOM_Y + 0.014, 0.25)
    baseGroup.add(vent)
  }

  // 4 Stepped Low-Profile Machined Feet Rings
  const footGeo = new THREE.CylinderGeometry(0.118, 0.108, 0.014, radialSegs)
  const footCollarGeo = new THREE.CylinderGeometry(0.13, 0.124, 0.008, radialSegs)
  const footCoords: Array<[number, number]> = [
    [-1.24, -0.8],
    [1.24, -0.8],
    [-1.24, 0.8],
    [1.24, 0.8],
  ]
  for (let i = 0; i < footCoords.length; i++) {
    const [fx, fz] = footCoords[i]
    const collar = new THREE.Mesh(footCollarGeo, chamferMetal)
    collar.name = `MacBookFootCollar${i + 1}`
    collar.position.set(fx, BASE_BOTTOM_Y - 0.002, fz)
    baseGroup.add(collar)

    const foot = new THREE.Mesh(footGeo, darkCavityMat)
    foot.name = `MacBookFoot${i + 1}`
    foot.position.set(fx, BASE_BOTTOM_Y - 0.006, fz)
    baseGroup.add(foot)
  }

  // --- Wafer-Thin Liquid Retina XDR Display Lid Assembly ---
  const lidPivot = new THREE.Group()
  lidPivot.name = 'MacBookLidPivot'
  lidPivot.position.set(0, BASE_TOP_Y, -BASE_DEPTH * 0.5 + HINGE_OFFSET)
  root.add(lidPivot)

  // Asymmetric lid shell: razor-thin 0.004 front lip + smoothly contoured 0.016 back shell
  const lidShellGeo = createAsymmetricRoundedSlabGeometry(
    LID_WIDTH,
    LID_HEIGHT,
    LID_THICKNESS,
    0.108,
    0.004,
    0.016,
    cornerSegs,
    1,
    lowPower ? 2 : 4
  )
  const lidShell = new THREE.Mesh(lidShellGeo, anodizedAluminum)
  lidShell.name = 'MacBookLidShell'
  lidShell.position.set(0, LID_CENTER_Y, -LID_THICKNESS * 0.5)
  lidShell.castShadow = !lowPower
  lidShell.receiveShadow = !lowPower
  lidPivot.add(lidShell)

  // Polished flush specular medallion emblem on rear (-Z) of aluminum lid
  const rearEmblemGroup = new THREE.Group()
  rearEmblemGroup.name = 'MacBookRearEmblem'
  rearEmblemGroup.position.set(0, LID_CENTER_Y + 0.02, -LID_THICKNESS - 0.0007)
  rearEmblemGroup.rotation.y = Math.PI
  const emblemDiscGeo = new THREE.CircleGeometry(0.145, radialSegs)
  const emblemDisc = new THREE.Mesh(emblemDiscGeo, mirrorChromeMat)
  rearEmblemGroup.add(emblemDisc)
  const emblemLeafGeo = new THREE.CircleGeometry(0.044, Math.max(8, Math.floor(radialSegs / 2)))
  emblemLeafGeo.scale(0.62, 1.25, 1)
  const emblemLeaf = new THREE.Mesh(emblemLeafGeo, mirrorChromeMat)
  emblemLeaf.position.set(0.028, 0.178, 0.0002)
  emblemLeaf.rotation.z = -0.45
  rearEmblemGroup.add(emblemLeaf)
  lidPivot.add(rearEmblemGroup)

  // Structural hinge link bridging lid bottom into hinge clutch barrel
  const lidHingeBridgeGeo = new RoundedBoxGeometry(2.32, 0.036, 0.026, 1, 0.007)
  const lidHingeBridge = new THREE.Mesh(lidHingeBridgeGeo, darkCavityMat)
  lidHingeBridge.name = 'MacBookLidHingeBridge'
  lidHingeBridge.position.set(0, 0.02, -LID_THICKNESS * 0.5)
  lidPivot.add(lidHingeBridge)

  // Ultra-thin rubber display gasket lip framing laminated black glass
  const gasketGeo = createRoundedRectPlaneGeometry(
    LID_WIDTH - 0.018,
    LID_HEIGHT - 0.018,
    0.098,
    cornerSegs
  )
  const gasketMesh = new THREE.Mesh(gasketGeo, darkCavityMat)
  gasketMesh.name = 'MacBookDisplayGasket'
  gasketMesh.position.set(0, LID_CENTER_Y, 0.0006)
  lidPivot.add(gasketMesh)

  // Edge-to-edge pitch-black laminated display glass bezel + bottom chin bar
  const bezelGlassGeo = createRoundedRectPlaneGeometry(
    LID_WIDTH - 0.032,
    LID_HEIGHT - 0.032,
    0.09,
    cornerSegs
  )
  const bezelGlass = new THREE.Mesh(bezelGlassGeo, obsidianDisplayGlass)
  bezelGlass.name = 'MacBookDisplayBezelGlass'
  bezelGlass.position.set(0, LID_CENTER_Y, 0.0016)
  lidPivot.add(bezelGlass)

  // Active 16:10 Liquid Retina XDR display surface (top-rounded / bottom-crisp in shader)
  const screenGeo = new THREE.PlaneGeometry(SCREEN_WIDTH, SCREEN_HEIGHT, 1, 1)
  const screenMesh = new THREE.Mesh(screenGeo, screenMaterial)
  screenMesh.name = 'MacBookScreen'
  screenMesh.position.set(0, SCREEN_CENTER_Y, 0.004)
  lidPivot.add(screenMesh)

  // Iconic MacBook Pro Display Camera Notch centered flush at top edge of active display
  const NOTCH_W = 0.34
  const NOTCH_H = 0.056
  const notchGroup = new THREE.Group()
  notchGroup.name = 'MacBookCameraNotch'
  notchGroup.position.set(0, SCREEN_TOP_Y - NOTCH_H * 0.5 + 0.003, 0.0054)
  lidPivot.add(notchGroup)

  const notchHousingGeo = createBottomRoundedTabGeometry(
    NOTCH_W,
    NOTCH_H,
    0.018,
    lowPower ? 3 : 6
  )
  const notchHousing = new THREE.Mesh(notchHousingGeo, obsidianDisplayGlass)
  notchHousing.name = 'MacBookCameraNotchHousing'
  notchGroup.add(notchHousing)

  // Subtle FaceTime HD 1080p sapphire camera optic & True Tone sensor inside notch
  const webcamRingGeo = new THREE.CircleGeometry(0.016, radialSegs)
  const webcamRing = new THREE.Mesh(webcamRingGeo, darkCavityMat)
  webcamRing.name = 'MacBookWebcamRing'
  webcamRing.position.set(0, -0.003, 0.0005)
  notchGroup.add(webcamRing)

  const webcamLensGeo = new THREE.CircleGeometry(0.011, radialSegs)
  const webcamLens = new THREE.Mesh(webcamLensGeo, cameraLensGlass)
  webcamLens.name = 'MacBookWebcamLens'
  webcamLens.position.set(0, -0.003, 0.0009)
  notchGroup.add(webcamLens)

  const ambientSensorGeo = new THREE.CircleGeometry(
    0.005,
    Math.max(8, Math.floor(radialSegs / 2))
  )
  const ambientSensor = new THREE.Mesh(ambientSensorGeo, darkCavityMat)
  ambientSensor.name = 'MacBookAmbientSensor'
  ambientSensor.position.set(0.044, -0.003, 0.0007)
  notchGroup.add(ambientSensor)

  const setLidOpenRatio = (ratio: number): void => {
    const clamped = clampUnit(ratio)
    lidPivot.rotation.x = THREE.MathUtils.lerp(
      MACBOOK_CLOSED_ANGLE,
      MACBOOK_OPEN_ANGLE,
      clamped
    )
  }

  // Default to ergonomic open pose so static renders showcase the screen cleanly
  setLidOpenRatio(1)

  const dispose = (): void => {
    disposeObject3DResources(root, new Set([screenMaterial]))
  }

  return {
    root,
    lidPivot,
    screenMesh,
    screenAspect: MACBOOK_SCREEN_ASPECT,
    setLidOpenRatio,
    dispose,
  }
}

/**
 * Constructs a flagship landscape Grade-5 Titanium iPhone Pro procedural rig
 * centered at the origin, facing +Z, with continuous-curvature rounded OLED
 * display, slim dual-optic Dynamic Island, chamfered side buttons, USB-C +
 * symmetrical speaker holes, and stepped tri-lens sapphire rear camera plateau.
 */
export function createIPhoneProRig(
  screenMaterial: THREE.Material,
  lowPower = false
): IPhoneRig {
  const cornerSegs = lowPower ? 5 : 14
  const bevelSegs = lowPower ? 2 : 4
  const buttonSegs = lowPower ? 1 : 2
  const radialSegs = lowPower ? 14 : 28

  // Landscape dimensions (centered at origin, screen facing +Z)
  const PHONE_WIDTH = 2.24
  const PHONE_HEIGHT = 1.06
  const PHONE_THICKNESS = 0.092
  const OUTER_CORNER_RADIUS = 0.172
  const EDGE_BEVEL_RADIUS = 0.017

  // Razor-thin symmetric 19.5:9 OLED display borders with concentric Apple curvature
  const SCREEN_HEIGHT = 0.992
  const SCREEN_WIDTH = SCREEN_HEIGHT * IPHONE_SCREEN_ASPECT // 2.1493
  const SCREEN_CORNER_RADIUS = 0.136

  // --- Materials (True Jet-Black Titanium + Anti-Reflective Ceramic Shield + Sapphire Optics) ---
  const darkTitanium = new THREE.MeshPhysicalMaterial({
    color: '#020204',
    metalness: 0.62,
    roughness: 0.36,
    clearcoat: 0.04,
    clearcoatRoughness: 0.34,
    envMapIntensity: 0.26,
  })

  const titaniumChamfer = new THREE.MeshPhysicalMaterial({
    color: '#0e1015',
    metalness: 0.86,
    roughness: 0.22,
    clearcoat: 0.12,
    clearcoatRoughness: 0.22,
    envMapIntensity: 0.56,
  })

  // Anti-reflective pitch-black Ceramic Shield display glass bezel
  const obsidianGlass = new THREE.MeshPhysicalMaterial({
    color: '#010102',
    metalness: 0.02,
    roughness: 0.26,
    clearcoat: 0.1,
    clearcoatRoughness: 0.3,
    reflectivity: 0.28,
    envMapIntensity: 0.16,
  })

  const dynamicIslandMat = new THREE.MeshPhysicalMaterial({
    color: '#010102',
    metalness: 0.02,
    roughness: 0.26,
    clearcoat: 0.1,
    clearcoatRoughness: 0.28,
    envMapIntensity: 0.16,
  })

  const frostedBackGlass = new THREE.MeshPhysicalMaterial({
    color: '#050608',
    metalness: 0.28,
    roughness: 0.46,
    clearcoat: 0.08,
    clearcoatRoughness: 0.42,
    envMapIntensity: 0.38,
  })

  const cameraPlateauGlass = new THREE.MeshPhysicalMaterial({
    color: '#030406',
    metalness: 0.36,
    roughness: 0.22,
    clearcoat: 0.35,
    clearcoatRoughness: 0.16,
    envMapIntensity: 0.55,
  })

  const darkCavityMat = new THREE.MeshStandardMaterial({
    color: '#050608',
    metalness: 0.2,
    roughness: 0.78,
    envMapIntensity: 0.3,
  })

  const sapphireLensMat = new THREE.MeshPhysicalMaterial({
    color: '#09192c',
    metalness: 0.24,
    roughness: 0.03,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    reflectivity: 1.0,
    envMapIntensity: 2.15,
  })

  const lensPupilMat = new THREE.MeshPhysicalMaterial({
    color: '#03060b',
    metalness: 0.15,
    roughness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 1.6,
  })

  const flashCeramicMat = new THREE.MeshPhysicalMaterial({
    color: '#cfc9b8',
    metalness: 0.1,
    roughness: 0.24,
    clearcoat: 0.8,
    clearcoatRoughness: 0.14,
    envMapIntensity: 1.2,
  })

  const root = new THREE.Group()
  root.name = 'IPhoneProRig'

  // --- Brushed Grade-5 Titanium Contoured Outer Chassis ---
  const chassisGeo = createAsymmetricRoundedSlabGeometry(
    PHONE_WIDTH,
    PHONE_HEIGHT,
    PHONE_THICKNESS,
    OUTER_CORNER_RADIUS,
    EDGE_BEVEL_RADIUS,
    EDGE_BEVEL_RADIUS,
    cornerSegs,
    bevelSegs,
    bevelSegs
  )
  const chassisMesh = new THREE.Mesh(chassisGeo, darkTitanium)
  chassisMesh.name = 'IPhoneTitaniumChassis'
  chassisMesh.castShadow = !lowPower
  chassisMesh.receiveShadow = !lowPower
  root.add(chassisMesh)

  // Precision metallic chamfered inner rim accent framing front Ceramic Shield edge
  const frontRimGeo = createRoundedRectPlaneGeometry(
    PHONE_WIDTH - 0.02,
    PHONE_HEIGHT - 0.02,
    OUTER_CORNER_RADIUS - 0.01,
    cornerSegs
  )
  const frontRimMesh = new THREE.Mesh(frontRimGeo, titaniumChamfer)
  frontRimMesh.name = 'IPhoneFrontChamferRim'
  frontRimMesh.position.set(0, 0, PHONE_THICKNESS * 0.5 + 0.0003)
  root.add(frontRimMesh)

  // Pitch-black anti-reflective Ceramic Shield display bezel
  const frontBezelGeo = createRoundedRectPlaneGeometry(
    PHONE_WIDTH - 0.036,
    PHONE_HEIGHT - 0.036,
    OUTER_CORNER_RADIUS - 0.018,
    cornerSegs
  )
  const frontBezelMesh = new THREE.Mesh(frontBezelGeo, obsidianGlass)
  frontBezelMesh.name = 'IPhoneFrontObsidianBezel'
  frontBezelMesh.position.set(0, 0, PHONE_THICKNESS * 0.5 + 0.0014)
  root.add(frontBezelMesh)

  // Active 19.5:9 OLED display surface (concentric rounded corners, clean [0,1] UVs)
  const screenGeo = createRoundedRectPlaneGeometry(
    SCREEN_WIDTH,
    SCREEN_HEIGHT,
    SCREEN_CORNER_RADIUS,
    cornerSegs
  )
  const screenMesh = new THREE.Mesh(screenGeo, screenMaterial)
  screenMesh.name = 'IPhoneScreen'
  screenMesh.position.set(0, 0, PHONE_THICKNESS * 0.5 + 0.004)
  root.add(screenMesh)

  // Refined slim capsule Dynamic Island (landscape orientation with top edge at -X)
  const DYNAMIC_ISLAND_X = -SCREEN_WIDTH * 0.5 + 0.095
  const dynamicIslandGeo = createRoundedRectPlaneGeometry(
    0.058,
    0.226,
    0.029,
    lowPower ? 4 : 8
  )
  const dynamicIslandMesh = new THREE.Mesh(dynamicIslandGeo, dynamicIslandMat)
  dynamicIslandMesh.name = 'IPhoneDynamicIsland'
  dynamicIslandMesh.position.set(DYNAMIC_ISLAND_X, 0, PHONE_THICKNESS * 0.5 + 0.0062)
  root.add(dynamicIslandMesh)

  // Dual recessed optics inside Dynamic Island: FaceTime sapphire lens + TrueDepth IR sensor
  const frontCamRingGeo = new THREE.CircleGeometry(
    0.017,
    Math.max(10, Math.floor(radialSegs / 2))
  )
  const frontCamRing = new THREE.Mesh(frontCamRingGeo, darkCavityMat)
  frontCamRing.name = 'IPhoneFrontCameraRing'
  frontCamRing.position.set(DYNAMIC_ISLAND_X, 0.062, PHONE_THICKNESS * 0.5 + 0.0068)
  root.add(frontCamRing)

  const frontCamLensGeo = new THREE.CircleGeometry(
    0.0125,
    Math.max(10, Math.floor(radialSegs / 2))
  )
  const frontCamLens = new THREE.Mesh(frontCamLensGeo, sapphireLensMat)
  frontCamLens.name = 'IPhoneFrontCameraLens'
  frontCamLens.position.set(DYNAMIC_ISLAND_X, 0.062, PHONE_THICKNESS * 0.5 + 0.0073)
  root.add(frontCamLens)

  const trueDepthGeo = new THREE.CircleGeometry(
    0.011,
    Math.max(10, Math.floor(radialSegs / 2))
  )
  const trueDepthSensor = new THREE.Mesh(trueDepthGeo, darkCavityMat)
  trueDepthSensor.name = 'IPhoneTrueDepthSensor'
  trueDepthSensor.position.set(DYNAMIC_ISLAND_X, -0.052, PHONE_THICKNESS * 0.5 + 0.0068)
  root.add(trueDepthSensor)

  // Micro earpiece speaker slit along left bezel edge
  const earpieceGeo = new THREE.PlaneGeometry(0.01, 0.145)
  const earpieceMesh = new THREE.Mesh(earpieceGeo, darkCavityMat)
  earpieceMesh.name = 'IPhoneEarpieceSlit'
  earpieceMesh.position.set(-PHONE_WIDTH * 0.5 + 0.028, 0, PHONE_THICKNESS * 0.5 + 0.0024)
  root.add(earpieceMesh)

  // --- Physical Chamfered Titanium Side Buttons (top & bottom landscape edges) ---
  const addEdgeButton = (
    name: string,
    x: number,
    yEdgeSign: 1 | -1,
    length: number,
    protrusion: number,
    material: THREE.Material
  ): void => {
    const geo = new RoundedBoxGeometry(length, protrusion, 0.03, buttonSegs, 0.006)
    const btn = new THREE.Mesh(geo, material)
    btn.name = name
    btn.position.set(
      x,
      yEdgeSign * (PHONE_HEIGHT * 0.5 + protrusion * 0.5 - 0.004),
      0
    )
    root.add(btn)
  }

  // Top landscape edge (+Y): Action Button, Volume Up, Volume Down
  addEdgeButton('IPhoneActionButton', -0.62, 1, 0.102, 0.015, titaniumChamfer)
  addEdgeButton('IPhoneVolumeUpButton', -0.4, 1, 0.172, 0.015, titaniumChamfer)
  addEdgeButton('IPhoneVolumeDownButton', -0.18, 1, 0.172, 0.015, titaniumChamfer)

  // Bottom landscape edge (-Y): Power/Side Button & flush Sapphire Camera Control
  addEdgeButton('IPhoneSidePowerButton', -0.26, -1, 0.236, 0.015, titaniumChamfer)
  addEdgeButton('IPhoneCameraControlCollar', 0.46, -1, 0.188, 0.006, titaniumChamfer)
  addEdgeButton('IPhoneCameraControl', 0.46, -1, 0.174, 0.008, obsidianGlass)

  // Right landscape edge (+X, bottom of phone): Titanium USB-C port + symmetrical speaker holes
  const usbCollarGeo = new RoundedBoxGeometry(0.005, 0.104, 0.034, 1, 0.01)
  const usbCollar = new THREE.Mesh(usbCollarGeo, titaniumChamfer)
  usbCollar.name = 'IPhoneUsbCCollar'
  usbCollar.position.set(PHONE_WIDTH * 0.5 - 0.0005, 0, 0)
  root.add(usbCollar)

  const usbSlotGeo = new RoundedBoxGeometry(0.006, 0.09, 0.024, 1, 0.008)
  const usbSlot = new THREE.Mesh(usbSlotGeo, darkCavityMat)
  usbSlot.name = 'IPhoneUsbCSlot'
  usbSlot.position.set(PHONE_WIDTH * 0.5 + 0.0005, 0, 0)
  root.add(usbSlot)

  const usbTongueGeo = new THREE.BoxGeometry(0.004, 0.068, 0.007)
  const usbTongue = new THREE.Mesh(usbTongueGeo, titaniumChamfer)
  usbTongue.name = 'IPhoneUsbCTongue'
  usbTongue.position.set(PHONE_WIDTH * 0.5 + 0.0018, 0, 0)
  root.add(usbTongue)

  // Symmetrical precision speaker & mic perforations flanking USB-C on +X rail
  const railHoleGeo = new THREE.CircleGeometry(0.0075, 8)
  railHoleGeo.rotateY(Math.PI * 0.5)
  const speakerHoleOffsets = [-0.24, -0.205, -0.17, -0.135, 0.135, 0.17, 0.205, 0.24]
  for (let i = 0; i < speakerHoleOffsets.length; i++) {
    const hole = new THREE.Mesh(railHoleGeo, darkCavityMat)
    hole.name = `IPhoneSpeakerHole_${i + 1}`
    hole.position.set(PHONE_WIDTH * 0.5 + 0.0006, speakerHoleOffsets[i], 0)
    root.add(hole)
  }

  // Subtle matte antenna break lines along top/bottom rails
  const antennaBandGeo = new THREE.BoxGeometry(0.012, 0.003, 0.054)
  for (const xPos of [-0.88, 0.88] as const) {
    for (const ySign of [-1, 1] as const) {
      const band = new THREE.Mesh(antennaBandGeo, darkCavityMat)
      band.name = `IPhoneAntennaBand_${xPos > 0 ? 'R' : 'L'}_${ySign > 0 ? 'T' : 'B'}`
      band.position.set(xPos, ySign * (PHONE_HEIGHT * 0.5 - 0.0004), 0)
      root.add(band)
    }
  }

  // --- Rear Frosted Back Panel & Stepped Tri-Lens Pro Camera Plateau (-Z) ---
  const backPanelGeo = createRoundedRectPlaneGeometry(
    PHONE_WIDTH - 0.044,
    PHONE_HEIGHT - 0.044,
    OUTER_CORNER_RADIUS - 0.022,
    cornerSegs
  )
  const backPanel = new THREE.Mesh(backPanelGeo, frostedBackGlass)
  backPanel.name = 'IPhoneFrostedBackGlass'
  backPanel.rotation.y = Math.PI
  backPanel.position.set(0, 0, -PHONE_THICKNESS * 0.5 - 0.0008)
  root.add(backPanel)

  const PLATEAU_X = -0.78
  const PLATEAU_Y = 0.21
  const PLATEAU_SIZE = 0.48
  const PLATEAU_DEPTH = 0.028
  const PLATEAU_CENTER_Z = -PHONE_THICKNESS * 0.5 - PLATEAU_DEPTH * 0.5 + 0.002

  const cameraGroup = new THREE.Group()
  cameraGroup.name = 'IPhoneCameraPlateau'
  cameraGroup.position.set(PLATEAU_X, PLATEAU_Y, 0)
  root.add(cameraGroup)

  const plateauGeo = createAsymmetricRoundedSlabGeometry(
    PLATEAU_SIZE,
    PLATEAU_SIZE,
    PLATEAU_DEPTH,
    0.108,
    0.006,
    0.008,
    cornerSegs,
    1,
    Math.max(1, Math.floor(bevelSegs * 0.75))
  )
  const plateauMesh = new THREE.Mesh(plateauGeo, cameraPlateauGlass)
  plateauMesh.name = 'IPhoneCameraIsland'
  plateauMesh.position.set(0, 0, PLATEAU_CENTER_Z)
  cameraGroup.add(plateauMesh)

  // Shared geometries for the 3 Pro stepped metallic-ringed sapphire lenses
  const LENS_RING_HEIGHT = 0.024
  const LENS_RING_Z =
    PLATEAU_CENTER_Z - PLATEAU_DEPTH * 0.5 - LENS_RING_HEIGHT * 0.5 + 0.004
  const LENS_TIP_Z = LENS_RING_Z - LENS_RING_HEIGHT * 0.5

  const outerRingGeo = new THREE.CylinderGeometry(
    0.102,
    0.092,
    LENS_RING_HEIGHT,
    radialSegs
  )
  outerRingGeo.rotateX(Math.PI * 0.5)

  const innerBarrelDiscGeo = new THREE.CircleGeometry(0.082, radialSegs)
  const sapphireGlassGeo = new THREE.CircleGeometry(0.074, radialSegs)
  const pupilGeo = new THREE.CircleGeometry(
    0.032,
    Math.max(10, Math.floor(radialSegs / 2))
  )

  const lensOffsets: Array<[string, number, number]> = [
    ['Main', -0.108, 0.108],
    ['UltraWide', -0.108, -0.108],
    ['Telephoto', 0.108, 0.0],
  ]

  for (const [label, lx, ly] of lensOffsets) {
    const ring = new THREE.Mesh(outerRingGeo, titaniumChamfer)
    ring.name = `IPhoneLensRing_${label}`
    ring.position.set(lx, ly, LENS_RING_Z)
    cameraGroup.add(ring)

    const barrel = new THREE.Mesh(innerBarrelDiscGeo, darkCavityMat)
    barrel.name = `IPhoneLensBarrel_${label}`
    barrel.rotation.y = Math.PI
    barrel.position.set(lx, ly, LENS_TIP_Z - 0.0006)
    cameraGroup.add(barrel)

    const glass = new THREE.Mesh(sapphireGlassGeo, sapphireLensMat)
    glass.name = `IPhoneLensSapphire_${label}`
    glass.rotation.y = Math.PI
    glass.position.set(lx, ly, LENS_TIP_Z - 0.0014)
    cameraGroup.add(glass)

    const pupil = new THREE.Mesh(pupilGeo, lensPupilMat)
    pupil.name = `IPhoneLensPupil_${label}`
    pupil.rotation.y = Math.PI
    pupil.position.set(lx, ly, LENS_TIP_Z - 0.0022)
    cameraGroup.add(pupil)
  }

  // True Tone Flash, LiDAR Scanner & Rear Microphone on plateau surface
  const plateauBackZ = PLATEAU_CENTER_Z - PLATEAU_DEPTH * 0.5 - 0.001

  const flashGeo = new THREE.CircleGeometry(
    0.034,
    Math.max(10, Math.floor(radialSegs / 2))
  )
  const flashMesh = new THREE.Mesh(flashGeo, flashCeramicMat)
  flashMesh.name = 'IPhoneTrueToneFlash'
  flashMesh.rotation.y = Math.PI
  flashMesh.position.set(0.108, 0.138, plateauBackZ)
  cameraGroup.add(flashMesh)

  const lidarGeo = new THREE.CircleGeometry(
    0.036,
    Math.max(10, Math.floor(radialSegs / 2))
  )
  const lidarMesh = new THREE.Mesh(lidarGeo, obsidianGlass)
  lidarMesh.name = 'IPhoneLidarScanner'
  lidarMesh.rotation.y = Math.PI
  lidarMesh.position.set(0.108, -0.138, plateauBackZ)
  cameraGroup.add(lidarMesh)

  const rearMicGeo = new THREE.CircleGeometry(0.011, 8)
  const rearMicMesh = new THREE.Mesh(rearMicGeo, darkCavityMat)
  rearMicMesh.name = 'IPhoneRearMic'
  rearMicMesh.rotation.y = Math.PI
  rearMicMesh.position.set(0.165, -0.074, plateauBackZ)
  cameraGroup.add(rearMicMesh)

  const dispose = (): void => {
    disposeObject3DResources(root, new Set([screenMaterial]))
  }

  return {
    root,
    screenMesh,
    screenAspect: IPHONE_SCREEN_ASPECT,
    dispose,
  }
}
