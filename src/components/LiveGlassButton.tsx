import { Button } from '@ui-sdk/react/button'
import {
  Children,
  cloneElement,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type ReactElement,
  type ReactNode,
} from 'react'
import {
  GlassLayer,
  GlassSwap,
  type GlassButtonSize,
  type GlassMaterial,
  type GlassOptics,
  type GlassTempo,
} from '@/components/liquid-glass'
import { useLiquidGlassConfig } from '../context/LiquidGlassConfigContext'
import {
  observeGlassVisibility,
  useDocumentVisible,
  useIsMobileGlassFallback,
  usePrefersReducedMotion,
} from '../utils/viewportEnv'

export interface LiveGlassButtonProps
  extends Omit<ComponentProps<typeof Button>, 'children' | 'className' | 'render'> {
  children?: ReactNode
  material?: GlassMaterial
  size?: GlassButtonSize
  icon?: ReactNode
  iconPosition?: 'start' | 'end'
  tint?: number
  pull?: boolean
  asChild?: boolean
  tempo?: GlassTempo
  /** Keep clear glass continuously refracting the live WebGL backdrop while in viewport. */
  liveInView?: boolean
  /** CSS selector of page regions excluded from refraction DOM walks. Defaults to `'main, footer'`. */
  except?: string
  className?: string
}

const SIZES: Record<GlassButtonSize, string> = {
  sm: 'h-8 gap-1.5 px-4 text-[13px] [&_svg]:size-3.5',
  md: 'h-10 gap-2 px-5 text-sm [&_svg]:size-4',
  lg: 'h-12 gap-2 px-6 text-[15px] [&_svg]:size-[18px]',
  xl: 'h-16 gap-2.5 px-8 text-lg [&_svg]:size-5',
}

const FALLBACK: Record<GlassMaterial, string> = {
  clear:
    'border border-black/10 bg-white/60 text-neutral-900 shadow-sm backdrop-blur-md dark:border-white/15 dark:bg-white/10 dark:text-white data-[glass-tone=dark]:text-white data-[glass-tone=light]:text-neutral-900',
  tinted: '',
}

/**
 * Wrapper around the verbatim Liquid Glass `GlassLayer` + `GlassSwap` that keeps
 * clear refractive buttons continuously live over the moving WebGL fluid backdrop
 * while visible in the viewport (never freezing when the pointer leaves).
 */
export function LiveGlassButton({
  children,
  material = 'clear',
  size = 'md',
  icon,
  iconPosition = 'end',
  tint,
  pull = true,
  asChild = false,
  tempo,
  liveInView = true,
  except = 'main, footer',
  className = '',
  type = 'button',
  ...rest
}: LiveGlassButtonProps) {
  const { config } = useLiquidGlassConfig()
  const wrapperRef = useRef<HTMLSpanElement>(null)
  const [inView, setInView] = useState(true)
  const tabVisible = useDocumentVisible()
  const reducedMotion = usePrefersReducedMotion()
  const isMobileFallback = useIsMobileGlassFallback()

  useEffect(() => {
    const wrapper = wrapperRef.current
    const host = wrapper?.querySelector<HTMLElement>('[data-glass-host]')
    if (!host) {
      setInView(true)
      return
    }
    return observeGlassVisibility(host, setInView)
  }, [])

  const shouldLive =
    !isMobileFallback &&
    material === 'clear' &&
    liveInView &&
    inView &&
    tabVisible &&
    !reducedMotion &&
    config.liveRefraction

  const buttonOptics = useMemo<GlassOptics | undefined>(() => {
    if (material !== 'clear') return undefined
    return {
      bendMode: config.bendMode,
      refraction: config.refraction,
      dispersion: config.dispersion,
      saturation: config.saturation,
      light: config.light,
      borderColor: '#ffffff',
      borderAlpha: Math.min(1, 0.45 * config.borderGlow),
      borderWidth: Math.max(0.5, 1.2 * Math.max(0.45, config.borderGlow)),
    }
  }, [material, config])

  const effectiveTint =
    material === 'clear' && tint !== undefined
      ? Math.max(0, Math.min(0.88, config.tint * (tint / 0.42)))
      : tint

  const own = asChild
    ? `${(Children.only(children) as ReactElement<{ className?: string }>).props.className ?? ''} ${className}`
    : className
  const corners = /(^|\s)!?rounded-/.test(own) ? '' : 'rounded-full'
  const classes = `inline-flex shrink-0 cursor-pointer items-center justify-center ${corners} font-semibold whitespace-nowrap select-none outline-none focus-visible:ring-2 focus-visible:ring-[#3291FF] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40 aria-disabled:opacity-40 [&_svg]:shrink-0 ${SIZES[size]} ${FALLBACK[material]}`

  const content = (label: ReactNode) => (
    <>
      <GlassLayer
        material={material}
        tint={effectiveTint}
        blur={material === 'clear' ? Math.min(12, config.blur * 0.5) : undefined}
        optics={buttonOptics}
        pull={pull && !isMobileFallback}
        live={shouldLive}
        disabled={isMobileFallback}
        except={except}
      />
      {icon && iconPosition === 'start' && <GlassSwap>{icon}</GlassSwap>}
      <GlassSwap>{label}</GlassSwap>
      {icon && iconPosition === 'end' && <GlassSwap>{icon}</GlassSwap>}
    </>
  )

  if (asChild) {
    const child = Children.only(children) as ReactElement<{
      className?: string
      children?: ReactNode
    }>
    return (
      <span ref={wrapperRef} className="contents">
        {cloneElement(
          child,
          {
            ...rest,
            'data-glass-host': '',
            'data-glass-tempo': tempo,
            className: `${classes} ${child.props.className ?? ''} ${className}`,
          } as Record<string, unknown>,
          content(child.props.children)
        )}
      </span>
    )
  }

  return (
    <span ref={wrapperRef} className="contents">
      <Button
        data-glass-host=""
        data-glass-tempo={tempo}
        type={type}
        className={`${classes} ${className}`}
        {...rest}
      >
        {content(children)}
      </Button>
    </span>
  )
}
