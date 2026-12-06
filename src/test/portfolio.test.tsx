import fs from 'node:fs'
import path from 'node:path'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import App from '../App'
import { BEHANCE_EXACT_URL, PROFILE_DATA } from '../data/profileData'
import { PROJECTS_DATA, SOFTWARE_META } from '../data/projectsData'
import {
  evaluateAirScrollFrame,
  HandLandmarkPoint,
  INITIAL_AIR_SCROLL_STATE,
} from '../utils/handGestureScroll'
import { MEDIA_CACHE_VERSION, mediaUrl } from '../utils/mediaUrl'

afterEach(() => {
  window.localStorage.clear()
})

describe('Portfolio Data Fidelity & Media Integrity', () => {
  it('maintains all 7 projects in curated portfolio order', () => {
    expect(PROJECTS_DATA.map((p) => p.title)).toEqual([
      'Crónicas de Palenque',
      'Kane no Hibiki',
      'SOGNO',
      'Notas y Colores',
      'The Amazing Digital Circus 2',
      'Reminiscencia',
      'Vestigio',
    ])
    expect(PROJECTS_DATA.map((p) => p.order)).toEqual([1, 2, 3, 4, 5, 6, 7])
  })

  it('uses the exact Behance URL from link behance.txt', () => {
    expect(BEHANCE_EXACT_URL).toBe(
      'https://www.behance.net/gallery/254153935/PORTFOLIO-DIGITAL-INTERACTION-2026'
    )
    expect(PROFILE_DATA.contact.behanceUrl).toBe(BEHANCE_EXACT_URL)
  })

  it('has all referenced media files present in public/media with no duplicate gallery paths', () => {
    const publicRoot = path.resolve(process.cwd(), 'public')
    expect(
      fs.existsSync(
        path.join(publicRoot, PROFILE_DATA.portraitUrl.replace(/^\//, ''))
      )
    ).toBe(true)

    for (const project of PROJECTS_DATA) {
      expect(
        fs.existsSync(
          path.join(publicRoot, project.coverImage.replace(/^\//, ''))
        )
      ).toBe(true)

      const seenSrcs = new Set<string>()
      for (const item of project.gallery) {
        expect(seenSrcs.has(item.src)).toBe(false)
        seenSrcs.add(item.src)
        const diskPath = path.join(publicRoot, item.src.replace(/^\//, ''))
        expect(fs.existsSync(diskPath)).toBe(true)
      }

      for (const vid of project.videos) {
        const vidPath = path.join(publicRoot, vid.src.replace(/^\//, ''))
        expect(fs.existsSync(vidPath)).toBe(true)
      }
    }
  })

  it('contains all 13 Career entries, 7 Education entries, and 5 Awards from portfolio pag 1.pdf', () => {
    expect(PROFILE_DATA.careerOverview).toHaveLength(13)
    expect(PROFILE_DATA.education).toHaveLength(7)
    expect(PROFILE_DATA.awards).toHaveLength(5)
    expect(PROFILE_DATA.awards.map((a) => a.project)).toEqual([
      'LITHIUM',
      'Symbiosis',
      'Crónicas de Palenque',
      'Sogno 2',
      'Sogno',
    ])

    for (const p of PROJECTS_DATA) {
      for (const sw of p.software) {
        expect(SOFTWARE_META[sw]).toBeDefined()
      }
    }
  })
})

describe('Portfolio Interactive UI & Bilingual EN/ES Switcher', () => {
  it('renders all 7 project chapters, bio, awards, exact Behance link, and switches language EN <-> ES live', () => {
    render(<App />)

    // Verify EN content initially
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: /PORTFOLIO SPATIAL SYSTEMS & CREATIVE TECHNOLOGY/i,
      })
    ).toBeInTheDocument()
    expect(screen.getAllByText(/BRAYAN MARÍN AMPUDIA/i).length).toBeGreaterThanOrEqual(1)
    expect(
      screen.getByText(/My artistic practice explores individual and collective memory/i)
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { level: 2, name: /FEATURED PROJECTS/i })
    ).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /Crónicas de Palenque/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /Kane no Hibiki/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /^SOGNO$/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /Notas y Colores/i })).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: /The Amazing Digital Circus 2/i })
    ).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /Reminiscencia/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /Vestigio/i })).toBeInTheDocument()

    // Verify section DOM order: #practice -> #cv -> #awards -> #works
    const practiceEl = document.getElementById('practice')
    const cvEl = document.getElementById('cv')
    const awardsEl = document.getElementById('awards')
    const worksEl = document.getElementById('works')
    expect(practiceEl && cvEl && awardsEl && worksEl).toBeTruthy()
    expect(
      Boolean(
        practiceEl!.compareDocumentPosition(cvEl!) &
          Node.DOCUMENT_POSITION_FOLLOWING
      )
    ).toBe(true)
    expect(
      Boolean(
        cvEl!.compareDocumentPosition(awardsEl!) &
          Node.DOCUMENT_POSITION_FOLLOWING
      )
    ).toBe(true)
    expect(
      Boolean(
        awardsEl!.compareDocumentPosition(worksEl!) &
          Node.DOCUMENT_POSITION_FOLLOWING
      )
    ).toBe(true)

    // Verify Hero cleanup: no fixed top navbar, no dossier panel, no studio metadata line, no Practice & Bio hero CTA
    expect(document.querySelector('header.fixed')).toBeNull()
    expect(
      screen.queryByRole('navigation', { name: 'Primary' })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('complementary', { name: /Selected works index/i })
    ).not.toBeInTheDocument()
    const heroEl = document.getElementById('hero')
    expect(heroEl?.textContent).toMatch(/GAME DEV/i)
    expect(heroEl?.textContent).not.toMatch(/WEBGL \/ GLSL FIELD LIVE/i)
    expect(heroEl?.textContent).not.toMatch(/DIGITAL INTERACTION · 2026/i)
    expect(heroEl?.textContent).not.toMatch(/Practice & Bio/i)

    // Verify exact Behance link exists in DOM
    const behanceLinks = screen
      .getAllByRole('link')
      .filter((a) => a.getAttribute('href') === BEHANCE_EXACT_URL)
    expect(behanceLinks.length).toBeGreaterThanOrEqual(2)

    // Open floating bottom-right quick menu and switch to ES (GlassTabs radio)
    fireEvent.click(screen.getByRole('button', { name: /Open quick menu/i }))
    const esBtn = screen.getByRole('radio', { name: 'ES' })
    fireEvent.click(esBtn)

    expect(
      screen.getByText(/Mi práctica artística explora la memoria individual y colectiva/i)
    ).toBeInTheDocument()
    expect(
      screen.getByText(/PREMIOS Y RECONOCIMIENTOS/i)
    ).toBeInTheDocument()

    // Switch back to EN
    const enBtn = screen.getByRole('radio', { name: 'EN' })
    fireEvent.click(enBtn)
    expect(screen.getByText(/AWARDS & RECOGNITIONS/i)).toBeInTheDocument()
  })

  it('filters Career Overview by year cleanly without losing entries on reset', () => {
    render(<App />)
    const btn2026 = screen.getByRole('radio', { name: '2026' })
    fireEvent.click(btn2026)
    expect(screen.getByText(/Spatial Experience Director/i)).toBeInTheDocument()
    expect(screen.queryByText(/Nexia Studios/i)).not.toBeInTheDocument()

    const btnAll = screen.getByRole('radio', { name: 'ALL' })
    fireEvent.click(btnAll)
    expect(screen.getByText(/Nexia Studios/i)).toBeInTheDocument()
  })

  it('persists ES language selection across remounts and opens/navigates/closes the media lightbox', async () => {
    const { unmount } = render(<App />)
    fireEvent.click(screen.getByRole('button', { name: /Open quick menu/i }))
    fireEvent.click(screen.getByRole('radio', { name: 'ES' }))
    expect(window.localStorage.getItem('bma-portfolio-lang')).toBe('es')
    unmount()

    render(<App />)
    expect(
      screen.getByText(/PREMIOS Y RECONOCIMIENTOS/i)
    ).toBeInTheDocument()

    // Click first gallery portal image button to open Lightbox
    const zoomButtons = screen
      .getAllByRole('button')
      .filter((btn) => btn.getAttribute('data-cursor') === 'ZOOM')
    expect(zoomButtons.length).toBeGreaterThan(5)
    fireEvent.click(zoomButtons[0])

    const dialog = screen.getByRole('dialog')
    expect(dialog).toBeInTheDocument()
    expect(screen.getByText(/^1 \/ \d+$/)).toBeInTheDocument()

    fireEvent.keyDown(window, { key: 'ArrowRight' })
    expect(screen.getByText(/^2 \/ \d+$/)).toBeInTheDocument()

    fireEvent.keyDown(window, { key: 'Escape' })
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
  })

  it('updates Kane no Hibiki ultrasonic simulator distance and triggers Notas y Colores pad buttons safely', () => {
    render(<App />)

    const slider = screen.getByLabelText('Ultrasonic sensor distance')
    fireEvent.change(slider, { target: { value: '1' } })
    expect(screen.getByText('/osc/dist: 0.40m')).toBeInTheDocument()

    fireEvent.change(slider, { target: { value: '0' } })
    expect(screen.getByText('/osc/dist: 6.00m')).toBeInTheDocument()

    const padD = screen.getByRole('button', { name: 'Play note D DO / C4' })
    fireEvent.click(padD)
    expect(screen.getByText('D · DO / C4')).toBeInTheDocument()
  })

  it('toggles optional MediaPipe gesture scroll HUD cleanly without forcing camera on boot', async () => {
    render(<App />)

    // Disabled by default (optional)
    expect(
      screen.queryByRole('complementary', {
        name: /MediaPipe air gesture scroll controller/i,
      })
    ).not.toBeInTheDocument()

    // Open floating bottom-right quick menu to access optional gesture toggle
    fireEvent.click(screen.getByRole('button', { name: /Open quick menu/i }))

    const toggleBtn = screen.getByRole('button', {
      name: /Enable MediaPipe webcam gesture scroll/i,
    })
    expect(toggleBtn).toHaveAttribute('aria-pressed', 'false')

    fireEvent.click(toggleBtn)

    await waitFor(
      () => {
        expect(
          screen.getByRole('complementary', {
            name: /MediaPipe air gesture scroll controller/i,
          })
        ).toBeInTheDocument()
      },
      { timeout: 6000 }
    )
    expect(
      await screen.findByText(/Requires HTTPS\/localhost & webcam/i)
    ).toBeInTheDocument()

    // Live EN -> ES toggle keeps HUD mounted and translates all labels
    fireEvent.click(screen.getByRole('radio', { name: 'ES' }))
    expect(screen.getByText(/Gestos Aire/i)).toBeInTheDocument()
    expect(
      screen.getByText(/Requiere HTTPS\/localhost y webcam/i)
    ).toBeInTheDocument()

    const closeBtnEs = screen.getByRole('button', {
      name: /Cerrar control por cámara/i,
    })
    fireEvent.click(closeBtnEs)

    await waitFor(
      () => {
        expect(
          screen.queryByRole('complementary', {
            name: /Controlador MediaPipe de scroll por gestos/i,
          })
        ).not.toBeInTheDocument()
      },
      { timeout: 6000 }
    )
  }, 20000)
})

