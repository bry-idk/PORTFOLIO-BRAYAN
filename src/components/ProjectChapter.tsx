import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react'
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import {
  Award,
  ChevronDown,
  ChevronUp,
  Cpu,
  Layers,
  Monitor,
} from 'lucide-react'
import { PROFILE_DATA } from '../data/profileData'
import { Lang, MediaAsset, ProjectData } from '../types/portfolio'
import { mediaUrl } from '../utils/mediaUrl'
import { LiquidGlassPanel } from './LiquidGlassPanel'
import { PanelTitle } from './PanelTitle'
import { ShaderImagePortal } from './ShaderImagePortal'
import { SoftwareIconBadge } from './SoftwareIconBadge'
import { SognoShowcase } from './SognoShowcase'
import { VideoPlayer } from './VideoPlayer'

const InteractiveProjectLab = lazy(() =>
  import('./webgl/InteractiveProjectLab').then((m) => ({
    default: m.InteractiveProjectLab,
  }))
)

const PalenqueScrollytellingStage = lazy(() =>
  import('./webgl/PalenqueScrollytellingStage').then((m) => ({
    default: m.PalenqueScrollytellingStage,
  }))
)
const ReminiscenciaCRTStage = lazy(() =>
  import('./webgl/ReminiscenciaCRTStage').then((m) => ({
    default: m.ReminiscenciaCRTStage,
  }))
)

gsap.registerPlugin(ScrollTrigger)

export interface ProjectChapterProps {
  project: ProjectData
  lang: Lang
  onOpenLightbox: (items: MediaAsset[], index: number) => void
  soundEnabled?: boolean
}

