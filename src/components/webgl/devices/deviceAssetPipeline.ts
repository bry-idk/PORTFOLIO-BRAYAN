import * as THREE from 'three'
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js'
import { mediaUrl } from '../../../utils/mediaUrl'

export interface DeviceModelConfig {
  macbookGlb: string | null
  iphoneGlb: string | null
  dracoDecoderPath: string | null
}

/**
 * Optional drop-in GLB hardware configuration for the Crónicas de Palenque
 * 3D Apple devices showcase.
 *
 * When set to `null`, the showcase uses its procedural Space Black MacBook Pro
 * and Dark Titanium iPhone Pro rigs with zero network overhead.
 *
 * To swap in custom authored `.glb` hardware models:
 * 1. Place your models in `public/models/macbook.glb` and/or `public/models/iphone.glb`.
 * 2. Name the display plane meshes `Screen_MacBook` and `Screen_iPhone`
 *    (case-insensitive substring match; clean `[0..1]` UVs facing `+Z`).
 * 3. For the MacBook, parent the lid shell and `Screen_MacBook` under a hinge
 *    pivot node named `LidPivot` so scroll-driven lid articulation animates cleanly.
 * 4. Update `macbookGlb: '/models/macbook.glb'`, `iphoneGlb: '/models/iphone.glb'`,
 *    and (if Draco-compressed) set `dracoDecoderPath: '/draco/'`.
 */
export const DEVICE_MODEL_CONFIG: DeviceModelConfig = {
  macbookGlb: null,
  iphoneGlb: null,
  dracoDecoderPath: null,
}

export interface PalenqueBiomeAsset {
  id: string
  label: { en: string; es: string }
  src: string
}

export const PALENQUE_BIOME_ASSETS: PalenqueBiomeAsset[] = [
  {
    id: 'hero-hall',
    label: { en: 'Main Sanctuary', es: 'Salón Principal' },
    src: '/media/projects/palenque/hero-hall.webp',
  },
  {
    id: 'sunlit-canopy',
    label: { en: 'Sunlit Canopy', es: 'Bosque Dorado' },
    src: '/media/projects/palenque/forest-sunlit.webp',
  },
  {
    id: 'night-forest',
    label: { en: 'Night Forest', es: 'Bosque Nocturno' },
    src: '/media/projects/palenque/gallery-night-forest.webp',
  },
  {
    id: 'coastal-pier',
    label: { en: 'Coastal Pier', es: 'Muelle Costero' },
    src: '/media/projects/palenque/gallery-pier-sunset.webp',
  },
]

export interface DeviceScreenMaterialHandle {
  material: THREE.ShaderMaterial
  setPrimaryTexture: (tex: THREE.Texture, mediaAspect: number) => void
  setSecondaryTexture: (tex: THREE.Texture, mediaAspect: number) => void
  setMix: (mix: number) => void
  setTime: (elapsed: number) => void
  setGlare: (intensity: number) => void
  dispose: () => void
}

export interface ScreenMediaController {
  screenHandle: DeviceScreenMaterialHandle
  setActive: (active: boolean) => void
  setMode: (mode: 'video' | string) => void
  update: (dt: number, elapsed: number) => void
  dispose: () => void
}

export interface LoadedGlbDevice {
  root: THREE.Group
  lidPivot: THREE.Object3D | null
  screenMesh: THREE.Mesh | null
  dispose: () => void
}

const DEFAULT_MEDIA_ASPECT = 16 / 9
const DEFAULT_CORNER_RADIUS = 0.035
const MIX_DAMP_LAMBDA = 7.5
const DEFAULT_SCREEN_MESH_NAMES = ['screen_macbook', 'screen_iphone', 'screen']
const DEFAULT_LID_PIVOT_NAMES = ['lidpivot', 'lid_pivot', 'lid', 'hinge']

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function sanitizeAspect(aspect: number, fallback: number): number {
  return Number.isFinite(aspect) && aspect > 0.05 ? aspect : fallback
}

function isSrgbVideoTexture(tex: THREE.Texture): boolean {
  const maybeVideoTex = tex as THREE.Texture & { isVideoTexture?: boolean }
  return Boolean(maybeVideoTex.isVideoTexture) && tex.colorSpace === THREE.SRGBColorSpace
}

