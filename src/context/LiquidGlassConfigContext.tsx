import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'

export type LiquidGlassBendMode = 'edge' | 'radial' | 'bezel'

export type LiquidGlassPresetId =
  | 'obsidian'
  | 'crystal'
  | 'frosted'
  | 'neon'
  | 'cinema'
  | 'custom'

export interface LiquidGlassConfig {
  presetId: LiquidGlassPresetId
  bendMode: LiquidGlassBendMode
  /** Backdrop frost blur in px (0 - 24). */
  blur: number
  /** Base dark tint opacity (0 - 0.85). */
  tint: number
  /** Optical edge refraction multiplier (0 - 3). */
  refraction: number
  /** Prismatic RGB dispersion at the glass rim (0 - 1.5). */
  dispersion: number
  /** Saturation of the refracted backdrop (0.4 - 2.5). */
  saturation: number
  /** Illuminated border & rim glow intensity (0 - 1.8). */
  borderGlow: number
  /** Specular & rim light multiplier (0.3 - 2.2). */
  light: number
  /** Continuously live WebGL2 backdrop refraction while in viewport. */
  liveRefraction: boolean
}

export interface LiquidGlassPreset {
  id: Exclude<LiquidGlassPresetId, 'custom'>
  label: { en: string; es: string }
  values: Omit<LiquidGlassConfig, 'presetId'>
}

export const LIQUID_GLASS_PRESETS: LiquidGlassPreset[] = [
  {
    id: 'obsidian',
    label: { en: 'Obsidian', es: 'Obsidiana' },
    values: {
      bendMode: 'edge',
      blur: 6,
      tint: 0.42,
      refraction: 1.22,
      dispersion: 0.28,
      saturation: 1.7,
      borderGlow: 1.0,
      light: 1.25,
      liveRefraction: true,
    },
  },
  {
    id: 'crystal',
    label: { en: 'Crystal', es: 'Cristal' },
    values: {
      bendMode: 'bezel',
      blur: 2,
      tint: 0.16,
      refraction: 2.1,
      dispersion: 0.92,
      saturation: 1.9,
      borderGlow: 1.25,
      light: 1.65,
      liveRefraction: true,
    },
  },
  {
    id: 'frosted',
    label: { en: 'Frosted', es: 'Esmerilado' },
    values: {
      bendMode: 'radial',
      blur: 16,
      tint: 0.56,
      refraction: 0.95,
      dispersion: 0.16,
      saturation: 1.35,
      borderGlow: 0.85,
      light: 1.1,
      liveRefraction: true,
    },
  },
  {
    id: 'neon',
    label: { en: 'Prism', es: 'Prisma' },
    values: {
      bendMode: 'edge',
      blur: 4,
      tint: 0.3,
      refraction: 2.45,
      dispersion: 1.25,
      saturation: 2.15,
      borderGlow: 1.5,
      light: 1.9,
      liveRefraction: true,
    },
  },
  {
    id: 'cinema',
    label: { en: 'Cinema', es: 'Cine' },
    values: {
      bendMode: 'bezel',
      blur: 18,
      tint: 0.3,
      refraction: 3,
      dispersion: 1.5,
      saturation: 0.4,
      borderGlow: 1.25,
      light: 0.3,
      liveRefraction: true,
    },
  },
]

const DEFAULT_PRESET =
  LIQUID_GLASS_PRESETS.find((p) => p.id === 'cinema') ?? LIQUID_GLASS_PRESETS[0]

export const DEFAULT_LIQUID_GLASS_CONFIG: LiquidGlassConfig = {
  presetId: DEFAULT_PRESET.id,
  ...DEFAULT_PRESET.values,
}

const STORAGE_KEY = 'bma-liquid-glass-config-v2'

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min
  return Math.max(min, Math.min(max, value))
}

