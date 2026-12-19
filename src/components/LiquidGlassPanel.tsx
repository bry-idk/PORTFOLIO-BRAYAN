import React, { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { GlassLayer, type GlassCardProps, type GlassOptics } from '@/components/liquid-glass'
import { useLiquidGlassConfig } from '../context/LiquidGlassConfigContext'
import {
  observeElementResize,
  observeGlassVisibility,
  useDocumentVisible,
  useIsMobileGlassFallback,
  usePrefersReducedMotion,
} from '../utils/viewportEnv'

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

const CARD_BASE_OPTICS: GlassOptics = {
  bendMode: 'radial',
  borderColor: '#000000',
  borderAlpha: 0,
  borderWidth: 0.95,
  outlineColor: '#000000',
  outlineAlpha: 0,
  outlineWidth: 0.1,
  frostMix: 1,
  frostEdge: 1,
  saturation: 1.5,
  refraction: 1,
  bendDepth: 0.7,
  bendCurve: 12,
  dispersion: 0,
  magnify: 0,
  light: 0,
  cursorLight: false,
  shadow: 0,
}

const CLEAR_FALLBACK_CLASS =
  'border border-transparent bg-white/(--glass-card-tint) text-neutral-900 backdrop-blur-(--glass-card-blur) backdrop-saturate-150 dark:border-white/45 dark:bg-[#282828]/(--glass-card-tint-dark) dark:text-white data-[glass-tone=dark]:text-white data-[glass-tone=light]:text-neutral-900'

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
  /**
   * When true, refracts `<main>` and `<footer>` DOM content behind the panel (used
   * for floating overlays such as the quick menu drawer). Defaults to false so
   * card surfaces only walk the fixed WebGL backdrop cleanly.
   */
  refractPage?: boolean
}

