import { useSyncExternalStore } from 'react'

// ============================================================================
// 1. Shared Document Visibility Store
// ============================================================================

const visibilityListeners = new Set<() => void>()
let visibilityListenerAttached = false

function handleVisibilityChange() {
  visibilityListeners.forEach((listener) => listener())
}

function subscribeDocumentVisibility(listener: () => void): () => void {
  visibilityListeners.add(listener)
  if (!visibilityListenerAttached && typeof document !== 'undefined') {
    visibilityListenerAttached = true
    document.addEventListener('visibilitychange', handleVisibilityChange)
  }
  return () => {
    visibilityListeners.delete(listener)
    if (
      visibilityListeners.size === 0 &&
      visibilityListenerAttached &&
      typeof document !== 'undefined'
    ) {
      visibilityListenerAttached = false
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }
}

function getDocumentVisibleSnapshot(): boolean {
  if (typeof document === 'undefined') return true
  return !document.hidden
}

function getDocumentVisibleServerSnapshot(): boolean {
  return true
}

/**
 * Shared subscription to `document.visibilityState` backed by a single module-level
 * listener across all Liquid Glass and WebGL consumers.
 */
export function useDocumentVisible(): boolean {
  return useSyncExternalStore(
    subscribeDocumentVisibility,
    getDocumentVisibleSnapshot,
    getDocumentVisibleServerSnapshot
  )
}

// ============================================================================
// 2. Shared Reduced Motion Preference Store
// ============================================================================

const reducedMotionListeners = new Set<() => void>()
let reducedMotionQuery: MediaQueryList | null = null
let reducedMotionAttached = false

function handleReducedMotionChange() {
  reducedMotionListeners.forEach((listener) => listener())
}

function getReducedMotionQuery(): MediaQueryList | null {
  if (
    typeof window === 'undefined' ||
    typeof window.matchMedia !== 'function'
  ) {
    return null
  }
  if (!reducedMotionQuery) {
    reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  }
  return reducedMotionQuery
}

function subscribeReducedMotion(listener: () => void): () => void {
  reducedMotionListeners.add(listener)
  const mq = getReducedMotionQuery()
  if (
    mq &&
    !reducedMotionAttached &&
    typeof mq.addEventListener === 'function'
  ) {
    reducedMotionAttached = true
    mq.addEventListener('change', handleReducedMotionChange)
  }
  return () => {
    reducedMotionListeners.delete(listener)
    if (reducedMotionListeners.size === 0 && mq && reducedMotionAttached) {
      reducedMotionAttached = false
      if (typeof mq.removeEventListener === 'function') {
        mq.removeEventListener('change', handleReducedMotionChange)
      }
    }
  }
}

function getReducedMotionSnapshot(): boolean {
  const mq = getReducedMotionQuery()
  return mq ? mq.matches : false
}

function getReducedMotionServerSnapshot(): boolean {
  return false
}

/**
 * Returns true on touch-first mobile/tablet viewports where heavy per-frame
 * WebGL2 DOM-snapshot glass refraction can crash or stall mobile browsers.
 */
export function useIsMobileGlassFallback(): boolean {
  return useSyncExternalStore(
    subscribeMobileGlass,
    getMobileGlassSnapshot,
    () => false
  )
}

const mobileGlassListeners = new Set<() => void>()
let mobileGlassAttached = false

function handleMobileGlassChange() {
  mobileGlassListeners.forEach((listener) => listener())
}

function subscribeMobileGlass(listener: () => void): () => void {
  mobileGlassListeners.add(listener)
  if (!mobileGlassAttached && typeof window !== 'undefined') {
    mobileGlassAttached = true
    window.addEventListener('resize', handleMobileGlassChange, { passive: true })
  }
  return () => {
    mobileGlassListeners.delete(listener)
    if (
      mobileGlassListeners.size === 0 &&
      mobileGlassAttached &&
      typeof window !== 'undefined'
    ) {
      mobileGlassAttached = false
      window.removeEventListener('resize', handleMobileGlassChange)
    }
  }
}

function getMobileGlassSnapshot(): boolean {
  if (typeof window === 'undefined') return false
  try {
    const coarse =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(pointer: coarse)').matches
    return (coarse && window.innerWidth < 1200) || window.innerWidth < 768
  } catch {
    return false
  }
}

/**
 * Shared subscription to `(prefers-reduced-motion: reduce)` backed by a single
 * MediaQueryList listener.
 */
export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot
  )
}

// ============================================================================
// 3. Shared Liquid Glass IntersectionObserver
// ============================================================================

const glassCallbacks = new WeakMap<Element, (visible: boolean) => void>()
let sharedGlassObserver: IntersectionObserver | null = null
let observedCount = 0

function getSharedGlassObserver(): IntersectionObserver | null {
  if (typeof IntersectionObserver === 'undefined') return null
  if (!sharedGlassObserver) {
    sharedGlassObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const cb = glassCallbacks.get(entry.target)
          if (cb) {
            cb(entry.isIntersecting)
          }
        }
      },
      { rootMargin: '24px 0px' }
    )
  }
  return sharedGlassObserver
}

/**
 * Observes whether a Liquid Glass surface is near/inside the viewport using a
 * single shared IntersectionObserver instance.
 */
export function observeGlassVisibility(
  element: Element,
  onChange: (visible: boolean) => void
): () => void {
  const observer = getSharedGlassObserver()
  if (!observer) {
    onChange(true)
    return () => {}
  }

  glassCallbacks.set(element, onChange)
  observer.observe(element)
  observedCount += 1

  return () => {
    glassCallbacks.delete(element)
    observer.unobserve(element)
    observedCount = Math.max(0, observedCount - 1)
    if (observedCount === 0 && sharedGlassObserver) {
      sharedGlassObserver.disconnect()
      sharedGlassObserver = null
    }
  }
}

// ============================================================================
// 4. Shared ResizeObserver for Liquid Glass & Layout Caching
// ============================================================================

const resizeCallbacks = new WeakMap<Element, () => void>()
let sharedResizeObserver: ResizeObserver | null = null
let resizeObservedCount = 0

function getSharedResizeObserver(): ResizeObserver | null {
  if (typeof ResizeObserver === 'undefined') return null
  if (!sharedResizeObserver) {
    sharedResizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const cb = resizeCallbacks.get(entry.target)
        if (cb) cb()
      }
    })
  }
  return sharedResizeObserver
}

/**
 * Observes element box resizes using a single shared ResizeObserver instance
 * instead of allocating one observer per Liquid Glass panel.
 */
export function observeElementResize(
  element: Element,
  onResize: () => void
): () => void {
  const observer = getSharedResizeObserver()
  if (!observer) return () => {}

  resizeCallbacks.set(element, onResize)
  observer.observe(element)
  resizeObservedCount += 1

  return () => {
    resizeCallbacks.delete(element)
    observer.unobserve(element)
    resizeObservedCount = Math.max(0, resizeObservedCount - 1)
    if (resizeObservedCount === 0 && sharedResizeObserver) {
      sharedResizeObserver.disconnect()
      sharedResizeObserver = null
    }
  }
}
