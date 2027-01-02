import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowDown,
  ArrowRight,
  Clock,
  IndianRupee,
  MapPin,
  Sparkles,
} from 'lucide-react';
import {
  ANDAMAN_ISLANDS,
  INDIA_OUTLINE_PATH,
  INDIA_STATE_PATHS,
  LAKSHADWEEP_ISLANDS,
  MADHYA_PRADESH_PATH,
  MAP_CITIES,
  SOUTH_ASIA_VIEWBOX,
  SRI_LANKA_PATH,
} from '../../data/southAsiaMap';
import { soundEngine } from '../../utils/soundEngine';
import { NutzyMascot } from '../mascot/NutzyMascot';

interface StudioHub {
  id: 'bhopal' | 'colombo';
  name: string;
  cityLine: string;
  regionBadge: string;
  coords: string;
  tagline: string;
  focus: string;
  x: number;
  y: number;
}

const STUDIO_HUBS: Record<'bhopal' | 'colombo', StudioHub> = {
  bhopal: {
    id: 'bhopal',
    name: 'Bhopal, India',
    cityLine: 'Bhopal, Madhya Pradesh',
    regionBadge: 'India Desk',
    coords: '23.2599° N, 77.4126° E · IST',
    tagline: 'City of Lakes · Heart of India',
    focus:
      'Direct studio presence in Bhopal for custom websites, business systems, UPI/Razorpay builds & Hindi/English AI agents.',
    x: MAP_CITIES.bhopal.x,
    y: MAP_CITIES.bhopal.y,
  },
  colombo: {
    id: 'colombo',
    name: 'Colombo, Sri Lanka',
    cityLine: 'Colombo, Sri Lanka',
    regionBadge: 'Founding HQ',
    coords: '6.9271° N, 79.8612° E · SLST',
    tagline: 'Founding Engineering Studio',
    focus:
      'Our founding Sri Lankan craft studio working side-by-side with Bhopal on the exact same UTC+5:30 timezone.',
    x: MAP_CITIES.colombo.x,
    y: MAP_CITIES.colombo.y,
  },
};

const BHOPAL_HIGHLIGHTS = [
  {
    icon: MapPin,
    title: 'Now Live in Bhopal, Madhya Pradesh',
    detail:
      'Serving local Bhopal businesses, coaching institutes, clinics, shops & startups face-to-face and online.',
  },
  {
    icon: IndianRupee,
    title: 'INR (₹), UPI & Razorpay Ready',
    detail:
      'Transparent Indian Rupee pricing starting from ₹3,500+ with UPI, Razorpay & GST-ready invoice flows.',
  },
  {
    icon: Sparkles,
    title: 'Hindi & English AI Features',
    detail:
      '24/7 WhatsApp & website AI assistants built naturally for Indian customers and local workflows.',
  },
  {
    icon: Clock,
    title: 'One Shared Clock (IST = SLST)',
    detail:
      'Bhopal and Colombo share the exact same UTC+5:30 timezone—combined senior engineering with zero lag.',
  },
];

interface IndiaExpansionSectionProps {
  onStartBhopalProject: () => void;
  onViewInrPricing: () => void;
}

