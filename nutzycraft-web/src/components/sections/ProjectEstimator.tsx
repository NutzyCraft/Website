import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { soundEngine } from '../../utils/soundEngine';
import { NutzyMascot } from '../mascot/NutzyMascot';

interface ChunkySliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (next: number, delta: number) => void;
  onDragStateChange: (dragging: boolean) => void;
}

function ChunkySlider({
  label,
  value,
  min,
  max,
  onChange,
  onDragStateChange,
}: ChunkySliderProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);
  const lastValRef = useRef(value);

  const updateFromClientX = useCallback(
    (clientX: number) => {
      const track = trackRef.current;
      if (!track) return;
      const rect = track.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const next = Math.round(min + ratio * (max - min));
      if (next !== lastValRef.current) {
        const delta = next - lastValRef.current;
        lastValRef.current = next;
        soundEngine.playTick((next - min) / (max - min));
        onChange(next, delta);
      }
    },
    [min, max, onChange],
  );

  const pct = Math.max(10, ((value - min) / (max - min)) * 100);

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="text-[13.5px] text-[#6B7280] font-medium">{label}</span>
        <span className="text-[15px] font-semibold text-[#111111] tabular-nums">
          {value}
        </span>
      </div>

      <div
        ref={trackRef}
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          draggingRef.current = true;
          lastValRef.current = value;
          onDragStateChange(true);
          updateFromClientX(e.clientX);
        }}
        onPointerMove={(e) => {
          if (!draggingRef.current) return;
          updateFromClientX(e.clientX);
        }}
        onPointerUp={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
          }
          draggingRef.current = false;
          onDragStateChange(false);
        }}
        onPointerCancel={() => {
          draggingRef.current = false;
          onDragStateChange(false);
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
            e.preventDefault();
            const next = Math.min(max, value + 1);
            if (next !== value) {
              lastValRef.current = next;
              soundEngine.playTick((next - min) / (max - min));
              onChange(next, 1);
            }
          } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
            e.preventDefault();
            const next = Math.max(min, value - 1);
            if (next !== value) {
              lastValRef.current = next;
              soundEngine.playTick((next - min) / (max - min));
              onChange(next, -1);
            }
          }
        }}
        className="h-12 w-full rounded-[14px] bg-[#EFEFF1] relative overflow-hidden cursor-ew-resize select-none touch-none focus:outline-none focus:ring-2 focus:ring-[#111111]/20"
      >
        <div
          className="bg-[#111111] h-full rounded-[14px] relative transition-[width] duration-75 ease-out"
          style={{ width: `${pct}%` }}
        >
          <span className="w-[3px] h-4 bg-white/80 rounded-full absolute right-3 top-1/2 -translate-y-1/2" />
        </div>
      </div>
    </div>
  );
}

interface ProjectEstimatorProps {
  onUseEstimate: (estimateSummary: string) => void;
}

