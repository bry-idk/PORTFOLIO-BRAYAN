import React, { useEffect, useRef, useState } from 'react'
import {
  observeGlassVisibility,
  useDocumentVisible,
  usePrefersReducedMotion,
} from '../utils/viewportEnv'
import { isLowPowerDevice } from '../utils/webglSupport'

export interface FeaturedProjectsParticlesProps {
  pointerRef: React.RefObject<{ x: number; y: number; active: boolean }>
}

type ParticleKind = 'spark' | 'star' | 'bokeh'

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  radius: number
  baseAlpha: number
  phase: number
  twinkleSpeed: number
  curlFreq: number
  curlAmp: number
  spriteIndex: number
  kind: ParticleKind
}

const SPRITE_COLORS = [
  { core: 'rgba(220, 255, 236, 1)', mid: 'rgba(46, 255, 123, 0.68)', edge: 'rgba(46, 255, 123, 0)' },
  { core: 'rgba(235, 224, 255, 1)', mid: 'rgba(139, 61, 255, 0.66)', edge: 'rgba(139, 61, 255, 0)' },
  { core: 'rgba(224, 248, 255, 1)', mid: 'rgba(56, 189, 248, 0.64)', edge: 'rgba(56, 189, 248, 0)' },
  { core: 'rgba(255, 255, 255, 1)', mid: 'rgba(232, 255, 244, 0.52)', edge: 'rgba(232, 255, 244, 0)' },
] as const

const STROKE_RGB = [
  '46, 255, 123',
  '139, 61, 255',
  '56, 189, 248',
  '232, 255, 244',
] as const

function seededRandom(seed: number): number {
  const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453123
  return s - Math.floor(s)
}

function buildGlowSprites(): HTMLCanvasElement[] {
  if (typeof document === 'undefined') return []
  return SPRITE_COLORS.map(({ core, mid, edge }) => {
    const sprite = document.createElement('canvas')
    sprite.width = 32
    sprite.height = 32
    const sctx = sprite.getContext('2d')
    if (!sctx) return sprite
    const grad = sctx.createRadialGradient(16, 16, 0.5, 16, 16, 16)
    grad.addColorStop(0, core)
    grad.addColorStop(0.32, mid)
    grad.addColorStop(1, edge)
    sctx.fillStyle = grad
    sctx.fillRect(0, 0, 32, 32)
    return sprite
  })
}

function createParticles(width: number, height: number, lowPower: boolean): Particle[] {
  const total = lowPower ? 26 : 62
  const list: Particle[] = []
  for (let i = 0; i < total; i++) {
    const r0 = seededRandom(i * 1.13 + 0.7)
    const r1 = seededRandom(i * 2.41 + 1.9)
    const r2 = seededRandom(i * 3.77 + 4.3)
    const r3 = seededRandom(i * 5.19 + 8.1)
    const r4 = seededRandom(i * 6.83 + 2.5)
    const r5 = seededRandom(i * 9.07 + 5.7)

    let kind: ParticleKind = 'spark'
    if (r0 > 0.86) kind = 'bokeh'
    else if (r0 > 0.7) kind = 'star'

    const radius =
      kind === 'bokeh'
        ? 6 + r2 * 7
        : kind === 'star'
          ? 2.2 + r2 * 2.0
          : 1.1 + r2 * 1.7

    // Keep bokeh orbs slightly biased toward the outer wings of the heading
    let px = r1 * width
    if (kind === 'bokeh' && px > width * 0.34 && px < width * 0.66) {
      px = r3 > 0.5 ? width * (0.68 + r1 * 0.28) : width * (0.04 + r1 * 0.28)
    }

    list.push({
      x: px,
      y: r3 * height,
      vx: (r4 - 0.5) * 10,
      vy: kind === 'bokeh' ? -(4 + r5 * 8) : -(9 + r5 * 18),
      radius,
      baseAlpha:
        kind === 'bokeh'
          ? 0.12 + r4 * 0.12
          : kind === 'star'
            ? 0.48 + r4 * 0.4
            : 0.38 + r4 * 0.44,
      phase: r2 * Math.PI * 2,
      twinkleSpeed: 1.4 + r5 * 2.4,
      curlFreq: 0.5 + r3 * 1.2,
      curlAmp: 6 + r4 * 12,
      spriteIndex: i % SPRITE_COLORS.length,
      kind,
    })
  }
  return list
}

