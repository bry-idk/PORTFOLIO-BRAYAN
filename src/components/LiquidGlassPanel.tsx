import React, { useEffect, useMemo, useRef, useState } from 'react'
import { GlassCard, type GlassCardProps, type GlassOptics } from '@/components/liquid-glass'

/**
 * Dark obsidian Liquid Glass optical preset tuned for the live WebGL fluid canvas.
 * Keeps the verbatim liquid-glass WebGL2 engine untouched while replacing the default
 * neutral-grey dark tint with deep obsidian refraction, vivid backdrop saturation,
 * and a crisp glass specular rim.
 */
export const PORTFOLIO_GLASS_OPTICS: GlassOptics = {
  tintColor: '#070A12',
  borderColor: '#ffffff',
  borderAlpha: 0.68,
  borderWidth: 1.55,
  outlineColor: '#000000',
  outlineAlpha: 0.32,
  outlineWidth: 0.35,
  refraction: 1.22,
  bendDepth: 0.76,
  bendCurve: 10,
  saturation: 1.7,
  frostMix: 0.9,
}

export interface LiquidGlassPanelProps
  extends Omit<GlassCardProps, 'material' | 'optics'> {
  /** Optional chromatic accent hex for the top specular rim hairline. */
  accentHex?: string
  /** Optional override optics merged over PORTFOLIO_GLASS_OPTICS. */
  optics?: GlassOptics
  /**
   * Keeps WebGL2 backdrop refraction continuously fluid whenever this panel is
   * visible in the viewport (independent of pointer hover), automatically
   * pausing off-screen and when the tab is hidden or reduced motion is set.
   * Defaults to true.
   */
  liveInView?: boolean
}

function getPrefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export const LiquidGlassPanel: React.FC<LiquidGlassPanelProps> = ({
  children,
  accentHex,
  tint = 0.42,
  blur = 6,
  live,
  liveInView = true,
  optics,
  className = '',
  ...rest
}) => {
  const wrapperRef = useRef<HTMLDivElement>(null)
  const [inView, setInView] = useState(false)
  const [tabVisible, setTabVisible] = useState(
    typeof document === 'undefined' ? true : !document.hidden
  )
  const [reducedMotion, setReducedMotion] = useState(getPrefersReducedMotion)

  useEffect(() => {
    if (typeof document === 'undefined') return
    const onVisibility = () => setTabVisible(!document.hidden)
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return
    }
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReducedMotion(mq.matches)
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches)
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', onChange)
      return () => mq.removeEventListener('change', onChange)
    }
  }, [])

  useEffect(() => {
    const wrapper = wrapperRef.current
    const host = wrapper?.querySelector<HTMLElement>('[data-glass-host]')
    if (!host || typeof IntersectionObserver === 'undefined') {
      setInView(true)
      return
    }

    let settleTimer: number | null = null
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0]
        if (!entry) return
        const visible = entry.isIntersecting
        setInView(visible)

        if (visible) {
          if (settleTimer !== null) window.clearTimeout(settleTimer)
          settleTimer = window.setTimeout(() => {
            host.dispatchEvent(new Event('glass-measure'))
          }, 90)
        }
      },
      { rootMargin: '80px 0px' }
    )

    observer.observe(host)

    let resizeTimer: number | null = null
    let resizeObserver: ResizeObserver | null = null
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => {
        if (resizeTimer !== null) window.clearTimeout(resizeTimer)
        resizeTimer = window.setTimeout(() => {
          host.dispatchEvent(new Event('glass-measure'))
        }, 80)
      })
      resizeObserver.observe(host)
    }

    return () => {
      observer.disconnect()
      resizeObserver?.disconnect()
      if (settleTimer !== null) window.clearTimeout(settleTimer)
      if (resizeTimer !== null) window.clearTimeout(resizeTimer)
    }
  }, [])

  const mergedOptics = useMemo<GlassOptics>(
    () => ({
      ...PORTFOLIO_GLASS_OPTICS,
      ...optics,
    }),
    [optics]
  )

  const shouldLive =
    tabVisible &&
    !reducedMotion &&
    inView &&
    (live !== undefined ? live : liveInView)

  const rimAccent = accentHex ?? '#2EFF7B'

  return (
    <div ref={wrapperRef} className="contents">
      <GlassCard
        material="clear"
        tint={tint}
        blur={blur}
        live={shouldLive}
        optics={mergedOptics}
        className={`group relative rounded-2xl text-zinc-100 transition-transform duration-300 ${className}`}
        {...rest}
      >
        {/* Illuminated perimeter bezel + luminous specular edge glow */}
        <div
          aria-hidden="true"
          data-glass-skip=""
          className="pointer-events-none absolute inset-0 z-20 rounded-[inherit] transition-opacity duration-300"
          style={{
            boxShadow: `inset 0 0 0 1px rgba(255,255,255,0.28), inset 0 1px 0 0 rgba(255,255,255,0.62), inset 0 0 28px -12px ${rimAccent}55, 0 0 0 1px ${rimAccent}40, 0 0 32px -12px ${rimAccent}50`,
          }}
        />

        {/* Clipped inner specular sheen + luminous top chromatic accent edge */}
        <div
          aria-hidden="true"
          data-glass-skip=""
          className="pointer-events-none absolute inset-0 z-0 overflow-hidden rounded-[inherit]"
        >
          <div
            className="absolute top-0 right-5 left-5 h-[2px] opacity-85 transition-opacity duration-300 group-hover:opacity-100"
            style={{
              background: `linear-gradient(90deg, transparent 0%, ${rimAccent}CC 28%, rgba(255,255,255,0.92) 50%, ${rimAccent}CC 72%, transparent 100%)`,
              boxShadow: `0 0 14px 1px ${rimAccent}80`,
            }}
          />
          <div
            className="absolute inset-x-0 top-0 h-28 opacity-75 transition-opacity duration-300 group-hover:opacity-100"
            style={{
              background: `linear-gradient(180deg, ${rimAccent}18 0%, rgba(255,255,255,0.04) 36%, transparent 100%)`,
            }}
          />
        </div>

        {/* data-glass-skip keeps sibling panels from walking this card's inner DOM tree during backdrop capture */}
        <div data-glass-skip="" className="relative z-10 flex h-full w-full flex-col">
          {children}
        </div>
      </GlassCard>
    </div>
  )
}
