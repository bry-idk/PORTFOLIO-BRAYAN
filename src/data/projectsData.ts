import { ProjectData, SoftwareId } from '../types/portfolio'

export const SOFTWARE_META: Record<
  SoftwareId,
  { name: string; short: string; color: string }
> = {
  unity: { name: 'Unity', short: 'U6', color: '#E4E4E7' },
  blender: { name: 'Blender', short: 'BL', color: '#FB923C' },
  touchdesigner: { name: 'TouchDesigner', short: 'TD', color: '#4ADE80' },
  vscode: { name: 'Visual Studio / Code', short: 'VS', color: '#A78BFA' },
  aftereffects: { name: 'Adobe After Effects', short: 'Ae', color: '#818CF8' },
  fmod: { name: 'FMOD', short: 'FM', color: '#F4F4F5' },
  photoshop: { name: 'Adobe Photoshop', short: 'Ps', color: '#38BDF8' },
  audition: { name: 'Adobe Audition', short: 'Au', color: '#6366F1' },
  substance: { name: 'Substance 3D Painter', short: 'Pt', color: '#A3E635' },
  resolume: { name: 'Resolume Arena', short: 'RA', color: '#34D399' },
  arduino: { name: 'Arduino IDE', short: 'AR', color: '#22D3EE' },
  procreate: { name: 'Procreate', short: 'PR', color: '#F472B6' },
  polycam: { name: 'Polycam (LiDAR)', short: 'LD', color: '#E2E8F0' },
  maya: { name: 'Autodesk Maya', short: 'MY', color: '#38BDF8' },
  premiere: { name: 'Adobe Premiere Pro', short: 'Pr', color: '#C084FC' },
  python: { name: 'Python', short: 'PY', color: '#FACC15' },
  mediapipe: { name: 'MediaPipe Tracking', short: 'MP', color: '#38BDF8' },
}

/**
 * 7 portfolio projects in curated display order. The five works documented in "pdf portfolio completo.pdf" retain their relative order, with the 2026 additions integrated into the sequence.
 */
