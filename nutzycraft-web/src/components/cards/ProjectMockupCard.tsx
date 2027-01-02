import type { ProjectCardId } from '../../data/projects';
import { NutzyMascot } from '../mascot/NutzyMascot';

export type ProjectCardVariant = 'hero' | 'grid' | 'mini' | 'expanded';

interface ProjectMockupCardProps {
  id: ProjectCardId;
  variant?: ProjectCardVariant;
  className?: string;
}

const EQ_BARS = [
  { h: '76%', delay: '0s' },
  { h: '48%', delay: '0.14s' },
  { h: '94%', delay: '0.28s' },
  { h: '62%', delay: '0.42s' },
  { h: '88%', delay: '0.56s' },
  { h: '40%', delay: '0.7s' },
  { h: '72%', delay: '0.84s' },
  { h: '55%', delay: '0.98s' },
];

export function ProjectMockupCard({
  id,
  variant = 'hero',
  className = '',
}: ProjectMockupCardProps) {
  const isMini = variant === 'mini';
  const isGrid = variant === 'grid';

  if (id === 'portal') {
    const mainSize = isMini ? 52 : isGrid ? 78 : 112;
    const subSize = isMini ? 34 : isGrid ? 48 : 62;
    return (
      <div
        className={`w-full h-full rounded-[26px] p-[6px] bg-[#111111] shadow-[0_24px_48px_-20px_rgba(0,0,0,0.22)] select-none ${className}`}
      >
        <div className="grid grid-cols-[1.35fr_1fr] gap-[6px] w-full h-full">
          {/* Left Lavender Pane */}
          <div className="bg-[#CBBBF9] rounded-[20px] p-3.5 md:p-4 relative flex items-center justify-center overflow-hidden">
            <span
              className={`absolute top-3 right-3.5 font-medium text-[#111111]/65 tabular-nums ${
                isMini ? 'text-[9px]' : 'text-[11px] md:text-[12px]'
              }`}
            >
              12:48
            </span>
            <NutzyMascot
              tint="lavender"
              size={mainSize}
              mood="idle"
              trackCursor={!isMini}
            />
            <span
              className={`absolute bottom-3 left-3.5 font-medium text-[#111111]/85 ${
                isMini ? 'text-[9px]' : 'text-[11px] md:text-[12.5px]'
              }`}
            >
              Client Portal
            </span>
          </div>

          {/* Right Stacked Panes */}
          <div className="grid grid-rows-2 gap-[6px] h-full">
            <div className="bg-[#B5F0D4] rounded-[20px] p-2.5 md:p-3 relative flex items-center justify-center overflow-hidden">
              <NutzyMascot
                tint="mint"
                size={subSize}
                mood="idle"
                trackCursor={!isMini}
              />
              <span
                className={`absolute bottom-2 left-3 font-medium text-[#111111]/80 ${
                  isMini ? 'text-[8px]' : 'text-[10.5px] md:text-[11.5px]'
                }`}
              >
                AI Agent
              </span>
            </div>

            <div className="bg-[#FFE291] rounded-[20px] p-2.5 md:p-3 relative flex items-center justify-center overflow-hidden">
              <NutzyMascot
                tint="butter"
                size={subSize}
                mood="zen"
                trackCursor={!isMini}
              />
              <span
                className={`absolute bottom-2 left-3 font-medium text-[#111111]/80 ${
                  isMini ? 'text-[8px]' : 'text-[10.5px] md:text-[11.5px]'
                }`}
              >
                Engineer
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (id === 'workspace') {
    return (
      <div
        className={`w-full h-full bg-[#FFE14D] rounded-[26px] relative overflow-hidden select-none shadow-[0_24px_48px_-20px_rgba(0,0,0,0.16)] ${
          isMini ? 'p-3' : isGrid ? 'p-4' : 'p-6'
        } ${className}`}
      >
        {/* Top-left white sticky card */}
        <div
          className={`absolute bg-white text-[#111111] rounded-xl shadow-[0_6px_16px_rgba(0,0,0,0.06)] font-medium leading-snug -rotate-2 ${
            isMini
              ? 'top-2.5 left-2.5 p-2 text-[8px] max-w-[78px]'
              : isGrid
                ? 'top-4 left-4 p-2.5 text-[10.5px] max-w-[116px]'
                : 'top-4 left-4 sm:top-6 sm:left-6 p-2.5 sm:p-3.5 text-[11px] sm:text-[13px] max-w-[122px] sm:max-w-[152px]'
          }`}
        >
          Live O/L &amp; A/L ICT classes across Sri Lanka
        </div>

        {/* Top-center solid black card */}
        <div
          className={`absolute bg-[#111111] text-white rounded-xl shadow-md font-medium leading-snug rotate-[1.8deg] ${
            isMini
              ? 'top-4 left-[44%] p-2 text-[8px] max-w-[76px]'
              : isGrid
                ? 'top-7 left-[44%] p-2.5 text-[10px] max-w-[112px]'
                : 'top-7 sm:top-10 left-[44%] p-2.5 sm:p-3.5 text-[10.5px] sm:text-[12px] max-w-[120px] sm:max-w-[150px]'
          }`}
        >
          5 tutors, 1 hub, zero friction
        </div>

        {/* Bottom-center coral-pink card */}
        <div
          className={`absolute bg-[#FF769D] text-[#111111] rounded-xl shadow-sm font-medium leading-snug -rotate-[1.5deg] ${
            isMini
              ? 'bottom-3 left-[36%] p-2 text-[8px] max-w-[78px]'
              : isGrid
                ? 'bottom-5 left-[35%] p-2.5 text-[10px] max-w-[118px]'
                : 'bottom-5 sm:bottom-7 left-[34%] sm:left-[36%] p-2.5 sm:p-3.5 text-[10.5px] sm:text-[12.5px] max-w-[128px] sm:max-w-[158px]'
          }`}
        >
          Weekly quiz &amp; recording sync
        </div>

        {/* Right pale cream card */}
        <div
          className={`absolute bg-[#FFF9DB] text-[#111111]/85 rounded-xl shadow-xs font-medium leading-snug rotate-2 ${
            isMini
              ? 'bottom-6 right-2 p-1.5 text-[7.5px] max-w-[54px]'
              : isGrid
                ? 'top-[46%] right-3 p-2 text-[9.5px] max-w-[82px]'
                : 'top-[46%] sm:top-[44%] right-3 sm:right-5 p-2 sm:p-3 text-[10px] sm:text-[11.5px] max-w-[88px] sm:max-w-[116px]'
          }`}
        >
          Exam prep before finals
        </div>

        {/* Bottom-left crisp minimalist desk lamp SVG */}
        <svg
          viewBox="0 0 88 104"
          className={`absolute bottom-3 left-4 text-[#111111] ${
            isMini ? 'w-9 h-11' : isGrid ? 'w-14 h-16' : 'w-14 h-16 sm:w-20 sm:h-24'
          }`}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M16 96 H56" />
          <path d="M24 96 C24 89, 48 89, 48 96" />
          <path d="M36 90 L22 52 L52 24" />
          <circle cx="22" cy="52" r="3" fill="currentColor" />
          <path d="M46 18 L68 32 L54 44 L40 30 Z" />
          <path d="M58 42 C60 46, 64 46, 66 42" />
          <path d="M68 48 L74 54 M60 52 L63 59 M75 40 L82 43" strokeWidth="1.8" opacity="0.65" />
        </svg>
      </div>
    );
  }

  if (id === 'code') {
    return (
      <div
        className={`w-full h-full bg-[#0B0B0D] rounded-[26px] font-mono-code text-white/90 flex flex-col justify-center relative overflow-hidden select-none shadow-[0_24px_48px_-20px_rgba(0,0,0,0.45)] border border-white/[0.06] ${
          isMini
            ? 'p-3.5 text-[8.5px] leading-[1.7]'
            : isGrid
              ? 'p-5 text-[11.5px] leading-[1.8]'
              : 'p-5 sm:p-7 md:p-9 text-[11.5px] sm:text-[13.5px] md:text-[15.5px] leading-[1.85] sm:leading-[1.9]'
        } ${className}`}
      >
        <div className="space-y-0.5">
          <p>
            when the <span className="text-[#F59E0B]">request</span> arrives
          </p>
          <p className="pl-3">
            guard one <span className="text-[#FBBF24]">agent</span> route
          </p>
          <p className="pl-3">
            block <span className="text-[#FB7185]">prompt</span> leaks silently
          </p>
          <p className="pt-1.5">
            after <span className="text-white font-medium">twelve milliseconds</span>
          </p>
          <p className="pl-3">
            <span className="text-[#F59E0B]">return</span> verified JSON payload
          </p>
        </div>
      </div>
    );
  }

  if (id === 'erp') {
    return (
      <div
        className={`w-full h-full bg-[#FF6B5B] rounded-[26px] relative flex items-stretch justify-between overflow-hidden select-none shadow-[0_24px_48px_-20px_rgba(255,107,91,0.35)] ${
          isMini ? 'p-3' : isGrid ? 'p-4' : 'p-6 md:p-7'
        } ${className}`}
      >
        {/* Left column: Sprint label + colossal numeral 18 */}
        <div className="flex flex-col justify-between">
          <span
            className={`font-medium text-[#111111]/80 ${
              isMini ? 'text-[9px]' : isGrid ? 'text-[12px]' : 'text-[14px]'
            }`}
          >
            Sprint 04
          </span>
          <span
            className={`font-medium leading-[0.82] tracking-[-0.06em] text-[#111111] tabular-nums ${
              isMini
                ? 'text-[54px]'
                : isGrid
                  ? 'text-[82px]'
                  : 'text-[84px] sm:text-[112px] md:text-[138px]'
            }`}
          >
            18
          </span>
        </div>

        {/* Right stacked pills */}
        <div className="w-[48%] sm:w-[46%] flex flex-col justify-end gap-2 sm:gap-2.5">
          <div
            className={`bg-[#FFC2BA] text-[#111111] rounded-2xl font-medium ${
              isMini
                ? 'px-2.5 py-1.5 text-[8.5px]'
                : isGrid
                  ? 'px-3 py-2 text-[11px]'
                  : 'px-3.5 py-2.5 sm:px-4 sm:py-3 text-[12.5px] sm:text-[14px]'
            }`}
          >
            Verify Rx
          </div>
          <div
            className={`bg-[#111111] text-white rounded-2xl flex flex-col justify-between ${
              isMini
                ? 'p-2.5 min-h-[50px] text-[8.5px]'
                : isGrid
                  ? 'p-3 min-h-[76px] text-[11.5px]'
                  : 'p-3.5 sm:p-4 min-h-[88px] sm:min-h-[112px] text-[12.5px] sm:text-[14px]'
            }`}
          >
            <span className="font-medium leading-snug">Dispatch order</span>
            <span
              className={`text-white/60 tabular-nums ${
                isMini ? 'text-[8px]' : 'text-[12px]'
              }`}
            >
              17:00
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (id === 'audio') {
    return (
      <div
        className={`w-full h-full rounded-[26px] relative flex items-center justify-between overflow-hidden select-none shadow-[0_24px_48px_-20px_rgba(0,0,0,0.14)] ${
          isMini ? 'p-3' : isGrid ? 'p-4' : 'p-6 md:p-7'
        } ${className}`}
        style={{
          background: 'linear-gradient(135deg, #A3F2D4 0%, #D4FBE9 100%)',
        }}
      >
        {/* Left glossy spinning vinyl record */}
        <div
          className={`relative rounded-full flex items-center justify-center shrink-0 shadow-[0_18px_36px_rgba(0,0,0,0.28)] animate-vinyl-spin ${
            isMini
              ? 'w-20 h-20'
              : isGrid
                ? 'w-32 h-32'
                : 'w-32 h-32 sm:w-44 sm:h-44 md:w-52 md:h-52'
          }`}
          style={{
            background:
              'radial-gradient(circle at 38% 32%, #2c2c30 0%, #141417 38%, #09090B 72%, #1d1d22 100%)',
          }}
        >
          {/* Concentric grooves */}
          <div className="absolute inset-[12%] rounded-full border border-white/[0.08]" />
          <div className="absolute inset-[22%] rounded-full border border-white/[0.06]" />
          <div className="absolute inset-[31%] rounded-full border border-white/[0.08]" />
          {/* Coral-pink center label */}
          <div
            className={`rounded-full bg-[#FF769D] flex items-center justify-center shadow-inner ${
              isMini ? 'w-7 h-7' : isGrid ? 'w-11 h-11' : 'w-16 h-16'
            }`}
          >
            <div
              className={`rounded-full bg-[#09090B] ${
                isMini ? 'w-2 h-2' : 'w-3 h-3'
              }`}
            />
          </div>
        </div>

        {/* Right labels + animated 8-bar equalizer */}
        <div className="flex flex-col justify-between h-full py-1.5 items-end text-right">
          <div>
            <p
              className={`font-medium leading-tight text-[#111111] ${
                isMini ? 'text-[11px]' : isGrid ? 'text-[15px]' : 'text-[21px]'
              }`}
            >
              Pilot AI
            </p>
            <p
              className={`font-medium leading-tight text-[#111111]/75 ${
                isMini ? 'text-[11px]' : isGrid ? 'text-[15px]' : 'text-[21px]'
              }`}
            >
              Summary
            </p>
          </div>

          <div
            className={`flex items-end ${
              isMini ? 'gap-[3px] h-6' : isGrid ? 'gap-1 h-9' : 'gap-1.5 h-12'
            }`}
          >
            {EQ_BARS.map((bar, idx) => (
              <span
                key={idx}
                className={`rounded-full bg-[#111111] animate-eq ${
                  isMini ? 'w-[2.5px]' : 'w-[4px]'
                }`}
                style={{
                  height: bar.h,
                  animationDelay: bar.delay,
                }}
              />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (id === 'docai') {
    return (
      <div
        className={`w-full h-full bg-[#F4F4F5] rounded-[26px] border border-black/[0.06] flex flex-col justify-between relative overflow-hidden select-none shadow-[0_20px_40px_-20px_rgba(0,0,0,0.1)] ${
          isMini ? 'p-3.5' : isGrid ? 'p-5' : 'p-7 md:p-8'
        } ${className}`}
      >
        <div
          className={`flex items-center justify-between text-[#6B7280] font-medium tabular-nums ${
            isMini ? 'text-[9px]' : 'text-[12px]'
          }`}
        >
          <span>Invoice #2041</span>
          <span>1,204 fields</span>
        </div>

        <div
          className={`font-medium tracking-[-0.025em] leading-[1.24] text-[#111111] ${
            isMini
              ? 'text-[11px]'
              : isGrid
                ? 'text-[17px]'
                : 'text-[18px] sm:text-[24px] md:text-[28px]'
          }`}
        >
          Extracted 48 line items, VAT splits, and supplier totals{' '}
          <span className="text-[#9CA3AF]">cleanly</span>
          <span className="inline-block w-[2.5px] h-[0.95em] bg-[#FF6B5B] ml-1 align-middle animate-caret" />
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-[11px] font-medium text-[#111111] shadow-xs border border-black/[0.05]">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            99.2% confidence
          </span>
          {!isMini && (
            <span className="text-[11px] text-[#6B7280] font-mono-code">
              JSON synced
            </span>
          )}
        </div>
      </div>
    );
  }

  // Default: 'route' — Roam Ceylon & Live Transit Tracker
  return (
    <div
      className={`w-full h-full bg-[#F3F5F3] rounded-[26px] relative overflow-hidden select-none shadow-[0_24px_48px_-20px_rgba(0,0,0,0.14)] border border-black/[0.05] ${className}`}
    >
      {/* Minimalist Cartographic SVG */}
      <svg
        viewBox="0 0 420 300"
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-full absolute inset-0"
        aria-hidden="true"
      >
        {/* Park Polygon top-left */}
        <path
          d="M-10 -10 H165 C172 32, 152 78, 122 96 C92 114, 34 118, -10 102 Z"
          fill="#C8E6C9"
        />
        {/* Coastal water curve top-right */}
        <path
          d="M285 -10 H430 V155 C395 150, 355 128, 336 96 C318 64, 315 20, 285 -10 Z"
          fill="#BBE2F8"
        />

        {/* Crisp white minimalist road gridlines */}
        <g stroke="#FFFFFF" strokeWidth="7" strokeLinecap="round" fill="none">
          <path d="M-10 155 L430 142" />
          <path d="M-10 232 L430 220" />
          <path d="M98 -10 L118 310" />
          <path d="M225 -10 L218 310" />
          <path d="M325 130 L345 310" />
        </g>

        {/* Thick #111111 rounded route polyline */}
        <path
          d="M 65 260 L 145 252 L 175 185 L 175 105"
          fill="none"
          stroke="#111111"
          strokeWidth="5.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Route Origin Dot */}
        <circle cx="65" cy="260" r="6" fill="#FFFFFF" stroke="#111111" strokeWidth="3.5" />

        {/* Glossy 3D Coral-Red Map Pin WITH TWO TINY BLACK PILL EYES at (175, 105) */}
        <g transform="translate(175, 105)">
          <ellipse cx="0" cy="21" rx="12" ry="4.5" fill="rgba(17,17,17,0.16)" />
          <circle cx="0" cy="0" r="19" fill="#FF6B5B" />
          <ellipse cx="-6" cy="-7" rx="7" ry="4" fill="#FFFFFF" opacity="0.34" transform="rotate(-24 -6 -7)" />
          {/* Two tiny black pill eyes */}
          <rect x="-7.2" y="-4.5" width="4.2" height="7.5" rx="2.1" fill="#111111" />
          <rect x="3" y="-4.5" width="4.2" height="7.5" rx="2.1" fill="#111111" />
          <circle cx="-5.8" cy="-2.2" r="0.9" fill="#FFFFFF" />
          <circle cx="4.4" cy="-2.2" r="0.9" fill="#FFFFFF" />
        </g>
      </svg>

      {/* Bottom-right floating white ETA card */}
      <div
        className={`absolute bg-white rounded-2xl shadow-[0_10px_28px_rgba(0,0,0,0.09)] border border-black/[0.04] ${
          isMini
            ? 'bottom-2.5 right-2.5 px-2.5 py-1.5'
            : isGrid
              ? 'bottom-3.5 right-3.5 px-3.5 py-2'
              : 'bottom-5 right-5 px-4 py-2.5'
        }`}
      >
        <p
          className={`font-semibold leading-tight text-[#111111] tabular-nums ${
            isMini ? 'text-[11px]' : isGrid ? 'text-[14px]' : 'text-[18px]'
          }`}
        >
          12 min
        </p>
        <p
          className={`text-[#6B7280] leading-tight ${
            isMini ? 'text-[8.5px]' : 'text-[11.5px]'
          }`}
        >
          live ETA
        </p>
      </div>
    </div>
  );
}
