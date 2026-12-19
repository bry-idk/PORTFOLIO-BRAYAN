import fs from 'node:fs'
import path from 'node:path'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import * as THREE from 'three'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import {
  createIPhoneProRig,
  createMacBookProRig,
} from '../components/webgl/devices/appleDeviceRigs'
import {
  createDeviceContactShadow,
  createMetaQuest3Rig,
  createStudioPlinthRig,
  createStudioSurfaceRig,
  createXboxSeriesSSetupRig,
} from '../components/webgl/devices/gamingHardwareRigs'
import {
  createDeviceScreenMaterial,
  createScreenMediaController,
  DEVICE_MODEL_CONFIG,
  loadOptionalGlbDevice,
  PALENQUE_BIOME_ASSETS,
} from '../components/webgl/devices/deviceAssetPipeline'
import {
  dampValue,
  evaluatePalenqueChoreography,
  PALENQUE_SCROLL_ACTS,
  STUDIO_DESK_Y,
} from '../components/webgl/devices/palenqueChoreography'
import {
  BEHANCE_EXACT_URL,
  LINKEDIN_EXACT_URL,
  PROFILE_DATA,
} from '../data/profileData'
import { PROJECTS_DATA, SOFTWARE_META } from '../data/projectsData'
import {
  evaluateAirScrollFrame,
  HandLandmarkPoint,
  INITIAL_AIR_SCROLL_STATE,
} from '../utils/handGestureScroll'
import { MEDIA_CACHE_VERSION, mediaUrl } from '../utils/mediaUrl'
import { createProjectWorld } from '../components/webgl/worlds'

afterEach(() => {
  window.localStorage.clear()
})

