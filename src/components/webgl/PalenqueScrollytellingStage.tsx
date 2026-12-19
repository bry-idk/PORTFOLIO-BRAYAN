import React, { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { Lang } from '../../types/portfolio'
import { mediaUrl } from '../../utils/mediaUrl'
import {
  useDocumentVisible,
  usePrefersReducedMotion,
} from '../../utils/viewportEnv'
import { detectWebGLSupport, isLowPowerDevice } from '../../utils/webglSupport'
import { LiquidGlassPanel } from '../LiquidGlassPanel'
import {
  createIPhoneProRig,
  createMacBookProRig,
  type IPhoneRig,
  type MacBookRig,
} from './devices/appleDeviceRigs'
import {
  createDeviceContactShadow,
  createMetaQuest3Rig,
  createStudioPlinthRig,
  createStudioSurfaceRig,
  createXboxSeriesSSetupRig,
  type DeviceContactShadow,
  type MetaQuest3Rig,
  type StudioPlinthRig,
  type StudioSurfaceRig,
  type XboxSeriesSSetupRig,
} from './devices/gamingHardwareRigs'
import {
  createDeviceScreenMaterial,
  createScreenMediaController,
  DEVICE_MODEL_CONFIG,
  loadOptionalGlbDevice,
  PALENQUE_BIOME_ASSETS,
  type DeviceScreenMaterialHandle,
  type LoadedGlbDevice,
  type ScreenMediaController,
} from './devices/deviceAssetPipeline'
import {
  dampValue,
  evaluatePalenqueChoreography,
  PALENQUE_SCROLL_ACTS,
  STUDIO_DESK_Y,
} from './devices/palenqueChoreography'

export interface PalenqueScrollytellingStageProps {
  lang: Lang
  accentHex?: string
  secondaryHex?: string
}

const MACBOOK_VIDEO_SRC = '/media/projects/palenque/video-main.mp4'
const MACBOOK_POSTER_SRC = '/media/projects/palenque/hero-hall.webp'
const IPHONE_VIDEO_SRC = '/media/projects/palenque/video-mobile-gameplay.mp4'
const IPHONE_POSTER_SRC = '/media/projects/palenque/forest-sunlit.webp'

const MACBOOK_DEFAULT_ASPECT = 16 / 10
const IPHONE_DEFAULT_ASPECT = 19.5 / 9
const MACBOOK_TARGET_WIDTH = 3.2
const IPHONE_TARGET_WIDTH = 2.24
const GLB_MACBOOK_CLOSED_ANGLE = 1.28
const GLB_MACBOOK_OPEN_ANGLE = -0.28

interface RuntimeBridge {
  setActive: (active: boolean) => void
  setMode: (mode: 'video' | string) => void
  renderOnce: () => void
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value))
}

export const PalenqueScrollytellingStage: React.FC<
  PalenqueScrollytellingStageProps
