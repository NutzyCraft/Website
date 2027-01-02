import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import { Plus } from 'lucide-react';
import { NUTZYCRAFT_CONTACT } from '../../data/contact';
import { FAQ_ITEMS } from '../../data/pricingFaq';
import { soundEngine } from '../../utils/soundEngine';
import { NutzyMascot, type MascotMood } from '../mascot/NutzyMascot';

gsap.registerPlugin(ScrollTrigger);

interface FaqSectionProps {
  onOpenContact?: () => void;
}

export function FaqSection({ onOpenContact }: FaqSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const dropEntryRef = useRef<HTMLDivElement>(null);

  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [hopSeq, setHopSeq] = useState(0);
  const [hopDir, setHopDir] = useState<1 | -1>(1);
  const [isHopping, setIsHopping] = useState(false);
  const [landingSquint, setLandingSquint] = useState(false);

  const hopTimerRef = useRef<number | null>(null);
  const squintTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (hopTimerRef.current) window.clearTimeout(hopTimerRef.current);
      if (squintTimerRef.current) window.clearTimeout(squintTimerRef.current);
    };
  }, []);

  // Scroll-driven dive-in entry for ONLY the mascot dropping down from Pricing into FAQ Row 1 (matches q_17 -> q_20!)
  useGSAP(
    () => {
      const section = sectionRef.current;
      const dropEl = dropEntryRef.current;
      if (!section || !dropEl) return;

      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (prefersReduced) return;

      const st = ScrollTrigger.create({
        trigger: section,
        start: 'top 95%',
        end: 'top 36%',
        scrub: 0.4,
        onUpdate: (self) => {
          const p = Math.max(0, Math.min(1, self.progress));
          const ease = 1 - Math.pow(1 - p, 2.5);
          const y = (1 - ease) * -170;
          const x = (1 - ease) * -90;
          const scale = 0.78 + ease * 0.22;
          dropEl.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(
            1,
          )}px, 0) scale(${scale.toFixed(3)})`;
          dropEl.style.opacity = String(Math.min(1, p * 2.5));
        },
      });

      dropEl.style.opacity = '0';
      dropEl.style.transform = 'translate3d(-90px, -170px, 0) scale(0.78)';

      return () => {
        st.kill();
      };
    },
    { scope: sectionRef },
  );

  const handleSelectRow = (idx: number) => {
    const prev = openIndex;
    if (prev === idx) {
      soundEngine.playClick();
      setOpenIndex(null);
      return;
    }

    soundEngine.playPop();
    setHopDir(prev !== null && idx < prev ? -1 : 1);
    setOpenIndex(idx);
    setHopSeq((s) => s + 1);
    setIsHopping(true);
    setLandingSquint(false);

    if (hopTimerRef.current) window.clearTimeout(hopTimerRef.current);
    if (squintTimerRef.current) window.clearTimeout(squintTimerRef.current);

    // Mid-air arc finishes -> brief zen landing squint (--), then opens bright eyes (matches q_04, q_06, q_08, q_14!)
    hopTimerRef.current = window.setTimeout(() => {
      setIsHopping(false);
      setLandingSquint(true);
      squintTimerRef.current = window.setTimeout(() => {
        setLandingSquint(false);
      }, 300);
    }, 300);
  };

  const mascotMood: MascotMood = landingSquint
    ? 'zen'
    : isHopping
      ? 'curious'
      : 'idle';

  return (
    <section
      id="faq"
      ref={sectionRef}
      className="py-24 md:py-32 max-w-5xl mx-auto px-5 md:px-6 grid grid-cols-1 md:grid-cols-12 gap-10 md:gap-12 bg-white"
    >
      {/* Left Sticky Column */}
      <div className="md:col-span-5 md:sticky md:top-32 h-fit">
        <h2 className="type-section text-[#111111]">Fair questions</h2>
        <p className="text-[14px] text-[#6B7280] mt-3 leading-relaxed">
          Something else? Email{' '}
          <a
            href={NUTZYCRAFT_CONTACT.emailHref}
            onClick={() => soundEngine.playClick()}
            className="text-[#111111] font-medium hover:underline"
          >
            {NUTZYCRAFT_CONTACT.email}
          </a>{' '}
          or call{' '}
          <a
            href={NUTZYCRAFT_CONTACT.phoneHref}
            onClick={() => soundEngine.playClick()}
            className="text-[#111111] font-medium hover:underline tabular-nums"
          >
            {NUTZYCRAFT_CONTACT.phoneDisplay}
          </a>
          .
        </p>
        {onOpenContact && (
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onOpenContact();
            }}
            className="mt-3 text-[13.5px] font-medium text-[#0066FF] hover:underline cursor-pointer"
          >
            Contact details &amp; socials →
          </button>
        )}
      </div>

      {/* Right Column Accordion with Arcing Hopping Acorn & Sliding Soft Card */}
      <div className="md:col-span-7 relative">
        <LayoutGroup id="faq-accordion-group">
            <div className="space-y-1">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openIndex === idx;
                const isHovered = hoveredIdx === idx;

                return (
                  <motion.div
                    key={item.id}
                    layout
                    transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                    onMouseEnter={() => {
                      setHoveredIdx(idx);
                      if (!isOpen) soundEngine.playHover();
                    }}
                    onMouseLeave={() => setHoveredIdx(null)}
                    className={`relative rounded-[22px] transition-colors duration-200 ${
                      isOpen ? 'px-6 py-5 my-1.5' : 'px-4 py-4'
                    }`}
                  >
                    {/* Smoothly morphing shared-element rounded soft gray card background */}
                    {isOpen && (
                      <motion.div
                        layoutId="faq-active-card"
                        transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                        className="absolute inset-0 rounded-[22px] bg-[#F4F4F5] z-0 pointer-events-none"
                      />
                    )}

                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => handleSelectRow(idx)}
                      className="relative z-10 w-full text-left flex items-center justify-between gap-4 cursor-pointer focus:outline-none"
                    >
                      <span
                        className={`text-[15.5px] sm:text-[16px] font-medium leading-snug transition-colors ${
                          isOpen
                            ? 'text-[#111111]'
                            : isHovered
                              ? 'text-[#111111]'
                              : 'text-[#27272A]'
                        }`}
                      >
                        {item.question}
                      </span>

                      {/* Right indicator: either chunky arcing 54px Acorn (when open) or crisp animated + (when closed) */}
                      <span className="relative w-14 h-11 flex items-center justify-end shrink-0">
                        {isOpen ? (
                          <span
                            ref={idx === 0 && hopSeq === 0 ? dropEntryRef : undefined}
                            className="inline-flex will-change-transform"
                          >
                            <motion.span
                              layoutId="faq-mascot"
                              transition={{
                                type: 'spring',
                                stiffness: 290,
                                damping: 22,
                                mass: 0.9,
                              }}
                              className="inline-flex items-center justify-center"
                            >
                              {/* Playful outward arc-hop + landing squash right when switching rows (matches q_06, q_08, q_14!) */}
                              <motion.span
                                key={hopSeq}
                                initial={
                                  hopSeq === 0
                                    ? false
                                    : { x: 0, rotate: 0, scaleX: 0.88, scaleY: 1.15 }
                                }
                                animate={
                                  hopSeq === 0
                                    ? { x: 0, rotate: 0, scaleX: 1, scaleY: 1 }
                                    : {
                                        x: [0, -28, -10, 0],
                                        rotate: [0, hopDir * -18, hopDir * 6, 0],
                                        scaleX: [0.88, 0.9, 1.22, 1],
                                        scaleY: [1.15, 1.14, 0.8, 1],
                                      }
                                }
                                transition={{
                                  duration: 0.44,
                                  times: [0, 0.42, 0.78, 1],
                                  ease: [0.22, 1, 0.36, 1],
                                }}
                                className="inline-flex"
                              >
                                <NutzyMascot
                                  size={54}
                                  mood={mascotMood}
                                  excited={isHopping}
                                  trackCursor
                                />
                              </motion.span>
                            </motion.span>
                          </span>
                        ) : (
                          <motion.span
                            animate={{
                              rotate: isHovered ? 45 : 0,
                              scale: isHovered ? 1.15 : 1,
                            }}
                            transition={{ type: 'spring', stiffness: 400, damping: 22 }}
                            className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors ${
                              isHovered ? 'text-[#111111]' : 'text-[#A1A1AA]'
                            }`}
                          >
                            <Plus size={16} strokeWidth={1.8} />
                          </motion.span>
                        )}
                      </span>
                    </button>

                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                          className="relative z-10 overflow-hidden"
                        >
                          <p className="text-[14px] sm:text-[14.5px] text-[#6B7280] leading-[1.62] pt-2.5 pr-16">
                            {item.answer}
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                );
              })}
            </div>
          </LayoutGroup>
      </div>
    </section>
  );
}