function buildMockHandLandmarks(
  centerY: number,
  posture: 'open' | 'fist' | 'pinch'
): HandLandmarkPoint[] {
  const pts: HandLandmarkPoint[] = Array.from({ length: 21 }, () => ({
    x: 0.5,
    y: centerY,
    z: 0,
  }))
  pts[0] = { x: 0.5, y: centerY + 0.05 } // wrist
  pts[9] = { x: 0.5, y: centerY - 0.03 } // middle_mcp (palmScale = 0.08)

  const pipY = centerY - 0.085
  const extendedTipY = centerY - 0.175
  const curledTipY = centerY - 0.025

  // Finger bases & PIPs
  pts[5] = { x: 0.45, y: centerY - 0.03 }
  pts[6] = { x: 0.45, y: pipY }
  pts[10] = { x: 0.5, y: pipY }
  pts[13] = { x: 0.54, y: centerY - 0.025 }
  pts[14] = { x: 0.54, y: pipY }
  pts[17] = { x: 0.58, y: centerY - 0.015 }
  pts[18] = { x: 0.58, y: pipY }

  if (posture === 'open') {
    pts[4] = { x: 0.36, y: centerY - 0.02 }
    pts[8] = { x: 0.45, y: extendedTipY }
    pts[12] = { x: 0.5, y: extendedTipY }
    pts[16] = { x: 0.54, y: extendedTipY }
    pts[20] = { x: 0.58, y: extendedTipY }
  } else if (posture === 'fist') {
    pts[4] = { x: 0.48, y: centerY - 0.02 }
    pts[8] = { x: 0.46, y: curledTipY }
    pts[12] = { x: 0.5, y: curledTipY }
    pts[16] = { x: 0.54, y: curledTipY }
    pts[20] = { x: 0.58, y: curledTipY }
  } else {
    // pinch: thumb tip & index tip together while middle/ring/pinky stay extended
    pts[4] = { x: 0.46, y: centerY - 0.055 }
    pts[8] = { x: 0.468, y: centerY - 0.055 }
    pts[12] = { x: 0.5, y: extendedTipY }
    pts[16] = { x: 0.54, y: extendedTipY }
    pts[20] = { x: 0.58, y: extendedTipY }
  }

  return pts
}

