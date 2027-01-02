import { useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import {
  RESPONSIBILITY_COLUMNS,
  RESPONSIBILITY_ITEMS,
} from '../../data/stages';
import { soundEngine } from '../../utils/soundEngine';
import { NutzyMascot, type MascotActivity, type MascotMood } from '../mascot/NutzyMascot';

gsap.registerPlugin(ScrollTrigger);

interface PillDelta {
  dx: number;
  dy: number;
}

export function ResponsibilityBoard() {
  const sectionRef = useRef<HTMLElement>(null);
  const mascotSlotRef = useRef<HTMLDivElement>(null);
  const mascotAnimRef = useRef<HTMLDivElement>(null);
  const headingBeforeRef = useRef<HTMLHeadingElement>(null);
  const headingAfterRef = useRef<HTMLHeadingElement>(null);
  const colHeadingRefs = useRef<(HTMLParagraphElement | null)[]>([]);
  const pillRefs = useRef<(HTMLDivElement | null)[]>([]);

  const [fillLevel, setFillLevel] = useState(54);
  const [mood, setMood] = useState<MascotMood>('zen');
  const [activity, setActivity] = useState<MascotActivity>('idle');
  const [excited, setExcited] = useState(false);

  const seqById = new Map<string, number>();
  RESPONSIBILITY_ITEMS.forEach((item, idx) => seqById.set(item.id, idx));

  useGSAP(
    () => {
      const section = sectionRef.current;
      const mascotSlot = mascotSlotRef.current;
      const mascotAnim = mascotAnimRef.current;
      const headingBefore = headingBeforeRef.current;
      const headingAfter = headingAfterRef.current;
      if (!section || !mascotSlot || !mascotAnim || !headingBefore || !headingAfter) return;

      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (prefersReduced) {
        setFillLevel(0);
        setMood('happy');
        headingBefore.style.transform = 'translate3d(0, -110%, 0)';
        headingAfter.style.transform = 'translate3d(0, 0%, 0)';
        colHeadingRefs.current.forEach((el) => {
          if (el) el.style.opacity = '1';
        });
        pillRefs.current.forEach((el) => {
          if (el) {
            el.style.opacity = '1';
            el.style.transform = 'translate3d(0, 0, 0)';
          }
        });
        return;
      }

      let deltas: PillDelta[] = RESPONSIBILITY_ITEMS.map(() => ({ dx: 0, dy: -180 }));

      const measureDeltas = () => {
        const mRect = mascotSlot.getBoundingClientRect();
        const originX = mRect.left + mRect.width / 2;
        const originY = mRect.top + mRect.height * 0.72;

        deltas = RESPONSIBILITY_ITEMS.map((_, i) => {
          const el = pillRefs.current[i];
          if (!el) return { dx: 0, dy: -180 };
          const prevTransform = el.style.transform;
          el.style.transform = 'none';
          const pRect = el.getBoundingClientRect();
          el.style.transform = prevTransform;
          return {
            dx: originX - (pRect.left + pRect.width / 2),
            dy: originY - (pRect.top + pRect.height / 2),
          };
        });
      };

      measureDeltas();

      let lastFill = 54;
      let lastMood: MascotMood = 'zen';
      let lastActivity: MascotActivity = 'idle';
      let lastExcited = false;
      let lastEjectedCount = 0;

      // Trigger starts early ('top 80%') so the acorn swoops cleanly into view WHILE the curved white dome is rising over Section 7 — ZERO empty white screen!
      const applyProgress = (rawP: number) => {
        const p = Math.max(0, Math.min(1, rawP));
        const vw = window.innerWidth;

        // Stage 1 (0.00 -> 0.28): Acorn is ALREADY visible right inside the rising white dome, swooping cleanly from right -> dead-center with squash & zen eyes (matches e_04 -> e_06!)
        const s1 = Math.max(0, Math.min(1, p / 0.28));
        const ease1 = 1 - Math.pow(1 - s1, 3);
        const swoopX = (1 - ease1) * Math.min(360, vw * 0.34);

        const landSquash =
          s1 > 0.65 && p < 0.34
            ? Math.sin(((Math.min(p, 0.34) - 0.18) / 0.16) * Math.PI) * 0.16
            : 0;

        // Stage 2 (0.28 -> 0.84): Sequential one-by-one pill ejection from mascot belly + draining fillLevel (54 -> 0%)
        const ejectSpan = 0.56;
        const ejectP = Math.max(0, Math.min(1, (p - 0.28) / ejectSpan));
        const totalItems = RESPONSIBILITY_ITEMS.length;

        const burstWave =
          ejectP > 0 && ejectP < 0.98
            ? Math.sin(ejectP * Math.PI * totalItems) * 0.055
            : 0;

        const mScale = 0.62 + ease1 * 0.38;
        const mScaleX = mScale * (1 + landSquash + burstWave);
        const mScaleY = mScale * (1 - landSquash * 0.85 - burstWave * 0.85);
        const mRot = (1 - ease1) * -14 + burstWave * 45;

        mascotAnim.style.opacity = '1';
        mascotAnim.style.transform = `translate3d(${swoopX.toFixed(1)}px, 0, 0) scale(${mScaleX.toFixed(
          3,
        )}, ${mScaleY.toFixed(3)}) rotate(${mRot.toFixed(2)}deg)`;

        // Column headings fade in sequentially left -> center -> right
        colHeadingRefs.current.forEach((colEl, cIdx) => {
          if (!colEl) return;
          const start = 0.18 + cIdx * 0.05;
          const t = Math.max(0, Math.min(1, (p - start) / 0.08));
          colEl.style.opacity = String(t);
        });

        // Animate each of the 11 pills along a curved parabolic arc from the acorn's belly
        let currentEjected = 0;
        RESPONSIBILITY_ITEMS.forEach((_, idx) => {
          const el = pillRefs.current[idx];
          if (!el) return;

          const start = 0.28 + (idx / totalItems) * 0.44;
          const dur = 0.12;
          const t = Math.max(0, Math.min(1, (p - start) / dur));
          if (t > 0.08) currentEjected += 1;

          if (t <= 0.001) {
            const d = deltas[idx];
            el.style.opacity = '0';
            el.style.transform = `translate3d(${d.dx}px, ${d.dy}px, 0) scale(0.42)`;
            return;
          }

          const ease = 1 - Math.pow(1 - t, 3);
          const d = deltas[idx];
          const curX = d.dx * (1 - ease);
          const arcLift = Math.sin(ease * Math.PI) * -32;
          const curY = d.dy * (1 - ease) + arcLift;
          const curScale = 0.45 + 0.55 * ease;
          const tiltSign = d.dx > 20 ? -1 : d.dx < -20 ? 1 : idx % 2 === 0 ? -1 : 1;
          const curRot = (1 - ease) * 7 * tiltSign;

          el.style.opacity = String(Math.min(1, t * 3.5));
          el.style.transform = `translate3d(${curX.toFixed(1)}px, ${curY.toFixed(
            1,
          )}px, 0) rotate(${curRot.toFixed(2)}deg) scale(${curScale.toFixed(3)})`;
        });

        if (currentEjected > lastEjectedCount) {
          soundEngine.playPop();
        }
        lastEjectedCount = currentEjected;

        // Stage 3 (0.85 -> 0.97): Masked vertical slot-roll headline swap ("Here is what you manage" -> "Not much, as it turns out")
        const swapT = Math.max(0, Math.min(1, (p - 0.85) / 0.12));
        const swapEase = swapT * swapT * (3 - 2 * swapT);
        headingBefore.style.transform = `translate3d(0, ${(-swapEase * 110).toFixed(1)}%, 0)`;
        headingAfter.style.transform = `translate3d(0, ${((1 - swapEase) * 110).toFixed(1)}%, 0)`;

        const nextFill = Math.round((1 - ejectP) * 54);
        if (nextFill !== lastFill) {
          lastFill = nextFill;
          setFillLevel(nextFill);
        }

        const nextMood: MascotMood =
          p < 0.29 ? 'zen' : p > 0.86 ? 'happy' : 'idle';
        if (nextMood !== lastMood) {
          lastMood = nextMood;
          setMood(nextMood);
        }

        const nextActivity: MascotActivity =
          ejectP > 0.02 && ejectP < 0.96 ? 'gulping' : 'idle';
        if (nextActivity !== lastActivity) {
          lastActivity = nextActivity;
          setActivity(nextActivity);
        }

        const nextExcited = (ejectP > 0.02 && ejectP < 0.96) || p > 0.88;
        if (nextExcited !== lastExcited) {
          lastExcited = nextExcited;
          setExcited(nextExcited);
        }
      };

      const st = ScrollTrigger.create({
        trigger: section,
        start: 'top 80%',
        end: 'bottom bottom',
        scrub: 0.45,
        onUpdate: (self) => applyProgress(self.progress),
        onRefresh: (self) => {
          measureDeltas();
          applyProgress(self.progress);
        },
      });

      let alive = true;
      const onResize = () => {
        if (!alive) return;
        measureDeltas();
        applyProgress(st.progress);
      };
      window.addEventListener('resize', onResize);
      if (document.fonts && document.fonts.ready) {
        void document.fonts.ready.then(onResize);
      }

      applyProgress(0);

      return () => {
        alive = false;
        window.removeEventListener('resize', onResize);
        st.kill();
      };
    },
    { scope: sectionRef },
  );

  return (
    <section
      id="responsibilities"
      ref={sectionRef}
      className="relative -mt-[100vh] z-30 h-[175vh] md:h-[235vh] bg-white"
    >
      {/* Curved Pure-White Horizon Dome Cap rising seamlessly over pinned dark Section 7 (matches e_04 with ZERO white gap!) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 sm:-top-36 inset-x-0 h-40 sm:h-48 overflow-x-clip z-0"
      >
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[170vw] min-w-[1400px] h-[420px] rounded-t-[100%] bg-white" />
      </div>

      {/* Solid white sticky stage carrying headline + swooping acorn right inside the rising dome */}
      <div className="sticky top-0 h-[100svh] flex flex-col items-center justify-center bg-white overflow-hidden px-4 sm:px-6 pt-16 pb-6 sm:pb-10 z-10">
        <div className="w-full max-w-5xl mx-auto">
          {/* Tightly Masked Vertical Slot-Roll Headline */}
          <div className="relative h-[40px] sm:h-[58px] md:h-[68px] overflow-hidden flex items-center justify-center">
            <h2
              ref={headingBeforeRef}
              className="type-section text-[#111111] text-center absolute inset-x-0 will-change-transform"
              style={{ transform: 'translate3d(0, 0%, 0)' }}
            >
              Here is what you manage
            </h2>
            <h2
              ref={headingAfterRef}
              className="type-section text-[#111111] text-center absolute inset-x-0 will-change-transform"
              style={{ transform: 'translate3d(0, 110%, 0)' }}
            >
              Not much, as it turns out
            </h2>
          </div>

          {/* Liquid-Draining Top-Center Acorn Mascot (scales cleanly on mobile so all 11 pills stay 100% visible!) */}
          <div
            ref={mascotSlotRef}
            className="flex justify-center mt-3 mb-3 md:mt-8 md:mb-6 relative z-30"
          >
            <div ref={mascotAnimRef} className="will-change-transform">
              <div className="md:hidden">
                <NutzyMascot
                  size={104}
                  fillLevel={fillLevel}
                  mood={mood}
                  activity={activity}
                  excited={excited}
                  interactive
                />
              </div>
              <div className="hidden md:block">
                <NutzyMascot
                  size={196}
                  fillLevel={fillLevel}
                  mood={mood}
                  activity={activity}
                  excited={excited}
                  interactive
                />
              </div>
            </div>
          </div>

          {/* 3-Column Sorting Board (compact 2-col chips per group on mobile so zero pills clip!) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-6 mt-2 md:mt-6 relative z-10">
            {RESPONSIBILITY_COLUMNS.map((col, colIdx) => {
              const items = RESPONSIBILITY_ITEMS.filter((i) => i.column === col.key);

              return (
                <div key={col.key}>
                  <p
                    ref={(el) => {
                      colHeadingRefs.current[colIdx] = el;
                    }}
                    style={{ opacity: 0 }}
                    className="text-[11.5px] md:text-[12.5px] font-medium text-[#9CA3AF] mb-1.5 md:mb-3 px-1 transition-opacity duration-150"
                  >
                    {col.heading}
                  </p>

                  <div className="grid grid-cols-2 md:grid-cols-1 gap-1.5 md:gap-2.5">
                    {items.map((item) => {
                      const globalIdx = seqById.get(item.id) ?? 0;

                      return (
                        <div
                          key={item.id}
                          ref={(el) => {
                            pillRefs.current[globalIdx] = el;
                          }}
                          style={{ opacity: 0 }}
                          className="bg-[#F4F4F5] border border-black/[0.04] rounded-xl px-2.5 py-2 md:px-4 md:py-3 text-[11.5px] md:text-[13px] flex flex-col md:flex-row md:items-baseline justify-between gap-0.5 md:gap-2 will-change-transform"
                        >
                          <span className="font-semibold text-[#111111] shrink-0">
                            {item.title}
                          </span>
                          <span className="text-[#6B7280] text-[10.5px] md:text-[13px] md:text-right truncate">
                            {item.subtitle}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
