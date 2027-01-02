export function GlobalSvgFilters() {
  return (
    <svg className="fixed w-0 h-0 pointer-events-none" aria-hidden="true">
      <defs>
        {/* Strong horizontal chromatic shutter smear for Hero flanking card outer edges */}
        <filter
          id="chroma-motion-blur"
          x="-30%"
          y="-12%"
          width="160%"
          height="124%"
          colorInterpolationFilters="sRGB"
        >
          <feOffset in="SourceGraphic" dx="-11" dy="0" result="rShift" />
          <feColorMatrix
            in="rShift"
            type="matrix"
            values="1 0 0 0 0  0 0.15 0 0 0  0 0 0 0 0  0 0 0 0.85 0"
            result="rChan"
          />
          <feOffset in="SourceGraphic" dx="11" dy="0" result="cShift" />
          <feColorMatrix
            in="cShift"
            type="matrix"
            values="0 0 0 0 0  0 0.88 0 0 0  0 0 1 0 0  0 0 0 0.85 0"
            result="cChan"
          />
          <feBlend in="SourceGraphic" in2="rChan" mode="screen" result="mix1" />
          <feBlend in="mix1" in2="cChan" mode="screen" result="mix2" />
          <feGaussianBlur in="mix2" stdDeviation="15 0.6" />
        </filter>

        {/* Localized interactive liquid-lens chromatic ripple under mouse cursor on Hero cards */}
        <filter
          id="cursor-chroma-ripple"
          x="-20%"
          y="-20%"
          width="140%"
          height="140%"
          colorInterpolationFilters="sRGB"
        >
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.022 0.045"
            numOctaves="2"
            seed="7"
            result="noise"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="noise"
            scale="18"
            xChannelSelector="R"
            yChannelSelector="G"
            result="warped"
          />
          <feOffset in="warped" dx="-5.5" dy="-1.5" result="rOff" />
          <feColorMatrix
            in="rOff"
            type="matrix"
            values="1 0 0 0 0  0 0.1 0 0 0  0 0 0 0 0  0 0 0 0.9 0"
            result="rRip"
          />
          <feOffset in="warped" dx="5.5" dy="1.5" result="cOff" />
          <feColorMatrix
            in="cOff"
            type="matrix"
            values="0 0 0 0 0  0 0.85 0 0 0  0 0 1 0 0  0 0 0 0.9 0"
            result="cRip"
          />
          <feBlend in="warped" in2="rRip" mode="screen" result="m1" />
          <feBlend in="m1" in2="cRip" mode="screen" result="m2" />
          <feGaussianBlur in="m2" stdDeviation="1.4 0.4" />
        </filter>

        {/* Soft directional light smear for unfocused 2x3 grid cards */}
        <filter
          id="grid-edge-blur"
          x="-18%"
          y="-8%"
          width="136%"
          height="116%"
          colorInterpolationFilters="sRGB"
        >
          <feOffset in="SourceGraphic" dx="-3.5" dy="0" result="rShift" />
          <feColorMatrix
            in="rShift"
            type="matrix"
            values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.45 0"
            result="rChan"
          />
          <feBlend in="SourceGraphic" in2="rChan" mode="screen" result="mix" />
          <feGaussianBlur in="mix" stdDeviation="7 0" />
        </filter>
      </defs>
    </svg>
  );
}
