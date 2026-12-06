import React, { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  ArrowUpRight,
  Award,
  Briefcase,
  Code2,
  Cpu,
  GraduationCap,
  Languages,
  MapPin,
} from 'lucide-react'
import { GlassTabs } from '@/components/liquid-glass'
import { LiquidGlassPanel } from './LiquidGlassPanel'
import { PROFILE_DATA } from '../data/profileData'
import { PROJECTS_DATA } from '../data/projectsData'
import { Lang, ProjectData } from '../types/portfolio'
import { mediaUrl } from '../utils/mediaUrl'

export interface ProfileSectionProps {
  lang: Lang
  onJumpTo?: (selector: string) => void
}

export const PracticeIntroSection: React.FC<ProfileSectionProps> = ({
  lang,
}) => {
  return (
    <section
      id="practice"
      className="relative z-10 scroll-mt-[84px] overflow-x-clip bg-gradient-to-b from-transparent via-[#05060A]/30 to-transparent pt-20 pb-8 sm:pt-28"
    >
      {/* Localized obsidian legibility scrim under left editorial column (keeps WebGL continuous everywhere) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_75%_65%_at_25%_52%,rgba(5,6,10,0.68)_0%,rgba(5,6,10,0.28)_55%,transparent_100%)]"
      />
      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-8 lg:px-12">
        {/* Editorial Section Eyebrow */}
        <div className="mb-10 flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.09] pb-4 font-mono text-[10.5px] tracking-[0.22em] text-zinc-400 uppercase">
          <span className="flex items-center gap-2.5 text-[#2EFF7B]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#2EFF7B]" />
            {lang === 'en'
              ? '00 · PRACTICE & STATEMENT'
              : '00 · PRESENTACIÓN Y PRÁCTICA'}
          </span>
          <span>{PROFILE_DATA.greeting[lang]}</span>
        </div>

        <div className="grid items-end gap-5 lg:grid-cols-12 lg:gap-12">
          {/* Left: Bio & Editorial Statement */}
          <div className="min-w-0 space-y-6 pb-2 lg:col-span-7 lg:pb-20">
            <h2 className="display-safe break-words font-display text-[clamp(1.5rem,3.6vw,3.1rem)] leading-[1.08] font-extrabold tracking-[-0.025em] text-white">
              {lang === 'en' ? (
                <>
                  Memory, <span className="whitespace-nowrap">Space &amp;</span>{' '}
                  Computational Poetics
                </>
              ) : (
                <>
                  Memoria, <span className="whitespace-nowrap">Espacio y</span>{' '}
                  Poética Computacional
                </>
              )}
            </h2>

            <p className="max-w-2xl font-sans text-base leading-[1.78] text-zinc-200 sm:text-[1.075rem]">
              {PROFILE_DATA.bioStatement[lang]}
            </p>

            {/* Liquid Glass Metadata Strip */}
            <LiquidGlassPanel
              accentHex="#2EFF7B"
              tint={0.44}
              blur={6}
              className="rounded-2xl"
            >
              <div className="grid divide-y divide-white/[0.08] sm:grid-cols-2 sm:divide-x sm:divide-y-0">
                <div className="flex items-center gap-3 px-4 py-3.5">
                  <Languages className="h-4 w-4 shrink-0 text-[#2EFF7B]" />
                  <div className="min-w-0">
                    <p className="font-mono text-[9.5px] tracking-[0.2em] text-zinc-400 uppercase">
                      {lang === 'en' ? 'Languages' : 'Idiomas'}
                    </p>
                    <p className="mt-0.5 font-mono text-xs text-zinc-100">
                      {PROFILE_DATA.languages[lang]}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 px-4 py-3.5">
                  <MapPin className="h-4 w-4 shrink-0 text-[#8B3DFF]" />
                  <div className="min-w-0">
                    <p className="font-mono text-[9.5px] tracking-[0.2em] text-zinc-400 uppercase">
                      {lang === 'en' ? 'Base' : 'Ubicación'}
                    </p>
                    <p className="mt-0.5 font-mono text-xs text-zinc-100">
                      {PROFILE_DATA.contact.location} · 06°15&apos;N 75°34&apos;W
                    </p>
                  </div>
                </div>
              </div>
            </LiquidGlassPanel>
          </div>

          {/* Right: Borderless, Feather-Masked Cutout Portrait (zero rectangular backdrop box) */}
          <div className="relative flex min-w-0 flex-col items-center justify-end self-end lg:col-span-5 lg:items-end">
            <div className="relative flex w-full max-w-[360px] flex-col items-center justify-end sm:max-w-[440px] lg:items-end">
              {/* Wide circular ambient studio depth aura (fades to 0% well inside bounds — zero box clip) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-1/2 h-[380px] w-[380px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(5,6,10,0.68)_0%,rgba(139,61,255,0.22)_38%,rgba(46,255,123,0.1)_58%,transparent_74%)] blur-3xl sm:h-[460px] sm:w-[460px] lg:left-[56%]"
              />
              {/* Subtle open orbital silhouette ring */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-10 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full border border-white/[0.08] shadow-[inset_0_0_48px_rgba(46,255,123,0.06)] sm:h-80 sm:w-80 lg:left-[56%]"
              />

              {/* Directly alpha-feathered cutout portrait — no rectangular overlay divs */}
              <div className="relative z-10 flex w-full items-end justify-center lg:justify-end">
                <img
                  src={mediaUrl(PROFILE_DATA.portraitUrl)}
                  alt=""
                  aria-hidden="true"
                  decoding="async"
                  className="pointer-events-none absolute right-0 bottom-0 left-0 mx-auto h-[350px] w-auto scale-[1.03] object-contain object-bottom opacity-35 blur-[16px] brightness-[0.4] saturate-150 select-none sm:h-[440px] lg:right-0 lg:left-auto lg:h-[500px]"
                  style={{
                    maskImage:
                      'linear-gradient(to bottom, #000 0%, #000 66%, transparent 98%)',
                    WebkitMaskImage:
                      'linear-gradient(to bottom, #000 0%, #000 66%, transparent 98%)',
                  }}
                />
                <img
                  src={mediaUrl(PROFILE_DATA.portraitUrl)}
                  alt={PROFILE_DATA.fullName}
                  decoding="async"
                  className="relative z-10 h-[350px] w-auto object-contain object-bottom sm:h-[440px] lg:h-[500px]"
                  style={{
                    filter:
                      'brightness(0.88) contrast(1.06) saturate(0.95) drop-shadow(0 16px 30px rgba(3, 5, 10, 0.85)) drop-shadow(0 0 22px rgba(46, 255, 123, 0.14)) drop-shadow(-8px -6px 24px rgba(139, 61, 255, 0.16))',
                    maskImage:
                      'radial-gradient(ellipse 56% 62% at 50% 40%, #000 56%, rgba(0,0,0,0.75) 78%, transparent 100%), linear-gradient(to bottom, #000 0%, #000 68%, rgba(0,0,0,0.5) 85%, transparent 99%)',
                    WebkitMaskImage:
                      'radial-gradient(ellipse 56% 62% at 50% 40%, #000 56%, rgba(0,0,0,0.75) 78%, transparent 100%), linear-gradient(to bottom, #000 0%, #000 68%, rgba(0,0,0,0.5) 85%, transparent 99%)',
                    maskComposite: 'intersect',
                    WebkitMaskComposite: 'source-in',
                  }}
                />
              </div>

              {/* Liquid Glass studio signature pill — centered safely on mobile, anchored left on desktop */}
              <LiquidGlassPanel
                accentHex="#2EFF7B"
                tint={0.46}
                blur={5}
                liveOnHover={false}
                className="pointer-events-none relative z-30 -mt-6 w-fit max-w-full rounded-2xl px-3.5 py-2 sm:absolute sm:bottom-5 sm:left-2 sm:mt-0 lg:left-0"
              >
                <div className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#2EFF7B] shadow-[0_0_8px_#2EFF7B]" />
                  <span className="truncate font-mono text-[10px] font-semibold tracking-[0.16em] text-zinc-100 uppercase">
                    {PROFILE_DATA.fullName}
                  </span>
                </div>
                <p className="mt-0.5 pl-3.5 font-mono text-[9.5px] tracking-[0.14em] text-[#2EFF7B]/90 uppercase">
                  Digital Interaction · {PROFILE_DATA.year}
                </p>
              </LiquidGlassPanel>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export const TrajectoryAndAwardsSection: React.FC<ProfileSectionProps> = ({
  lang,
  onJumpTo,
}) => {
  const [careerYearFilter, setCareerYearFilter] = useState<string>('ALL')
  const years = ['ALL', '2026', '2025', '2024']

  const filteredCareer =
    careerYearFilter === 'ALL'
      ? PROFILE_DATA.careerOverview
      : PROFILE_DATA.careerOverview.filter((c) => c.year === careerYearFilter)

  const awardProjectMap = useMemo(() => {
    const map = new Map<string, ProjectData>()
    for (const project of PROJECTS_DATA) {
      if (!project.awardRefs) continue
      for (const refId of project.awardRefs) {
        map.set(refId, project)
      }
    }
    return map
  }, [])

  const handleAwardJump = (slug: string) => {
    const selector = `#project-${slug}`
    if (onJumpTo) {
      onJumpTo(selector)
      return
    }
    if (typeof document !== 'undefined') {
      document.querySelector(selector)?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      })
    }
  }

  return (
    <section className="relative z-10 bg-gradient-to-b from-transparent via-[#05060A]/18 to-transparent py-24 sm:py-32">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/[0.1] to-transparent"
      />
      <div className="mx-auto max-w-7xl px-4 sm:px-8 lg:px-12">
        {/* ======================== 08 & 09. CAREER OVERVIEW & EDUCATION ======================== */}
        <div
          id="cv"
          className="grid scroll-mt-24 gap-8 lg:grid-cols-12 lg:gap-10"
        >
          {/* Career Overview — Liquid Glass Panel */}
          <LiquidGlassPanel
            accentHex="#2EFF7B"
            tint={0.44}
            blur={7}
            className="min-w-0 rounded-3xl p-5 sm:p-7 lg:col-span-7"
          >
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="mb-1.5 font-mono text-[10px] tracking-[0.22em] text-zinc-500 uppercase">
                  {lang === 'en' ? '00.1 · TRAJECTORY' : '00.1 · TRAYECTORIA'}
                </p>
                <div className="flex items-center gap-2.5">
                  <Briefcase className="h-4 w-4 text-[#2EFF7B]" />
                  <h3 className="display-safe font-display text-[clamp(1.25rem,2.4vw,1.75rem)] font-bold tracking-tight text-white">
                    {lang === 'en' ? 'CAREER OVERVIEW' : 'TRAYECTORIA PROFESIONAL'}
                  </h3>
                </div>
              </div>

              <GlassTabs
                aria-label={
                  lang === 'en'
                    ? 'Filter career by year'
                    : 'Filtrar trayectoria por año'
                }
                size="sm"
                value={careerYearFilter}
                onValueChange={setCareerYearFilter}
                options={years.map((yr) => ({
                  value: yr,
                  label: yr === 'ALL' ? (lang === 'en' ? 'ALL' : 'TODO') : yr,
                }))}
                highlightClassName="bg-[#157A3F]"
                className="border border-white/[0.12] bg-black/45 font-mono"
              />
            </div>

            <div className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
              {filteredCareer.map((entry, idx) => (
                <motion.div
                  key={`${entry.year}-${entry.organization}-${idx}`}
                  initial={{ opacity: 0, y: 8 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.28, delay: Math.min(idx * 0.025, 0.2) }}
                  className="group relative flex flex-col justify-between gap-1.5 py-3.5 pl-3 transition-colors duration-200 hover:bg-white/[0.025] sm:flex-row sm:items-center sm:gap-6 sm:pr-2"
                >
                  <span
                    className="pointer-events-none absolute top-2 bottom-2 left-0 w-[2px] origin-center scale-y-0 rounded-full bg-[#2EFF7B] transition-transform duration-300 group-hover:scale-y-100"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="font-sans text-[14.5px] font-semibold text-zinc-100 transition-colors group-hover:text-white">
                      {entry.role[lang]}
                    </p>
                    <p className="mt-0.5 text-xs text-zinc-400">
                      {entry.organization}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono text-xs font-semibold tracking-wider text-[#2EFF7B]/90">
                    {entry.year}
                  </span>
                </motion.div>
              ))}
            </div>
          </LiquidGlassPanel>

          {/* Education — Liquid Glass Panel */}
          <LiquidGlassPanel
            accentHex="#8B3DFF"
            tint={0.44}
            blur={7}
            className="min-w-0 rounded-3xl p-5 sm:p-7 lg:col-span-5"
          >
            <div className="mb-6">
              <p className="mb-1.5 font-mono text-[10px] tracking-[0.22em] text-zinc-500 uppercase">
                {lang === 'en' ? '00.2 · FORMATION' : '00.2 · FORMACIÓN'}
              </p>
              <div className="flex items-center gap-2.5">
                <GraduationCap className="h-4 w-4 text-[#8B3DFF]" />
                <h3 className="display-safe font-display text-[clamp(1.25rem,2.4vw,1.75rem)] font-bold tracking-tight text-white">
                  {lang === 'en' ? 'EDUCATION' : 'EDUCACIÓN'}
                </h3>
              </div>
            </div>

            <div className="relative space-y-5 border-l border-white/[0.11] pl-6">
              {PROFILE_DATA.education.map((edu, idx) => (
                <div
                  key={`${edu.year}-${idx}`}
                  className="group relative pb-1"
                >
                  <span
                    className="absolute top-1.5 -left-[28.5px] h-2 w-2 rounded-full border border-[#8B3DFF] bg-[#05060A] transition-colors duration-300 group-hover:bg-[#8B3DFF]"
                    aria-hidden="true"
                  />
                  <span className="font-mono text-[11px] font-semibold tracking-wider text-[#a770ff]">
                    {edu.year}
                  </span>
                  <p className="mt-0.5 font-sans text-sm font-semibold leading-snug text-zinc-100 group-hover:text-white">
                    {edu.degree[lang]}
                  </p>
                  <p className="mt-0.5 text-xs text-zinc-400">
                    {edu.institution}
                  </p>
                </div>
              ))}
            </div>
          </LiquidGlassPanel>
        </div>

        {/* ======================== 10. SOFTWARE SKILLS MATRIX ======================== */}
        <div className="mt-24 border-t border-white/[0.09] pt-16">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="mb-1.5 font-mono text-[10px] tracking-[0.22em] text-zinc-400 uppercase">
                {lang === 'en' ? '00.3 · TECHNICAL STACK' : '00.3 · STACK TÉCNICO'}
              </p>
              <div className="flex items-center gap-2.5">
                <Code2 className="h-4 w-4 text-[#2EFF7B]" />
                <h3 className="display-safe font-display text-[clamp(1.25rem,2.4vw,1.75rem)] font-bold tracking-tight text-white">
                  {lang === 'en' ? 'SOFTWARE SKILLS' : 'HERRAMIENTAS Y SOFTWARE'}
                </h3>
              </div>
            </div>
            <span className="font-mono text-[11px] tracking-[0.2em] text-zinc-400 uppercase">
              3D · POST · CODE · AI
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PROFILE_DATA.softwareSkills.map((group, idx) => {
              const cardAccent = idx % 2 === 0 ? '#2EFF7B' : '#8B3DFF'
              return (
                <LiquidGlassPanel
                  key={group.id}
                  accentHex={cardAccent}
                  tint={0.4}
                  blur={6}
                  className="rounded-2xl p-6 hover:-translate-y-0.5"
                >
                  <div className="mb-4 flex items-center justify-between border-b border-white/[0.1] pb-3">
                    <div className="flex items-center gap-2">
                      <Cpu
                        className="h-3.5 w-3.5"
                        style={{ color: cardAccent }}
                      />
                      <h4 className="font-mono text-[11px] font-bold tracking-[0.18em] text-[#2EFF7B] uppercase">
                        {group.category[lang]}
                      </h4>
                    </div>
                    <span className="font-mono text-[10px] text-zinc-400">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                  </div>

                  <ul className="space-y-2.5">
                    {group.items.map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2.5 font-sans text-[13px] font-medium leading-snug text-zinc-100"
                      >
                        <span
                          className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full opacity-75"
                          style={{ backgroundColor: cardAccent }}
                          aria-hidden="true"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </LiquidGlassPanel>
              )
            })}
          </div>
        </div>

        {/* ======================== 11. AWARDS & RECOGNITIONS ======================== */}
        <div
          id="awards"
          className="mt-24 scroll-mt-24 border-t border-white/[0.09] pt-16"
        >
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="mb-1.5 font-mono text-[10px] tracking-[0.22em] text-zinc-400 uppercase">
                {lang === 'en' ? '00.4 · HONORS' : '00.4 · DISTINCIONES'}
              </p>
              <div className="flex items-center gap-2.5">
                <Award className="h-4 w-4 text-[#2EFF7B]" />
                <h3 className="display-safe font-display text-[clamp(1.25rem,2.4vw,1.75rem)] font-bold tracking-tight text-white">
                  {lang === 'en' ? 'AWARDS & RECOGNITIONS' : 'PREMIOS Y RECONOCIMIENTOS'}
                </h3>
              </div>
            </div>
            <span className="font-mono text-xs tracking-[0.2em] text-zinc-300">
              2025 — 2026
            </span>
          </div>

          {/* Balanced 6-col desktop grid: 2 featured 2026 Liquid Glass awards (span 3) + 3 awards (span 2) */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-6">
            {PROFILE_DATA.awards.map((award, idx) => {
              const isFeatured = idx < 2
              const linkedProject = awardProjectMap.get(award.id) || null
              const accent = linkedProject?.theme.accentHex || '#2EFF7B'
              const spanClass = isFeatured
                ? 'lg:col-span-3'
                : idx === PROFILE_DATA.awards.length - 1
                  ? 'md:col-span-2 lg:col-span-2'
                  : 'lg:col-span-2'

              const cardInner = (
                <>
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="inline-flex min-w-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider whitespace-nowrap backdrop-blur-sm"
                        style={{
                          borderColor: `${accent}66`,
                          backgroundColor: `${accent}1A`,
                          color: accent,
                        }}
                      >
                        <span
                          className="h-1 w-1 shrink-0 rounded-full"
                          style={{ backgroundColor: accent }}
                        />
                        <span className="truncate">
                          {award.year} · {award.project}
                        </span>
                      </span>

                      {linkedProject ? (
                        <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[10px] tracking-wider text-zinc-300 uppercase transition-colors group-hover:text-white">
                          <span>{lang === 'en' ? 'Work' : 'Obra'}</span>
                          <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                        </span>
                      ) : null}
                    </div>

                    <h4
                      className={`mt-4 font-sans font-semibold leading-snug text-white ${
                        isFeatured ? 'text-lg sm:text-xl' : 'text-[15.5px] sm:text-base'
                      }`}
                    >
                      {award.title[lang]}
                    </h4>
                  </div>

                  <p className="mt-5 border-t border-white/[0.1] pt-3 font-sans text-xs leading-relaxed text-zinc-300">
                    {award.venue}
                  </p>
                </>
              )

              if (linkedProject) {
                return (
                  <LiquidGlassPanel
                    key={award.id}
                    accentHex={accent}
                    tint={0.4}
                    blur={6}
                    className={`rounded-2xl hover:-translate-y-0.5 ${spanClass}`}
                  >
                    <button
                      type="button"
                      onClick={() => handleAwardJump(linkedProject.slug)}
                      data-cursor="WORK"
                      className="flex h-full w-full cursor-pointer flex-col justify-between p-5 text-left focus-visible:outline-none sm:p-6"
                    >
                      {cardInner}
                    </button>
                  </LiquidGlassPanel>
                )
              }

              return (
                <LiquidGlassPanel
                  key={award.id}
                  accentHex={accent}
                  tint={0.4}
                  blur={6}
                  className={`rounded-2xl hover:-translate-y-0.5 ${spanClass}`}
                >
                  <article className="flex h-full w-full flex-col justify-between p-5 text-left sm:p-6">
                    {cardInner}
                  </article>
                </LiquidGlassPanel>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}

export const ProfileSection: React.FC<ProfileSectionProps> = ({
  lang,
  onJumpTo,
}) => (
  <>
    <PracticeIntroSection lang={lang} onJumpTo={onJumpTo} />
    <TrajectoryAndAwardsSection lang={lang} onJumpTo={onJumpTo} />
  </>
)
