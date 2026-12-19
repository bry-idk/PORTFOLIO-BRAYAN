import React, { useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import { ArrowDown, ArrowUpRight } from 'lucide-react'
import {
  BEHANCE_EXACT_URL,
  LINKEDIN_EXACT_URL,
  PROFILE_DATA,
} from '../data/profileData'
import { PROJECTS_DATA } from '../data/projectsData'
import { Lang } from '../types/portfolio'
import { IntroCurtain } from './IntroCurtain'
import { LiveGlassButton } from './LiveGlassButton'

export interface HeroSectionProps {
  lang: Lang
  onJumpTo: (selector: string) => void
}

const TITLE_LINES = [
  'PORTFOLIO',
  'SPATIAL SYSTEMS &',
  'CREATIVE TECHNOLOGY',
] as const

export const HeroSection: React.FC<HeroSectionProps> = React.memo(({ lang, onJumpTo }) => {
  const totalCount = String(PROJECTS_DATA.length).padStart(2, '0')
  const sectionRef = useRef<HTMLElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const rafRef = useRef<number | null>(null)
  const pointerRef = useRef<{ x: number; y: number } | null>(null)
  const rectRef = useRef<DOMRect | null>(null)
  const rectDirtyRef = useRef(true)
  const reducedMotionRef = useRef(false)

  useEffect(() => {
    const markRectDirty = () => {
      rectDirtyRef.current = true
    }

    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
      reducedMotionRef.current = mq.matches
      const onMotionChange = (e: MediaQueryListEvent) => {
        reducedMotionRef.current = e.matches
      }
      mq.addEventListener?.('change', onMotionChange)

      let ro: ResizeObserver | null = null
      if (typeof ResizeObserver !== 'undefined' && sectionRef.current) {
        ro = new ResizeObserver(markRectDirty)
        ro.observe(sectionRef.current)
      }
      window.addEventListener('resize', markRectDirty, { passive: true })
      window.addEventListener('scroll', markRectDirty, { passive: true })

      return () => {
        mq.removeEventListener?.('change', onMotionChange)
        ro?.disconnect()
        window.removeEventListener('resize', markRectDirty)
        window.removeEventListener('scroll', markRectDirty)
        if (rafRef.current !== null && typeof cancelAnimationFrame === 'function') {
          cancelAnimationFrame(rafRef.current)
        }
      }
    }

    return () => {
      if (rafRef.current !== null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(rafRef.current)
      }
    }
  }, [])

  const applySpatialOpticalShift = () => {
    rafRef.current = null
    const section = sectionRef.current
    const stage = stageRef.current
    const coords = pointerRef.current
    if (!section || !stage || !coords || reducedMotionRef.current) return

    if (rectDirtyRef.current || !rectRef.current) {
      rectRef.current = section.getBoundingClientRect()
      rectDirtyRef.current = false
    }
    const rect = rectRef.current
    if (rect.width <= 0 || rect.height <= 0) return

    const nx = Math.min(1, Math.max(0, (coords.x - rect.left) / rect.width))
    const ny = Math.min(1, Math.max(0, (coords.y - rect.top) / rect.height))
    const dx = nx - 0.5
    const dy = ny - 0.5

    const rx = (-dy * 7).toFixed(2)
    const ry = (dx * 8.5).toFixed(2)
    const shiftX = (dx * 7).toFixed(2)
    const shiftY = (dy * 5).toFixed(2)

    stage.style.setProperty('--hero-rx', `${rx}deg`)
    stage.style.setProperty('--hero-ry', `${ry}deg`)
    stage.style.setProperty('--hero-shift-x', `${shiftX}px`)
    stage.style.setProperty('--hero-shift-y', `${shiftY}px`)
    stage.style.setProperty('--hero-gx', `${(nx * 100).toFixed(1)}%`)
    stage.style.setProperty('--hero-gy', `${(ny * 100).toFixed(1)}%`)
  }

  const handlePointerMove = (e: React.MouseEvent<HTMLElement>) => {
    if (reducedMotionRef.current) return
    pointerRef.current = { x: e.clientX, y: e.clientY }
    if (rafRef.current === null) {
      if (typeof requestAnimationFrame === 'function') {
        rafRef.current = requestAnimationFrame(applySpatialOpticalShift)
      } else {
        applySpatialOpticalShift()
      }
    }
  }

  const handlePointerLeave = () => {
    if (rafRef.current !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    pointerRef.current = null
    const stage = stageRef.current
    if (!stage) return
    stage.style.setProperty('--hero-rx', '0deg')
    stage.style.setProperty('--hero-ry', '0deg')
    stage.style.setProperty('--hero-shift-x', '0px')
    stage.style.setProperty('--hero-shift-y', '0px')
    stage.style.setProperty('--hero-gx', '50%')
    stage.style.setProperty('--hero-gy', '50%')
  }

  return (
    <section
      ref={sectionRef}
      id="hero"
      onMouseMove={handlePointerMove}
      onMouseLeave={handlePointerLeave}
      className="relative flex min-h-[100dvh] flex-col justify-between overflow-x-clip px-4 pt-12 pb-8 sm:px-8 sm:pt-14 sm:pb-10 lg:px-12"
    >
      {/* Fast non-blocking editorial curtain reveal */}
      <IntroCurtain lang={lang} />

      {/* Subtle halftone top field + radial obsidian legibility scrim over live WebGL */}
      <div
        className="halftone-grid pointer-events-none absolute inset-x-0 top-0 h-48 opacity-35"
        aria-hidden="true"
      />
      <div
        className="hero-legibility-scrim pointer-events-none absolute inset-0"
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 flex-col items-center justify-center text-center">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
          className="mb-4 flex items-center justify-center gap-3 sm:mb-5"
        >
          <span
            className="h-px w-8 bg-gradient-to-r from-transparent to-[#2EFF7B]/85"
            aria-hidden="true"
          />
          <p className="font-mono text-[11px] font-semibold tracking-[0.3em] text-zinc-200 uppercase sm:text-xs">
            {PROFILE_DATA.greeting[lang]}
          </p>
          <span
            className="h-px w-8 bg-gradient-to-l from-transparent to-[#2EFF7B]/85"
            aria-hidden="true"
          />
        </motion.div>

        {/* Interactive Spatial & Chromatic-Refraction Monumental Title Stage */}
        <div
          ref={stageRef}
          style={
            {
              '--hero-rx': '0deg',
              '--hero-ry': '0deg',
              '--hero-shift-x': '0px',
              '--hero-shift-y': '0px',
              '--hero-gx': '50%',
              '--hero-gy': '50%',
            } as React.CSSProperties
          }
          className="hero-title-stage relative w-full max-w-7xl py-2"
        >
          {/* Cursor-tracked bioluminescent optical bloom behind typography */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-x-10 -inset-y-12 -z-10 rounded-full opacity-90 blur-3xl transition-opacity duration-500"
            style={{
              background:
                'radial-gradient(circle 420px at var(--hero-gx) var(--hero-gy), rgba(46, 255, 123, 0.18), rgba(139, 61, 255, 0.11) 46%, transparent 74%)',
            }}
          />

          {/* Subtle emerald Fresnel refraction echo layer (desktop/tablet so mobile wraps stay crisp) */}
          <div
            aria-hidden="true"
            className="display-safe pointer-events-none absolute inset-0 hidden flex-col items-center justify-center py-2 font-display text-[clamp(1.42rem,5.0vw,4.75rem)] leading-[0.94] font-extrabold tracking-[-0.035em] text-[#2EFF7B]/[0.18] blur-[1px] select-none sm:flex"
            style={{
              transform:
                'translate3d(calc(var(--hero-shift-x) * -0.9), calc(var(--hero-shift-y) * -0.7), 0)',
              transition: 'transform 0.24s cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            {TITLE_LINES.map((line) => (
              <span key={`em-${line}`} className="block">
                {line}
              </span>
            ))}
          </div>

          {/* Subtle violet Fresnel refraction echo layer */}
          <div
            aria-hidden="true"
            className="display-safe pointer-events-none absolute inset-0 hidden flex-col items-center justify-center py-2 font-display text-[clamp(1.42rem,5.0vw,4.75rem)] leading-[0.94] font-extrabold tracking-[-0.035em] text-[#8B3DFF]/[0.2] blur-[1.2px] select-none sm:flex"
            style={{
              transform:
                'translate3d(calc(var(--hero-shift-x) * 0.9), calc(var(--hero-shift-y) * 0.7), 0)',
              transition: 'transform 0.24s cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            {TITLE_LINES.map((line) => (
              <span key={`vi-${line}`} className="block">
                {line}
              </span>
            ))}
          </div>

          {/* Primary Sharp Monumental Heading */}
          <h1 className="display-safe relative z-10 font-display text-[clamp(1.42rem,5.0vw,4.75rem)] leading-[0.94] font-extrabold tracking-[-0.035em] text-white">
            <motion.span
              initial={{ opacity: 0, y: 26 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.72,
                delay: 0.1,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="hero-title-specular block"
            >
              PORTFOLIO
            </motion.span>{' '}
            <motion.span
              initial={{ opacity: 0, y: 28 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.78,
                delay: 0.18,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="hero-title-fluid block"
            >
              SPATIAL SYSTEMS &amp;
            </motion.span>{' '}
            <motion.span
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.82,
                delay: 0.26,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="hero-title-chrome block"
            >
              CREATIVE TECHNOLOGY
            </motion.span>
          </h1>
        </div>

        {/* Artist Identity Lockup */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.94, delay: 0.32, ease: [0.16, 1, 0.3, 1] }}
          className="mt-6 flex max-w-2xl flex-col items-center sm:mt-7"
        >
          <span
            className="mb-3.5 h-px w-16 bg-gradient-to-r from-transparent via-[#2EFF7B]/75 to-transparent"
            aria-hidden="true"
          />
          <p className="font-sans text-lg font-bold tracking-[0.16em] text-white uppercase sm:text-xl">
            {PROFILE_DATA.fullName.toUpperCase()}
          </p>
          <p className="mt-1.5 text-balance font-mono text-[11px] leading-relaxed tracking-[0.15em] text-zinc-300/90 sm:text-xs">
            {PROFILE_DATA.headlineTag[lang]}
          </p>
        </motion.div>

        {/* Tactile Liquid Glass CTAs */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.94, delay: 0.38, ease: [0.16, 1, 0.3, 1] }}
          className="mt-6 flex flex-wrap items-center justify-center gap-3.5 sm:mt-8 sm:gap-4"
        >
          <LiveGlassButton
            material="tinted"
            size="lg"
            onClick={() => onJumpTo('#works')}
            icon={<ArrowDown className="h-4 w-4" />}
            iconPosition="end"
            data-cursor="WORKS"
            className="bg-[#2EFF7B] font-sans text-sm font-bold tracking-wide text-[#05060A] shadow-[0_0_32px_rgba(46,255,123,0.34)]"
          >
            {lang === 'en'
              ? `Explore ${totalCount} Selected Works`
              : `Explorar ${totalCount} Obras`}
          </LiveGlassButton>

          <LiveGlassButton
            asChild
            material="clear"
            size="lg"
            tint={0.14}
            icon={<ArrowUpRight className="h-4 w-4 text-[#2EFF7B]" />}
            iconPosition="end"
            className="font-mono text-xs font-semibold tracking-wider text-zinc-100"
          >
            <a
              href={BEHANCE_EXACT_URL}
              target="_blank"
              rel="noopener noreferrer"
              data-cursor="OPEN"
            >
              Behance
            </a>
          </LiveGlassButton>

          <LiveGlassButton
            asChild
            material="clear"
            size="lg"
            tint={0.14}
            icon={<ArrowUpRight className="h-4 w-4 text-[#2EFF7B]" />}
            iconPosition="end"
            className="font-mono text-xs font-semibold tracking-wider text-zinc-100"
          >
            <a
              href={LINKEDIN_EXACT_URL}
              target="_blank"
              rel="noopener noreferrer"
              data-cursor="OPEN"
            >
              LinkedIn
            </a>
          </LiveGlassButton>
        </motion.div>
      </div>

      {/* Minimal Bottom Scroll Prompt */}
      <div className="relative z-10 mx-auto mt-6 flex w-full max-w-5xl items-center justify-center pt-2 font-mono text-[10.5px] tracking-[0.16em] text-zinc-400 uppercase">
        <button
          type="button"
          onClick={() => onJumpTo('#practice')}
          data-cursor="SCROLL"
          className="group inline-flex items-center gap-2 text-zinc-200 transition hover:text-[#2EFF7B]"
        >
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-white/20 transition group-hover:border-[#2EFF7B]">
            <ArrowDown className="h-3.5 w-3.5 shrink-0 animate-bounce" aria-hidden="true" />
          </span>
          <span>{lang === 'en' ? 'SCROLL TO BEGIN' : 'DESLIZA PARA INICIAR'}</span>
        </button>
      </div>
    </section>
  )
})
