import React, { useEffect, useRef, useState } from 'react'
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion'
import { PROJECTS_DATA } from '../data/projectsData'
import { Lang, MediaAsset, ProjectId } from '../types/portfolio'
import { FeaturedProjectsParticles } from './FeaturedProjectsParticles'
import { ProjectChapter } from './ProjectChapter'

export interface ProjectsShowcaseProps {
  lang: Lang
  activeProjectId?: ProjectId | null
  onJumpTo?: (selector: string) => void
  onOpenLightbox: (items: MediaAsset[], index: number) => void
  soundEnabled?: boolean
}

export const ProjectsShowcase: React.FC<ProjectsShowcaseProps> = React.memo(({
  lang,
  onOpenLightbox,
  soundEnabled = false,
}) => {
  const bannerRef = useRef<HTMLDivElement>(null)
  const viewportStageRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0.5,
    y: 0.5,
    active: false,
  })
  const pendingCoordsRef = useRef<{ x: number; y: number } | null>(null)
  const rafRef = useRef<number | null>(null)
  const prefersReducedMotion = useReducedMotion()
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() => {
    if (
      typeof window === 'undefined' ||
      typeof window.matchMedia !== 'function'
    ) {
      return false
    }
    return window.matchMedia('(max-width: 639px)').matches
  })

  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      typeof window.matchMedia !== 'function'
    ) {
      return
    }
    const mq = window.matchMedia('(max-width: 639px)')
    const syncViewport = () => setIsMobileViewport(mq.matches)
    syncViewport()
    mq.addEventListener('change', syncViewport)
    return () => mq.removeEventListener('change', syncViewport)
  }, [])

  const { scrollYProgress } = useScroll({
    target: bannerRef,
    offset: ['start end', 'end end'],
  })

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 118,
    damping: 24,
    mass: 0.38,
  })

  const titleScale = useTransform(
    smoothProgress,
    [0, 0.14, 0.36, 0.62, 0.84, 1],
    prefersReducedMotion
      ? [1, 1, 1, 1, 1, 1]
      : isMobileViewport
        ? [1.58, 1.44, 1.24, 1.09, 1, 1]
        : [4.2, 3.35, 2.25, 1.32, 1, 1],
  )
  const titleY = useTransform(
    smoothProgress,
    [0, 0.42, 0.88, 1],
    prefersReducedMotion ? [0, 0, 0, 0] : [-44, -18, 0, 0],
  )
  const titleOpacity = useTransform(
    smoothProgress,
    [0, 0.14, 0.36, 0.72, 1],
    prefersReducedMotion ? [1, 1, 1, 1, 1] : [0.16, 0.46, 0.84, 1, 1],
  )
  const kickerY = useTransform(
    smoothProgress,
    [0, 0.42, 0.86, 1],
    prefersReducedMotion ? [0, 0, 0, 0] : [-26, -12, 0, 0],
  )
  const kickerOpacity = useTransform(
    smoothProgress,
    [0, 0.24, 0.62, 0.88, 1],
    prefersReducedMotion ? [1, 1, 1, 1, 1] : [0.18, 0.48, 0.88, 1, 1],
  )

  const echoEmeraldScale = useTransform(
    smoothProgress,
    [0, 0.22, 0.46, 0.72, 0.88, 1],
    prefersReducedMotion ? [1, 1, 1, 1, 1, 1] : [4.55, 3.92, 2.74, 1.5, 1, 1],
  )
  const echoVioletScale = useTransform(
    smoothProgress,
    [0, 0.22, 0.46, 0.72, 0.88, 1],
    prefersReducedMotion ? [1, 1, 1, 1, 1, 1] : [4.38, 3.78, 2.64, 1.46, 1, 1],
  )
  const echoCyanScale = useTransform(
    smoothProgress,
    [0, 0.22, 0.46, 0.72, 0.88, 1],
    prefersReducedMotion ? [1, 1, 1, 1, 1, 1] : [4.7, 4.04, 2.82, 1.52, 1, 1],
  )
  const echoEmeraldX = useTransform(
    smoothProgress,
    [0, 0.45, 0.88, 1],
    prefersReducedMotion ? [0, 0, 0, 0] : [-46, -24, 0, 0],
  )
  const echoEmeraldY = useTransform(
    smoothProgress,
    [0, 0.45, 0.88, 1],
    prefersReducedMotion ? [0, 0, 0, 0] : [-12, -6, 0, 0],
  )
  const echoVioletX = useTransform(
    smoothProgress,
    [0, 0.45, 0.88, 1],
    prefersReducedMotion ? [0, 0, 0, 0] : [46, 24, 0, 0],
  )
  const echoVioletY = useTransform(
    smoothProgress,
    [0, 0.45, 0.88, 1],
    prefersReducedMotion ? [0, 0, 0, 0] : [12, 6, 0, 0],
  )
  const echoOpacity = useTransform(
    smoothProgress,
    [0, 0.22, 0.56, 0.88, 1],
    prefersReducedMotion ? [1, 1, 1, 1, 1] : [0.24, 0.62, 0.88, 1, 1],
  )
  const echoCyanOpacity = useTransform(
    smoothProgress,
    [0, 0.24, 0.58, 0.84, 1],
    prefersReducedMotion ? [0, 0, 0, 0, 0] : [0.22, 0.45, 0.28, 0, 0],
  )

  const apertureScale = useTransform(
    smoothProgress,
    [0, 0.45, 0.88, 1],
    prefersReducedMotion ? [1, 1, 1, 1] : [2.6, 1.55, 1, 1],
  )
  const apertureRotate = useTransform(
    smoothProgress,
    [0, 0.88, 1],
    prefersReducedMotion ? [0, 0, 0] : [-22, 0, 0],
  )
  const apertureOpacity = useTransform(
    smoothProgress,
    [0, 0.25, 0.62, 0.88, 1],
    prefersReducedMotion ? [0.12, 0.12, 0.12, 0.12, 0.12] : [0.06, 0.34, 0.26, 0.14, 0.12],
  )
  const flareScaleX = useTransform(
    smoothProgress,
    [0, 0.35, 0.65, 0.88, 1],
    prefersReducedMotion ? [0, 0, 0, 0, 0] : [1.9, 1.35, 0.75, 0.25, 0],
  )
  const flareOpacity = useTransform(
    smoothProgress,
    [0, 0.28, 0.55, 0.82, 1],
    prefersReducedMotion ? [0, 0, 0, 0, 0] : [0, 0.52, 0.34, 0.06, 0],
  )
  const scrimOpacity = useTransform(
    smoothProgress,
    [0, 0.45, 0.88, 1],
    prefersReducedMotion ? [0.32, 0.32, 0.32, 0.32] : [0.78, 0.55, 0.32, 0.32],
  )

  const particlesScale = useTransform(
    smoothProgress,
    [0, 0.88, 1],
    prefersReducedMotion ? [1, 1, 1] : [1.28, 1, 1],
  )
  const particlesOpacity = useTransform(
    smoothProgress,
    [0, 0.24, 0.75, 1],
    prefersReducedMotion ? [1, 1, 1, 1] : [0.45, 0.85, 1, 1],
  )
  const bloomScale = useTransform(
    smoothProgress,
    [0, 0.42, 0.88, 1],
    prefersReducedMotion ? [1, 1, 1, 1] : [2.4, 1.75, 1, 1],
  )
  const bloomOpacity = useTransform(
    smoothProgress,
    [0, 0.35, 0.72, 1],
    prefersReducedMotion ? [0.95, 0.95, 0.95, 0.95] : [0.22, 0.65, 0.95, 0.95],
  )
  const beamScaleX = useTransform(
    smoothProgress,
    [0, 0.4, 0.74, 0.9, 1],
    prefersReducedMotion ? [1, 1, 1, 1, 1] : [0.08, 0.32, 0.86, 1, 1],
  )
  const beamY = useTransform(
    smoothProgress,
    [0, 0.5, 0.88, 1],
    prefersReducedMotion ? [0, 0, 0, 0] : [44, 18, 0, 0],
  )
  const beamOpacity = useTransform(
    smoothProgress,
    [0, 0.35, 0.72, 0.9, 1],
    prefersReducedMotion ? [1, 1, 1, 1, 1] : [0.08, 0.38, 0.85, 1, 1],
  )

  useEffect(() => {
    return () => {
      if (rafRef.current !== null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(rafRef.current)
      }
    }
  }, [])

  const applyStageParallax = () => {
    rafRef.current = null
    const viewportStage = viewportStageRef.current
    const stage = stageRef.current
    const coords = pendingCoordsRef.current
    if (!viewportStage || !stage || !coords) return

    const rect = viewportStage.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) return

    const localX = coords.x - rect.left
    const localY = coords.y - rect.top
    pointerRef.current.x = localX
    pointerRef.current.y = localY
    pointerRef.current.active = true

    const nx = Math.min(1, Math.max(0, localX / rect.width))
    const ny = Math.min(1, Math.max(0, localY / rect.height))
    const dx = nx - 0.5
    const dy = ny - 0.5

    stage.style.setProperty('--fp-rx', `${(-dy * 6.5).toFixed(2)}deg`)
    stage.style.setProperty('--fp-ry', `${(dx * 8.0).toFixed(2)}deg`)
    stage.style.setProperty('--fp-shift-x', `${(dx * 7.5).toFixed(2)}px`)
    stage.style.setProperty('--fp-shift-y', `${(dy * 5.0).toFixed(2)}px`)
    stage.style.setProperty('--fp-gx', `${(nx * 100).toFixed(1)}%`)
    stage.style.setProperty('--fp-gy', `${(ny * 100).toFixed(1)}%`)
  }

  const handlePointerMove = (e: React.MouseEvent<HTMLDivElement>) => {
    pendingCoordsRef.current = { x: e.clientX, y: e.clientY }
    if (rafRef.current === null) {
      if (typeof requestAnimationFrame === 'function') {
        rafRef.current = requestAnimationFrame(applyStageParallax)
      } else {
        applyStageParallax()
      }
    }
  }

  const handlePointerLeave = () => {
    if (rafRef.current !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    pendingCoordsRef.current = null
    pointerRef.current.active = false

    const stage = stageRef.current
    if (!stage) return
    stage.style.setProperty('--fp-rx', '0deg')
    stage.style.setProperty('--fp-ry', '0deg')
    stage.style.setProperty('--fp-shift-x', '0px')
    stage.style.setProperty('--fp-shift-y', '0px')
    stage.style.setProperty('--fp-gx', '50%')
    stage.style.setProperty('--fp-gy', '50%')
  }

  return (
    <section id="works" className="relative z-10">
      {/* Monumental Editorial Section Opener with Interactive Canvas2D Particle Field */}
      <div
        ref={bannerRef}
        className={
          prefersReducedMotion
            ? 'relative overflow-x-clip py-24 text-center sm:py-28 lg:py-32'
            : 'relative h-[175vh] sm:h-[190vh]'
        }
      >
        <div
          ref={viewportStageRef}
          onMouseMove={handlePointerMove}
          onMouseLeave={handlePointerLeave}
          className={
            prefersReducedMotion
              ? 'relative flex w-full flex-col items-center justify-center overflow-hidden px-4 text-center sm:px-8 lg:px-12'
              : 'sticky top-0 flex h-[100svh] w-full flex-col items-center justify-center overflow-hidden px-4 text-center sm:px-8 lg:px-12'
          }
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/[0.12] to-transparent"
          />

          {/* Atmospheric contrast scrim that clears as optical focus locks */}
          <motion.div
            aria-hidden="true"
            data-glass-skip=""
            style={{ opacity: scrimOpacity }}
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent via-[#05060A]/70 to-transparent"
          />

          {/* Viewport-gated interactive bioluminescent particle field */}
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 will-change-transform"
            style={{
              scale: particlesScale,
              opacity: particlesOpacity,
            }}
          >
            <FeaturedProjectsParticles pointerRef={pointerRef} />
          </motion.div>

          {/* Optical aperture focus rings */}
          <motion.div
            aria-hidden="true"
            data-glass-skip=""
            style={{
              scale: apertureScale,
              rotate: apertureRotate,
              opacity: apertureOpacity,
            }}
            className="pointer-events-none absolute top-1/2 left-1/2 flex h-[min(78vw,640px)] w-[min(78vw,640px)] -translate-x-1/2 -translate-y-1/2 items-center justify-center will-change-transform"
          >
            <div className="h-full w-full rounded-full border border-white/[0.12]" />
            <div className="absolute h-[74%] w-[74%] rounded-full border border-dashed border-[#2EFF7B]/[0.18]" />
          </motion.div>

          {/* Mid-zoom anamorphic horizontal lens flare */}
          <motion.div
            aria-hidden="true"
            data-glass-skip=""
            style={{
              scaleX: flareScaleX,
              opacity: flareOpacity,
            }}
            className="pointer-events-none absolute top-1/2 left-1/2 h-[2px] w-[min(88vw,960px)] -translate-x-1/2 -translate-y-1/2 bg-gradient-to-r from-transparent via-[#2EFF7B]/75 to-transparent blur-[2px] will-change-transform"
          />

          {/* Ambient vertical horizon glow behind opener */}
          <div
            aria-hidden="true"
            data-glass-skip=""
            className="pointer-events-none absolute top-1/2 left-1/2 h-[320px] w-[min(860px,94vw)] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(46,255,123,0.16)_0%,rgba(139,61,255,0.14)_46%,transparent_74%)] blur-3xl"
          />

          <div
            ref={stageRef}
            style={
              {
                '--fp-rx': '0deg',
                '--fp-ry': '0deg',
                '--fp-shift-x': '0px',
                '--fp-shift-y': '0px',
                '--fp-gx': '50%',
                '--fp-gy': '50%',
                transform:
                  'perspective(1200px) rotateX(var(--fp-rx)) rotateY(var(--fp-ry))',
                transition: 'transform 0.28s cubic-bezier(0.16, 1, 0.3, 1)',
              } as React.CSSProperties
            }
            className="relative z-10 mx-auto flex max-w-6xl flex-col items-center py-2"
          >
            {/* Cursor-tracked radial bioluminescent optical bloom */}
            <motion.div
              aria-hidden="true"
              data-glass-skip=""
              className="pointer-events-none absolute -inset-x-12 -inset-y-10 -z-10 rounded-full blur-3xl will-change-transform"
              style={{
                scale: bloomScale,
                opacity: bloomOpacity,
                background:
                  'radial-gradient(circle 380px at var(--fp-gx) var(--fp-gy), rgba(46, 255, 123, 0.2), rgba(139, 61, 255, 0.14) 48%, transparent 74%)',
              }}
            />

            {/* Stacked Monumental Heading + Matched Fresnel Echo Stack */}
            <div className="relative flex flex-col items-center">
              {/* Optical Emerald Fresnel Echo Layer */}
              <motion.div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 hidden sm:block will-change-transform"
                style={{
                  x: echoEmeraldX,
                  y: echoEmeraldY,
                  scale: echoEmeraldScale,
                  opacity: echoOpacity,
                }}
              >
                <div
                  className="display-safe flex h-full w-full flex-col items-center justify-center font-display uppercase text-[#2EFF7B]/[0.16] blur-[1px] select-none"
                  style={{
                    transform:
                      'translate3d(calc(var(--fp-shift-x) * -0.85), calc(var(--fp-shift-y) * -0.65), 0)',
                    transition: 'transform 0.28s cubic-bezier(0.16, 1, 0.3, 1)',
                  }}
                >
                  <span className="mb-2 block text-[clamp(1.2rem,3vw,2.55rem)] leading-none font-bold tracking-[0.28em]">
                    FEATURED
                  </span>
                  <span className="block text-[clamp(2.25rem,8.2vw,7.25rem)] leading-[0.88] font-extrabold tracking-[-0.04em]">
                    PROJECTS
                  </span>
                </div>
              </motion.div>

              {/* Optical Violet Fresnel Echo Layer */}
              <motion.div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 hidden sm:block will-change-transform"
                style={{
                  x: echoVioletX,
                  y: echoVioletY,
                  scale: echoVioletScale,
                  opacity: echoOpacity,
                }}
              >
                <div
                  className="display-safe flex h-full w-full flex-col items-center justify-center font-display uppercase text-[#8B3DFF]/[0.18] blur-[1.2px] select-none"
                  style={{
                    transform:
                      'translate3d(calc(var(--fp-shift-x) * 0.85), calc(var(--fp-shift-y) * 0.65), 0)',
                    transition: 'transform 0.28s cubic-bezier(0.16, 1, 0.3, 1)',
                  }}
                >
                  <span className="mb-2 block text-[clamp(1.2rem,3vw,2.55rem)] leading-none font-bold tracking-[0.28em]">
                    FEATURED
                  </span>
                  <span className="block text-[clamp(2.25rem,8.2vw,7.25rem)] leading-[0.88] font-extrabold tracking-[-0.04em]">
                    PROJECTS
                  </span>
                </div>
              </motion.div>

              {/* Optical Cyan Prism Ghost Layer (chromatic dispersion during pullback) */}
              <motion.div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 hidden sm:block will-change-transform"
                style={{
                  y: echoEmeraldY,
                  scale: echoCyanScale,
                  opacity: echoCyanOpacity,
                }}
              >
                <div
                  className="display-safe flex h-full w-full flex-col items-center justify-center font-display uppercase text-[#38BDF8]/[0.2] blur-[1.6px] select-none"
                  style={{
                    transform:
                      'translate3d(calc(var(--fp-shift-x) * -0.45), calc(var(--fp-shift-y) * 0.45), 0)',
                    transition: 'transform 0.28s cubic-bezier(0.16, 1, 0.3, 1)',
                  }}
                >
                  <span className="mb-2 block text-[clamp(1.2rem,3vw,2.55rem)] leading-none font-bold tracking-[0.28em]">
                    FEATURED
                  </span>
                  <span className="block text-[clamp(2.25rem,8.2vw,7.25rem)] leading-[0.88] font-extrabold tracking-[-0.04em]">
                    PROJECTS
                  </span>
                </div>
              </motion.div>

              {/* Main Stacked Monumental Heading */}
              <motion.h2
                style={{
                  scale: titleScale,
                  y: titleY,
                  opacity: titleOpacity,
                }}
                className="display-safe relative origin-center font-display uppercase will-change-transform"
              >
                <motion.span
                  style={{
                    y: kickerY,
                    opacity: kickerOpacity,
                  }}
                  className="featured-title-kicker mb-2 block text-[clamp(1.2rem,3vw,2.55rem)] leading-none font-bold tracking-[0.28em]"
                >
                  FEATURED
                </motion.span>{' '}
                <span className="featured-title-fluid block text-[clamp(2.25rem,8.2vw,7.25rem)] leading-[0.88] font-extrabold tracking-[-0.04em]">
                  PROJECTS
                </span>
              </motion.h2>
            </div>

            {/* Luminous Centered Horizon Filament */}
            <motion.div
              aria-hidden="true"
              data-glass-skip=""
              style={{
                scaleX: beamScaleX,
                y: beamY,
                opacity: beamOpacity,
              }}
              className="relative mt-7 h-px w-full max-w-md origin-center overflow-hidden"
            >
              <div className="h-full w-full bg-gradient-to-r from-transparent via-[#2EFF7B]/75 to-transparent opacity-80" />
              <div
                className="absolute inset-0 bg-gradient-to-r from-transparent via-white/85 to-transparent opacity-60"
                style={{
                  maskImage:
                    'linear-gradient(90deg, transparent 22%, black 50%, transparent 78%)',
                  WebkitMaskImage:
                    'linear-gradient(90deg, transparent 22%, black 50%, transparent 78%)',
                }}
              />
              <div className="featured-beam-sweep absolute top-0 left-0 h-full w-28 bg-gradient-to-r from-transparent via-[#A855F7] to-white shadow-[0_0_12px_#2EFF7B]" />
            </motion.div>
          </div>
        </div>
      </div>

      {/* Render all portfolio projects in curated presentation order */}
      {PROJECTS_DATA.map((project) => (
        <ProjectChapter
          key={project.id}
          project={project}
          lang={lang}
          onOpenLightbox={onOpenLightbox}
          soundEnabled={soundEnabled}
        />
      ))}
    </section>
  )
})
