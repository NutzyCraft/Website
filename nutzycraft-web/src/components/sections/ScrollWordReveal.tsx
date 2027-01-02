import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { MANIFESTO_LINES } from '../../data/stages';
import { NutzyMascot, type MascotActivity, type MascotMood } from '../mascot/NutzyMascot';

gsap.registerPlugin(ScrollTrigger);

interface CharBox {
  x: number;
  y: number;
}

export function ScrollWordReveal() {
  const sectionRef = useRef<HTMLElement>(null);
  const textBoxRef = useRef<HTMLDivElement>(null);
  const mascotRef = useRef<HTMLDivElement>(null);
  const charRefs = useRef<HTMLSpanElement[][]>([[], [], []]);

  const [reducedMotion, setReducedMotion] = useState(false);
  const [mascotMood, setMascotMood] = useState<MascotMood>('focused');
  const [mascotActivity, setMascotActivity] = useState<MascotActivity>('running');
  const [mascotTilt, setMascotTilt] = useState(0);
  const [isExcited, setIsExcited] = useState(false);
  const [runnerSize, setRunnerSize] = useState(80);

  useEffect(() => {
    const syncSize = () => setRunnerSize(window.innerWidth < 640 ? 52 : 80);
    syncSize();
    window.addEventListener('resize', syncSize);
    return () => window.removeEventListener('resize', syncSize);
  }, []);

  const splitLines = useMemo(
    () => MANIFESTO_LINES.map((line) => Array.from(line)),
    [],
  );

  useGSAP(
    () => {
      const section = sectionRef.current;
      const textBox = textBoxRef.current;
      const mascot = mascotRef.current;
      if (!section || !textBox || !mascot) return;

      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      setReducedMotion(prefersReduced);
      if (prefersReduced) {
        charRefs.current.forEach((line) =>
          line.forEach((span) => {
            if (span) span.style.color = '#111111';
          }),
        );
        return;
      }

      let lineBoxes: CharBox[][] = [[], [], []];

      const measureChars = () => {
        const boxRect = textBox.getBoundingClientRect();
        lineBoxes = charRefs.current.map((lineSpans) => {
          let lastGood: CharBox = { x: 0, y: 0 };
          return lineSpans.map((span) => {
            if (!span) return lastGood;
            const r = span.getBoundingClientRect();
            if (r.width === 0 && r.height === 0) return lastGood;
            lastGood = {
              x: r.left - boxRect.left + r.width / 2,
              y: r.top - boxRect.top + r.height / 2,
            };
            return lastGood;
          });
        });
      };

      measureChars();

      const applyProgress = (progress: number) => {
        const p = Math.max(0, Math.min(1, progress));
        const isNarrow = window.innerWidth < 640;
        const mascotHalf = isNarrow ? 26 : 40;

        // Phase 0 (0.00 -> 0.08): Dramatic drop-in from above the viewport onto Line 1 start (matches frame f_04)
        if (p < 0.08) {
          const dropT = p / 0.08;
          const easeDrop = 1 - Math.pow(1 - dropT, 3);
          const first = lineBoxes[0]?.[0] ?? { x: 0, y: 0 };
          const startY = first.y - window.innerHeight * 0.42;
          const y = startY + (first.y - startY) * easeDrop;
          const x = first.x - 28 * (1 - easeDrop);

          charRefs.current.forEach((line) =>
            line.forEach((span) => {
              if (span) span.style.color = '#D4D4D8';
            }),
          );

          mascot.style.opacity = String(Math.min(1, dropT * 2.2));
          mascot.style.transform = `translate3d(${x - mascotHalf}px, ${y - mascotHalf - 8}px, 0)`;
          setMascotTilt(Math.round(-18 * (1 - easeDrop)));
          setMascotMood('curious');
          setMascotActivity('running');
          setIsExcited(true);
          return;
        }

        // Phase 1 (0.08 -> 0.92): Energetic line-by-line sweep with bouncy running stride & parabolic line-hops
        if (p <= 0.92) {
          const sweepP = (p - 0.08) / 0.84;
          const lineCount = splitLines.length;
          const seg = 1 / lineCount;
          const activeLineIdx = Math.min(lineCount - 1, Math.floor(sweepP / seg));
          const localP = Math.max(0, Math.min(1, (sweepP - activeLineIdx * seg) / seg));

          // Reveal characters crisply right behind the mascot
          charRefs.current.forEach((lineSpans, lIdx) => {
            const len = lineSpans.length;
            lineSpans.forEach((span, cIdx) => {
              if (!span) return;
              if (lIdx < activeLineIdx) {
                span.style.color = '#111111';
              } else if (lIdx > activeLineIdx) {
                span.style.color = '#D4D4D8';
              } else {
                const charFrac = len > 1 ? cIdx / (len - 1) : 0;
                span.style.color = charFrac <= localP ? '#111111' : '#D4D4D8';
              }
            });
          });

          const activeBoxes = lineBoxes[activeLineIdx];
          if (activeBoxes && activeBoxes.length > 0) {
            const floatIdx = localP * (activeBoxes.length - 1);
            const lo = Math.floor(floatIdx);
            const hi = Math.min(activeBoxes.length - 1, lo + 1);
            const frac = floatIdx - lo;
            const b0 = activeBoxes[lo];
            const b1 = activeBoxes[hi];
            const x = b0.x + (b1.x - b0.x) * frac;
            const baseY = b0.y + (b1.y - b0.y) * frac;

            // Playful bounding stride + extra parabolic arc right when landing onto a new line
            const strideHop = Math.abs(Math.sin(localP * Math.PI * 5)) * -14;
            const lineEntryArc =
              activeLineIdx > 0 && localP < 0.14
                ? Math.sin((localP / 0.14) * Math.PI) * -28
                : 0;
            const y = baseY + strideHop + lineEntryArc;

            mascot.style.opacity = '1';
            mascot.style.transform = `translate3d(${x - mascotHalf}px, ${y - mascotHalf - 8}px, 0)`;
            setMascotTilt(Math.round(11 + Math.sin(localP * Math.PI * 5) * 6));
            setMascotMood(activeLineIdx === 2 && localP > 0.7 ? 'happy' : 'focused');
            setMascotActivity('running');
            setIsExcited(true);
          }
          return;
        }

        // Phase 2 (0.92 -> 1.00): Park happily right beside the final period "agree. [ACORN]" (matches frames f_09 & f_11)
        const parkT = (p - 0.92) / 0.08;
        const easePark = 1 - Math.pow(1 - parkT, 3);
        charRefs.current.forEach((line) =>
          line.forEach((span) => {
            if (span) span.style.color = '#111111';
          }),
        );
        const lastLine = lineBoxes[lineBoxes.length - 1];
        const endBox = lastLine?.[lastLine.length - 1] ?? { x: 0, y: 0 };
        const x = endBox.x + 18 + easePark * 36;
        const bounceY = Math.sin(easePark * Math.PI) * -20;
        const y = endBox.y + bounceY;

        mascot.style.opacity = '1';
        mascot.style.transform = `translate3d(${x - mascotHalf}px, ${y - mascotHalf - 8}px, 0)`;
        setMascotTilt(Math.round(8 * (1 - easePark)));
        setMascotMood('happy');
        setMascotActivity('idle');
        setIsExcited(false);
      };

      const st = ScrollTrigger.create({
        trigger: section,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.35,
        onRefresh: (self) => {
          measureChars();
          applyProgress(self.progress);
        },
        onUpdate: (self) => {
          applyProgress(self.progress);
        },
      });

      let alive = true;
      if (document.fonts && document.fonts.ready) {
        void document.fonts.ready.then(() => {
          if (!alive) return;
          measureChars();
          applyProgress(st.progress);
        });
      }

      const onResize = () => {
        measureChars();
        applyProgress(st.progress);
      };
      window.addEventListener('resize', onResize);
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
      id="about"
      ref={sectionRef}
      className="relative h-[165vh] md:h-[245vh] bg-white"
    >
      <div className="sticky top-0 h-[100svh] flex items-center justify-center bg-white px-5 sm:px-6 overflow-hidden">
        <div
          ref={textBoxRef}
          className="relative max-w-4xl mx-auto text-center"
        >
          {/* Responsive Animated Inline Runner Mascot */}
          {!reducedMotion && (
            <div
              ref={mascotRef}
              className="absolute top-0 left-0 z-20 pointer-events-none will-change-transform"
              style={{ opacity: 0 }}
            >
              <NutzyMascot
                size={runnerSize}
                mood={mascotMood}
                activity={mascotActivity}
                tiltDeg={mascotTilt}
                excited={isExcited}
                trackCursor={false}
                lookDirection={{ x: 0.85, y: 0.05 }}
              />
            </div>
          )}

          <div
            className="font-medium tracking-[-0.03em] leading-[1.38] space-y-2.5 md:space-y-4"
            style={{ fontSize: 'clamp(1.38rem, 4.2vw, 3.25rem)' }}
          >
            {splitLines.map((chars, lineIdx) => (
              <p key={lineIdx} className="block">
                {chars.map((ch, charIdx) => (
                  <span
                    key={charIdx}
                    ref={(el) => {
                      if (el) charRefs.current[lineIdx][charIdx] = el;
                    }}
                    className="transition-colors duration-75"
                    style={{ color: reducedMotion ? '#111111' : '#D4D4D8' }}
                  >
                    {ch}
                  </span>
                ))}
              </p>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
