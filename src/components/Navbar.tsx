import React, { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowUp,
  ArrowUpRight,
  Camera,
  ChevronRight,
  SlidersHorizontal,
  Sparkles,
  Video,
  X,
} from 'lucide-react'
import { GlassTabs } from '@/components/liquid-glass'
import {
  LIQUID_GLASS_PRESETS,
  useLiquidGlassConfig,
} from '../context/LiquidGlassConfigContext'
import { PROJECTS_DATA } from '../data/projectsData'
import { Lang, ProjectData } from '../types/portfolio'
import { AmbientToggle } from './AmbientToggle'
import { GestureToggle } from './GestureToggle'
import {
  canCaptureScreen,
  captureScreenPng,
  recordScreenVideo,
  type ScreenRecorderHandle,
} from '../utils/screenCapture'
import { LiquidGlassControls } from './LiquidGlassControls'
import { LiquidGlassPanel } from './LiquidGlassPanel'
import { LiveGlassButton } from './LiveGlassButton'

export type NavSectionId =
  | 'hero'
  | 'practice'
  | 'works'
  | 'cv'
  | 'awards'
  | 'connect'

export interface NavbarProps {
  lang: Lang
  onToggleLang: (lang: Lang) => void
  activeProject: ProjectData | null
  activeSection?: NavSectionId
  onJumpTo: (selector: string) => void
  scrollProgress?: number
  soundEnabled?: boolean
  onToggleSound?: () => void
  gestureEnabled?: boolean
  onToggleGesture?: () => void
}

const RING_RADIUS = 22
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS
const ENABLE_LIQUID_GLASS_CONTROLS: boolean = false

const LANG_OPTIONS = [
  { value: 'en', label: 'EN' },
  { value: 'es', label: 'ES' },
] as const

