import React from 'react'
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

export const HeroSection: React.FC<HeroSectionProps> = ({ lang, onJumpTo }) => {
  const totalCount = String(PROJECTS_DATA.length).padStart(2, '0')

  return (
    <section
      id="hero"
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

      <div className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center text-center">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
          className="mb-5 flex items-center justify-center gap-3"
        >
          <span className="h-px w-6 bg-[#2EFF7B]/75" aria-hidden="true" />
          <p className="font-mono text-[11px] font-semibold tracking-[0.28em] text-zinc-300 uppercase sm:text-xs">
            {PROFILE_DATA.greeting[lang]}
          </p>
          <span className="h-px w-6 bg-[#2EFF7B]/75" aria-hidden="true" />
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
          className="display-safe font-display text-[clamp(1.65rem,4.3vw,3.65rem)] leading-[0.98] font-extrabold tracking-[-0.03em] text-white"
        >
          <span className="block">PORTFOLIO</span>{' '}
          <span className="block bg-gradient-to-r from-[#2EFF7B] via-emerald-100 to-white bg-clip-text text-transparent">
            SPATIAL SYSTEMS &amp;
          </span>{' '}
          <span className="block bg-gradient-to-b from-zinc-100 via-zinc-300 to-zinc-500 bg-clip-text text-transparent">
            CREATIVE TECHNOLOGY
          </span>
        </motion.h1>

        {/* Artist Identity Lockup */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="mt-7 flex flex-col items-center sm:mt-8"
        >
          <span
            className="mb-4 h-px w-12 bg-[#2EFF7B]/55"
            aria-hidden="true"
          />
          <p className="font-sans text-lg font-bold tracking-[0.14em] text-white uppercase sm:text-xl">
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
          transition={{ duration: 0.65, delay: 0.28, ease: [0.22, 1, 0.36, 1] }}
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
