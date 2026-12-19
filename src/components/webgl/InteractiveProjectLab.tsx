import React, { useCallback, useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import {
  getLabFragmentShader,
  LAB_VERTEX_SHADER,
} from '../../shaders/projectLabShaders'
import { Lang, ProjectData } from '../../types/portfolio'
import { playHoverTick, playLaneNote } from '../../utils/synthAudio'
import { mediaUrl } from '../../utils/mediaUrl'
import { detectWebGLSupport, isLowPowerDevice } from '../../utils/webglSupport'
import { LiquidGlassPanel } from '../LiquidGlassPanel'
import { PanelTitle } from '../PanelTitle'

export interface InteractiveProjectLabProps {
  project: ProjectData
  lang: Lang
  soundEnabled?: boolean
}

const MODE_INDEX: Record<ProjectData['theme']['labMode'], number> = {
  palenque: 0,
  kane: 1,
  sogno: 2,
  notas: 3,
  tadc2: 4,
  reminiscencia: 5,
  vestigio: 6,
}

const LAB_TEXTURES: Record<
  ProjectData['theme']['labMode'],
  { label: { en: string; es: string }; src: string }[]
> = {
  palenque: [
    {
      label: { en: 'Sunlit Canopy', es: 'Bosque Dorado' },
      src: '/media/projects/palenque/forest-sunlit.webp',
    },
  ],
  kane: [
    {
      label: { en: 'Sakura & Geisha', es: 'Sakura y Geisha' },
      src: '/media/projects/kane-no-hibiki/facade-sakura-geisha.webp',
    },
  ],
  sogno: [
    {
      label: { en: 'AR LiDAR Room', es: 'Maqueta LiDAR AR' },
      src: '/media/projects/sogno/ar-room-surface.webp',
    },
  ],
  notas: [
    {
      label: { en: '4-Lane Track', es: 'Pista 4 Carriles' },
      src: '/media/projects/notas-y-colores/lane-runner.webp',
    },
  ],
  tadc2: [
    {
      label: { en: 'Void Glitch', es: 'Grieta del Vacío' },
      src: '/media/projects/tadc2/void-hands.webp',
    },
    {
      label: { en: 'Circus Hall', es: 'Salón del Circo' },
      src: '/media/projects/tadc2/scene-circus-hall.webp',
    },
    {
      label: { en: 'Stage Error', es: 'Error Escenario' },
      src: '/media/projects/tadc2/scene-caine-stage.webp',
    },
  ],
  reminiscencia: [
    {
      label: { en: 'Cyber Memory Hall', es: 'Salón de Memoria' },
      src: '/media/projects/reminiscencia/cyber-hall.webp',
    },
    {
      label: { en: 'Pyramid Chamber', es: 'Cámara de Pirámides' },
      src: '/media/projects/reminiscencia/pyramid-chamber.webp',
    },
    {
      label: { en: 'Gravity Room', es: 'Habitación Invertida' },
      src: '/media/projects/reminiscencia/gravity-room.webp',
    },
    {
      label: { en: 'Nocturne Poster', es: 'Póster Nocturno' },
      src: '/media/projects/reminiscencia/poster-nocturne.webp',
    },
  ],
  vestigio: [
    {
      label: { en: 'Sacred Vessel', es: 'Vasija Sagrada' },
      src: '/media/projects/vestigio/portada.webp',
    },
  ],
}

const CROSSFADE_MS = 350

interface LabWebGLRuntime {
  uniforms: {
    uTexture: { value: THREE.Texture | null }
    uPrevTexture: { value: THREE.Texture | null }
    uHasTexture: { value: number }
    uHasPrevTexture: { value: number }
    uMix: { value: number }
    uTime: { value: number }
    uMouse: { value: THREE.Vector2 }
    uPointerVel: { value: THREE.Vector2 }
    uResolution: { value: THREE.Vector2 }
    uMode: { value: number }
    uParamA: { value: number }
    uBeatLanes: { value: THREE.Vector4 }
    uSognoPulse: { value: number }
    uTadcPulse: { value: number }
  }
  loader: THREE.TextureLoader
  currentTexture: THREE.Texture | null
  prevTexture: THREE.Texture | null
  crossfadeStartMs: number
  crossfading: boolean
  disposed: boolean
}

export const InteractiveProjectLab: React.FC<InteractiveProjectLabProps> = ({
  project,
  lang,
  soundEnabled = false,
}) => {
  const mode = project.theme.labMode
  const presets = LAB_TEXTURES[mode]
  const defaultParamA = mode === 'kane' ? 0.55 : mode === 'palenque' ? 0.62 : 0.45

  const containerRef = useRef<HTMLDivElement>(null)
  const canvasHostRef = useRef<HTMLDivElement>(null)
  const runtimeRef = useRef<LabWebGLRuntime | null>(null)
  const loadTokenRef = useRef(0)
  const lastKaneSyncMsRef = useRef(0)
  const lastDraggedLaneRef = useRef<number | null>(null)

  const [inView, setInView] = useState(false)
  const [webglOk] = useState(() => detectWebGLSupport())
  const [lowPower] = useState(() => isLowPowerDevice())
  const [contextLost, setContextLost] = useState(false)
  const [restoreCount, setRestoreCount] = useState(0)
  const [presetIdx, setPresetIdx] = useState(0)
  const [textureReady, setTextureReady] = useState(false)
  const [textureError, setTextureError] = useState(false)
  const [imgFallbackError, setImgFallbackError] = useState(false)

  // Interactive parameters per project mode
  const [paramA, setParamA] = useState(defaultParamA)

  const stateRef = useRef({
    mouseX: 0.5,
    mouseY: 0.5,
    paramA: defaultParamA,
    sognoPulseAge: -1,
    tadcPulseAge: -1,
    lanes: new THREE.Vector4(0, 0, 0, 0),
  })

  useEffect(() => {
    stateRef.current.paramA = paramA
  }, [paramA])

  // IntersectionObserver to mount WebGL only when near viewport (conserves GPU contexts)
  useEffect(() => {
    const el = containerRef.current
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true)
      return
    }
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          setInView(entry.isIntersecting)
        })
      },
      { rootMargin: '320px 0px' }
    )
    obs.observe(el)
    return () => obs.disconnect()
  }, [])

  const triggerBeatLane = useCallback((laneIndex: number) => {
    playLaneNote(laneIndex)
    const vec = stateRef.current.lanes
    if (laneIndex === 0) vec.x = 1.0
    if (laneIndex === 1) vec.y = 1.0
    if (laneIndex === 2) vec.z = 1.0
    if (laneIndex === 3) vec.w = 1.0
  }, [])

  const activeTextureSrc = presets[presetIdx]?.src || presets[0].src
  const resolvedTextureSrc = mediaUrl(activeTextureSrc)

  // Effect 1: Persistent WebGLRenderer lifecycle (decoupled from activeTextureSrc so preset switches NEVER rebuild the WebGL context)
  useEffect(() => {
    if (!inView || !webglOk || !canvasHostRef.current) return
    const host = canvasHostRef.current

    let renderer: THREE.WebGLRenderer | null = null
    let rafId = 0
    let paused = typeof document !== 'undefined' ? document.hidden : false
    let lost = false

    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !lowPower,
        alpha: false,
        powerPreference: lowPower ? 'default' : 'high-performance',
        preserveDrawingBuffer: true,
      })
    } catch {
      return
    }

    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, lowPower ? 0.85 : 1.15)
    )
    const width = Math.max(host.clientWidth, 320)
    const height = Math.max(host.clientHeight, 220)
    renderer.setSize(width, height, false)
    renderer.domElement.style.width = '100%'
    renderer.domElement.style.height = '100%'
    renderer.domElement.style.display = 'block'
    host.innerHTML = ''
    host.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)

    const uniforms: LabWebGLRuntime['uniforms'] = {
      uTexture: { value: null },
      uPrevTexture: { value: null },
      uHasTexture: { value: 0 },
      uHasPrevTexture: { value: 0 },
      uMix: { value: 1 },
      uTime: { value: 0 },
      uMouse: { value: new THREE.Vector2(0.5, 0.5) },
      uPointerVel: { value: new THREE.Vector2(0, 0) },
      uResolution: { value: new THREE.Vector2(width, height) },
      uMode: { value: MODE_INDEX[mode] },
      uParamA: { value: stateRef.current.paramA },
      uBeatLanes: { value: new THREE.Vector4(0, 0, 0, 0) },
      uSognoPulse: { value: -1 },
      uTadcPulse: { value: 0 },
    }

    const geometry = new THREE.PlaneGeometry(2, 2)
    const material = new THREE.ShaderMaterial({
      vertexShader: LAB_VERTEX_SHADER,
      fragmentShader: getLabFragmentShader(MODE_INDEX[mode]),
      uniforms,
      depthTest: false,
      depthWrite: false,
    })
    const mesh = new THREE.Mesh(geometry, material)
    scene.add(mesh)

    const runtime: LabWebGLRuntime = {
      uniforms,
      loader: new THREE.TextureLoader(),
      currentTexture: null,
      prevTexture: null,
      crossfadeStartMs: 0,
      crossfading: false,
      disposed: false,
    }
    runtimeRef.current = runtime

    // Hoisted scratch Vector2 instances: strictly zero per-frame GC allocations
    const targetMouse = new THREE.Vector2(0.5, 0.5)
    const prevMouse = new THREE.Vector2(0.5, 0.5)
    const instantVel = new THREE.Vector2(0, 0)
    const clock = new THREE.Clock()
    let lastRenderMs = 0

    const renderLoop = (nowMs: number = performance.now()) => {
      if (runtime.disposed || !renderer || paused || lost) {
        rafId = 0
        return
      }

      const dt = Math.min(clock.getDelta(), 0.05)
      const safeDt = Math.max(dt, 0.008)
      uniforms.uTime.value += dt

      if (mode === 'sogno' && stateRef.current.sognoPulseAge >= 0) {
        stateRef.current.sognoPulseAge += dt
        if (stateRef.current.sognoPulseAge >= 1.0) {
          stateRef.current.sognoPulseAge = -1
        }
      }
      uniforms.uSognoPulse.value = stateRef.current.sognoPulseAge

      if (mode === 'tadc2' && stateRef.current.tadcPulseAge >= 0) {
        stateRef.current.tadcPulseAge += dt
        if (stateRef.current.tadcPulseAge >= 0.75) {
          stateRef.current.tadcPulseAge = -1
        }
      }
      uniforms.uTadcPulse.value =
        stateRef.current.tadcPulseAge < 0
          ? 0
          : Math.max(0, 1 - stateRef.current.tadcPulseAge / 0.75)

      // Frame-rate independent smooth pointer inertia & velocity tracking
      prevMouse.copy(uniforms.uMouse.value)
      targetMouse.set(stateRef.current.mouseX, 1.0 - stateRef.current.mouseY)
      const pointerLerp = 1 - Math.exp(-10.5 * dt)
      uniforms.uMouse.value.lerp(targetMouse, pointerLerp)

      instantVel
        .subVectors(uniforms.uMouse.value, prevMouse)
        .divideScalar(safeDt)
        .clampLength(0, 3.0)
      const velLerp = 1 - Math.exp(-8.5 * dt)
      uniforms.uPointerVel.value.lerp(instantVel, velLerp)

      const paramLerp = 1 - Math.exp(-9.0 * dt)
      uniforms.uParamA.value = THREE.MathUtils.lerp(
        uniforms.uParamA.value,
        stateRef.current.paramA,
        paramLerp
      )

      // Smooth 350ms cubic ease-out preset crossfade + automatic old texture disposal
      if (runtime.crossfading) {
        const elapsed = performance.now() - runtime.crossfadeStartMs
        const rawT = Math.min(1, Math.max(0, elapsed / CROSSFADE_MS))
        const easedT = 1 - Math.pow(1 - rawT, 3)
        uniforms.uMix.value = easedT

        if (rawT >= 1) {
          runtime.crossfading = false
          uniforms.uMix.value = 1
          uniforms.uHasPrevTexture.value = 0
          uniforms.uPrevTexture.value = null
          if (runtime.prevTexture) {
            runtime.prevTexture.dispose()
            runtime.prevTexture = null
          }
        }
      }

      // Smooth decay for Notas y Colores lane pulses
      stateRef.current.lanes.multiplyScalar(Math.pow(0.06, dt))
      uniforms.uBeatLanes.value.copy(stateRef.current.lanes)

      const sognoPulseActive =
        mode === 'sogno' && stateRef.current.sognoPulseAge >= 0
      const tadcPulseActive =
        mode === 'tadc2' && stateRef.current.tadcPulseAge >= 0
      const isIdle =
        !runtime.crossfading &&
        !sognoPulseActive &&
        !tadcPulseActive &&
        instantVel.lengthSq() < 0.0004 &&
        stateRef.current.lanes.lengthSq() < 0.0004 &&
        Math.abs(uniforms.uParamA.value - stateRef.current.paramA) < 0.001

      if (!isIdle || lastRenderMs === 0 || nowMs - lastRenderMs >= 32) {
        lastRenderMs = nowMs
        renderer.render(scene, camera)
      }
      rafId = requestAnimationFrame(renderLoop)
    }

    const startLoop = () => {
      if (!runtime.disposed && !paused && !lost && rafId === 0) {
        clock.getDelta()
        rafId = requestAnimationFrame(renderLoop)
      }
    }

    const stopLoop = () => {
      if (rafId !== 0) {
        cancelAnimationFrame(rafId)
        rafId = 0
      }
    }

    const onVisibilityChange = () => {
      paused = document.hidden
      if (paused) {
        stopLoop()
      } else {
        startLoop()
      }
    }

    const onContextLost = (e: Event) => {
      e.preventDefault()
      lost = true
      setContextLost(true)
      stopLoop()
    }

    const onContextRestored = () => {
      lost = false
      setContextLost(false)
      setRestoreCount((n) => n + 1)
      startLoop()
    }

    const resizeObserver = new ResizeObserver((entries) => {
      if (!renderer || runtime.disposed) return
      const rect = entries[0]?.contentRect
      if (!rect || rect.width < 10 || rect.height < 10) return
      renderer.setSize(rect.width, rect.height, false)
      uniforms.uResolution.value.set(rect.width, rect.height)
    })
    resizeObserver.observe(host)

    document.addEventListener('visibilitychange', onVisibilityChange)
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

    setContextLost(false)
    startLoop()

    return () => {
      runtime.disposed = true
      runtimeRef.current = null
      stopLoop()
      resizeObserver.disconnect()
      document.removeEventListener('visibilitychange', onVisibilityChange)
      if (renderer) {
        renderer.domElement.removeEventListener(
          'webglcontextlost',
          onContextLost
        )
        renderer.domElement.removeEventListener(
          'webglcontextrestored',
          onContextRestored
        )
      }
      geometry.dispose()
      material.dispose()
      if (runtime.currentTexture) {
        runtime.currentTexture.dispose()
        runtime.currentTexture = null
      }
      if (runtime.prevTexture) {
        runtime.prevTexture.dispose()
        runtime.prevTexture = null
      }
      if (renderer) {
        renderer.dispose()
        if (renderer.domElement.parentNode === host) {
          host.removeChild(renderer.domElement)
        }
      }
    }
  }, [inView, webglOk, mode, lowPower])

  useEffect(() => {
    setImgFallbackError(false)
  }, [resolvedTextureSrc])

  // Effect 2: Hot-swap preset texture into persistent shader with smooth 350ms GLSL crossfade
  useEffect(() => {
    const runtime = runtimeRef.current
    if (!inView || !webglOk || !runtime || runtime.disposed) return

    setTextureError(false)
    setImgFallbackError(false)
    if (!runtime.currentTexture) {
      setTextureReady(false)
    }

    const token = ++loadTokenRef.current
    runtime.loader.load(
      resolvedTextureSrc,
      (loaded) => {
        if (runtime.disposed || token !== loadTokenRef.current) {
          loaded.dispose()
          return
        }
        loaded.minFilter = THREE.LinearFilter
        loaded.magFilter = THREE.LinearFilter
        loaded.generateMipmaps = false

        if (runtime.currentTexture) {
          if (runtime.prevTexture) {
            runtime.prevTexture.dispose()
          }
          runtime.prevTexture = runtime.currentTexture
          runtime.currentTexture = loaded

          runtime.uniforms.uPrevTexture.value = runtime.prevTexture
          runtime.uniforms.uHasPrevTexture.value = 1
          runtime.uniforms.uTexture.value = loaded
          runtime.uniforms.uHasTexture.value = 1
          runtime.uniforms.uMix.value = 0
          runtime.crossfadeStartMs = performance.now()
          runtime.crossfading = true
        } else {
          runtime.currentTexture = loaded
          runtime.uniforms.uTexture.value = loaded
          runtime.uniforms.uHasTexture.value = 1
          runtime.uniforms.uHasPrevTexture.value = 0
          runtime.uniforms.uMix.value = 1
          runtime.crossfading = false
        }
        setTextureReady(true)
        setTextureError(false)
      },
      undefined,
      () => {
        if (!runtime.disposed && token === loadTokenRef.current) {
          setTextureError(true)
        }
      }
    )
  }, [inView, webglOk, mode, resolvedTextureSrc, restoreCount])

  const handlePointer = (clientX: number, clientY: number) => {
    const el = canvasHostRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) return

    const x = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width))
    const y = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height))
    stateRef.current.mouseX = x
    stateRef.current.mouseY = y

    // Imperatively update CSS rim-light coordinates (zero React re-renders)
    if (containerRef.current) {
      containerRef.current.style.setProperty(
        '--lab-glow-x',
        `${(x * 100).toFixed(1)}%`
      )
      containerRef.current.style.setProperty(
        '--lab-glow-y',
        `${(y * 100).toFixed(1)}%`
      )
    }

    // For Kane no Hibiki, horizontal position simulates ultrasonic foot-traffic sensor.
    // Update ref immediately for 60fps shader smoothness; throttle React HUD state sync.
    if (mode === 'kane') {
      const prox = Math.max(
        0,
        Math.min(1, Number((1 - Math.abs(x - 0.5) * 1.6).toFixed(2)))
      )
      stateRef.current.paramA = prox
      const nowMs =
        typeof performance !== 'undefined' ? performance.now() : Date.now()
      if (nowMs - lastKaneSyncMsRef.current >= 55) {
        lastKaneSyncMsRef.current = nowMs
        setParamA(prox)
      }
    }
  }

  const triggerLaneAtPointer = (clientX: number) => {
    const host = canvasHostRef.current
    const rect = host?.getBoundingClientRect()
    if (!rect || rect.width <= 0) return
    const x = Math.max(0, Math.min(0.9999, (clientX - rect.left) / rect.width))
    const laneIndex = Math.floor(x * 4)
    if (laneIndex === lastDraggedLaneRef.current) return
    lastDraggedLaneRef.current = laneIndex
    triggerBeatLane(laneIndex)
  }

  const handleScenePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    handlePointer(e.clientX, e.clientY)
    if (mode === 'sogno') {
      stateRef.current.sognoPulseAge = 0
    }
    if (mode === 'tadc2') {
      stateRef.current.tadcPulseAge = 0
    }
    if (mode === 'notas' && e.button === 0) {
      lastDraggedLaneRef.current = null
      e.currentTarget.setPointerCapture(e.pointerId)
      triggerLaneAtPointer(e.clientX)
    }
  }

  const handleScenePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    handlePointer(e.clientX, e.clientY)
    if (mode === 'notas' && e.buttons === 1) {
      triggerLaneAtPointer(e.clientX)
    }
  }

  return (
    <div
      ref={containerRef}
      style={
        {
          '--lab-glow-x': '50%',
          '--lab-glow-y': '50%',
        } as React.CSSProperties
      }
    >
      <LiquidGlassPanel
        accentHex={project.theme.accentHex}
        tint={0.48}
        blur={7}
        className={`rounded-3xl ${mode === 'notas' ? 'p-3 sm:p-4' : 'p-5 sm:p-7'}`}
      >
        {/* Dynamic pointer-tracked rim glow synced to project accent */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit] opacity-55 transition-opacity duration-500 group-hover:opacity-100"
          style={{
            background: `radial-gradient(520px circle at var(--lab-glow-x) var(--lab-glow-y), ${project.theme.accentHex}1A, transparent 62%)`,
          }}
        />

      {/* Header strip */}
      <div className={`relative z-10 ${mode === 'notas' ? 'mb-3' : 'mb-5'}`}>
        {project.interactiveLab.subtitle[lang] && (
          <div className="mb-2 flex items-center justify-center gap-2">
            <span
              className="inline-block h-1.5 w-1.5 animate-pulse rounded-full"
              style={{
                backgroundColor: project.theme.accentHex,
                boxShadow: `0 0 10px ${project.theme.accentHex}`,
              }}
            />
            <span className="font-mono text-[10.5px] font-semibold tracking-[0.2em] text-zinc-400 uppercase">
              {project.interactiveLab.subtitle[lang]}
            </span>
          </div>
        )}
        <PanelTitle
          accentHex={project.theme.accentHex}
          as="h4"
          size="compact"
          oneLine={mode === 'notas'}
          showRule={mode !== 'notas'}
          className={presets.length > 1 ? 'mb-4' : 'mb-0'}
        >
          {project.interactiveLab.title[lang]}
        </PanelTitle>

        {/* Scene / Texture Preset Switcher */}
        {presets.length > 1 && (
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {presets.map((preset, idx) => (
              <button
                key={preset.src}
                type="button"
                onClick={() => {
                  playHoverTick(soundEnabled)
                  setPresetIdx(idx)
                }}
                style={
                  presetIdx === idx
                    ? {
                        borderColor: `${project.theme.accentHex}99`,
                        boxShadow: `0 0 14px -4px ${project.theme.accentHex}88`,
                      }
                    : undefined
                }
                className={`rounded-lg border px-3 py-1.5 font-mono text-[11px] font-medium transition-all ${
                  presetIdx === idx
                    ? 'bg-white/[0.16] text-white'
                    : 'border-white/[0.16] bg-black/35 text-zinc-200 hover:border-white/35 hover:text-white'
                }`}
              >
                {preset.label[lang]}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Shader Canvas Viewport */}
      <div
        data-glass-skip=""
        data-cursor={mode === 'palenque' ? 'LIGHT' : 'MOVE'}
        style={{
          touchAction: 'pan-y',
          boxShadow: `inset 0 0 0 1px rgba(255,255,255,0.06), 0 0 36px -14px ${project.theme.glowRgba}`,
        }}
        onPointerDown={handleScenePointerDown}
        onPointerMove={handleScenePointerMove}
        className={`portfolio-panel-shadow relative z-10 aspect-[16/9] w-full overflow-hidden rounded-xl border border-white/[0.12] bg-[#05060A] ${mode === 'notas' ? 'cursor-pointer' : 'cursor-crosshair'}`}
      >
        {/* Static fallback preview if WebGL is off, offscreen, recovering, or texture failed/loading */}
        {(!inView || !webglOk || contextLost || !textureReady || textureError) &&
          !imgFallbackError && (
            <img
              src={resolvedTextureSrc}
              alt={project.title}
              onError={() => setImgFallbackError(true)}
              className="absolute inset-0 h-full w-full object-cover opacity-85"
            />
          )}

        {/* Dedicated imperative WebGL host with zero React-managed children */}
        <div
          ref={canvasHostRef}
          className="pointer-events-none absolute inset-0 h-full w-full"
        />

      </div>

      {/* Project-specific controls */}
      {mode !== 'notas' && (
        <div className="relative z-10 mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-xl text-xs leading-relaxed text-zinc-400">
            {project.interactiveLab.instructions[lang]}
          </p>

          {mode === 'palenque' && (
            <div className="flex min-w-[230px] items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-3.5 py-2">
              <span className="font-mono text-[11px] whitespace-nowrap text-zinc-300">
                {lang === 'en' ? 'Sun / Rays' : 'Sol / Rayos'}
              </span>
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={paramA}
                aria-label={
                  lang === 'en'
                    ? 'Volumetric sunlight intensity'
                    : 'Intensidad de luz volumétrica'
                }
                onChange={(e) => setParamA(parseFloat(e.target.value))}
                className="h-1.5 w-full cursor-pointer accent-[#F59E0B]"
              />
            </div>
          )}

          {mode === 'reminiscencia' && (
            <div className="flex min-w-[230px] items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-3.5 py-2">
              <span className="font-mono text-[11px] whitespace-nowrap text-zinc-300">
                {lang === 'en' ? 'VHS Signal' : 'Señal VHS'}
              </span>
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={paramA}
                aria-label={
                  lang === 'en'
                    ? 'VHS signal corruption'
                    : 'Corrupción de señal VHS'
                }
                onChange={(e) => setParamA(parseFloat(e.target.value))}
                className="h-1.5 w-full cursor-pointer accent-[#A855F7]"
              />
            </div>
          )}

          {mode === 'vestigio' && (
            <div className="flex min-w-[230px] items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-3.5 py-2">
              <span className="font-mono text-[11px] whitespace-nowrap text-zinc-300">
                {lang === 'en' ? 'Clay Lathe' : 'Torno / Relieve'}
              </span>
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={paramA}
                aria-label={
                  lang === 'en'
                    ? 'Clay sculpting lathe intensity'
                    : 'Intensidad de torno y relieve'
                }
                onChange={(e) => setParamA(parseFloat(e.target.value))}
                className="h-1.5 w-full cursor-pointer accent-[#F59E0B]"
              />
            </div>
          )}

        </div>
      )}
      </LiquidGlassPanel>
    </div>
  )
}
