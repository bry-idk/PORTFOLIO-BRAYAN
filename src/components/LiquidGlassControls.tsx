import React, { useState } from 'react'
import { ArrowLeft, Check, Copy, RotateCcw, Sparkles, X } from 'lucide-react'
import {
  LIQUID_GLASS_PRESETS,
  LiquidGlassBendMode,
  useLiquidGlassConfig,
} from '../context/LiquidGlassConfigContext'
import { Lang } from '../types/portfolio'

export interface LiquidGlassControlsProps {
  lang: Lang
  accentHex: string
  onBack: () => void
  onClose: () => void
}

interface SliderRowProps {
  id: string
  label: string
  valueDisplay: string
  min: number
  max: number
  step: number
  value: number
  accentHex: string
  onChange: (value: number) => void
}

const SliderRow: React.FC<SliderRowProps> = ({
  id,
  label,
  valueDisplay,
  min,
  max,
  step,
  value,
  accentHex,
  onChange,
}) => (
  <div className="space-y-1">
    <div className="flex items-center justify-between text-[11px]">
      <label htmlFor={id} className="font-sans font-medium text-zinc-200">
        {label}
      </label>
      <span
        className="font-mono text-[10px] font-semibold tabular-nums"
        style={{ color: accentHex }}
      >
        {valueDisplay}
      </span>
    </div>
    <input
      id={id}
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(parseFloat(e.target.value))}
      style={{ accentColor: accentHex }}
      className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/15"
    />
  </div>
)

const BEND_MODES: { value: LiquidGlassBendMode; label: { en: string; es: string } }[] = [
  { value: 'edge', label: { en: 'Edge', es: 'Borde' } },
  { value: 'radial', label: { en: 'Radial', es: 'Radial' } },
  { value: 'bezel', label: { en: 'Bezel', es: 'Bisel' } },
]

