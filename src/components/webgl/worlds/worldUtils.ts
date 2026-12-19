import * as THREE from 'three'
import { ProjectId } from '../../../types/portfolio'

export interface ProjectWorldUpdateContext {
  dt: number
  elapsed: number
  reveal: number
  chapterProgress: number
  headerStage: number
  wingOffset: number
  isMobile: boolean
  mouseX: number
  mouseY: number
  lowPower: boolean
  reducedMotion: boolean
}

export interface ProjectWorldInstance {
  id: ProjectId
  root: THREE.Group
  setActive: (active: boolean) => void
  update: (ctx: ProjectWorldUpdateContext) => void
  dispose: () => void
}

export const GLSL_NOISE = /* glsl */ `
float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float hash31(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}

float noise2D(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm2D(vec2 p) {
  float value = 0.0;
  float amp = 0.5;
  mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
  for (int i = 0; i < 4; i++) {
    value += amp * noise2D(p);
    p = rot * p * 2.02;
    amp *= 0.5;
  }
  return value;
}
`

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

export function easeOutCubic(t: number): number {
  const x = clamp(t, 0, 1)
  return 1 - Math.pow(1 - x, 3)
}

export function createSeededRandom(initialSeed: number): () => number {
  let seed = initialSeed % 2147483647
  if (seed <= 0) seed += 2147483646
  return () => {
    seed = (seed * 16807) % 2147483647
    return (seed - 1) / 2147483646
  }
}

export function disposeObject3D(root: THREE.Object3D | null): void {
  if (!root) return
  const geometries = new Set<THREE.BufferGeometry>()
  const materials = new Set<THREE.Material>()
  const textures = new Set<THREE.Texture>()

  root.traverse((obj) => {
    const meshLike = obj as THREE.Mesh
    if (meshLike.geometry) geometries.add(meshLike.geometry)
    if (meshLike.material) {
      const list = Array.isArray(meshLike.material)
        ? meshLike.material
        : [meshLike.material]
      for (const mat of list) {
        if (!mat) continue
        materials.add(mat)
        const record = mat as unknown as Record<string, unknown>
        for (const key of Object.keys(record)) {
          const val = record[key]
          if (val && (val as THREE.Texture).isTexture) {
            textures.add(val as THREE.Texture)
          }
        }
        const shaderMat = mat as THREE.ShaderMaterial
        if (shaderMat.uniforms) {
          for (const key of Object.keys(shaderMat.uniforms)) {
            const u = shaderMat.uniforms[key]
            if (u?.value && (u.value as THREE.Texture).isTexture) {
              textures.add(u.value as THREE.Texture)
            }
          }
        }
      }
    }
  })

  for (const tex of textures) tex.dispose()
  for (const mat of materials) mat.dispose()
  for (const geo of geometries) geo.dispose()
}

export interface BilateralWingOptions {
  leftY?: number
  rightY?: number
  baseScale?: number
  mobileScale?: number
  yawInward?: number
}

/**
 * Positions leftWing & rightWing along the outer margins of the viewport so the
 * central column remains 100% unobstructed, sliding in/out smoothly on transitions.
 */
export function applyBilateralWingPose(
  leftWing: THREE.Group,
  rightWing: THREE.Group,
  ctx: ProjectWorldUpdateContext,
  options: BilateralWingOptions = {}
): number {
  const rev = easeOutCubic(ctx.reveal)
  const slideOut = (1 - rev) * (ctx.isMobile ? 0.95 : 1.35)
  const pointerX = ctx.reducedMotion ? 0 : (ctx.mouseX - 0.5) * 0.16
  const pointerY = ctx.reducedMotion ? 0 : (ctx.mouseY - 0.5) * 0.14
  const scrollShift =
    (ctx.chapterProgress - 0.5) * (ctx.isMobile ? 0.24 : 0.42)

  const baseLeftY = options.leftY ?? 0.0
  const baseRightY = options.rightY ?? 0.0
  const staggerY = ctx.isMobile ? 0.35 : 0

  leftWing.position.x = -ctx.wingOffset - slideOut + pointerX
  leftWing.position.y = baseLeftY + staggerY + scrollShift - pointerY
  leftWing.position.z = 0

  rightWing.position.x = ctx.wingOffset + slideOut + pointerX
  rightWing.position.y = baseRightY - staggerY - scrollShift - pointerY
  rightWing.position.z = 0

  const yawInward = options.yawInward ?? 0.28
  const sway = ctx.reducedMotion ? 0 : Math.sin(ctx.elapsed * 0.32) * 0.07
  leftWing.rotation.y = yawInward + sway
  rightWing.rotation.y = -yawInward - sway

  const desktopScale = options.baseScale ?? 1.0
  const mobileScale = options.mobileScale ?? desktopScale * 0.54
  const finalScale =
    (ctx.isMobile ? mobileScale : desktopScale) * (0.86 + 0.14 * rev)
  leftWing.scale.setScalar(finalScale)
  rightWing.scale.setScalar(finalScale)

  return rev
}