function getImageAspect(image: unknown, fallback = DEFAULT_MEDIA_ASPECT): number {
  if (!image || typeof image !== 'object') return fallback
  const img = image as {
    naturalWidth?: number
    naturalHeight?: number
    videoWidth?: number
    videoHeight?: number
    width?: number
    height?: number
  }
  const w = img.naturalWidth || img.videoWidth || img.width || 0
  const h = img.naturalHeight || img.videoHeight || img.height || 0
  if (w > 0 && h > 0 && Number.isFinite(w / h)) {
    return w / h
  }
  return fallback
}

function createFallbackScreenTexture(): THREE.DataTexture {
  const data = new Uint8Array([4, 5, 7, 255])
  const tex = new THREE.DataTexture(data, 1, 1, THREE.RGBAFormat)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.minFilter = THREE.LinearFilter
  tex.magFilter = THREE.LinearFilter
  tex.wrapS = THREE.ClampToEdgeWrapping
  tex.wrapT = THREE.ClampToEdgeWrapping
  tex.generateMipmaps = false
  tex.needsUpdate = true
  return tex
}

function canLoadDomImages(): boolean {
  return typeof document !== 'undefined' && typeof Image !== 'undefined'
}

function safePlayVideo(video: HTMLVideoElement): void {
  try {
    const maybePromise = video.play()
    if (maybePromise && typeof maybePromise.catch === 'function') {
      maybePromise.catch(() => {
        // Autoplay restrictions or interrupted play() requests are non-fatal
      })
    }
  } catch {
    // Safe no-op in jsdom / restricted environments
  }
}

function safePauseVideo(video: HTMLVideoElement): void {
  try {
    video.pause()
  } catch {
    // Safe no-op in jsdom / restricted environments
  }
}

function safeUnloadVideo(video: HTMLVideoElement): void {
  try {
    video.removeAttribute('src')
    video.src = ''
    video.load()
  } catch {
    // Safe no-op in jsdom / restricted environments
  }
}

const DEVICE_SCREEN_VERTEX_SHADER = /* glsl */ `
varying vec2 vUv;
varying vec3 vViewNormal;
varying vec3 vViewDir;

void main() {
  vUv = uv;
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  vViewNormal = normalize(normalMatrix * normal);
  vViewDir = normalize(-mvPosition.xyz);
  gl_Position = projectionMatrix * mvPosition;
}
`

