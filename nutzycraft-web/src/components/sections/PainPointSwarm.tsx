import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { PAIN_POINT_PILLS } from '../../data/stages';
import { NutzyMascot, type MascotActivity, type MascotMood } from '../mascot/NutzyMascot';

gsap.registerPlugin(ScrollTrigger);

export function PainPointSwarm() {
  const sectionRef = useRef<HTMLElement>(null);
  const leftTextRef = useRef<HTMLDivElement>(null);
  const rightTextRef = useRef<HTMLDivElement>(null);
  const mascotWrapRef = useRef<HTMLDivElement>(null);
  const pillRefs = useRef<(HTMLDivElement | null)[]>([]);

  const [fillLevel, setFillLevel] = useState(0);
  const [mood, setMood] = useState<MascotMood>('happy');
  const [activity, setActivity] = useState<MascotActivity>('idle');
  const [lookUp, setLookUp] = useState(false);
  const [isExcited, setIsExcited] = useState(false);
  const [mascotSize, setMascotSize] = useState(220);

  useEffect(() => {
    const updateSize = () => {
      setMascotSize(window.innerWidth < 640 ? 156 : 220);
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  useGSAP(
    () => {
      const section = sectionRef.current;
      const leftText = leftTextRef.current;
      const rightText = rightTextRef.current;
      const mascotWrap = mascotWrapRef.current;
      if (!section || !leftText || !rightText || !mascotWrap) return;

      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (prefersReduced) {
        setFillLevel(45);
        setMood('idle');
        return;
      }

      const updateScene = (p: number) => {
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const isMobile = vw < 768;

        // Stage 1 (0.00 -> 0.24): Giant 220px mascot rises up dramatically from bottom while splitting both phrases wide apart (matches f_12 -> f_13 -> f_14)
        const s1 = Math.max(0, Math.min(1, p / 0.24));
        const ease1 = 1 - Math.pow(1 - s1, 3);
        const spreadX = (isMobile ? vw * 0.26 : vw * 0.34) * ease1;

        const mascotStartY = vh * 0.58;
        const mascotRestY = isMobile ? vh * 0.24 : vh * 0.27;
        const mascotY = mascotStartY + (mascotRestY - mascotStartY) * ease1;

        leftText.style.transform = `translate3d(${-spreadX}px, 0, 0)`;
        rightText.style.transform = `translate3d(${spreadX}px, 0, 0)`;

        // Stage 3 absorption pulse: mascot visibly swells slightly as it gulps down all 10 pills (matches f_17 -> f_18)
        const s3 = Math.max(0, Math.min(1, (p - 0.60) / 0.38));
        const gulpWave = s3 > 0 && s3 < 0.96 ? Math.sin(s3 * Math.PI * 10) * 0.045 : 0;
        const mascotScaleX = 1 + s3 * 0.08 + gulpWave;
        const mascotScaleY = 1 + s3 * 0.08 - gulpWave * 0.8;
        const mascotWiggle = s3 > 0 && s3 < 0.96 ? Math.sin(s3 * Math.PI * 10) * 4 : 0;

        mascotWrap.style.opacity = String(Math.min(1, s1 * 1.8));
        mascotWrap.style.transform = `translate3d(0, ${mascotY}px, 0) scale(${mascotScaleX}, ${mascotScaleY}) rotate(${mascotWiggle}deg)`;

        // Mood, gaze & lively activity transitions
        if (p < 0.23) {
          setMood('happy');
          setActivity('idle');
          setLookUp(false);
          setIsExcited(true);
        } else if (p < 0.60) {
          setMood('curious');
          setActivity('idle');
          setLookUp(true);
          setIsExcited(false);
        } else if (p < 0.96) {
          setMood('surprised');
          setActivity('gulping');
          setLookUp(true);
          setIsExcited(true);
        } else {
          setMood('happy');
          setActivity('idle');
          setLookUp(false);
          setIsExcited(false);
        }

        // Fill level climbs boldly 0% -> 56% across Stage 3 so dark glossy liquid meniscus is unmistakable
        const nextFill = Math.round(s3 * 56);
        setFillLevel((prev) => (prev === nextFill ? prev : nextFill));

        // Stage 2 (0.24 -> 0.60): Clean organized 2-column stack pops sequentially in center gap (matches f_14 -> f_16)
        // Stage 3 (0.60 -> 1.00): Pills tumble & tilt downward one-by-one straight into the mascot's top (matches f_17 -> f_18)
        const xScale = isMobile ? 0.52 : 1;
        const yScale = isMobile ? 0.72 : 1;
        const targetAbsorbY = mascotRestY - (isMobile ? 20 : 32);

        PAIN_POINT_PILLS.forEach((pill, i) => {
          const el = pillRefs.current[i];
          if (!el) return;

          const appearStart = 0.22 + i * 0.032;
          const appearEnd = appearStart + 0.085;
          const appearT = Math.max(0, Math.min(1, (p - appearStart) / (appearEnd - appearStart)));
          const appearEase = 1 - Math.pow(1 - appearT, 3);

          const absorbStart = 0.60 + i * 0.03;
          const absorbEnd = absorbStart + 0.14;
          const absorbT = Math.max(0, Math.min(1, (p - absorbStart) / (absorbEnd - absorbStart)));
          const absorbEase = absorbT * absorbT * (3 - 2 * absorbT);

          const cloudX = pill.xOffset * xScale;
          const cloudY = pill.yOffset * yScale;

          if (appearT <= 0.001) {
            el.style.opacity = '0';
            el.style.transform = `translate3d(${cloudX}px, ${cloudY + 18}px, 0) scale(0.72)`;
            return;
          }

          if (absorbT <= 0.001) {
            el.style.opacity = String(appearEase);
            const curScale = 0.76 + 0.24 * appearEase;
            const curY = cloudY + (1 - appearEase) * 20;
            el.style.transform = `translate3d(${cloudX}px, ${curY}px, 0) rotate(${pill.rotate}deg) scale(${curScale})`;
          } else {
            // Tumble & tilt playfully downward into the giant mascot's head (matches f_18)
            const curX = cloudX * (1 - absorbEase);
            const arcLift = Math.sin(absorbEase * Math.PI) * -22;
            const curY = cloudY + (targetAbsorbY - cloudY) * absorbEase + arcLift;
            const curScale = 1 - absorbEase * 0.82;
            const curRot = pill.rotate + (i % 2 === 0 ? 1 : -1) * absorbEase * 18;
            const curOpacity = Math.max(0, 1 - absorbEase * 1.12);
            el.style.opacity = String(curOpacity);
            el.style.transform = `translate3d(${curX}px, ${curY}px, 0) rotate(${curRot}deg) scale(${curScale})`;
          }
        });
      };

      const st = ScrollTrigger.create({
        trigger: section,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.35,
        onUpdate: (self) => updateScene(self.progress),
        onRefresh: (self) => updateScene(self.progress),
      });

      updateScene(0);

      return () => {
        st.kill();
      };
    },
    { scope: sectionRef },
  );

  return (
    <section
      ref={sectionRef}
      className="relative h-[195vh] md:h-[280vh] bg-white"
    >
      <div className="sticky top-0 h-screen flex items-center justify-center overflow-hidden bg-white px-4">
        {/* Split-Text Row */}
        <div className="relative w-full max-w-6xl mx-auto flex items-center justify-center">
          {/* Left Text Block */}
          <div
            ref={leftTextRef}
            className="text-right pr-5 sm:pr-8 md:pr-12 will-change-transform z-10"
          >
            <h2
              className="font-medium tracking-[-0.03em] leading-[1.12] text-[#111111] whitespace-nowrap"
              style={{ fontSize: 'clamp(1.35rem, 3.4vw, 3.15rem)' }}
            >
              Everything your
              <br />
              business needs
            </h2>
          </div>

          {/* Right Text Block */}
          <div
            ref={rightTextRef}
            className="text-left pl-5 sm:pl-8 md:pl-12 will-change-transform z-10"
          >
            <h2
              className="font-medium tracking-[-0.03em] leading-[1.12] text-[#111111] whitespace-nowrap"
              style={{ fontSize: 'clamp(1.35rem, 3.4vw, 3.15rem)' }}
            >
              right now
            </h2>
          </div>

          {/* 10 Clean Organized Notification Pills */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
            {PAIN_POINT_PILLS.map((pill, idx) => (
              <div
                key={pill.id}
                ref={(el) => {
                  pillRefs.current[idx] = el;
                }}
                style={{ opacity: 0 }}
                className="absolute bg-[#F4F4F5] border border-black/[0.05] rounded-xl px-3 py-2 sm:px-4 sm:py-2.5 text-[11.5px] sm:text-[13px] shadow-xs whitespace-nowrap will-change-transform"
              >
                <span className="font-semibold text-[#111111] mr-1.5">
                  {pill.label}
                </span>
                <span className="text-[#6B7280]">{pill.detail}</span>
              </div>
            ))}
          </div>

          {/* Giant 220px Rising & Gulping Acorn Mascot */}
          <div
            ref={mascotWrapRef}
            style={{ opacity: 0 }}
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-30 will-change-transform"
          >
            <NutzyMascot
              size={mascotSize}
              mood={mood}
              activity={activity}
              fillLevel={fillLevel}
              excited={isExcited}
              interactive
              lookDirection={lookUp ? { x: 0, y: -0.95 } : null}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
