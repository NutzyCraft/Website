import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { soundEngine } from '../../utils/soundEngine';
import { NutzyMascot, type MascotActivity, type MascotMood } from '../mascot/NutzyMascot';

gsap.registerPlugin(ScrollTrigger);

interface WordAssemblyFinaleProps {
  onStartProject: () => void;
}

interface WordBoxes {
  c1Left: number;
  c1Center: number;
  c2Center: number;
  c2Right: number;
  c3Right: number;
}

export function WordAssemblyFinale({ onStartProject }: WordAssemblyFinaleProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRowRef = useRef<HTMLDivElement>(null);
  const c1Ref = useRef<HTMLSpanElement>(null);
  const c2Ref = useRef<HTMLSpanElement>(null);
  const c3Ref = useRef<HTMLSpanElement>(null);
  const mascotRef = useRef<HTMLDivElement>(null);
  const ctaWrapRef = useRef<HTMLDivElement>(null);

  const [mascotMood, setMascotMood] = useState<MascotMood>('focused');
  const [mascotActivity, setMascotActivity] = useState<MascotActivity>('idle');
  const [isExcited, setIsExcited] = useState(false);
  const [lookDir, setLookDir] = useState<{ x: number; y: number } | null>({ x: 0.85, y: 0 });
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
      const stageRow = stageRowRef.current;
      const c1 = c1Ref.current;
      const c2 = c2Ref.current;
      const c3 = c3Ref.current;
      const mascot = mascotRef.current;
      const ctaWrap = ctaWrapRef.current;
      if (!section || !stageRow || !c1 || !c2 || !c3 || !mascot || !ctaWrap) return;

      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (prefersReduced) {
        c1.style.transform = 'none';
        c2.style.transform = 'none';
        c3.style.transform = 'none';
        mascot.style.transform = 'translate3d(0px, -110px, 0)';
        ctaWrap.style.opacity = '1';
        ctaWrap.style.pointerEvents = 'auto';
        setMascotMood('happy');
        setLookDir(null);
        return;
      }

      // Measure true final positions of all 3 word clusters relative to stageRow center
      let boxes: WordBoxes = {
        c1Left: -340,
        c1Center: -220,
        c2Center: 0,
        c2Right: 110,
        c3Right: 340,
      };

      const measureBoxes = () => {
        const prev1 = c1.style.transform;
        const prev2 = c2.style.transform;
        const prev3 = c3.style.transform;
        c1.style.transform = 'none';
        c2.style.transform = 'none';
        c3.style.transform = 'none';

        const rowRect = stageRow.getBoundingClientRect();
        const centerX = rowRect.left + rowRect.width / 2;
        const r1 = c1.getBoundingClientRect();
        const r2 = c2.getBoundingClientRect();
        const r3 = c3.getBoundingClientRect();

        boxes = {
          c1Left: r1.left - centerX,
          c1Center: r1.left + r1.width / 2 - centerX,
          c2Center: r2.left + r2.width / 2 - centerX,
          c2Right: r2.right - centerX,
          c3Right: r3.right - centerX,
        };

        c1.style.transform = prev1;
        c2.style.transform = prev2;
        c3.style.transform = prev3;
      };

      measureBoxes();

      const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
      const smooth = (t: number) => t * t * (3 - 2 * t);
      const easeOut3 = (t: number) => 1 - Math.pow(1 - t, 3);
      const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

      let lastMood: MascotMood = 'focused';
      let lastActivity: MascotActivity = 'idle';
      let lastExcited = false;
      let lastLookKey = 'right';
      let lastSnappedStage = 0;

      // Exact 5-Beat Sequential Word-by-Word Assembly (matches f_04 -> f_06 -> f_10 -> f_12 -> f_14 -> f_16 -> f_20!)
      const applyState = (rawP: number) => {
        const p = clamp01(rawP);
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const isMobile = vw < 640;

        // Safe scattered starting offsets (100% readable inside viewport — NEVER clipped off the edges!)
        const c1StartX = isMobile ? -vw * 0.04 : -Math.min(72, vw * 0.05);
        const c1StartY = isMobile ? vh * 0.18 : vh * 0.23;
        const c1StartRot = -7.5;

        const c2StartX = isMobile ? 0 : Math.min(26, vw * 0.02);
        const c2StartY = isMobile ? -vh * 0.24 : -vh * 0.29;
        const c2StartRot = 7.5;

        const c3StartX = isMobile ? vw * 0.04 : Math.min(68, vw * 0.05);
        const c3StartY = isMobile ? vh * 0.16 : vh * 0.21;
        const c3StartRot = -6.5;

        // Beat progress segments:
        // Beat 1 (0.00 -> 0.16): Mascot drops down from top-left to stand right beside the left edge of "Let's build" (f_04 -> f_06)
        // Beat 2 (0.16 -> 0.36): Mascot straightens & lifts "Let's build" into y=0, rot=0 FIRST (f_06 -> f_10)
        // Beat 3 (0.36 -> 0.56): Mascot hops up to "your next" and pulls it cleanly down into line with "Let's build" (f_10 -> f_12)
        // Beat 4 (0.56 -> 0.74): Mascot swoops to "project" and pushes it up into place, pausing proudly on the right edge (f_12 -> f_14)
        // Beat 5 (0.74 -> 0.90): Mascot leaps in a high arc to perch centered above "your next", CTA fades smoothly in (f_14 -> f_20)
        const b1 = clamp01(p / 0.16);
        const b2 = clamp01((p - 0.16) / 0.2);
        const b3 = clamp01((p - 0.36) / 0.2);
        const b4 = clamp01((p - 0.56) / 0.18);
        const b5 = clamp01((p - 0.74) / 0.18);
        const ctaT = clamp01((p - 0.8) / 0.16);

        const e2 = easeOut3(b2);
        const e3 = easeOut3(b3);
        const e4 = easeOut3(b4);
        const e5 = smooth(b5);
        const eCta = easeOut3(ctaT);

        // Word 1: "Let's build" snaps cleanly during Beat 2
        const c1X = c1StartX * (1 - e2);
        const c1Y = c1StartY * (1 - e2);
        const c1R = c1StartRot * (1 - e2);
        c1.style.transform = `translate3d(${c1X.toFixed(1)}px, ${c1Y.toFixed(1)}px, 0) rotate(${c1R.toFixed(2)}deg)`;

        // Word 2: "your next" snaps cleanly during Beat 3
        const c2X = c2StartX * (1 - e3);
        const c2Y = c2StartY * (1 - e3);
        const c2R = c2StartRot * (1 - e3);
        c2.style.transform = `translate3d(${c2X.toFixed(1)}px, ${c2Y.toFixed(1)}px, 0) rotate(${c2R.toFixed(2)}deg)`;

        // Word 3: "project" snaps cleanly during Beat 4
        const c3X = c3StartX * (1 - e4);
        const c3Y = c3StartY * (1 - e4);
        const c3R = c3StartRot * (1 - e4);
        c3.style.transform = `translate3d(${c3X.toFixed(1)}px, ${c3Y.toFixed(1)}px, 0) rotate(${c3R.toFixed(2)}deg)`;

        // Pop sound when each of the 3 words snaps into straight alignment
        const snappedStage =
          b4 > 0.85 ? 3 : b3 > 0.85 ? 2 : b2 > 0.85 ? 1 : 0;
        if (snappedStage > lastSnappedStage) {
          soundEngine.playPop();
        }
        lastSnappedStage = snappedStage;

        // Key mascot waypoints matched precisely to measured word geometry
        const pad = isMobile ? 48 : 84;
        const pDropStart = { x: boxes.c1Left - 10, y: -vh * 0.62 };
        const pWord1Left = { x: Math.max(-vw * 0.42, boxes.c1Left + c1StartX - pad), y: c1StartY - 8 };
        const pWord1Done = { x: boxes.c1Left - pad * 0.45, y: -56 };
        const pWord2Done = { x: boxes.c2Right + 8, y: -48 };
        const pWord3Done = { x: Math.min(vw * 0.42, boxes.c3Right + pad * 0.72), y: -6 };
        // Dead-center (x: 0) aligned directly above the full headline & "Start a project" CTA!
        const pFinalPerch = { x: 0, y: isMobile ? -70 : -114 };

        let mx = pDropStart.x;
        let my = pDropStart.y;
        let mRot = 0;
        let mScaleX = 1;
        let mScaleY = 1;

        if (p < 0.16) {
          // Beat 1: Drop from above right next to "Let's build" (f_04 -> f_06)
          const t = easeOut3(b1);
          mx = lerp(pDropStart.x, pWord1Left.x, t);
          my = lerp(pDropStart.y, pWord1Left.y, t);
          mRot = (1 - t) * -14;
          const landSquash = t > 0.75 ? Math.sin(((t - 0.75) / 0.25) * Math.PI) * 0.16 : 0;
          mScaleX = 0.65 + 0.35 * t + landSquash;
          mScaleY = 0.65 + 0.35 * t - landSquash * 0.85;
        } else if (p < 0.36) {
          // Beat 2: Push & lift "Let's build" up into straight line (f_06 -> f_10)
          const t = smooth(b2);
          mx = lerp(pWord1Left.x, pWord1Done.x, t);
          my = lerp(pWord1Left.y, pWord1Done.y, t) - Math.sin(t * Math.PI) * 34;
          mRot = Math.sin(t * Math.PI) * 16;
          mScaleX = 1 - Math.sin(t * Math.PI) * 0.08;
          mScaleY = 1 + Math.sin(t * Math.PI) * 0.1;
        } else if (p < 0.56) {
          // Beat 3: Hop over to "your next" and pull it down into line (f_10 -> f_12)
          const t = smooth(b3);
          mx = lerp(pWord1Done.x, pWord2Done.x, t);
          my = lerp(pWord1Done.y, pWord2Done.y, t) - Math.sin(t * Math.PI) * 86;
          mRot = Math.sin(t * Math.PI) * 14;
          mScaleX = 1 - Math.sin(t * Math.PI) * 0.07;
          mScaleY = 1 + Math.sin(t * Math.PI) * 0.09;
        } else if (p < 0.74) {
          // Beat 4: Swoop down to "project" & push it up cleanly, stopping on its right edge (f_12 -> f_14)
          const t = smooth(b4);
          mx = lerp(pWord2Done.x, pWord3Done.x, t);
          my = lerp(pWord2Done.y, pWord3Done.y, t) + Math.sin(t * Math.PI) * 58;
          mRot = -Math.sin(t * Math.PI) * 15;
          const stopSquash = t > 0.78 ? Math.sin(((t - 0.78) / 0.22) * Math.PI) * 0.14 : 0;
          mScaleX = 1 + stopSquash;
          mScaleY = 1 - stopSquash * 0.8;
        } else {
          // Beat 5: Joyful high arc from right of "project" up to perch centered above "your next" (f_14 -> f_16 -> f_20)
          mx = lerp(pWord3Done.x, pFinalPerch.x, e5);
          my = lerp(pWord3Done.y, pFinalPerch.y, e5) - Math.sin(e5 * Math.PI) * 78;
          mRot = Math.sin(e5 * Math.PI) * -14;
          const perchSquash = b5 > 0.72 && b5 < 0.98 ? Math.sin(((b5 - 0.72) / 0.26) * Math.PI) * 0.15 : 0;
          mScaleX = 1 + perchSquash;
          mScaleY = 1 - perchSquash * 0.85;
        }

        // Keep completely hidden (opacity: 0) before scroll begins so no ghost/clipped acorn peeks in the background
        const mascotOpacity = p <= 0.015 ? 0 : Math.min(1, (p - 0.015) / 0.065);
        mascot.style.opacity = String(mascotOpacity);
        mascot.style.transform = `translate3d(${mx.toFixed(1)}px, ${my.toFixed(
          1,
        )}px, 0) rotate(${mRot.toFixed(2)}deg) scale(${mScaleX.toFixed(3)}, ${mScaleY.toFixed(3)})`;

        // Subtitle + CTA fade smoothly up once assembled
        ctaWrap.style.opacity = String(eCta);
        ctaWrap.style.transform = `translate3d(0, ${((1 - eCta) * 18).toFixed(1)}px, 0)`;
        ctaWrap.style.pointerEvents = eCta > 0.35 ? 'auto' : 'none';

        // Discrete React mood/activity/gaze updates ONLY when crossing beat thresholds
        const nextMood: MascotMood =
          p > 0.86 ? 'happy' : p < 0.16 ? 'curious' : 'focused';
        if (nextMood !== lastMood) {
          lastMood = nextMood;
          setMascotMood(nextMood);
        }

        const nextActivity: MascotActivity =
          p > 0.14 && p < 0.86 ? 'running' : 'idle';
        if (nextActivity !== lastActivity) {
          lastActivity = nextActivity;
          setMascotActivity(nextActivity);
        }

        const nextExcited = p > 0.14 && p < 0.92;
        if (nextExcited !== lastExcited) {
          lastExcited = nextExcited;
          setIsExcited(nextExcited);
        }

        const nextLookKey =
          p > 0.88 ? 'cursor' : p > 0.68 ? 'left' : 'right';
        if (nextLookKey !== lastLookKey) {
          lastLookKey = nextLookKey;
          if (nextLookKey === 'cursor') setLookDir(null);
          else if (nextLookKey === 'left') setLookDir({ x: -0.9, y: 0 });
          else setLookDir({ x: 0.9, y: 0 });
        }
      };

      const st = ScrollTrigger.create({
        trigger: section,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.45,
        onUpdate: (self) => applyState(self.progress),
        onRefresh: (self) => {
          measureBoxes();
          applyState(self.progress);
        },
      });

      let alive = true;
      const onResize = () => {
        if (!alive) return;
        measureBoxes();
        applyState(st.progress);
      };
      window.addEventListener('resize', onResize);
      if (document.fonts && document.fonts.ready) {
        void document.fonts.ready.then(onResize);
      }

      applyState(0);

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
      id="finale"
      ref={sectionRef}
      className="relative h-[185vh] md:h-[260vh] bg-white"
    >
      <div className="sticky top-0 h-[100svh] flex flex-col items-center justify-center overflow-hidden bg-white px-4 sm:px-6">
        <div className="flex flex-col items-center justify-center w-full">
          {/* Wrapper tightly bound around H2 so top-1/2 is dead-center on headline */}
          <div
            ref={stageRowRef}
            className="relative flex items-center justify-center"
          >
            {/* Sequential Word-Assembling Acorn Mascot */}
            <div
              ref={mascotRef}
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 will-change-transform"
            >
              <NutzyMascot
                size={isMobile ? 92 : 142}
                mood={mascotMood}
                activity={mascotActivity}
                excited={isExcited}
                lookDirection={lookDir}
                interactive
              />
            </div>

            {/* 3 Display Clusters sequentially pushed into one razor-sharp centered horizontal line */}
            <h2
              className="font-medium tracking-[-0.035em] leading-none text-[#111111] flex items-center justify-center gap-x-[0.24em] whitespace-nowrap z-10 select-none"
              style={{ fontSize: 'clamp(1.32rem, 5.2vw, 4.75rem)' }}
            >
              <span ref={c1Ref} className="inline-block will-change-transform">
                Let&apos;s build
              </span>
              <span ref={c2Ref} className="inline-block will-change-transform">
                your next
              </span>
              <span ref={c3Ref} className="inline-block will-change-transform">
                project
              </span>
            </h2>
          </div>

          {/* Subtitle & Final CTA */}
          <div
            ref={ctaWrapRef}
            style={{ opacity: 0, pointerEvents: 'none' }}
            className="text-center flex flex-col items-center mt-6 will-change-transform"
          >
            <p className="text-[13.5px] sm:text-[14.5px] text-[#6B7280] max-w-md">
              Tell us what you need built. Our engineers will take it from there.
            </p>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onStartProject();
              }}
              className="mt-6 bg-[#111111] text-white rounded-full px-7 py-3 text-[14px] font-medium hover:scale-[1.03] active:scale-[0.98] transition-transform cursor-pointer shadow-lg shadow-black/10"
            >
              Start a project
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
