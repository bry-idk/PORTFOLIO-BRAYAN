import { render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { SognoShowcase } from '../components/SognoShowcase'
import { PROJECTS_DATA } from '../data/projectsData'

describe('SOGNO 2 ultrawide gameplay framing', () => {
  const sognoProject = PROJECTS_DATA.find((p) => p.id === 'sogno')

  it('defines ultrawide 63 / 26 metadata on sogno-gameplay', () => {
    expect(sognoProject).toBeDefined()
    const gameplayVideo = sognoProject!.videos.find(
      (v) => v.id === 'sogno-gameplay'
    )
    expect(gameplayVideo).toBeDefined()
    expect(gameplayVideo?.aspect).toBe('ultrawide')
    expect(gameplayVideo?.aspectRatio).toBe('63 / 26')
  })

  it('renders video-gameplay.mp4 in a 63/26 ultrawide frame with border-trim scale and bottom-right controls in ES and EN', () => {
    expect(sognoProject).toBeDefined()

    for (const lang of ['es', 'en'] as const) {
      const { container, unmount } = render(
        <SognoShowcase
          project={sognoProject!}
          lang={lang}
          onOpenAsset={vi.fn()}
        />
      )

      const gameplayVideoEl = container.querySelector(
        'video[src*="video-gameplay.mp4"]'
      )
      expect(gameplayVideoEl).not.toBeNull()
      expect(gameplayVideoEl?.className).toContain('scale-[1.022]')

      const frameWrapper = gameplayVideoEl?.parentElement
      expect(frameWrapper).not.toBeNull()
      expect(frameWrapper?.className).toContain('aspect-[63/26]')
      expect(frameWrapper?.className).not.toContain('aspect-video')

      const muteButton = within(frameWrapper!).getByRole('button', {
        name: lang === 'en' ? 'Unmute' : 'Activar audio',
      })
      const controlsBar = muteButton.closest('div.pointer-events-none')
      expect(controlsBar).not.toBeNull()
      expect(controlsBar?.className).toContain('bottom-3')
      expect(controlsBar?.className).not.toContain('top-3')

      // Bilingual section label + Act II integrity (cover, LiDAR, 3 mechanics, triptych)
      expect(
        screen.getByText(
          lang === 'en'
            ? 'LIVE MULTI-SCREEN AR GAMEPLAY'
            : 'GAMEPLAY AR MULTIPANTALLA'
        )
      ).toBeInTheDocument()

      const imgSrcs = Array.from(container.querySelectorAll('img')).map(
        (img) => img.getAttribute('src') || ''
      )
      for (const expectedAsset of [
        'portada-sogno2.webp',
        'ar-menu-sogno2.webp',
        'ar-room-surface.webp',
        'ar-paint-canvas.webp',
      ]) {
        expect(imgSrcs.some((src) => src.includes(expectedAsset))).toBe(true)
      }

      expect(screen.getByText('LiDAR')).toBeInTheDocument()
      expect(screen.getAllByText('01').length).toBeGreaterThanOrEqual(2)
      expect(screen.getByText('02')).toBeInTheDocument()
      expect(screen.getByText('03')).toBeInTheDocument()

      unmount()
    }
  })
})