export const LiquidGlassControls: React.FC<LiquidGlassControlsProps> = ({
  lang,
  accentHex,
  onBack,
  onClose,
}) => {
  const { config, updateConfig, applyPreset, resetConfig } =
    useLiquidGlassConfig()
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    const payload = JSON.stringify(config, null, 2)
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(payload)
      }
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="flex max-h-[82vh] flex-col gap-2 overflow-y-auto pr-0.5 text-zinc-100">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-white/[0.12] pb-1.5">
        <button
          type="button"
          onClick={onBack}
          aria-label={lang === 'en' ? 'Back to quick menu' : 'Volver al menú'}
          className="inline-flex items-center gap-1 rounded-lg px-1.5 py-0.5 font-mono text-[10px] tracking-wider text-zinc-300 uppercase transition hover:bg-white/10 hover:text-white"
        >
          <ArrowLeft className="h-3 w-3" />
          <span>{lang === 'en' ? 'Menu' : 'Menú'}</span>
        </button>

        <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-[0.16em] text-white uppercase">
          <Sparkles className="h-3 w-3" style={{ color: accentHex }} />
          <span>LIQUID GLASS</span>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label={lang === 'en' ? 'Close configurator' : 'Cerrar configurador'}
          className="inline-flex h-6 w-6 items-center justify-center rounded-lg text-zinc-400 transition hover:bg-white/10 hover:text-white"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Presets */}
      <div className="space-y-1">
        <span className="block font-mono text-[9px] tracking-[0.18em] text-zinc-400 uppercase">
          {lang === 'en' ? 'Presets' : 'Estilos'}
        </span>
        <div className="grid grid-cols-3 gap-1">
          {LIQUID_GLASS_PRESETS.map((preset) => {
            const active = config.presetId === preset.id
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset.id)}
                style={
                  active
                    ? {
                        borderColor: `${accentHex}CC`,
                        backgroundColor: `${accentHex}24`,
                        boxShadow: `0 0 14px -4px ${accentHex}90`,
                      }
                    : undefined
                }
                className={`rounded-lg border px-1.5 py-1 font-mono text-[9px] font-semibold tracking-wide uppercase transition ${
                  active
                    ? 'text-white'
                    : 'border-white/[0.12] bg-white/[0.04] text-zinc-300 hover:border-white/25 hover:text-white'
                }`}
              >
                {preset.label[lang]}
              </button>
            )
          })}
        </div>
      </div>

      {/* Lens Geometry / Bend Mode */}
      <div className="space-y-1">
        <span className="block font-mono text-[9px] tracking-[0.18em] text-zinc-400 uppercase">
          {lang === 'en' ? 'Optics Mode' : 'Modo Óptico'}
        </span>
        <div className="grid grid-cols-3 gap-1 rounded-xl border border-white/[0.1] bg-black/35 p-0.5">
          {BEND_MODES.map((mode) => {
            const active = config.bendMode === mode.value
            return (
              <button
                key={mode.value}
                type="button"
                onClick={() => updateConfig({ bendMode: mode.value })}
                style={
                  active
                    ? {
                        backgroundColor: `${accentHex}30`,
                        color: '#ffffff',
                        boxShadow: `inset 0 0 0 1px ${accentHex}AA`,
                      }
                    : undefined
                }
                className={`rounded-lg py-1 font-mono text-[10px] font-semibold tracking-wider uppercase transition ${
                  active ? '' : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {mode.label[lang]}
              </button>
            )
          })}
        </div>
      </div>

      {/* Sliders */}
      <div className="space-y-1.5 border-y border-white/[0.1] py-2">
        <SliderRow
          id="lg-blur"
          label={lang === 'en' ? 'Blur / Frost' : 'Desenfoque (Blur)'}
          valueDisplay={`${config.blur.toFixed(0)} px`}
          min={0}
          max={24}
          step={1}
          value={config.blur}
          accentHex={accentHex}
          onChange={(blur) => updateConfig({ blur })}
        />

        <SliderRow
          id="lg-tint"
          label={lang === 'en' ? 'Tint Opacity' : 'Opacidad / Tinte'}
          valueDisplay={`${Math.round(config.tint * 100)}%`}
          min={0}
          max={0.85}
          step={0.02}
          value={config.tint}
          accentHex={accentHex}
          onChange={(tint) => updateConfig({ tint })}
        />

        <SliderRow
          id="lg-refraction"
          label={lang === 'en' ? 'Refraction' : 'Refracción'}
          valueDisplay={`${config.refraction.toFixed(2)}×`}
          min={0}
          max={3}
          step={0.05}
          value={config.refraction}
          accentHex={accentHex}
          onChange={(refraction) => updateConfig({ refraction })}
        />

        <SliderRow
          id="lg-dispersion"
          label={lang === 'en' ? 'Prism Dispersion' : 'Dispersión Prisma'}
          valueDisplay={config.dispersion.toFixed(2)}
          min={0}
          max={1.5}
          step={0.05}
          value={config.dispersion}
          accentHex={accentHex}
          onChange={(dispersion) => updateConfig({ dispersion })}
        />

        <SliderRow
          id="lg-saturation"
          label={lang === 'en' ? 'Saturation' : 'Saturación'}
          valueDisplay={`${config.saturation.toFixed(2)}×`}
          min={0.4}
          max={2.5}
          step={0.05}
          value={config.saturation}
          accentHex={accentHex}
          onChange={(saturation) => updateConfig({ saturation })}
        />

        <SliderRow
          id="lg-border-glow"
          label={lang === 'en' ? 'Border Illumination' : 'Brillo del Borde'}
          valueDisplay={`${Math.round(config.borderGlow * 100)}%`}
          min={0}
          max={1.8}
          step={0.05}
          value={config.borderGlow}
          accentHex={accentHex}
          onChange={(borderGlow) => updateConfig({ borderGlow })}
        />

        <SliderRow
          id="lg-light"
          label={lang === 'en' ? 'Specular Light' : 'Luz Especular'}
          valueDisplay={`${config.light.toFixed(2)}×`}
          min={0.3}
          max={2.2}
          step={0.05}
          value={config.light}
          accentHex={accentHex}
          onChange={(light) => updateConfig({ light })}
        />
      </div>

      {/* Live WebGL2 Toggle */}
      <label className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-white/[0.1] bg-white/[0.03] px-2.5 py-2">
        <span className="font-sans text-[11px] font-medium text-zinc-200">
          {lang === 'en' ? 'Live Fluid Refraction' : 'Refracción Fluida en Vivo'}
        </span>
        <input
          type="checkbox"
          checked={config.liveRefraction}
          onChange={(e) => updateConfig({ liveRefraction: e.target.checked })}
          style={{ accentColor: accentHex }}
          className="h-3.5 w-3.5 cursor-pointer rounded"
        />
      </label>

      {/* Footer Action: Reset + Copy JSON */}
      <div className="flex items-center gap-1.5 pt-0.5">
        <button
          type="button"
          onClick={resetConfig}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/[0.12] bg-white/[0.05] px-2.5 py-1.5 font-mono text-[10px] font-semibold tracking-wider text-zinc-200 uppercase transition hover:border-white/30 hover:text-white"
        >
          <RotateCcw className="h-3 w-3" />
          <span>{lang === 'en' ? 'Reset' : 'Restaurar'}</span>
        </button>

        <button
          type="button"
          onClick={handleCopy}
          style={
            copied
              ? {
                  borderColor: `${accentHex}AA`,
                  color: accentHex,
                }
              : undefined
          }
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/[0.12] bg-white/[0.05] px-2.5 py-1.5 font-mono text-[10px] font-semibold tracking-wider text-zinc-200 uppercase transition hover:border-white/30 hover:text-white"
        >
          {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
          <span>
            {copied
              ? lang === 'en'
                ? 'Copied'
                : 'Copiado'
              : lang === 'en'
                ? 'Copy'
                : 'Copiar'}
          </span>
        </button>
      </div>
    </div>
  )
}
