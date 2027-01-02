import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import { PROCESS_STAGES, type ProcessStageCard } from '../../data/stages';
import { soundEngine } from '../../utils/soundEngine';
import { ProjectMockupCard } from '../cards/ProjectMockupCard';
import { NutzyMascot, type MascotMood } from '../mascot/NutzyMascot';

gsap.registerPlugin(ScrollTrigger);

/**
 * CARD 1 — "Quiets the rest":
 * 3 overlapping mini windows (audio, workspace, route).
 * Hovering or clicking any window leaps the NutzyCraft acorn right onto its top rim,
 * snapping that window razor-sharp while the other two soften into gentle directional light.
 */
function QuietDemo() {
  const [focused, setFocused] = useState<'audio' | 'workspace' | 'route'>('audio');
  const [userInteracting, setUserInteracting] = useState(false);

  useEffect(() => {
    if (userInteracting) return;
    const order: ('audio' | 'workspace' | 'route')[] = ['audio', 'workspace', 'route'];
    const id = window.setInterval(() => {
      setFocused((cur) => order[(order.indexOf(cur) + 1) % order.length]);
    }, 3000);
    return () => window.clearInterval(id);
  }, [userInteracting]);

  const cards: {
    id: 'audio' | 'workspace' | 'route';
    posClass: string;
  }[] = [
    {
      id: 'audio',
      posClass: 'top-10 sm:top-14 left-2 sm:left-7 w-[148px] sm:w-[214px] h-[102px] sm:h-[144px]',
    },
    {
      id: 'workspace',
      posClass: 'top-[34%] sm:top-[38%] right-2 sm:right-6 w-[148px] sm:w-[216px] h-[102px] sm:h-[144px]',
    },
    {
      id: 'route',
      posClass: 'bottom-4 sm:bottom-5 left-4 sm:left-16 w-[148px] sm:w-[212px] h-[100px] sm:h-[138px]',
    },
  ];

  return (
    <LayoutGroup id="process-card-1-quiet">
      <div
        className="relative w-full h-full min-h-[258px] sm:min-h-[365px] select-none"
        onMouseEnter={() => setUserInteracting(true)}
        onMouseLeave={() => setUserInteracting(false)}
      >
        {cards.map((item) => {
          const isActive = focused === item.id;
          return (
            <motion.button
              key={item.id}
              type="button"
              onMouseEnter={() => {
                if (focused !== item.id) {
                  setFocused(item.id);
                  soundEngine.playHover();
                }
              }}
              onClick={() => {
                setFocused(item.id);
                soundEngine.playWhoosh();
              }}
              animate={{
                scale: isActive ? 1.03 : 0.94,
                zIndex: isActive ? 20 : 5,
              }}
              transition={{ type: 'spring', stiffness: 300, damping: 24 }}
              className={`absolute ${item.posClass} cursor-pointer focus:outline-none text-left`}
              aria-label={`Focus ${item.id} window`}
            >
              {/* Leaping Acorn perched cleanly above the card's top rim without covering inner labels */}
              {isActive && (
                <motion.div
                  layoutId="process-quiet-mascot"
                  transition={{ type: 'spring', stiffness: 320, damping: 23 }}
                  className="absolute -top-16 left-1/2 -translate-x-1/2 z-30 pointer-events-none"
                >
                  <NutzyMascot size={86} mood="idle" excited />
                </motion.div>
              )}

              <div
                className={`w-full h-full transition-all duration-300 ${
                  isActive ? 'opacity-100' : 'fx-grid-blur opacity-65'
                }`}
              >
                <ProjectMockupCard id={item.id} variant="mini" />
              </div>
            </motion.button>
          );
        })}

        <span className="absolute bottom-1.5 right-3 text-[11px] text-[#9CA3AF] pointer-events-none">
          Hover or click a window
        </span>
      </div>
    </LayoutGroup>
  );
}

/**
 * CARD 2 — "Holds every detail":
 * Incoming requirement pills arc smoothly from top-left into the acorn,
 * triggering a gulp squish, soft ripple pulse, and rising obsidian liquid level (0 -> 60%).
 */
