import React from 'react'

type HeadingTag = 'h2' | 'h3' | 'h4'
type TitleSize = 'regular' | 'compact'

export interface PanelTitleProps {
  children: React.ReactNode
  accentHex: string
  as?: HeadingTag
  size?: TitleSize
  oneLine?: boolean
  showRule?: boolean
  className?: string
}

export const PanelTitle: React.FC<PanelTitleProps> = ({
  children,
  accentHex,
  as = 'h3',
  size = 'regular',
  oneLine = false,
  showRule = true,
  className = '',
}) => {
  const Heading = as

  return (
    <div
      style={{ containerType: 'inline-size' }}
      className={`relative text-center ${
        showRule ? 'border-b border-white/[0.1] pb-4' : ''
      } ${className}`}
    >
      <Heading
        className={`display-safe mx-auto max-w-full font-display leading-tight font-extrabold tracking-[0.02em] text-white uppercase ${
          oneLine
            ? 'whitespace-nowrap text-[clamp(0.55rem,2.3cqw,2rem)]'
            : `text-balance whitespace-normal ${
                size === 'compact'
                  ? 'text-[clamp(0.95rem,1.8vw,1.55rem)]'
                  : 'text-[clamp(1rem,2.3vw,2rem)]'
              }`
        }`}
      >
        {children}
      </Heading>
      {showRule && (
        <span
          aria-hidden="true"
          className="absolute bottom-0 left-1/2 h-px w-12 -translate-x-1/2"
          style={{
            background: `linear-gradient(90deg, transparent, ${accentHex}, transparent)`,
          }}
        />
      )}
    </div>
  )
}