export function IndiaExpansionSection({
  onStartBhopalProject,
  onViewInrPricing,
}: IndiaExpansionSectionProps) {
  const [activeId, setActiveId] = useState<'bhopal' | 'colombo'>('bhopal');
  const [isHopping, setIsHopping] = useState(false);
  const [hopTilt, setHopTilt] = useState(0);
  const hopTimerRef = useRef<number | null>(null);

  const activeHub = STUDIO_HUBS[activeId];
  const bhopal = STUDIO_HUBS.bhopal;
  const colombo = STUDIO_HUBS.colombo;

  const selectHub = (nextId: 'bhopal' | 'colombo') => {
    if (nextId === activeId) return;
    soundEngine.playPop();
    setHopTilt(nextId === 'bhopal' ? -12 : 12);
    setActiveId(nextId);
    setIsHopping(true);
    if (hopTimerRef.current) window.clearTimeout(hopTimerRef.current);
    hopTimerRef.current = window.setTimeout(() => {
      setIsHopping(false);
      setHopTilt(0);
    }, 460);
  };

  useEffect(() => {
    return () => {
      if (hopTimerRef.current) window.clearTimeout(hopTimerRef.current);
    };
  }, []);

  const mascotLeftPct = (activeHub.x / SOUTH_ASIA_VIEWBOX.width) * 100;
  const mascotTopPct = (activeHub.y / SOUTH_ASIA_VIEWBOX.height) * 100;

  return (
    <section
      id="india"
      className="py-24 md:py-32 max-w-6xl mx-auto px-5 md:px-6 bg-white relative"
    >
      {/* Top Announcement Pill & Editorial Display Headline */}
      <div className="text-center max-w-2xl mx-auto">
        <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-[#F5F5F7] border border-black/[0.05] text-[12.5px] font-medium text-[#111111]">
          {/* Subtle Refined Indian Tricolour Accent */}
          <span className="inline-flex items-center gap-1" aria-hidden="true">
            <span className="w-2 h-2 rounded-full bg-[#FF9933]" />
            <span className="w-2 h-2 rounded-full bg-white ring-1 ring-[#1D4ED8]/45" />
            <span className="w-2 h-2 rounded-full bg-[#138808]" />
          </span>
          <span>Namaste, Bhopal · Heart of India</span>
        </div>

        <h2 className="type-section text-[#111111] mt-5">
          Not just Sri Lanka.
          <br />
          Now in Bhopal, India.
        </h2>

        <p className="text-[15px] text-[#6B7280] mt-4 leading-relaxed">
          We are expanding beyond Sri Lanka into the City of Lakes—bringing NutzyCraft&apos;s websites, business systems, and AI engineering directly to Bhopal, Madhya Pradesh.
        </p>
      </div>

      {/* Main Split Architectural Card */}
      <div className="mt-10 sm:mt-12 rounded-[26px] sm:rounded-[30px] overflow-hidden border border-black/[0.06] shadow-[0_24px_60px_-28px_rgba(0,0,0,0.12)] grid grid-cols-1 lg:grid-cols-12">
        {/* LEFT: Obsidian High-Clarity Real India + Sri Lanka Map Stage */}
        <div className="lg:col-span-7 bg-[#0B0B0D] text-white p-5 sm:p-8 relative overflow-hidden min-h-[430px] sm:min-h-[580px] flex flex-col justify-between">
          {/* Warm Saffron & Emerald Ambient Studio Glow */}
          <div
            className="pointer-events-none absolute -top-24 -left-20 w-72 h-72 rounded-full blur-3xl opacity-35"
            style={{
              background:
                'radial-gradient(circle, rgba(255,153,51,0.5) 0%, rgba(255,153,51,0) 72%)',
            }}
          />
          <div
            className="pointer-events-none absolute -bottom-24 -right-20 w-72 h-72 rounded-full blur-3xl opacity-35"
            style={{
              background:
                'radial-gradient(circle, rgba(19,136,8,0.55) 0%, rgba(19,136,8,0) 72%)',
            }}
          />

          {/* Subtle Rotating 24-Spoke Chakra Precision Ring */}
          <svg
            viewBox="0 0 240 240"
            className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[440px] h-[440px] opacity-[0.045] animate-[spin_90s_linear_infinite]"
            aria-hidden="true"
          >
            <circle
              cx="120"
              cy="120"
              r="108"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="1"
              strokeDasharray="3 6"
            />
            <circle cx="120" cy="120" r="82" fill="none" stroke="#FFFFFF" strokeWidth="0.9" />
            <circle cx="120" cy="120" r="20" fill="none" stroke="#FFFFFF" strokeWidth="1" />
            {Array.from({ length: 24 }).map((_, i) => {
              const angle = (i * 15 * Math.PI) / 180;
              return (
                <line
                  key={i}
                  x1={120 + Math.cos(angle) * 20}
                  y1={120 + Math.sin(angle) * 20}
                  x2={120 + Math.cos(angle) * 82}
                  y2={120 + Math.sin(angle) * 82}
                  stroke="#FFFFFF"
                  strokeWidth="0.8"
                />
              );
            })}
          </svg>

          {/* Top Coordinates & Corridor Status Bar */}
          <div className="relative z-10 flex items-center justify-between gap-3 flex-wrap">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/[0.08] border border-white/[0.08] px-3 py-1 text-[11.5px] font-medium text-white/85">
              <span className="w-1.5 h-1.5 rounded-full bg-[#FF9933] animate-pulse" />
              <span>Colombo ↔ Bhopal Studio Bridge</span>
            </span>
            <span className="font-mono-code text-[11.5px] text-white/50 tabular-nums">
              {activeHub.coords}
            </span>
          </div>

          {/* Crisp Real India (with subtle state boundaries & glowing Madhya Pradesh) + Sri Lanka */}
          <div className="relative z-10 my-2 w-full max-w-[290px] sm:max-w-[400px] aspect-[460/540] mx-auto">
            <svg
              viewBox={`0 0 ${SOUTH_ASIA_VIEWBOX.width} ${SOUTH_ASIA_VIEWBOX.height}`}
              className="w-full h-full overflow-visible"
              role="img"
              aria-label="Real vector map of India with state boundaries, Madhya Pradesh spotlight, Lakshadweep, Andaman and Nicobar Islands, and Sri Lanka"
            >
              <defs>
                <linearGradient id="bhopalBridgeGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#FF9933" />
                  <stop offset="52%" stopColor="#FFFFFF" />
                  <stop offset="100%" stopColor="#34D399" />
                </linearGradient>
                <linearGradient id="bhopalIndiaFill" x1="15%" y1="0%" x2="85%" y2="100%">
                  <stop offset="0%" stopColor="rgba(255,153,51,0.18)" />
                  <stop offset="48%" stopColor="rgba(255,255,255,0.09)" />
                  <stop offset="100%" stopColor="rgba(52,211,153,0.16)" />
                </linearGradient>
                <linearGradient id="mpHighlightGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="rgba(255,153,51,0.44)" />
                  <stop offset="100%" stopColor="rgba(255,153,51,0.18)" />
                </linearGradient>
                <filter id="indiaCoastGlow" x="-8%" y="-8%" width="116%" height="116%">
                  <feDropShadow dx="0" dy="0" stdDeviation="3.5" floodColor="#FFFFFF" floodOpacity="0.16" />
                </filter>
              </defs>

              {/* Base Real India Landmass */}
              <path
                d={INDIA_OUTLINE_PATH}
                fill="url(#bhopalIndiaFill)"
                stroke="none"
              />

              {/* Subtle Real Internal State Borders (No text clutter — crisp architectural clarity!) */}
              <g fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="0.8" strokeLinejoin="round">
                {INDIA_STATE_PATHS.map((d, idx) => (
                  <path key={idx} d={d} />
                ))}
              </g>

              {/* Highlighted Real Madhya Pradesh State (Heart of India) */}
              <path
                d={MADHYA_PRADESH_PATH}
                fill="url(#mpHighlightGrad)"
                stroke={
                  activeId === 'bhopal'
                    ? 'rgba(255,165,70,0.95)'
                    : 'rgba(255,165,70,0.55)'
                }
                strokeWidth={activeId === 'bhopal' ? '1.65' : '1.15'}
                strokeLinejoin="round"
              />

              {/* Crisp Luminous Outer India Coastline & National Border */}
              <path
                d={INDIA_OUTLINE_PATH}
                fill="none"
                stroke="rgba(255,255,255,0.68)"
                strokeWidth="1.55"
                strokeLinejoin="round"
                filter="url(#indiaCoastGlow)"
              />

              {/* Lakshadweep Islands (Arabian Sea) */}
              <g fill="rgba(255,255,255,0.45)">
                {LAKSHADWEEP_ISLANDS.map(([lx, ly, lr], idx) => (
                  <circle key={`lk-${idx}`} cx={lx} cy={ly} r={lr} />
                ))}
              </g>

              {/* Andaman & Nicobar Islands (Bay of Bengal) */}
              <g fill="rgba(255,255,255,0.45)">
                {ANDAMAN_ISLANDS.map(([ax, ay, ar], idx) => (
                  <circle key={`an-${idx}`} cx={ax} cy={ay} r={ar} />
                ))}
              </g>

              {/* Official Sri Lanka Silhouette across the Palk Strait */}
              <path
                d={SRI_LANKA_PATH}
                fill={
                  activeId === 'colombo'
                    ? 'rgba(52,211,153,0.28)'
                    : 'rgba(52,211,153,0.14)'
                }
                stroke={
                  activeId === 'colombo'
                    ? 'rgba(110,235,185,0.95)'
                    : 'rgba(255,255,255,0.62)'
                }
                strokeWidth="1.5"
                strokeLinejoin="round"
              />

              {/* Luminous Curved Bridge Arc: Colombo HQ -> Bhopal (Heart of India) */}
              <path
                d={`M ${colombo.x} ${colombo.y} Q 214 374 ${bhopal.x} ${bhopal.y}`}
                fill="none"
                stroke="rgba(255,255,255,0.28)"
                strokeWidth="7"
                strokeLinecap="round"
                opacity="0.22"
              />
              <path
                d={`M ${colombo.x} ${colombo.y} Q 214 374 ${bhopal.x} ${bhopal.y}`}
                fill="none"
                stroke="url(#bhopalBridgeGrad)"
                strokeWidth="2.6"
                strokeLinecap="round"
              />

              {/* Interactive Bhopal Pin (clean dot — zero text clutter on the map!) */}
              <g className="cursor-pointer" onClick={() => selectHub('bhopal')}>
                <circle cx={bhopal.x} cy={bhopal.y} r="26" fill="transparent" />
                <circle
                  cx={bhopal.x}
                  cy={bhopal.y}
                  r={activeId === 'bhopal' ? 14 : 10}
                  fill="rgba(255,153,51,0.24)"
                />
                <circle
                  cx={bhopal.x}
                  cy={bhopal.y}
                  r={activeId === 'bhopal' ? 5.6 : 4.4}
                  fill="#FF9933"
                  stroke="#0B0B0D"
                  strokeWidth="1.6"
                />
              </g>

              {/* Interactive Colombo Pin */}
              <g className="cursor-pointer" onClick={() => selectHub('colombo')}>
                <circle cx={colombo.x} cy={colombo.y} r="24" fill="transparent" />
                <circle
                  cx={colombo.x}
                  cy={colombo.y}
                  r={activeId === 'colombo' ? 13 : 9}
                  fill="rgba(52,211,153,0.24)"
                />
                <circle
                  cx={colombo.x}
                  cy={colombo.y}
                  r={activeId === 'colombo' ? 5.4 : 4.2}
                  fill={activeId === 'colombo' ? '#34D399' : '#FFFFFF'}
                  stroke="#0B0B0D"
                  strokeWidth="1.6"
                />
              </g>
            </svg>

            {/* Living NutzyCraft Acorn perched cleanly above Bhopal (and leaps to Colombo when toggled) */}
            <motion.div
              animate={{
                left: `${mascotLeftPct}%`,
                top: `${mascotTopPct}%`,
                y: isHopping ? -72 : -56,
                rotate: hopTilt,
                scale: isHopping ? 1.09 : 1,
              }}
              transition={{
                left: { type: 'spring', stiffness: 240, damping: 23 },
                top: { type: 'spring', stiffness: 240, damping: 23 },
                y: { type: 'spring', stiffness: 360, damping: 20 },
                rotate: { type: 'spring', stiffness: 300, damping: 18 },
                scale: { type: 'spring', stiffness: 320, damping: 20 },
              }}
              className="absolute -translate-x-1/2 pointer-events-none z-20"
            >
              <div className="sm:hidden">
                <NutzyMascot
                  size={46}
                  mood={isHopping ? 'happy' : 'idle'}
                  excited={isHopping}
                  darkSurface
                  trackCursor={false}
                />
              </div>
              <div className="hidden sm:block">
                <NutzyMascot
                  size={58}
                  mood={isHopping ? 'happy' : 'idle'}
                  excited={isHopping}
                  darkSurface
                  trackCursor
                />
              </div>
            </motion.div>
          </div>

          {/* Bottom Active Location Card inside Dark Map */}
          <div className="relative z-10 rounded-2xl bg-white/[0.06] border border-white/[0.08] px-4 py-3.5 backdrop-blur-xs min-h-[78px] flex items-center">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={activeHub.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18 }}
                className="w-full"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <p className="text-[14.5px] font-medium text-white">
                    {activeHub.cityLine}{' '}
                    <span className="text-white/45 font-normal">
                      · {activeHub.tagline}
                    </span>
                  </p>
                  <span
                    className={`text-[11px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                      activeHub.id === 'bhopal'
                        ? 'bg-[#FF9933]/20 text-[#FDBA74]'
                        : 'bg-emerald-400/20 text-emerald-200'
                    }`}
                  >
                    {activeHub.regionBadge}
                  </span>
                </div>
                <p className="text-[12.5px] text-white/65 mt-1 leading-snug">
                  {activeHub.focus}
                </p>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* RIGHT: Clean Light Editorial Panel — Bhopal & Colombo Switch + Indian Readiness */}
        <div className="lg:col-span-5 bg-[#F5F5F7] p-7 sm:p-9 flex flex-col justify-between gap-7">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-wider text-[#9CA3AF]">
              Two Cities · One Studio
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {(['bhopal', 'colombo'] as const).map((id) => {
                const hub = STUDIO_HUBS[id];
                const active = activeId === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => selectHub(id)}
                    className={`px-4 py-2 rounded-full text-[13px] font-medium transition-all cursor-pointer ${
                      active
                        ? 'bg-[#111111] text-white shadow-xs'
                        : 'bg-white text-[#52525B] hover:text-[#111111] border border-black/[0.05]'
                    }`}
                  >
                    {hub.name}
                  </button>
                );
              })}
            </div>

            {/* 4 Bhopal & India Readiness Highlights */}
            <div className="mt-7 space-y-4">
              {BHOPAL_HIGHLIGHTS.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.title} className="flex items-start gap-3.5">
                    <span className="w-8 h-8 rounded-xl bg-white border border-black/[0.05] flex items-center justify-center text-[#111111] shrink-0 mt-0.5">
                      <Icon size={15} strokeWidth={1.8} />
                    </span>
                    <div>
                      <p className="text-[14px] font-semibold text-[#111111] leading-snug">
                        {item.title}
                      </p>
                      <p className="text-[13px] text-[#6B7280] mt-0.5 leading-snug">
                        {item.detail}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Action Row */}
          <div className="pt-5 border-t border-black/[0.06] flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onStartBhopalProject();
              }}
              className="rounded-full bg-[#111111] hover:opacity-90 active:scale-95 text-white px-6 py-3 text-[13.5px] font-medium inline-flex items-center gap-2 transition-all cursor-pointer"
            >
              <span>Start a Bhopal Project</span>
              <ArrowRight size={14} />
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onViewInrPricing();
              }}
              className="text-[13.5px] font-medium text-[#52525B] hover:text-[#111111] inline-flex items-center gap-1 transition-colors cursor-pointer"
            >
              <span>View INR (₹) pricing</span>
              <ArrowDown size={14} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