describe('Portfolio Data Fidelity & Media Integrity', () => {
  it('maintains all 7 projects in curated portfolio display order', () => {
    expect(PROJECTS_DATA.map((p) => p.title)).toEqual([
      'Crónicas de Palenque',
      'Reminiscencia',
      'Kane no Hibiki',
      'SOGNO',
      'Notas y Colores',
      'The Amazing Digital Circus 2',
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

  it('contains all 13 Career entries, 7 Education entries, and 6 Awards', () => {
    expect(PROFILE_DATA.careerOverview).toHaveLength(13)
    expect(PROFILE_DATA.education).toHaveLength(7)
    expect(PROFILE_DATA.awards).toHaveLength(6)
    expect(PROFILE_DATA.awards.map((a) => a.project)).toEqual([
      'LITHIUM',
      'Symbiosis',
      'Crónicas de Palenque',
      'Kane no Hibiki',
      'Sogno 2',
      'Sogno',
    ])

    const kaneProject = PROJECTS_DATA.find((p) => p.id === 'kane-no-hibiki')
    expect(kaneProject?.awardRefs).toContain('kane-lumynex-2026')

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

    const kaneSection = document.getElementById('project-kane-no-hibiki')
    expect(kaneSection).not.toBeNull()
    expect(
      within(awardsEl!).getByText(/Most Innovative Project Award \| 2026/i)
    ).toBeInTheDocument()
    expect(
      within(awardsEl!).getByText(/LUMYNEX Festival - Brooklyn, NY/i)
    ).toBeInTheDocument()
    expect(
      within(kaneSection!).getByText(/Most Innovative Project Award \| 2026/i)
    ).toBeInTheDocument()
    expect(
      within(kaneSection!).getByText(/LUMYNEX Festival - Brooklyn, NY/i)
    ).toBeInTheDocument()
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

    // Verify exact Behance and LinkedIn links exist in DOM
    const links = screen.getAllByRole('link')
    const behanceLinks = links.filter(
      (a) => a.getAttribute('href') === BEHANCE_EXACT_URL
    )
    expect(behanceLinks.length).toBeGreaterThanOrEqual(2)
    const linkedinLinks = links.filter(
      (a) => a.getAttribute('href') === LINKEDIN_EXACT_URL
    )
    expect(linkedinLinks.length).toBeGreaterThanOrEqual(2)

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

  it('updates Kane no Hibiki ultrasonic simulator distance and triggers Notas y Colores pad buttons safely', async () => {
    render(<App />)

    const slider = await screen.findByLabelText('Ultrasonic sensor distance')
    fireEvent.change(slider, { target: { value: '1' } })
    expect(screen.getByText('/osc/dist: 0.40m')).toBeInTheDocument()

    fireEvent.change(slider, { target: { value: '0' } })
    expect(screen.getByText('/osc/dist: 6.00m')).toBeInTheDocument()

    const padD = await screen.findByRole('button', { name: 'Play note D DO / C4' })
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

  it('instantiates, updates, toggles, and disposes all 7 procedural 3D project worlds cleanly', () => {
    for (const lowPower of [false, true]) {
      for (const project of PROJECTS_DATA) {
        const world = createProjectWorld(project.id, lowPower)
        expect(world.id).toBe(project.id)
        expect(world.root.children.length).toBeGreaterThan(0)
        expect(world.root.visible).toBe(false)

        world.setActive(true)
        expect(world.root.visible).toBe(true)

        world.update({
          dt: 0.016,
          elapsed: 1.5,
          reveal: 1.0,
          chapterProgress: 0.35,
          headerStage: 0.25,
          wingOffset: 3.3,
          isMobile: false,
          mouseX: 0.6,
          mouseY: 0.4,
          lowPower,
          reducedMotion: false,
        })

        const leftWing = world.root.getObjectByName('leftWing')
        const rightWing = world.root.getObjectByName('rightWing')
        expect(leftWing).toBeDefined()
        expect(rightWing).toBeDefined()
        expect(leftWing!.position.x).toBeLessThan(-1.5)
        expect(rightWing!.position.x).toBeGreaterThan(1.5)

        let shaderMeshCount = 0
        world.root.traverse((obj) => {
          const mat = (obj as THREE.Mesh).material
          if (!mat) return
          const list = Array.isArray(mat) ? mat : [mat]
          for (const m of list) {
            if ((m as THREE.ShaderMaterial).isShaderMaterial) {
              shaderMeshCount++
              const u = (m as THREE.ShaderMaterial).uniforms
              if (u.uReveal) expect(u.uReveal.value).toBeCloseTo(1.0, 4)
            }
          }
        })
        expect(shaderMeshCount).toBeGreaterThan(3)

        world.setActive(false)
        expect(world.root.visible).toBe(false)
        world.dispose()
      }
    }
  })
})

describe('Crónicas de Palenque 3D Devices Scrollytelling Showcase', () => {
  it('evaluates 3-act choreography: Act 1 PC, Act 2 Mobile, Act 3 full all-devices ecosystem, portrait mobile, and reducedMotion', () => {
    const desktopAspect = 1440 / 900
    const mobileAspect = 390 / 844 // ~0.462

    // Act 1 (p = 0.05..0.30): MacBook Pro hero opening normally; Quest & Xbox hidden
    const act1Start = evaluatePalenqueChoreography(0.05, desktopAspect)
    const act1Mid = evaluatePalenqueChoreography(0.18, desktopAspect)
    const act1Peak = evaluatePalenqueChoreography(0.3, desktopAspect)

    expect(act1Start.narrative.activeAct).toBe(0)
    expect(act1Mid.narrative.activeAct).toBe(0)
    expect(act1Peak.narrative.activeAct).toBe(0)
    expect(act1Start.macbook.visible).toBe(true)
    expect(act1Start.iphone.visible).toBe(false)
    expect(act1Start.quest3.visible).toBe(false)
    expect(act1Start.xboxSetup.visible).toBe(false)

    expect(act1Start.macbook.lidOpenRatio).toBeGreaterThan(0.05)
    expect(act1Mid.macbook.lidOpenRatio).toBeGreaterThan(
      act1Start.macbook.lidOpenRatio
    )
    expect(act1Peak.macbook.lidOpenRatio).toBeGreaterThan(
      act1Mid.macbook.lidOpenRatio
    )
    expect(act1Peak.macbook.lidOpenRatio).toBeGreaterThan(0.9)

    // Act 2 (p = 0.40..0.58): iPhone Pro in hero foreground; Quest & Xbox still hidden
    const act2Enter = evaluatePalenqueChoreography(0.4, desktopAspect)
    const act2Hero = evaluatePalenqueChoreography(0.5, desktopAspect)
    const act2Hold = evaluatePalenqueChoreography(0.57, desktopAspect)

    for (const frame of [act2Enter, act2Hero, act2Hold]) {
      expect(frame.narrative.activeAct).toBe(1)
      expect(frame.iphone.visible).toBe(true)
      expect(frame.quest3.visible).toBe(false)
      expect(frame.xboxSetup.visible).toBe(false)
    }
    expect(Math.abs(act2Hero.iphone.position[0])).toBeLessThan(0.2)
    expect(act2Hero.iphone.scale).toBeGreaterThanOrEqual(1.0)

    // Act 3 (p = 0.80..1.0): Full ecosystem showing ALL 4 hardware assemblies together
    const act3Approach = evaluatePalenqueChoreography(0.8, desktopAspect)
    const act3Settled = evaluatePalenqueChoreography(0.96, desktopAspect)
    const act3End = evaluatePalenqueChoreography(1.0, desktopAspect)

    for (const frame of [act3Approach, act3Settled, act3End]) {
      expect(frame.narrative.activeAct).toBe(2)
      expect(frame.macbook.visible).toBe(true)
      expect(frame.iphone.visible).toBe(true)
      expect(frame.quest3.visible).toBe(true)
      expect(frame.xboxSetup.visible).toBe(true)
    }
    expect(act3Settled.macbook.position[0]).toBeLessThan(-1.2)
    expect(Math.abs(act3Settled.xboxSetup.position[0])).toBeLessThan(0.2)
    expect(act3Settled.quest3.position[0]).toBeGreaterThan(1.2)
    expect(act3Settled.iphone.position[0]).toBeGreaterThan(1.2)

    // Partition-of-unity 3-act narrative opacities & pointer tilt bounds
    for (let i = 0; i <= 20; i++) {
      const p = i / 20
      const f = evaluatePalenqueChoreography(p, desktopAspect)
      const opacitySum =
        f.narrative.actOpacities[0] +
        f.narrative.actOpacities[1] +
        f.narrative.actOpacities[2]
      expect(opacitySum).toBeCloseTo(1, 5)
    }

    const neutral = evaluatePalenqueChoreography(0.5, desktopAspect, 0, 0)
    const tilted = evaluatePalenqueChoreography(0.5, desktopAspect, 1, 1)
    const iphoneYawDelta = Math.abs(
      tilted.iphone.rotation[1] - neutral.iphone.rotation[1]
    )
    const iphonePitchDelta = Math.abs(
      tilted.iphone.rotation[0] - neutral.iphone.rotation[0]
    )
    expect(iphoneYawDelta).toBeGreaterThan(0)
    expect(iphoneYawDelta).toBeLessThanOrEqual(0.09)
    expect(iphonePitchDelta).toBeGreaterThan(0)
    expect(iphonePitchDelta).toBeLessThanOrEqual(0.06)

    // Responsive portrait mobile (viewportAspect ~ 0.46): horizontal fit across Acts 1, 2, & 3-row Act 3 stack
    const mobileAct1 = evaluatePalenqueChoreography(0.18, mobileAspect)
    const desktopAct1 = evaluatePalenqueChoreography(0.18, desktopAspect)
    const mobileAct2 = evaluatePalenqueChoreography(0.5, mobileAspect)
    const mobileAct3 = evaluatePalenqueChoreography(0.96, mobileAspect)

    expect(mobileAct1.camera.fov).toBeGreaterThan(desktopAct1.camera.fov)
    expect(mobileAct1.camera.position[2]).toBeGreaterThan(
      desktopAct1.camera.position[2]
    )
    expect(mobileAct3.camera.position[2]).toBeGreaterThan(
      act3Settled.camera.position[2]
    )

    // Grounded tabletop Act 3 surface alignment & portrait mobile depth layering (TV+Xbox back -> MacBook/Quest mid -> iPhone front)
    expect(act3Settled.surfaceOpacity).toBeGreaterThan(0.9)
    expect(act3Settled.xboxSetup.position[1]).toBeCloseTo(STUDIO_DESK_Y, 4)
    expect(act3Settled.quest3.position[1]).toBeCloseTo(STUDIO_DESK_Y + 0.22, 4)
    expect(mobileAct3.camera.position[1]).toBeGreaterThan(
      act3Settled.camera.position[1]
    )
    expect(mobileAct3.xboxSetup.position[2]).toBeLessThan(
      mobileAct3.macbook.position[2]
    )
    expect(mobileAct3.macbook.position[2]).toBeLessThan(
      mobileAct3.iphone.position[2]
    )

    // Verify NONE of the hardware rigs clip horizontally on portrait mobile in Acts 1, 2, or 3
    const checkFitsHorizontal = (
      camZ: number,
      fovDeg: number,
      objZ: number,
      objX: number,
      halfWidth: number
    ) => {
      const dist = camZ - objZ
      const halfFrustumW =
        Math.tan((fovDeg * 0.5 * Math.PI) / 180) * dist * mobileAspect
      expect(Math.abs(objX) + halfWidth).toBeLessThan(halfFrustumW)
    }
    checkFitsHorizontal(
      mobileAct1.camera.position[2],
      mobileAct1.camera.fov,
      mobileAct1.macbook.position[2],
      mobileAct1.macbook.position[0],
      1.6 * mobileAct1.macbook.scale
    )
    checkFitsHorizontal(
      mobileAct2.camera.position[2],
      mobileAct2.camera.fov,
      mobileAct2.iphone.position[2],
      mobileAct2.iphone.position[0],
      1.12 * mobileAct2.iphone.scale
    )
    checkFitsHorizontal(
      mobileAct3.camera.position[2],
      mobileAct3.camera.fov,
      mobileAct3.xboxSetup.position[2],
      mobileAct3.xboxSetup.position[0],
      0.99 * mobileAct3.xboxSetup.scale
    )
    checkFitsHorizontal(
      mobileAct3.camera.position[2],
      mobileAct3.camera.fov,
      mobileAct3.macbook.position[2],
      mobileAct3.macbook.position[0],
      1.6 * mobileAct3.macbook.scale
    )
    checkFitsHorizontal(
      mobileAct3.camera.position[2],
      mobileAct3.camera.fov,
      mobileAct3.quest3.position[2],
      mobileAct3.quest3.position[0],
      0.56 * mobileAct3.quest3.scale
    )
    checkFitsHorizontal(
      mobileAct3.camera.position[2],
      mobileAct3.camera.fov,
      mobileAct3.iphone.position[2],
      mobileAct3.iphone.position[0],
      1.12 * mobileAct3.iphone.scale
    )

    // reducedMotion = true: settled Act 3 full-ecosystem framing regardless of scroll & zero pointer tilt
    const reducedEarly = evaluatePalenqueChoreography(
      0.1,
      desktopAspect,
      0.95,
      -0.85,
      true
    )
    const reducedLate = evaluatePalenqueChoreography(
      0.5,
      desktopAspect,
      -0.75,
      0.65,
      true
    )

    expect(reducedEarly.narrative.activeAct).toBe(2)
    expect(reducedEarly.narrative.actOpacities).toEqual([0, 0, 1])
    expect(reducedEarly.macbook.visible).toBe(true)
    expect(reducedEarly.iphone.visible).toBe(true)
    expect(reducedEarly.quest3.visible).toBe(true)
    expect(reducedEarly.xboxSetup.visible).toBe(true)
    expect(reducedEarly.xboxSetup.rotation).toEqual(
      act3Settled.xboxSetup.rotation
    )
    expect(reducedEarly.camera.position).toEqual(act3Settled.camera.position)
    expect(reducedLate).toEqual(reducedEarly)

    // dampValue stability & PALENQUE_SCROLL_ACTS 3-act bilingual metadata sanity
    expect(dampValue(0, 1, 7.5, 0.016)).toBeGreaterThan(0)
    expect(dampValue(0, 1, 7.5, 0.016)).toBeLessThan(1)
    expect(PALENQUE_SCROLL_ACTS).toHaveLength(3)
    for (const act of PALENQUE_SCROLL_ACTS) {
      expect(act.title.en.length).toBeGreaterThan(0)
      expect(act.title.es.length).toBeGreaterThan(0)
    }
  })

  it('builds procedural MacBook & iPhone rigs, screen shader/media controller, and preserves caller screen material on rig dispose', async () => {
    // 1. Device screen shader material (with asymmetric top/bottom corner support for MacBook)
    const macScreen = createDeviceScreenMaterial(16 / 10, 0.032, 0.004)
    expect(macScreen.material.isShaderMaterial).toBe(true)
    expect(macScreen.material.uniforms.uScreenAspect.value).toBeCloseTo(1.6, 5)
    expect(macScreen.material.uniforms.uCornerRadius.value).toBeCloseTo(0.032, 5)
    expect(macScreen.material.uniforms.uBottomCornerRadius.value).toBeCloseTo(
      0.004,
      5
    )

    const testTex = new THREE.DataTexture(
      new Uint8Array([255, 180, 40, 255]),
      1,
      1,
      THREE.RGBAFormat
    )
    testTex.colorSpace = THREE.SRGBColorSpace
    macScreen.setPrimaryTexture(testTex, 16 / 9)
    expect(macScreen.material.uniforms.uPrimaryMap.value).toBe(testTex)
    expect(macScreen.material.uniforms.uPrimaryAspect.value).toBeCloseTo(
      16 / 9,
      5
    )
    expect(macScreen.material.uniforms.uPrimaryDecodeSRGB.value).toBe(0)

    const fakeVideoTex = new THREE.DataTexture(
      new Uint8Array([10, 220, 140, 255]),
      1,
      1,
      THREE.RGBAFormat
    )
    ;(fakeVideoTex as THREE.Texture & { isVideoTexture?: boolean }).isVideoTexture =
      true
    fakeVideoTex.colorSpace = THREE.SRGBColorSpace
    macScreen.setSecondaryTexture(fakeVideoTex, 19.5 / 9)
    expect(macScreen.material.uniforms.uSecondaryDecodeSRGB.value).toBe(1)

    macScreen.setMix(1.5)
    expect(macScreen.material.uniforms.uMix.value).toBe(1)
    macScreen.setMix(-0.5)
    expect(macScreen.material.uniforms.uMix.value).toBe(0)
    macScreen.setTime(2.5)
    expect(macScreen.material.uniforms.uTime.value).toBe(2.5)
    macScreen.setGlare(0.75)
    expect(macScreen.material.uniforms.uGlare.value).toBe(0.75)

    // 2. MacBook Pro rig (both standard and lowPower) + caller-owned screen material survives dispose()
    const countTriangles = (root: THREE.Object3D): number => {
      let total = 0
      root.traverse((obj) => {
        const mesh = obj as THREE.Mesh & { isInstancedMesh?: boolean; count?: number }
        if (!mesh.isMesh || !mesh.geometry) return
        const triCount = mesh.geometry.index
          ? mesh.geometry.index.count / 3
          : (mesh.geometry.attributes.position?.count ?? 0) / 3
        total += triCount * (mesh.isInstancedMesh ? (mesh.count ?? 1) : 1)
      })
      return total
    }

    const macMatDisposeSpy = vi.spyOn(macScreen.material, 'dispose')
    const macTriCounts: number[] = []
    for (const lowPower of [false, true]) {
      const macRig = createMacBookProRig(macScreen.material, lowPower)
      expect(macRig.root.name).toBe('MacBookProRig')
      expect(macRig.screenMesh.material).toBe(macScreen.material)
      expect(macRig.screenAspect).toBeCloseTo(16 / 10, 5)
      expect(macRig.root.getObjectByName('MacBookKeyboardKeycaps')).toBeDefined()
      expect(macRig.root.getObjectByName('MacBookCameraNotch')).toBeDefined()
      expect(macRig.root.getObjectByName('MacBookSpeakerLeft')).toBeDefined()
      expect(macRig.root.getObjectByName('MacBookSpeakerRight')).toBeDefined()
      macTriCounts.push(countTriangles(macRig.root))

      macRig.setLidOpenRatio(0)
      expect(macRig.lidPivot.rotation.x).toBeCloseTo(1.28, 4)
      macRig.setLidOpenRatio(1)
      expect(macRig.lidPivot.rotation.x).toBeCloseTo(-0.28, 4)
      macRig.setLidOpenRatio(5)
      expect(macRig.lidPivot.rotation.x).toBeCloseTo(-0.28, 4)
      macRig.setLidOpenRatio(-3)
      expect(macRig.lidPivot.rotation.x).toBeCloseTo(1.28, 4)

      macRig.dispose()
    }
    expect(macTriCounts[0]).toBeLessThan(16000)
    expect(macTriCounts[1]).toBeLessThan(macTriCounts[0])
    expect(macMatDisposeSpy).not.toHaveBeenCalled()
    macMatDisposeSpy.mockRestore()

    // 3. iPhone Pro rig (both standard and lowPower) + caller-owned screen material survives dispose()
    const iphoneScreen = createDeviceScreenMaterial(19.5 / 9, 0.092)
    const iphoneMatDisposeSpy = vi.spyOn(iphoneScreen.material, 'dispose')
    for (const lowPower of [false, true]) {
      const iphoneRig = createIPhoneProRig(iphoneScreen.material, lowPower)
      expect(iphoneRig.root.name).toBe('IPhoneProRig')
      expect(iphoneRig.screenMesh.material).toBe(iphoneScreen.material)
      expect(iphoneRig.screenAspect).toBeCloseTo(19.5 / 9, 5)
      expect(iphoneRig.root.getObjectByName('IPhoneDynamicIsland')).toBeDefined()
      expect(iphoneRig.root.getObjectByName('IPhoneCameraPlateau')).toBeDefined()

      iphoneRig.dispose()
    }
    expect(iphoneMatDisposeSpy).not.toHaveBeenCalled()
    iphoneMatDisposeSpy.mockRestore()

    // 3b. Meta Quest 3 VR & Xbox Series S + Controller + 4K OLED TV rigs + TV material preservation
    const questTris: number[] = []
    for (const lowPower of [false, true]) {
      const questRig = createMetaQuest3Rig(lowPower)
      expect(questRig.root.name).toBe('MetaQuest3Rig')
      questTris.push(countTriangles(questRig.root))
      questRig.dispose()
    }
    expect(questTris[0]).toBeLessThan(11000)
    expect(questTris[1]).toBeLessThan(questTris[0])

    const tvPreserveSpy = vi.spyOn(macScreen.material, 'dispose')
    const xboxTris: number[] = []
    for (const lowPower of [false, true]) {
      const xboxRig = createXboxSeriesSSetupRig(macScreen.material, lowPower)
      expect(xboxRig.root.name).toBe('XboxSeriesSSetupRig')
      expect(xboxRig.tvScreenMesh.material).toBe(macScreen.material)
      expect(xboxRig.tvScreenAspect).toBeCloseTo(16 / 9, 5)
      xboxTris.push(countTriangles(xboxRig.root))
      xboxRig.dispose()
    }
    expect(xboxTris[0]).toBeLessThan(15000)
    expect(xboxTris[1]).toBeLessThan(xboxTris[0])
    expect(tvPreserveSpy).not.toHaveBeenCalled()
    tvPreserveSpy.mockRestore()

    const desk = createStudioSurfaceRig(false)
    expect(desk.root.name).toBe('StudioTabletopSurface')
    desk.setOpacity(0.5)
    expect(desk.root.visible).toBe(true)
    desk.setOpacity(0)
    expect(desk.root.visible).toBe(false)
    desk.dispose()

    const shadow = createDeviceContactShadow(2.0, 1.5, 0.6)
    expect(shadow.mesh.name).toBe('DeviceContactShadow')
    shadow.setOpacity(0.8)
    expect(shadow.mesh.visible).toBe(true)
    shadow.setOpacity(0)
    expect(shadow.mesh.visible).toBe(false)
    shadow.dispose()

    const plinth = createStudioPlinthRig(false)
    expect(plinth.root.name).toBe('StudioDisplayPlinth')
    expect(plinth.height).toBeCloseTo(0.22, 4)
    plinth.setOpacity(0.5)
    expect(plinth.root.visible).toBe(true)
    plinth.setOpacity(0)
    expect(plinth.root.visible).toBe(false)
    plinth.dispose()

    // 4. Optional GLB loader null short-circuit (zero network overhead by default)
    expect(DEVICE_MODEL_CONFIG.macbookGlb).toBeNull()
    expect(DEVICE_MODEL_CONFIG.iphoneGlb).toBeNull()
    const nullGlb = await loadOptionalGlbDevice(null, {
      screenMaterial: macScreen.material,
      targetWidth: 3.2,
    })
    expect(nullGlb).toBeNull()

    // 5. ScreenMediaController full lifecycle in jsdom with zero exceptions
    const controller = createScreenMediaController({
      videoSrc: '/media/projects/palenque/video-main.mp4',
      posterSrc: '/media/projects/palenque/hero-hall.webp',
      screenAspect: 16 / 10,
      cornerRadius: 0.028,
      biomes: PALENQUE_BIOME_ASSETS,
    })

    expect(() => {
      controller.setActive(true)
      controller.update(0.016, 0.5)
      controller.setMode('sunlit-canopy')
      for (let i = 0; i < 30; i++) {
        controller.update(0.032, 0.5 + i * 0.032)
      }
    }).not.toThrow()
    expect(
      controller.screenHandle.material.uniforms.uMix.value as number
    ).toBeGreaterThan(0.8)

    expect(() => {
      controller.setMode('video')
      for (let i = 0; i < 30; i++) {
        controller.update(0.032, 2.0 + i * 0.032)
      }
      controller.setActive(false)
      controller.dispose()
      controller.dispose() // idempotent
    }).not.toThrow()
    expect(
      controller.screenHandle.material.uniforms.uMix.value as number
    ).toBeLessThan(0.2)

    testTex.dispose()
    fakeVideoTex.dispose()
    macScreen.dispose()
    iphoneScreen.dispose()
  })

  it('renders PalenqueScrollytellingStage exclusively inside #project-cronicas-de-palenque and responds to EN/ES toggle cleanly', async () => {
    render(<App />)

    const stage = await screen.findByTestId('palenque-scrollytelling-stage')
    expect(stage).toBeInTheDocument()

    // Verify rendered exclusively inside #project-cronicas-de-palenque
    const palenqueArticle = document.getElementById(
      'project-cronicas-de-palenque'
    )
    expect(palenqueArticle).not.toBeNull()
    expect(palenqueArticle!.contains(stage)).toBe(true)
    expect(
      screen.getAllByTestId('palenque-scrollytelling-stage')
    ).toHaveLength(1)

    for (const project of PROJECTS_DATA) {
      if (project.id === 'cronicas-de-palenque') continue
      const otherArticle = document.getElementById(`project-${project.slug}`)
      expect(otherArticle).not.toBeNull()
      expect(
        otherArticle!.querySelector('[data-testid="palenque-scrollytelling-stage"]')
      ).toBeNull()
    }

    // Verify EN editorial copy and confirm removed control dock is absent
    const stageQueries = within(stage)
    expect(stage).toHaveAttribute(
      'aria-label',
      'Crónicas de Palenque 3D interactive device showcase'
    )
    expect(
      stageQueries.getByRole('heading', { name: /Sanctuary in Motion/i })
    ).toBeInTheDocument()

    expect(
      stageQueries.queryByRole('button', { name: /Sunlit Canopy/i })
    ).toBeNull()
    expect(
      stageQueries.queryByRole('button', { name: /Live Reel/i })
    ).toBeNull()
    expect(
      stageQueries.queryByRole('button', { name: /03 Built for Immersion/i })
    ).toBeNull()

    // Toggle EN -> ES via quick menu and confirm bilingual translation updates live
    fireEvent.click(screen.getByRole('button', { name: /Open quick menu/i }))
    fireEvent.click(screen.getByRole('radio', { name: 'ES' }))

    await waitFor(() => {
      expect(stage).toHaveAttribute(
        'aria-label',
        'Exhibición interactiva 3D de dispositivos de Crónicas de Palenque'
      )
      expect(
        stageQueries.getByRole('heading', { name: /El Santuario en Escena/i })
      ).toBeInTheDocument()
    })

    // Toggle ES -> EN and confirm clean return
    fireEvent.click(screen.getByRole('radio', { name: 'EN' }))
    await waitFor(() => {
      expect(
        stageQueries.getByRole('heading', { name: /Sanctuary in Motion/i })
      ).toBeInTheDocument()
    })
  })

  it('renders ReminiscenciaCRTStage exclusively as CRT Studio inside #project-reminiscencia without 3x3 Wall mode', async () => {
    render(<App />)

    const crtStudio = await screen.findByTestId(
      'reminiscencia-crt-studio',
      {},
      { timeout: 5000 }
    )
    expect(crtStudio).toBeInTheDocument()

    const remArticle = document.getElementById('project-reminiscencia')
    expect(remArticle).not.toBeNull()
    expect(remArticle!.contains(crtStudio)).toBe(true)

    const studioQueries = within(crtStudio)
    const heading = studioQueries.getByRole('heading', {
      name: /^MEMORY DISTORTION$/i,
    })
    expect(heading).toBeInTheDocument()
    expect(heading.className).toMatch(/font-display/)
    expect(
      studioQueries.queryByText(/3D CRT STUDIO STAGE|ESCENA 3D ESTUDIO CRT/i)
    ).toBeNull()
    expect(studioQueries.queryByText(/^CRT Studio$/i)).toBeNull()
    expect(studioQueries.queryByText(/^Estudio CRT$/i)).toBeNull()
    expect(
      studioQueries.queryByRole('button', { name: /Reset CRT stage/i })
    ).toBeNull()
    expect(
      studioQueries.queryByRole('button', { name: /Reiniciar escena CRT/i })
    ).toBeNull()
    expect(
      studioQueries.queryByRole('button', { name: /3×3 CRT Wall/i })
    ).toBeNull()
    expect(
      studioQueries.queryByRole('button', { name: /Muro CRT 3×3/i })
    ).toBeNull()
    expect(crtStudio.textContent).not.toMatch(/3×3|Muro/i)
    expect(
      studioQueries.getByText(/Move to orbit the CRT Studio/i)
    ).toBeInTheDocument()

    const vhsSlider = studioQueries.getByLabelText(
      /VHS signal corruption/i
    ) as HTMLInputElement
    expect(vhsSlider.value).toBe('1.18')
    fireEvent.change(vhsSlider, { target: { value: '0.85' } })
    expect(vhsSlider.value).toBe('0.85')

    fireEvent.click(screen.getByRole('button', { name: /Open quick menu/i }))
    fireEvent.click(screen.getByRole('radio', { name: 'ES' }))

    await waitFor(() => {
      expect(
        studioQueries.getByRole('heading', { name: /^MEMORY DISTORTION$/i })
      ).toBeInTheDocument()
      expect(
        studioQueries.getByText(/Mueve el cursor para orbitar el Estudio CRT/i)
      ).toBeInTheDocument()
      expect(
        studioQueries.queryByText(/3D CRT STUDIO STAGE|ESCENA 3D ESTUDIO CRT/i)
      ).toBeNull()
      expect(studioQueries.queryByText(/^Estudio CRT$/i)).toBeNull()
      expect(crtStudio.textContent).not.toMatch(/3×3|Muro/i)
    })

    fireEvent.click(screen.getByRole('radio', { name: 'EN' }))
    await waitFor(() => {
      expect(
        studioQueries.getByText(/Move to orbit the CRT Studio/i)
      ).toBeInTheDocument()
    })
  })

  it('renders reorganized SOGNO two-act showcase inside #project-sogno with all 13 assets and EN/ES switching', async () => {
    render(<App />)

    const sognoArticle = document.getElementById('project-sogno')
    expect(sognoArticle).not.toBeNull()

    const sognoShowcase = within(sognoArticle!).getByTestId(
      'sogno-editorial-showcase'
    )
    expect(sognoShowcase).toBeInTheDocument()

    const showcaseQueries = within(sognoShowcase)
    expect(showcaseQueries.getByText(/^ACT I · SOGNO I$/i)).toBeInTheDocument()
    expect(showcaseQueries.getByText(/^ACT II · SOGNO II$/i)).toBeInTheDocument()
    expect(
      showcaseQueries.getByRole('heading', {
        name: /THE ART OF BRINGING THE PAGE TO LIFE/i,
      })
    ).toBeInTheDocument()
    expect(
      showcaseQueries.getByRole('heading', {
        name: /FROM PHYSICAL MAQUETTE TO DIGITAL STAGE/i,
      })
    ).toBeInTheDocument()

    // Ensure no duplicate generic chapter cards inside #project-sogno
    expect(
      within(sognoArticle!).getAllByText(
        /THE ART OF BRINGING THE PAGE TO LIFE/i
      )
    ).toHaveLength(1)
    expect(
      within(sognoArticle!).queryByText(/BRIDGING ANALOG & DIGITAL INTERACTION/i)
    ).toBeNull()

    // Verify all showcase images & Sogno 2 logo appear in #project-sogno
    const imgSrcs = Array.from(sognoShowcase.querySelectorAll('img')).map(
      (img) => img.getAttribute('src') || ''
    )
    for (const expectedAsset of [
      'ar-book.webp',
      'ar-room-park.webp',
      'ui-collage.webp',
      'ui-sketches.webp',
      'portada-sogno2.webp',
      'ar-menu-sogno2.webp',
      'ar-room-surface.webp',
      'ar-paint-canvas.webp',
      'titulo-2.webp',
    ]) {
      expect(imgSrcs.some((src) => src.includes(expectedAsset))).toBe(true)
    }

    // Verify SOGNO's LiDAR InteractiveProjectLab renders AFTER SognoShowcase
    const lidarHeading = await within(sognoArticle!).findByText(
      /LIDAR SPATIAL MESH & AR TRACKING LENS/i,
      {},
      { timeout: 5000 }
    )
    expect(
      Boolean(
        sognoShowcase.compareDocumentPosition(lidarHeading) &
          Node.DOCUMENT_POSITION_FOLLOWING
      )
    ).toBe(true)

    // Toggle EN -> ES and confirm bilingual act labels update live
    fireEvent.click(screen.getByRole('button', { name: /Open quick menu/i }))
    fireEvent.click(screen.getByRole('radio', { name: 'ES' }))

    await waitFor(() => {
      expect(
        showcaseQueries.getByText(/^ACTO I · SOGNO I$/i)
      ).toBeInTheDocument()
      expect(
        showcaseQueries.getByText(/^ACTO II · SOGNO II$/i)
      ).toBeInTheDocument()
      expect(
        showcaseQueries.getByRole('heading', {
          name: /EL ARTE DE DAR VIDA A LA PÁGINA/i,
        })
      ).toBeInTheDocument()
      expect(
        showcaseQueries.getByRole('heading', {
          name: /DE LA MAQUETA FÍSICA AL ESCENARIO DIGITAL/i,
        })
      ).toBeInTheDocument()
    })

    fireEvent.click(screen.getByRole('radio', { name: 'EN' }))
    await waitFor(() => {
      expect(
        showcaseQueries.getByText(/^ACT I · SOGNO I$/i)
      ).toBeInTheDocument()
    })
  })
})