const PROJECTS_DATA_UNSORTED: ProjectData[] = [
  // =========================================================================
  // 01. CRÓNICAS DE PALENQUE (Pages 4–10)
  // =========================================================================
  {
    order: 1,
    indexLabel: '01',
    id: 'cronicas-de-palenque',
    slug: 'cronicas-de-palenque',
    title: 'Crónicas de Palenque',
    studioOrContext: {
      en: 'Sogno Studios · Exhibition Recognition 2026',
      es: 'Sogno Studios · Reconocimiento de Exhibición 2026',
    },
    pdfPages: 'Pages 04–10',
    projectType: {
      en: 'Videogame',
      es: 'Videojuego',
    },
    technologies: {
      en: 'Ray Tracing, PBR Shaders, 3D Audio, Voice Biometrics',
      es: 'Ray Tracing, Shaders PBR, Audio 3D, Biometría de Voz',
    },
    platforms: {
      en: 'Meta Quest 2 (VR) & PC (Desktop)',
      es: 'Meta Quest 2 (VR) y PC (Escritorio)',
    },
    software: [
      'unity',
      'blender',
      'touchdesigner',
      'vscode',
      'aftereffects',
      'fmod',
      'photoshop',
      'audition',
      'substance',
    ],
    awardRefs: ['palenque-2026'],
    coverImage: '/media/projects/palenque/portada.webp',
    coverAlt: {
      en: 'Crónicas de Palenque illustrated parchment cover art',
      es: 'Portada ilustrada en pergamino de Crónicas de Palenque',
    },
    titleLogos: {
      primary: '/media/projects/palenque/titulo.png',
    },
    galleryFirst: true,
    overviewParagraphs: [
      {
        en: 'A project by Sogno Studios that pays tribute to San Basilio de Palenque—the first free town in the Americas—by combining historical memory and magical realism to bridge the cultural gap surrounding the abolition of slavery.',
        es: 'Un proyecto de Sogno Studios que rinde homenaje a San Basilio de Palenque —el primer pueblo libre de América— combinando memoria histórica y realismo mágico para cerrar la brecha cultural en torno a la abolición de la esclavitud.',
      },
      {
        en: 'Built in Unity 6, the video game fuses 2D cinematics with a 3D universe designed for both the sensory immersion of Virtual Reality (Meta Quest 2) and high-performance PC graphics (Ray Tracing, precision controls). It serves as a technical bridge between cutting-edge technology and cultural preservation.',
        es: 'Construido en Unity 6, el videojuego fusiona cinemáticas 2D con un universo 3D diseñado tanto para la inmersión sensorial de la Realidad Virtual (Meta Quest 2) como para gráficos de alto rendimiento en PC (Ray Tracing y controles de precisión). Funciona como un puente técnico entre la tecnología de vanguardia y la preservación cultural.',
      },
    ],
    closingQuote: {
      en: 'Preserving historical memory through interactive technology.',
      es: 'Preservando la memoria histórica mediante la tecnología interactiva.',
    },
    chapters: [
      {
        id: 'palenque-highlights',
        title: {
          en: 'DEVELOPMENT HIGHLIGHTS',
          es: 'HITOS DE DESARROLLO',
        },
        videoIds: ['palenque-support', 'palenque-loop-2', 'palenque-loop-3'],
        highlights: [
          {
            title: {
              en: 'Memory And Identity',
              es: 'Memoria e Identidad',
            },
            bullets: [
              {
                en: 'Mystical atmospheres and lighting that pay tribute to the first free town in the Americas.',
                es: 'Atmósferas místicas e iluminación que rinden tributo al primer pueblo libre de América.',
              },
              {
                en: 'Integration of cultural symbolism and magical realism into the settings.',
                es: 'Integración de simbolismo cultural y realismo mágico en los escenarios.',
              },
            ],
          },
          {
            title: {
              en: 'High-Fidelity Rendering',
              es: 'Renderizado de Alta Fidelidad',
            },
            bullets: [
              {
                en: 'Implementation of real-time ray tracing, advanced shadows and volumetric ambient lighting.',
                es: 'Implementación de ray tracing en tiempo real, sombras avanzadas e iluminación ambiental volumétrica.',
              },
              {
                en: 'High-resolution PBR materials and dense jungle vegetation, and support for 4K displays and ultrawide formats.',
                es: 'Materiales PBR de alta resolución, vegetación selvática densa y soporte para pantallas 4K y formatos ultrawide.',
              },
            ],
          },
          {
            title: {
              en: 'Game Architecture',
              es: 'Arquitectura del Juego',
            },
            bullets: [
              {
                en: 'Unlocked frame rate and support for AI upscaling technologies (DLSS / FSR / XeSS).',
                es: 'Tasa de fotogramas desbloqueada y soporte para tecnologías de reescalado con IA (DLSS / FSR / XeSS).',
              },
              {
                en: 'Refactored C# code for smooth data handling, physics, and ultra-fast load times.',
                es: 'Código C# refactorizado para un manejo fluido de datos, físicas y tiempos de carga ultrarrápidos.',
              },
            ],
          },
        ],
      },
    ],
    videos: [
      {
        id: 'palenque-main',
        src: '/media/projects/palenque/video-main.mp4',
        poster: '/media/projects/palenque/hero-hall.webp',
        title: {
          en: 'Gameplay & Atmospheric Reel (Unity 6)',
          es: 'Reel Atmosférico y Gameplay (Unity 6)',
        },
        caption: {
          en: 'Real-time volumetric lighting, exploration mechanics and 2D/3D narrative fusion.',
          es: 'Iluminación volumétrica en tiempo real, mecánicas de exploración y fusión narrativa 2D/3D.',
        },
        durationLabel: '01:09',
      },
      {
        id: 'palenque-support',
        src: '/media/projects/palenque/palenque-loop.gif',
        poster: '/media/projects/palenque/forest-sunlit.webp',
        title: {
          en: 'Sunlit Canopy — Real-Time Gameplay Loop',
          es: 'Bosque Dorado — Bucle de Gameplay en Tiempo Real',
        },
        caption: {
          en: 'Seamless auto-playing gameplay loop capturing stylized foliage, dappled jungle shafts, and real-time Unity 6 exploration.',
          es: 'Bucle automático de gameplay que captura el follaje estilizado, haces de luz selvática y exploración en tiempo real en Unity 6.',
        },
        durationLabel: '00:04',
      },
      {
        id: 'palenque-loop-2',
        src: '/media/projects/palenque/palenque-loop-2.gif',
        poster: '/media/projects/palenque/hero-hall.webp',
        title: {
          en: 'Timber Sanctuary & Skylight Escape',
          es: 'Santuario de Ladrillo y Escape por la Escotilla',
        },
        caption: {
          en: 'First-person escape sequence inside the cel-shaded brick chamber toward the luminous rooftop hatch.',
          es: 'Secuencia en primera persona dentro de la cámara estilizada hacia la escotilla superior iluminada.',
        },
        durationLabel: '00:04',
      },
      {
        id: 'palenque-loop-3',
        src: '/media/projects/palenque/palenque-loop-3.gif',
        poster: '/media/projects/palenque/gallery-night-forest.webp',
        title: {
          en: 'Blazing Horizon & Ritual Haze',
          es: 'Horizonte Ardiente y Bruma Ritual',
        },
        caption: {
          en: 'High-contrast amber wildfire atmosphere with dynamic combat framing and volumetric smoke particles.',
          es: 'Atmósfera ámbar de incendio en alto contraste con encuadre dinámico y partículas volumétricas.',
        },
        durationLabel: '00:04',
      },
    ],
    gallery: [
      {
        id: 'pal-hero-hall',
        src: '/media/projects/palenque/hero-hall.webp',
        alt: {
          en: 'Crónicas de Palenque wet timber hall with volumetric light shafts',
          es: 'Salón de madera húmeda con haces de luz volumétrica en Crónicas de Palenque',
        },
        caption: {
          en: 'Main Sanctuary — Ray-traced wet timber floor, glowing central pillars, and skylight shafts.',
          es: 'Salón Principal — Suelo de madera húmeda con ray tracing, pilares luminosos y haces desde el tragaluz.',
        },
        pdfPageRef: 'P07',
        group: 'pdf-primary',
        aspect: 'landscape',
      },
      {
        id: 'pal-stone-hall',
        src: '/media/projects/palenque/gallery-stone-hall.jpg',
        alt: {
          en: 'Ground-level capture of the stone and timber chamber with hanging golden lantern and botanicals',
          es: 'Captura a ras de suelo de la cámara de piedra y madera con farol dorado colgante y vegetación',
        },
        caption: {
          en: 'In-Game Capture — Ground-level masonry hall with dynamic hanging lantern light and rain.',
          es: 'Captura In-Game — Salón de mampostería a nivel de jugador con farol colgante y lluvia dinámica.',
        },
        group: 'pdf-primary',
        aspect: 'landscape',
      },
      {
        id: 'pal-hall-alt',
        src: '/media/projects/palenque/gallery-hall-alt.webp',
        alt: {
          en: 'Elevated mezzanine view of glowing pillars inside the wooden chamber',
          es: 'Vista elevada desde el entrepiso hacia los pilares luminosos de la cámara',
        },
        caption: {
          en: 'Sanctuary Overview — Mezzanine perspective highlighting stylized shaders and global reflections.',
          es: 'Vista del Santuario — Perspectiva elevada que destaca los shaders estilizados y reflejos globales.',
        },
        pdfPageRef: 'P09',
        group: 'pdf-grid',
        aspect: 'landscape',
      },
      {
        id: 'pal-corridor',
        src: '/media/projects/palenque/gallery-corridor.webp',
        alt: {
          en: 'Narrow wooden corridor lit by cyan and warm red light shafts',
          es: 'Corredor estrecho de madera con haces de luz cian y rojo cálido',
        },
        caption: {
          en: 'Transit Corridor — Anamorphic lantern flare and chiaroscuro contrast across carved wood.',
          es: 'Corredor de Tránsito — Destello anamórfico de farol y contraste claroscuro en madera tallada.',
        },
        pdfPageRef: 'P09',
        group: 'pdf-grid',
        aspect: 'landscape',
      },
      {
        id: 'pal-memory-hold',
        src: '/media/projects/palenque/gallery-memory-hold.jpg',
        alt: {
          en: 'Dark amber memory hold sequence with seated silhouettes illuminated by a narrow shaft of light',
          es: 'Secuencia en bodega oscura de memoria en tono ámbar con siluetas sentadas bajo un haz de luz',
        },
        caption: {
          en: 'In-Game Capture — Historical memory passage sculpted in amber fog and silhouettes.',
          es: 'Captura In-Game — Pasaje de memoria histórica esculpido en niebla ámbar y siluetas.',
        },
        group: 'pdf-primary',
        aspect: 'landscape',
      },
      {
        id: 'pal-forest-sunlit',
        src: '/media/projects/palenque/forest-sunlit.webp',
        alt: {
          en: 'Golden sunlit forest path in Crónicas de Palenque',
          es: 'Sendero del bosque iluminado por luz dorada en Crónicas de Palenque',
        },
        caption: {
          en: 'Sunlit Canopy — Stylized golden jungle canopy and atmospheric god rays.',
          es: 'Dosel Dorado — Selva estilizada con rayos crepusculares atmosféricos.',
        },
        pdfPageRef: 'P08',
        group: 'pdf-primary',
        aspect: 'landscape',
      },
      {
        id: 'pal-forest-stream',
        src: '/media/projects/palenque/gallery-forest-stream.jpg',
        alt: {
          en: 'Golden jungle clearing with reflective shallow stream and floating warm embers',
          es: 'Claro selvático dorado con riachuelo reflectante y chispas cálidas flotantes',
        },
        caption: {
          en: 'In-Game Capture — Jungle stream reflection study with floating amber spores.',
          es: 'Captura In-Game — Estudio de reflejos sobre riachuelo selvático y esporas ámbar.',
        },
        group: 'pdf-grid',
        aspect: 'landscape',
      },
      {
        id: 'pal-night-forest',
        src: '/media/projects/palenque/gallery-night-forest.webp',
        alt: {
          en: 'Bioluminescent twilight trees with violet sky',
          es: 'Árboles bioluminiscentes bajo cielo crepuscular violeta',
        },
        caption: {
          en: 'Night Forest — Magical realism night-canopy shader pass and bioluminescent flora.',
          es: 'Bosque Nocturno — Pase de shader nocturno de realismo mágico y flora bioluminiscente.',
        },
        pdfPageRef: 'P09',
        group: 'pdf-grid',
        aspect: 'landscape',
      },
      {
        id: 'pal-pier-sunset',
        src: '/media/projects/palenque/gallery-pier-sunset.webp',
        alt: {
          en: 'Wooden pier overlooking turquoise coastal waters at sunset',
          es: 'Muelle de madera sobre aguas turquesas al atardecer',
        },
        caption: {
          en: 'Coastal Horizon — Wooden pier overlooking turquoise coastal waters in build capture.',
          es: 'Horizonte Costero — Muelle de madera sobre aguas turquesas capturado en el build.',
        },
        pdfPageRef: 'P09',
        group: 'pdf-grid',
        aspect: 'landscape',
      },
      {
        id: 'pal-pier-aerial',
        src: '/media/projects/palenque/gallery-pier-aerial.webp',
        alt: {
          en: 'Top-down aerial view of the wooden pier over clear coastal water',
          es: 'Vista cenital del muelle de madera sobre agua cristalina',
        },
        caption: {
          en: 'Folder Archive — Top-down pier geometry & water refraction test.',
          es: 'Archivo de carpeta — Geometría cenital del muelle y prueba de refracción del agua.',
        },
        group: 'folder-extra',
        aspect: 'landscape',
      },
      {
        id: 'pal-wip-hall',
        src: '/media/projects/palenque/wip-hall.webp',
        alt: {
          en: 'Unity engine work-in-progress capture of the main chamber',
          es: 'Captura de trabajo en progreso en Unity del salón principal',
        },
        caption: {
          en: 'Folder Archive — Sogno Studios engine WIP lighting pass.',
          es: 'Archivo de carpeta — Pase de iluminación WIP en motor de Sogno Studios.',
        },
        group: 'folder-extra',
        aspect: 'landscape',
      },
      {
        id: 'pal-wip-corridor',
        src: '/media/projects/palenque/wip-corridor.webp',
        alt: {
          en: 'Unity engine work-in-progress capture of the backlit corridor',
          es: 'Captura WIP en motor del corredor con contraluz',
        },
        caption: {
          en: 'Folder Archive — Sogno Studios corridor WIP study.',
          es: 'Archivo de carpeta — Estudio WIP del corredor en Sogno Studios.',
        },
        group: 'folder-extra',
        aspect: 'landscape',
      },
    ],
    theme: {
      accentHex: '#F59E0B',
      secondaryHex: '#10B981',
      tertiaryHex: '#6366F1',
      glowRgba: 'rgba(245, 158, 11, 0.35)',
      shaderPaletteA: [0.96, 0.62, 0.04],
      shaderPaletteB: [0.06, 0.72, 0.51],
      shaderPaletteC: [0.24, 0.19, 0.55],
      backdropTintRgb: [0.03, 0.08, 0.05],
      atmosphereIntensity: 0.82,
      particleMood: 1,
      stageFlank: 1,
      labMode: 'palenque',
    },
    interactiveLab: {
      title: {
        en: 'VOLUMETRIC RAY-TRACING & MEMORY SPORE FIELD',
        es: 'CAMPO VOLUMÉTRICO RAY-TRACED Y ESPORAS DE MEMORIA',
      },
      subtitle: {
        en: 'GLSL Interactive Atmospheric Lighting Shader',
        es: 'Shader GLSL Interactivo de Iluminación Atmosférica',
      },
      instructions: {
        en: 'Move your cursor or touch across the canvas to steer volumetric light shafts and awaken bioluminescent memory particles.',
        es: 'Mueve el cursor o desliza el dedo sobre el lienzo para dirigir los haces de luz volumétrica y despertar partículas bioluminiscentes.',
      },
    },
  },

  // =========================================================================
  // 02. REMINISCENCIA (2026)
  // =========================================================================
  {
    order: 2,
    indexLabel: '02',
    id: 'reminiscencia',
    slug: 'reminiscencia',
    title: 'Reminiscencia',
    studioOrContext: {
      en: 'Experimental 3D Action-Adventure · Prototype 2026',
      es: 'Aventura de Acción Experimental 3D · Prototipo 2026',
    },
    pdfPages: '2026 Archive',
    projectType: {
      en: '3D Psychological Action Videogame',
      es: 'Videojuego Psicológico de Acción 3D',
    },
    technologies: {
      en: 'Custom CRT/VHS & Halftone Shaders, Kinetic Combat & Spatial Puzzles',
      es: 'Shaders CRT/VHS y Halftone Personalizados, Combate Cinético y Puzles Espaciales',
    },
    platforms: {
      en: 'PC (Desktop)',
      es: 'PC (Escritorio)',
    },
    software: ['unity', 'blender', 'vscode', 'photoshop', 'audition'],
    coverImage: '/media/projects/reminiscencia/poster-nocturne.webp',
    coverAlt: {
      en: 'Portrait Reminiscencia poster with a vertical white title and stacked CRT televisions in a violet night scene',
      es: 'Póster vertical de Reminiscencia con título blanco y televisores CRT apilados en una escena nocturna violeta',
    },
    overviewParagraphs: [
      {
        en: 'Reminiscencia is an experimental 3D psychological action-adventure game set inside fractured memory architecture. Players traverse surreal chambers—inverted gravity rooms, halftone pyramid sanctuaries, and neon cybernetic halls—guided by fragmented signals toward lost memory relics.',
        es: 'Reminiscencia es un videojuego experimental 3D de acción y exploración psicológica ambientado en una arquitectura de memoria fracturada. El jugador recorre cámaras surrealistas —habitaciones con gravedad invertida, santuarios de pirámides en semitono y salones cibernéticos neón— siguiendo señales fragmentadas hacia reliquias de memoria perdidas.',
      },
      {
        en: 'Combining kinetic spinning-blade combat, atmospheric diegetic dialogue, and real-time CRT/VHS post-processing shaders, the project transforms spatial disorientation and analog signal degradation into core gameplay mechanics.',
        es: 'Combinando combate cinético con peonza giratoria, diálogos diegéticos y shaders de posprocesado CRT/VHS en tiempo real, el proyecto convierte la desorientación espacial y la degradación de señal analógica en mecánicas centrales de juego.',
      },
    ],
    chapters: [
      {
        id: 'reminiscencia-combat-spaces',
        title: {
          en: 'KINETIC COMBAT & MEMORY FRAGMENTS',
          es: 'COMBATE CINÉTICO Y FRAGMENTOS DE MEMORIA',
        },
        body: [
          {
            en: 'Combat encounters take place inside stark geometric arenas where halftone-dithered floors, luminous portals, and reactive particle bursts punctuate every clash. Players wield a spinning kinetic weapon while tracking memory fragments across corrupted chambers.',
            es: 'Los enfrentamientos ocurren en arenas geométricas donde suelos en tramado halftone, portales luminosos y estallidos de partículas reactivos acentúan cada impacto. El jugador empuña un arma cinética giratoria mientras rastrea fragmentos de memoria entre cámaras corruptas.',
          },
        ],
        mediaIds: ['rem-cyber-hall', 'rem-pyramid-chamber'],
      },
      {
        id: 'reminiscencia-architecture',
        layout: 'imageFocus',
        title: {
          en: 'BACKROOMS ARCHITECTURE & CRT LOOKDEV',
          es: 'ARQUITECTURA ONÍRICA Y ESTÉTICA CRT',
        },
        body: [
          {
            en: 'Each level reimagines domestic and brutalist spaces through shifting gravity, stark chiaroscuro lighting, and custom full-screen shaders that emulate VHS tracking jitter, chromatic aberration, and scanline bloom.',
            es: 'Cada nivel reimagina espacios domésticos y brutalistas mediante gravedad alterada, iluminación en claroscuro y shaders personalizados a pantalla completa que emulan inestabilidad VHS, aberración cromática y brillo de líneas CRT.',
          },
        ],
        mediaIds: [
          'rem-gravity-room',
          'rem-corridor-kitchen',
          'rem-inverted-void',
        ],
      },
    ],
    videos: [
      {
        id: 'rem-gameplay',
        src: '/media/projects/reminiscencia/video-gameplay.mp4',
        poster: '/media/projects/reminiscencia/cyber-hall.webp',
        title: {
          en: 'Kinetic Combat & Signal Tracking Gameplay',
          es: 'Gameplay de Combate Cinético y Rastreo de Señal',
        },
        caption: {
          en: 'Real-time combat encounter with spinning kinetic relic, diegetic dialogue, and VHS glitch post-processing.',
          es: 'Combate en tiempo real con reliquia cinética giratoria, diálogo diegético y posprocesado glitch VHS.',
        },
        durationLabel: '00:12',
      },
      {
        id: 'rem-social-render-02',
        src: '/media/projects/reminiscencia/renders/social-render-02.mp4',
        poster: '/media/projects/reminiscencia/renders/social-render-02-poster.webp',
        aspect: 'portrait',
        title: {
          en: 'Social Reel 01 · Memory Fragments',
          es: 'Reel para redes 01 · Fragmentos de memoria',
        },
        caption: {
          en: 'An atmospheric sequence of fractured memories and shifting interiors.',
          es: 'Secuencia atmosférica de recuerdos fragmentados e interiores cambiantes.',
        },
        durationLabel: '00:22',
      },
      {
        id: 'rem-social-render-03',
        src: '/media/projects/reminiscencia/renders/social-render-03.mp4',
        poster: '/media/projects/reminiscencia/renders/social-render-03-poster.webp',
        aspect: 'portrait',
        title: {
          en: 'Social Reel 02 · Violet Corridor',
          es: 'Reel para redes 02 · Corredor violeta',
        },
        caption: {
          en: 'A vertical pass through geometric spaces lit in violet and blue.',
          es: 'Recorrido vertical por espacios geométricos iluminados en violeta y azul.',
        },
        durationLabel: '00:19',
      },
      {
        id: 'rem-social-render-04',
        src: '/media/projects/reminiscencia/renders/social-render-04.mp4',
        poster: '/media/projects/reminiscencia/renders/social-render-04-poster.webp',
        aspect: 'portrait',
        title: {
          en: 'Social Reel 03 · Signal Distortion',
          es: 'Reel para redes 03 · Distorsión de señal',
        },
        caption: {
          en: 'Fast transitions through CRT interference, glitch effects, and game environments.',
          es: 'Transiciones rápidas entre interferencia CRT, efectos glitch y escenarios del juego.',
        },
        durationLabel: '00:25',
      },
      {
        id: 'rem-social-render-05',
        src: '/media/projects/reminiscencia/renders/social-render-05.mp4',
        poster: '/media/projects/reminiscencia/renders/social-render-05-poster.webp',
        aspect: 'portrait',
        title: {
          en: 'Social Reel 04 · Memory Architecture',
          es: 'Reel para redes 04 · Arquitectura de memoria',
        },
        caption: {
          en: 'A layered view of the game’s uncanny rooms and analog signal treatment.',
          es: 'Recorrido por las habitaciones inquietantes del juego y su tratamiento de señal analógica.',
        },
        durationLabel: '00:20',
      },
    ],
    gallery: [
      {
        id: 'rem-cyber-hall',
        src: '/media/projects/reminiscencia/cyber-hall.webp',
        alt: {
          en: 'Neon blue grid-tiled cyber memory hall with floating entity and CRT scanlines',
          es: 'Salón cibernético de memoria en azul neón con entidad flotante y líneas CRT',
        },
        caption: {
          en: 'Memory Sector — Neon cobalt hall with grid reflections and CRT chromatic aberration.',
          es: 'Sector de Memoria — Salón cobalto neón con reflejos en cuadrícula y aberración cromática CRT.',
        },
        group: 'pdf-primary',
        aspect: 'landscape',
      },
      {
        id: 'rem-pyramid-chamber',
        src: '/media/projects/reminiscencia/pyramid-chamber.webp',
        alt: {
          en: 'Monochrome halftone chamber with glowing white and cobalt pyramids',
          es: 'Cámara monocromática en semitono con pirámides luminosas blancas y cobalto',
        },
        caption: {
          en: 'Arena LookDev — Halftone-dithered pyramid chamber and reflective floor.',
          es: 'LookDev de Arena — Cámara de pirámides con tramado halftone y suelo reflectante.',
        },
        group: 'pdf-primary',
        aspect: 'landscape',
      },
      {
        id: 'rem-gravity-room',
        src: '/media/projects/reminiscencia/gravity-room.webp',
        alt: {
          en: 'Inverted surreal room with wooden tables and chairs suspended along the wall',
          es: 'Habitación surrealista invertida con mesas y sillas suspendidas en la pared',
        },
        caption: {
          en: 'Spatial Puzzle — Inverted gravity room with Guía (G) and Inventario (TAB) HUD.',
          es: 'Puzle Espacial — Habitación de gravedad invertida con HUD Guía (G) e Inventario (TAB).',
        },
        group: 'pdf-grid',
        aspect: 'landscape',
      },
      {
        id: 'rem-corridor-kitchen',
        src: '/media/projects/reminiscencia/corridor-kitchen.webp',
        alt: {
          en: 'Dark storage corridor opening into a bright overexposed kitchen doorway with 0/4 collectible HUD',
          es: 'Corredor oscuro abriéndose hacia una cocina sobreexpuesta con HUD de coleccionables 0/4',
        },
        caption: {
          en: 'Memory Threshold — Domestic kitchen portal and 0/4 relic collector HUD.',
          es: 'Umbral de Memoria — Portal hacia cocina doméstica y HUD recolector de reliquias 0/4.',
        },
        group: 'pdf-grid',
        aspect: 'landscape',
      },
      {
        id: 'rem-inverted-void',
        src: '/media/projects/reminiscencia/inverted-void.webp',
        alt: {
          en: 'Vertiginous dark green architectural shaft looking upward into an inverted building void',
          es: 'Pozo arquitectónico verde oscuro mirando hacia arriba hacia un vacío invertido',
        },
        caption: {
          en: 'Vertical Void — Brutalist inverted shaft under VHS grain and edge distortion.',
          es: 'Vacío Vertical — Pozo brutalista invertido bajo grano VHS y distorsión periférica.',
        },
        group: 'pdf-grid',
        aspect: 'landscape',
      },
      {
        id: 'rem-shot-01',
        src: '/media/projects/reminiscencia/screenshots/01.webp',
        alt: {
          en: 'Reminiscencia screenshot 01: combat in a corrupted chamber lit cyan and red.',
          es: 'Captura 01 de Reminiscencia: combate en una cámara corrupta iluminada en cian y rojo.',
        },
        caption: {
          en: 'Combat encounter framed by CRT color and corrupted memory fragments.',
          es: 'Encuentro de combate enmarcado por color CRT y fragmentos de memoria corrupta.',
        },
        group: 'folder-extra',
        aspect: 'landscape',
      },
      {
        id: 'rem-shot-02',
        src: '/media/projects/reminiscencia/screenshots/02.webp',
        alt: {
          en: 'Reminiscencia screenshot 02: an inverted geometric chamber seen from above.',
          es: 'Captura 02 de Reminiscencia: cámara geométrica invertida vista desde arriba.',
        },
        caption: {
          en: 'Fragmented overhead view through an inverted architectural space.',
          es: 'Vista fragmentada desde arriba de un espacio arquitectónico invertido.',
        },
        group: 'folder-extra',
        aspect: 'landscape',
      },
      {
        id: 'rem-shot-03',
        src: '/media/projects/reminiscencia/screenshots/03.webp',
        alt: {
          en: 'Reminiscencia screenshot 03: a glowing memory fragment in a purple checkerboard arena.',
          es: 'Captura 03 de Reminiscencia: fragmento de memoria luminoso en una arena morada de tablero.',
        },
        caption: {
          en: 'A luminous memory fragment appears inside the checkerboard arena.',
          es: 'Un fragmento luminoso de memoria aparece dentro de la arena de tablero.',
        },
        group: 'folder-extra',
        aspect: 'landscape',
      },
      {
        id: 'rem-shot-04',
        src: '/media/projects/reminiscencia/screenshots/04.webp',
        alt: {
          en: 'Reminiscencia screenshot 04: furniture suspended across a warmly lit room.',
          es: 'Captura 04 de Reminiscencia: mobiliario suspendido en una habitación de luz cálida.',
        },
        caption: {
          en: 'Suspended furniture turns a domestic room into an inverted-gravity puzzle.',
          es: 'El mobiliario suspendido convierte una habitación doméstica en un puzle de gravedad invertida.',
        },
        group: 'folder-extra',
        aspect: 'landscape',
      },
      {
        id: 'rem-shot-05',
        src: '/media/projects/reminiscencia/screenshots/05.webp',
        alt: {
          en: 'Reminiscencia screenshot 05: a spectral guide in a dim interior corridor.',
          es: 'Captura 05 de Reminiscencia: guía espectral en un corredor interior tenue.',
        },
        caption: {
          en: 'A spectral guide appears among the dim architectural fragments.',
          es: 'Una guía espectral aparece entre fragmentos arquitectónicos en penumbra.',
        },
        group: 'folder-extra',
        aspect: 'landscape',
      },
      {
        id: 'rem-shot-06',
        src: '/media/projects/reminiscencia/screenshots/15.webp',
        alt: {
          en: 'Reminiscencia screenshot 06: blue tiled corridor with floating interface symbols.',
          es: 'Captura 06 de Reminiscencia: corredor azul con símbolos de interfaz flotantes.',
        },
        caption: {
          en: 'Blue tiled passage marked by floating symbols and directional cues.',
          es: 'Pasaje de baldosas azules marcado por símbolos flotantes y señales direccionales.',
        },
        group: 'folder-extra',
        aspect: 'landscape',
      },
      {
        id: 'rem-shot-07',
        src: '/media/projects/reminiscencia/screenshots/07.webp',
        alt: {
          en: 'Reminiscencia screenshot 07: symmetrical blue corridor with a bright vanishing point.',
          es: 'Captura 07 de Reminiscencia: corredor azul simétrico con un punto de fuga luminoso.',
        },
        caption: {
          en: 'Symmetrical blue passage leading toward a bright central vanishing point.',
          es: 'Pasaje azul simétrico que conduce a un punto de fuga central y luminoso.',
        },
        group: 'folder-extra',
        aspect: 'landscape',
      },
      {
        id: 'rem-shot-08',
        src: '/media/projects/reminiscencia/screenshots/08.webp',
        alt: {
          en: 'Reminiscencia screenshot 08: distorted high-rise structures with purple and white artifacts.',
          es: 'Captura 08 de Reminiscencia: edificios distorsionados con artefactos púrpura y blancos.',
        },
        caption: {
          en: 'Fragmented city structures distorted by chromatic signal artifacts.',
          es: 'Estructuras urbanas fragmentadas por artefactos cromáticos de señal.',
        },
        group: 'folder-extra',
        aspect: 'landscape',
      },
      {
        id: 'rem-shot-09',
        src: '/media/projects/reminiscencia/screenshots/09.webp',
        alt: {
          en: 'Reminiscencia screenshot 09: a white chamber with pyramidal forms and circular ceiling lights.',
          es: 'Captura 09 de Reminiscencia: cámara blanca con formas piramidales y luces circulares.',
        },
        caption: {
          en: 'Minimal white chamber framed by pyramids and a luminous circular ceiling.',
          es: 'Cámara blanca minimalista enmarcada por pirámides y un techo circular luminoso.',
        },
        group: 'folder-extra',
        aspect: 'landscape',
      },
      {
        id: 'rem-shot-10',
        src: '/media/projects/reminiscencia/screenshots/10.webp',
        alt: {
          en: 'Reminiscencia screenshot 10: the title screen and game menu.',
          es: 'Captura 10 de Reminiscencia: pantalla de título y menú del juego.',
        },
        caption: {
          en: 'Title screen presenting the Reminiscencia emblem and menu.',
          es: 'Pantalla de título con el emblema de Reminiscencia y su menú.',
        },
        group: 'folder-extra',
        aspect: 'landscape',
      },
      {
        id: 'rem-shot-11',
        src: '/media/projects/reminiscencia/screenshots/11.webp',
        alt: {
          en: 'Reminiscencia screenshot 11: pale purple projections and silhouetted forms.',
          es: 'Captura 11 de Reminiscencia: proyecciones púrpuras tenues y formas en silueta.',
        },
        caption: {
          en: 'A washed-out memory environment layered with projected fragments.',
          es: 'Entorno de memoria desaturado y cubierto de fragmentos proyectados.',
        },
        group: 'folder-extra',
        aspect: 'landscape',
      },
      {
        id: 'rem-shot-12',
        src: '/media/projects/reminiscencia/screenshots/12.webp',
        alt: {
          en: 'Reminiscencia screenshot 12: a glitched character against a green and magenta environment.',
          es: 'Captura 12 de Reminiscencia: personaje con glitch en un entorno verde y magenta.',
        },
        caption: {
          en: 'Character look development with saturated color separation and signal breakup.',
          es: 'Diseño visual del personaje con separación de color y señal fragmentada.',
        },
        group: 'folder-extra',
        aspect: 'landscape',
      },
      {
        id: 'rem-shot-13',
        src: '/media/projects/reminiscencia/screenshots/13.webp',
        alt: {
          en: 'Reminiscencia screenshot 13: a stepped light structure rendered with CRT scanlines.',
          es: 'Captura 13 de Reminiscencia: estructura escalonada de luz con líneas CRT.',
        },
        caption: {
          en: 'Geometric light planes dissolve into scanlines and halftone texture.',
          es: 'Planos geométricos de luz se disuelven en líneas de barrido y textura halftone.',
        },
        group: 'folder-extra',
        aspect: 'landscape',
      },
      {
        id: 'rem-shot-14',
        src: '/media/projects/reminiscencia/screenshots/14.webp',
        alt: {
          en: 'Reminiscencia screenshot 14: a character inside a green wireframe environment.',
          es: 'Captura 14 de Reminiscencia: personaje dentro de un entorno wireframe verde.',
        },
        caption: {
          en: 'Wireframe environment revealing the space through a digital grid.',
          es: 'Entorno wireframe que revela el espacio mediante una cuadrícula digital.',
        },
        group: 'folder-extra',
        aspect: 'landscape',
      },
      {
        id: 'rem-shot-16',
        src: '/media/projects/reminiscencia/screenshots/16.webp',
        alt: {
          en: 'Reminiscencia screenshot 16: an overexposed magenta glitch over a geometric structure.',
          es: 'Captura 16 de Reminiscencia: glitch magenta sobreexpuesto sobre una estructura geométrica.',
        },
        caption: {
          en: 'Geometric architecture overwhelmed by a magenta signal anomaly.',
          es: 'Arquitectura geométrica invadida por una anomalía de señal magenta.',
        },
        group: 'folder-extra',
        aspect: 'landscape',
      },
      {
        id: 'rem-shot-17',
        src: '/media/projects/reminiscencia/screenshots/17.webp',
        alt: {
          en: 'Reminiscencia screenshot 17: a corridor illuminated in saturated magenta.',
          es: 'Captura 17 de Reminiscencia: corredor iluminado en magenta saturado.',
        },
        caption: {
          en: 'Magenta corridor emphasizing depth, motion, and chromatic separation.',
          es: 'Corredor magenta que enfatiza profundidad, movimiento y separación cromática.',
        },
        group: 'folder-extra',
        aspect: 'landscape',
      },
      {
        id: 'rem-shot-18',
        src: '/media/projects/reminiscencia/screenshots/18.webp',
        alt: {
          en: 'Reminiscencia screenshot 18: a floating orb emerging from VHS tracking noise.',
          es: 'Captura 18 de Reminiscencia: orbe flotante que emerge del ruido y tracking VHS.',
        },
        caption: {
          en: 'A memory orb emerges through analog noise and horizontal tape distortion.',
          es: 'Un orbe de memoria emerge entre ruido analógico y distorsión horizontal de cinta.',
        },
        group: 'folder-extra',
        aspect: 'landscape',
      },
      {
        id: 'rem-shot-19',
        src: '/media/projects/reminiscencia/screenshots/19.webp',
        alt: {
          en: 'Reminiscencia screenshot 19: a combat character in monochrome terrain with a bright kinetic trail.',
          es: 'Captura 19 de Reminiscencia: personaje en combate sobre terreno monocromático con una estela cinética luminosa.',
        },
        caption: {
          en: 'Combat prototype captured amid monochrome terrain and a bright weapon trail.',
          es: 'Prototipo de combate en terreno monocromático y con la estela luminosa del arma.',
        },
        group: 'folder-extra',
        aspect: 'landscape',
      },
    ],
    theme: {
      accentHex: '#A855F7',
      secondaryHex: '#FACC15',
      tertiaryHex: '#38BDF8',
      glowRgba: 'rgba(168, 85, 247, 0.36)',
      shaderPaletteA: [0.66, 0.33, 0.97],
      shaderPaletteB: [0.98, 0.8, 0.08],
      shaderPaletteC: [0.12, 0.28, 0.56],
      backdropTintRgb: [0.035, 0.04, 0.095],
      atmosphereIntensity: 0.84,
      particleMood: 6,
      stageFlank: -1,
      labMode: 'reminiscencia',
    },
    interactiveLab: {
      title: {
        en: 'MEMORY DISTORTION',
        es: 'MEMORY DISTORTION',
      },
      subtitle: {
        en: 'Real-Time GLSL Tracking Jitter, Chromatic Echo & Halftone Field',
        es: 'Inestabilidad VHS, Eco Cromático y Campo Halftone GLSL en Tiempo Real',
      },
      instructions: {
        en: 'Move across the frame to project a memory-signal anomaly ring and adjust the VHS Signal slider to intensify chromatic separation and tape corruption.',
        es: 'Mueve el puntero sobre el cuadro para proyectar un anillo de anomalía de memoria y ajusta el control Señal VHS para intensificar la separación cromática.',
      },
    },
  },

  // =========================================================================
  // 03. KANE NO HIBIKI (鐘の響き) (Pages 11–14)
  // =========================================================================
  {
    order: 3,
    indexLabel: '03',
    id: 'kane-no-hibiki',
    slug: 'kane-no-hibiki',
    title: 'Kane no Hibiki',
    nativeTitle: '鐘の響き',
    studioOrContext: {
      en: 'Architectural Interactive Videomapping · Medellín, Colombia',
      es: 'Videomapping Arquitectónico Interactivo · Medellín, Colombia',
    },
    pdfPages: 'Pages 11–14',
    projectType: {
      en: 'Interactive Videomapping',
      es: 'Videomapping Interactivo',
    },
    technologies: {
      en: 'Ultrasound Sensing (Distance Tracking), Serial / OSC Data Protocol & Real-time Reactive Visuals',
      es: 'Sensado Ultrasónico (Rastreo de Distancia), Protocolo Serial / OSC y Visuales Reactivos en Tiempo Real',
    },
    software: [
      'touchdesigner',
      'resolume',
      'arduino',
      'procreate',
      'aftereffects',
      'photoshop',
      'audition',
    ],
    awardRefs: ['kane-lumynex-2026'],
    coverImage: '/media/projects/kane-no-hibiki/portada.webp',
    coverAlt: {
      en: 'Kane no Hibiki official vertical projection mapping poster',
      es: 'Póster oficial vertical del videomapping Kane no Hibiki',
    },
    titleLogos: {
      primary: '/media/projects/kane-no-hibiki/titulo.webp',
      secondary: '/media/projects/kane-no-hibiki/titulo-jp.webp',
    },
    primaryVideoAfterChapters: true,
    overviewParagraphs: [
      {
        en: 'Kane no Hibiki (鐘の響き) is a large-scale interactive architectural projection project that blends digital art with traditional Japanese symbolism. Installed on the exterior of a cultural library, the project translates concepts from ukiyo-e—such as the perseverance symbolized by koi fish, the longevity of cranes, and the fleeting beauty of sakura—into a dynamic audiovisual experience tailored to the building’s geometry.',
        es: 'Kane no Hibiki (鐘の響き) es un proyecto de proyección arquitectónica interactiva a gran escala que fusiona arte digital con simbolismo tradicional japonés. Instalado en la fachada exterior de una biblioteca cultural, traduce conceptos del ukiyo-e —como la perseverancia de los peces koi, la longevidad de las grullas y la belleza efímera del sakura— en una experiencia audiovisual dinámica adaptada a la geometría del edificio.',
      },
      {
        en: 'The system incorporates ultrasonic sensors to detect proximity and track foot traffic in real time. This distance data directly modifies the projection’s graphic parameters and visual layers, allowing the architecture to actively respond to passersby. The project stands out for its convergence of interactive development, physical sensor logic, and immersive art direction.',
        es: 'El sistema incorpora sensores ultrasónicos para detectar proximidad y rastrear el flujo peatonal en tiempo real. Estos datos de distancia modifican directamente los parámetros gráficos y capas visuales de la proyección, permitiendo que la arquitectura responda activamente a los transeúntes. Destaca por su convergencia entre desarrollo interactivo, lógica de sensores físicos y dirección de arte inmersiva.',
      },
    ],
    chapters: [
      {
        id: 'kane-spatial-logic',
        layout: 'textFocus',
        title: {
          en: 'SPATIAL LOGIC & INTERACTION MECHANICS',
          es: 'LÓGICA ESPACIAL Y MECÁNICAS DE INTERACCIÓN',
        },
        body: [
          {
            en: "Kane no Hibiki's graphic design reinterprets ukiyo-e art using animated 2D/3D assets on separate layers, calibrated directly to the library's masonry geometry and linked to live physical sensors.",
            es: 'El diseño gráfico de Kane no Hibiki reinterpreta el arte ukiyo-e mediante recursos animados 2D/3D en capas separadas, calibrados a la geometría de la biblioteca y enlazados a sensores físicos en tiempo real.',
          },
        ],
        highlights: [
          {
            title: {
              en: 'Ultrasonic Proximity Sensing',
              es: 'Sensado Ultrasónico de Proximidad',
            },
            bullets: [
              {
                en: 'Network of ultrasonic sensors measures live foot-traffic distance (0.4m – 6.0m) and streams OSC data directly into the projection engine.',
                es: 'Red de sensores ultrasónicos que mide distancia peatonal en vivo (0.4m – 6.0m) y envía datos OSC al motor de proyección.',
              },
            ],
          },
          {
            title: {
              en: 'Multi-Layer Reactive Ukiyo-e',
              es: 'Capas Ukiyo-e Reactivas en Vivo',
            },
            bullets: [
              {
                en: 'Approaching visitors dynamically modulate koi swimming velocity, sakura blossom brilliance, and background chromatic shifts.',
                es: 'La cercanía del público modula dinámicamente la fluidez de los peces koi, el brillo del sakura y los cambios cromáticos de fondo.',
              },
            ],
          },
        ],
        mediaIds: ['knh-koi', 'knh-dragon-purple'],
      },
      {
        id: 'kane-symbolism',
        title: {
          en: 'Japanese Symbolism and Visual Heritage',
          es: 'Simbolismo Japonés y Patrimonio Visual',
        },
        layout: 'collage',
        mediaIds: [
          'knh-sakura-geisha',
          'knh-golden-cranes',
          'knh-frontal-pagoda',
          'knh-sakura-crane-angle',
        ],
      },
    ],
    videos: [
      {
        id: 'kane-video-main',
        src: '/media/projects/kane-no-hibiki/video-main.mp4',
        poster: '/media/projects/kane-no-hibiki/facade-sakura-geisha.webp',
        title: {
          en: 'Live Architectural Projection Mapping Sequence',
          es: 'Secuencia en Vivo del Videomapping Arquitectónico',
        },
        caption: {
          en: 'Multi-state projection mapping transitions across the library façade: golden cranes, ukiyo-e koi waves, and sakura blossoms.',
          es: 'Transiciones de videomapping sobre la fachada de la biblioteca: grullas doradas, olas con peces koi y flores de sakura.',
        },
        durationLabel: '00:26',
      },
    ],
    gallery: [
      {
        id: 'knh-koi',
        src: '/media/projects/kane-no-hibiki/facade-koi.webp',
        alt: {
          en: 'Koi fish and golden bamboo projection mapping across the library facade',
          es: 'Proyección de peces koi y bambú dorado sobre la fachada de la biblioteca',
        },
        caption: {
          en: 'Proximity-reactive koi layer and emerald wave cadence.',
          es: 'Capa de peces koi reactiva a proximidad y cadencia de olas esmeralda.',
        },
        pdfPageRef: 'P12',
        group: 'pdf-primary',
        aspect: 'landscape',
      },
      {
        id: 'knh-dragon-purple',
        src: '/media/projects/kane-no-hibiki/facade-dragon-purple.webp',
        alt: {
          en: 'Golden dragon amidst violet clouds and calligraphic scroll projected onto facade',
          es: 'Dragón dorado entre nubes violetas y pergamino caligráfico proyectado en la fachada',
        },
        caption: {
          en: 'High-contrast violet clouds and golden dragon layer.',
          es: 'Nubes violetas de alto contraste y capa del dragón dorado.',
        },
        pdfPageRef: 'P12',
        group: 'pdf-primary',
        aspect: 'landscape',
      },
      {
        id: 'knh-golden-cranes',
        src: '/media/projects/kane-no-hibiki/facade-golden-cranes.webp',
        alt: {
          en: 'Gold-leaf tsuru cranes, pagoda, and kanji calligraphy on brick facade',
          es: 'Grullas tsuru en hoja de oro, pagoda y caligrafía kanji sobre la fachada',
        },
        caption: {
          en: 'Tsuru crane longevity study & calligraphic emblem.',
          es: 'Estudio de longevidad de grullas tsuru y emblema caligráfico.',
        },
        pdfPageRef: 'P13',
        group: 'pdf-grid',
        aspect: 'landscape',
      },
      {
        id: 'knh-frontal-pagoda',
        src: '/media/projects/kane-no-hibiki/facade-frontal-pagoda.webp',
        alt: {
          en: 'Frontal view of golden pagoda, red sun, and flying cranes on the library building',
          es: 'Vista frontal de pagoda dorada, sol rojo y grullas en vuelo sobre el edificio',
        },
        caption: {
          en: 'Symmetrical frontal architectural alignment.',
          es: 'Alineación arquitectónica frontal simétrica.',
        },
        pdfPageRef: 'P13',
        group: 'pdf-grid',
        aspect: 'portrait',
      },
      {
        id: 'knh-sakura-crane-angle',
        src: '/media/projects/kane-no-hibiki/facade-sakura-crane-angle.webp',
        alt: {
          en: 'Oblique architectural view of sakura blossoms and crane over ocean waves',
          es: 'Vista arquitectónica oblicua de flores de sakura y grulla sobre olas',
        },
        caption: {
          en: 'Brick-mapped sakura & ukiyo-e wave texture.',
          es: 'Textura de sakura y olas ukiyo-e mapeada sobre ladrillo.',
        },
        pdfPageRef: 'P13',
        group: 'pdf-grid',
        aspect: 'portrait',
      },
      {
        id: 'knh-sakura-geisha',
        src: '/media/projects/kane-no-hibiki/facade-sakura-geisha.webp',
        alt: {
          en: 'Full wide-angle sakura, pagoda, crane, and geisha projection wrapping the corner of the library',
          es: 'Gran angular de proyección de sakura, pagoda, grulla y geisha envolviendo la esquina de la biblioteca',
        },
        caption: {
          en: 'Dual-wall corner projection wrap.',
          es: 'Envolvente dual en esquina arquitectónica.',
        },
        pdfPageRef: 'P14',
        group: 'pdf-primary',
        aspect: 'landscape',
      },
      {
        id: 'knh-archive-monument',
        src: '/media/projects/kane-no-hibiki/archive-monument.jpg',
        alt: {
          en: 'Monochrome editorial plate of the Kane no Hibiki corner facade projection with architectural reflection',
          es: 'Lámina editorial monocromática de la proyección esquinera Kane no Hibiki con reflejo arquitectónico',
        },
        caption: {
          en: 'Project Archive 01/03 — Public architecture reimagined as a monument to light and cultural resonance.',
          es: 'Archivo 01/03 — Arquitectura pública reimaginada como monumento efímero de luz y resonancia cultural.',
        },
        pdfPageRef: 'ARC 01',
        group: 'folder-extra',
        aspect: 'portrait',
      },
      {
        id: 'knh-archive-sensors',
        src: '/media/projects/kane-no-hibiki/archive-sensors.jpg',
        alt: {
          en: 'Sunset twilight plate of the full pagoda, red sun, cranes, and ultrasonic sensor note',
          es: 'Lámina al atardecer de la pagoda, sol rojo, grullas y nota sobre el sistema de sensores ultrasónicos',
        },
        caption: {
          en: 'Project Archive 02/03 — Real-time ultrasonic proximity sensing and reactive projection layers.',
          es: 'Archivo 02/03 — Sensado ultrasónico en tiempo real y capas visuales reactivas a la proximidad.',
        },
        pdfPageRef: 'ARC 02',
        group: 'folder-extra',
        aspect: 'portrait',
      },
      {
        id: 'knh-archive-engineering',
        src: '/media/projects/kane-no-hibiki/archive-engineering.jpg',
        alt: {
          en: 'Monochrome technical contact sheet of calibration grids, projection racks, trussing, and control desks',
          es: 'Hoja de contacto técnica monocromática con grillas de calibración, racks, torres de proyección y consolas',
        },
        caption: {
          en: 'Project Archive 03/03 — Multi-projector engineering, calibration grids, and international production setup.',
          es: 'Archivo 03/03 — Ingeniería multiproyector, grillas de calibración y montaje técnico de producción.',
        },
        pdfPageRef: 'ARC 03',
        group: 'folder-extra',
        aspect: 'portrait',
      },
    ],
    theme: {
      accentHex: '#FB7185',
      secondaryHex: '#FBBF24',
      tertiaryHex: '#38BDF8',
      glowRgba: 'rgba(251, 113, 133, 0.34)',
      shaderPaletteA: [0.98, 0.44, 0.52],
      shaderPaletteB: [0.98, 0.75, 0.14],
      shaderPaletteC: [0.09, 0.14, 0.28],
      backdropTintRgb: [0.09, 0.025, 0.055],
      atmosphereIntensity: 0.84,
      particleMood: 2,
      stageFlank: -1,
      labMode: 'kane',
    },
    interactiveLab: {
      title: {
        en: 'ULTRASONIC PROXIMITY & OSC FAÇADE SIMULATOR',
        es: 'SIMULADOR ULTRASÓNICO DE PROXIMIDAD Y OSC EN FACHADA',
      },
      subtitle: {
        en: '',
        es: '',
      },
      instructions: {
        en: 'Move the pointer horizontally across the façade to simulate visitor proximity and modulate wave frequency, blossom brilliance, and palette shift.',
        es: 'Mueve el puntero horizontalmente sobre la fachada para simular la cercanía del público y modular la frecuencia de las olas, el brillo de las flores y la paleta.',
      },
    },
  },

  // =========================================================================
  // 04. SOGNO (Pages 15–20)
  // =========================================================================
  {
    order: 4,
    indexLabel: '04',
    id: 'sogno',
    slug: 'sogno',
    title: 'SOGNO',
    studioOrContext: {
      en: 'Sogno / Sogno 2 · 2x Award Winner 2025',
      es: 'Sogno / Sogno 2 · Doble Ganador 2025',
    },
    pdfPages: 'Pages 15–20',
    projectType: {
      en: 'AR Mobile Experience & Spatial Gameplay / Narrative',
      es: 'Experiencia Móvil AR y Gameplay / Narrativa Espacial',
    },
    technologies: {
      en: 'Augmented Reality | Image & Model Targets | LiDAR',
      es: 'Realidad Aumentada | Image & Model Targets | LiDAR',
    },
    software: [
      'unity',
      'blender',
      'procreate',
      'photoshop',
      'audition',
      'aftereffects',
      'polycam',
    ],
    awardRefs: ['sogno2-2025', 'sogno-2025'],
    coverImage: '/media/projects/sogno/portada-alterna.webp',
    coverAlt: {
      en: 'SOGNO alternative editorial portrait illustration with smartphone bound over eyes',
      es: 'Ilustración editorial alternativa de SOGNO con teléfono adherido al rostro',
    },
    titleLogos: {
      primary: '/media/projects/sogno/titulo-1.webp',
      secondary: '/media/projects/sogno/titulo-2.webp',
    },
    overviewParagraphs: [
      {
        en: 'Redefining the relationship between matter and digital light. The Sogno saga unites two stages of innovation in Augmented Reality: 2D animation on paper and spatial projection onto physical forms digitized via LiDAR. It is a technical and aesthetic journey in which every surface—whether printed or sculpted—becomes a conduit for fantasy.',
        es: 'Redefiniendo la relación entre la materia y la luz digital. La saga Sogno une dos etapas de innovación en Realidad Aumentada: animación 2D sobre papel y proyección espacial sobre formas físicas digitalizadas mediante LiDAR. Es un viaje técnico y estético donde cada superficie —impresa o esculpida— se convierte en un conducto para la fantasía.',
      },
      {
        en: 'From flat illustration to tangible relief: an interactive ecosystem where words come to life on the page and sculptures transform into real-time play environments.',
        es: 'De la ilustración plana al relieve tangible: un ecosistema interactivo donde las palabras cobran vida en la página y las esculturas se transforman en entornos jugables en tiempo real.',
      },
    ],
    chapters: [
      {
        id: 'sogno-bridging',
        layout: 'featurePair',
        title: {
          en: 'BRIDGING ANALOG & DIGITAL INTERACTION',
          es: 'PUENTE ENTRE INTERACCIÓN ANALÓGICA Y DIGITAL',
        },
        body: [
          {
            en: "Sogno connects the printed object with the digital environment through a dual-interaction architecture where editorial illustrations become live interactive portals.",
            es: 'Sogno conecta el objeto impreso con el entorno digital mediante una arquitectura de doble interacción donde cada ilustración editorial se convierte en un portal vivo.',
          },
        ],
        highlights: [
          {
            title: {
              en: 'Real-Time Image Tracking (SOGNO I)',
              es: 'Rastreo de Imagen en Tiempo Real (SOGNO I)',
            },
            bullets: [
              {
                en: 'Printed book pages act as optical markers triggering 3D animations, spatial audio, and touch layers without interrupting reading flow.',
                es: 'Las páginas impresas actúan como marcadores ópticos que disparan animaciones 3D, audio espacial y capas táctiles sin interrumpir la lectura.',
              },
            ],
          },
          {
            title: {
              en: 'LiDAR Physical Digitization (SOGNO II)',
              es: 'Digitalización Física LiDAR (SOGNO II)',
            },
            bullets: [
              {
                en: 'Handcrafted cardboard maquettes scanned via Polycam LiDAR transform into playable 360° Augmented Reality stages.',
                es: 'Maquetas artesanales escaneadas con Polycam LiDAR se transforman en escenarios jugables de Realidad Aumentada en 360°.',
              },
            ],
          },
        ],
        mediaIds: ['sog-ui-collage', 'sog-ui-sketches', 'sog-ar-room-park'],
      },
      {
        id: 'sogno-page-to-life',
        layout: 'videoFocus',
        title: {
          en: 'THE ART OF BRINGING THE PAGE TO LIFE',
          es: 'EL ARTE DE DAR VIDA A LA PÁGINA',
        },
        videoId: 'sogno-cinematic',
      },
      {
        id: 'sogno-matte-to-stage',
        title: {
          en: 'FROM PHYSICAL MAQUETTE TO DIGITAL STAGE',
          es: 'DE LA MAQUETA FÍSICA AL ESCENARIO DIGITAL',
        },
        highlights: [
          {
            title: {
              en: '360° Space Exploration',
              es: 'Exploración Espacial 360°',
            },
            bullets: [
              {
                en: 'The model becomes the game level; the user must move around and inspect the physical object to uncover secrets.',
                es: 'La maqueta se convierte en el nivel del juego; el usuario debe desplazarse e inspeccionar el objeto físico para descubrir secretos.',
              },
            ],
          },
          {
            title: {
              en: 'Surface-Integrated Mini-games',
              es: 'Minijuegos Integrados en Superficie',
            },
            bullets: [
              {
                en: "Touch-based mechanics and direct interactivity calibrated to respond to the sculpture's physical forms.",
                es: 'Mecánicas táctiles e interactividad directa calibradas para responder a las formas físicas de la escultura.',
              },
            ],
          },
          {
            title: {
              en: 'Tangible, Intuitive Interface',
              es: 'Interfaz Tangible e Intuitiva',
            },
            bullets: [
              {
                en: "Minimizing virtual buttons by using the model's structure itself as the primary navigation interface.",
                es: 'Minimizando los botones virtuales al usar la propia estructura del modelo como interfaz principal de navegación.',
              },
            ],
          },
        ],
        mediaIds: ['sog-ar-paint-canvas', 'sog-ar-room-surface', 'sog-ar-menu-sogno2'],
        videoId: 'sogno-gameplay',
      },
    ],
    videos: [
      {
        id: 'sogno-cinematic',
        src: '/media/projects/sogno/video-cinematic.mp4',
        poster: '/media/projects/sogno/portada-sogno2.webp',
        title: {
          en: 'AR Book Awakening Cinematic',
          es: 'Cinemática de Despertar AR del Libro',
        },
        caption: {
          en: 'Real-time glowing spatial projection activated from physical printed art.',
          es: 'Proyección espacial luminosa en tiempo real activada desde arte impreso.',
        },
        durationLabel: '00:24',
      },
      {
        id: 'sogno-gameplay',
        src: '/media/projects/sogno/video-gameplay.mp4',
        poster: '/media/projects/sogno/ar-room-surface.webp',
        aspect: 'ultrawide',
        aspectRatio: '63 / 26',
        title: {
          en: 'Sogno 2 — LiDAR Surface AR Gameplay Split',
          es: 'Sogno 2 — Gameplay AR sobre Superficie LiDAR',
        },
        caption: {
          en: 'Multi-screen showcase of interactive canvas painting, sticker customization, and 360° AR diorama.',
          es: 'Muestra multipantalla de pintura interactiva en lienzo, stickers y diorama AR 360°.',
        },
        durationLabel: '00:08',
      },
    ],
    gallery: [
      {
        id: 'sog-ar-room-park',
        src: '/media/projects/sogno/ar-room-park.webp',
        alt: {
          en: 'Glowing 3D bedroom diorama projected into outdoor environment via AR',
          es: 'Diorama 3D luminoso de habitación proyectado en exterior mediante AR',
        },
        caption: {
          en: 'Outdoor spatial anchor & holographic memory room.',
          es: 'Anclaje espacial exterior y habitación holográfica.',
        },
        pdfPageRef: 'P16',
        group: 'pdf-primary',
        aspect: 'portrait',
      },
      {
        id: 'sog-ui-collage',
        src: '/media/projects/sogno/ui-collage.webp',
        alt: {
          en: 'Sogno mobile UI collage with ripped paper, headphones, sketchbook, and AR room',
          es: 'Collage de interfaz móvil Sogno con papel rasgado, audífonos, libreta y habitación AR',
        },
        caption: {
          en: 'Tactile mobile UI & analog-scrapbook visual system.',
          es: 'UI móvil táctil y sistema visual de cuaderno analógico.',
        },
        pdfPageRef: 'P17',
        group: 'pdf-primary',
        aspect: 'landscape',
      },
      {
        id: 'sog-ui-sketches',
        src: '/media/projects/sogno/ui-sketches.webp',
        alt: {
          en: 'Three smartphone screens presenting monochrome sketchbook frames and concept art',
          es: 'Tres pantallas móviles con bocetos monocromáticos y arte conceptual',
        },
        caption: {
          en: 'In-app "Bocetos" archive & narrative stills.',
          es: 'Archivo in-app "Bocetos" y fotogramas narrativos.',
        },
        pdfPageRef: 'P18',
        group: 'pdf-primary',
        aspect: 'landscape',
      },
      {
        id: 'sog-ar-paint-canvas',
        src: '/media/projects/sogno/ar-paint-canvas.webp',
        alt: {
          en: 'AR diorama surface prompt "Toca el lienzo para pintar" with character card',
          es: 'Diorama AR con indicación "Toca el lienzo para pintar" y tarjeta de personaje',
        },
        caption: {
          en: 'Surface-integrated canvas painting mini-game.',
          es: 'Minijuego de pintura integrado sobre la superficie.',
        },
        pdfPageRef: 'P20',
        group: 'pdf-grid',
        aspect: 'landscape',
      },
      {
        id: 'sog-ar-room-surface',
        src: '/media/projects/sogno/ar-room-surface.webp',
        alt: {
          en: 'LiDAR-mapped physical miniature bedroom with AR glowing orb interaction',
          es: 'Maqueta física mapeada por LiDAR con interacción de orbe luminoso AR',
        },
        caption: {
          en: 'LiDAR model target registration onto sculpted room.',
          es: 'Registro de model target LiDAR sobre escultura física.',
        },
        pdfPageRef: 'P20',
        group: 'pdf-grid',
        aspect: 'landscape',
      },
      {
        id: 'sog-ar-menu-sogno2',
        src: '/media/projects/sogno/ar-menu-sogno2.webp',
        alt: {
          en: 'Sogno 2 start menu UI with Iniciar, Anteriormente, and Instrucciones',
          es: 'Menú de inicio de Sogno 2 con Iniciar, Anteriormente e Instrucciones',
        },
        caption: {
          en: 'Sogno 2 main launcher interface.',
          es: 'Interfaz principal de lanzamiento de Sogno 2.',
        },
        pdfPageRef: 'P20',
        group: 'pdf-grid',
        aspect: 'landscape',
      },
      {
        id: 'sog-portada-sogno2',
        src: '/media/projects/sogno/portada-sogno2.webp',
        alt: {
          en: 'Sogno 2 illustrated purple and neon yellow cover poster',
          es: 'Portada ilustrada de Sogno 2 en tonos púrpura y amarillo neón',
        },
        caption: {
          en: 'Folder Archive — Sogno 2 official illustrated key art.',
          es: 'Archivo de carpeta — Arte clave oficial ilustrado de Sogno 2.',
        },
        group: 'folder-extra',
        aspect: 'portrait',
      },
    ],
    theme: {
      accentHex: '#A855F7',
      secondaryHex: '#22D3EE',
      tertiaryHex: '#FACC15',
      glowRgba: 'rgba(168, 85, 247, 0.36)',
      shaderPaletteA: [0.66, 0.33, 0.97],
      shaderPaletteB: [0.13, 0.83, 0.93],
      shaderPaletteC: [0.98, 0.8, 0.08],
      backdropTintRgb: [0.045, 0.025, 0.1],
      atmosphereIntensity: 0.84,
      particleMood: 3,
      stageFlank: 1,
      labMode: 'sogno',
    },
    interactiveLab: {
      title: {
        en: 'LIDAR SPATIAL MESH & AR TRACKING LENS',
        es: 'ESCANEO ESPACIAL LIDAR Y LENTE AR',
      },
      subtitle: {
        en: '',
        es: '',
      },
      instructions: {
        en: 'Move or drag the scanner across the model to reveal its LiDAR mesh. Click or tap to send an expanding depth pulse.',
        es: 'Mueve o arrastra el escáner sobre la maqueta para revelar su malla LiDAR. Haz clic o toca para emitir un pulso de profundidad expansivo.',
      },
    },
  },

  // =========================================================================
  // 05. NOTAS Y COLORES (Pages 21–25)
  // =========================================================================
  {
    order: 5,
    indexLabel: '05',
    id: 'notas-y-colores',
    slug: 'notas-y-colores',
    title: 'Notas y Colores',
    nativeTitle: 'Un viaje por la Música',
    pdfPages: 'Pages 21–25',
    projectType: {
      en: 'Rhythm Game',
      es: 'Juego de Ritmo',
    },
    technologies: {
      en: 'Rhythm & Dynamic Audio Tech',
      es: 'Tecnología Rítmica y Audio Dinámico',
    },
    software: ['unity', 'maya', 'procreate', 'photoshop', 'audition'],
    coverImage: '/media/projects/notas-y-colores/portada.webp',
    coverAlt: {
      en: 'Notas & Colores: Un viaje por la Música official cover art',
      es: 'Portada oficial de Notas & Colores: Un viaje por la Música',
    },
    titleLogos: {
      primary: '/media/projects/notas-y-colores/titulo.webp',
    },
    overviewParagraphs: [
      {
        en: 'Notas y Colores is a rhythm and precision game for PC that evolves classic mechanics by integrating them with real-time audio processing technologies. Designed for highly responsive keyboard and controller input, the project links musical precision with an art style rooted in synesthesia and chromatic reactivity.',
        es: 'Notas y Colores es un videojuego de ritmo y precisión para PC que evoluciona las mecánicas clásicas al integrarlas con tecnologías de procesamiento de audio en tiempo real. Diseñado para una respuesta inmediata con teclado y control, el proyecto vincula la precisión musical con un estilo visual arraigado en la sinestesia y la reactividad cromática.',
      },
    ],
    chapters: [
      {
        id: 'notas-audio-systems',
        layout: 'imageFocus',
        title: {
          en: 'AUDIO SYSTEMS & RHYTHM MECHANICS',
          es: 'SISTEMAS DE AUDIO Y MECÁNICAS RÍTMICAS',
        },
        highlights: [
          {
            title: {
              en: 'Dynamic Audio & MIDI Processing',
              es: 'Audio Dinámico y Procesamiento MIDI',
            },
            bullets: [
              {
                en: 'Integration of MIDI files and frequency analysis to generate automatic charting and perfect note-by-note synchronization.',
                es: 'Integración de archivos MIDI y análisis de frecuencia para generar mapeo automático (charting) y sincronización perfecta nota por nota.',
              },
            ],
          },
          {
            title: {
              en: 'Synesthetic Visual Response',
              es: 'Respuesta Visual Sinestésica',
            },
            bullets: [
              {
                en: "Audio-reactive environments and shaders that shift color palettes and pulse in sync with the music's pitch, intensity, and tempo.",
                es: 'Entornos y shaders audiorreactivos que cambian de paleta cromática y pulsan en sincronía con el tono, intensidad y tempo de la música.',
              },
            ],
          },
          {
            title: {
              en: 'High-Precision Controls',
              es: 'Controles de Alta Precisión',
            },
            bullets: [
              {
                en: 'PC-calibrated mapping for keyboard & mouse and gamepads, designed with strict timing windows (judgement windows) for competitive play.',
                es: 'Mapeo calibrado en PC para teclado, ratón y gamepads, diseñado con ventanas de tiempo estrictas (judgement windows) para juego competitivo.',
              },
            ],
          },
        ],
        mediaIds: ['not-lane-runner', 'not-lane-topdown', 'not-town-sunset'],
      },
      {
        id: 'notas-color-visuals',
        layout: 'videoFocus',
        title: {
          en: 'COLOR, RHYTHM, AND VISUALS',
          es: 'COLOR, RITMO Y VISUALES',
        },
        body: [
          {
            en: "Four-color lanes turn each note into motion, synchronized with the rhythm of the music.",
            es: 'Los cuatro carriles de color transforman cada nota en movimiento, sincronizado con el ritmo de la música.',
          },
        ],
        videoId: 'notas-gameplay',
      },
    ],
    videos: [
      {
        id: 'notas-gameplay',
        src: '/media/projects/notas-y-colores/video-gameplay.mp4',
        poster: '/media/projects/notas-y-colores/gallery-hud-1425.webp',
        title: {
          en: 'PC Gameplay Capture — Combo & Judgement Windows',
          es: 'Captura de Gameplay en PC — Combos y Ventanas de Precisión',
        },
        caption: {
          en: 'Live 4-lane rainbow track gameplay with score counter and "Perfecto" timing judgement.',
          es: 'Gameplay en vivo de 4 carriles arcoíris con contador y juicio de precisión "Perfecto".',
        },
        durationLabel: '00:09',
      },
    ],
    gallery: [
      {
        id: 'not-lane-runner',
        src: '/media/projects/notas-y-colores/lane-runner.webp',
        alt: {
          en: 'Character running along four glowing neon lanes through a musical town',
          es: 'Personaje corriendo por cuatro carriles neón en una ciudad musical',
        },
        caption: {
          en: 'Main 4-lane synesthetic perspective.',
          es: 'Perspectiva principal de 4 carriles sinestésicos.',
        },
        pdfPageRef: 'P24',
        group: 'pdf-primary',
        aspect: 'landscape',
      },
      {
        id: 'not-lane-topdown',
        src: '/media/projects/notas-y-colores/lane-topdown.webp',
        alt: {
          en: 'Top-down orthographic shot of rainbow rhythm track and stylized town roofs',
          es: 'Vista cenital ortográfica de la pista arcoíris y tejados estilizados',
        },
        caption: {
          en: 'Top-down lane readability & colour zoning.',
          es: 'Legibilidad cenital de carriles y zonificación cromática.',
        },
        pdfPageRef: 'P22',
        group: 'pdf-primary',
        aspect: 'landscape',
      },
      {
        id: 'not-town-sunset',
        src: '/media/projects/notas-y-colores/town-sunset.webp',
        alt: {
          en: 'Low horizon sunset glow framing the musical avenue and giant instruments',
          es: 'Resplandor de atardecer enmarcando la avenida musical e instrumentos gigantes',
        },
        caption: {
          en: 'Sunset bloom & giant instrument silhouettes.',
          es: 'Bloom de atardecer y siluetas de instrumentos gigantes.',
        },
        pdfPageRef: 'P22',
        group: 'pdf-primary',
        aspect: 'landscape',
      },
      {
        id: 'not-accordion',
        src: '/media/projects/notas-y-colores/gallery-accordion.webp',
        alt: {
          en: 'Giant colorful accordion sculpture beside the rhythm street',
          es: 'Acordeón gigante colorido junto a la calle rítmica',
        },
        caption: {
          en: 'Monumental accordion environmental prop.',
          es: 'Acordeón monumental integrado al escenario.',
        },
        pdfPageRef: 'P25',
        group: 'pdf-grid',
        aspect: 'panoramic',
      },
      {
        id: 'not-aerial',
        src: '/media/projects/notas-y-colores/gallery-aerial.webp',
        alt: {
          en: 'High-angle diagonal view across the neon rainbow rhythm lanes',
          es: 'Vista aérea diagonal sobre los carriles rítmicos neón',
        },
        caption: {
          en: 'Overhead level layout & visual pacing.',
          es: 'Distribución superior del nivel y ritmo visual.',
        },
        pdfPageRef: 'P25',
        group: 'pdf-grid',
        aspect: 'panoramic',
      },
      {
        id: 'not-bear-cafe',
        src: '/media/projects/notas-y-colores/gallery-bear-cafe.webp',
        alt: {
          en: 'Giant teddy bear sitting beside a stylized cafe on the street corner',
          es: 'Oso de peluche gigante sentado junto a una cafetería estilizada',
        },
        caption: {
          en: 'Cozy town corner landmark & ambient lighting.',
          es: 'Esquina urbana y dirección de iluminación ambiental.',
        },
        pdfPageRef: 'P25',
        group: 'pdf-grid',
        aspect: 'panoramic',
      },
      {
        id: 'not-feet-notes',
        src: '/media/projects/notas-y-colores/gallery-feet-notes.webp',
        alt: {
          en: 'Close-up of character sneakers stepping onto blue rhythmic note pads',
          es: 'Primer plano de zapatillas pisando plataformas azules de notas rítmicas',
        },
        caption: {
          en: 'Footwork contact & judgement trigger pads.',
          es: 'Contacto de pasos y activadores de precisión.',
        },
        pdfPageRef: 'P25',
        group: 'pdf-grid',
        aspect: 'panoramic',
      },
      {
        id: 'not-coffee-cup',
        src: '/media/projects/notas-y-colores/gallery-coffee-cup.webp',
        alt: {
          en: 'Giant coffee cup rooftop prop overlooking the vibrant rhythm track',
          es: 'Taza de café gigante sobre azotea mirando hacia la pista rítmica',
        },
        caption: {
          en: 'Rooftop cafe landmark & warm/cool lighting contrast.',
          es: 'Azotea temática y contraste cálido/frío.',
        },
        pdfPageRef: 'P25',
        group: 'pdf-grid',
        aspect: 'panoramic',
      },
      {
        id: 'not-hud-1425',
        src: '/media/projects/notas-y-colores/gallery-hud-1425.webp',
        alt: {
          en: 'In-game HUD showing 1425 pts, Combo 24 x2, and Perfecto judgement',
          es: 'Interfaz de juego mostrando 1425 pts, Combo 24 x2 y calificación Perfecto',
        },
        caption: {
          en: 'Folder Archive — Active HUD telemetry (Combo 24 x2 · Perfecto).',
          es: 'Archivo de carpeta — Telemetría HUD en partida (Combo 24 x2 · Perfecto).',
        },
        group: 'folder-extra',
        aspect: 'landscape',
      },
      {
        id: 'not-icecream',
        src: '/media/projects/notas-y-colores/gallery-icecream.webp',
        alt: {
          en: 'Stylized giant pink ice cream cone monument under pastel clouds',
          es: 'Monumento estilizado de cono de helado rosado bajo nubes pastel',
        },
        caption: {
          en: 'Folder Archive — 3D environmental landmark asset.',
          es: 'Archivo de carpeta — Recurso 3D de hito ambiental.',
        },
        group: 'folder-extra',
        aspect: 'landscape',
      },
    ],
    theme: {
      accentHex: '#EC4899',
      secondaryHex: '#06B6D4',
      tertiaryHex: '#84CC16',
      glowRgba: 'rgba(236, 72, 153, 0.36)',
      shaderPaletteA: [0.93, 0.28, 0.6],
      shaderPaletteB: [0.02, 0.71, 0.83],
      shaderPaletteC: [0.52, 0.8, 0.09],
      backdropTintRgb: [0.085, 0.02, 0.075],
      atmosphereIntensity: 0.86,
      particleMood: 4,
      stageFlank: -1,
      labMode: 'notas',
    },
    interactiveLab: {
      title: {
        en: 'NOTES & COLORS',
        es: 'NOTAS Y COLORES',
      },
      subtitle: {
        en: '',
        es: '',
      },
      instructions: {
        en: '',
        es: '',
      },
    },
  },

  // =========================================================================
  // THE AMAZING DIGITAL CIRCUS 2 (Pages 26–29)
  // =========================================================================
  {
    order: 7,
    indexLabel: '07',
    id: 'the-amazing-digital-circus-2',
    slug: 'the-amazing-digital-circus-2',
    title: 'The Amazing Digital Circus 2',
    pdfPages: 'Pages 26–29',
    projectType: {
      en: 'Fan Animated Web Series — Work in Progress',
      es: 'Serie Web Animada Fan — Trabajo en Progreso',
    },
    technologies: {
      en: 'Stylized 3D Rendering, Dynamic Rigging & Digital Set Design',
      es: 'Renderizado 3D Estilizado, Rigging Dinámico y Escenografía Digital',
    },
    software: [
      'maya',
      'procreate',
      'photoshop',
      'audition',
      'aftereffects',
      'premiere',
      'substance',
    ],
    coverImage: '/media/projects/tadc2/portada.webp',
    coverAlt: {
      en: 'The Amazing Digital Circus 2 vertical poster key art',
      es: 'Póster vertical de The Amazing Digital Circus 2',
    },
    titleLogos: {
      primary: '/media/projects/tadc2/titulo.webp',
    },
    characterCutouts: [
      '/media/projects/tadc2/char-caine-left.webp',
      '/media/projects/tadc2/char-caine-right.webp',
      '/media/projects/tadc2/char-caine-glitch.webp',
    ],
    overviewParagraphs: [
      {
        en: 'A full-service independent audiovisual production and 3D animation studio. The project demonstrates the ability to take a narrative concept from storyboard to screen, encompassing environment creation, character rigging, and cinematic compositing.',
        es: 'Una producción audiovisual independiente integral y estudio de animación 3D. El proyecto demuestra la capacidad de llevar un concepto narrativo desde el storyboard hasta la pantalla, abarcando creación de entornos, rigging de personajes y composición cinematográfica.',
      },
      {
        en: 'A work-in-progress process addressing the end-to-end management of an animated miniseries, optimizing the rendering pipeline and the development of 3D performance tools that are constantly evolving.',
        es: 'Un proceso en desarrollo que aborda la gestión integral de una miniserie animada, optimizando el pipeline de renderizado y el desarrollo de herramientas de desempeño 3D en constante evolución.',
      },
    ],
    chapters: [
      {
        id: 'tadc2-scenography',
        layout: 'imageFocus',
        title: {
          en: 'DIGITAL SCENOGRAPHY AND AUDIOVISUAL LANGUAGE',
          es: 'ESCENOGRAFÍA DIGITAL Y LENGUAJE AUDIOVISUAL',
        },
        body: [
          {
            en: "Recreating the digital circus universe required a detailed analysis of its animation and design principles. The process focuses on adapting the characters' extreme expressiveness through flexible facial rigs and creating three-dimensional environments that respond to theatrical and chaotic lighting.",
            es: 'Recrear el universo del circo digital requirió un análisis detallado de sus principios de animación y diseño. El proceso se centra en adaptar la expresividad extrema de los personajes mediante rigs faciales flexibles y crear entornos tridimensionales que respondan a una iluminación teatral y caótica.',
          },
        ],
        highlights: [
          {
            title: {
              en: '3D Rigging and Performance',
              es: 'Rigging 3D y Actuación',
            },
            bullets: [
              {
                en: 'Construction of advanced rigging systems featuring custom facial and body controls, specifically developed to support elastic deformations, extreme stretching (squash and stretch), and the exaggerated physicality characteristic of stylized animation.',
                es: 'Construcción de sistemas avanzados de rigging con controles faciales y corporales personalizados, desarrollados para soportar deformaciones elásticas, estiramientos extremos (squash and stretch) y la fisicalidad exagerada propia de la animación estilizada.',
              },
            ],
          },
          {
            title: {
              en: 'Shading and Texturing',
              es: 'Shading y Texturizado',
            },
            bullets: [
              {
                en: 'Creation of a lighting and materials pipeline (LookDev) focused on recreating a retro-digital aesthetic. Stylized shaders were developed to mimic the clean, slightly plastic finish of the original universe while maintaining color consistency across various lighting schemes.',
                es: 'Creación de un pipeline de iluminación y materiales (LookDev) enfocado en recrear una estética retro-digital. Se desarrollaron shaders estilizados para imitar el acabado limpio y ligeramente plástico del universo original manteniendo consistencia cromática.',
              },
            ],
          },
          {
            title: {
              en: 'Layout and Composition',
              es: 'Layout y Composición',
            },
            bullets: [
              {
                en: 'Detailed planning of audiovisual pacing through the layout of camera shots, cinematics, and expressive angles. Each frame is crafted to enhance comedic timing, visual dynamism, and the dramatic weight of the characters within the three-dimensional space.',
                es: 'Planificación detallada del ritmo audiovisual mediante el layout de cámaras, cinemáticas y ángulos expresivos. Cada cuadro está diseñado para potenciar el timing cómico, el dinamismo visual y el peso dramático en el espacio 3D.',
              },
            ],
          },
        ],
        mediaIds: ['tdc-void-hands'],
      },
    ],
    videos: [],
    gallery: [
      {
        id: 'tdc-void-hands',
        src: '/media/projects/tadc2/void-hands.webp',
        alt: {
          en: 'Cartoon gloved hands emerging from glowing pink glitch cross on checkered floor',
          es: 'Manos con guantes emergiendo de una grieta luminosa rosa sobre suelo ajedrezado',
        },
        caption: {
          en: 'Iconic void emergence look-dev frame with chromatic aberration.',
          es: 'Fotograma LookDev de emergencia en el vacío con aberración cromática.',
        },
        pdfPageRef: 'P28',
        group: 'pdf-primary',
        aspect: 'landscape',
      },
      {
        id: 'tdc-circus-hall',
        src: '/media/projects/tadc2/scene-circus-hall.webp',
        alt: {
          en: '3D interior hall of the digital circus with colorful doors and dramatic lighting',
          es: 'Salón interior 3D del circo digital con puertas coloridas e iluminación dramática',
        },
        caption: {
          en: 'Digital set design & warm theatrical lighting.',
          es: 'Diseño de set digital e iluminación teatral cálida.',
        },
        pdfPageRef: 'P29',
        group: 'pdf-grid',
        aspect: 'landscape',
      },
      {
        id: 'tdc-kaufmo',
        src: '/media/projects/tadc2/scene-kaufmo.webp',
        alt: {
          en: 'Clown character dramatic low-key spotlight render',
          es: 'Render dramático de personaje payaso bajo foco puntual',
        },
        caption: {
          en: 'Dramatic key-light & elastic hand rigging pose.',
          es: 'Luz principal dramática y pose de rigging elástico.',
        },
        pdfPageRef: 'P29',
        group: 'pdf-grid',
        aspect: 'landscape',
      },
      {
        id: 'tdc-jax-rim',
        src: '/media/projects/tadc2/scene-jax-rim.webp',
        alt: {
          en: 'Stylized purple rabbit silhouette rim-lit in magenta and neon violet',
          es: 'Silueta estilizada de conejo con luz de recorte magenta y violeta neón',
        },
        caption: {
          en: 'Silhouette rim-lighting & subsurface LookDev.',
          es: 'Luz de recorte de silueta y LookDev.',
        },
        pdfPageRef: 'P29',
        group: 'pdf-grid',
        aspect: 'landscape',
      },
      {
        id: 'tdc-caine-notebook',
        src: '/media/projects/tadc2/scene-caine-notebook.webp',
        alt: {
          en: 'Caine writing in a red notebook outdoors with sunny stylized foliage',
          es: 'Caine escribiendo en libreta roja en exterior soleado estilizado',
        },
        caption: {
          en: 'Daylight exterior compositing & character performance.',
          es: 'Composición en luz diurna y actuación de personaje.',
        },
        pdfPageRef: 'P29',
        group: 'pdf-grid',
        aspect: 'landscape',
      },
      {
        id: 'tdc-glitch-shades',
        src: '/media/projects/tadc2/scene-glitch-shades.webp',
        alt: {
          en: 'Character holding glowing pink orb with red holographic glitch visors',
          es: 'Personaje sosteniendo orbe rosa luminoso con visor glitch rojo holográfico',
        },
        caption: {
          en: 'Retro-digital HUD glitch shader effect.',
          es: 'Efecto shader glitch HUD retro-digital.',
        },
        pdfPageRef: 'P29',
        group: 'pdf-grid',
        aspect: 'landscape',
      },
      {
        id: 'tdc-caine-indoor',
        src: '/media/projects/tadc2/scene-caine-indoor.webp',
        alt: {
          en: 'Warm orange interior close-up of Caine expression rig',
          es: 'Primer plano cálido en interior del rig expresivo de Caine',
        },
        caption: {
          en: 'Facial rig squash-and-stretch calibration.',
          es: 'Calibración squash-and-stretch del rig facial.',
        },
        pdfPageRef: 'P29',
        group: 'pdf-grid',
        aspect: 'landscape',
      },
      {
        id: 'tdc-pomni',
        src: '/media/projects/tadc2/scene-pomni.webp',
        alt: {
          en: 'Dramatic dark close-up of Pomni eyes reflecting circus pinwheels',
          es: 'Primer plano dramático oscuro de los ojos de Pomni',
        },
        caption: {
          en: 'Expressive eye shader & dramatic close-up framing.',
          es: 'Shader expresivo de ojos y encuadre dramático.',
        },
        pdfPageRef: 'P29',
        group: 'pdf-grid',
        aspect: 'landscape',
      },
      {
        id: 'tdc-wireframe-void',
        src: '/media/projects/tadc2/scene-wireframe-void.webp',
        alt: {
          en: 'Glowing cyan and red character silhouettes inside a wireframe grid void',
          es: 'Siluetas luminosas cian y roja dentro de un vacío de grilla wireframe',
        },
        caption: {
          en: 'Wireframe spatial void & emissive silhouette pass.',
          es: 'Vacío espacial wireframe y pase emisivo.',
        },
        pdfPageRef: 'P29',
        group: 'pdf-grid',
        aspect: 'landscape',
      },
      {
        id: 'tdc-caine-backlit',
        src: '/media/projects/tadc2/scene-caine-backlit.webp',
        alt: {
          en: 'Multi-armed Caine backlit by intense electric blue stage lights',
          es: 'Caine multibrazo con contraluz azul eléctrico intenso de escenario',
        },
        caption: {
          en: 'Theatrical bloom & multi-limb rig test.',
          es: 'Bloom teatral y prueba de rig multimiembro.',
        },
        pdfPageRef: 'P29',
        group: 'pdf-grid',
        aspect: 'landscape',
      },
      {
        id: 'tdc-caine-stage',
        src: '/media/projects/tadc2/scene-caine-stage.webp',
        alt: {
          en: 'Caine with blue digital glitch display inside mouth on checkered circus floor',
          es: 'Caine con pantalla digital azul glitch sobre suelo ajedrezado de circo',
        },
        caption: {
          en: 'Folder Archive — Checkered stage & emissive glitch shader look-dev.',
          es: 'Archivo de carpeta — Escenario ajedrezado y LookDev de shader glitch emisivo.',
        },
        group: 'folder-extra',
        aspect: 'square',
      },
      {
        id: 'tdc-caine-glitch-cutout',
        src: '/media/projects/tadc2/char-caine-glitch.webp',
        alt: {
          en: 'Transparent Caine 3D character render with blue error screen mouth',
          es: 'Render 3D transparente de Caine con pantalla de error azul',
        },
        caption: {
          en: 'Folder Archive — Isolated 3D character rig render (Glitch variant).',
          es: 'Archivo de carpeta — Render aislado del rig 3D (variante Glitch).',
        },
        group: 'folder-extra',
        aspect: 'square',
      },
      {
        id: 'tdc-caine-pose-cutout',
        src: '/media/projects/tadc2/char-caine-pose.webp',
        alt: {
          en: 'Full-body Caine 3D pose turn-around render',
          es: 'Render de cuerpo completo de Caine en pose 3D',
        },
        caption: {
          en: 'Folder Archive — Full-body rig turnaround study.',
          es: 'Archivo de carpeta — Estudio de pose de cuerpo completo del rig.',
        },
        group: 'folder-extra',
        aspect: 'portrait',
      },
    ],
    theme: {
      accentHex: '#EF4444',
      secondaryHex: '#D946EF',
      tertiaryHex: '#3B82F6',
      glowRgba: 'rgba(239, 68, 68, 0.36)',
      shaderPaletteA: [0.94, 0.27, 0.27],
      shaderPaletteB: [0.85, 0.27, 0.94],
      shaderPaletteC: [0.23, 0.51, 0.96],
      backdropTintRgb: [0.09, 0.02, 0.045],
      atmosphereIntensity: 0.85,
      particleMood: 5,
      stageFlank: 1,
      labMode: 'tadc2',
    },
    interactiveLab: {
      title: {
        en: 'RETRO-DIGITAL CRT & GLITCH LOOKDEV SHADER',
        es: 'SHADER LOOKDEV RETRO-DIGITAL CRT Y GLITCH',
      },
      subtitle: {
        en: 'Real-Time GLSL Chromatic Split, Barrel Warp & Glitch Displacement',
        es: 'Separación Cromática GLSL, Curvatura CRT y Desplazamiento Glitch en Tiempo Real',
      },
      instructions: {
        en: 'Move across the scene to bend the CRT signal; click to trigger a chromatic glitch burst.',
        es: 'Mueve el puntero por la escena para deformar la señal CRT; haz clic para activar un pulso de glitch cromático.',
      },
    },
  },

  // =========================================================================
  // VESTIGIO — ALFAR: ARQUEOLOGÍAS DEL BARRO (2026)
  // =========================================================================
  {
    order: 6,
    indexLabel: '06',
    id: 'vestigio',
    slug: 'vestigio',
    title: 'Vestigio',
    nativeTitle: 'ALFAR · Arqueologías del Barro',
    studioOrContext: {
      en: 'Interactive Installation · Tecnológico de Artes Débora Arango 2026',
      es: 'Instalación Interactiva · Tecnológico de Artes Débora Arango 2026',
    },
    pdfPages: '2026 Archive',
    projectType: {
      en: 'Gesture-Controlled Interactive Installation',
      es: 'Instalación Interactiva por Gestos',
    },
    technologies: {
      en: 'Computer Vision Hand Tracking, Procedural 3D Mesh Deformation & Particle Shaders',
      es: 'Rastreo de Manos por Visión Artificial, Deformación Procedural de Malla 3D y Shaders de Partículas',
    },
    platforms: {
      en: 'Exhibition Display / Webcam & Depth-Aware Interactive Rig',
      es: 'Pantalla de Exhibición / Sistema Interactivo con Cámara',
    },
    software: ['unity', 'python', 'mediapipe', 'blender', 'vscode'],
    coverImage: '/media/projects/vestigio/cover-alfar-poster.jpg',
    coverAlt: {
      en: 'Universidad EAFIT exhibition poster for ALFAR: Arqueologías del Barro',
      es: 'Afiche de la exposición ALFAR: Arqueologías del Barro de la Universidad EAFIT',
    },
    titleLogos: {
      primary: '/media/projects/vestigio/titulo-alfar.webp',
    },
    overviewParagraphs: [
      {
        en: 'Vestigio (ALFAR: Arqueologías del Barro) is an interactive digital art installation that reimagines ancestral ceramic craftsmanship through contactless computer-vision hand tracking and real-time procedural 3D mesh sculpting.',
        es: 'Vestigio (ALFAR: Arqueologías del Barro) es una instalación de arte digital interactivo que reimagina la alfarería ancestral mediante rastreo de manos sin contacto por visión artificial y escultura procedural de mallas 3D en tiempo real.',
      },
      {
        en: 'Using dual-hand skeletal tracking, visitors shape the silhouette, waist, rim, and engraved pre-Columbian geometric bands of a luminous virtual clay vessel simply by moving their hands in mid-air—transforming human gesture into living digital archaeology.',
        es: 'Mediante el seguimiento esquelético de ambas manos, los visitantes moldean la silueta, cintura, boca y bandas geométricas precolombinas grabadas sobre una vasija de barro virtual luminosa moviendo sus manos en el aire, transformando el gesto humano en arqueología digital viva.',
      },
    ],
    chapters: [
      {
        id: 'vestigio-gesture-sculpting',
        title: {
          en: 'CONTACTLESS HAND-TRACKED POTTERY',
          es: 'ALFARERÍA SIN CONTACTO POR RASTREO DE MANOS',
        },
        body: [
          {
            en: 'A real-time computer-vision pipeline captures 21 skeletal landmarks per hand and streams spatial aperture and height coordinates into the 3D engine. Opening or closing the hands widens or narrows the ceramic vessel profile dynamically while procedural shaders illuminate the wet clay relief.',
            es: 'Un pipeline de visión artificial en tiempo real captura 21 puntos clave por mano y transmite coordenadas de apertura y altura al motor 3D. Al abrir o cerrar las manos en el aire, el perfil de la vasija se ensancha o estrecha dinámicamente mientras shaders procedurales iluminan el relieve del barro.',
          },
        ],
        videoId: 'ves-exhibition-live',
      },
      {
        id: 'vestigio-exhibition',
        layout: 'imageFocus',
        title: {
          en: 'EXHIBITION INSTALLATION & ANCESTRAL ENGRAVING',
          es: 'INSTALACIÓN EXPOSITIVA Y GRABADO ANCESTRAL',
        },
        body: [
          {
            en: 'Exhibited live within the Memoria y Topofilia showcase at Tecnológico de Artes Débora Arango, the installation invites audiences to sculpt unique vessels adorned with luminous geometric patterns and floating clay-dust particles.',
            es: 'Exhibida en vivo dentro de la muestra Memoria y Topofilia en el Tecnológico de Artes Débora Arango, la instalación invita al público a esculpir vasijas únicas ornamentadas con patrones geométricos luminosos y partículas de polvo de barro flotantes.',
          },
        ],
        mediaIds: ['ves-vessel-hero'],
      },
      {
        id: 'vestigio-alfar-exhibition',
        title: {
          en: 'CLAY HOLDS MEMORY',
          es: 'EL BARRO GUARDA MEMORIA',
        },
        body: [
          {
            en: 'An exhibition to touch, hear, and imagine clay.',
            es: 'Una exposición para tocar, escuchar e imaginar el barro.',
          },
          {
            en: 'Within its forms lie the traces of ancient ways of inhabiting, creating, building, celebrating, and relating to the world. ALFAR, archaeologies of clay invites us to approach this material through art, research, and experimentation, discovering how ancestral knowledge can continue to spark questions and possibilities in the present.',
            es: 'En sus formas están las huellas de antiguos modos de habitar, crear, construir, celebrar y relacionarnos con el mundo. ALFAR, arqueologías del barro propone acercarse a este material desde el arte, la investigación y la experimentación, para descubrir cómo los saberes ancestrales pueden seguir activando preguntas y posibilidades en el presente.',
          },
          {
            en: 'The exhibition brings together projects exploring the relationships between clay, archaeology, heritage, technology, sound, design, and contemporary creation. Through pieces, research, replicas, reconstruction processes, and participatory experiences, the showcase invites us to look at the past not as something distant, but as a living field of knowledge and imagination.',
            es: 'La exposición reúne proyectos que exploran las relaciones entre barro, arqueología, patrimonio, tecnología, sonido, diseño y creación contemporánea. A través de piezas, investigaciones, réplicas, procesos de reconstrucción y experiencias participativas, la muestra propone mirar el pasado no como algo distante, sino como un campo vivo de conocimiento e imaginación.',
          },
        ],
        mediaIds: [
          'ves-alfar-floor',
          'ves-alfar-vr',
          'ves-alfar-mural',
          'ves-alfar-vessels',
        ],
      },
    ],
    videos: [
      {
        id: 'ves-hand-tracking',
        src: '/media/projects/vestigio/video-hand-tracking.mp4',
        poster: '/media/projects/vestigio/portada.webp',
        title: {
          en: 'Live Dual-Hand Tracking & Procedural Clay Sculpting',
          es: 'Rastreo Dual de Manos en Vivo y Modelado Procedural',
        },
        caption: {
          en: 'Split-screen capture of real-time skeletal hand tracking driving procedural 3D vessel deformation and engraved geometric bands.',
          es: 'Captura en pantalla dividida del rastreo esquelético de manos en tiempo real controlando la deformación 3D de la vasija y sus grabados geométricos.',
        },
        durationLabel: '00:42',
      },
      {
        id: 'ves-exhibition-live',
        src: '/media/projects/vestigio/video-exhibition-live.mp4',
        poster: '/media/projects/vestigio/exhibition-wall.webp',
        title: {
          en: 'Live Exhibition Demo — Memoria y Topofilia',
          es: 'Demostración en Vivo — Memoria y Topofilia',
        },
        caption: {
          en: 'Visitors sculpting virtual clay vessels in real time via contactless hand gestures during live showcase.',
          es: 'Visitantes moldeando vasijas virtuales en tiempo real mediante gestos sin contacto durante la exhibición en vivo.',
        },
        durationLabel: '00:14',
      },
      {
        id: 'ves-vessel-shader',
        src: '/media/projects/vestigio/video-vessel-shader.mp4',
        poster: '/media/projects/vestigio/portada.webp',
        title: {
          en: 'Procedural Ceramic Deformation & Particle Study',
          es: 'Estudio de Deformación Cerámica y Partículas',
        },
        caption: {
          en: 'Close-up capture of real-time clay mesh interpolation, specular glaze, and golden ember particles.',
          es: 'Captura de cerca de la interpolación en tiempo real de la malla de barro, brillo especular y partículas doradas.',
        },
        durationLabel: '00:09',
      },
      {
        id: 'ves-concept',
        src: '/media/projects/vestigio/video-concept.mp4',
        poster: '/media/projects/vestigio/exhibition-wall.webp',
        title: {
          en: 'Large-Scale Spatial Gallery Concept',
          es: 'Concepto Espacial de Galería a Gran Escala',
        },
        caption: {
          en: 'Architectural projection concept showing full-body spatial interaction with a suspended virtual clay vessel.',
          es: 'Concepto de proyección arquitectónica mostrando la interacción corporal a gran escala con la vasija virtual suspendida.',
        },
        durationLabel: '00:04',
      },
    ],
    gallery: [
      {
        id: 'ves-vessel-hero',
        src: '/media/projects/vestigio/portada.webp',
        alt: {
          en: 'Close-up render of luminous golden terracotta vessel amidst warm particle dust',
          es: 'Render en primer plano de vasija dorada de terracota luminosa entre partículas cálidas',
        },
        caption: {
          en: 'Key Visual — Golden terracotta ceramic vessel with volumetric dust motes.',
          es: 'Arte Clave — Vasija ceremonial de terracota dorada con motas de polvo volumétricas.',
        },
        group: 'pdf-primary',
        aspect: 'wide',
      },
      {
        id: 'ves-exhibition-wall',
        src: '/media/projects/vestigio/exhibition-wall.webp',
        alt: {
          en: 'Visitor standing before a large gallery projection wall sculpting a glowing clay vessel by hand',
          es: 'Visitante frente a gran muro de proyección en galería moldeando con las manos una vasija luminosa',
        },
        caption: {
          en: 'Exhibition Staging — Large-format gallery wall interaction concept.',
          es: 'Montaje Expositivo — Concepto de interacción en muro de gran formato.',
        },
        group: 'pdf-primary',
        aspect: 'wide',
      },
      {
        id: 'ves-alfar-floor',
        src: '/media/projects/vestigio/alfar-exhibition-floor.webp',
        alt: {
          en: 'Exhibition hall of ALFAR with visitors exploring interactive clay pieces and illuminated floor tiles under warm ochre walls',
          es: 'Sala de la exposición ALFAR con visitantes explorando piezas de barro interactivas y módulos iluminados en el suelo bajo muros ocre',
        },
        caption: {
          en: 'Supporting Image 01 — Interactive ceramic pieces & illuminated floor modules in ALFAR.',
          es: 'Imagen de Apoyo 01 — Piezas cerámicas interactivas y módulos en suelo de ALFAR.',
        },
        group: 'pdf-grid',
        aspect: 'landscape',
      },
      {
        id: 'ves-alfar-vr',
        src: '/media/projects/vestigio/alfar-exhibition-vr.webp',
        alt: {
          en: 'Visitor experiencing virtual reality inside ALFAR surrounded by suspended clay sculptures, wall-painted glyphs, and video projection',
          es: 'Visitante en experiencia de realidad virtual dentro de ALFAR rodeado de esculturas de barro, grafías en muro y proyección',
        },
        caption: {
          en: 'Supporting Image 02 — VR immersion & ancestral graphic motifs on ochre gallery walls.',
          es: 'Imagen de Apoyo 02 — Experiencia en realidad virtual y grafías ancestrales en muro.',
        },
        group: 'pdf-grid',
        aspect: 'landscape',
      },
      {
        id: 'ves-alfar-mural',
        src: '/media/projects/vestigio/alfar-exhibition-mural.webp',
        alt: {
          en: 'Gallery overview showing an entomological charcoal mural, listening headphones, and visitors gathered around a luminous screen',
          es: 'Vista general de sala con mural en trazo negro y ocre, audífonos de escucha y visitantes reunidos frente a pantalla',
        },
        caption: {
          en: 'Supporting Image 03 — Participatory sound station, mural illustration & exhibition dialogue.',
          es: 'Imagen de Apoyo 03 — Estación sonora con audífonos, mural gráfico y recorrido participativo.',
        },
        group: 'pdf-grid',
        aspect: 'landscape',
      },
      {
        id: 'ves-alfar-vessels',
        src: '/media/projects/vestigio/alfar-exhibition-vessels.webp',
        alt: {
          en: 'Hand-crafted ceramic vessels displayed on a wooden table before a projected geometric glyph matrix',
          es: 'Vasijas y piezas cerámicas sobre mesa de madera frente a una matriz luminosa de símbolos geométricos proyectados',
        },
        caption: {
          en: 'Supporting Image 04 — Ceramic replicas & archaeological pieces before projected geometric patterns.',
          es: 'Imagen de Apoyo 04 — Réplicas y piezas cerámicas frente a proyección de patrones geométricos.',
        },
        group: 'pdf-grid',
        aspect: 'landscape',
      },
    ],
    theme: {
      accentHex: '#F59E0B',
      secondaryHex: '#FB7185',
      tertiaryHex: '#FDE047',
      glowRgba: 'rgba(245, 158, 11, 0.36)',
      shaderPaletteA: [0.96, 0.62, 0.04],
      shaderPaletteB: [0.78, 0.25, 0.22],
      shaderPaletteC: [0.22, 0.16, 0.08],
      backdropTintRgb: [0.09, 0.045, 0.02],
      atmosphereIntensity: 0.84,
      particleMood: 7,
      stageFlank: 1,
      labMode: 'vestigio',
    },
    interactiveLab: {
      title: {
        en: 'VIRTUAL CLAY LATHE & EMBER PARTICLE FIELD',
        es: 'TORNO VIRTUAL DE BARRO Y CAMPO DE PARTÍCULAS',
      },
      subtitle: {
        en: '',
        es: '',
      },
      instructions: {
        en: 'Move your cursor across the vessel to deform the clay surface with rotational potter-wheel waves and adjust the Clay Lathe slider to modulate sculptural relief.',
        es: 'Desliza el cursor sobre la vasija para deformar la superficie del barro con ondas de torno alfarero y ajusta el control Torno / Relieve.',
      },
    },
  },
]

export const PROJECTS_DATA: ProjectData[] = [...PROJECTS_DATA_UNSORTED].sort(
  (first, second) => first.order - second.order
)