describe('MediaPipe Air Gesture Scroll Math', () => {
  it('detects empty frame, upper/hold/lower open-palm scroll zones, fist brake, and pinch drag', () => {
    const emptyRes = evaluateAirScrollFrame({
      landmarks: null,
      prevState: INITIAL_AIR_SCROLL_STATE,
      dtSeconds: 0.016,
      viewportHeight: 900,
    })
    expect(emptyRes.gesture).toBe('none')
    expect(emptyRes.deltaY).toBe(0)

    const highOpen = evaluateAirScrollFrame({
      landmarks: buildMockHandLandmarks(0.14, 'open'),
      prevState: INITIAL_AIR_SCROLL_STATE,
      dtSeconds: 0.032,
      viewportHeight: 900,
    })
    expect(highOpen.gesture).toBe('open_up')
    expect(highOpen.deltaY).toBeLessThan(0)

    const neutralOpen = evaluateAirScrollFrame({
      landmarks: buildMockHandLandmarks(0.5, 'open'),
      prevState: INITIAL_AIR_SCROLL_STATE,
      dtSeconds: 0.032,
      viewportHeight: 900,
    })
    expect(neutralOpen.gesture).toBe('open_hold')
    expect(neutralOpen.deltaY).toBe(0)

    const lowOpen = evaluateAirScrollFrame({
      landmarks: buildMockHandLandmarks(0.88, 'open'),
      prevState: INITIAL_AIR_SCROLL_STATE,
      dtSeconds: 0.032,
      viewportHeight: 900,
    })
    expect(lowOpen.gesture).toBe('open_down')
    expect(lowOpen.deltaY).toBeGreaterThan(0)

    const fistBrake = evaluateAirScrollFrame({
      landmarks: buildMockHandLandmarks(0.88, 'fist'),
      prevState: lowOpen.nextState,
      dtSeconds: 0.032,
      viewportHeight: 900,
    })
    expect(fistBrake.gesture).toBe('fist')
    expect(fistBrake.deltaY).toBe(0)

    const pinchStart = evaluateAirScrollFrame({
      landmarks: buildMockHandLandmarks(0.55, 'pinch'),
      prevState: INITIAL_AIR_SCROLL_STATE,
      dtSeconds: 0.032,
      viewportHeight: 900,
    })
    expect(pinchStart.gesture).toBe('pinch')
    expect(pinchStart.deltaY).toBe(0)

    const pinchPullUp = evaluateAirScrollFrame({
      landmarks: buildMockHandLandmarks(0.45, 'pinch'),
      prevState: pinchStart.nextState,
      dtSeconds: 0.032,
      viewportHeight: 900,
    })
    expect(pinchPullUp.gesture).toBe('pinch')
    expect(pinchPullUp.deltaY).toBeGreaterThan(0)
  })

  it('resolves local /media/* URLs against both root and GitHub Pages subpath bases', () => {
    expect(mediaUrl('/media/projects/palenque/portada.webp', '/')).toBe(
      `/media/projects/palenque/portada.webp?v=${MEDIA_CACHE_VERSION}`
    )
    expect(
      mediaUrl('/media/projects/palenque/portada.webp', '/PORTFOLIO-BRAYAN/')
    ).toBe(
      `/PORTFOLIO-BRAYAN/media/projects/palenque/portada.webp?v=${MEDIA_CACHE_VERSION}`
    )
    expect(
      mediaUrl('/media/projects/palenque/portada.webp', '/PORTFOLIO-BRAYAN')
    ).toBe(
      `/PORTFOLIO-BRAYAN/media/projects/palenque/portada.webp?v=${MEDIA_CACHE_VERSION}`
    )
    expect(mediaUrl('https://example.com/image.webp', '/PORTFOLIO-BRAYAN/')).toBe(
      'https://example.com/image.webp'
    )
  })
})