function HoldDemo() {
  const incoming = [
    { tag: 'Client', text: 'API schema v2' },
    { tag: 'UI', text: 'Checkout flow' },
    { tag: 'Ops', text: 'Staging envs' },
    { tag: 'QA', text: 'Mobile audit' },
  ];

  const [step, setStep] = useState(0);
  const [gulping, setGulping] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => {
      setStep((cur) => (cur + 1) % (incoming.length + 1));
    }, 1600);
    return () => window.clearInterval(id);
  }, [incoming.length]);

  useEffect(() => {
    if (step === 0) return;
    setGulping(true);
    const t = window.setTimeout(() => setGulping(false), 560);
    return () => window.clearTimeout(t);
  }, [step]);

  const fillLevel = step * 15;
  const activePill = step > 0 ? incoming[(step - 1) % incoming.length] : incoming[0];

  return (
    <div className="relative w-full h-full min-h-[340px] flex items-center justify-center overflow-hidden">
      <AnimatePresence mode="wait">
        {step > 0 && (
          <motion.div
            key={`hold-pill-${step}`}
            initial={{ x: -200, y: -95, opacity: 0, scale: 0.92, rotate: -4 }}
            animate={{
              x: [-200, -86, 28],
              y: [-95, -66, -4],
              opacity: [0, 1, 1, 0],
              scale: [0.92, 1, 0.84, 0.2],
              rotate: [-4, 0, 8],
            }}
            transition={{ duration: 1.15, ease: [0.22, 1, 0.36, 1] }}
            className="absolute bg-[#F4F4F5] border border-black/[0.06] rounded-xl px-4 py-2.5 text-[13px] shadow-xs whitespace-nowrap z-10 pointer-events-none"
          >
            <span className="font-semibold text-[#111111]">{activePill.tag}</span>
            <span className="mx-1.5 text-[#9CA3AF]">·</span>
            <span className="text-[#6B7280]">{activePill.text}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Soft gulp ripple ring */}
      <AnimatePresence>
        {gulping && (
          <motion.div
            key={`gulp-ring-${step}`}
            initial={{ scale: 0.7, opacity: 0.35 }}
            animate={{ scale: 1.55, opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.55, ease: 'easeOut' }}
            className="absolute ml-8 sm:ml-16 w-32 h-32 rounded-full border-2 border-[#111111]/15 pointer-events-none"
          />
        )}
      </AnimatePresence>

      <motion.div
        animate={
          gulping
            ? { scaleX: [1, 1.14, 0.94, 1], scaleY: [1, 0.88, 1.08, 1] }
            : { scaleX: 1, scaleY: 1 }
        }
        transition={{ duration: 0.52, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-20 ml-8 sm:ml-16"
      >
        <NutzyMascot
          size={164}
          mood={gulping ? 'zen' : 'idle'}
          fillLevel={fillLevel}
          activity={gulping ? 'gulping' : 'idle'}
          excited={gulping}
          interactive
          lookDirection={{ x: -0.75, y: -0.25 }}
        />
      </motion.div>

      <span className="absolute bottom-2.5 right-4 text-[11.5px] font-medium text-[#9CA3AF] tabular-nums">
        {step} / {incoming.length} specs held
      </span>
    </div>
  );
}

/**
 * CARD 3 — "Lets the right talent in":
 * Gray noise pills are gently stopped on the left; solid black VIP talent pills
 * make the acorn stretch tall & smile happily (⌒ ⌒) while the VIP pill passes straight through!
 */
function TalentDemo() {
  const queue = [
    { id: 'noise-1', vip: false, tag: 'Cold pitch', text: 'Generic template spam' },
    { id: 'vip-1', vip: true, tag: 'Senior AI Lead', text: 'Assigned to your stack' },
    { id: 'noise-2', vip: false, tag: 'Unvetted bid', text: 'Anonymous freelancer' },
    { id: 'vip-2', vip: true, tag: 'Principal Dev', text: 'Client is on the line' },
  ];

  const [idx, setIdx] = useState(1);
  const current = queue[idx];
  const [phase, setPhase] = useState<'approach' | 'passing' | 'done'>('approach');

  useEffect(() => {
    setPhase('approach');
    const t1 = window.setTimeout(() => setPhase('passing'), 460);
    const t2 = window.setTimeout(() => setPhase('done'), 1680);
    const t3 = window.setTimeout(() => {
      setIdx((c) => (c + 1) % queue.length);
    }, 2500);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [idx, queue.length]);

  const isVipStretch = current.vip && phase === 'passing';
  const isBlocking = !current.vip && phase === 'passing';

  const mood: MascotMood = isVipStretch
    ? 'happy'
    : isBlocking
      ? 'focused'
      : 'idle';

  return (
    <div className="relative w-full h-full min-h-[340px] flex items-center justify-center overflow-hidden">
      <AnimatePresence mode="wait">
        <motion.div
          key={`${current.id}-${idx}`}
          initial={{ x: -240, opacity: 0 }}
          animate={
            current.vip
              ? {
                  x: [-240, -74, 130, 260],
                  opacity: [0, 1, 1, 0],
                }
              : {
                  x: [-240, -96, -125],
                  opacity: [0, 1, 0],
                  scale: [0.96, 1, 0.82],
                }
          }
          transition={{
            duration: current.vip ? 2.15 : 1.5,
            ease: 'easeInOut',
          }}
          className={`absolute rounded-2xl px-4 py-2.5 text-[13px] whitespace-nowrap z-10 pointer-events-none ${
            current.vip
              ? 'bg-[#111111] text-white shadow-lg font-medium'
              : 'bg-[#F4F4F5] text-[#6B7280] border border-black/[0.05]'
          }`}
        >
          <span className={current.vip ? 'font-semibold text-white' : 'font-semibold text-[#111111]'}>
            {current.tag}
          </span>
          <span className="mx-1.5 opacity-55">·</span>
          <span>{current.text}</span>
        </motion.div>
      </AnimatePresence>

      <motion.div
        animate={
          isVipStretch
            ? { scaleY: 1.24, scaleX: 0.9, y: -10 }
            : isBlocking
              ? { scaleY: 0.92, scaleX: 1.1, y: 4 }
              : { scaleY: 1, scaleX: 1, y: 0 }
        }
        transition={{ type: 'spring', stiffness: 300, damping: 18 }}
        className="relative z-20"
      >
        <NutzyMascot
          size={168}
          mood={mood}
          excited={isVipStretch}
          interactive
          lookDirection={
            phase === 'approach'
              ? { x: -0.8, y: 0 }
              : phase === 'done' && current.vip
                ? { x: 0.85, y: 0 }
                : null
          }
        />
      </motion.div>

      <span className="absolute bottom-2.5 right-4 text-[11.5px] font-medium text-[#9CA3AF]">
        {current.vip ? 'Priority talent passes straight through' : 'Noise stays outside'}
      </span>
    </div>
  );
}

/**
 * CARD 4 — "Knows when to ship deep":
 * The acorn physically leans sideways against the floating Staging chip
 * and shoves it rightward along a live sprint progress bar.
 */
function ShipDemo() {
  const [pushed, setPushed] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => {
      setPushed((p) => !p);
    }, 2600);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="relative w-full h-full min-h-[340px] flex flex-col items-center justify-center px-6 sm:px-10 select-none">
      <div className="relative w-full max-w-[380px] h-[165px] flex items-end justify-center pb-5">
        <motion.div
          animate={{
            x: pushed ? -14 : -94,
            rotate: pushed ? 15 : 0,
            scaleX: pushed ? 1.07 : 1,
            scaleY: pushed ? 0.94 : 1,
          }}
          transition={{ type: 'spring', stiffness: 165, damping: 20 }}
          className="relative z-20"
        >
          <NutzyMascot
            size={142}
            mood={pushed ? 'focused' : 'zen'}
            activity={pushed ? 'running' : 'idle'}
            excited={pushed}
            interactive
            lookDirection={{ x: 0.9, y: 0.1 }}
          />
        </motion.div>

        <motion.div
          animate={{
            x: pushed ? 18 : -54,
          }}
          transition={{ type: 'spring', stiffness: 165, damping: 20 }}
          className="relative z-10 -ml-3 mb-2 bg-[#F5F5F7] border border-black/[0.07] rounded-2xl px-4 py-3 shadow-sm min-w-[116px]"
        >
          <p className="text-[11px] font-medium text-[#6B7280]">Staging</p>
          <p className="text-[22px] font-semibold text-[#111111] leading-tight tabular-nums mt-0.5">
            {pushed ? 'v1.5' : 'v1.4'}
          </p>
        </motion.div>
      </div>

      <div className="w-full max-w-[360px] h-[6px] rounded-full bg-[#ECECEF] overflow-hidden">
        <motion.div
          animate={{ width: pushed ? '68%' : '32%' }}
          transition={{ type: 'spring', stiffness: 145, damping: 22 }}
          className="h-full rounded-full bg-[#111111]"
        />
      </div>
    </div>
  );
}

/**
 * CARD 5 — "Gives it all back":
 * Acorn starts 58% full and visibly drains step-by-step (58 -> 38 -> 18 -> 0%)
 * as 3 prioritized handover cards pop out sequentially below it.
 */
function HandoverDemo() {
  const [releasedCount, setReleasedCount] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setReleasedCount((c) => (c >= 3 ? 0 : c + 1));
    }, 1550);
    return () => window.clearInterval(id);
  }, []);

  const fillLevels = [58, 38, 18, 0];
  const currentFill = fillLevels[releasedCount];

  const cards = [
    {
      title: 'Live in production',
      subtitle: '18 modules verified · 100% IP handover',
      dark: true,
    },
    {
      title: 'Cloud & CI/CD docs',
      subtitle: 'Full GitHub repo, domains & deployment guides',
      dark: false,
    },
    {
      title: '30-day warranty',
      subtitle: 'Stability monitoring active, zero surprises',
      dark: false,
    },
  ];

  return (
    <div className="relative w-full h-full min-h-[345px] flex flex-col items-center justify-start pt-2 px-4">
      <motion.div
        animate={
          releasedCount > 0
            ? { y: [0, -8, 0], scaleX: [1, 1.08, 1], scaleY: [1, 0.92, 1] }
            : { y: 0 }
        }
        transition={{ duration: 0.4 }}
        key={releasedCount}
        className="z-20"
      >
        <NutzyMascot
          size={136}
          fillLevel={currentFill}
          mood={releasedCount === 3 ? 'happy' : 'idle'}
          excited={releasedCount === 3}
          interactive
        />
      </motion.div>

      <div className="w-full max-w-[340px] space-y-2 mt-2">
        {cards.map((card, idx) => {
          const visible = idx < releasedCount;
          return (
            <motion.div
              key={card.title}
              initial={false}
              animate={
                visible
                  ? { opacity: 1, y: 0, scale: 1 }
                  : { opacity: 0, y: -20, scale: 0.88 }
              }
              transition={{ type: 'spring', stiffness: 320, damping: 24 }}
              className={`rounded-2xl px-4 py-2.5 text-left ${
                card.dark
                  ? 'bg-[#0B0B0D] text-white shadow-md'
                  : 'bg-[#F5F5F7] text-[#111111] border border-black/[0.05]'
              }`}
            >
              <p className="text-[13px] font-semibold leading-snug">{card.title}</p>
              <p
                className={`text-[11.5px] leading-snug mt-0.5 ${
                  card.dark ? 'text-white/65' : 'text-[#6B7280]'
                }`}
              >
                {card.subtitle}
              </p>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

function StageDemo({ type }: { type: ProcessStageCard['demoType'] }) {
  if (type === 'quiet') return <QuietDemo />;
  if (type === 'hold') return <HoldDemo />;
  if (type === 'talent') return <TalentDemo />;
  if (type === 'ship') return <ShipDemo />;
  return <HandoverDemo />;
}

const STICKY_TOPS_DESKTOP = [88, 98, 108, 118, 128];
const STICKY_TOPS_MOBILE = [68, 76, 84, 92, 100];

export function ProcessStack() {
  const containerRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const sync = () => setIsMobile(window.innerWidth < 768);
    sync();
    window.addEventListener('resize', sync);
    return () => window.removeEventListener('resize', sync);
  }, []);

  const stickyTops = isMobile ? STICKY_TOPS_MOBILE : STICKY_TOPS_DESKTOP;

  useGSAP(
    () => {
      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (prefersReduced) return;

      const triggers: ScrollTrigger[] = [];

      // Pure crisp white stacked-deck scaling (NO GSAP filter:brightness which caused black/gray flash from filter:none!)
      for (let i = 0; i < PROCESS_STAGES.length - 1; i++) {
        const currentCard = cardRefs.current[i];
        const nextCard = cardRefs.current[i + 1];
        if (!currentCard || !nextCard) continue;

        const targetScale = 0.962 - (PROCESS_STAGES.length - 2 - i) * 0.005;
        const tween = gsap.fromTo(
          currentCard,
          { scale: 1, y: 0 },
          {
            scale: targetScale,
            y: -6,
            ease: 'none',
            scrollTrigger: {
              trigger: nextCard,
              start: 'top 82%',
              end: `top ${stickyTops[i + 1] + 16}px`,
              scrub: true,
            },
          },
        );
        if (tween.scrollTrigger) triggers.push(tween.scrollTrigger);
      }

      return () => {
        triggers.forEach((t) => t.kill());
      };
    },
    { scope: containerRef, dependencies: [isMobile] },
  );

  return (
    <section id="process" className="py-16 md:py-24 bg-white">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 text-center mb-10 md:mb-16">
        <h2 className="type-section text-[#111111]">
          One studio, five quiet jobs
        </h2>
      </div>

      <div
        ref={containerRef}
        className="max-w-5xl mx-auto px-4 sm:px-6 pb-16 md:pb-20 space-y-8 md:space-y-12"
      >
        {PROCESS_STAGES.map((stage, idx) => (
          <div
            key={stage.id}
            ref={(el) => {
              cardRefs.current[idx] = el;
            }}
            style={{
              top: `${stickyTops[idx]}px`,
              zIndex: idx + 1,
            }}
            className="sticky rounded-[24px] md:rounded-[28px] bg-white border border-[#E5E7EB] shadow-[0_14px_40px_-18px_rgba(0,0,0,0.08)] overflow-hidden grid grid-cols-1 md:grid-cols-12 md:min-h-[450px] origin-top will-change-transform"
          >
            {/* Left Info Panel */}
            <div className="md:col-span-5 bg-[#F5F5F7] p-5 sm:p-7 md:p-9 flex flex-col justify-between gap-4 md:gap-8">
              <div>
                <h3 className="type-card text-[#111111]">{stage.title}</h3>
                <p className="text-[13.5px] sm:text-[14.5px] text-[#6B7280] leading-[1.52] mt-2 md:mt-3">
                  {stage.description}
                </p>
              </div>

              <ul className="space-y-1.5 md:space-y-2 border-t border-black/[0.06] pt-3.5 md:pt-5">
                {stage.specs.map((spec) => (
                  <li
                    key={spec}
                    className="text-[12.5px] md:text-[13px] font-medium text-[#111111]/85 flex items-center gap-2"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-[#111111]/40 shrink-0" />
                    <span>{spec}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Right Interactive Visual Demo */}
            <div className="md:col-span-7 bg-white p-4 sm:p-5 md:p-7 min-h-[240px] sm:min-h-[280px] md:min-h-0 flex items-center justify-center relative overflow-hidden">
              <StageDemo type={stage.demoType} />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