function sanitizeConfig(raw: unknown): LiquidGlassConfig {
  if (!raw || typeof raw !== 'object') return DEFAULT_LIQUID_GLASS_CONFIG
  const obj = raw as Partial<LiquidGlassConfig>
  const bendMode: LiquidGlassBendMode =
    obj.bendMode === 'edge' || obj.bendMode === 'radial' || obj.bendMode === 'bezel'
      ? obj.bendMode
      : DEFAULT_LIQUID_GLASS_CONFIG.bendMode
  const presetId: LiquidGlassPresetId =
    obj.presetId === 'obsidian' ||
    obj.presetId === 'crystal' ||
    obj.presetId === 'frosted' ||
    obj.presetId === 'neon' ||
    obj.presetId === 'cinema' ||
    obj.presetId === 'custom'
      ? obj.presetId
      : 'custom'

  return {
    presetId,
    bendMode,
    blur:
      typeof obj.blur === 'number'
        ? clamp(obj.blur, 0, 24)
        : DEFAULT_LIQUID_GLASS_CONFIG.blur,
    tint:
      typeof obj.tint === 'number'
        ? clamp(obj.tint, 0, 0.85)
        : DEFAULT_LIQUID_GLASS_CONFIG.tint,
    refraction:
      typeof obj.refraction === 'number'
        ? clamp(obj.refraction, 0, 3)
        : DEFAULT_LIQUID_GLASS_CONFIG.refraction,
    dispersion:
      typeof obj.dispersion === 'number'
        ? clamp(obj.dispersion, 0, 1.5)
        : DEFAULT_LIQUID_GLASS_CONFIG.dispersion,
    saturation:
      typeof obj.saturation === 'number'
        ? clamp(obj.saturation, 0.4, 2.5)
        : DEFAULT_LIQUID_GLASS_CONFIG.saturation,
    borderGlow:
      typeof obj.borderGlow === 'number'
        ? clamp(obj.borderGlow, 0, 1.8)
        : DEFAULT_LIQUID_GLASS_CONFIG.borderGlow,
    light:
      typeof obj.light === 'number'
        ? clamp(obj.light, 0.3, 2.2)
        : DEFAULT_LIQUID_GLASS_CONFIG.light,
    liveRefraction:
      typeof obj.liveRefraction === 'boolean'
        ? obj.liveRefraction
        : DEFAULT_LIQUID_GLASS_CONFIG.liveRefraction,
  }
}

export interface LiquidGlassConfigContextValue {
  config: LiquidGlassConfig
  updateConfig: (patch: Partial<Omit<LiquidGlassConfig, 'presetId'>>) => void
  applyPreset: (presetId: Exclude<LiquidGlassPresetId, 'custom'>) => void
  resetConfig: () => void
}

const LiquidGlassConfigContext = createContext<LiquidGlassConfigContextValue>({
  config: DEFAULT_LIQUID_GLASS_CONFIG,
  updateConfig: () => {},
  applyPreset: () => {},
  resetConfig: () => {},
})

export const LiquidGlassConfigProvider: React.FC<{
  children: React.ReactNode
}> = ({ children }) => {
  const [config, setConfig] = useState<LiquidGlassConfig>(
    DEFAULT_LIQUID_GLASS_CONFIG
  )

  useEffect(() => {
    if (typeof window === 'undefined') return
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      // Ignore storage access errors
    }
  }, [])

  const updateConfig = useCallback(
    (patch: Partial<Omit<LiquidGlassConfig, 'presetId'>>) => {
      setConfig((prev) =>
        sanitizeConfig({
          ...prev,
          ...patch,
          presetId: 'custom',
        })
      )
    },
    []
  )

  const applyPreset = useCallback(
    (presetId: Exclude<LiquidGlassPresetId, 'custom'>) => {
      const found = LIQUID_GLASS_PRESETS.find((p) => p.id === presetId)
      if (!found) return
      setConfig({
        presetId: found.id,
        ...found.values,
      })
    },
    []
  )

  const resetConfig = useCallback(() => {
    setConfig(DEFAULT_LIQUID_GLASS_CONFIG)
  }, [])

  const value = useMemo<LiquidGlassConfigContextValue>(
    () => ({
      config,
      updateConfig,
      applyPreset,
      resetConfig,
    }),
    [config, updateConfig, applyPreset, resetConfig]
  )

  return (
    <LiquidGlassConfigContext.Provider value={value}>
      {children}
    </LiquidGlassConfigContext.Provider>
  )
}

export function useLiquidGlassConfig(): LiquidGlassConfigContextValue {
  return useContext(LiquidGlassConfigContext)
}