const DEVICE_SCREEN_FRAGMENT_SHADER = /* glsl */ `
uniform sampler2D uPrimaryMap;
uniform sampler2D uSecondaryMap;
uniform float uScreenAspect;
uniform float uPrimaryAspect;
uniform float uSecondaryAspect;
uniform float uPrimaryDecodeSRGB;
uniform float uSecondaryDecodeSRGB;
uniform float uMix;
uniform float uCornerRadius;
uniform float uBottomCornerRadius;
uniform float uTime;
uniform float uGlare;

varying vec2 vUv;
varying vec3 vViewNormal;
varying vec3 vViewDir;

vec3 srgbToLinear(vec3 c) {
  vec3 safeC = max(c, vec3(0.0));
  vec3 high = pow(safeC * 0.9478672986 + vec3(0.0521327014), vec3(2.4));
  vec3 low = safeC * 0.0773993808;
  return mix(high, low, vec3(lessThanEqual(safeC, vec3(0.04045))));
}

vec2 coverUv(vec2 uv, float screenAspect, float mediaAspect) {
  float safeScreen = max(screenAspect, 0.001);
  float safeMedia = max(mediaAspect, 0.001);
  vec2 centered = uv - 0.5;
  if (safeMedia > safeScreen) {
    centered.x *= safeScreen / safeMedia;
  } else {
    centered.y *= safeMedia / safeScreen;
  }
  return clamp(centered + 0.5, vec2(0.0005), vec2(0.9995));
}

float sdRoundedBox(vec2 p, vec2 halfSize, float radius) {
  vec2 q = abs(p) - halfSize + vec2(radius);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - radius;
}

void main() {
  float safeScreenAspect = max(uScreenAspect, 0.05);

  vec2 uvPrimary = coverUv(vUv, safeScreenAspect, uPrimaryAspect);
  vec2 uvSecondary = coverUv(vUv, safeScreenAspect, uSecondaryAspect);

  vec3 primaryCol = texture2D(uPrimaryMap, uvPrimary).rgb;
  if (uPrimaryDecodeSRGB > 0.5) {
    primaryCol = srgbToLinear(primaryCol);
  }

  vec3 secondaryCol = texture2D(uSecondaryMap, uvSecondary).rgb;
  if (uSecondaryDecodeSRGB > 0.5) {
    secondaryCol = srgbToLinear(secondaryCol);
  }

  float blend = smoothstep(0.0, 1.0, clamp(uMix, 0.0, 1.0));
  vec3 mediaCol = mix(primaryCol, secondaryCol, blend);

  // Aspect-corrected rounded-corner display mask (supports asymmetric top/bottom radii for MacBook)
  vec2 halfSize = vec2(safeScreenAspect * 0.5, 0.5);
  float maxRadius = min(halfSize.x, halfSize.y) * 0.98;
  float radius = clamp(uCornerRadius, 0.0, maxRadius);
  float bottomRadius = clamp(uBottomCornerRadius, 0.0, maxRadius);
  vec2 localPos = (vUv - 0.5) * vec2(safeScreenAspect, 1.0);
  float activeRadius = localPos.y >= 0.0 ? radius : bottomRadius;
  float dist = sdRoundedBox(localPos, halfSize, activeRadius);
  float aa = max(fwidth(dist), 0.0015);
  float screenMask = 1.0 - smoothstep(-aa, aa, dist);

  // Subtle hair-thin inner lamination feather at bezel + crisp self-luminous OLED punch
  float innerRim = 1.0 - smoothstep(-0.009, 0.0, dist) * 0.14;
  mediaCol *= innerRim * 1.14;

  // Deep obsidian bezel (#040507 in linear space)
  vec3 bezelCol = vec3(0.001214, 0.001518, 0.002125);
  vec3 baseCol = mix(bezelCol, mediaCol, screenMask);

  // Anti-reflective Apple-grade glass Fresnel + drifting diagonal studio sheen
  vec3 N = normalize(vViewNormal);
  vec3 V = normalize(vViewDir);
  float ndotv = clamp(abs(dot(N, V)), 0.0, 1.0);
  float fresnel = pow(1.0 - ndotv, 3.4);

  float diagCoord = vUv.x * 0.72 + vUv.y * 0.48;
  float drift = 0.54 + 0.34 * sin(uTime * 0.22);
  float softBand = exp(-pow((diagCoord - drift) * 3.6, 2.0));
  float crispGlint = exp(-pow((diagCoord - (drift - 0.11)) * 13.5, 2.0));

  float glareAmt = max(uGlare, 0.0);
  vec3 sheenTint = mix(vec3(0.76, 0.85, 0.98), vec3(1.0, 0.93, 0.80), 0.32);
  float glassFactor = mix(0.32, 0.72, screenMask);

  vec3 fresnelSheen = sheenTint * (fresnel * 0.08 * glareAmt * glassFactor);
  vec3 diagonalSheen = sheenTint * ((softBand * 0.028 + crispGlint * 0.02) * (0.35 + 0.65 * (1.0 - ndotv)) * glareAmt * glassFactor);

  vec3 finalColor = baseCol + fresnelSheen + diagonalSheen;
  gl_FragColor = vec4(finalColor, 1.0);
  #include <colorspace_fragment>
}
`