export const FeaturedProjectsParticles: React.FC<FeaturedProjectsParticlesProps> = React.memo(({
  pointerRef,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [inView, setInView] = useState(false)
  const tabVisible = useDocumentVisible()
  const reducedMotion = usePrefersReducedMotion()
  const [lowPower] = useState(() => isLowPowerDevice())

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    return observeGlassVisibility(canvas, setInView)
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || typeof window === 'undefined') return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const sprites = buildGlowSprites()
    const dpr = lowPower ? 1 : Math.min(window.devicePixelRatio || 1, 1.5)
    let width = Math.max(canvas.clientWidth, 320)
    let height = Math.max(canvas.clientHeight, 220)
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)

    const particles = createParticles(width, height, lowPower)
    let elapsed = 0
    let lastTime = performance.now()
    let rafId = 0

    const drawFrame = (dt: number) => {
      elapsed += dt
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, width, height)
      ctx.globalCompositeOperation = 'lighter'

      const ptr = pointerRef.current
      const ptrActive = Boolean(ptr && ptr.active)
      const ptrX = ptr ? ptr.x : -9999
      const ptrY = ptr ? ptr.y : -9999
      const margin = 18

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i]
        if (dt > 0) {
          const curlX = Math.sin(elapsed * p.curlFreq + p.phase) * p.curlAmp
          p.x += (p.vx + curlX) * dt
          p.y += p.vy * dt

          if (ptrActive) {
            const dx = p.x - ptrX
            const dy = p.y - ptrY
            const distSq = dx * dx + dy * dy
            if (distSq > 1 && distSq < 22500) {
              const dist = Math.sqrt(distSq)
              const wake = 1 - dist / 150
              const inv = 1 / dist
              // Gentle radial lift + tangential swirl wake around cursor
              const push = wake * (p.kind === 'bokeh' ? 18 : 42) * dt
              p.x += (dx * inv * 0.7 - dy * inv * 0.72) * push
              p.y += (dy * inv * 0.7 + dx * inv * 0.72) * push
            }
          }

          if (p.y < -margin) {
            p.y = height + margin
            p.x = ((p.x % width) + width) % width
          } else if (p.y > height + margin) {
            p.y = -margin
          }
          if (p.x < -margin) p.x = width + margin
          else if (p.x > width + margin) p.x = -margin
        }

        const twinkle = 0.62 + 0.38 * Math.sin(elapsed * p.twinkleSpeed + p.phase)
        let alpha = p.baseAlpha * twinkle
        let nearFactor = 0

        if (ptrActive) {
          const dx = p.x - ptrX
          const dy = p.y - ptrY
          const dSq = dx * dx + dy * dy
          if (dSq < 22500) {
            nearFactor = 1 - Math.sqrt(dSq) / 150
            alpha = Math.min(0.95, alpha + nearFactor * 0.36)
          }
        }

        const sprite = sprites[p.spriteIndex]
        const drawR = p.radius * (p.kind === 'bokeh' ? 2.4 : 4.1) * (1 + nearFactor * 0.28)
        ctx.globalAlpha = alpha
        if (sprite) {
          ctx.drawImage(sprite, p.x - drawR, p.y - drawR, drawR * 2, drawR * 2)
        }

        // Sharp 4-point optical diamond cross-flare for starlight glints
        if (p.kind === 'star') {
          const arm = p.radius * (3.1 + twinkle * 1.4 + nearFactor * 1.6)
          ctx.fillStyle = `rgba(${STROKE_RGB[p.spriteIndex]}, ${(alpha * 0.92).toFixed(3)})`
          ctx.beginPath()
          ctx.moveTo(p.x - arm, p.y)
          ctx.lineTo(p.x, p.y - 0.75)
          ctx.lineTo(p.x + arm, p.y)
          ctx.lineTo(p.x, p.y + 0.75)
          ctx.closePath()
          ctx.fill()

          ctx.beginPath()
          ctx.moveTo(p.x, p.y - arm)
          ctx.lineTo(p.x + 0.75, p.y)
          ctx.lineTo(p.x, p.y + arm)
          ctx.lineTo(p.x - 0.75, p.y)
          ctx.closePath()
          ctx.fill()
        }
      }

      // Subtle hairline constellation filaments connecting particles close to the active pointer
      if (ptrActive) {
        ctx.lineWidth = 0.7
        for (let i = 0; i < particles.length; i++) {
          const a = particles[i]
          const dax = a.x - ptrX
          const day = a.y - ptrY
          if (dax * dax + day * day > 22500) continue

          for (let j = i + 1; j < particles.length; j++) {
            const b = particles[j]
            const dx = a.x - b.x
            const dy = a.y - b.y
            const distSq = dx * dx + dy * dy
            if (distSq < 12100) {
              const linkAlpha = (1 - Math.sqrt(distSq) / 110) * 0.22
              ctx.globalAlpha = linkAlpha
              ctx.strokeStyle = `rgba(${STROKE_RGB[a.spriteIndex]}, 1)`
              ctx.beginPath()
              ctx.moveTo(a.x, a.y)
              ctx.lineTo(b.x, b.y)
              ctx.stroke()
            }
          }
        }
      }

      ctx.globalAlpha = 1
    }

    let resizeObserver: ResizeObserver | null = null
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => {
        const nextW = Math.max(canvas.clientWidth, 320)
        const nextH = Math.max(canvas.clientHeight, 220)
        if (nextW === width && nextH === height) return
        const sx = nextW / width
        const sy = nextH / height
        width = nextW
        height = nextH
        canvas.width = Math.round(width * dpr)
        canvas.height = Math.round(height * dpr)
        for (let i = 0; i < particles.length; i++) {
          particles[i].x *= sx
          particles[i].y *= sy
        }
        if (reducedMotion || !inView || !tabVisible) {
          drawFrame(0)
        }
      })
      resizeObserver.observe(canvas)
    }

    if (reducedMotion) {
      drawFrame(0)
      return () => {
        resizeObserver?.disconnect()
      }
    }

    if (!inView || !tabVisible) {
      drawFrame(0)
      return () => {
        resizeObserver?.disconnect()
      }
    }

    const loop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000))
      lastTime = now
      drawFrame(dt)
      rafId = requestAnimationFrame(loop)
    }

    lastTime = performance.now()
    rafId = requestAnimationFrame(loop)

    return () => {
      if (rafId) cancelAnimationFrame(rafId)
      resizeObserver?.disconnect()
    }
  }, [inView, tabVisible, reducedMotion, lowPower, pointerRef])

  return (
    <canvas
      ref={canvasRef}
      data-glass-skip=""
      aria-hidden="true"
      style={{
        maskImage:
          'linear-gradient(to bottom, transparent, black 18%, black 82%, transparent)',
        WebkitMaskImage:
          'linear-gradient(to bottom, transparent, black 18%, black 82%, transparent)',
      }}
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  )
})
