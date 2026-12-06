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
  borderAlpha: 0.3,
  borderWidth: 1.0,
  outlineColor: '#000000',
  outlineAlpha: 0.22,
  outlineWidth: 0.25,
  refraction: 1.18,
  bendDepth: 0.74,
  bendCurve: 10,
  saturation: 1.65,
  frostMix: 0.92,
}

export interface LiquidGlassPanelProps
  extends Omit<GlassCardProps, 'material' | 'optics'> {
  /** Optional chromatic accent hex for the top specular rim hairline. */
  accentHex?: string
  /** Optional override optics merged over PORTFOLIO_GLASS_OPTICS. */
  optics?: GlassOptics
  /**
   * When true (default), activates real-time live WebGL backdrop refraction
   * strictly while the pointer hovers this panel and it is visible in viewport.
   * At rest, zero per-frame snapshots run.
   */
  liveOnHover?: boolean
}

export const LiquidGlassPanel: React.FC<LiquidGlassPanelProps> = ({
  children,
  accentHex,
  tint = 0.42,
  blur = 6,
  live = false,
  liveOnHover = true,
  optics,
  className = '',
  onMouseEnter,
  onMouseLeave,
  ...rest
}) => {
  const wrapperRef = useRef<HTMLDivElement>(null)
  const [inView, setInView] = useState(false)
  const [hovered, setHovered] = useState(false)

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
          }, 120)
        }
      },
      { rootMargin: '60px 0px' }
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

  const shouldLive = inView && (live || (liveOnHover && hovered))

  const handleMouseEnter: React.MouseEventHandler<HTMLDivElement> = (e) => {
    if (liveOnHover) setHovered(true)
    onMouseEnter?.(e)
  }

  const handleMouseLeave: React.MouseEventHandler<HTMLDivElement> = (e) => {
    if (liveOnHover) setHovered(false)
    onMouseLeave?.(e)
  }

  return (
    <div ref={wrapperRef} className="contents">
      <GlassCard
        material="clear"
        tint={tint}
        blur={blur}
        live={shouldLive}
        optics={mergedOptics}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        className={`group relative rounded-2xl text-zinc-100 transition-transform duration-300 ${className}`}
        {...rest}
      >
        {/* Clipped inner specular sheen + top chromatic accent edge (keeps outer glass rim unclipped) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 overflow-hidden rounded-[inherit]"
        >
          {accentHex ? (
            <div
              className="absolute top-0 right-6 left-6 h-px opacity-55 transition-opacity duration-300 group-hover:opacity-100"
              style={{
                background: `linear-gradient(90deg, transparent 0%, ${accentHex} 50%, transparent 100%)`,
              }}
            />
          ) : null}
          <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-white/[0.07] via-white/[0.015] to-transparent" />
        </div>

        <div className="relative z-10 flex h-full w-full flex-col">{children}</div>
      </GlassCard>
    </div>
  )
}
