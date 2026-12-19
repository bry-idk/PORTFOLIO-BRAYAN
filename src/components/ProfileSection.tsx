import React, { useMemo } from 'react'
import { motion } from 'framer-motion'
import {
  ArrowUpRight,
  Award,
  Box,
  Briefcase,
  Code2,
  Compass,
  Cpu,
  Film,
  GraduationCap,
  Languages,
  MapPin,
  Sparkles,
} from 'lucide-react'
import { LiquidGlassPanel } from './LiquidGlassPanel'
import { PROFILE_DATA } from '../data/profileData'
import { PROJECTS_DATA } from '../data/projectsData'
import { Lang, ProjectData } from '../types/portfolio'
import { mediaUrl } from '../utils/mediaUrl'

export const CountryFlag: React.FC<{
  code: 'co' | 'us'
  className?: string
  title?: string
}> = ({ code, className = 'h-3.5 w-5', title }) => {
  if (code === 'co') {
    return (
      <svg
        viewBox="0 0 24 16"
        aria-hidden="true"
        className={`${className} shrink-0 rounded-[2px] ring-1 ring-white/15`}
      >
        {title ? <title>{title}</title> : null}
        <rect width="24" height="8" y="0" fill="#FCD116" />
        <rect width="24" height="4" y="8" fill="#003893" />
        <rect width="24" height="4" y="12" fill="#CE1126" />
      </svg>
    )
  }

  return (
    <svg
      viewBox="0 0 24 16"
      aria-hidden="true"
      className={`${className} shrink-0 rounded-[2px] ring-1 ring-white/15`}
    >
      {title ? <title>{title}</title> : null}
      <rect width="24" height="16" fill="#FFFFFF" />
      <rect width="24" height="2" y="0" fill="#B22234" />
      <rect width="24" height="2" y="4" fill="#B22234" />
      <rect width="24" height="2" y="8" fill="#B22234" />
      <rect width="24" height="2" y="12" fill="#B22234" />
      <rect width="24" height="1" y="15" fill="#B22234" />
      <rect width="10" height="8.6" x="0" y="0" fill="#3C3B6E" />
      <circle cx="2.5" cy="2.3" r="0.65" fill="#FFFFFF" />
      <circle cx="5" cy="2.3" r="0.65" fill="#FFFFFF" />
      <circle cx="7.5" cy="2.3" r="0.65" fill="#FFFFFF" />
      <circle cx="3.75" cy="4.3" r="0.65" fill="#FFFFFF" />
      <circle cx="6.25" cy="4.3" r="0.65" fill="#FFFFFF" />
      <circle cx="2.5" cy="6.3" r="0.65" fill="#FFFFFF" />
      <circle cx="5" cy="6.3" r="0.65" fill="#FFFFFF" />
      <circle cx="7.5" cy="6.3" r="0.65" fill="#FFFFFF" />
    </svg>
  )
}

interface ProfileSectionProps {
  lang: Lang
  onJumpTo?: (selector: string) => void
}