export const ProjectChapter: React.FC<ProjectChapterProps> = React.memo(({
  project,
  lang,
  onOpenLightbox,
  soundEnabled = false,
}) => {
  const [showArchiveExtras, setShowArchiveExtras] = useState(false)
  const articleRef = useRef<HTMLElement>(null)
  const headerRef = useRef<HTMLElement>(null)
  const watermarkRef = useRef<HTMLDivElement>(null)
  const coverRef = useRef<HTMLDivElement>(null)
  const prefersReducedMotion = useReducedMotion()

  const { scrollYProgress: headerScrollProgress } = useScroll({
    target: headerRef,
    offset: ['start end', 'center 42%'],
  })
  const smoothHeaderProgress = useSpring(headerScrollProgress, {
    stiffness: 135,
    damping: 24,
    mass: 0.35,
  })
  const titleZoomScale = useTransform(
    smoothHeaderProgress,
    [0, 0.55, 1],
    prefersReducedMotion ? [1, 1, 1] : [1.34, 1.07, 1],
  )
  const titleZoomY = useTransform(
    smoothHeaderProgress,
    [0, 1],
    prefersReducedMotion ? [0, 0] : [-18, 0],
  )
  const titleZoomOpacity = useTransform(
    smoothHeaderProgress,
    [0, 0.35, 1],
    prefersReducedMotion ? [1, 1, 1] : [0.24, 0.82, 1],
  )
  const headerGlowScale = useTransform(
    smoothHeaderProgress,
    [0, 1],
    prefersReducedMotion ? [1, 1] : [1.45, 1],
  )
  const headerGlowOpacity = useTransform(
    smoothHeaderProgress,
    [0, 1],
    prefersReducedMotion ? [1, 1] : [0.32, 1],
  )
  const headerRingScale = useTransform(
    smoothHeaderProgress,
    [0, 1],
    prefersReducedMotion ? [1, 1] : [1.52, 1],
  )
  const headerRingRotate = useTransform(
    smoothHeaderProgress,
    [0, 1],
    prefersReducedMotion ? [0, 0] : [-12, 0],
  )
  const headerRingOpacity = useTransform(
    smoothHeaderProgress,
    [0, 0.48, 1],
    prefersReducedMotion ? [0.14, 0.14, 0.14] : [0.05, 0.28, 0.14],
  )
  const dividerScaleX = useTransform(
    smoothHeaderProgress,
    [0, 0.45, 1],
    prefersReducedMotion ? [1, 1, 1] : [0.18, 0.62, 1],
  )
  const dividerOpacity = useTransform(
    smoothHeaderProgress,
    [0, 1],
    prefersReducedMotion ? [0.6, 0.6] : [0.18, 0.6],
  )

  const linkedAwards = useMemo(
    () =>
      PROFILE_DATA.awards.filter((a) => project.awardRefs?.includes(a.id)),
    [project.awardRefs]
  )

  const mediaMap = useMemo(
    () => new Map(project.gallery.map((m) => [m.id, m])),
    [project.gallery]
  )
  const isEvenOrder = project.order % 2 === 0

  const { primaryVideo, remainingVideos, hasPortraitVideos } = useMemo(() => {
    const vMap = new Map(project.videos.map((v) => [v.id, v]))
    const primaryVideoIdByProject: Partial<Record<ProjectData['id'], string>> = {
      'cronicas-de-palenque': 'palenque-main',
      'kane-no-hibiki': 'kane-video-main',
      reminiscencia: 'rem-gameplay',
      vestigio: 'ves-hand-tracking',
    }
    const primaryId = primaryVideoIdByProject[project.id]
    const primary = primaryId ? vMap.get(primaryId) : undefined

    const usedVideoIds = new Set<string>()
    if (primary) usedVideoIds.add(primary.id)
    project.chapters.forEach((ch) => {
      if (ch.videoId) usedVideoIds.add(ch.videoId)
      ch.videoIds?.forEach((id) => usedVideoIds.add(id))
    })
    const remaining = project.videos.filter((v) => !usedVideoIds.has(v.id))
    return {
      primaryVideo: primary,
      remainingVideos: remaining,
      hasPortraitVideos: remaining.some((video) => video.aspect === 'portrait'),
    }
  }, [project.id, project.videos, project.chapters])

  const videoMap = useMemo(
    () => new Map(project.videos.map((v) => [v.id, v])),
    [project.videos]
  )

  const { folderExtras, remainingPdfStills } = useMemo(() => {
    const extras = project.gallery.filter((g) => g.group === 'folder-extra')
    const pdfOrPrimary = project.gallery.filter(
      (g) => g.group !== 'folder-extra'
    )
    const usedIds = new Set<string>()
    project.chapters.forEach((ch) =>
      ch.mediaIds?.forEach((id) => usedIds.add(id))
    )
    return {
      folderExtras: extras,
      remainingPdfStills: pdfOrPrimary.filter((m) => !usedIds.has(m.id)),
    }
  }, [project.gallery, project.chapters])

  // Subtle museum-grade GSAP ScrollTrigger parallax & editorial motion
  // Respects prefers-reduced-motion, cleans up via gsap.context(), and never hides content at opacity: 0
  useEffect(() => {
    const el = articleRef.current
    if (!el || typeof window === 'undefined') return

    const prefersReduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReduced) return

    // Skip in headless/jsdom environments where layout dimensions are 0
    if (el.getBoundingClientRect().height <= 0) return

    const ctx = gsap.context(() => {
      if (watermarkRef.current) {
        gsap.fromTo(
          watermarkRef.current,
          { y: -28 },
          {
            y: 38,
            ease: 'none',
            scrollTrigger: {
              trigger: el,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.6,
            },
          }
        )
      }

      if (coverRef.current) {
        gsap.fromTo(
          coverRef.current,
          { y: 18 },
          {
            y: -18,
            ease: 'none',
            scrollTrigger: {
              trigger: coverRef.current,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.5,
            },
          }
        )
      }
    }, articleRef)

    return () => ctx.revert()
  }, [])

  const openAssetInFullGallery = (assetId: string) => {
    const idx = project.gallery.findIndex((g) => g.id === assetId)
    onOpenLightbox(project.gallery, idx >= 0 ? idx : 0)
  }

  const showcaseGallerySection =
    remainingPdfStills.length > 0 ? (
      <div className="mt-12 border-t border-white/[0.08] pt-8 sm:mt-14 sm:pt-10">
        <div className="mb-6 flex items-center justify-between">
          <h3 className="font-mono text-[11px] font-bold tracking-[0.24em] text-zinc-400 uppercase">
            {project.galleryFirst
              ? lang === 'en'
                ? 'IN-GAME CAPTURES & VISUAL SHOWCASE'
                : 'CAPTURAS DEL JUEGO Y GALERÍA VISUAL'
              : lang === 'en'
                ? 'VISUAL SHOWCASE SEQUENCE'
                : 'SECUENCIA VISUAL DE EXHIBICIÓN'}
          </h3>
          <span className="font-mono text-xs text-zinc-500">
            {remainingPdfStills.length}{' '}
            {lang === 'en' ? 'FRAMES' : 'CUADROS'}
          </span>
        </div>

        {project.id === 'notas-y-colores' && remainingPdfStills.length === 5 ? (
          <div className="space-y-4">
            <div className="grid items-start gap-3 lg:grid-cols-[2.08fr_1fr] lg:gap-4">
              <ShaderImagePortal
                asset={remainingPdfStills[0]}
                lang={lang}
                accentHex={project.theme.accentHex}
                aspect="panoramic"
                showCaptionBar={false}
                showBadge={false}
                priority
                onOpen={() => openAssetInFullGallery(remainingPdfStills[0].id)}
              />
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1 lg:grid-rows-2 lg:gap-4">
                {remainingPdfStills.slice(1, 3).map((asset, idx) => (
                  <ShaderImagePortal
                    key={asset.id}
                    asset={asset}
                    lang={lang}
                    accentHex={idx === 0 ? project.theme.secondaryHex : project.theme.tertiaryHex}
                    aspect="panoramic"
                    showCaptionBar={false}
                    showBadge={false}
                    priority
                    onOpen={() => openAssetInFullGallery(asset.id)}
                  />
                ))}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:gap-4">
              {remainingPdfStills.slice(3).map((asset, idx) => (
                <ShaderImagePortal
                  key={asset.id}
                  asset={asset}
                  lang={lang}
                  accentHex={idx === 0 ? project.theme.accentHex : project.theme.secondaryHex}
                  aspect="panoramic"
                  showCaptionBar={false}
                  showBadge={false}
                  onOpen={() => openAssetInFullGallery(asset.id)}
                />
              ))}
            </div>
          </div>
        ) : (
          <div
            className={`grid items-stretch ${
              project.galleryFirst
                ? 'grid-cols-1 gap-5 md:grid-cols-2'
                : `gap-4 sm:grid-cols-2 ${
                    remainingPdfStills.length === 2 ? '' : 'lg:grid-cols-3'
                  }`
            }`}
          >
            {remainingPdfStills.map((asset, i) => {
              const len = remainingPdfStills.length
              const isLargeLead = Boolean(
                project.galleryFirst && len % 2 === 1 && i === 0
              )
              const isStandardLeadSpan = Boolean(
                !project.galleryFirst &&
                  len !== 2 &&
                  i === 0 &&
                  len % 3 === 1
              )
              const spanClass = isLargeLead
                ? 'md:col-span-2'
                : isStandardLeadSpan
                  ? 'sm:col-span-2 lg:col-span-3'
                  : ''

              return (
                <ShaderImagePortal
                  key={asset.id}
                  asset={asset}
                  lang={lang}
                  accentHex={project.theme.accentHex}
                  aspect={isLargeLead || isStandardLeadSpan ? 'wide' : asset.aspect}
                  showCaptionBar={false}
                  onOpen={() => openAssetInFullGallery(asset.id)}
                  priority={
                    project.galleryFirst
                      ? i < 3
                      : project.order === 1 && i === 0
                  }
                  className={spanClass}
                />
              )
            })}
          </div>
        )}
      </div>
    ) : null

  const REMINISCENCIA_INITIAL_CAPTURES = 7
  const visibleReminiscenciaCaptures = showArchiveExtras
    ? folderExtras
    : folderExtras.slice(0, REMINISCENCIA_INITIAL_CAPTURES)
  const hiddenReminiscenciaCount = Math.max(
    0,
    folderExtras.length - REMINISCENCIA_INITIAL_CAPTURES
  )

  const reminiscenciaCapturesSection =
    project.id === 'reminiscencia' && folderExtras.length > 0 ? (
      <div className="mt-12 border-t border-white/[0.08] pt-8 sm:mt-14 sm:pt-10">
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span
              className="h-2 w-2 rounded-full"
              style={{
                backgroundColor: project.theme.accentHex,
                boxShadow: `0 0 10px ${project.theme.accentHex}`,
              }}
            />
            <h3 className="font-mono text-[11px] font-bold tracking-[0.24em] text-zinc-400 uppercase">
              {lang === 'en'
                ? 'IN-GAME CAPTURES & VISUAL SHOWCASE'
                : 'CAPTURAS IN-GAME Y GALERÍA VISUAL'}
            </h3>
          </div>
          <span className="font-mono text-xs text-zinc-500">
            {folderExtras.length}{' '}
            {lang === 'en' ? 'FRAMES' : 'CAPTURAS'}
          </span>
        </div>

        <div className="grid grid-cols-1 items-stretch gap-5 md:grid-cols-2">
          {visibleReminiscenciaCaptures.map((asset, i) => {
            const isHeroLead = i === 0
            return (
              <ShaderImagePortal
                key={asset.id}
                asset={asset}
                lang={lang}
                accentHex={project.theme.accentHex}
                aspect="wide"
                showCaptionBar={false}
                showBadge={false}
                onOpen={() => openAssetInFullGallery(asset.id)}
                priority={i < 3}
                className={isHeroLead ? 'md:col-span-2' : ''}
              />
            )
          })}
        </div>

        {hiddenReminiscenciaCount > 0 && (
          <div className="mt-6">
            <button
              type="button"
              onClick={() => setShowArchiveExtras((v) => !v)}
              aria-expanded={showArchiveExtras}
              className="group flex w-full flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/[0.09] bg-[#070910]/85 px-5 py-4 text-left backdrop-blur-xl transition-colors duration-200 hover:border-white/25 hover:bg-[#0B0E18]/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2EFF7B]"
            >
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-mono text-[11px] font-semibold tracking-[0.2em] text-zinc-200 uppercase">
                  {lang === 'en'
                    ? 'MORE IN-GAME CAPTURES'
                    : 'MÁS CAPTURAS DEL JUEGO'}
                </span>
                <span
                  className="inline-flex shrink-0 items-center border-l-2 bg-white/[0.045] px-2.5 py-1 font-mono text-[10.5px] leading-none font-semibold tracking-[0.14em] uppercase tabular-nums"
                  style={{
                    borderLeftColor: project.theme.accentHex,
                    color: project.theme.accentHex,
                  }}
                >
                  +{hiddenReminiscenciaCount}{' '}
                  {lang === 'en' ? 'FRAMES' : 'CAPTURAS'}
                </span>
              </div>

              <div className="flex items-center gap-3">
                {!showArchiveExtras && (
                  <div
                    aria-hidden="true"
                    className="hidden items-center -space-x-2 sm:flex"
                  >
                    {folderExtras
                      .slice(
                        REMINISCENCIA_INITIAL_CAPTURES,
                        REMINISCENCIA_INITIAL_CAPTURES + 3
                      )
                      .map((extra) => (
                        <img
                          key={extra.id}
                          src={mediaUrl(extra.src)}
                          alt=""
                          loading="lazy"
                          decoding="async"
                          className="h-7 w-11 rounded border border-white/20 object-cover opacity-70 transition-opacity group-hover:opacity-100"
                        />
                      ))}
                  </div>
                )}

                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-zinc-400 transition-colors group-hover:text-white">
                  <span>
                    {showArchiveExtras
                      ? lang === 'en'
                        ? 'Show Less'
                        : 'Mostrar menos'
                      : lang === 'en'
                        ? 'View All'
                        : 'Ver todas'}
                  </span>
                  {showArchiveExtras ? (
                    <ChevronUp className="h-4 w-4" />
                  ) : (
                    <ChevronDown className="h-4 w-4" />
                  )}
                </span>
              </div>
            </button>
          </div>
        )}
      </div>
    ) : null

  return (
    <article
      ref={articleRef}
      id={`project-${project.slug}`}
      data-project-id={project.id}
      className="relative scroll-mt-8 overflow-x-clip py-16 sm:py-24"
    >
      {/* Crisp 1px architectural chapter divider with accent fade */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px"
        style={{
          background: `linear-gradient(90deg, transparent 0%, ${project.theme.accentHex}70 22%, rgba(255,255,255,0.12) 60%, transparent 100%)`,
        }}
      />

      {/* Rich ambient project chromatic bleed */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute top-12 h-[480px] w-[480px] rounded-full opacity-[0.16] blur-[155px] ${
          isEvenOrder ? '-left-24' : '-right-24'
        }`}
        style={{ background: project.theme.accentHex }}
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute bottom-24 h-[360px] w-[360px] rounded-full opacity-[0.09] blur-[140px] ${
          isEvenOrder ? 'right-0' : 'left-0'
        }`}
        style={{ background: project.theme.secondaryHex }}
      />

      {/* Oversized atmospheric watermark numeral */}
      <div
        ref={watermarkRef}
        aria-hidden="true"
        className={`pointer-events-none absolute top-6 z-0 select-none font-display text-[clamp(7.5rem,20vw,16rem)] font-extrabold leading-none tracking-tighter text-stroke-subtle opacity-[0.14] ${
          isEvenOrder ? 'left-2 sm:left-8' : 'right-2 sm:right-8'
        }`}
      >
        {project.indexLabel}
      </div>

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-8 lg:px-12">
        {/* ======================== CENTERED MONUMENTAL PROJECT HEADER ======================== */}
        <header ref={headerRef} className="relative mb-10 pb-6 text-center sm:mb-12 sm:pb-8">
          {/* Soft centered project-colored optical glow behind heading */}
          <motion.div
            aria-hidden="true"
            style={{
              scale: headerGlowScale,
              opacity: headerGlowOpacity,
              background: `radial-gradient(ellipse at center, ${project.theme.accentHex}2A 0%, ${project.theme.secondaryHex}1A 45%, transparent 74%)`,
            }}
            className="pointer-events-none absolute top-1/2 left-1/2 -z-10 h-[260px] w-[min(860px,94vw)] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl will-change-transform"
          />

          {/* Subtle scroll-reactive optical aperture halo */}
          <motion.div
            aria-hidden="true"
            data-glass-skip=""
            style={{
              scale: headerRingScale,
              rotate: headerRingRotate,
              opacity: headerRingOpacity,
              borderColor: `${project.theme.accentHex}38`,
            }}
            className="pointer-events-none absolute top-1/2 left-1/2 -z-10 h-[210px] w-[210px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed sm:h-[260px] sm:w-[260px] will-change-transform"
          />

          {/* Centered Project Logos + Monumental Scroll-Reactive Heading */}
          <div className="mx-auto flex max-w-6xl flex-col items-center">
            <motion.div
              style={{
                scale: titleZoomScale,
                y: titleZoomY,
                opacity: titleZoomOpacity,
              }}
              className="flex origin-center flex-col items-center will-change-transform"
            >
              {project.id === 'cronicas-de-palenque' && project.titleLogos ? (
                <h2 className="flex items-center justify-center">
                  <span className="sr-only">{project.title}</span>
                  <img
                    src={mediaUrl(project.titleLogos.primary)}
                    alt=""
                    aria-hidden="true"
                    decoding="async"
                    className="h-36 w-auto max-w-[94vw] object-contain drop-shadow-[0_0_40px_rgba(245,158,11,0.52)] drop-shadow-[0_16px_36px_rgba(0,0,0,0.78)] sm:h-48 md:h-56 lg:h-64 xl:h-72"
                  />
                </h2>
              ) : project.id === 'kane-no-hibiki' && project.titleLogos ? (
                <h2 className="flex flex-wrap items-center justify-center gap-6 sm:flex-nowrap sm:gap-10">
                  <span className="sr-only">
                    {project.title}
                    {project.nativeTitle ? ` ${project.nativeTitle}` : ''}
                  </span>
                  <img
                    src={mediaUrl(project.titleLogos.primary)}
                    alt=""
                    aria-hidden="true"
                    decoding="async"
                    className="h-24 w-auto max-w-[90vw] object-contain drop-shadow-[0_0_38px_rgba(251,113,133,0.54)] drop-shadow-[0_14px_32px_rgba(0,0,0,0.74)] sm:h-36 md:h-44 lg:h-48 xl:h-52"
                  />
                  {project.titleLogos.secondary && (
                    <img
                      src={mediaUrl(project.titleLogos.secondary)}
                      alt=""
                      aria-hidden="true"
                      decoding="async"
                      className="h-20 w-auto object-contain opacity-95 drop-shadow-[0_0_30px_rgba(245,158,11,0.44)] drop-shadow-[0_12px_28px_rgba(0,0,0,0.72)] sm:h-28 md:h-36 lg:h-40 xl:h-44"
                    />
                  )}
                </h2>
              ) : project.id === 'sogno' && project.titleLogos ? (
                <h2 className="flex items-center justify-center">
                  <span className="sr-only">{project.title}</span>
                  <img
                    src={mediaUrl(project.titleLogos.primary)}
                    alt=""
                    aria-hidden="true"
                    decoding="async"
                    className="h-24 w-auto max-w-[90vw] object-contain drop-shadow-[0_0_36px_rgba(139,92,246,0.55)] drop-shadow-[0_14px_32px_rgba(0,0,0,0.74)] sm:h-36 md:h-44 lg:h-52 xl:h-60"
                  />
                </h2>
              ) : project.id === 'vestigio' && project.titleLogos ? (
                <div className="flex flex-col items-center gap-4">
                  <h2 className="flex items-center justify-center">
                    <span className="sr-only">{project.title}</span>
                    <img
                      src={mediaUrl(project.titleLogos.primary)}
                      alt=""
                      aria-hidden="true"
                      decoding="async"
                      className="h-32 w-auto max-w-[90vw] object-contain drop-shadow-[0_0_40px_rgba(245,158,11,0.5)] drop-shadow-[0_14px_32px_rgba(0,0,0,0.74)] sm:h-44 md:h-52 lg:h-60 xl:h-64"
                    />
                  </h2>
                  <span className="font-mono text-xs font-semibold tracking-[0.28em] text-amber-400 uppercase sm:text-sm">
                    VESTIGIO - Arqueologías del barro
                  </span>
                </div>
              ) : project.id === 'notas-y-colores' && project.titleLogos ? (
                <div className="flex flex-col items-center gap-4">
                  <h2 className="flex items-center justify-center">
                    <span className="sr-only">{project.title}</span>
                    <img
                      src={mediaUrl(project.titleLogos.primary)}
                      alt=""
                      aria-hidden="true"
                      decoding="async"
                      className="h-40 w-auto max-w-[92vw] object-contain drop-shadow-[0_0_40px_rgba(236,72,153,0.5)] drop-shadow-[0_14px_32px_rgba(0,0,0,0.74)] sm:h-56 md:h-64 lg:h-72 xl:h-80"
                    />
                  </h2>
                  <span className="font-mono text-xs tracking-[0.28em] text-cyan-300 uppercase sm:text-sm">
                    Un viaje por la Música
                  </span>
                </div>
              ) : project.id === 'the-amazing-digital-circus-2' &&
                project.titleLogos ? (
                <h2 className="flex items-center justify-center">
                  <span className="sr-only">{project.title}</span>
                  <span
                    aria-hidden="true"
                    className="relative block aspect-[37/20] w-[min(84vw,580px)] overflow-hidden sm:w-[min(66vw,640px)]"
                  >
                    <img
                      src={mediaUrl(project.titleLogos.primary)}
                      alt=""
                      aria-hidden="true"
                      decoding="async"
                      className="absolute inset-0 h-full w-full object-cover drop-shadow-[0_0_34px_rgba(236,72,153,0.28)]"
                    />
                  </span>
                </h2>
              ) : (
                <>
                  {project.id === 'reminiscencia' ? (
                    <h2
                      onPointerMove={(event) => {
                        if (event.pointerType === 'touch') return;
                        const bounds = event.currentTarget.getBoundingClientRect();
                        const x = (event.clientX - bounds.left) / bounds.width - 0.5;
                        const y = (event.clientY - bounds.top) / bounds.height - 0.5;
                        const title = event.currentTarget.querySelector<HTMLElement>(
                          '.reminiscencia-title-reactive',
                        );
                        title?.style.setProperty('--rem-title-rx', `${(-y * 7).toFixed(2)}deg`);
                        title?.style.setProperty('--rem-title-ry', `${(x * 10).toFixed(2)}deg`);
                      }}
                      onPointerLeave={(event) => {
                        const title = event.currentTarget.querySelector<HTMLElement>(
                          '.reminiscencia-title-reactive',
                        );
                        title?.style.setProperty('--rem-title-rx', '0deg');
                        title?.style.setProperty('--rem-title-ry', '0deg');
                      }}
                      style={
                        {
                          '--proj-accent': project.theme.accentHex,
                          '--proj-secondary': project.theme.secondaryHex,
                          filter: `drop-shadow(0 0 32px ${project.theme.accentHex}44) drop-shadow(0 10px 30px rgba(0,0,0,0.65))`,
                        } as React.CSSProperties
                      }
                      className="display-safe font-display text-center text-[clamp(1.9rem,7.5vw,5.15rem)] leading-[0.96] font-extrabold tracking-[-0.03em]"
                    >
                      <span className="sr-only">{project.title}</span>
                      <span aria-hidden="true" className="reminiscencia-title-reactive">
                        {Array.from(project.title.toUpperCase()).map((letter, index) => {
                          const glyph = letter === ' ' ? '\u00a0' : letter;
                          return (
                            <span
                              key={`${letter}-${index}`}
                              data-char={glyph}
                              style={{ '--letter-index': index } as React.CSSProperties}
                              className="reminiscencia-title-letter"
                            >
                              {glyph}
                            </span>
                          );
                        })}
                      </span>
                    </h2>
                  ) : (
                    <>
                      <h2
                        style={
                          {
                            '--proj-accent': project.theme.accentHex,
                            '--proj-secondary': project.theme.secondaryHex,
                            filter: `drop-shadow(0 0 32px ${project.theme.accentHex}44) drop-shadow(0 10px 30px rgba(0,0,0,0.65))`,
                          } as React.CSSProperties
                        }
                        className="display-safe project-title-fluid font-display text-[clamp(2.2rem,5.6vw,5.15rem)] leading-[0.96] font-extrabold tracking-[-0.03em]"
                      >
                        {project.title}
                        {project.nativeTitle && (
                          <span
                            className="mt-2 block text-[0.42em] font-semibold tracking-[0.22em]"
                            style={{ color: project.theme.accentHex }}
                          >
                            {project.nativeTitle}
                          </span>
                        )}
                      </h2>
                    </>
                  )}
                </>
              )}
            </motion.div>

            {/* Centered Linked Awards Pills */}
            {linkedAwards.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.87, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
                className="mt-7 flex flex-wrap items-center justify-center gap-3"
              >
                {linkedAwards.map((aw) => (
                  <LiquidGlassPanel
                    key={aw.id}
                    accentHex={project.theme.accentHex}
                    tint={0.44}
                    blur={5}
                    className="rounded-2xl px-4 py-2.5 text-left"
                  >
                    <div className="inline-flex items-center gap-3">
                      <Award
                        className="h-[18px] w-[18px] shrink-0"
                        style={{ color: project.theme.accentHex }}
                        aria-hidden="true"
                      />
                      <div className="text-xs">
                        <p className="font-sans font-semibold text-white">
                          {aw.title[lang]}
                        </p>
                        <p className="font-mono text-[10px] text-zinc-300">
                          {aw.project} · {aw.venue}
                        </p>
                      </div>
                    </div>
                  </LiquidGlassPanel>
                ))}
              </motion.div>
            )}
          </div>

          {/* Soft centered chromatic divider */}
          <motion.div
            aria-hidden="true"
            className="mx-auto mt-10 h-px w-full max-w-3xl origin-center will-change-transform"
            style={{
              scaleX: dividerScaleX,
              opacity: dividerOpacity,
              background: `linear-gradient(90deg, transparent 0%, ${project.theme.accentHex}88 50%, transparent 100%)`,
            }}
          />
        </header>

        {/* ======================== ASYMMETRIC OVERVIEW & COVER COMPOSITION ======================== */}
        <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Editorial Overview & Technical Dossier — Liquid Glass Panel */}
          <LiquidGlassPanel
            accentHex={project.theme.accentHex}
            tint={0.45}
            blur={7}
            className={`min-w-0 rounded-3xl p-6 sm:p-8 lg:col-span-7 ${
              isEvenOrder ? 'lg:order-2' : 'lg:order-1'
            }`}
          >
            <div className="space-y-7">

            <div className="flex flex-col items-center justify-center border-b border-white/[0.08] pb-4 text-center">
              <h3
                className="display-safe font-display text-2xl font-extrabold tracking-[0.06em] text-white uppercase sm:text-3xl"
                style={{
                  textShadow: `0 0 28px ${project.theme.accentHex}55`,
                }}
              >
                {lang === 'en' ? 'OVERVIEW' : 'VISIÓN GENERAL'}
              </h3>
              <span
                aria-hidden="true"
                className="mt-2.5 h-[2px] w-14 rounded-full"
                style={{
                  background: `linear-gradient(90deg, transparent, ${project.theme.accentHex}, transparent)`,
                }}
              />
            </div>

            <div className="space-y-4 text-base leading-[1.75] text-zinc-200 sm:text-[17px]">
              {project.overviewParagraphs.map((para, i) => (
                <p
                  key={i}
                  className={
                    i === 0 ? 'text-zinc-100 sm:text-[18px]' : 'text-zinc-300'
                  }
                >
                  {para[lang]}
                </p>
              ))}
            </div>

            {/* Architectural Hairline Technical Spec Sheet */}
            <div className="grid gap-y-5 border-t border-white/[0.08] pt-6 sm:grid-cols-2 sm:gap-x-8">
              <div className="border-l border-white/15 pl-4">
                <div className="mb-1 flex items-center gap-2 font-mono text-[10px] leading-none tracking-[0.2em] text-zinc-400 uppercase">
                  <Layers
                    className="h-3.5 w-3.5 shrink-0"
                    style={{ color: project.theme.accentHex }}
                    aria-hidden="true"
                  />
                  <span>
                    {lang === 'en' ? 'Project Type' : 'Tipo de Proyecto'}
                  </span>
                </div>
                <p className="font-sans text-sm font-medium text-white">
                  {project.projectType[lang]}
                </p>
              </div>

              {project.platforms && (
                <div className="border-l border-white/15 pl-4">
                  <div className="mb-1 flex items-center gap-2 font-mono text-[10px] leading-none tracking-[0.2em] text-zinc-400 uppercase">
                    <Monitor
                      className="h-3.5 w-3.5 shrink-0"
                      style={{ color: project.theme.secondaryHex }}
                      aria-hidden="true"
                    />
                    <span>{lang === 'en' ? 'Platforms' : 'Plataformas'}</span>
                  </div>
                  <p className="font-sans text-sm font-medium text-white">
                    {project.platforms[lang]}
                  </p>
                </div>
              )}

              <div
                className={`border-l border-white/15 pl-4 ${
                  project.platforms ? 'sm:col-span-2' : ''
                }`}
              >
                <div className="mb-1 flex items-center gap-2 font-mono text-[10px] leading-none tracking-[0.2em] text-zinc-400 uppercase">
                  <Cpu
                    className="h-3.5 w-3.5 shrink-0"
                    style={{ color: project.theme.secondaryHex }}
                    aria-hidden="true"
                  />
                  <span>
                    {lang === 'en' ? 'Technologies' : 'Tecnologías'}
                  </span>
                </div>
                <p className="font-sans text-sm font-medium text-zinc-100">
                  {project.technologies[lang]}
                </p>
              </div>
            </div>

            {/* Software Studio Micro-Chips */}
            <div className="border-t border-white/[0.08] pt-5">
              <p className="mb-3 font-mono text-[10px] font-semibold tracking-[0.24em] text-zinc-400 uppercase">
                Software
              </p>
              <div className="flex flex-wrap gap-1.5">
                {project.software.map((sw) => (
                  <SoftwareIconBadge key={sw} id={sw} />
                ))}
              </div>
            </div>
            </div>
          </LiquidGlassPanel>

          {/* Frameless Floating Cover Key Art (zero heavy frame or dark caption bar) */}
          <div
            ref={coverRef}
            className={`flex min-w-0 items-center justify-center lg:col-span-5 ${
              isEvenOrder ? 'lg:order-1' : 'lg:order-2'
            }`}
          >
            <figure className="group relative flex w-full items-center justify-center">
              {/* Soft diffuse project-colored ambient halo behind the poster */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-4 -z-10 rounded-full opacity-55 blur-3xl transition-opacity duration-500 group-hover:opacity-85"
                style={{ background: project.theme.glowRgba }}
              />
              <img
                src={mediaUrl(project.coverImage)}
                alt={project.coverAlt[lang]}
                loading={project.order <= 2 ? 'eager' : 'lazy'}
                decoding="async"
                className={`relative z-10 w-auto max-w-full rounded-2xl object-contain transition-transform duration-700 ease-out group-hover:scale-[1.02] ${
                  project.id === 'kane-no-hibiki'
                    ? 'max-h-[540px] lg:max-h-[590px]'
                    : 'max-h-[540px]'
                }`}
                style={{
                  filter: `drop-shadow(0 28px 54px rgba(0, 0, 0, 0.72)) drop-shadow(0 0 26px ${project.theme.accentHex}24)`,
                }}
              />
            </figure>
          </div>
        </div>
      </div>

      {/* ======================== CRÓNICAS DE PALENQUE 3D APPLE DEVICES SCROLLYTELLING STAGE ======================== */}
      {project.id === 'cronicas-de-palenque' && (
        <Suspense
          fallback={
            <div
              aria-hidden="true"
              className="my-10 h-[72svh] w-full sm:my-14"
            />
          }
        >
          <PalenqueScrollytellingStage
            lang={lang}
            accentHex={project.theme.accentHex}
            secondaryHex={project.theme.secondaryHex}
          />
        </Suspense>
      )}

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-8 lg:px-12">
        {/* ======================== LARGE GALLERY FIRST (E.G. CRÓNICAS DE PALENQUE & REMINISCENCIA) ======================== */}
        {project.galleryFirst && showcaseGallerySection}
        {reminiscenciaCapturesSection}

        {project.id === 'sogno' && (
          <SognoShowcase
            project={project}
            lang={lang}
            onOpenAsset={openAssetInFullGallery}
          />
        )}

        {/* ======================== PRIMARY VIDEO REEL (IF PRESENT) ======================== */}
        {primaryVideo && !project.primaryVideoAfterChapters && (
          <div className="mt-10 sm:mt-12">
            <VideoPlayer
              video={primaryVideo}
              lang={lang}
              accentHex={project.theme.accentHex}
              hideCaption={project.id === 'vestigio'}
            />
          </div>
        )}

        {/* ======================== INTERACTIVE 3D / GLSL TECH LAB ======================== */}
        <div className="mt-10 sm:mt-12">
          <Suspense fallback={null}>
            {project.id === 'reminiscencia' ? (
              <ReminiscenciaCRTStage
                project={project}
                lang={lang}
                soundEnabled={soundEnabled}
              />
            ) : (
              <InteractiveProjectLab
                project={project}
                lang={lang}
                soundEnabled={soundEnabled}
              />
            )}
          </Suspense>
        </div>

        {/* ======================== TADC2 CHARACTER RIG CUTOUTS SHOWCASE ======================== */}
        {project.id === 'the-amazing-digital-circus-2' &&
          project.characterCutouts && (
            <LiquidGlassPanel
              accentHex={project.theme.accentHex}
              tint={0.44}
              blur={7}
              className="mt-10 rounded-3xl p-6 sm:mt-12 sm:p-8"
            >
              <div className="grid items-center gap-8 sm:grid-cols-3">
                <div className="flex justify-center">
                  <img
                    src={mediaUrl(project.characterCutouts[0])}
                    alt="Caine 3D Character Rig"
                    loading="lazy"
                    decoding="async"
                    className="h-56 w-auto object-contain drop-shadow-[0_14px_30px_rgba(239,68,68,0.35)] transition-transform duration-500 hover:-translate-y-2"
                  />
                </div>
                <div className="text-center">
                  <p className="font-sans text-2xl font-bold tracking-tight text-white">
                    Squash, Stretch &amp; LookDev
                  </p>
                  <p className="mt-2.5 text-sm leading-relaxed text-zinc-200">
                    {lang === 'en'
                      ? 'Custom facial & body rigs sculpted for extreme cartoon expressiveness and retro-digital shading.'
                      : 'Rigs faciales y corporales personalizados para expresividad extrema y shaders retro-digitales.'}
                  </p>
                </div>
                <div className="flex justify-center">
                  <img
                    src={mediaUrl(project.characterCutouts[1])}
                    alt="Caine Close-Up 3D Rig"
                    loading="lazy"
                    decoding="async"
                    className="h-56 w-auto object-contain drop-shadow-[0_14px_30px_rgba(217,70,239,0.35)] transition-transform duration-500 hover:-translate-y-2"
                  />
                </div>
              </div>
            </LiquidGlassPanel>
          )}

        {/* ======================== EDITORIAL CHAPTERS & HIGHLIGHTS (LIQUID GLASS) ======================== */}
        {project.id !== 'sogno' && project.chapters.length > 0 && (
          <div className="mt-10 space-y-8 sm:mt-12 sm:space-y-10">
            {project.chapters.map((chapter, chIndex) => {
              const chapterMedia = (chapter.mediaIds || [])
                .map((id) => mediaMap.get(id))
                .filter((m): m is MediaAsset => Boolean(m))
              const chapterVideoIds = Array.from(
                new Set([
                  ...(chapter.videoIds ?? []),
                  ...(chapter.videoId ? [chapter.videoId] : []),
                ])
              )
              const chapterVideos = chapterVideoIds
                .map((id) => videoMap.get(id))
                .filter((v): v is NonNullable<typeof v> => Boolean(v))
              const hasMedia = Boolean(
                chapterVideos.length > 0 || chapterMedia.length > 0
              )
              const flipChapter = (project.order + chIndex) % 2 === 1 && hasMedia
              return (
                <LiquidGlassPanel
                  key={chapter.id}
                  accentHex={
                    chIndex % 2 === 0
                      ? project.theme.accentHex
                      : project.theme.secondaryHex
                  }
                  tint={0.44}
                  blur={7}
                  className="rounded-3xl p-6 sm:p-8"
                >
                  <section>
                    <PanelTitle
                      accentHex={
                        chIndex % 2 === 0
                          ? project.theme.accentHex
                          : project.theme.secondaryHex
                      }
                      className="mb-7"
                    >
                      {chapter.title[lang]}
                    </PanelTitle>

                    {chapter.layout === 'videoFocus' && chapterVideos.length > 0 ? (
                      <div className="mx-auto w-full max-w-6xl space-y-4">
                        <VideoPlayer
                          video={chapterVideos[0]}
                          lang={lang}
                          accentHex={project.theme.accentHex}
                          hideCaption={
                            (project.id === 'sogno' &&
                              chapter.id === 'sogno-page-to-life') ||
                            project.id === 'vestigio'
                          }
                          autoPlayMuted={
                            (project.id === 'sogno' &&
                              chapter.id === 'sogno-page-to-life') ||
                            (project.id === 'vestigio' &&
                              chapter.id === 'vestigio-exhibition')
                          }
                          showAutoPlayControls={
                            (project.id === 'sogno' &&
                              chapter.id === 'sogno-page-to-life') ||
                            (project.id === 'vestigio' &&
                              chapter.id === 'vestigio-exhibition')
                          }
                        />
                        {chapter.body?.map((paragraph, idx) => (
                          <p
                            key={idx}
                            className="mx-auto max-w-4xl border-t border-white/[0.1] pt-4 text-center text-sm leading-[1.75] text-zinc-100/90 sm:text-[15px]"
                          >
                            {paragraph[lang]}
                          </p>
                        ))}
                      </div>
                    ) : chapter.layout === 'textFocus' ? (
                      <div className="space-y-7">
                        <div className="space-y-5">
                          {chapter.body?.map((p, idx) => (
                            <p
                              key={idx}
                              className="max-w-5xl text-base leading-[1.85] text-zinc-100/95 sm:text-[17px]"
                            >
                              {p[lang]}
                            </p>
                          ))}

                          {chapter.highlights && chapter.highlights.length > 0 && (
                            <div className="grid gap-4 md:grid-cols-2">
                              {chapter.highlights.map((hl, idx) => (
                                <div
                                  key={idx}
                                  className="portfolio-panel-shadow relative overflow-hidden rounded-2xl border border-white/[0.12] bg-white/[0.045] p-5 backdrop-blur-md transition-colors duration-300 hover:border-white/25 sm:p-6"
                                  style={{
                                    boxShadow: `inset 2px 0 0 0 ${project.theme.accentHex}CC, var(--portfolio-panel-shadow)`,
                                  }}
                                >
                                  <div className="mb-3 flex items-center justify-between gap-3">
                                    <h4
                                      className="font-sans text-base font-semibold tracking-tight sm:text-lg"
                                      style={{ color: project.theme.accentHex }}
                                    >
                                      {hl.title[lang]}
                                    </h4>
                                    <span className="font-mono text-[10px] text-zinc-400">
                                      0{idx + 1}
                                    </span>
                                  </div>
                                  <ul className="space-y-2 text-sm leading-relaxed text-zinc-100 sm:text-[15px]">
                                    {hl.bullets.map((b, bIdx) => (
                                      <li key={bIdx} className="flex items-start gap-2.5">
                                        <span
                                          className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full"
                                          style={{ backgroundColor: project.theme.secondaryHex }}
                                        />
                                        <span>{b[lang]}</span>
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        {chapterMedia.length > 0 && (
                          <div className="border-t border-white/[0.1] pt-5">
                            <div className="mx-auto grid max-w-2xl gap-4 sm:grid-cols-2">
                              {chapterMedia.map((asset) => (
                                <ShaderImagePortal
                                  key={asset.id}
                                  asset={asset}
                                  lang={lang}
                                  accentHex={project.theme.accentHex}
                                  aspect="wide"
                                  showCaptionBar={
                                    asset.id !== 'knh-koi' &&
                                    asset.id !== 'knh-dragon-purple'
                                  }
                                  showBadge={false}
                                  onOpen={() => openAssetInFullGallery(asset.id)}
                                />
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    ) : chapter.layout === 'featurePair' && chapterMedia.length >= 2 ? (
                      <div className="space-y-6">
                        <div className="grid gap-4 sm:grid-cols-2">
                          {chapterMedia.slice(0, 2).map((asset, idx) => (
                            <ShaderImagePortal
                              key={asset.id}
                              asset={asset}
                              lang={lang}
                              accentHex={idx === 0 ? project.theme.accentHex : project.theme.secondaryHex}
                              aspect="wide"
                              showCaptionBar={
                                asset.id !== 'knh-koi' &&
                                asset.id !== 'knh-dragon-purple'
                              }
                              showBadge={false}
                              priority={idx < 2}
                              onOpen={() => openAssetInFullGallery(asset.id)}
                            />
                          ))}
                        </div>

                        <div className="grid items-start gap-6 lg:grid-cols-12 lg:gap-8">
                          <div className="space-y-5 lg:col-span-7">
                            {chapter.body?.map((p, idx) => (
                              <p
                                key={idx}
                                className="text-sm leading-[1.8] text-zinc-100/95 sm:text-[16px]"
                              >
                                {p[lang]}
                              </p>
                            ))}

                            {chapter.highlights && chapter.highlights.length > 0 && (
                              <div className="grid gap-3.5 sm:grid-cols-2">
                                {chapter.highlights.map((hl, idx) => (
                                  <div
                                    key={idx}
                                    className="portfolio-panel-shadow relative overflow-hidden rounded-2xl border border-white/[0.12] bg-white/[0.04] p-4 backdrop-blur-md transition-colors duration-300 hover:border-white/25"
                                    style={{
                                      boxShadow: `inset 2px 0 0 0 ${project.theme.accentHex}CC, var(--portfolio-panel-shadow)`,
                                    }}
                                  >
                                    <div className="mb-2 flex items-center justify-between gap-2">
                                      <h4
                                        className="font-sans text-sm font-semibold tracking-tight sm:text-[15px]"
                                        style={{ color: project.theme.accentHex }}
                                      >
                                        {hl.title[lang]}
                                      </h4>
                                      <span className="font-mono text-[10px] text-zinc-400">
                                        0{idx + 1}
                                      </span>
                                    </div>
                                    <ul className="space-y-1.5 text-sm leading-relaxed text-zinc-200">
                                      {hl.bullets.map((b, bIdx) => (
                                        <li key={bIdx} className="flex items-start gap-2.5">
                                          <span
                                            className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full"
                                            style={{ backgroundColor: project.theme.secondaryHex }}
                                          />
                                          <span>{b[lang]}</span>
                                        </li>
                                      ))}
                                    </ul>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>

                          {chapterMedia.length > 2 && (
                            <div className="grid items-stretch gap-3.5 sm:grid-cols-2 lg:col-span-5">
                              {chapterMedia.slice(2).map((asset) => (
                                <ShaderImagePortal
                                  key={asset.id}
                                  asset={asset}
                                  lang={lang}
                                  accentHex={project.theme.accentHex}
                                  aspect="wide"
                                  showCaptionBar
                                  showBadge={false}
                                  onOpen={() => openAssetInFullGallery(asset.id)}
                                />
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    ) : chapter.layout === 'imageFocus' && chapterMedia.length === 1 ? (
                      <div className="space-y-5">
                        <ShaderImagePortal
                          asset={chapterMedia[0]}
                          lang={lang}
                          accentHex={project.theme.accentHex}
                          aspect={chapterMedia[0].aspect ?? 'landscape'}
                          showCaptionBar={false}
                          showBadge={false}
                          priority
                          className="mx-auto w-full max-w-6xl"
                          onOpen={() => openAssetInFullGallery(chapterMedia[0].id)}
                        />

                        {chapter.body?.map((paragraph, idx) => (
                          <p
                            key={idx}
                            className="mx-auto max-w-5xl text-center text-sm leading-[1.8] text-zinc-100/90 sm:text-[16px]"
                          >
                            {paragraph[lang]}
                          </p>
                        ))}

                        {chapter.highlights && chapter.highlights.length > 0 && (
                          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                            {chapter.highlights.map((hl, idx) => (
                              <article
                                key={idx}
                                className="portfolio-panel-shadow rounded-xl border border-white/[0.1] bg-white/[0.035] p-4 sm:p-5"
                                style={{
                                  boxShadow: `inset 0 2px 0 0 ${idx === 1 ? project.theme.secondaryHex : project.theme.accentHex}88, var(--portfolio-panel-shadow)`,
                                }}
                              >
                                <h4
                                  className="mb-2 text-sm font-semibold tracking-tight sm:text-[15px]"
                                  style={{ color: project.theme.accentHex }}
                                >
                                  {hl.title[lang]}
                                </h4>
                                <ul className="space-y-2 text-sm leading-relaxed text-zinc-200">
                                  {hl.bullets.map((bullet, bulletIdx) => (
                                    <li
                                      key={bulletIdx}
                                      className="flex items-start gap-2"
                                    >
                                      <span
                                        className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full"
                                        style={{
                                          backgroundColor: project.theme.secondaryHex,
                                        }}
                                      />
                                      <span>{bullet[lang]}</span>
                                    </li>
                                  ))}
                                </ul>
                              </article>
                            ))}
                          </div>
                        )}
                      </div>
                    ) : chapter.layout === 'imageFocus' && chapterMedia.length >= 3 ? (
                      <div className="space-y-5">
                        <div className="grid gap-3.5 sm:gap-4 lg:h-[480px] lg:grid-cols-12 lg:items-stretch">
                          <ShaderImagePortal
                            asset={chapterMedia[0]}
                            lang={lang}
                            accentHex={project.theme.accentHex}
                            aspect="fill"
                            showCaptionBar={false}
                            showBadge={false}
                            className="min-h-[240px] sm:min-h-[340px] lg:col-span-8"
                            onOpen={() => openAssetInFullGallery(chapterMedia[0].id)}
                            priority={
                              project.id === 'notas-y-colores' ||
                              (project.id === 'reminiscencia' && chIndex === 1)
                            }
                          />
                          <div className="grid grid-cols-2 gap-3.5 sm:gap-4 lg:col-span-4 lg:grid-cols-1">
                            {chapterMedia.slice(1, 3).map((asset, idx) => (
                              <ShaderImagePortal
                                key={asset.id}
                                asset={asset}
                                lang={lang}
                                accentHex={idx === 0 ? project.theme.secondaryHex : project.theme.accentHex}
                                aspect="fill"
                                showCaptionBar={false}
                                showBadge={false}
                                className="min-h-[150px] sm:min-h-[200px] lg:min-h-0 lg:flex-1"
                                onOpen={() => openAssetInFullGallery(asset.id)}
                                priority={project.id === 'notas-y-colores'}
                              />
                            ))}
                          </div>
                        </div>
                        {chapter.body?.map((p, idx) => (
                          <p
                            key={idx}
                            className="max-w-5xl border-t border-white/[0.1] pt-4 text-sm leading-[1.75] text-zinc-100/90 sm:pt-5 sm:text-[15px]"
                          >
                            {p[lang]}
                          </p>
                        ))}
                        {chapter.highlights && chapter.highlights.length > 0 && (
                          <div className="grid gap-3 border-t border-white/[0.1] pt-4 sm:grid-cols-2 lg:grid-cols-3">
                            {chapter.highlights.map((hl, idx) => (
                              <article
                                key={idx}
                                className="portfolio-panel-shadow rounded-xl border border-white/[0.1] bg-black/[0.16] p-4 sm:p-5"
                                style={{
                                  boxShadow: `inset 0 2px 0 0 ${idx % 2 === 0 ? project.theme.accentHex : project.theme.secondaryHex}88, var(--portfolio-panel-shadow)`,
                                }}
                              >
                                <h4
                                  className="mb-2 text-sm font-semibold tracking-tight sm:text-base"
                                  style={{ color: project.theme.accentHex }}
                                >
                                  {hl.title[lang]}
                                </h4>
                                <ul className="space-y-2 text-sm leading-relaxed text-zinc-200">
                                  {hl.bullets.map((bullet, bulletIdx) => (
                                    <li
                                      key={bulletIdx}
                                      className="flex items-start gap-2"
                                    >
                                      <span
                                        className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full"
                                        style={{
                                          backgroundColor: project.theme.secondaryHex,
                                        }}
                                      />
                                      <span>{bullet[lang]}</span>
                                    </li>
                                  ))}
                                </ul>
                              </article>
                            ))}
                          </div>
                        )}
                      </div>
                    ) : chapter.layout === 'collage' && chapterMedia.length >= 4 ? (
                      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:h-[462px] lg:grid-cols-[1.26fr_1fr_1fr] lg:items-stretch lg:gap-4 xl:h-[480px]">
                        <div className="grid grid-cols-1 gap-3.5 sm:col-span-2 sm:grid-cols-2 lg:col-span-1 lg:flex lg:h-full lg:flex-col lg:gap-4">
                          <ShaderImagePortal
                            asset={chapterMedia[0]}
                            lang={lang}
                            accentHex={project.theme.accentHex}
                            aspect="fill"
                            showCaptionBar={false}
                            showBadge={false}
                            className="lg:flex-[1.18]"
                            onOpen={() => openAssetInFullGallery(chapterMedia[0].id)}
                          />
                          <ShaderImagePortal
                            asset={chapterMedia[1]}
                            lang={lang}
                            accentHex={project.theme.secondaryHex}
                            aspect="fill"
                            showCaptionBar={false}
                            showBadge={false}
                            className="lg:flex-1"
                            onOpen={() => openAssetInFullGallery(chapterMedia[1].id)}
                          />
                        </div>
                        <ShaderImagePortal
                          asset={chapterMedia[2]}
                          lang={lang}
                          accentHex={project.theme.accentHex}
                          aspect="portrait-fill"
                          showCaptionBar={false}
                          showBadge={false}
                          onOpen={() => openAssetInFullGallery(chapterMedia[2].id)}
                        />
                        <ShaderImagePortal
                          asset={chapterMedia[3]}
                          lang={lang}
                          accentHex={project.theme.secondaryHex}
                          aspect="portrait-fill"
                          showCaptionBar={false}
                          showBadge={false}
                          onOpen={() => openAssetInFullGallery(chapterMedia[3].id)}
                        />
                      </div>
                    ) : (
                      <div
                        className={`grid gap-8 lg:grid-cols-12 lg:gap-10 ${
                          chapter.id === 'vestigio-gesture-sculpting'
                            ? 'items-center'
                            : 'items-start'
                        }`}
                      >
                        {/* Text & Structured Spec Highlights */}
                        <div
                          className={`space-y-5 ${
                            hasMedia ? 'lg:col-span-6' : 'lg:col-span-12'
                          } ${flipChapter ? 'lg:order-2' : 'lg:order-1'}`}
                        >
                          {chapter.body?.map((p, idx) => (
                            <p
                              key={idx}
                              className={
                                chapter.id === 'vestigio-gesture-sculpting'
                                  ? 'text-base leading-[1.68] text-zinc-100/95 sm:text-xl lg:text-[22px] xl:text-[24px]'
                                  : 'text-sm leading-[1.8] text-zinc-100/95 sm:text-[16px]'
                              }
                            >
                              {p[lang]}
                            </p>
                          ))}

                          {chapter.highlights && chapter.highlights.length > 0 && (
                            <div
                              className={`grid gap-3.5 ${
                                !hasMedia && chapter.highlights.length >= 2
                                  ? 'sm:grid-cols-2 lg:grid-cols-3'
                                  : 'grid-cols-1'
                              }`}
                            >
                              {chapter.highlights.map((hl, idx) => (
                                <div
                                  key={idx}
                                  className="portfolio-panel-shadow relative overflow-hidden rounded-2xl border border-white/[0.12] bg-white/[0.04] p-4 backdrop-blur-md transition-colors duration-300 hover:border-white/25"
                                  style={{
                                    boxShadow: `inset 2px 0 0 0 ${project.theme.accentHex}CC, var(--portfolio-panel-shadow)`,
                                  }}
                                >
                                  <div className="mb-2 flex items-center justify-between gap-2">
                                    <h4
                                      className="font-sans text-sm font-semibold tracking-tight sm:text-[15px]"
                                      style={{ color: project.theme.accentHex }}
                                    >
                                      {hl.title[lang]}
                                    </h4>
                                    <span className="font-mono text-[10px] text-zinc-400">
                                      0{idx + 1}
                                    </span>
                                  </div>
                                  <ul className="space-y-1.5 text-sm leading-relaxed text-zinc-200">
                                    {hl.bullets.map((b, bIdx) => (
                                      <li
                                        key={bIdx}
                                        className="flex items-start gap-2.5"
                                      >
                                        <span
                                          className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full"
                                          style={{
                                            backgroundColor:
                                              project.theme.secondaryHex,
                                          }}
                                        />
                                        <span>{b[lang]}</span>
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Chapter Paired Media & Video */}
                        {hasMedia && (
                          <div
                            className={`space-y-4 lg:col-span-6 ${
                              flipChapter ? 'lg:order-1' : 'lg:order-2'
                            }`}
                          >
                            {chapterVideos.length === 1 && (
                              <VideoPlayer
                                video={chapterVideos[0]}
                                lang={lang}
                                accentHex={project.theme.accentHex}
                                hideCaption={project.id === 'vestigio'}
                                autoPlayMuted={
                                  chapterVideos[0].id === 'ves-exhibition-live'
                                }
                                showAutoPlayControls={
                                  chapterVideos[0].id === 'ves-exhibition-live'
                                }
                              />
                            )}
                            {chapterVideos.length > 1 && (
                              <div className="space-y-3.5">
                                <VideoPlayer
                                  video={chapterVideos[0]}
                                  lang={lang}
                                  accentHex={project.theme.accentHex}
                                  hideCaption={project.id === 'vestigio'}
                                />
                                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                                  {chapterVideos.slice(1).map((vid) => (
                                    <VideoPlayer
                                      key={vid.id}
                                      video={vid}
                                      lang={lang}
                                      accentHex={project.theme.accentHex}
                                      compact
                                      hideCaption={project.id === 'vestigio'}
                                    />
                                  ))}
                                </div>
                              </div>
                            )}
                            {chapterMedia.length > 0 && (
                              <div
                                className={`grid items-stretch gap-4 ${
                                  chapterMedia.length === 1
                                    ? 'grid-cols-1'
                                    : 'sm:grid-cols-2'
                                }`}
                              >
                                {chapterMedia.map((asset, mIdx) => (
                                  <ShaderImagePortal
                                    key={asset.id}
                                    asset={asset}
                                    lang={lang}
                                    accentHex={project.theme.accentHex}
                                    aspect={asset.aspect}
                                    showCaptionBar={
                                      project.id !== 'reminiscencia' &&
                                      project.id !== 'vestigio'
                                    }
                                    onOpen={() => openAssetInFullGallery(asset.id)}
                                    priority={
                                      project.order === 1 &&
                                      chIndex === 0 &&
                                      mIdx === 0
                                    }
                                  />
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </section>
                </LiquidGlassPanel>
              )
            })}
          </div>
        )}

        {primaryVideo && project.primaryVideoAfterChapters && (
          <div className="mt-10 sm:mt-12">
            <VideoPlayer
              video={primaryVideo}
              lang={lang}
              accentHex={project.theme.accentHex}
            />
          </div>
        )}

        {/* ======================== ADDITIONAL MOTION & VIDEO DOCUMENTATION ======================== */}
        {project.id !== 'sogno' && remainingVideos.length > 0 && (
          <div className="mt-12 border-t border-white/[0.08] pt-8 sm:mt-14 sm:pt-10">
            <div className="mb-6 flex items-center justify-between">
              <h3 className="font-mono text-[11px] font-bold tracking-[0.24em] text-zinc-400 uppercase">
                {project.id === 'reminiscencia'
                  ? lang === 'en'
                    ? 'SOCIAL MEDIA RENDERS'
                    : 'RENDERS PARA REDES'
                  : lang === 'en'
                    ? 'MOTION & SYSTEM DOCUMENTATION'
                    : 'REGISTRO AUDIOVISUAL DEL SISTEMA'}
              </h3>
              <span className="font-mono text-xs text-zinc-500">
                {remainingVideos.length}{' '}
                {lang === 'en' ? 'REELS' : 'VIDEOS'}
              </span>
            </div>
            <div
              className={`grid ${
                hasPortraitVideos
                  ? remainingVideos.length === 4
                    ? 'mx-auto max-w-6xl grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4'
                    : remainingVideos.length === 2
                      ? 'mx-auto max-w-3xl grid-cols-2 gap-4 sm:gap-6'
                      : 'mx-auto max-w-5xl grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-6'
                  : remainingVideos.length === 1
                    ? 'mx-auto max-w-4xl grid-cols-1 gap-6'
                    : 'gap-6 md:grid-cols-2'
              }`}
            >
              {remainingVideos.map((vid) => (
                <VideoPlayer
                  key={vid.id}
                  video={vid}
                  lang={lang}
                  accentHex={project.theme.accentHex}
                  hideCaption={
                    project.id === 'reminiscencia' ||
                    project.id === 'vestigio'
                  }
                  autoPlayMuted={project.id === 'reminiscencia'}
                />
              ))}
            </div>
          </div>
        )}

        {/* ======================== REMAINING PDF SHOWCASE STILLS ======================== */}
        {!project.galleryFirst && showcaseGallerySection}

        {/* ======================== CLOSING QUOTE (PALENQUE P10) ======================== */}
        {project.closingQuote && (
          <LiquidGlassPanel
            accentHex={project.theme.accentHex}
            tint={0.4}
            blur={6}
            className="mt-10 rounded-3xl sm:mt-12"
          >
            <blockquote className="px-6 py-8 text-center font-hand text-3xl font-medium leading-snug tracking-normal text-zinc-100 sm:px-10 sm:py-10 sm:text-4xl lg:text-[2.75rem]">
              &ldquo;{project.closingQuote[lang]}&rdquo;
            </blockquote>
          </LiquidGlassPanel>
        )}

        {/* ======================== PROJECT ARCHIVE (KANE TRIPTYCH) ======================== */}
        {folderExtras.length > 0 && project.id === 'kane-no-hibiki' && (
          <LiquidGlassPanel
            accentHex={project.theme.accentHex}
            tint={0.42}
            blur={7}
            className="mt-10 rounded-3xl p-5 sm:mt-12 sm:p-7 lg:-mx-4 xl:-mx-6"
          >
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.1] pb-4">
              <div className="flex items-center gap-2.5">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{
                    backgroundColor: project.theme.accentHex,
                    boxShadow: `0 0 10px ${project.theme.accentHex}`,
                  }}
                />
                <h3 className="font-mono text-[11px] font-bold tracking-[0.24em] text-zinc-200 uppercase">
                  {lang === 'en'
                    ? 'PROJECT ARCHIVE · EXHIBITION PLATES'
                    : 'ARCHIVO DEL PROYECTO · LÁMINAS DE EXHIBICIÓN'}
                </h3>
              </div>
              <span
                className="inline-flex shrink-0 items-center border-l-2 bg-white/[0.045] px-2.5 py-1 font-mono text-[10.5px] leading-none font-semibold tracking-[0.14em] uppercase tabular-nums"
                style={{
                  borderLeftColor: project.theme.accentHex,
                  color: project.theme.accentHex,
                }}
              >
                {String(folderExtras.length).padStart(2, '0')}{' '}
                {lang === 'en' ? 'PLATES' : 'LÁMINAS'}
              </span>
            </div>

            <div className="grid items-stretch gap-5 sm:grid-cols-3">
              {folderExtras.map((asset, idx) => (
                <ShaderImagePortal
                  key={asset.id}
                  asset={asset}
                  lang={lang}
                  accentHex={
                    idx === 1
                      ? project.theme.secondaryHex
                      : project.theme.accentHex
                  }
                  aspect="portrait"
                  showCaptionBar={false}
                  showBadge={false}
                  onOpen={() => openAssetInFullGallery(asset.id)}
                />
              ))}
            </div>
          </LiquidGlassPanel>
        )}

      </div>
    </article>
  )
})
