import React, { useEffect, useRef, useState } from 'react'
import { ArrowUp, ArrowUpRight, Check, Copy, Mail, MapPin } from 'lucide-react'
import { BEHANCE_EXACT_URL, PROFILE_DATA } from '../data/profileData'
import { Lang } from '../types/portfolio'
import { LiquidGlassPanel } from './LiquidGlassPanel'
import { LiveGlassButton } from './LiveGlassButton'

export interface ContactFooterProps {
  lang: Lang
  onJumpTo?: (selector: string) => void
}

export const ContactFooter: React.FC<ContactFooterProps> = React.memo(({
  lang,
  onJumpTo,
}) => {
  const [copied, setCopied] = useState(false)
  const copyTimerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current)
      }
    }
  }, [])

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(PROFILE_DATA.contact.email)
      setCopied(true)
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current)
      }
      copyTimerRef.current = window.setTimeout(() => {
        copyTimerRef.current = null
        setCopied(false)
      }, 2200)
    } catch {
      // Clipboard fallback ignored
    }
  }

  const handleBackToTop = () => {
    if (onJumpTo) {
      onJumpTo('#hero')
      return
    }
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  return (
    <footer
      id="connect"
      className="relative z-10 scroll-mt-24 overflow-hidden bg-gradient-to-b from-transparent via-[#05060A]/55 to-[#05060A]/90 pt-20 pb-24 sm:pt-28 sm:pb-16"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/[0.12] to-transparent"
      />
      {/* Atmospheric top horizon glow */}
      <div
        className="pointer-events-none absolute -top-32 left-1/2 h-64 w-[42rem] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(46,255,123,0.12)_0%,rgba(139,61,255,0.08)_45%,transparent_72%)] blur-3xl"
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-8 lg:px-12">
        {/* Top Row: Eyebrow + Magnetic Back to Top */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.09] pb-6">
          <div className="flex flex-wrap items-center gap-3">
            <span className="h-1.5 w-1.5 rounded-full bg-[#2EFF7B] shadow-[0_0_10px_#2EFF7B]" />
            <p className="font-mono text-xs font-bold tracking-[0.26em] text-[#2EFF7B] uppercase">
              {lang === 'en' ? "LET'S CONNECT" : 'CONECTEMOS'}
            </p>
            <span className="hidden font-mono text-[10.5px] tracking-[0.18em] text-zinc-500 uppercase sm:inline">
              / {lang === 'en' ? 'COMMISSIONS & XR COLLABORATIONS' : 'COMISIONES Y COLABORACIONES XR'}
            </span>
          </div>

          <LiveGlassButton
            material="clear"
            size="sm"
            tint={0.16}
            onClick={handleBackToTop}
            icon={<ArrowUp className="h-3.5 w-3.5 text-[#2EFF7B]" />}
            iconPosition="end"
            data-cursor="TOP"
            aria-label={lang === 'en' ? 'Back to top' : 'Volver arriba'}
            className="font-mono text-[10.5px] font-semibold tracking-[0.18em] text-zinc-200 uppercase"
          >
            {lang === 'en' ? 'Top' : 'Inicio'}
          </LiveGlassButton>
        </div>

        {/* Monumental Editorial Closing Statement */}
        <div className="mt-10 max-w-4xl sm:mt-12">
          <h2 className="display-safe break-words font-display text-[clamp(1.9rem,5.2vw,4.35rem)] leading-[0.98] font-extrabold tracking-[-0.03em] text-white">
            {lang === 'en'
              ? 'Let’s build living spaces together.'
              : 'Construyamos espacios vivos juntos.'}
          </h2>
        </div>

        {/* Studio Contact Channels — Liquid Glass Panels */}
        <div className="mt-10 grid items-stretch gap-4 sm:mt-12 sm:grid-cols-2 lg:grid-cols-3">
          {/* Email Card with Copy Toast Feedback */}
          <LiquidGlassPanel
            accentHex="#8B3DFF"
            tint={0.44}
            blur={6}
            className="h-full rounded-2xl p-5"
          >
            <div className="flex h-full items-center justify-between gap-3">
              <a
                href={`mailto:${PROFILE_DATA.contact.email}`}
                data-cursor="MAIL"
                className="flex min-w-0 items-center gap-3.5 text-zinc-100 transition hover:text-[#2EFF7B]"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#8B3DFF]/35 bg-[#8B3DFF]/15 text-[#c49bff]">
                  <Mail className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="font-mono text-[10px] tracking-[0.2em] text-zinc-400 uppercase">
                    Email
                  </p>
                  <p className="mt-0.5 truncate font-sans text-sm font-semibold">
                    {PROFILE_DATA.contact.email}
                  </p>
                </div>
              </a>

              <button
                type="button"
                onClick={copyEmail}
                aria-label={lang === 'en' ? 'Copy email' : 'Copiar correo'}
                className={`inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl border px-2.5 font-mono text-[10px] font-semibold tracking-wider uppercase transition ${
                  copied
                    ? 'border-[#2EFF7B]/60 bg-[#2EFF7B]/15 text-[#2EFF7B]'
                    : 'border-white/[0.14] bg-white/[0.04] text-zinc-300 hover:border-[#2EFF7B]/60 hover:text-[#2EFF7B]'
                }`}
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{lang === 'en' ? 'Copied' : 'Copiado'}</span>
                  </>
                ) : (
                  <Copy className="h-4 w-4 shrink-0" aria-hidden="true" />
                )}
              </button>
            </div>
          </LiquidGlassPanel>

          {/* Behance Exact URL Featured Card */}
          <LiquidGlassPanel
            accentHex="#2EFF7B"
            tint={0.4}
            blur={6}
            className="h-full rounded-2xl hover:-translate-y-0.5"
          >
            <a
              href={BEHANCE_EXACT_URL}
              target="_blank"
              rel="noopener noreferrer"
              data-cursor="OPEN"
              className="group flex h-full w-full items-center justify-between gap-3 p-5"
            >
              <div className="flex min-w-0 items-center gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#2EFF7B] font-mono text-xs font-extrabold text-[#05060A]">
                  Bē
                </span>
                <div className="min-w-0">
                  <p className="font-mono text-[10px] tracking-[0.2em] text-[#2EFF7B] uppercase">
                    Behance Portfolio
                  </p>
                  <p className="mt-0.5 truncate font-sans text-sm font-semibold text-white">
                    {PROFILE_DATA.contact.behanceLabel}
                  </p>
                </div>
              </div>
              <ArrowUpRight className="h-[18px] w-[18px] shrink-0 text-[#2EFF7B] transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
            </a>
          </LiquidGlassPanel>

          {/* Studio Location + Socials */}
          <LiquidGlassPanel
            accentHex="#8B3DFF"
            tint={0.44}
            blur={6}
            className="h-full rounded-2xl p-5 sm:col-span-2 lg:col-span-1"
          >
            <div className="flex h-full flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#8B3DFF]/35 bg-[#8B3DFF]/15 text-[#c49bff]">
                  <MapPin className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="font-mono text-[10px] tracking-[0.2em] text-zinc-400 uppercase">
                    {lang === 'en' ? 'Base & Socials' : 'Ubicación y Redes'}
                  </p>
                  <p className="mt-0.5 truncate font-sans text-sm font-semibold text-zinc-100">
                    {PROFILE_DATA.contact.location}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                <a
                  href={PROFILE_DATA.contact.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-cursor="OPEN"
                  className="rounded-xl border border-white/[0.12] bg-white/[0.04] px-3 py-1.5 text-zinc-200 transition hover:border-[#2EFF7B]/60 hover:text-white"
                >
                  IG: {PROFILE_DATA.contact.instagramHandle}
                </a>
                <a
                  href={PROFILE_DATA.contact.linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-cursor="OPEN"
                  className="rounded-xl border border-white/[0.12] bg-white/[0.04] px-3 py-1.5 text-zinc-200 transition hover:border-[#8B3DFF]/70 hover:text-white"
                >
                  in: {PROFILE_DATA.contact.linkedinLabel}
                </a>
              </div>
            </div>
          </LiquidGlassPanel>
        </div>

        {/* Colophon Row — extra right clearance for floating bottom-right control button */}
        <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-white/[0.08] pt-6 font-mono text-[10.5px] tracking-wider text-zinc-500 sm:pr-24">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span>
              © {PROFILE_DATA.year} {PROFILE_DATA.fullName} · Digital Interaction
            </span>
            <nav
              aria-label={lang === 'en' ? 'Footer navigation' : 'Navegación del pie'}
              className="flex flex-wrap items-center gap-3 text-zinc-400"
            >
              {(
                [
                  { href: '#practice', en: 'Practice', es: 'Práctica' },
                  { href: '#cv', en: 'Trajectory', es: 'Trayectoria' },
                  { href: '#awards', en: 'Awards', es: 'Premios' },
                  { href: '#works', en: 'Works', es: 'Obras' },
                ] as const
              ).map((link) => (
                <button
                  key={link.href}
                  type="button"
                  onClick={() => onJumpTo?.(link.href)}
                  className="transition-colors hover:text-[#2EFF7B]"
                >
                  {link[lang]}
                </button>
              ))}
            </nav>
          </div>
          <span>
            {lang === 'en'
              ? 'Built with React · Three.js · Custom GLSL · GSAP · Lenis'
              : 'Desarrollado con React · Three.js · GLSL Personalizado · GSAP · Lenis'}
          </span>
        </div>
      </div>
    </footer>
  )
})