export const Navbar: React.FC<NavbarProps> = ({
  lang,
  onToggleLang,
  activeProject,
  activeSection = 'hero',
  onJumpTo,
  scrollProgress,
  soundEnabled = false,
  onToggleSound,
  gestureEnabled = false,
  onToggleGesture,
}) => {
  const [menuOpen, setMenuOpen] = useState(false)
  const [panelView, setPanelView] = useState<'menu' | 'glass'>('menu')
  const { config: glassConfig } = useLiquidGlassConfig()
  const containerRef = useRef<HTMLDivElement>(null)
  const progressCircleRef = useRef<SVGCircleElement>(null)
  const progressTextRef = useRef<HTMLSpanElement>(null)
  const progressRef = useRef(0)
  const screenRecRef = useRef<ScreenRecorderHandle | null>(null)
  const [screenRecording, setScreenRecording] = useState(false)
  const [screenBusy, setScreenBusy] = useState(false)
  const screenCaptureOk = canCaptureScreen()

  useEffect(() => {
    return () => {
      screenRecRef.current?.stop()
    }
  }, [])

  const handleScreenshot = async (aspect: 'native' | '9:16' = 'native') => {
    if (screenBusy) return
    setScreenBusy(true)
    setMenuOpen(false)
    await captureScreenPng('portfolio-brayan', aspect)
    setScreenBusy(false)
  }

  const handleScreenRecord = async (aspect: 'native' | '9:16' = 'native') => {
    if (screenRecRef.current) {
      screenRecRef.current.stop()
      return
    }
    if (screenBusy) return
    setScreenBusy(true)
    setMenuOpen(false)
    const handle = await recordScreenVideo(
      'portfolio-brayan',
      () => {
        screenRecRef.current = null
        setScreenRecording(false)
      },
      aspect
    )
    setScreenBusy(false)
    if (handle) {
      screenRecRef.current = handle
      setScreenRecording(true)
    }
  }
  const totalCount = String(PROJECTS_DATA.length).padStart(2, '0')
  const activeAccent = activeProject?.theme.accentHex || '#2EFF7B'
  const activePresetLabel =
    glassConfig.presetId === 'custom'
      ? lang === 'en'
        ? 'Custom'
        : 'Personal'
      : LIQUID_GLASS_PRESETS.find((p) => p.id === glassConfig.presetId)?.label[
          lang
        ] ?? (lang === 'en' ? 'Cinema' : 'Cine')
  const clampedProgress =
    scrollProgress !== undefined && Number.isFinite(scrollProgress)
      ? Math.max(0, Math.min(1, scrollProgress))
      : 0

  const navItems: {
    id: NavSectionId
    href: string
    label: { en: string; es: string }
  }[] = [
    {
      id: 'practice',
      href: '#practice',
      label: { en: 'Practice & Bio', es: 'Práctica y Bio' },
    },
    {
      id: 'cv',
      href: '#cv',
      label: { en: 'Trajectory', es: 'Trayectoria' },
    },
    {
      id: 'awards',
      href: '#awards',
      label: { en: 'Awards', es: 'Premios' },
    },
    {
      id: 'works',
      href: '#works',
      label: { en: `Works (${totalCount})`, es: `Obras (${totalCount})` },
    },
    {
      id: 'connect',
      href: '#connect',
      label: { en: 'Connect', es: 'Contacto' },
    },
  ]

  useEffect(() => {
    if (!menuOpen) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false)
        setPanelView('menu')
      }
    }
    const handlePointerDown = (e: PointerEvent) => {
      if (panelView === 'glass') return
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setMenuOpen(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('pointerdown', handlePointerDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('pointerdown', handlePointerDown)
    }
  }, [menuOpen, panelView])

  const handleNavClick = (href: string) => {
    setMenuOpen(false)
    setPanelView('menu')
    onJumpTo(href)
  }

  useEffect(() => {
    if (scrollProgress !== undefined || typeof window === 'undefined') return

    let maxScroll = Math.max(
      1,
      document.documentElement.scrollHeight - window.innerHeight
    )
    let rafId: number | null = null

    const updateMaxScroll = () => {
      maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      )
    }

    const computeProgress = () => {
      rafId = null
      const next = Math.min(1, Math.max(0, window.scrollY / maxScroll))
      progressRef.current = next
      if (progressCircleRef.current) {
        progressCircleRef.current.style.strokeDashoffset = String(
          RING_CIRCUMFERENCE * (1 - next)
        )
      }
      if (progressTextRef.current) {
        progressTextRef.current.textContent = `${Math.round(next * 100)}%`
      }
    }

    const onScroll = () => {
      if (rafId !== null) return
      if (typeof requestAnimationFrame === 'function') {
        rafId = requestAnimationFrame(computeProgress)
      } else {
        computeProgress()
      }
    }

    let resizeObserver: ResizeObserver | null = null
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(updateMaxScroll)
      resizeObserver.observe(document.documentElement)
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', updateMaxScroll, { passive: true })
    computeProgress()

    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', updateMaxScroll)
      resizeObserver?.disconnect()
      if (rafId !== null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(rafId)
      }
    }
  }, [scrollProgress])

  const displayProgress =
    scrollProgress !== undefined ? clampedProgress : progressRef.current
  const ringOffset = RING_CIRCUMFERENCE * (1 - displayProgress)
  const hasActiveFeature = soundEnabled || gestureEnabled

  return (
    <div
      ref={containerRef}
      data-glass-skip=""
      className="fixed right-5 bottom-5 z-50 flex flex-col items-end sm:right-6 sm:bottom-6"
    >
      {/* Expandable Liquid Glass Controls & Navigation Panel */}
      <AnimatePresence>
        {menuOpen ? (
          <motion.div
            id="floating-quick-menu"
            role="navigation"
            aria-label={lang === 'en' ? 'Quick menu' : 'Menú rápido'}
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="mb-3 origin-bottom-right"
          >
            <LiquidGlassPanel
              live
              refractPage
              accentHex={activeAccent}
              tint={0.48}
              blur={6}
              className={`rounded-2xl p-3 text-zinc-100 transition-[width] duration-200 ${
                ENABLE_LIQUID_GLASS_CONTROLS && panelView === 'glass'
                  ? 'w-[300px] sm:w-[320px]'
                  : 'w-[272px]'
              }`}
            >
              {ENABLE_LIQUID_GLASS_CONTROLS && panelView === 'glass' ? (
                <LiquidGlassControls
                  lang={lang}
                  accentHex={activeAccent}
                  onBack={() => setPanelView('menu')}
                  onClose={() => {
                    setMenuOpen(false)
                    setPanelView('menu')
                  }}
                />
              ) : (
                <>
                  {/* Context Header */}
                  <div className="mb-2 flex items-center justify-between gap-2 border-b border-white/[0.09] px-2 pb-2 font-mono text-[10px] tracking-[0.18em] text-zinc-400 uppercase">
                    <span className="flex min-w-0 items-center gap-1.5 truncate">
                      <span
                        className="h-1.5 w-1.5 shrink-0 rounded-full"
                        style={{
                          backgroundColor: activeAccent,
                          boxShadow: `0 0 8px ${activeAccent}`,
                        }}
                        aria-hidden="true"
                      />
                      <span className="truncate text-zinc-200">
                        {activeProject
                          ? `${activeProject.indexLabel} · ${activeProject.title}`
                          : lang === 'en'
                            ? 'Navigation'
                            : 'Navegación'}
                      </span>
                    </span>
                    <span ref={progressTextRef} className="shrink-0 text-zinc-500">
                      {Math.round(displayProgress * 100)}%
                    </span>
                  </div>

                  {/* Navigation Links */}
                  <div className="flex flex-col gap-0.5">
                    {navItems.map((item) => {
                      const isActive = activeSection === item.id
                      return (
                        <button
                          key={item.href}
                          type="button"
                          onClick={() => handleNavClick(item.href)}
                          aria-current={isActive ? 'location' : undefined}
                          className={`group flex items-center justify-between rounded-xl px-3 py-2 text-left font-sans text-xs font-medium transition-colors ${
                            isActive
                              ? 'bg-white/[0.1] text-white'
                              : 'text-zinc-200 hover:bg-white/[0.06] hover:text-white'
                          }`}
                        >
                          <span className="flex items-center gap-2.5">
                            <span
                              className="h-1.5 w-1.5 rounded-full transition-opacity"
                              style={{
                                backgroundColor: isActive
                                  ? activeAccent
                                  : 'rgba(212, 212, 216, 0.4)',
                                boxShadow: isActive
                                  ? `0 0 8px ${activeAccent}`
                                  : 'none',
                              }}
                              aria-hidden="true"
                            />
                            <span>{item.label[lang]}</span>
                          </span>
                          <ArrowUpRight
                            className="h-3.5 w-3.5 shrink-0 text-zinc-400 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white"
                            style={{ color: isActive ? activeAccent : undefined }}
                            aria-hidden="true"
                          />
                        </button>
                      )
                    })}
                  </div>

                  {/* Direct 01–07 Project Jump Strip */}
                  <div className="mt-2 px-1">
                    <div className="grid grid-cols-7 gap-1">
                      {PROJECTS_DATA.map((proj) => {
                        const isProjActive = activeProject?.id === proj.id
                        return (
                          <button
                            key={proj.id}
                            type="button"
                            onClick={() => handleNavClick(`#project-${proj.slug}`)}
                            title={`${proj.indexLabel} · ${proj.title}`}
                            aria-label={`${proj.indexLabel} ${proj.title}`}
                            style={
                              isProjActive
                                ? {
                                    borderColor: `${proj.theme.accentHex}99`,
                                    backgroundColor: `${proj.theme.accentHex}24`,
                                    color: '#ffffff',
                                  }
                                : undefined
                            }
                            className={`flex h-7 items-center justify-center rounded-lg border font-mono text-[10px] font-semibold transition-colors ${
                              isProjActive
                                ? ''
                                : 'border-white/[0.1] bg-white/[0.03] text-zinc-300 hover:border-white/25 hover:bg-white/[0.08] hover:text-white'
                            }`}
                          >
                            {proj.indexLabel}
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  {/* Divider */}
                  <div className="my-2.5 h-px bg-white/[0.12]" aria-hidden="true" />

                  {/* Essential Controls: Audio + Gestures + Language + Top (Liquid Glass options hidden) */}
                  <div className="flex flex-col gap-2 px-1">
                    {ENABLE_LIQUID_GLASS_CONTROLS ? (
                      <button
                        type="button"
                        onClick={() => setPanelView('glass')}
                        className="group flex items-center justify-between rounded-xl border border-white/[0.14] bg-white/[0.05] px-2.5 py-2 text-left transition hover:border-white/30 hover:bg-white/[0.1]"
                      >
                        <span className="flex items-center gap-2">
                          <Sparkles
                            className="h-3.5 w-3.5 shrink-0"
                            style={{ color: activeAccent }}
                          />
                          <span className="font-sans text-xs font-semibold text-white">
                            Liquid Glass
                          </span>
                        </span>
                        <span className="flex items-center gap-1 font-mono text-[10px] tracking-wider text-zinc-300 uppercase">
                          <span>{activePresetLabel}</span>
                          <ChevronRight className="h-3 w-3 text-zinc-400 transition-transform group-hover:translate-x-0.5 group-hover:text-white" />
                        </span>
                      </button>
                    ) : null}

                    {screenCaptureOk ? (
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleScreenshot('native')}
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/[0.14] bg-white/[0.05] px-2 py-2 font-mono text-[10px] font-semibold tracking-wider text-zinc-200 uppercase transition hover:border-white/30 hover:text-white"
                        >
                          <Camera className="h-3.5 w-3.5 shrink-0" />
                          <span>{lang === 'en' ? 'Capture' : 'Captura'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleScreenRecord('native')}
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/[0.14] bg-white/[0.05] px-2 py-2 font-mono text-[10px] font-semibold tracking-wider text-zinc-200 uppercase transition hover:border-rose-400/60 hover:text-white"
                        >
                          <Video className="h-3.5 w-3.5 shrink-0 text-rose-400" />
                          <span>{lang === 'en' ? 'Record' : 'Grabar'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleScreenshot('9:16')}
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/[0.14] bg-white/[0.05] px-2 py-2 font-mono text-[10px] font-semibold tracking-wider text-zinc-200 uppercase transition hover:border-white/30 hover:text-white"
                        >
                          <Camera className="h-3.5 w-3.5 shrink-0" />
                          <span>{lang === 'en' ? '9:16 PNG' : 'Foto 9:16'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleScreenRecord('9:16')}
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/[0.14] bg-white/[0.05] px-2 py-2 font-mono text-[10px] font-semibold tracking-wider text-zinc-200 uppercase transition hover:border-rose-400/60 hover:text-white"
                        >
                          <Video className="h-3.5 w-3.5 shrink-0 text-rose-400" />
                          <span>{lang === 'en' ? '9:16 Rec' : 'Video 9:16'}</span>
                        </button>
                      </div>
                    ) : null}

                    {onToggleGesture || onToggleSound ? (
                      <div className="flex items-center gap-1.5">
                        {onToggleGesture ? (
                          <GestureToggle
                            lang={lang}
                            enabled={gestureEnabled}
                            onToggle={onToggleGesture}
                            accentHex={activeAccent}
                            showLabel
                          />
                        ) : null}

                        {onToggleSound ? (
                          <AmbientToggle
                            lang={lang}
                            enabled={soundEnabled}
                            onToggle={onToggleSound}
                            accentHex={activeAccent}
                            showLabel
                          />
                        ) : null}
                      </div>
                    ) : null}

                    <div className="flex items-center justify-between gap-2">
                      <GlassTabs<Lang>
                        aria-label={
                          lang === 'en' ? 'Language selector' : 'Selector de idioma'
                        }
                        size="sm"
                        value={lang}
                        onValueChange={onToggleLang}
                        options={LANG_OPTIONS}
                        highlightClassName={
                          lang === 'en' ? 'bg-[#157A3F]' : 'bg-[#8B3DFF]'
                        }
                        className="border border-white/[0.12] bg-black/45 font-mono"
                      />

                      {activeSection !== 'hero' ? (
                        <button
                          type="button"
                          onClick={() => handleNavClick('#hero')}
                          aria-label={
                            lang === 'en' ? 'Back to top' : 'Volver arriba'
                          }
                          title={lang === 'en' ? 'Back to top' : 'Volver arriba'}
                          className="inline-flex h-8 items-center gap-1 rounded-full border border-white/[0.14] bg-white/[0.06] px-2.5 font-mono text-[10px] font-semibold tracking-wider text-zinc-200 uppercase transition hover:border-white/30 hover:text-white"
                        >
                          <ArrowUp className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>{lang === 'en' ? 'Top' : 'Inicio'}</span>
                        </button>
                      ) : null}
                    </div>
                  </div>
                </>
              )}
            </LiquidGlassPanel>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {screenRecording ? (
        <button
          type="button"
          onClick={() => handleScreenRecord()}
          aria-label={lang === 'en' ? 'Stop recording and download' : 'Detener y descargar grabación'}
          className="mb-3 inline-flex items-center gap-2 rounded-full border border-rose-400/60 bg-black/75 px-3.5 py-2 font-mono text-[10px] font-bold tracking-[0.16em] text-white uppercase shadow-[0_0_24px_-6px_rgba(244,63,94,0.8)] backdrop-blur-md transition hover:bg-rose-500/25"
        >
          <span className="h-2 w-2 animate-pulse rounded-[2px] bg-rose-400" aria-hidden="true" />
          <span>{lang === 'en' ? 'Stop & save' : 'Detener y guardar'}</span>
        </button>
      ) : null}

      {/* Bottom-Right Liquid Glass Floating Trigger Button with Scroll Progress Ring */}
      <div className="relative flex h-12 w-12 items-center justify-center">
        <LiveGlassButton
          material="clear"
          tint={0.5}
          pull={false}
          onClick={() =>
            setMenuOpen((prev) => {
              if (prev) setPanelView('menu')
              return !prev
            })
          }
          aria-label={
            menuOpen
              ? lang === 'en'
                ? 'Close quick menu'
                : 'Cerrar menú rápido'
              : lang === 'en'
                ? 'Open quick menu'
                : 'Abrir menú rápido'
          }
          aria-expanded={menuOpen}
          aria-controls="floating-quick-menu"
          className="h-12 w-12 bg-[#070A12]/80 px-0 text-white shadow-[0_8px_28px_rgba(0,0,0,0.65)]"
        >
          <span className="relative flex h-5 w-5 items-center justify-center">
            <SlidersHorizontal
              className={`absolute h-5 w-5 transition-all duration-200 ${
                menuOpen
                  ? 'scale-75 rotate-90 opacity-0'
                  : 'scale-100 rotate-0 opacity-100'
              }`}
              aria-hidden="true"
            />
            <X
              className={`absolute h-5 w-5 transition-all duration-200 ${
                menuOpen
                  ? 'scale-100 rotate-0 opacity-100'
                  : 'scale-75 -rotate-90 opacity-0'
              }`}
              aria-hidden="true"
            />
          </span>
        </LiveGlassButton>

        {/* Circular Scroll Progress Ring overlaid cleanly on trigger */}
        <svg
          className="pointer-events-none absolute inset-0 z-20 h-full w-full -rotate-90"
          viewBox="0 0 48 48"
          aria-hidden="true"
        >
          <circle
            cx="24"
            cy="24"
            r={RING_RADIUS}
            fill="none"
            stroke="rgba(255,255,255,0.08)"
            strokeWidth="1.5"
          />
          <circle
            ref={progressCircleRef}
            cx="24"
            cy="24"
            r={RING_RADIUS}
            fill="none"
            stroke={activeAccent}
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeDasharray={RING_CIRCUMFERENCE}
            strokeDashoffset={ringOffset}
            className="transition-[stroke-dashoffset,stroke] duration-150 ease-out"
          />
        </svg>

        {/* Active audio/gesture indicator dot */}
        {hasActiveFeature && !menuOpen ? (
          <span
            className="pointer-events-none absolute top-1 right-1 z-30 h-2 w-2 rounded-full"
            style={{
              backgroundColor: activeAccent,
              boxShadow: `0 0 8px ${activeAccent}`,
            }}
            aria-hidden="true"
          />
        ) : null}
      </div>
    </div>
  )
}
