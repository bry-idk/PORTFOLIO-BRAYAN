import { Button } from '@ui-sdk/react/button'
import {
  Children,
  cloneElement,
  useEffect,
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
  type GlassTempo,
} from '@/components/liquid-glass'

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

function getPrefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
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
  className = '',
  type = 'button',
  ...rest
}: LiveGlassButtonProps) {
  const wrapperRef = useRef<HTMLSpanElement>(null)
  const [inView, setInView] = useState(true)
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
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0]
        if (entry) setInView(entry.isIntersecting)
      },
      { rootMargin: '60px 0px' }
    )
    observer.observe(host)
    return () => observer.disconnect()
  }, [])

  const shouldLive =
    material === 'clear' && liveInView && inView && tabVisible && !reducedMotion

  const own = asChild
    ? `${(Children.only(children) as ReactElement<{ className?: string }>).props.className ?? ''} ${className}`
    : className
  const corners = /(^|\s)!?rounded-/.test(own) ? '' : 'rounded-full'
  const classes = `inline-flex shrink-0 cursor-pointer items-center justify-center ${corners} font-semibold whitespace-nowrap select-none outline-none focus-visible:ring-2 focus-visible:ring-[#3291FF] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40 aria-disabled:opacity-40 [&_svg]:shrink-0 ${SIZES[size]} ${FALLBACK[material]}`

  const content = (label: ReactNode) => (
    <>
      <GlassLayer material={material} tint={tint} pull={pull} live={shouldLive} />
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
