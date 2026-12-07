import React from 'react'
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
  onJumpTo,
  onOpenLightbox,
  soundEnabled = false,
}) => {
  const totalCountLabel = String(PROJECTS_DATA.length).padStart(2, '0')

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
