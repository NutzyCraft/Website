import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { HERO_SLIDE_IDS, PROJECTS } from '../../data/projects';
import { useSmoothScroll } from '../../providers/SmoothScrollProvider';
import { soundEngine } from '../../utils/soundEngine';
import { ProjectMockupCard } from '../cards/ProjectMockupCard';
import { NutzyMascot, type MascotMood } from '../mascot/NutzyMascot';

interface HeroCarouselProps {
  onOpenBrief: (payload?: { service?: string; referenceProject?: string }) => void;
}

/**
 * Interactive cursor-localized chromatic water-lens refraction wrapper.
 * Replicates the real-time RGB liquid ripple under the pointer seen on the Dollop cards.
 */
function ChromaRippleSurface({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  const [cursor, setCursor] = useState<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });

  return (
    <div
      className={`relative w-full h-full rounded-[26px] overflow-hidden ${className}`}
      onPointerMove={(e) => {
        if (e.pointerType === 'touch') return;
        const rect = e.currentTarget.getBoundingClientRect();
        setCursor({
          x: e.clientX - rect.left,
          y: e.clientY - rect.top,
          active: true,
        });
      }}
      onPointerLeave={() => setCursor((prev) => ({ ...prev, active: false }))}
    >
      {/* Crisp Base Layer */}
      <div className="w-full h-full">{children}</div>

      {/* Localized Liquid-Chromatic Distortion Lens Following Pointer */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none fx-cursor-ripple transition-opacity duration-200"
        style={{
          opacity: cursor.active ? 1 : 0,
          maskImage: `radial-gradient(circle 128px at ${cursor.x}px ${cursor.y}px, black 0%, rgba(0,0,0,0.88) 44%, transparent 100%)`,
          WebkitMaskImage: `radial-gradient(circle 128px at ${cursor.x}px ${cursor.y}px, black 0%, rgba(0,0,0,0.88) 44%, transparent 100%)`,
        }}
      >
        {children}
      </div>
    </div>
  );
}

/**
 * Progressive outer-edge chromatic shutter smear for flanking cards:
 * inner half facing the active card stays sharp, outer half melts into RGB light streaks.
 */
function FlankCardShell({
  side,
  children,
}: {
  side: 'left' | 'right';
  children: ReactNode;
}) {
  const crispClass = side === 'left' ? 'fx-flank-left-crisp' : 'fx-flank-right-crisp';
  const blurClass = side === 'left' ? 'fx-flank-left-blur' : 'fx-flank-right-blur';

  return (
    <div className="relative w-full h-full rounded-[26px]">
      <div className={`w-full h-full ${crispClass}`}>{children}</div>
      <div
        aria-hidden="true"
        className={`absolute inset-0 pointer-events-none ${blurClass}`}
      >
        {children}
      </div>
    </div>
  );
}

