import React, { useEffect, useRef, useState } from 'react'
import { Film, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react'
import { Lang, VideoAsset } from '../types/portfolio'
import { mediaUrl } from '../utils/mediaUrl'
import { useDocumentVisible } from '../utils/viewportEnv'

export interface VideoPlayerProps {
  video: VideoAsset
  lang: Lang
  accentHex: string
  compact?: boolean
  hideCaption?: boolean
  autoPlayMuted?: boolean
  showAutoPlayControls?: boolean
  aspectClassName?: string
  mediaClassName?: string
  controlsPosition?: 'top-right' | 'bottom-right'
  className?: string
}

export const VideoPlayer: React.FC<VideoPlayerProps> = ({
  video,
  lang,
  accentHex,
  compact = false,
  hideCaption = false,
  autoPlayMuted = false,
  showAutoPlayControls = false,
  aspectClassName = '',
  mediaClassName = '',
  controlsPosition = 'top-right',
  className = '',
}) => {
  const isPortrait = video.aspect === 'portrait'
  const isUltrawide = video.aspect === 'ultrawide'
  const resolvedAspectClass = aspectClassName
    ? aspectClassName
    : video.aspectRatio
      ? ''
      : isPortrait
        ? 'aspect-[9/16]'
        : isUltrawide
          ? 'aspect-[64/27]'
          : 'aspect-video'
  const resolvedAspectStyle =
    !aspectClassName && video.aspectRatio
      ? { aspectRatio: video.aspectRatio }
      : undefined
  const resolvedMediaClass = `h-full w-full object-cover ${mediaClassName}`.trim()
  const isGif = /\.gif(?:$|\?)/i.test(video.src)
  const containerRef = useRef<HTMLDivElement>(null)
  const vidRef = useRef<HTMLVideoElement>(null)
  const retryTimerRef = useRef<number | null>(null)
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    return () => {
      if (retryTimerRef.current !== null) {
        window.clearTimeout(retryTimerRef.current)
      }
    }
  }, [])
  const [muted, setMuted] = useState(true)
  const [preloadMode, setPreloadMode] = useState<'none' | 'metadata' | 'auto'>(
    autoPlayMuted ? 'metadata' : 'none'
  )
  const [hasError, setHasError] = useState(false)
  const inViewRef = useRef(false)
  const tabVisible = useDocumentVisible()

  // Pause/resume auto-playing muted reels using shared document visibility store
  useEffect(() => {
    if (!autoPlayMuted) return
    const el = vidRef.current
    if (!el) return
    if (!tabVisible) {
      try {
        if (!el.paused && typeof el.pause === 'function') {
          el.pause()
        }
      } catch {
        // Ignore jsdom pause error
      }
    } else if (inViewRef.current) {
      el.muted = true
      try {
        if (typeof el.play === 'function') {
          const playPromise = el.play()
          if (playPromise && typeof playPromise.catch === 'function') {
            playPromise.catch(() => {})
          }
        }
      } catch {
        // Ignore unimplemented or blocked autoplay in headless/jsdom envs
      }
    }
  }, [autoPlayMuted, tabVisible])

  // Upgrade preload="none" -> "metadata"/"auto" when approaching viewport,
  // auto-play muted reels if requested, and auto-pause off-screen.
  useEffect(() => {
    const container = containerRef.current
    if (!container || typeof IntersectionObserver === 'undefined') return

    const safePlayMuted = (el: HTMLVideoElement | null) => {
      if (!el || !autoPlayMuted || document.hidden) return
      el.muted = true
      try {
        if (typeof el.play === 'function') {
          const playPromise = el.play()
          if (playPromise && typeof playPromise.catch === 'function') {
            playPromise.catch(() => {})
          }
        }
      } catch {
        // Ignore unimplemented or blocked autoplay in headless/jsdom envs
      }
    }

    const preloadObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setPreloadMode(autoPlayMuted ? 'auto' : 'metadata')
            preloadObserver.disconnect()
            break
          }
        }
      },
      { rootMargin: '260px 0px', threshold: 0.01 }
    )

    const visibilityObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0]
        if (!entry) return
        inViewRef.current = entry.isIntersecting
        const el = vidRef.current
        if (!entry.isIntersecting) {
          try {
            if (el && !el.paused && typeof el.pause === 'function') {
              el.pause()
            }
          } catch {
            // Ignore jsdom pause error
          }
        } else if (autoPlayMuted) {
          setPreloadMode('auto')
          safePlayMuted(el)
        }
      },
      { threshold: 0.05 }
    )

    preloadObserver.observe(container)
    visibilityObserver.observe(container)

    return () => {
      preloadObserver.disconnect()
      visibilityObserver.disconnect()
    }
  }, [autoPlayMuted])

  const togglePlay = () => {
    if (hasError) return
    const el = vidRef.current
    if (!el) return
    if (preloadMode === 'none') {
      setPreloadMode('metadata')
    }
    if (el.paused) {
      const playPromise = el.play()
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          setPlaying(false)
        })
      }
      setPlaying(true)
    } else {
      el.pause()
      setPlaying(false)
    }
  }

  const toggleMute = (e: React.MouseEvent) => {
    e.stopPropagation()
    const el = vidRef.current
    if (!el) return
    el.muted = !el.muted
    setMuted(el.muted)
  }

  const handleRetry = () => {
    setHasError(false)
    setPreloadMode('metadata')
    if (retryTimerRef.current !== null) {
      window.clearTimeout(retryTimerRef.current)
    }
    retryTimerRef.current = window.setTimeout(() => {
      retryTimerRef.current = null
      vidRef.current?.load()
    }, 0)
  }

  return (
    <div
      ref={containerRef}
      data-glass-skip=""
      className={`portfolio-panel-shadow group relative overflow-hidden rounded-2xl border border-white/[0.09] bg-[#080A11]/95 transition-colors duration-300 hover:border-white/20 ${className}`}
    >
      {/* Subtle top accent hairline */}
      <div
        aria-hidden="true"
        className="h-px w-full opacity-60"
        style={{
          background: `linear-gradient(90deg, transparent, ${accentHex}, transparent)`,
        }}
      />

      <div
        className={`relative ${resolvedAspectClass ? `${resolvedAspectClass} ` : ''}w-full overflow-hidden bg-[#05060A]`}
        style={resolvedAspectStyle}
      >
        {hasError ? (
          <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[#06080E]">
            {video.poster && (
              <img
                src={mediaUrl(video.poster)}
                alt={video.title[lang]}
                loading="lazy"
                decoding="async"
                className={`${resolvedMediaClass} opacity-55`}
              />
            )}
            <div className="crt-scanlines pointer-events-none absolute inset-0 opacity-40" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/35" />
            <div className="relative z-10 flex max-w-sm flex-col items-center gap-3 px-6 text-center">
              <span
                className="flex h-11 w-11 items-center justify-center rounded-full border bg-black/70 text-zinc-200 backdrop-blur-md"
                style={{ borderColor: `${accentHex}66`, color: accentHex }}
              >
                <Film className="h-5 w-5" />
              </span>
              <p className="font-mono text-[11px] tracking-widest text-zinc-200 uppercase">
                {lang === 'en'
                  ? 'Preview Still · Stream Unavailable'
                  : 'Fotograma de Vista Previa · Video No Disponible'}
              </p>
              <button
                type="button"
                onClick={handleRetry}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/70 px-3.5 py-1.5 font-mono text-[11px] text-zinc-100 backdrop-blur-md transition hover:border-white/45 hover:bg-white/10"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {lang === 'en' ? 'Retry Reel' : 'Reintentar'}
              </button>
            </div>
          </div>
        ) : isGif ? (
          <img
            src={mediaUrl(video.src)}
            alt={video.title[lang]}
            loading="lazy"
            decoding="async"
            onError={() => setHasError(true)}
            className={resolvedMediaClass}
          />
        ) : (
          <>
            <video
              ref={vidRef}
              src={mediaUrl(video.src)}
              poster={video.poster ? mediaUrl(video.poster) : undefined}
              autoPlay={autoPlayMuted}
              muted={autoPlayMuted ? true : muted}
              playsInline
              loop
              preload={preloadMode}
              controls={autoPlayMuted ? false : playing}
              onPlay={() => setPlaying(true)}
              onPause={() => setPlaying(false)}
              onError={() => {
                setPlaying(false)
                setHasError(true)
              }}
              className={resolvedMediaClass}
            />

            {!playing && !autoPlayMuted && (
              <button
                type="button"
                onClick={togglePlay}
                data-cursor="PLAY"
                aria-label={`${lang === 'en' ? 'Play video' : 'Reproducir video'}: ${video.title[lang]}`}
                className="absolute inset-0 flex items-center justify-center bg-gradient-to-t from-black/55 via-black/25 to-black/20 transition-colors duration-300 hover:bg-black/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#2EFF7B]"
              >
                <span
                  className="flex h-16 w-16 items-center justify-center rounded-full border border-white/30 bg-black/70 text-white backdrop-blur-md transition-transform duration-300 group-hover:scale-110"
                  style={{
                    borderColor: `${accentHex}88`,
                    boxShadow: `0 0 42px ${accentHex}55`,
                  }}
                >
                  <Play className="ml-0.5 h-6 w-6 fill-current" />
                </span>
              </button>
            )}
          </>
        )}

        <div
          className={`pointer-events-none ${
            controlsPosition === 'bottom-right' ? 'bottom-3' : 'top-3'
          } right-3 left-3 absolute z-10 flex items-center justify-end`}
        >
          {!hasError &&
            !isGif &&
            (!autoPlayMuted || showAutoPlayControls) && (
              <div
                className={`pointer-events-auto flex items-center gap-1.5 ${
                  autoPlayMuted && showAutoPlayControls
                    ? 'opacity-85 transition-opacity duration-200 group-hover:opacity-100'
                    : ''
                }`}
              >
                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={
                    muted
                      ? lang === 'en'
                        ? 'Unmute'
                        : 'Activar audio'
                      : lang === 'en'
                        ? 'Mute'
                        : 'Silenciar audio'
                  }
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-black/70 text-zinc-200 backdrop-blur-md transition hover:border-white/50 hover:text-white"
                >
                  {muted ? (
                    <VolumeX className="h-3.5 w-3.5" />
                  ) : (
                    <Volume2 className="h-3.5 w-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label={
                    playing
                      ? lang === 'en'
                        ? 'Pause'
                        : 'Pausar'
                      : lang === 'en'
                        ? 'Play'
                        : 'Reproducir'
                  }
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-black/70 text-zinc-200 backdrop-blur-md transition hover:border-white/50 hover:text-white"
                >
                  {playing ? (
                    <Pause className="h-3.5 w-3.5" />
                  ) : (
                    <Play className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            )}
        </div>
      </div>

      {!isGif && !hideCaption && (
        <div
          className={`flex flex-col gap-1 border-t border-white/[0.08] bg-[#07090F]/95 ${
            compact ? 'px-3.5 py-2.5' : 'px-4 py-3.5 sm:px-5'
          }`}
        >
          <h5
            className={`font-sans font-semibold tracking-tight text-white ${
              compact ? 'text-[13px] leading-snug' : 'text-sm sm:text-[15px]'
            }`}
          >
            {video.title[lang]}
          </h5>
          <p
            className={`leading-relaxed text-zinc-400 ${
              compact ? 'line-clamp-2 text-[11.5px]' : 'text-xs'
            }`}
          >
            {video.caption[lang]}
          </p>
        </div>
      )}
    </div>
  )
}