export const LiquidGlassPanel: React.FC<LiquidGlassPanelProps> = React.memo(({
  children,
  accentHex,
  tint = 0.42,
  blur = 6,
  live,
  liveInView = true,
  refractPage = false,
  optics,
  className = '',
  style,
  ...rest
}) => {
  const { config } = useLiquidGlassConfig()
  const hostRef = useRef<HTMLDivElement>(null)
  const [inView, setInView] = useState(false)
  const tabVisible = useDocumentVisible()
  const reducedMotion = usePrefersReducedMotion()
  const isMobileFallback = useIsMobileGlassFallback()

  useEffect(() => {
    const host = hostRef.current
    if (!host) return

    let settleTimer: number | null = null
    const stopObserving = observeGlassVisibility(host, (visible) => {
      setInView(visible)
      if (visible) {
        if (settleTimer !== null) window.clearTimeout(settleTimer)
        settleTimer = window.setTimeout(() => {
          host.dispatchEvent(new Event('glass-measure'))
        }, 90)
      }
    })

    let resizeTimer: number | null = null
    const stopResizing = observeElementResize(host, () => {
      if (resizeTimer !== null) window.clearTimeout(resizeTimer)
      resizeTimer = window.setTimeout(() => {
        host.dispatchEvent(new Event('glass-measure'))
      }, 80)
    })

    return () => {
      stopObserving()
      stopResizing()
      if (settleTimer !== null) window.clearTimeout(settleTimer)
      if (resizeTimer !== null) window.clearTimeout(resizeTimer)
    }
  }, [])

  const effectiveTint = Math.max(
    0,
    Math.min(0.92, config.tint * (tint / 0.42))
  )
  const effectiveBlur = Math.max(
    0,
    Math.min(24, config.blur * (blur / 6))
  )

  const mergedOptics = useMemo<GlassOptics>(() => {
    const dynamicBorderAlpha = Math.min(1, 0.68 * config.borderGlow)
    return {
      ...CARD_BASE_OPTICS,
      ...PORTFOLIO_GLASS_OPTICS,
      bendMode: config.bendMode,
      refraction: config.refraction,
      dispersion: config.dispersion,
      saturation: config.saturation,
      light: config.light,
      rim: config.light * (0.7 + config.borderGlow * 0.45),
      rimShine:
        config.bendMode === 'bezel'
          ? Math.min(1, 0.25 + config.borderGlow * 0.5)
          : undefined,
      borderAlpha: dynamicBorderAlpha,
      borderWidth: Math.max(0.5, 1.55 * Math.max(0.45, config.borderGlow)),
      frostMix: effectiveBlur > 0 ? 0.9 : 0,
      ...optics,
      dark: {
        tintColor: '#282828',
        tint: effectiveTint,
        borderColor: optics?.borderColor ?? PORTFOLIO_GLASS_OPTICS.borderColor ?? '#ffffff',
        borderAlpha: optics?.borderAlpha ?? dynamicBorderAlpha,
        outlineColor: optics?.outlineColor ?? PORTFOLIO_GLASS_OPTICS.outlineColor ?? '#000000',
        outlineAlpha: optics?.outlineAlpha ?? PORTFOLIO_GLASS_OPTICS.outlineAlpha ?? 0.32,
        ...optics?.dark,
      },
    }
  }, [config, effectiveBlur, effectiveTint, optics])

  const shouldLive =
    !isMobileFallback &&
    tabVisible &&
    !reducedMotion &&
    inView &&
    config.liveRefraction &&
    (live !== undefined ? live : liveInView)

  const rimAccent = accentHex ?? '#2EFF7B'
  const glowScale = config.borderGlow
  const perimeterOpacity = Math.max(0, Math.min(1, glowScale))
  const extraGlow = glowScale > 1 ? Math.min(1, (glowScale - 1) / 0.8) : 0

  const hostClass = `portfolio-panel-shadow group relative rounded-2xl text-zinc-100 transition-transform duration-300 ${className}`
  const corners = /(^|\s)!?rounded-/.test(hostClass) ? '' : 'rounded-[28px]'
  const look: CSSProperties = {
    '--glass-card-tint': `${Math.min(1, Math.max(0, effectiveTint)) * 100}%`,
    '--glass-card-tint-dark': `${Math.min(1, Math.max(0, effectiveTint)) * 100}%`,
    '--glass-card-blur': `${Math.max(0, effectiveBlur)}px`,
  } as CSSProperties

  return (
    <div
      ref={hostRef}
      data-glass-host=""
      className={`${corners} ${CLEAR_FALLBACK_CLASS} ${hostClass}`}
      style={{ ...look, ...style }}
      {...rest}
    >
      {/* The glass layer must be the host's first child */}
      <GlassLayer
        material="clear"
        tint={effectiveTint}
        blur={effectiveBlur}
        live={shouldLive}
        disabled={isMobileFallback}
        swell={false}
        except={refractPage ? undefined : 'main, footer'}
        optics={mergedOptics}
      />

      {/* Illuminated perimeter bezel + luminous specular edge glow */}
      <div
        aria-hidden="true"
        data-glass-skip=""
        className="pointer-events-none absolute inset-0 z-20 rounded-[inherit] transition-opacity duration-200"
        style={{
          opacity: perimeterOpacity,
          boxShadow: `inset 0 0 0 1px rgba(255,255,255,${(0.28 + extraGlow * 0.24).toFixed(2)}), inset 0 1px 0 0 rgba(255,255,255,${(0.62 + extraGlow * 0.3).toFixed(2)}), inset 0 0 ${Math.round(28 + extraGlow * 14)}px -12px ${rimAccent}${extraGlow > 0.35 ? '88' : '55'}, 0 0 0 1px ${rimAccent}${extraGlow > 0.35 ? '70' : '40'}, 0 0 ${Math.round(32 + extraGlow * 22)}px -10px ${rimAccent}${extraGlow > 0.35 ? '85' : '50'}`,
        }}
      />

      {/* Clipped inner specular sheen + luminous top chromatic accent edge */}
      <div
        aria-hidden="true"
        data-glass-skip=""
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden rounded-[inherit]"
        style={{ opacity: perimeterOpacity }}
      >
        <div
          className="absolute top-0 right-5 left-5 h-[2px] opacity-85 transition-opacity duration-300 group-hover:opacity-100"
          style={{
            background: `linear-gradient(90deg, transparent 0%, ${rimAccent}CC 28%, rgba(255,255,255,0.92) 50%, ${rimAccent}CC 72%, transparent 100%)`,
            boxShadow: `0 0 ${Math.round(14 + extraGlow * 10)}px 1px ${rimAccent}${extraGlow > 0.35 ? 'BB' : '80'}`,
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
    </div>
  )
})
