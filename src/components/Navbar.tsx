import React, { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowUp, ArrowUpRight, SlidersHorizontal, X } from 'lucide-react'
import { GlassTabs } from '@/components/liquid-glass'
import { PROJECTS_DATA } from '../data/projectsData'
import { Lang, ProjectData } from '../types/portfolio'
import { AmbientToggle } from './AmbientToggle'
import { GestureToggle } from './GestureToggle'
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
  scrollProgress = 0,
  soundEnabled = false,
  onToggleSound,
  gestureEnabled = false,
  onToggleGesture,
}) => {
  const [menuOpen, setMenuOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const totalCount = String(PROJECTS_DATA.length).padStart(2, '0')
  const activeAccent = activeProject?.theme.accentHex || '#2EFF7B'
  const clampedProgress = Number.isFinite(scrollProgress)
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
      }
    }
    const handlePointerDown = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setMenuOpen(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('mousedown', handlePointerDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('mousedown', handlePointerDown)
    }
  }, [menuOpen])

  const handleNavClick = (href: string) => {
    setMenuOpen(false)
    onJumpTo(href)
  }

  const ringRadius = 22
  const ringCircumference = 2 * Math.PI * ringRadius
  const ringOffset = ringCircumference * (1 - clampedProgress)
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
              accentHex={activeAccent}
              tint={0.48}
              blur={6}
              className="w-[260px] rounded-2xl p-3 text-zinc-100"
            >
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
                        className="h-3.5 w-3.5 text-zinc-400 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white"
                        style={{ color: isActive ? activeAccent : undefined }}
                      />
                    </button>
                  )
                })}
              </div>

              {/* Divider */}
              <div className="my-2.5 h-px bg-white/[0.12]" aria-hidden="true" />

              {/* Essential Controls: Audio + Gestures + Liquid Glass Language Tabs + Top */}
              <div className="flex flex-col gap-2 px-1">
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
                      aria-label={lang === 'en' ? 'Back to top' : 'Volver arriba'}
                      title={lang === 'en' ? 'Back to top' : 'Volver arriba'}
                      className="inline-flex h-8 items-center gap-1 rounded-full border border-white/[0.14] bg-white/[0.06] px-2.5 font-mono text-[10px] font-semibold tracking-wider text-zinc-200 uppercase transition hover:border-white/30 hover:text-white"
                    >
                      <ArrowUp className="h-3 w-3" />
                      <span>{lang === 'en' ? 'Top' : 'Inicio'}</span>
                    </button>
                  ) : null}
                </div>
              </div>
            </LiquidGlassPanel>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Bottom-Right Liquid Glass Floating Trigger Button with Scroll Progress Ring */}
      <div className="relative flex h-12 w-12 items-center justify-center">
        <LiveGlassButton
          material="clear"
          tint={0.5}
          pull={false}
          onClick={() => setMenuOpen((v) => !v)}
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
          <span className="relative flex h-4 w-4 items-center justify-center">
            <SlidersHorizontal
              className={`absolute h-4 w-4 transition-all duration-200 ${
                menuOpen
                  ? 'scale-75 rotate-90 opacity-0'
                  : 'scale-100 rotate-0 opacity-100'
              }`}
              aria-hidden="true"
            />
            <X
              className={`absolute h-4 w-4 transition-all duration-200 ${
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
            r={ringRadius}
            fill="none"
            stroke="rgba(255,255,255,0.08)"
            strokeWidth="1.5"
          />
          <circle
            cx="24"
            cy="24"
            r={ringRadius}
            fill="none"
            stroke={activeAccent}
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeDasharray={ringCircumference}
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