export function createDeviceScreenMaterial(
  screenAspect: number,
  cornerRadius: number = DEFAULT_CORNER_RADIUS,
  bottomCornerRadius?: number
): DeviceScreenMaterialHandle {
  const safeScreenAspect = sanitizeAspect(screenAspect, DEFAULT_MEDIA_ASPECT)
  const safeCornerRadius = Number.isFinite(cornerRadius)
    ? Math.max(0, cornerRadius)
    : DEFAULT_CORNER_RADIUS
  const safeBottomCornerRadius =
    bottomCornerRadius !== undefined && Number.isFinite(bottomCornerRadius)
      ? Math.max(0, bottomCornerRadius)
      : safeCornerRadius

  const fallbackTexture = createFallbackScreenTexture()

  const uniforms: Record<string, THREE.IUniform<unknown>> = {
    uPrimaryMap: { value: fallbackTexture },
    uSecondaryMap: { value: fallbackTexture },
    uScreenAspect: { value: safeScreenAspect },
    uPrimaryAspect: { value: safeScreenAspect },
    uSecondaryAspect: { value: safeScreenAspect },
    uPrimaryDecodeSRGB: { value: 0.0 },
    uSecondaryDecodeSRGB: { value: 0.0 },
    uMix: { value: 0.0 },
    uCornerRadius: { value: safeCornerRadius },
    uBottomCornerRadius: { value: safeBottomCornerRadius },
    uTime: { value: 0.0 },
    uGlare: { value: 1.0 },
  }

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: DEVICE_SCREEN_VERTEX_SHADER,
    fragmentShader: DEVICE_SCREEN_FRAGMENT_SHADER,
    toneMapped: false,
    transparent: false,
    depthWrite: true,
    depthTest: true,
    side: THREE.FrontSide,
  })

  let disposed = false

  return {
    material,
    setPrimaryTexture(tex: THREE.Texture, mediaAspect: number) {
      if (disposed) return
      uniforms.uPrimaryMap.value = tex
      uniforms.uPrimaryAspect.value = sanitizeAspect(mediaAspect, safeScreenAspect)
      uniforms.uPrimaryDecodeSRGB.value = isSrgbVideoTexture(tex) ? 1.0 : 0.0
    },
    setSecondaryTexture(tex: THREE.Texture, mediaAspect: number) {
      if (disposed) return
      uniforms.uSecondaryMap.value = tex
      uniforms.uSecondaryAspect.value = sanitizeAspect(mediaAspect, safeScreenAspect)
      uniforms.uSecondaryDecodeSRGB.value = isSrgbVideoTexture(tex) ? 1.0 : 0.0
    },
    setMix(mix: number) {
      if (disposed) return
      uniforms.uMix.value = Number.isFinite(mix) ? clamp(mix, 0, 1) : 0
    },
    setTime(elapsed: number) {
      if (disposed) return
      uniforms.uTime.value = Number.isFinite(elapsed) ? elapsed : 0
    },
    setGlare(intensity: number) {
      if (disposed) return
      uniforms.uGlare.value = Number.isFinite(intensity) ? Math.max(0, intensity) : 0
    },
    dispose() {
      if (disposed) return
      disposed = true
      uniforms.uPrimaryMap.value = fallbackTexture
      uniforms.uSecondaryMap.value = fallbackTexture
      material.dispose()
      fallbackTexture.dispose()
    },
  }
}

interface CachedBiomeEntry {
  texture: THREE.Texture
  aspect: number
}