export const PracticeIntroSection: React.FC<ProfileSectionProps> = React.memo(({
  lang,
}) => {
  return (
    <section
      id="practice"
      className="relative z-10 scroll-mt-[84px] overflow-x-clip bg-gradient-to-b from-transparent via-[#05060A]/30 to-transparent py-16 sm:py-24"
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
              ? 'PRACTICE & STATEMENT'
              : 'PRESENTACIÓN Y PRÁCTICA'}
          </span>
          <span>{PROFILE_DATA.greeting[lang]}</span>
        </div>

        <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Left: Bio & Editorial Statement */}
          <div className="min-w-0 space-y-6 lg:col-span-7">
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

            <p className="max-w-[60ch] font-sans text-base leading-[1.76] text-zinc-200 sm:text-[1.06rem]">
              {PROFILE_DATA.bioStatement[lang]}
            </p>

            {/* Liquid Glass Studio Dossier Strip */}
            <LiquidGlassPanel
              accentHex="#2EFF7B"
              tint={0.44}
              blur={6}
              className="rounded-2xl"
            >
              <div className="grid divide-y divide-white/[0.08] sm:grid-cols-[1.45fr_0.75fr] sm:divide-x sm:divide-y-0">
                <div className="flex items-center gap-3 px-4 py-3.5">
                  <Languages className="h-[18px] w-[18px] shrink-0 text-[#2EFF7B]" aria-hidden="true" />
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
                  <MapPin className="h-[18px] w-[18px] shrink-0 text-[#8B3DFF]" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="font-mono text-[9.5px] tracking-[0.2em] text-zinc-400 uppercase">
                      {lang === 'en' ? 'Base' : 'Ubicación'}
                    </p>
                    <p className="mt-0.5 font-mono text-xs text-zinc-100">
                      {PROFILE_DATA.contact.location}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 border-t border-white/[0.08] px-4 py-3.5 sm:col-span-2">
                  <Compass className="h-[18px] w-[18px] shrink-0 text-[#2EFF7B]" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="font-mono text-[9.5px] tracking-[0.2em] text-zinc-400 uppercase">
                      {lang === 'en' ? 'Core Disciplines' : 'Disciplinas Clave'}
                    </p>
                    <p className="mt-0.5 font-mono text-xs text-zinc-100">
                      {lang === 'en'
                        ? 'Creative Technologist · Interactive Installations · XR & Game Dev · Spatial Computing'
                        : 'Tecnólogo Creativo · Instalaciones Interactivas · XR y Videojuegos · Computación Espacial'}
                    </p>
                  </div>
                </div>
              </div>
            </LiquidGlassPanel>
          </div>

          {/* Right: Borderless, Feather-Masked Cutout Portrait (zero rectangular backdrop box) */}
          <div className="relative flex min-w-0 flex-col items-center justify-end lg:col-span-5 lg:items-end">
            <div className="relative flex w-full max-w-[350px] flex-col items-center justify-end sm:max-w-[420px] lg:items-end">
              {/* Wide circular ambient studio depth aura (fades to 0% well inside bounds — zero box clip) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-1/2 h-[360px] w-[360px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(5,6,10,0.68)_0%,rgba(139,61,255,0.22)_38%,rgba(46,255,123,0.1)_58%,transparent_74%)] blur-3xl sm:h-[440px] sm:w-[440px] lg:left-[56%]"
              />
              {/* Subtle open orbital silhouette ring */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-8 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full border border-white/[0.08] shadow-[inset_0_0_48px_rgba(46,255,123,0.06)] sm:h-80 sm:w-80 lg:left-[56%]"
              />

              {/* Directly alpha-feathered cutout portrait — no rectangular overlay divs */}
              <div className="relative z-10 flex w-full items-end justify-center lg:justify-end">
                <img
                  src={mediaUrl(PROFILE_DATA.portraitUrl)}
                  alt=""
                  aria-hidden="true"
                  decoding="async"
                  className="pointer-events-none absolute right-0 bottom-0 left-0 mx-auto h-[340px] w-auto scale-[1.03] object-contain object-bottom opacity-35 blur-[16px] brightness-[0.4] saturate-150 select-none sm:h-[420px] lg:right-0 lg:left-auto lg:h-[470px]"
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
                  className="relative z-10 h-[340px] w-auto object-contain object-bottom sm:h-[420px] lg:h-[470px]"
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
                className="pointer-events-none relative z-30 mx-auto -mt-5 w-fit max-w-full rounded-2xl px-4 py-2.5 sm:absolute sm:bottom-4 sm:left-3 sm:mx-0 sm:mt-0 lg:left-0"
              >
                <div className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#2EFF7B] shadow-[0_0_8px_#2EFF7B]" />
                  <span className="truncate font-mono text-[10px] font-semibold tracking-[0.16em] text-zinc-100 uppercase">
                    {PROFILE_DATA.fullName}
                  </span>
                </div>
              </LiquidGlassPanel>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
})

