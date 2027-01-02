import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { DELIVERY_ARC_COPY } from '../../data/stages';
import { NutzyMascot, type MascotMood } from '../mascot/NutzyMascot';

gsap.registerPlugin(ScrollTrigger);

interface DeliveryArcDarkProps {
  onDarkPolarityChange: (isDark: boolean) => void;
}

export function DeliveryArcDark({ onDarkPolarityChange }: DeliveryArcDarkProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const progressPathRef = useRef<SVGPathElement>(null);
  const gradientRef = useRef<SVGLinearGradientElement>(null);
  const mascotWrapRef = useRef<HTMLDivElement>(null);

  const [typedCount, setTypedCount] = useState(0);
  const [daysLeft, setDaysLeft] = useState(42);
  const [mascotMood, setMascotMood] = useState<MascotMood>('zen');
  const [isRunning, setIsRunning] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const sync = () => setIsMobile(window.innerWidth < 640);
    sync();
    window.addEventListener('resize', sync);
    return () => window.removeEventListener('resize', sync);
  }, []);

  useGSAP(
    () => {
      const section = sectionRef.current;
      const content = contentRef.current;
      const path = progressPathRef.current;
      const grad = gradientRef.current;
      const mascotWrap = mascotWrapRef.current;
      if (!section || !content || !path || !grad || !mascotWrap) return;

      const totalLength = path.getTotalLength();
      path.style.strokeDasharray = `${totalLength}`;
      path.style.strokeDashoffset = `${totalLength}`;

      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      let darkActive = false;

      const setDark = (next: boolean) => {
        if (next !== darkActive) {
          darkActive = next;
          onDarkPolarityChange(next);
        }
      };

      let lastTyped = -1;
      let lastDays = -1;
      let lastMood: MascotMood = 'zen';
      let lastRunning = false;

      // Pure direct-DOM transform updates for 60/120fps silky smooth arc flight
      const applyProgress = (rawP: number) => {
        const p = Math.max(0, Math.min(1, rawP));

        // 0.00 -> 0.58: Full arc flight (42 -> 0 days left) finishes right as Section 8's curved white dome enters the bottom of viewport!
        // 0.58 -> 1.00: Section 7 stays pinned beneath Section 8's rising white horizon dome so there is ZERO blank white gap!
        const arcP = Math.max(0, Math.min(1, p / 0.58));

        path.style.strokeDashoffset = `${totalLength * (1 - arcP)}`;

        const dist = arcP * totalLength;
        const pt = path.getPointAtLength(dist);
        const delta = 3;
        const ptA = path.getPointAtLength(Math.max(0, dist - delta));
        const ptB = path.getPointAtLength(Math.min(totalLength, dist + delta));
        const angleDeg = (Math.atan2(ptB.y - ptA.y, ptB.x - ptA.x) * 180) / Math.PI;

        // Dynamic rainbow comet gradient locked right behind the acorn's live X position
        const x1 = 60;
        const x2 = Math.max(x1 + 20, pt.x);
        grad.setAttribute('x1', String(x1));
        grad.setAttribute('x2', String(x2));

        // Smooth perspective shrink across the horizon: big (1.16) on left -> mid (0.72) at apex -> sleek comet (0.36) on right dot!
        const scale = 1.16 - arcP * 0.8;
        const xPct = (pt.x / 1000) * 100;
        const yPct = (pt.y / 300) * 100;
        const tilt = angleDeg * 0.62;

        mascotWrap.style.left = `${xPct}%`;
        mascotWrap.style.top = `${yPct}%`;
        mascotWrap.style.transform = `translate3d(-50%, -82%, 0) rotate(${tilt.toFixed(2)}deg) scale(${scale.toFixed(3)})`;

        // Flip top pill navbar cleanly back to light mode right as Section 8's rising white dome crosses the top header
        if (p > 0.88) {
          setDark(false);
        } else if (p > 0.01) {
          setDark(true);
        }

        const nextChars = Math.floor(arcP * DELIVERY_ARC_COPY.length);
        if (nextChars !== lastTyped) {
          lastTyped = nextChars;
          setTypedCount(nextChars);
        }

        const nextDays = Math.max(0, Math.round((1 - arcP) * 42));
        if (nextDays !== lastDays) {
          lastDays = nextDays;
          setDaysLeft(nextDays);
        }

        const nextMood: MascotMood =
          arcP < 0.04 ? 'zen' : nextDays === 0 ? 'happy' : 'focused';
        if (nextMood !== lastMood) {
          lastMood = nextMood;
          setMascotMood(nextMood);
        }

        const nextRunning = arcP > 0.03 && arcP < 0.98;
        if (nextRunning !== lastRunning) {
          lastRunning = nextRunning;
          setIsRunning(nextRunning);
        }
      };

      const entryWashTween = gsap.fromTo(
        section,
        { backgroundColor: '#FFFFFF' },
        {
          backgroundColor: '#0A0A0C',
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            start: 'top 76%',
            end: 'top 10%',
            scrub: true,
          },
        },
      );

      const contentRevealTween = gsap.fromTo(
        content,
        { opacity: 0, y: 20 },
        {
          opacity: 1,
          y: 0,
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            start: 'top 40%',
            end: 'top 4%',
            scrub: true,
          },
        },
      );

      const polaritySt = ScrollTrigger.create({
        trigger: section,
        start: 'top 25%',
        end: 'bottom 110vh',
        onEnter: () => setDark(true),
        onEnterBack: () => setDark(true),
        onLeave: () => setDark(false),
        onLeaveBack: () => setDark(false),
      });

      if (prefersReduced) {
        section.style.backgroundColor = '#0A0A0C';
        content.style.opacity = '1';
        applyProgress(0.58);
        return () => {
          entryWashTween.kill();
          contentRevealTween.kill();
          polaritySt.kill();
        };
      }

      const scrubSt = ScrollTrigger.create({
        trigger: section,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.55,
        onUpdate: (self) => applyProgress(self.progress),
        onRefresh: (self) => applyProgress(self.progress),
      });

      applyProgress(0);

      return () => {
        entryWashTween.kill();
        contentRevealTween.kill();
        polaritySt.kill();
        scrubSt.kill();
        setDark(false);
      };
    },
    { scope: sectionRef },
  );

  const visibleText = DELIVERY_ARC_COPY.slice(0, typedCount);

  return (
    <section
      id="delivery-arc"
      ref={sectionRef}
      className="relative h-[250vh] md:h-[310vh] text-white z-10"
      style={{ backgroundColor: '#0A0A0C' }}
    >
      <div className="sticky top-0 h-[100svh] flex flex-col items-center justify-between pt-20 pb-12 md:py-24 px-4 sm:px-6 overflow-hidden">
        <div
          ref={contentRef}
          className="relative z-10 w-full h-full flex flex-col items-center justify-between will-change-transform"
        >
          {/* Top Label */}
          <p className="text-[13px] text-white/60 tracking-wide font-medium">
            Six weeks, one squad
          </p>

          {/* Wide Semicircular Rainbow Progress Arc + Perspective Arc-Riding Acorn + Left-Aligned Typing */}
          <div className="relative w-[min(940px,92vw)] flex flex-col items-center">
            <div className="relative w-full aspect-[1000/300]">
              <svg
                viewBox="0 0 1000 300"
                className="w-full h-full overflow-visible"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient
                    ref={gradientRef}
                    id="arcRainbow"
                    gradientUnits="userSpaceOnUse"
                    x1="60"
                    y1="0"
                    x2="80"
                    y2="0"
                  >
                    <stop offset="0%" stopColor="#FFFFFF" />
                    <stop offset="68%" stopColor="#FFFFFF" />
                    <stop offset="78%" stopColor="#93C5FD" />
                    <stop offset="86%" stopColor="#5EEAD4" />
                    <stop offset="94%" stopColor="#FBBF24" />
                    <stop offset="100%" stopColor="#FB7185" />
                  </linearGradient>
                </defs>

                {/* Subtle unlit arc track */}
                <path
                  d="M 60 270 Q 500 -40 940 270"
                  fill="none"
                  stroke="rgba(255,255,255,0.14)"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />

                {/* Illuminated white-to-rainbow comet progress stroke */}
                <path
                  ref={progressPathRef}
                  d="M 60 270 Q 500 -40 940 270"
                  fill="none"
                  stroke="url(#arcRainbow)"
                  strokeWidth="3.4"
                  strokeLinecap="round"
                />

                {/* Right endpoint white dot */}
                <circle cx="940" cy="270" r="3.5" fill="#FFFFFF" />
                <circle cx="940" cy="270" r="8" fill="rgba(255,255,255,0.14)" />
              </svg>

              {/* Arc-Riding Perspective-Shrinking Acorn Mascot */}
              <div
                ref={mascotWrapRef}
                className="absolute z-20 pointer-events-none will-change-transform origin-center"
                style={{
                  left: '6%',
                  top: '90%',
                  transform: 'translate3d(-50%, -82%, 0) scale(1.16)',
                }}
              >
                <NutzyMascot
                  size={isMobile ? 84 : 130}
                  mood={mascotMood}
                  activity={isRunning ? 'running' : 'idle'}
                  excited={isRunning}
                  darkSurface
                  trackCursor={false}
                  lookDirection={{ x: 0.78, y: 0.08 }}
                />
              </div>
            </div>

            {/* Centered container with LEFT-ALIGNED live typing */}
            <div className="-mt-2 sm:-mt-16 md:-mt-28 w-full max-w-[540px] min-h-[96px] sm:min-h-[104px] flex items-start justify-start px-3 sm:px-4 z-10">
              <p className="text-left text-[18px] sm:text-[26px] md:text-[31px] font-normal leading-[1.35] tracking-[-0.02em] text-white">
                <span>{visibleText}</span>
                <span
                  className="inline-block w-[2px] h-[1.05em] bg-white ml-0.5 align-[-0.14em] animate-caret"
                  aria-hidden="true"
                />
              </p>
            </div>
          </div>

          {/* Bottom Live Countdown */}
          <div className="flex items-baseline justify-center tabular-nums">
            <span className="text-[38px] md:text-[42px] font-medium text-white leading-none">
              {daysLeft}
            </span>
            <span className="text-[13px] text-white/45 ml-2.5">
              {daysLeft === 0 ? 'days · launched' : 'days left'}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