export function createScreenMediaController(options: {
  videoSrc: string
  posterSrc: string
  screenAspect: number
  cornerRadius?: number
  bottomCornerRadius?: number
  biomes?: PalenqueBiomeAsset[]
}): ScreenMediaController {
  const screenHandle = createDeviceScreenMaterial(
    options.screenAspect,
    options.cornerRadius,
    options.bottomCornerRadius
  )

  const biomeList = options.biomes ?? PALENQUE_BIOME_ASSETS
  const biomeById = new Map<string, PalenqueBiomeAsset>()
  for (const biome of biomeList) {
    biomeById.set(biome.id, biome)
  }

  const textureLoader = new THREE.TextureLoader()
  textureLoader.setCrossOrigin('anonymous')

  let disposed = false
  let isActive = false
  let currentMode: 'video' | string = 'video'
  let currentMix = 0
  let targetMix = 0

  let posterTexture: THREE.Texture | null = null
  let videoEl: HTMLVideoElement | null = null
  let videoTexture: THREE.VideoTexture | null = null
  const biomeCache = new Map<string, CachedBiomeEntry>()

  const configureStillTexture = (tex: THREE.Texture) => {
    tex.colorSpace = THREE.SRGBColorSpace
    tex.minFilter = THREE.LinearMipmapLinearFilter
    tex.magFilter = THREE.LinearFilter
    tex.wrapS = THREE.ClampToEdgeWrapping
    tex.wrapT = THREE.ClampToEdgeWrapping
    tex.generateMipmaps = true
  }

  // Immediately load poster image so screens render crisp Palenque art before video arrives
  if (options.posterSrc && canLoadDomImages()) {
    try {
      const resolvedPoster = mediaUrl(options.posterSrc)
      const loadedPoster = textureLoader.load(
        resolvedPoster,
        (tex) => {
          if (disposed) {
            tex.dispose()
            return
          }
          configureStillTexture(tex)
          tex.needsUpdate = true
          const aspect = getImageAspect(tex.image, DEFAULT_MEDIA_ASPECT)
          if (!videoTexture) {
            screenHandle.setPrimaryTexture(tex, aspect)
          }
        },
        undefined,
        () => {
          // Keep safe fallback texture if poster fails to load
        }
      )
      configureStillTexture(loadedPoster)
      posterTexture = loadedPoster
    } catch {
      // Safe no-op in non-DOM / SSR environments
    }
  }

  const syncVideoTextureFromElement = () => {
    if (disposed || !videoEl) return
    if (videoEl.readyState < 2) return

    const videoAspect =
      videoEl.videoWidth > 0 && videoEl.videoHeight > 0
        ? videoEl.videoWidth / videoEl.videoHeight
        : DEFAULT_MEDIA_ASPECT

    if (!videoTexture) {
      const tex = new THREE.VideoTexture(videoEl)
      tex.colorSpace = THREE.SRGBColorSpace
      tex.minFilter = THREE.LinearFilter
      tex.magFilter = THREE.LinearFilter
      tex.wrapS = THREE.ClampToEdgeWrapping
      tex.wrapT = THREE.ClampToEdgeWrapping
      tex.generateMipmaps = false
      videoTexture = tex
    }

    screenHandle.setPrimaryTexture(videoTexture, videoAspect)
  }

  const handleVideoReady = () => {
    syncVideoTextureFromElement()
  }

  const handleVideoMetadata = () => {
    if (disposed || !videoEl || !videoTexture) return
    if (videoEl.videoWidth > 0 && videoEl.videoHeight > 0) {
      screenHandle.setPrimaryTexture(
        videoTexture,
        videoEl.videoWidth / videoEl.videoHeight
      )
    }
  }

  const ensureVideoElement = () => {
    if (disposed || videoEl || !options.videoSrc || typeof document === 'undefined') {
      return
    }
    const video = document.createElement('video')
    video.muted = true
    video.defaultMuted = true
    video.loop = true
    video.playsInline = true
    video.setAttribute('playsinline', '')
    video.setAttribute('muted', '')
    video.preload = 'metadata'
    video.crossOrigin = 'anonymous'

    video.addEventListener('loadeddata', handleVideoReady)
    video.addEventListener('canplay', handleVideoReady)
    video.addEventListener('loadedmetadata', handleVideoMetadata)

    video.src = mediaUrl(options.videoSrc)
    videoEl = video

    if (video.readyState >= 2) {
      syncVideoTextureFromElement()
    }
  }

  const syncVideoPlayback = () => {
    if (disposed || !videoEl) return
    if (isActive && currentMode === 'video') {
      safePlayVideo(videoEl)
    } else {
      safePauseVideo(videoEl)
    }
  }

  const loadBiomeTexture = (biome: PalenqueBiomeAsset): CachedBiomeEntry | null => {
    const existing = biomeCache.get(biome.id)
    if (existing) return existing

    if (!canLoadDomImages()) {
      return null
    }

    try {
      const resolvedSrc = mediaUrl(biome.src)
      let loadedAspect = DEFAULT_MEDIA_ASPECT

      const loadedTex = textureLoader.load(
        resolvedSrc,
        (tex) => {
          if (disposed) {
            tex.dispose()
            return
          }
          configureStillTexture(tex)
          tex.needsUpdate = true
          loadedAspect = getImageAspect(tex.image, DEFAULT_MEDIA_ASPECT)
          const cached = biomeCache.get(biome.id)
          if (cached) {
            cached.aspect = loadedAspect
          }
          if (currentMode === biome.id) {
            screenHandle.setSecondaryTexture(tex, loadedAspect)
          }
        },
        undefined,
        () => {
          // Non-fatal biome texture load failure
        }
      )

      configureStillTexture(loadedTex)
      const entry: CachedBiomeEntry = {
        texture: loadedTex,
        aspect: loadedAspect,
      }
      biomeCache.set(biome.id, entry)
      return entry
    } catch {
      return null
    }
  }

  return {
    screenHandle,

    setActive(active: boolean) {
      if (disposed) return
      isActive = Boolean(active)
      if (isActive) {
        ensureVideoElement()
      }
      syncVideoPlayback()
    },

    setMode(mode: 'video' | string) {
      if (disposed) return

      if (mode === 'video') {
        currentMode = 'video'
        targetMix = 0
        if (isActive) {
          ensureVideoElement()
        }
        syncVideoPlayback()
        return
      }

      const biome = biomeById.get(mode)
      if (!biome) {
        return
      }

      currentMode = biome.id
      const entry = loadBiomeTexture(biome)
      if (entry) {
        screenHandle.setSecondaryTexture(entry.texture, entry.aspect)
      }
      targetMix = 1
      syncVideoPlayback()
    },

    update(dt: number, elapsed: number) {
      if (disposed) return
      const safeDt = Number.isFinite(dt) ? clamp(dt, 0, 0.1) : 0
      if (safeDt > 0 && currentMix !== targetMix) {
        const alpha = 1 - Math.exp(-MIX_DAMP_LAMBDA * safeDt)
        currentMix += (targetMix - currentMix) * alpha
        if (Math.abs(targetMix - currentMix) < 0.0005) {
          currentMix = targetMix
        }
      }
      screenHandle.setMix(currentMix)
      screenHandle.setTime(elapsed)
    },

    dispose() {
      if (disposed) return
      disposed = true
      isActive = false

      if (videoEl) {
        videoEl.removeEventListener('loadeddata', handleVideoReady)
        videoEl.removeEventListener('canplay', handleVideoReady)
        videoEl.removeEventListener('loadedmetadata', handleVideoMetadata)
        safePauseVideo(videoEl)
        safeUnloadVideo(videoEl)
        videoEl = null
      }

      if (videoTexture) {
        videoTexture.dispose()
        videoTexture = null
      }

      if (posterTexture) {
        posterTexture.dispose()
        posterTexture = null
      }

      for (const entry of biomeCache.values()) {
        entry.texture.dispose()
      }
      biomeCache.clear()

      screenHandle.dispose()
    },
  }
}