export function HeroCarousel({ onOpenBrief }: HeroCarouselProps) {
  const { scrollTo } = useSmoothScroll();
  // Monotonic step index so cards smoothly glide across slots instead of cutting
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [bonkSeq, setBonkSeq] = useState(0);
  const [isBonking, setIsBonking] = useState(false);

  // Magnetic top-edge cursor tracking & playful flank-card leap
  const [magnetX, setMagnetX] = useState(0);
  const [hoveredFlank, setHoveredFlank] = useState<'left' | 'right' | null>(null);
  const [landingSquint, setLandingSquint] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const touchStartX = useRef<number | null>(null);
  const bonkTimerRef = useRef<number | null>(null);
  const squintTimerRef = useRef<number | null>(null);
  const [slotStride, setSlotStride] = useState(624);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const computeLayout = () => {
      const vw = window.innerWidth;
      const mobile = vw < 640;
      setIsMobile(mobile);
      // Card width is min(560px, 88vw); add clean 64px gap on desktop, 24px on narrow screens
      const cardW = Math.min(560, vw * (mobile ? 0.88 : 0.86));
      const gap = mobile ? 24 : 64;
      setSlotStride(Math.round(cardW + gap));
    };
    computeLayout();
    window.addEventListener('resize', computeLayout);
    return () => window.removeEventListener('resize', computeLayout);
  }, []);

  const total = HERO_SLIDE_IDS.length;
  const mod = (n: number) => ((n % total) + total) % total;

  const activeId = HERO_SLIDE_IDS[mod(step)];
  const activeProject = PROJECTS[activeId];
  const activeWord = activeProject.heroWord ?? 'project';

  const triggerLandingSquint = useCallback(() => {
    setLandingSquint(true);
    if (squintTimerRef.current) window.clearTimeout(squintTimerRef.current);
    squintTimerRef.current = window.setTimeout(() => {
      setLandingSquint(false);
    }, 460);
  }, []);

  const navigate = useCallback(
    (delta: 1 | -1) => {
      setDirection(delta);
      setStep((cur) => cur + delta);
      setBonkSeq((c) => c + 1);
      setIsBonking(true);
      setHoveredFlank(null);
      soundEngine.playWhoosh();

      if (bonkTimerRef.current) window.clearTimeout(bonkTimerRef.current);
      bonkTimerRef.current = window.setTimeout(() => {
        setIsBonking(false);
        triggerLandingSquint();
      }, 520);
    },
    [triggerLandingSquint],
  );

  useEffect(() => {
    return () => {
      if (bonkTimerRef.current) window.clearTimeout(bonkTimerRef.current);
      if (squintTimerRef.current) window.clearTimeout(squintTimerRef.current);
    };
  }, []);

  // Keyboard ArrowLeft / ArrowRight when user isn't typing
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowRight') navigate(1);
      else if (e.key === 'ArrowLeft') navigate(-1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [navigate]);

  // Compute mascot magnetic position + leap target (desktop pointer only — stays centered on touch mobile!)
  const mascotTargetX = isMobile
    ? 0
    : hoveredFlank === 'left'
      ? -250
      : hoveredFlank === 'right'
        ? 250
        : magnetX;
  const mascotTargetY = !isMobile && hoveredFlank ? 44 : 0;
  const mascotTargetScale = !isMobile && hoveredFlank ? 0.84 : 1;
  const mascotTargetRotate = isMobile
    ? 0
    : hoveredFlank === 'left'
      ? -16
      : hoveredFlank === 'right'
        ? 16
        : magnetX * 0.06;

  const mascotSize = isMobile ? 104 : 156;
  const bonkJumpY = isMobile ? -36 : -64;

  const mascotMood: MascotMood = isBonking
    ? 'happy'
    : hoveredFlank
      ? 'curious'
      : landingSquint
        ? 'zen'
        : 'idle';

  // 5 continuous virtual slots (-2, -1, 0, 1, 2) for seamless gliding carousel track
  const visibleSlots = [-2, -1, 0, 1, 2];

  return (
    <section
      id="hero"
      className="min-h-[100svh] pt-[76px] sm:pt-24 pb-5 sm:pb-7 flex flex-col justify-between overflow-hidden relative bg-white"
      onPointerMove={(e) => {
        if (e.pointerType === 'touch') return;
        const stage = stageRef.current;
        if (!stage) return;
        const rect = stage.getBoundingClientRect();
        const normX = ((e.clientX - rect.left) / rect.width - 0.5) * 2; // -1..1
        setMagnetX(Math.max(-1, Math.min(1, normX)) * 105);
      }}
      onPointerLeave={() => {
        setMagnetX(0);
        if (hoveredFlank) {
          setHoveredFlank(null);
          triggerLandingSquint();
        }
      }}
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        if (touchStartX.current === null) return;
        const dx = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
        if (Math.abs(dx) > 42) {
          navigate(dx < 0 ? 1 : -1);
        }
        touchStartX.current = null;
      }}
    >
      {/* Top Centered Slot-Animated Headline (stays 1 clean line on phones — never collides with the acorn!) */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 text-center z-20">
        <h1 className="type-hero text-[#111111] flex flex-wrap items-baseline justify-center gap-x-[0.24em]">
          <span>Build the</span>
          <span className="inline-flex relative overflow-visible align-bottom px-0.5">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={`${step}-${activeWord}`}
                initial={{
                  y: 24,
                  opacity: 0,
                  rotate: direction * -7,
                  filter: 'blur(4px)',
                }}
                animate={{
                  y: 0,
                  opacity: 1,
                  rotate: 0,
                  filter: 'blur(0px)',
                }}
                exit={{
                  y: -28,
                  opacity: 0,
                  rotate: direction * 9,
                  filter: 'blur(4px)',
                }}
                transition={{
                  type: 'spring',
                  stiffness: 340,
                  damping: 22,
                  mass: 0.78,
                }}
                className="inline-block text-[#111111]"
              >
                {activeWord}
              </motion.span>
            </AnimatePresence>
          </span>
          <span>clear</span>
        </h1>
      </div>

      {/* Center Continuous-Rail 3-Card Carousel Stage + Living Leaping Acorn Mascot */}
      <div
        ref={stageRef}
        className="relative w-full flex-1 flex items-center justify-center my-2 sm:my-5 min-h-[348px] sm:min-h-[430px]"
      >
        {/* Continuous Sliding Virtual Cards (-2, -1, 0, +1, +2) with Acorn anchored directly to the top rim of the card! */}
        <div className="relative w-full h-[256px] sm:h-[345px] md:h-[372px] mt-[74px] sm:mt-[106px] md:mt-[114px] flex items-center justify-center">
          {/* Perched Interactive Acorn Mascot — anchored directly relative to the card's top border so it NEVER overlaps the headline on any phone height! */}
          <motion.div
            animate={{
              x: mascotTargetX,
              y: mascotTargetY,
              scale: mascotTargetScale,
              rotate: mascotTargetRotate,
            }}
            transition={{
              type: 'spring',
              stiffness: hoveredFlank ? 220 : 190,
              damping: hoveredFlank ? 18 : 20,
              mass: 0.85,
            }}
            className="absolute -top-[82px] sm:-top-[122px] left-1/2 -translate-x-1/2 z-30"
          >
            {/* Inner High-Jump Word-Bonk Spring Trajectory */}
            <motion.div
              key={bonkSeq}
              initial={
                bonkSeq === 0
                  ? false
                  : { y: 0, rotate: 0, scaleX: 1.2, scaleY: 0.8 }
              }
              animate={
                bonkSeq === 0
                  ? { y: 0, rotate: 0, scaleX: 1, scaleY: 1 }
                  : {
                      y: [0, bonkJumpY, bonkJumpY * 0.68, 8, 0],
                      rotate: [0, direction * -22, direction * -11, direction * 6, 0],
                      scaleX: [1.2, 0.85, 0.94, 1.15, 1],
                      scaleY: [0.8, 1.2, 1.07, 0.85, 1],
                    }
              }
              transition={{
                duration: 0.56,
                times: [0, 0.34, 0.56, 0.82, 1],
                ease: [0.22, 1, 0.36, 1],
              }}
            >
              <NutzyMascot
                size={mascotSize}
                mood={mascotMood}
                interactive
                excited={isBonking || hoveredFlank !== null}
                activity={isBonking ? 'running' : 'idle'}
              />
            </motion.div>
          </motion.div>
          {visibleSlots.map((offset) => {
            const virtualIdx = step + offset;
            const cardId = HERO_SLIDE_IDS[mod(virtualIdx)];
            const isCenter = offset === 0;
            const isLeft = offset === -1;
            const isRight = offset === 1;
            const isFar = Math.abs(offset) >= 2;

            // Pure numeric pixel X so Motion springs smoothly at 60/120fps across slots
            const xOffset = offset * slotStride;

            return (
              <motion.div
                key={virtualIdx}
                initial={false}
                animate={{
                  x: xOffset,
                  scale: isCenter ? 1 : 0.93,
                  opacity: isFar ? 0 : 1,
                }}
                transition={{
                  type: 'spring',
                  stiffness: 215,
                  damping: 26,
                  mass: 0.95,
                }}
                onMouseEnter={() => {
                  if (isLeft) setHoveredFlank('left');
                  else if (isRight) setHoveredFlank('right');
                  else if (hoveredFlank) {
                    setHoveredFlank(null);
                    triggerLandingSquint();
                  }
                }}
                onClick={() => {
                  if (isLeft) navigate(-1);
                  else if (isRight) navigate(1);
                }}
                style={{ zIndex: isCenter ? 20 : isFar ? 0 : 10 }}
                className={`absolute w-[min(560px,88vw)] sm:w-[min(560px,86vw)] h-full ${
                  isCenter
                    ? 'cursor-default'
                    : isFar
                      ? 'pointer-events-none'
                      : 'hidden sm:block cursor-pointer'
                }`}
              >
                {isCenter ? (
                  <ChromaRippleSurface>
                    <ProjectMockupCard id={cardId} variant="hero" />
                  </ChromaRippleSurface>
                ) : isLeft || isRight ? (
                  <ChromaRippleSurface>
                    <FlankCardShell side={isLeft ? 'left' : 'right'}>
                      <ProjectMockupCard id={cardId} variant="hero" />
                    </FlankCardShell>
                  </ChromaRippleSurface>
                ) : (
                  <ProjectMockupCard id={cardId} variant="hero" />
                )}
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Bottom 3-Zone Utility Row */}
      <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2.5 sm:gap-4 z-20">
        {/* Left Tagline */}
        <div className="text-[12px] sm:text-[12.5px] text-[#6B7280] leading-[1.4] text-center sm:text-left">
          <p>
            NutzyCraft ships completed IT projects{' '}
            <br className="hidden sm:block" />
            and handles the rest.
          </p>
        </div>

        {/* Center Arrow Controls */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigate(-1)}
            aria-label="Previous showcase card"
            className="w-[38px] h-[38px] rounded-full bg-[#F4F4F5] hover:bg-[#E5E5E7] active:scale-95 text-[#111111] flex items-center justify-center transition-all cursor-pointer"
          >
            <ArrowLeft size={16} />
          </button>
          <button
            type="button"
            onClick={() => navigate(1)}
            aria-label="Next showcase card"
            className="w-[38px] h-[38px] rounded-full bg-[#F4F4F5] hover:bg-[#E5E5E7] active:scale-95 text-[#111111] flex items-center justify-center transition-all cursor-pointer"
          >
            <ArrowRight size={16} />
          </button>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              scrollTo('#projects', { offset: -20 });
            }}
            className="text-[13px] font-medium text-[#555555] hover:text-[#111111] transition-colors cursor-pointer"
          >
            See it work
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onOpenBrief({ referenceProject: activeProject.title });
            }}
            className="bg-[#111111] text-white px-5 py-2.5 rounded-full text-[13px] font-medium hover:opacity-90 active:scale-95 transition-all cursor-pointer"
          >
            Start a project
          </button>
        </div>
      </div>
    </section>
  );
}
