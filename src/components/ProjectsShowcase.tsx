import React, { useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import { PROJECTS_DATA } from '../data/projectsData'
import { Lang, MediaAsset, ProjectId } from '../types/portfolio'
import { NextProjectLink, ProjectChapter } from './ProjectChapter'

export interface ProjectsShowcaseProps {
  lang: Lang
  activeProjectId: ProjectId | null
  onJumpTo: (selector: string) => void
  onOpenLightbox: (items: MediaAsset[], index: number) => void
  soundEnabled?: boolean
}

export const ProjectsShowcase: React.FC<ProjectsShowcaseProps> = ({
  lang,
  activeProjectId,
  onJumpTo,
  onOpenLightbox,
  soundEnabled = false,
}) => {
  const dockRef = useRef<HTMLDivElement>(null)
  const pillRefs = useRef<Record<string, HTMLButtonElement | null>>({})

  const totalCountLabel = String(PROJECTS_DATA.length).padStart(2, '0')
  const activeProject =
    PROJECTS_DATA.find((p) => p.id === activeProjectId) || null
  const activeIndexLabel = activeProject ? activeProject.indexLabel : '01'
  const activeAccent = activeProject?.theme.accentHex || '#2EFF7B'

  // Smoothly auto-center active project pill horizontally inside dock
  useEffect(() => {
    if (!activeProjectId) return
    const pill = pillRefs.current[activeProjectId]
    const dock = dockRef.current
    if (!pill || !dock) return

    // Only invoke scrollIntoView when the sticky dock is already within viewport
    // so horizontal centering never causes an unwanted vertical jump.
    const dockRect = dock.getBoundingClientRect()
    const dockVisible =
      dockRect.height > 0 &&
      dockRect.top >= 0 &&
      dockRect.bottom <= window.innerHeight

    if (dockVisible && typeof pill.scrollIntoView === 'function') {
      try {
        pill.scrollIntoView({
          behavior: 'smooth',
          inline: 'center',
          block: 'nearest',
        })
      } catch {
        // Safe jsdom fallback
      }
    }
  }, [activeProjectId])

  return (
    <section id="works" className="relative z-10">
      {/* Monumental Editorial Section Opener (seamless feathered vertical fade) */}
      <div className="relative overflow-hidden bg-gradient-to-b from-transparent via-[#05060A]/40 to-transparent px-4 py-20 text-center sm:px-8 sm:py-28 lg:px-12 lg:py-32">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/[0.12] to-transparent"
        />
        {/* Soft bioluminescent optical bloom behind heading */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 h-[280px] w-[min(780px,92vw)] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(46,255,123,0.16)_0%,rgba(139,61,255,0.12)_48%,transparent_74%)] blur-3xl"
        />

        <div className="relative z-10 mx-auto flex max-w-6xl flex-col items-center">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="mb-5 flex items-center justify-center gap-3 font-mono text-[10.5px] font-semibold tracking-[0.28em] text-zinc-400 uppercase sm:text-xs"
          >
            <span
              className="h-px w-8 bg-gradient-to-r from-transparent to-[#2EFF7B]/80"
              aria-hidden="true"
            />
            <span className="text-[#2EFF7B]">01 — {totalCountLabel}</span>
            <span className="text-white/25">·</span>
            <span>
              {lang === 'en' ? 'CURATED ARCHIVE' : 'ARCHIVO SELECCIONADO'}
            </span>
            <span
              className="h-px w-8 bg-gradient-to-l from-transparent to-[#2EFF7B]/80"
              aria-hidden="true"
            />
          </motion.div>

          <motion.h2
            initial={{ opacity: 0, y: 24, filter: 'blur(10px)' }}
            whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            viewport={{ once: true, amount: 0.35 }}
            transition={{ duration: 0.78, ease: [0.22, 1, 0.36, 1] }}
            className="display-safe font-display text-[clamp(2.25rem,6.2vw,5.4rem)] leading-[0.94] font-extrabold tracking-[-0.035em] uppercase"
          >
            <span className="hero-title-specular">FEATURED</span>{' '}
            <span className="hero-title-fluid">PROJECTS</span>
          </motion.h2>
        </div>
      </div>

      {/* Flush Seamless Sticky Chapter Dock */}
      <div
        ref={dockRef}
        data-glass-skip=""
        className="sticky top-0 z-40 w-full border-y border-white/[0.09] bg-[#06070B]/80 backdrop-blur-2xl"
      >
        <div className="mx-auto flex w-full max-w-7xl items-center gap-2.5 px-3 py-2 sm:px-6 lg:px-10">
          {/* Live Chapter Counter */}
          <div className="flex shrink-0 items-center gap-1.5 border-r border-white/10 pr-2.5 font-mono text-[10.5px] tracking-wider">
            <span
              className="h-1.5 w-1.5 rounded-full transition-colors duration-300"
              style={{
                backgroundColor: activeAccent,
                boxShadow: `0 0 10px ${activeAccent}`,
              }}
            />
            <span className="font-semibold text-zinc-100">
              {activeIndexLabel}
            </span>
            <span className="text-zinc-600">/</span>
            <span className="text-zinc-400">{totalCountLabel}</span>
          </div>

          {/* Edge-faded Horizontal Chapter Pills */}
          <div
            className="no-scrollbar flex min-w-0 flex-1 items-center gap-0.5 overflow-x-auto px-2 py-0.5 lg:justify-between lg:px-1"
            style={{
              maskImage:
                'linear-gradient(to right, transparent 0%, black 12px, black calc(100% - 12px), transparent 100%)',
              WebkitMaskImage:
                'linear-gradient(to right, transparent 0%, black 12px, black calc(100% - 12px), transparent 100%)',
            }}
          >
            {PROJECTS_DATA.map((p) => {
              const isActive = activeProjectId === p.id
              return (
                <button
                  key={p.id}
                  ref={(el) => {
                    pillRefs.current[p.id] = el
                  }}
                  type="button"
                  onClick={() => onJumpTo(`#project-${p.slug}`)}
                  aria-current={isActive ? 'true' : undefined}
                  className={`flex shrink-0 items-center gap-1.5 rounded-lg border px-2 py-1 font-mono text-[10.5px] font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#2EFF7B] ${
                    isActive
                      ? 'bg-white/[0.1] text-white'
                      : 'border-transparent text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-200'
                  }`}
                  style={{
                    borderColor: isActive
                      ? `${p.theme.accentHex}88`
                      : 'transparent',
                    boxShadow: isActive
                      ? `0 0 18px -6px ${p.theme.accentHex}80`
                      : undefined,
                  }}
                >
                  <span
                    className="font-bold"
                    style={{ color: p.theme.accentHex }}
                  >
                    {p.indexLabel}
                  </span>
                  <span className="whitespace-nowrap">{p.title}</span>
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* Render all portfolio projects in curated presentation order */}
      {PROJECTS_DATA.map((project, index) => {
        const next = PROJECTS_DATA[index + 1]
        const nextProject: NextProjectLink | null = next
          ? {
              slug: next.slug,
              indexLabel: next.indexLabel,
              title: next.title,
              accentHex: next.theme.accentHex,
            }
          : null

        return (
          <ProjectChapter
            key={project.id}
            project={project}
            lang={lang}
            onOpenLightbox={onOpenLightbox}
            onJumpTo={onJumpTo}
            nextProject={nextProject}
            soundEnabled={soundEnabled}
          />
        )
      })}
    </section>
  )
}