function disposeObjectResources(
  root: THREE.Object3D,
  skipMaterials?: Set<THREE.Material>,
  extraMaterials?: Iterable<THREE.Material>
): void {
  const geometries = new Set<THREE.BufferGeometry>()
  const materials = new Set<THREE.Material>()
  const textures = new Set<THREE.Texture>()

  const collectMaterial = (mat: THREE.Material | null | undefined) => {
    if (!mat || skipMaterials?.has(mat)) return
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

  root.traverse((obj) => {
    const meshLike = obj as THREE.Mesh
    if (meshLike.geometry && typeof meshLike.geometry.dispose === 'function') {
      geometries.add(meshLike.geometry)
    }
    if (meshLike.material) {
      const list = Array.isArray(meshLike.material)
        ? meshLike.material
        : [meshLike.material]
      for (const mat of list) {
        collectMaterial(mat)
      }
    }
  })

  if (extraMaterials) {
    for (const mat of extraMaterials) {
      collectMaterial(mat)
    }
  }

  for (const tex of textures) tex.dispose()
  for (const mat of materials) mat.dispose()
  for (const geo of geometries) geo.dispose()
}

export async function loadOptionalGlbDevice(
  url: string | null,
  options: {
    screenMaterial: THREE.Material
    targetWidth: number
    screenMeshNames?: string[]
    lidPivotNames?: string[]
    dracoDecoderPath?: string | null
    signal?: AbortSignal
  }
): Promise<LoadedGlbDevice | null> {
  if (!url || url.trim().length === 0) {
    return null
  }
  if (options.signal?.aborted) {
    return null
  }

  const loader = new GLTFLoader()
  let dracoLoader: DRACOLoader | null = null

  if (options.dracoDecoderPath) {
    dracoLoader = new DRACOLoader()
    dracoLoader.setDecoderPath(options.dracoDecoderPath)
    loader.setDRACOLoader(dracoLoader)
  }

  const resolvedUrl = mediaUrl(url)
  const skipMaterials = new Set<THREE.Material>([options.screenMaterial])

  let aborted = Boolean(options.signal?.aborted)
  if (aborted) {
    dracoLoader?.dispose()
    return null
  }

  const gltf = await new Promise<GLTF | null>((resolve) => {
    const onAbort = () => {
      aborted = true
      resolve(null)
    }

    options.signal?.addEventListener('abort', onAbort, { once: true })

    loader.load(
      resolvedUrl,
      (loaded) => {
        options.signal?.removeEventListener('abort', onAbort)
        if (aborted || options.signal?.aborted) {
          disposeObjectResources(loaded.scene, skipMaterials)
          dracoLoader?.dispose()
          resolve(null)
          return
        }
        resolve(loaded)
      },
      undefined,
      () => {
        options.signal?.removeEventListener('abort', onAbort)
        dracoLoader?.dispose()
        resolve(null)
      }
    )
  })

  if (!gltf || aborted || options.signal?.aborted) {
    if (gltf) {
      disposeObjectResources(gltf.scene, skipMaterials)
    }
    dracoLoader?.dispose()
    return null
  }

  const root = new THREE.Group()
  root.name = 'GlbDeviceRoot'

  const normalizeWrapper = new THREE.Group()
  normalizeWrapper.name = 'GlbDeviceNormalized'
  normalizeWrapper.add(gltf.scene)
  root.add(normalizeWrapper)

  // Normalize bounding box width to targetWidth centered at origin
  normalizeWrapper.updateMatrixWorld(true)
  const bounds = new THREE.Box3().setFromObject(gltf.scene)
  if (!bounds.isEmpty()) {
    const size = new THREE.Vector3()
    const center = new THREE.Vector3()
    bounds.getSize(size)
    bounds.getCenter(center)

    const safeTargetWidth =
      Number.isFinite(options.targetWidth) && options.targetWidth > 0
        ? options.targetWidth
        : 1
    const referenceSpan =
      size.x > 1e-4 ? size.x : Math.max(size.y, size.z, 1)
    const scaleFactor = safeTargetWidth / referenceSpan

    normalizeWrapper.scale.setScalar(scaleFactor)
    normalizeWrapper.position.set(
      -center.x * scaleFactor,
      -center.y * scaleFactor,
      -center.z * scaleFactor
    )
    normalizeWrapper.updateMatrixWorld(true)
  }

  const screenPatterns = (options.screenMeshNames ?? DEFAULT_SCREEN_MESH_NAMES)
    .map((pattern) => pattern.toLowerCase())
    .filter(Boolean)
  const lidPatterns = (options.lidPivotNames ?? DEFAULT_LID_PIVOT_NAMES)
    .map((pattern) => pattern.toLowerCase())
    .filter(Boolean)

  const meshes: THREE.Mesh[] = []
  const objects: THREE.Object3D[] = []

  gltf.scene.traverse((obj) => {
    objects.push(obj)
    if ((obj as THREE.Mesh).isMesh) {
      meshes.push(obj as THREE.Mesh)
    }
  })

  let screenMesh: THREE.Mesh | null = null
  for (const pattern of screenPatterns) {
    const found = meshes.find((mesh) =>
      mesh.name.toLowerCase().includes(pattern)
    )
    if (found) {
      screenMesh = found
      break
    }
  }

  let lidPivot: THREE.Object3D | null = null
  for (const pattern of lidPatterns) {
    const found = objects.find((obj) =>
      obj.name.toLowerCase().includes(pattern)
    )
    if (found) {
      lidPivot = found
      break
    }
  }

  const replacedMaterials = new Set<THREE.Material>()
  if (screenMesh) {
    if (screenMesh.material) {
      const prevList = Array.isArray(screenMesh.material)
        ? screenMesh.material
        : [screenMesh.material]
      for (const prevMat of prevList) {
        if (prevMat && prevMat !== options.screenMaterial) {
          replacedMaterials.add(prevMat)
        }
      }
    }
    screenMesh.material = options.screenMaterial
  }

  let disposed = false

  return {
    root,
    lidPivot,
    screenMesh,
    dispose() {
      if (disposed) return
      disposed = true
      disposeObjectResources(root, skipMaterials, replacedMaterials)
      replacedMaterials.clear()
      dracoLoader?.dispose()
    },
  }
}
