import React, { useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import { ArrowDown, ArrowUpRight } from 'lucide-react'
import { BEHANCE_EXACT_URL, PROFILE_DATA } from '../data/profileData'
import { PROJECTS_DATA } from '../data/projectsData'
import { Lang } from '../types/portfolio'
import { IntroCurtain } from './IntroCurtain'
import { Magnetic } from './Magnetic'

export interface HeroSectionProps {
  lang: Lang
  onJumpTo: (selector: string) => void
}

const TITLE_LINES = [
  'PORTFOLIO',
  'SPATIAL SYSTEMS &',
  'CREATIVE TECHNOLOGY',
] as const

export const HeroSection: React.FC<HeroSectionProps> = ({ lang, onJumpTo }) => {
  const totalCount = String(PROJECTS_DATA.length).padStart(2, '0')
  const sectionRef = useRef<HTMLElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const rafRef = useRef<number | null>(null)
  const pointerRef = useRef<{ x: number; y: number } | null>(null)

  useEffect(() => {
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
    if (!section || !stage || !coords) return

    const rect = section.getBoundingClientRect()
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
      className="relative flex min-h-screen flex-col justify-between overflow-x-clip px-4 pt-16 pb-16 sm:px-8 sm:pt-20 sm:pb-12 lg:px-12"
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
          transition={{ duration: 0.55, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
          className="mb-6 flex items-center justify-center gap-3"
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

          {/* Subtle emerald Fresnel refraction echo layer */}
          <div
            aria-hidden="true"
            className="display-safe pointer-events-none absolute inset-0 flex flex-col items-center justify-center py-2 font-display text-[clamp(2.05rem,5.2vw,4.75rem)] leading-[0.94] font-extrabold tracking-[-0.035em] text-[#2EFF7B]/[0.18] blur-[1px] select-none"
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
            className="display-safe pointer-events-none absolute inset-0 flex flex-col items-center justify-center py-2 font-display text-[clamp(2.05rem,5.2vw,4.75rem)] leading-[0.94] font-extrabold tracking-[-0.035em] text-[#8B3DFF]/[0.2] blur-[1.2px] select-none"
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
          <h1 className="display-safe relative z-10 font-display text-[clamp(2.05rem,5.2vw,4.75rem)] leading-[0.94] font-extrabold tracking-[-0.035em] text-white">
            <motion.span
              initial={{ opacity: 0, y: 26, filter: 'blur(10px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              transition={{
                duration: 0.72,
                delay: 0.1,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="hero-title-specular block"
            >
              PORTFOLIO
            </motion.span>{' '}
            <motion.span
              initial={{ opacity: 0, y: 28, filter: 'blur(12px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              transition={{
                duration: 0.78,
                delay: 0.18,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="hero-title-fluid block"
            >
              SPATIAL SYSTEMS &amp;
            </motion.span>{' '}
            <motion.span
              initial={{ opacity: 0, y: 30, filter: 'blur(12px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              transition={{
                duration: 0.82,
                delay: 0.26,
                ease: [0.22, 1, 0.36, 1],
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
          transition={{ duration: 0.65, delay: 0.32, ease: [0.22, 1, 0.36, 1] }}
          className="mt-8 flex flex-col items-center sm:mt-9"
        >
          <span
            className="mb-4 h-px w-16 bg-gradient-to-r from-transparent via-[#2EFF7B]/75 to-transparent"
            aria-hidden="true"
          />
          <p className="font-sans text-lg font-bold tracking-[0.16em] text-white uppercase sm:text-xl">
            {PROFILE_DATA.fullName.toUpperCase()}
          </p>
          <p className="mt-1.5 font-mono text-[11px] leading-relaxed tracking-[0.16em] text-zinc-300/90 sm:text-xs">
            {PROFILE_DATA.headlineTag[lang]}
          </p>
        </motion.div>

        {/* Tactile Magnetic CTAs */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.38, ease: [0.22, 1, 0.36, 1] }}
          className="mt-8 flex flex-wrap items-center justify-center gap-3 sm:mt-10"
        >
          <Magnetic strength={0.26}>
            <button
              type="button"
              onClick={() => onJumpTo('#works')}
              data-cursor="WORKS"
              className="group inline-flex items-center gap-2.5 rounded-xl bg-[#2EFF7B] px-6 py-3.5 font-sans text-sm font-bold tracking-wide text-[#05060A] shadow-[0_0_30px_rgba(46,255,123,0.32)] transition duration-300 hover:bg-[#57ff96] hover:shadow-[0_0_40px_rgba(46,255,123,0.5)]"
            >
              <span>
                {lang === 'en'
                  ? `Explore ${totalCount} Selected Works`
                  : `Explorar ${totalCount} Obras`}
              </span>
              <ArrowDown className="h-4 w-4 transition-transform duration-300 group-hover:translate-y-0.5" />
            </button>
          </Magnetic>

          <Magnetic strength={0.22}>
            <a
              href={BEHANCE_EXACT_URL}
              target="_blank"
              rel="noopener noreferrer"
              data-cursor="OPEN"
              className="group inline-flex items-center gap-1.5 rounded-xl border border-white/[0.14] bg-[#080B13]/60 px-5 py-3.5 font-mono text-xs font-semibold tracking-wider text-zinc-200 backdrop-blur-md transition duration-300 hover:border-[#2EFF7B]/55 hover:text-white"
            >
              <span>Behance</span>
              <ArrowUpRight className="h-4 w-4 text-[#2EFF7B] transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </a>
          </Magnetic>
        </motion.div>
      </div>

      {/* Minimal Bottom Scroll Prompt */}
      <div className="relative z-10 mx-auto mt-10 flex w-full max-w-5xl items-center justify-center pt-4 font-mono text-[10.5px] tracking-[0.16em] text-zinc-400 uppercase">
        <button
          type="button"
          onClick={() => onJumpTo('#practice')}
          data-cursor="SCROLL"
          className="group inline-flex items-center gap-2 text-zinc-200 transition hover:text-[#2EFF7B]"
        >
          <span className="flex h-5 w-5 items-center justify-center rounded-full border border-white/20 transition group-hover:border-[#2EFF7B]">
            <ArrowDown className="h-3 w-3 animate-bounce" />
          </span>
          <span>{lang === 'en' ? 'SCROLL TO BEGIN' : 'DESLIZA PARA INICIAR'}</span>
        </button>
      </div>
    </section>
  )
}
