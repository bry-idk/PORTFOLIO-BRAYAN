import React, { useMemo } from 'react'
import { Lang, MediaAsset, ProjectData, VideoAsset } from '../types/portfolio'
import { LiquidGlassPanel } from './LiquidGlassPanel'
import { PanelTitle } from './PanelTitle'
import { ShaderImagePortal } from './ShaderImagePortal'
import { VideoPlayer } from './VideoPlayer'

export interface SognoShowcaseProps {
  project: ProjectData
  lang: Lang
  onOpenAsset: (assetId: string) => void
}

export const SognoShowcase: React.FC<SognoShowcaseProps> = ({
  project,
  lang,
  onOpenAsset,
}) => {
  const { mediaMap, videoMap } = useMemo(() => {
    const mMap = new Map<string, MediaAsset>(
      project.gallery.map((item) => [item.id, item])
    )
    const vMap = new Map<string, VideoAsset>(
      project.videos.map((item) => [item.id, item])
    )
    return { mediaMap: mMap, videoMap: vMap }
  }, [project.gallery, project.videos])

  const actOneChapter = project.chapters[0]
  const actTwoChapter = project.chapters[2]

  const actOneHighlight = actOneChapter?.highlights?.[0]
  const lidarBridgeHighlight = actOneChapter?.highlights?.[1]
  const actTwoMechanics = actTwoChapter?.highlights ?? []

  const cinematicVideo = videoMap.get('sogno-cinematic')
  const gameplayVideo = videoMap.get('sogno-gameplay')

  const arRoomPark = mediaMap.get('sog-ar-room-park')
  const uiCollage = mediaMap.get('sog-ui-collage')
  const uiSketches = mediaMap.get('sog-ui-sketches')

  const portadaSogno2 = mediaMap.get('sog-portada-sogno2')
  const arMenuSogno2 = mediaMap.get('sog-ar-menu-sogno2')
  const arRoomSurface = mediaMap.get('sog-ar-room-surface')
  const arPaintCanvas = mediaMap.get('sog-ar-paint-canvas')

  const actOnePortraits = [arRoomPark].filter(
    (item): item is MediaAsset => Boolean(item)
  )
  const actOneUiDiptych = [uiCollage, uiSketches].filter(
    (item): item is MediaAsset => Boolean(item)
  )
  const actTwoTriptych = [arMenuSogno2, arRoomSurface, arPaintCanvas].filter(
    (item): item is MediaAsset => Boolean(item)
  )

  const accent = project.theme.accentHex
  const secondary = project.theme.secondaryHex
  const tertiary = project.theme.tertiaryHex || secondary

  return (
    <div
      data-testid="sogno-editorial-showcase"
      className="mt-10 space-y-10 sm:mt-12 sm:space-y-12"
    >
      {/* Standalone mobile UI archive panel */}
      {actOneUiDiptych.length > 0 && (
        <LiquidGlassPanel
          accentHex={accent}
          tint={0.44}
          blur={7}
          className="rounded-3xl p-6 sm:p-8"
        >
          <section>
            <PanelTitle accentHex={accent} oneLine className="mb-6">
              {lang === 'en'
                ? 'MOBILE UI & ANALOG SCRAPBOOK ARCHIVE'
                : 'INTERFAZ MÓVIL Y ARCHIVO DE BOCETOS'}
            </PanelTitle>

            <div className="grid gap-4 sm:grid-cols-2">
              {actOneUiDiptych.map((asset, idx) => (
                <ShaderImagePortal
                  key={asset.id}
                  asset={asset}
                  lang={lang}
                  accentHex={idx === 0 ? accent : secondary}
                  aspect="wide"
                  showCaptionBar={false}
                  showBadge={false}
                  priority
                  onOpen={() => onOpenAsset(asset.id)}
                />
              ))}
            </div>
          </section>
        </LiquidGlassPanel>
      )}

      {/* Printed book to AR section */}
      <LiquidGlassPanel
        accentHex={accent}
        tint={0.44}
        blur={7}
        className="rounded-3xl p-6 sm:p-8"
      >
        <section>
          <div className="mb-7">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <span className="font-mono text-[10.5px] font-semibold tracking-[0.2em] text-zinc-400 uppercase">
                {lang === 'en'
                  ? 'IMAGE TRACKING · PRINT TO AR'
                  : 'RASTREO DE IMAGEN · PAPEL A AR'}
              </span>
            </div>
            <PanelTitle accentHex={accent} className="mb-0">
              {lang === 'en'
                ? 'THE ART OF BRINGING THE PAGE TO LIFE'
                : 'EL ARTE DE DAR VIDA A LA PÁGINA'}
            </PanelTitle>
          </div>

          {/* Row 1: 12-col Asymmetric Bento */}
          <div className="grid items-start gap-6 lg:grid-cols-12 lg:gap-7">
            <div className="space-y-5 lg:col-span-7">
              {cinematicVideo && (
                <VideoPlayer
                  video={cinematicVideo}
                  lang={lang}
                  accentHex={accent}
                  hideCaption
                  autoPlayMuted
                  showAutoPlayControls
                />
              )}

              {actOneChapter?.body?.map((paragraph, idx) => (
                <p
                  key={idx}
                  className="text-sm leading-[1.8] text-zinc-100/95 sm:text-[16px]"
                >
                  {paragraph[lang]}
                </p>
              ))}

              {actOneHighlight && (
                <div
                  className="portfolio-panel-shadow relative overflow-hidden rounded-2xl border border-white/[0.12] bg-white/[0.04] p-4 backdrop-blur-md transition-colors duration-300 hover:border-white/25 sm:p-5"
                  style={{
                    boxShadow: `inset 2px 0 0 0 ${accent}CC, var(--portfolio-panel-shadow)`,
                  }}
                >
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <h4
                      className="font-sans text-sm font-semibold tracking-tight sm:text-[15px]"
                      style={{ color: accent }}
                    >
                      {actOneHighlight.title[lang]}
                    </h4>
                    <span className="font-mono text-[10px] text-zinc-400">
                      01
                    </span>
                  </div>
                  <ul className="space-y-1.5 text-sm leading-relaxed text-zinc-200">
                    {actOneHighlight.bullets.map((bullet, bIdx) => (
                      <li key={bIdx} className="flex items-start gap-2.5">
                        <span
                          className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full"
                          style={{ backgroundColor: secondary }}
                        />
                        <span>{bullet[lang]}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {actOnePortraits.length > 0 && (
              <div className="flex justify-center lg:col-span-5">
                {actOnePortraits.map((asset) => (
                  <ShaderImagePortal
                    key={asset.id}
                    asset={asset}
                    lang={lang}
                    accentHex={secondary}
                    aspect="portrait"
                    showCaptionBar
                    showBadge={false}
                    priority
                    className="w-full max-w-[300px]"
                    onOpen={() => onOpenAsset(asset.id)}
                  />
                ))}
              </div>
            )}
          </div>

        </section>
      </LiquidGlassPanel>

      {/* Physical model to 360° AR section */}
      <LiquidGlassPanel
        accentHex={secondary}
        tint={0.44}
        blur={7}
        className="rounded-3xl p-6 sm:p-8"
      >
        <section>
          <div className="mb-7">
            <PanelTitle accentHex={secondary} className="mb-0">
              {lang === 'en'
                ? 'FROM PHYSICAL MAQUETTE TO DIGITAL STAGE'
                : 'DE LA MAQUETA FÍSICA AL ESCENARIO DIGITAL'}
            </PanelTitle>
          </div>

          {/* Row 1: Cover + LiDAR & mechanics cards */}
          <div className="grid items-stretch gap-5 lg:grid-cols-12 lg:gap-7">
            {portadaSogno2 && (
              <div className="flex min-h-0 lg:col-span-4">
                <ShaderImagePortal
                  asset={portadaSogno2}
                  lang={lang}
                  accentHex={tertiary}
                  aspect="portrait"
                  className="h-full max-h-[540px]"
                  showCaptionBar
                  showBadge={false}
                  onOpen={() => onOpenAsset(portadaSogno2.id)}
                />
              </div>
            )}

            <div
              className={`min-w-0 space-y-3.5 lg:flex lg:h-full lg:flex-col lg:space-y-0 ${
                portadaSogno2 ? 'lg:col-span-8' : 'lg:col-span-12'
              }`}
            >
              {lidarBridgeHighlight && (
                <div
                  className="portfolio-panel-shadow relative shrink-0 overflow-hidden rounded-2xl border border-white/[0.12] bg-white/[0.04] p-4 backdrop-blur-md transition-colors duration-300 hover:border-white/25 sm:p-5 lg:mb-3.5"
                  style={{
                    boxShadow: `inset 2px 0 0 0 ${secondary}CC, var(--portfolio-panel-shadow)`,
                  }}
                >
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <h4
                      className="font-sans text-sm font-semibold tracking-tight sm:text-[15px]"
                      style={{ color: secondary }}
                    >
                      {lidarBridgeHighlight.title[lang]}
                    </h4>
                    <span className="font-mono text-[10px] text-zinc-400">
                      LiDAR
                    </span>
                  </div>
                  <ul className="space-y-1.5 text-sm leading-relaxed text-zinc-200">
                    {lidarBridgeHighlight.bullets.map((bullet, bIdx) => (
                      <li key={bIdx} className="flex items-start gap-2.5">
                        <span
                          className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full"
                          style={{ backgroundColor: tertiary }}
                        />
                        <span>{bullet[lang]}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {actTwoMechanics.length > 0 && (
                <div className="grid gap-2.5 lg:min-h-0 lg:flex-1 lg:grid-rows-3">
                  {actTwoMechanics.map((hl, idx) => (
                    <div
                      key={idx}
                      className="portfolio-panel-shadow relative grid gap-2.5 overflow-hidden rounded-xl border border-white/[0.12] bg-white/[0.035] p-3.5 backdrop-blur-md transition-colors duration-300 hover:border-white/25 sm:grid-cols-[minmax(150px,0.8fr)_minmax(0,1.5fr)] sm:items-center sm:gap-4 sm:px-4 lg:h-full lg:p-4"
                      style={{
                        boxShadow: `inset 2px 0 0 0 ${
                          idx === 1 ? tertiary : secondary
                        }CC, var(--portfolio-panel-shadow)`,
                      }}
                    >
                      <div className="flex items-center justify-between gap-2 sm:pt-0.5">
                        <h4
                          className="font-sans text-sm font-semibold tracking-tight sm:text-[15px]"
                          style={{ color: idx === 1 ? tertiary : secondary }}
                        >
                          {hl.title[lang]}
                        </h4>
                        <span className="shrink-0 font-mono text-[10px] text-zinc-400">
                          0{idx + 1}
                        </span>
                      </div>
                      <ul className="space-y-1.5 text-sm leading-relaxed text-zinc-200">
                        {hl.bullets.map((bullet, bIdx) => (
                          <li key={bIdx} className="flex items-start gap-2">
                            <span
                              className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full"
                              style={{ backgroundColor: accent }}
                            />
                            <span>{bullet[lang]}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Row 2: Full-width ultrawide AR gameplay showcase */}
          {gameplayVideo && (
            <div className="mt-7">
              <div className="mb-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{
                      backgroundColor: secondary,
                      boxShadow: `0 0 8px ${secondary}`,
                    }}
                  />
                  <h4 className="font-mono text-[11px] font-bold tracking-[0.22em] text-zinc-300 uppercase">
                    {lang === 'en'
                      ? 'LIVE MULTI-SCREEN AR GAMEPLAY'
                      : 'GAMEPLAY AR MULTIPANTALLA'}
                  </h4>
                </div>
                <span
                  className="inline-flex shrink-0 items-center border-l-2 bg-white/[0.045] px-2.5 py-1 font-mono text-[10.5px] leading-none font-semibold tracking-[0.14em] text-zinc-200 uppercase tabular-nums"
                  style={{ borderLeftColor: secondary }}
                >
                  {lang === 'en'
                    ? `4-PANEL SPLIT · ${gameplayVideo.durationLabel}`
                    : `4 VISTAS · ${gameplayVideo.durationLabel}`}
                </span>
              </div>

              <VideoPlayer
                video={gameplayVideo}
                lang={lang}
                accentHex={secondary}
                aspectClassName="aspect-[63/26]"
                mediaClassName="scale-[1.022]"
                controlsPosition="bottom-right"
                className="w-full ring-1 ring-inset ring-white/10"
                compact
                hideCaption
                autoPlayMuted
                showAutoPlayControls
              />
            </div>
          )}

          {/* Row 2: Sogno 2 Surface AR & UI Triptych */}
          {actTwoTriptych.length > 0 && (
            <div className="mt-7 border-t border-white/[0.1] pt-6">
              <div className="mb-4 flex items-center gap-2.5">
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{
                    backgroundColor: secondary,
                    boxShadow: `0 0 8px ${secondary}`,
                  }}
                />
                <h4 className="font-mono text-[11px] font-bold tracking-[0.22em] text-zinc-300 uppercase">
                  {lang === 'en'
                    ? 'LIDAR SURFACE AR & LAUNCHER INTERFACE'
                    : 'AR SOBRE SUPERFICIE LIDAR E INTERFAZ'}
                </h4>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                {actTwoTriptych.map((asset, idx) => (
                  <ShaderImagePortal
                    key={asset.id}
                    asset={asset}
                    lang={lang}
                    accentHex={
                      idx === 0 ? accent : idx === 1 ? secondary : tertiary
                    }
                    aspect="wide"
                    showCaptionBar={false}
                    showBadge={false}
                    onOpen={() => onOpenAsset(asset.id)}
                  />
                ))}
              </div>
            </div>
          )}
        </section>
      </LiquidGlassPanel>
    </div>
  )
}