export const TrajectoryAndAwardsSection: React.FC<ProfileSectionProps> = React.memo(({
  lang,
  onJumpTo,
}) => {
  const groupedCareer = useMemo(() => {
    const groups: { year: string; entries: typeof PROFILE_DATA.careerOverview }[] = []
    for (const entry of PROFILE_DATA.careerOverview) {
      const last = groups[groups.length - 1]
      if (last && last.year === entry.year) {
        last.entries.push(entry)
      } else {
        groups.push({ year: entry.year, entries: [entry] })
      }
    }
    return groups
  }, [])

  const groupedEducation = useMemo(() => {
    const groups: { year: string; entries: typeof PROFILE_DATA.education }[] = []
    for (const entry of PROFILE_DATA.education) {
      const last = groups[groups.length - 1]
      if (last && last.year === entry.year) {
        last.entries.push(entry)
      } else {
        groups.push({ year: entry.year, entries: [entry] })
      }
    }
    return groups
  }, [])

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
    <section className="relative z-10 bg-gradient-to-b from-transparent via-[#05060A]/18 to-transparent py-16 sm:py-24">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/[0.1] to-transparent"
      />
      <div className="mx-auto max-w-7xl px-4 sm:px-8 lg:px-12">
        {/* ======================== 08 & 09. CAREER OVERVIEW & EDUCATION ======================== */}
        <div
          id="cv"
          className="grid scroll-mt-24 items-start gap-6 lg:grid-cols-12 lg:gap-8"
        >
          {/* Career Overview — Liquid Glass Panel */}
          <LiquidGlassPanel
            accentHex="#2EFF7B"
            tint={0.44}
            blur={7}
            className="flex min-w-0 flex-col rounded-3xl p-5 sm:p-7 lg:col-span-7"
          >
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
                <Briefcase
                  className="h-5 w-5 shrink-0 -translate-y-[1px] text-[#2EFF7B] sm:h-[22px] sm:w-[22px]"
                  aria-hidden="true"
                />
                <h3 className="display-safe font-display text-[clamp(1.2rem,2.3vw,1.65rem)] leading-none font-bold tracking-tight text-white">
                  {lang === 'en' ? 'CAREER OVERVIEW' : 'TRAYECTORIA PROFESIONAL'}
                </h3>
                <span
                  role="img"
                  aria-label={
                    lang === 'en'
                      ? 'Colombia, United States, Mexico, Canada'
                      : 'Colombia, Estados Unidos, México, Canadá'
                  }
                  title={
                    lang === 'en'
                      ? 'Colombia · United States · Mexico · Canada'
                      : 'Colombia · Estados Unidos · México · Canadá'
                  }
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.12] bg-white/[0.05] px-2.5 py-1"
                >
                  <CountryFlag code="co" />
                  <CountryFlag code="us" />
                  {/* Mexico */}
                  <svg
                    viewBox="0 0 24 16"
                    aria-hidden="true"
                    className="h-3.5 w-5 shrink-0 rounded-[2px] ring-1 ring-white/15"
                  >
                    <rect width="8" height="16" x="0" fill="#006847" />
                    <rect width="8" height="16" x="8" fill="#FFFFFF" />
                    <rect width="8" height="16" x="16" fill="#CE1126" />
                    <circle cx="12" cy="8" r="1.7" fill="#7A4E2D" />
                    <path
                      d="M10.4 8.6c.45.8 1.05 1.15 1.6 1.15s1.15-.35 1.6-1.15"
                      fill="none"
                      stroke="#2E7D32"
                      strokeWidth="0.7"
                      strokeLinecap="round"
                    />
                  </svg>
                  {/* Canada */}
                  <svg
                    viewBox="0 0 24 16"
                    aria-hidden="true"
                    className="h-3.5 w-5 shrink-0 rounded-[2px] ring-1 ring-white/15"
                  >
                    <rect width="6" height="16" x="0" fill="#D80621" />
                    <rect width="12" height="16" x="6" fill="#FFFFFF" />
                    <rect width="6" height="16" x="18" fill="#D80621" />
                    <path
                      d="M12 3.3l.9 2.2 1.7-.45-.65 1.85 1.4.4-.55 1.25.55.55-1.5.5.2.95-1.75-.3V12.7h-.7v-2.45l-1.75.3.2-.95-1.5-.5.55-.55-.55-1.25 1.4-.4-.65-1.85 1.7.45z"
                      fill="#D80621"
                    />
                  </svg>
                </span>
              </div>
            </div>

            <div className="relative space-y-6 pt-1 pl-0.5">
              {groupedCareer.map((group, groupIdx) => {
                const isLast = groupIdx === groupedCareer.length - 1
                return (
                  <motion.div
                    key={group.year}
                    initial={{ opacity: 0, y: 8 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{
                      duration: 0.28,
                      delay: Math.min(groupIdx * 0.05, 0.18),
                    }}
                    className="relative pl-7"
                  >
                    {!isLast && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute top-[10px] -bottom-[29px] left-[4px] w-[2px] bg-[#2EFF7B]/90 shadow-[0_0_10px_rgba(46,255,123,0.4)] sm:top-[11px] sm:-bottom-[30px]"
                      />
                    )}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute top-[5px] left-0 h-2.5 w-2.5 rounded-full bg-[#2EFF7B] shadow-[0_0_14px_rgba(46,255,123,0.75)] sm:top-[6px]"
                    />

                    <h4 className="font-year text-xl leading-none font-bold tracking-[0.03em] text-white sm:text-[1.4rem]">
                      {group.year}
                    </h4>

                    <div className="mt-2.5 space-y-3">
                      {group.entries.map((entry, idx) => (
                        <div
                          key={`${entry.year}-${entry.organization}-${idx}`}
                          className="group"
                        >
                          <p className="font-sans text-[15.5px] leading-snug font-semibold text-zinc-100 transition-colors group-hover:text-white sm:text-[16.5px]">
                            {entry.role[lang]}
                          </p>
                          <p className="mt-0.5 text-[13.5px] leading-snug text-zinc-400 sm:text-sm">
                            {entry.organization}
                          </p>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )
              })}
            </div>
          </LiquidGlassPanel>

          {/* Education — Liquid Glass Panel */}
          <LiquidGlassPanel
            accentHex="#8B3DFF"
            tint={0.44}
            blur={7}
            className="flex min-w-0 flex-col rounded-3xl p-5 sm:p-7 lg:col-span-5"
          >
            <div className="mb-6 flex items-center gap-2.5 sm:gap-3">
              <GraduationCap
                className="h-5 w-5 shrink-0 -translate-y-[0.5px] text-[#8B3DFF] sm:h-6 sm:w-6"
                aria-hidden="true"
              />
              <h3 className="display-safe font-display text-[clamp(1.2rem,2.3vw,1.65rem)] leading-none font-bold tracking-tight text-white">
                {lang === 'en' ? 'EDUCATION' : 'EDUCACIÓN'}
              </h3>
            </div>

            <div className="relative space-y-6 pt-1 pl-0.5">
              {groupedEducation.map((group, groupIdx) => {
                const isLast = groupIdx === groupedEducation.length - 1
                return (
                  <motion.div
                    key={group.year}
                    initial={{ opacity: 0, y: 8 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{
                      duration: 0.28,
                      delay: Math.min(groupIdx * 0.05, 0.18),
                    }}
                    className="relative pl-7"
                  >
                    {!isLast && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute top-[10px] -bottom-[29px] left-[4px] w-[2px] bg-[#8B3DFF]/90 shadow-[0_0_10px_rgba(139,61,255,0.45)] sm:top-[11px] sm:-bottom-[30px]"
                      />
                    )}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute top-[5px] left-0 h-2.5 w-2.5 rounded-full bg-[#8B3DFF] shadow-[0_0_14px_rgba(139,61,255,0.75)] sm:top-[6px]"
                    />

                    <h4 className="font-year text-xl leading-none font-bold tracking-[0.03em] text-white sm:text-[1.4rem]">
                      {group.year}
                    </h4>

                    <div className="mt-2.5 space-y-3">
                      {group.entries.map((edu, idx) => (
                        <div
                          key={`${edu.year}-${edu.institution}-${idx}`}
                          className="group"
                        >
                          <p className="font-sans text-[15.5px] leading-snug font-semibold text-zinc-100 transition-colors group-hover:text-white sm:text-[16.5px]">
                            {edu.degree[lang]}
                          </p>
                          <p className="mt-0.5 text-[13.5px] leading-snug text-zinc-400 sm:text-sm">
                            {edu.institution}
                          </p>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )
              })}
            </div>
          </LiquidGlassPanel>
        </div>

        {/* ======================== 10. SOFTWARE SKILLS MATRIX ======================== */}
        <div className="mt-20 border-t border-white/[0.09] pt-14">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div className="flex items-center gap-2.5 sm:gap-3">
              <Code2
                className="h-5 w-5 shrink-0 -translate-y-[1px] text-[#2EFF7B] sm:h-6 sm:w-6"
                aria-hidden="true"
              />
              <h3 className="display-safe font-display text-[clamp(1.25rem,2.4vw,1.75rem)] leading-none font-bold tracking-tight text-white">
                {lang === 'en' ? 'SOFTWARE SKILLS' : 'HERRAMIENTAS Y SOFTWARE'}
              </h3>
            </div>
            <span className="font-mono text-[11px] tracking-[0.2em] text-zinc-400 uppercase">
              3D · POST · CODE · AI
            </span>
          </div>

          <div className="grid items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.45fr)_minmax(0,1fr)]">
            {PROFILE_DATA.softwareSkills.map((group, idx) => {
              const cardAccent = idx % 2 === 0 ? '#2EFF7B' : '#8B3DFF'
              const hasSecondColumn = Boolean(
                group.secondaryItems && group.secondaryItems.length > 0
              )
              const totalCount =
                group.items.length + (group.secondaryItems?.length ?? 0)
              const CategoryIcon =
                group.id === '3d'
                  ? Box
                  : group.id === 'post-production'
                    ? Film
                    : group.id === 'code-scripting'
                      ? Code2
                      : group.id === 'ai'
                        ? Sparkles
                        : Cpu
              return (
                <LiquidGlassPanel
                  key={group.id}
                  accentHex={cardAccent}
                  tint={0.4}
                  blur={6}
                  className={`flex h-full flex-col rounded-2xl p-6 hover:-translate-y-0.5 ${
                    hasSecondColumn ? 'sm:col-span-2 lg:col-span-1' : ''
                  }`}
                >
                  <div className="mb-4 flex items-center justify-between gap-2 border-b border-white/[0.12] pb-3.5">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <CategoryIcon
                        className="h-[18px] w-[18px] shrink-0 -translate-y-[0.5px]"
                        style={{ color: cardAccent }}
                        aria-hidden="true"
                      />
                      <h4
                        className="font-display text-sm leading-none font-bold tracking-[0.04em] uppercase sm:text-[15px]"
                        style={{ color: cardAccent }}
                      >
                        {group.category[lang]}
                      </h4>
                    </div>
                    <span className="shrink-0 font-mono text-[10.5px] font-medium text-zinc-400">
                      {String(totalCount).padStart(2, '0')}
                    </span>
                  </div>

                  {hasSecondColumn ? (
                    <div className="grid grid-cols-2 gap-x-5">
                      <ul className="space-y-2.5">
                        {group.items.map((item) => (
                          <li
                            key={item}
                            className="flex items-start gap-2.5 font-sans text-[14.5px] leading-snug font-medium text-zinc-100 sm:text-[15px]"
                          >
                            <span
                              className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full opacity-85"
                              style={{ backgroundColor: cardAccent }}
                              aria-hidden="true"
                            />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                      <ul className="space-y-2.5">
                        {group.secondaryItems!.map((item) => (
                          <li
                            key={item}
                            className="flex items-start gap-2.5 font-sans text-[14.5px] leading-snug font-medium text-zinc-100 sm:text-[15px]"
                          >
                            <span
                              className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full opacity-85"
                              style={{ backgroundColor: cardAccent }}
                              aria-hidden="true"
                            />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : (
                    <ul className="space-y-2.5">
                      {group.items.map((item) => (
                        <li
                          key={item}
                          className="flex items-start gap-2.5 font-sans text-[14.5px] leading-snug font-medium text-zinc-100 sm:text-[15px]"
                        >
                          <span
                            className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full opacity-85"
                            style={{ backgroundColor: cardAccent }}
                            aria-hidden="true"
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </LiquidGlassPanel>
              )
            })}
          </div>
        </div>

        {/* ======================== 11. AWARDS & RECOGNITIONS ======================== */}
        <div
          id="awards"
          className="mt-20 scroll-mt-24 border-t border-white/[0.09] pt-14"
        >
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div className="flex items-center gap-2.5 sm:gap-3">
              <Award
                className="h-5 w-5 shrink-0 -translate-y-[1px] text-[#2EFF7B] sm:h-6 sm:w-6"
                aria-hidden="true"
              />
              <h3 className="display-safe font-display text-[clamp(1.25rem,2.4vw,1.75rem)] leading-none font-bold tracking-tight text-white">
                {lang === 'en' ? 'AWARDS & RECOGNITIONS' : 'PREMIOS Y RECONOCIMIENTOS'}
              </h3>
            </div>
            <span className="font-mono text-xs tracking-[0.2em] text-zinc-300">
              2025 — 2026
            </span>
          </div>

          {/* Balanced 6-card awards grid: 2x3 desktop, 3x2 tablet */}
          <div className="grid items-stretch gap-3.5 md:grid-cols-2 lg:grid-cols-3">
            {PROFILE_DATA.awards.map((award) => {
              const linkedProject = awardProjectMap.get(award.id) || null
              const accent = linkedProject?.theme.accentHex || '#2EFF7B'

              const countryLabel =
                award.country === 'us'
                  ? lang === 'en'
                    ? 'United States'
                    : 'Estados Unidos'
                  : 'Colombia'

              const cardInner = (
                <>
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="inline-flex min-w-0 items-center gap-2 border-l-2 bg-white/[0.045] px-2.5 py-1 font-mono text-[10.5px] leading-none font-semibold tracking-[0.12em] whitespace-nowrap"
                        style={{
                          borderLeftColor: accent,
                          color: accent,
                        }}
                      >
                        <span className="text-zinc-200 tabular-nums">
                          {award.year}
                        </span>
                        <span className="text-white/25" aria-hidden="true">
                          /
                        </span>
                        <span className="truncate tracking-[0.02em]">
                          {award.project}
                        </span>
                      </span>

                      {linkedProject ? (
                        <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[10px] leading-none tracking-wider text-zinc-300 uppercase transition-colors group-hover:text-white">
                          <span>{lang === 'en' ? 'Work' : 'Obra'}</span>
                          <ArrowUpRight className="h-3.5 w-3.5 shrink-0 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                        </span>
                      ) : null}
                    </div>

                    <h4 className="mt-3 text-balance font-sans text-[16.5px] leading-[1.3] font-semibold tracking-[-0.01em] text-white sm:text-[17.5px]">
                      {award.title[lang]}
                    </h4>
                  </div>

                  <div className="mt-3.5 flex items-start gap-2 border-t border-white/[0.1] pt-2.5 font-sans text-[13px] leading-[1.4] text-zinc-300">
                    {award.country ? (
                      <CountryFlag
                        code={award.country}
                        title={countryLabel}
                        className="mt-[2.5px] h-3 w-[18px]"
                      />
                    ) : null}
                    <span>{award.venue}</span>
                  </div>
                </>
              )

              if (linkedProject) {
                return (
                  <LiquidGlassPanel
                    key={award.id}
                    accentHex={accent}
                    tint={0.4}
                    blur={6}
                    className="h-full rounded-2xl hover:-translate-y-0.5"
                  >
                    <button
                      type="button"
                      onClick={() => handleAwardJump(linkedProject.slug)}
                      data-cursor="WORK"
                      className="group flex h-full w-full cursor-pointer flex-col justify-between p-4 text-left focus-visible:outline-none sm:px-5 sm:py-4"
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
                  className="h-full rounded-2xl hover:-translate-y-0.5"
                >
                  <article className="flex h-full w-full flex-col justify-between p-4 text-left sm:px-5 sm:py-4">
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
})

export const ProfileSection: React.FC<ProfileSectionProps> = ({
  lang,
  onJumpTo,
}) => (
  <>
    <PracticeIntroSection lang={lang} onJumpTo={onJumpTo} />
    <TrajectoryAndAwardsSection lang={lang} onJumpTo={onJumpTo} />
  </>
)