export function ProjectEstimator({ onUseEstimate }: ProjectEstimatorProps) {
  const [currency, setCurrency] = useState<'LKR' | 'INR' | 'USD'>('LKR');
  const [screens, setScreens] = useState(14);
  const [integrations, setIntegrations] = useState(4);
  const [isDragging, setIsDragging] = useState(false);
  const [pettedHappy, setPettedHappy] = useState(false);
  const [tilt, setTilt] = useState(0);
  const [isMobile, setIsMobile] = useState(false);
  const tiltTimerRef = useRef<number | null>(null);
  const happyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const sync = () => setIsMobile(window.innerWidth < 640);
    sync();
    window.addEventListener('resize', sync);
    return () => window.removeEventListener('resize', sync);
  }, []);

  const triggerPetHappy = useCallback(() => {
    setPettedHappy(true);
    if (happyTimerRef.current) window.clearTimeout(happyTimerRef.current);
    happyTimerRef.current = window.setTimeout(() => {
      setPettedHappy(false);
    }, 1800);
  }, []);

  const nudgeTilt = useCallback((delta: number) => {
    setTilt(delta > 0 ? 7 : -7);
    if (tiltTimerRef.current) window.clearTimeout(tiltTimerRef.current);
    tiltTimerRef.current = window.setTimeout(() => {
      setTilt(0);
    }, 240);
  }, []);

  // Dynamic mascot scaling (responsive mobile 108..172px, desktop 136..228px)
  const ratio = Math.max(0.05, Math.min(1, (screens * 0.6 + integrations * 1.4) / 32));
  const maxMascot = isMobile ? 172 : 228;
  const minMascot = isMobile ? 108 : 136;
  const targetSize = minMascot + ratio * (maxMascot - minMascot);
  const scaleFactor = targetSize / maxMascot;
  const fillLevel = Math.round(ratio * 34);

  // Realistic Sri Lanka (Rs. 10k+), India (₹3.5k+) & Global USD estimate math
  const weeks = Math.max(1, Math.round(screens * 0.35 + integrations * 0.7));
  const rawLkr = screens <= 4 && integrations === 0
    ? 10000 + Math.max(0, screens - 2) * 5000
    : 15000 + screens * 7500 + integrations * 22000;
  const lkrLow = Math.max(10000, Math.round(rawLkr / 5000) * 5000);
  const lkrHigh = Math.round((lkrLow * 1.3) / 5000) * 5000;
  const inrLow = Math.max(3500, Math.round(lkrLow / 3.45 / 500) * 500);
  const inrHigh = Math.round((inrLow * 1.3) / 500) * 500;
  const usdLow = Math.max(45, Math.round(lkrLow / 300 / 5) * 5);
  const usdHigh = Math.round(lkrHigh / 300 / 5) * 5;

  const formattedBudget =
    currency === 'LKR'
      ? `Rs. ${lkrLow.toLocaleString()} – ${lkrHigh.toLocaleString()}`
      : currency === 'INR'
        ? `₹${inrLow.toLocaleString()} – ₹${inrHigh.toLocaleString()}`
        : `$${usdLow.toLocaleString()} – $${usdHigh.toLocaleString()}`;

  return (
    <section
      id="estimator"
      className="py-24 md:py-32 max-w-5xl mx-auto px-5 md:px-6 grid grid-cols-1 md:grid-cols-12 gap-12 md:gap-14 items-center bg-white"
    >
      {/* Left Column — Editorial Heading + Dual Chunky Sliders */}
      <div className="md:col-span-6 space-y-6 sm:space-y-7">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <h2 className="type-section text-[#111111]">
            What does
            <br />
            your build
            <br />
            take?
          </h2>

          {/* Currency Switch */}
          <div
            className="bg-[#F4F4F5] p-1 rounded-full inline-flex text-xs font-medium shrink-0 w-fit"
            role="group"
            aria-label="Estimate currency"
          >
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setCurrency('LKR');
              }}
              className={`px-3 py-1.5 rounded-full transition-all cursor-pointer ${
                currency === 'LKR'
                  ? 'bg-white text-[#111111] shadow-xs'
                  : 'text-[#6B7280] hover:text-[#111111]'
              }`}
            >
              LKR
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setCurrency('INR');
              }}
              className={`px-3 py-1.5 rounded-full transition-all cursor-pointer ${
                currency === 'INR'
                  ? 'bg-white text-[#111111] shadow-xs'
                  : 'text-[#6B7280] hover:text-[#111111]'
              }`}
            >
              INR
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setCurrency('USD');
              }}
              className={`px-3 py-1.5 rounded-full transition-all cursor-pointer ${
                currency === 'USD'
                  ? 'bg-white text-[#111111] shadow-xs'
                  : 'text-[#6B7280] hover:text-[#111111]'
              }`}
            >
              USD
            </button>
          </div>
        </div>

        <div className="space-y-6 pt-1">
          <ChunkySlider
            label="Core screens & features"
            value={screens}
            min={2}
            max={30}
            onChange={(next, delta) => {
              setScreens(next);
              nudgeTilt(delta);
            }}
            onDragStateChange={setIsDragging}
          />

          <ChunkySlider
            label="AI & custom integrations"
            value={integrations}
            min={0}
            max={10}
            onChange={(next, delta) => {
              setIntegrations(next);
              nudgeTilt(delta);
            }}
            onDragStateChange={setIsDragging}
          />
        </div>
      </div>

      {/* Right Column — Dynamic Spring-Scaled Mascot + Live Math */}
      <div className="md:col-span-6 flex flex-col items-center text-center">
        <div
          className="h-[188px] sm:h-[246px] flex items-center justify-center"
          onMouseEnter={triggerPetHappy}
        >
          <motion.div
            animate={{
              scale: scaleFactor,
              rotate: tilt,
            }}
            transition={{
              type: 'spring',
              stiffness: 280,
              damping: 22,
            }}
          >
            <NutzyMascot
              size={maxMascot}
              fillLevel={fillLevel}
              mood={pettedHappy ? 'happy' : isDragging ? 'curious' : 'idle'}
              lookDirection={isDragging ? { x: -0.85, y: 0.1 } : null}
              interactive
              excited={isDragging || pettedHappy}
              activity={isDragging ? 'gulping' : 'idle'}
            />
          </motion.div>
        </div>

        <p className="text-[44px] md:text-[52px] font-medium tracking-tight text-[#111111] mt-4 leading-none tabular-nums">
          {weeks} {weeks === 1 ? 'week' : 'weeks'}
        </p>

        <p className="text-[13px] text-[#6B7280] mt-2.5 max-w-sm leading-relaxed tabular-nums">
          Est. <span className="font-medium text-[#111111]">{formattedBudget}</span> ·
          Includes UI/UX, full-stack code, QA &amp; cloud launch.
        </p>

        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            onUseEstimate(
              `${screens} screens, ${integrations} AI/integrations → Est. ${weeks} weeks (${formattedBudget})`,
            );
          }}
          className="text-[13px] font-medium text-[#0066FF] hover:text-[#0052CC] hover:underline mt-3.5 cursor-pointer"
        >
          Use this estimate in a brief →
        </button>
      </div>
    </section>
  );
}