> = ({ lang, accentHex = '#F59E0B', secondaryHex = '#10B981' }) => {
  const trackRef = useRef<HTMLElement>(null)
  const canvasHostRef = useRef<HTMLDivElement>(null)
  const runtimeRef = useRef<RuntimeBridge | null>(null)

  const prefersReducedMotion = usePrefersReducedMotion()
  const tabVisible = useDocumentVisible()

  const [webglSupported] = useState<boolean>(() => detectWebGLSupport())
  const [lowPower] = useState<boolean>(() => isLowPowerDevice())
  const [webglInitFailed, setWebglInitFailed] = useState<boolean>(false)
  const [contextLost, setContextLost] = useState<boolean>(false)
  const [shouldPreload, setShouldPreload] = useState<boolean>(false)
  const [inViewport, setInViewport] = useState<boolean>(false)

  const [activeAct, setActiveAct] = useState<0 | 1 | 2>(() =>
    prefersReducedMotion ? 2 : 0
  )

  const activeActRef = useRef<0 | 1 | 2>(activeAct)
  const reducedMotionRef = useRef<boolean>(prefersReducedMotion)
  const isActiveRef = useRef<boolean>(false)
  const pointerTargetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 })

  const canRunWebGL = webglSupported && !webglInitFailed
  const isStickyMode = canRunWebGL && !prefersReducedMotion
  const stageActive = canRunWebGL && inViewport && tabVisible && !contextLost

  // Keep reduced-motion ref synced and snap stage calmly to settled Act 3 full scene when toggled on
  useEffect(() => {
    reducedMotionRef.current = prefersReducedMotion
    if (prefersReducedMotion) {
      activeActRef.current = 2
      setActiveAct(2)
      pointerTargetRef.current.x = 0
      pointerTargetRef.current.y = 0
    }
    runtimeRef.current?.renderOnce()
  }, [prefersReducedMotion])

  // Stage 1 (360px preload) + Stage 2 (40px strict active viewport) IntersectionObservers
  useEffect(() => {
    const trackEl = trackRef.current
    if (!trackEl || !canRunWebGL) return

    if (typeof IntersectionObserver === 'undefined') {
      setShouldPreload(true)
      setInViewport(true)
      return
    }

    const preloadObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setShouldPreload(true)
            preloadObserver.disconnect()
            break
          }
        }
      },
      { rootMargin: '360px 0px' }
    )

    const activeObserver = new IntersectionObserver(
      (entries) => {
        const latest = entries[entries.length - 1]
        if (latest) {
          setInViewport(latest.isIntersecting)
        }
      },
      { threshold: 0.01, rootMargin: '40px 0px' }
    )

    preloadObserver.observe(trackEl)
    activeObserver.observe(trackEl)

    return () => {
      preloadObserver.disconnect()
      activeObserver.disconnect()
    }
  }, [canRunWebGL])

  // Strict viewport + tab visibility gating -> pauses RAF and both HTML5 videos immediately
  useEffect(() => {
    isActiveRef.current = stageActive
    runtimeRef.current?.setActive(stageActive)
  }, [stageActive])

  // Imperative Three.js 3D hardware scrollytelling runtime
  useEffect(() => {
    if (!shouldPreload || !canRunWebGL) return
    const host = canvasHostRef.current
    if (!host) return

    let disposed = false
    let rafId = 0
    let contextIsLost = false
    let isLoopActive = false

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      })
    } catch {
      setWebglInitFailed(true)
      return
    }

    renderer.setClearColor(0x000000, 0)
    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, lowPower ? 1 : 1.5)
    )
    renderer.shadowMap.enabled = !lowPower
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.16
    renderer.outputColorSpace = THREE.SRGBColorSpace

    let viewportWidth = Math.max(host.clientWidth, 320)
    let viewportHeight = Math.max(host.clientHeight, 320)
    renderer.setSize(viewportWidth, viewportHeight, false)
    renderer.domElement.style.width = '100%'
    renderer.domElement.style.height = '100%'
    renderer.domElement.style.display = 'block'

    while (host.firstChild) {
      host.removeChild(host.firstChild)
    }
    host.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(
      38,
      viewportWidth / viewportHeight,
      0.5,
      40
    )

    // Studio IBL via PMREMGenerator + RoomEnvironment for Space Black & Dark Titanium speculars
    const pmremGenerator = new THREE.PMREMGenerator(renderer)
    pmremGenerator.compileEquirectangularShader()
    const roomEnvironment = new RoomEnvironment()
    const pmremRenderTarget = pmremGenerator.fromScene(roomEnvironment, 0.04)
    scene.environment = pmremRenderTarget.texture
    scene.environmentIntensity = 0.38

    // Sculptural 3-point + softbox studio lighting casting crisp soft shadows onto the tabletop
    const ambientFill = new THREE.AmbientLight('#cdd9eb', 0.16)
    const hemisphereFill = new THREE.HemisphereLight('#f5efe6', '#060f0d', 0.22)

    const neutralKey = new THREE.DirectionalLight('#fff8ee', 1.25)
    neutralKey.position.set(-3.6, 5.6, 4.8)
    if (!lowPower) {
      neutralKey.castShadow = true
      neutralKey.shadow.mapSize.set(1024, 1024)
      neutralKey.shadow.camera.left = -4.6
      neutralKey.shadow.camera.right = 4.6
      neutralKey.shadow.camera.top = 3.2
      neutralKey.shadow.camera.bottom = -3.2
      neutralKey.shadow.camera.near = 1.5
      neutralKey.shadow.camera.far = 18
      neutralKey.shadow.bias = -0.0004
      neutralKey.shadow.normalBias = 0.018
      neutralKey.shadow.radius = 2.6
    }

    const studioSoftboxRim = new THREE.DirectionalLight('#dbeafe', 0.78)
    studioSoftboxRim.position.set(2.8, 4.4, -4.6)

    const amberKeyLight = new THREE.DirectionalLight(accentHex, 0.48)
    const amberRimPoint = new THREE.PointLight(accentHex, 2.8, 22, 1.65)

    const emeraldFillLight = new THREE.DirectionalLight(secondaryHex, 0.42)
    const emeraldRimPoint = new THREE.PointLight(secondaryHex, 2.4, 22, 1.65)

    const indigoBackAccent = new THREE.PointLight('#6366F1', 1.9, 24, 1.65)
    indigoBackAccent.position.set(-1.2, 2.8, -5.2)

    scene.add(
      ambientFill,
      hemisphereFill,
      neutralKey,
      studioSoftboxRim,
      amberKeyLight,
      amberRimPoint,
      emeraldFillLight,
      emeraldRimPoint,
      indigoBackAccent
    )

    // Media controllers + procedural Apple device rigs
    const macMedia: ScreenMediaController = createScreenMediaController({
      videoSrc: MACBOOK_VIDEO_SRC,
      posterSrc: MACBOOK_POSTER_SRC,
      screenAspect: MACBOOK_DEFAULT_ASPECT,
      cornerRadius: 0.032,
      bottomCornerRadius: 0.004,
      biomes: PALENQUE_BIOME_ASSETS,
    })

    const iphoneMedia: ScreenMediaController = createScreenMediaController({
      videoSrc: IPHONE_VIDEO_SRC,
      posterSrc: IPHONE_POSTER_SRC,
      screenAspect: IPHONE_DEFAULT_ASPECT,
      cornerRadius: 0.098,
      biomes: PALENQUE_BIOME_ASSETS,
    })

    let macRig: MacBookRig | null = createMacBookProRig(
      macMedia.screenHandle.material,
      lowPower
    )
    let iphoneRig: IPhoneRig | null = createIPhoneProRig(
      iphoneMedia.screenHandle.material,
      lowPower
    )
    const questRig: MetaQuest3Rig = createMetaQuest3Rig(lowPower)
    const tvScreenHandle: DeviceScreenMaterialHandle = createDeviceScreenMaterial(
      16 / 9,
      0.012,
      0.012
    )
    const xboxSetupRig: XboxSeriesSSetupRig = createXboxSeriesSSetupRig(
      tvScreenHandle.material,
      lowPower
    )

    // Sync exact rig screen aspects directly into shader uniforms
    if (macMedia.screenHandle.material.uniforms.uScreenAspect) {
      macMedia.screenHandle.material.uniforms.uScreenAspect.value =
        macRig.screenAspect
    }
    if (iphoneMedia.screenHandle.material.uniforms.uScreenAspect) {
      iphoneMedia.screenHandle.material.uniforms.uScreenAspect.value =
        iphoneRig.screenAspect
    }

    // Container groups allow seamless zero-jank hot-swap if optional GLB models load later
    const macContainer = new THREE.Group()
    macContainer.name = 'PalenqueMacBookStageAnchor'
    macContainer.add(macRig.root)

    const iphoneContainer = new THREE.Group()
    iphoneContainer.name = 'PalenqueIPhoneStageAnchor'
    iphoneContainer.rotation.order = 'YXZ'
    iphoneContainer.add(iphoneRig.root)

    const questContainer = new THREE.Group()
    questContainer.name = 'PalenqueQuest3StageAnchor'
    questContainer.add(questRig.root)
    questContainer.visible = false

    const xboxContainer = new THREE.Group()
    xboxContainer.name = 'PalenqueXboxSeriesSStageAnchor'
    xboxContainer.add(xboxSetupRig.root)
    xboxContainer.visible = false

    const studioSurfaceRig: StudioSurfaceRig = createStudioSurfaceRig(lowPower)
    studioSurfaceRig.root.position.set(0, STUDIO_DESK_Y, 0)

    const questPlinth: StudioPlinthRig = createStudioPlinthRig(lowPower)
    questPlinth.root.position.set(0, STUDIO_DESK_Y, 0)
    questPlinth.setOpacity(0)

    const macShadow: DeviceContactShadow = createDeviceContactShadow(
      3.45,
      2.45,
      0.72
    )
    macShadow.mesh.position.set(0, STUDIO_DESK_Y + 0.003, 0)

    const iphoneShadow: DeviceContactShadow = createDeviceContactShadow(
      2.25,
      0.86,
      0.66
    )
    iphoneShadow.mesh.position.set(0, STUDIO_DESK_Y + 0.003, 0)
    iphoneShadow.setOpacity(0)

    scene.add(
      studioSurfaceRig.root,
      questPlinth.root,
      macShadow.mesh,
      iphoneShadow.mesh,
      macContainer,
      iphoneContainer,
      questContainer,
      xboxContainer
    )

    let glbMac: LoadedGlbDevice | null = null
    let glbIphone: LoadedGlbDevice | null = null
    let setMacLidOpen = (ratio: number): void => {
      macRig?.setLidOpenRatio(ratio)
    }

    // Optional drop-in GLB hardware loader (zero network overhead while URLs are null)
    const glbAbortController = new AbortController()
    const loadOptionalModels = async (): Promise<void> => {
      const [loadedMac, loadedIphone] = await Promise.all([
        loadOptionalGlbDevice(DEVICE_MODEL_CONFIG.macbookGlb, {
          screenMaterial: macMedia.screenHandle.material,
          targetWidth: MACBOOK_TARGET_WIDTH,
          dracoDecoderPath: DEVICE_MODEL_CONFIG.dracoDecoderPath,
          signal: glbAbortController.signal,
        }),
        loadOptionalGlbDevice(DEVICE_MODEL_CONFIG.iphoneGlb, {
          screenMaterial: iphoneMedia.screenHandle.material,
          targetWidth: IPHONE_TARGET_WIDTH,
          dracoDecoderPath: DEVICE_MODEL_CONFIG.dracoDecoderPath,
          signal: glbAbortController.signal,
        }),
      ])

      if (disposed || glbAbortController.signal.aborted) {
        loadedMac?.dispose()
        loadedIphone?.dispose()
        return
      }

      if (loadedMac) {
        if (macRig) {
          macContainer.remove(macRig.root)
          macRig.dispose()
          macRig = null
        }
        glbMac = loadedMac
        macContainer.add(loadedMac.root)
        setMacLidOpen = (ratio: number) => {
          if (loadedMac.lidPivot) {
            loadedMac.lidPivot.rotation.x = THREE.MathUtils.lerp(
              GLB_MACBOOK_CLOSED_ANGLE,
              GLB_MACBOOK_OPEN_ANGLE,
              clamp01(ratio)
            )
          }
        }
      }

      if (loadedIphone) {
        if (iphoneRig) {
          iphoneContainer.remove(iphoneRig.root)
          iphoneRig.dispose()
          iphoneRig = null
        }
        glbIphone = loadedIphone
        iphoneContainer.add(loadedIphone.root)
      }

      if ((loadedMac || loadedIphone) && !contextIsLost) {
        applyChoreographyFrame(0)
        renderer.render(scene, camera)
      }
    }
    void loadOptionalModels()

    const readRawScrollProgress = (): number => {
      if (reducedMotionRef.current) return 1
      const trackEl = trackRef.current
      if (!trackEl) return 0
      const rect = trackEl.getBoundingClientRect()
      const scrollable = Math.max(1, rect.height - window.innerHeight)
      return clamp01(-rect.top / scrollable)
    }

    // Hoisted scratch objects & kinematic smoothing state (0 per-frame allocations)
    const cameraTarget = new THREE.Vector3()
    let smoothProgress = readRawScrollProgress()
    let smoothPointerX = 0
    let smoothPointerY = 0
    let elapsedSeconds = 0
    let lastFrameTimeMs = 0
    let lastRenderMs = 0

    const applyChoreographyFrame = (dt: number): number => {
      const rawProgress = readRawScrollProgress()
      if (dt > 0) {
        smoothProgress = dampValue(smoothProgress, rawProgress, 7.5, dt)
        smoothPointerX = dampValue(
          smoothPointerX,
          pointerTargetRef.current.x,
          6.0,
          dt
        )
        smoothPointerY = dampValue(
          smoothPointerY,
          pointerTargetRef.current.y,
          6.0,
          dt
        )
      } else {
        smoothProgress = rawProgress
      }

      const aspect = viewportWidth / Math.max(1, viewportHeight)
      const frame = evaluatePalenqueChoreography(
        smoothProgress,
        aspect,
        smoothPointerX,
        smoothPointerY,
        reducedMotionRef.current
      )

      // MacBook transform + lid articulation
      macContainer.visible = frame.macbook.visible
      macContainer.position.set(
        frame.macbook.position[0],
        frame.macbook.position[1],
        frame.macbook.position[2]
      )
      macContainer.rotation.set(
        frame.macbook.rotation[0],
        frame.macbook.rotation[1],
        frame.macbook.rotation[2]
      )
      macContainer.scale.setScalar(frame.macbook.scale)
      setMacLidOpen(frame.macbook.lidOpenRatio)

      // iPhone transform
      iphoneContainer.visible = frame.iphone.visible
      iphoneContainer.position.set(
        frame.iphone.position[0],
        frame.iphone.position[1],
        frame.iphone.position[2]
      )
      iphoneContainer.rotation.set(
        frame.iphone.rotation[0],
        frame.iphone.rotation[1],
        frame.iphone.rotation[2]
      )
      iphoneContainer.scale.setScalar(frame.iphone.scale)

      // Meta Quest 3 transform
      questContainer.visible = frame.quest3.visible
      questContainer.position.set(
        frame.quest3.position[0],
        frame.quest3.position[1],
        frame.quest3.position[2]
      )
      questContainer.rotation.set(
        frame.quest3.rotation[0],
        frame.quest3.rotation[1],
        frame.quest3.rotation[2]
      )
      questContainer.scale.setScalar(frame.quest3.scale)

      // Grounded Xbox Series S + Wireless Controller + 4K OLED TV Behind
      xboxContainer.visible = frame.xboxSetup.visible
      xboxContainer.position.set(
        frame.xboxSetup.position[0],
        frame.xboxSetup.position[1],
        frame.xboxSetup.position[2]
      )
      xboxContainer.rotation.set(
        frame.xboxSetup.rotation[0],
        frame.xboxSetup.rotation[1],
        frame.xboxSetup.rotation[2]
      )
      xboxContainer.scale.setScalar(frame.xboxSetup.scale)

      // Studio tabletop, architectural Quest 3 plinth & grounded soft contact shadows
      studioSurfaceRig.setOpacity(frame.surfaceOpacity)

      questPlinth.root.position.set(
        frame.quest3.position[0],
        STUDIO_DESK_Y,
        frame.quest3.position[2]
      )
      questPlinth.root.rotation.y = frame.quest3.rotation[1]
      questPlinth.root.scale.setScalar(frame.quest3.scale)
      const questGrounded = Math.max(
        0,
        1 - Math.abs(frame.quest3.position[1] - (STUDIO_DESK_Y + 0.22)) * 2.2
      )
      questPlinth.setOpacity(
        frame.quest3.visible ? frame.surfaceOpacity * questGrounded : 0
      )

      macShadow.mesh.position.set(
        frame.macbook.position[0],
        STUDIO_DESK_Y + 0.003,
        frame.macbook.position[2]
      )
      macShadow.mesh.rotation.y = frame.macbook.rotation[1]
      macShadow.mesh.scale.setScalar(frame.macbook.scale)
      const macGrounded = Math.max(
        0,
        1 - Math.abs(frame.macbook.position[1] - (STUDIO_DESK_Y + 0.04)) * 2.2
      )
      macShadow.setOpacity(
        frame.macbook.visible ? frame.surfaceOpacity * macGrounded : 0
      )

      iphoneShadow.mesh.position.set(
        frame.iphone.position[0],
        STUDIO_DESK_Y + 0.003,
        frame.iphone.position[2]
      )
      iphoneShadow.mesh.rotation.y = frame.iphone.rotation[1]
      iphoneShadow.mesh.scale.setScalar(frame.iphone.scale)
      const iphoneGrounded = Math.max(
        0,
        1 - Math.abs(frame.iphone.position[1] - (STUDIO_DESK_Y + 0.252)) * 2.2
      )
      iphoneShadow.setOpacity(
        frame.iphone.visible ? frame.surfaceOpacity * iphoneGrounded : 0
      )

      // Camera rig (recompute projection matrix ONLY when FOV changes)
      camera.position.set(
        frame.camera.position[0],
        frame.camera.position[1],
        frame.camera.position[2]
      )
      cameraTarget.set(
        frame.camera.target[0],
        frame.camera.target[1],
        frame.camera.target[2]
      )
      camera.lookAt(cameraTarget)
      if (Math.abs(camera.fov - frame.camera.fov) > 0.001) {
        camera.fov = frame.camera.fov
        camera.updateProjectionMatrix()
      }

      // Gently orbit amber & emerald rim lights with frame.rimLightAngle
      const angle = frame.rimLightAngle
      const rimRadius = 5.4
      amberKeyLight.position.set(
        Math.sin(angle) * 4.6 + 1.8,
        3.6,
        Math.cos(angle) * 4.0 + 2.4
      )
      amberRimPoint.position.set(
        Math.sin(angle + 0.55) * rimRadius,
        2.15 + Math.sin(angle * 0.7) * 0.35,
        Math.cos(angle + 0.55) * (rimRadius * 0.65) + 0.85
      )
      emeraldFillLight.position.set(
        -Math.sin(angle + 0.35) * 4.4 - 1.6,
        1.6,
        Math.cos(angle + 0.35) * 3.6 + 2.0
      )
      emeraldRimPoint.position.set(
        -Math.sin(angle + 0.5) * (rimRadius * 0.92),
        -0.85 + Math.cos(angle * 0.6) * 0.35,
        Math.cos(angle + 0.5) * (rimRadius * 0.55) + 1.15
      )

      // Advance screen shader glare drift & biome crossfades
      macMedia.update(dt, elapsedSeconds)
      iphoneMedia.update(dt, elapsedSeconds)

      // Mirror live MacBook reel/poster textures & timing onto the dedicated 16:9 4K OLED TV material
      if (frame.xboxSetup.visible) {
        const srcU = macMedia.screenHandle.material.uniforms
        const dstU = tvScreenHandle.material.uniforms
        if (srcU && dstU) {
          dstU.uPrimaryMap.value = srcU.uPrimaryMap.value
          dstU.uPrimaryAspect.value = srcU.uPrimaryAspect.value
          dstU.uPrimaryDecodeSRGB.value = srcU.uPrimaryDecodeSRGB.value
          dstU.uSecondaryMap.value = srcU.uSecondaryMap.value
          dstU.uSecondaryAspect.value = srcU.uSecondaryAspect.value
          dstU.uSecondaryDecodeSRGB.value = srcU.uSecondaryDecodeSRGB.value
          dstU.uMix.value = srcU.uMix.value
          dstU.uTime.value = srcU.uTime.value
        }
      }

      // Update React state ONLY on discrete act boundary crossing
      if (
        !reducedMotionRef.current &&
        frame.narrative.activeAct !== activeActRef.current
      ) {
        activeActRef.current = frame.narrative.activeAct
        setActiveAct(frame.narrative.activeAct)
      }
      return Math.abs(rawProgress - smoothProgress)
    }

    const stopLoop = (): void => {
      if (rafId !== 0) {
        cancelAnimationFrame(rafId)
        rafId = 0
      }
    }

    const tick = (nowMs: number): void => {
      if (disposed || !isLoopActive || contextIsLost) {
        rafId = 0
        return
      }

      const rawDt =
        lastFrameTimeMs > 0 ? (nowMs - lastFrameTimeMs) * 0.001 : 0.016
      lastFrameTimeMs = nowMs
      const dt = Math.min(0.05, Math.max(0.001, rawDt))
      elapsedSeconds += dt

      const rawProgress = readRawScrollProgress()
      const scrollSettled =
        Math.abs(rawProgress - smoothProgress) < 0.0008 &&
        Math.abs(pointerTargetRef.current.x - smoothPointerX) < 0.005 &&
        Math.abs(pointerTargetRef.current.y - smoothPointerY) < 0.005
      if (scrollSettled && lastRenderMs > 0 && nowMs - lastRenderMs < 31) {
        macMedia.update(dt, elapsedSeconds)
        iphoneMedia.update(dt, elapsedSeconds)
        rafId = requestAnimationFrame(tick)
        return
      }

      lastRenderMs = nowMs
      applyChoreographyFrame(dt)
      renderer.render(scene, camera)
      rafId = requestAnimationFrame(tick)
    }

    const applyActiveState = (active: boolean): void => {
      if (disposed) return
      const effectiveActive = active && !contextIsLost
      isLoopActive = effectiveActive

      macMedia.setActive(effectiveActive)
      iphoneMedia.setActive(effectiveActive)

      if (effectiveActive) {
        if (rafId === 0) {
          lastFrameTimeMs = 0
          rafId = requestAnimationFrame(tick)
        }
      } else {
        stopLoop()
      }
    }

    const renderOnce = (): void => {
      if (disposed || contextIsLost) return
      applyChoreographyFrame(0)
      renderer.render(scene, camera)
    }

    runtimeRef.current = {
      setActive: applyActiveState,
      setMode: (mode: 'video' | string) => {
        if (disposed) return
        macMedia.setMode(mode)
        iphoneMedia.setMode(mode)
        if (!isLoopActive && !contextIsLost) {
          macMedia.update(0.016, elapsedSeconds)
          iphoneMedia.update(0.016, elapsedSeconds)
          renderer.render(scene, camera)
        }
      },
      renderOnce,
    }

    // ResizeObserver on canvas host container
    let resizeObserver: ResizeObserver | null = null
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver((entries) => {
        if (disposed) return
        const rect = entries[0]?.contentRect
        if (!rect || rect.width < 10 || rect.height < 10) return
        viewportWidth = rect.width
        viewportHeight = rect.height
        camera.aspect = viewportWidth / viewportHeight
        camera.updateProjectionMatrix()
        renderer.setSize(viewportWidth, viewportHeight, false)
        if (!isLoopActive && !contextIsLost) {
          applyChoreographyFrame(0)
          renderer.render(scene, camera)
        }
      })
      resizeObserver.observe(host)
    }

    const onContextLost = (event: Event): void => {
      event.preventDefault()
      if (disposed) return
      contextIsLost = true
      isLoopActive = false
      stopLoop()
      macMedia.setActive(false)
      iphoneMedia.setActive(false)
      setContextLost(true)
    }

    const onContextRestored = (): void => {
      if (disposed) return
      contextIsLost = false
      setContextLost(false)
      applyChoreographyFrame(0)
      renderer.render(scene, camera)
      applyActiveState(isActiveRef.current)
    }

    renderer.domElement.addEventListener(
      'webglcontextlost',
      onContextLost,
      false
    )
    renderer.domElement.addEventListener(
      'webglcontextrestored',
      onContextRestored,
      false
    )

    // Render 1 initial frame immediately on init (zero blank flash)
    applyChoreographyFrame(0)
    renderer.render(scene, camera)

    // Synchronize active state (starts RAF + video playback only if visible & tab active)
    applyActiveState(isActiveRef.current)

    return () => {
      disposed = true
      isLoopActive = false
      runtimeRef.current = null

      glbAbortController.abort()
      stopLoop()
      resizeObserver?.disconnect()

      renderer.domElement.removeEventListener('webglcontextlost', onContextLost)
      renderer.domElement.removeEventListener(
        'webglcontextrestored',
        onContextRestored
      )

      macRig?.dispose()
      iphoneRig?.dispose()
      questRig.dispose()
      xboxSetupRig.dispose()
      studioSurfaceRig.dispose()
      questPlinth.dispose()
      macShadow.dispose()
      iphoneShadow.dispose()
      glbMac?.dispose()
      glbIphone?.dispose()

      tvScreenHandle.dispose()
      macMedia.dispose()
      iphoneMedia.dispose()

      scene.environment = null
      roomEnvironment.dispose()
      pmremRenderTarget.dispose()
      pmremGenerator.dispose()

      try {
        const gl = renderer.getContext()
        renderer.dispose()
        gl?.getExtension('WEBGL_lose_context')?.loseContext()
      } catch {
        // Ignore teardown errors if WebGL context was already lost
      }

      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement)
      }
    }
  }, [shouldPreload, canRunWebGL, lowPower, accentHex, secondaryHex])

  const handlePointerMove = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (reducedMotionRef.current || event.pointerType === 'touch') return
      const rect = event.currentTarget.getBoundingClientRect()
      if (rect.width <= 0 || rect.height <= 0) return
      const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1
      const ny = -(((event.clientY - rect.top) / rect.height) * 2 - 1)
      pointerTargetRef.current.x = Math.min(1, Math.max(-1, nx))
      pointerTargetRef.current.y = Math.min(1, Math.max(-1, ny))
    },
    []
  )

  const handlePointerLeave = useCallback(() => {
    pointerTargetRef.current.x = 0
    pointerTargetRef.current.y = 0
  }, [])

  const currentAct = PALENQUE_SCROLL_ACTS[activeAct]

  const fallbackPrimarySrc = mediaUrl(MACBOOK_POSTER_SRC)
  const fallbackSecondarySrc = mediaUrl(IPHONE_POSTER_SRC)

  const stageAriaLabel =
    lang === 'en'
      ? 'Crónicas de Palenque 3D interactive device showcase'
      : 'Exhibición interactiva 3D de dispositivos de Crónicas de Palenque'

  const headerContent = (
    <div
      className={`pointer-events-none relative z-20 mx-auto w-full max-w-4xl px-4 text-center sm:px-8 ${
        canRunWebGL ? 'pt-4 sm:pt-7' : 'pt-2 sm:pt-4'
      }`}
    >
      {/* Feathered radial legibility halo behind floating typography (transparent at all bounds — zero horizontal seam) */}
      <div
        aria-hidden="true"
        data-glass-skip=""
        className="pointer-events-none absolute -inset-x-6 -top-2 -bottom-5 -z-10"
        style={{
          background:
            'radial-gradient(ellipse 64% 48% at 50% 55%, rgba(5, 6, 10, 0.42) 0%, rgba(5, 6, 10, 0.14) 48%, transparent 80%)',
        }}
      />

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={`${activeAct}-${lang}`}
          initial={
            prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }
          }
          animate={{ opacity: 1, y: 0 }}
          exit={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -10 }}
          transition={{
            duration: prefersReducedMotion ? 0.01 : 0.34,
            ease: [0.16, 1, 0.3, 1],
          }}
          className="flex flex-col items-center"
        >
          <div className="mb-1.5 flex items-center justify-center">
            <span
              className="font-mono text-[10px] font-bold tracking-[0.26em] uppercase sm:text-[11px]"
              style={{
                color: accentHex,
                textShadow: `0 0 22px ${accentHex}66`,
              }}
            >
              {currentAct.kicker[lang]}
            </span>
          </div>

          <h3 className="display-safe font-display text-[1.18rem] leading-[1.08] font-extrabold tracking-tight text-white drop-shadow-[0_6px_26px_rgba(0,0,0,0.82)] sm:text-3xl lg:text-[2.2rem]">
            {currentAct.title[lang]}
          </h3>

          <p className="mt-1 max-w-[36ch] text-[11.5px] leading-snug text-zinc-200/95 drop-shadow-[0_2px_14px_rgba(0,0,0,0.88)] sm:mt-1.5 sm:max-w-2xl sm:text-[13.5px] md:text-sm">
            {currentAct.body[lang]}
          </p>
        </motion.div>
      </AnimatePresence>
    </div>
  )

  return (
    <section
      ref={trackRef}
      data-testid="palenque-scrollytelling-stage"
      role="region"
      aria-label={stageAriaLabel}
      className={
        isStickyMode
          ? 'relative z-10 my-10 h-[280vh] w-full sm:my-14 sm:h-[310vh]'
          : 'relative z-10 my-10 w-full py-10 sm:my-14 sm:py-14'
      }
    >
      {canRunWebGL ? (
        <div
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
          className={
            isStickyMode
              ? 'sticky top-0 flex h-[100svh] w-full flex-col justify-between overflow-hidden'
              : 'relative flex h-[min(82svh,760px)] min-h-[580px] w-full flex-col justify-between overflow-hidden'
          }
        >
          {/* Soft radial grounding halo beneath the floating 3D hardware (transparent stage, no opaque box) */}
          <div
            aria-hidden="true"
            data-glass-skip=""
            className="pointer-events-none absolute bottom-[12%] left-1/2 z-0 h-[38vh] w-[min(820px,90vw)] -translate-x-1/2 rounded-full opacity-55 blur-3xl"
            style={{
              background: `radial-gradient(ellipse at center, ${accentHex}28 0%, ${secondaryHex}1C 45%, transparent 74%)`,
            }}
          />

          {/* Full-bleed transparent Three.js WebGL stage */}
          <div
            ref={canvasHostRef}
            data-glass-skip=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 h-full w-full"
          />

          {/* Graceful notice if GPU context is transiently lost */}
          {contextLost && (
            <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center px-6">
              <div className="rounded-2xl border border-white/15 bg-[#070A12]/80 px-5 py-3 text-center font-mono text-xs text-zinc-200 backdrop-blur-xl">
                {lang === 'en'
                  ? 'Restoring 3D hardware stage…'
                  : 'Restaurando escenario 3D…'}
              </div>
            </div>
          )}

          {headerContent}
        </div>
      ) : (
        /* Sleek accessible static fallback for non-WebGL browsers & jsdom/Vitest */
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center gap-6 px-4 sm:px-8">
          {headerContent}

          <LiquidGlassPanel
            accentHex={accentHex}
            tint={0.46}
            blur={7}
            className="w-full rounded-3xl p-4 sm:p-6"
          >
            <div className="relative grid items-center gap-5 md:grid-cols-12">
              <figure className="portfolio-panel-shadow overflow-hidden rounded-2xl border border-white/12 bg-[#040507] md:col-span-8">
                <div className="aspect-[16/10] w-full overflow-hidden">
                  <img
                    src={fallbackPrimarySrc}
                    alt={
                      lang === 'en'
                        ? 'Crónicas de Palenque desktop showcase preview'
                        : 'Vista previa de escritorio de Crónicas de Palenque'
                    }
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover"
                  />
                </div>
              </figure>

              <figure className="portfolio-panel-shadow overflow-hidden rounded-2xl border border-white/12 bg-[#040507] md:col-span-4">
                <div className="aspect-[19.5/9] w-full overflow-hidden md:aspect-[16/10]">
                  <img
                    src={fallbackSecondarySrc}
                    alt={
                      lang === 'en'
                        ? 'Crónicas de Palenque mobile biome preview'
                        : 'Vista previa móvil de biomas de Crónicas de Palenque'
                    }
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover"
                  />
                </div>
              </figure>
            </div>
          </LiquidGlassPanel>
        </div>
      )}
    </section>
  )
}

export default PalenqueScrollytellingStage
