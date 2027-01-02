import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import { ArrowUpRight, Check, Sparkles } from 'lucide-react';
import {
  AI_FEATURE_ADDONS,
  PRICING_TIERS,
  type PricingCurrency,
} from '../../data/pricingFaq';
import { soundEngine } from '../../utils/soundEngine';
import { NutzyMascot, type MascotMood } from '../mascot/NutzyMascot';

gsap.registerPlugin(ScrollTrigger);

interface PricingSectionProps {
  currency: PricingCurrency;
  onCurrencyChange: (currency: PricingCurrency) => void;
  onSelectTier: (payload: {
    tierName: string;
    billingMode: 'fixed' | 'retainer';
    currency: PricingCurrency;
    priceLabel: string;
    service: string;
    budgetTag?: string;
  }) => void;
}

export function PricingSection({
  currency,
  onCurrencyChange,
  onSelectTier,
}: PricingSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const dropWrapRef = useRef<HTMLDivElement>(null);

  const [billing, setBilling] = useState<'fixed' | 'retainer'>('fixed');
  const [slideDir, setSlideDir] = useState<1 | -1>(1);
  const [isSliding, setIsSliding] = useState(false);
  const [landingSquint, setLandingSquint] = useState(false);
  const [landedBounce, setLandedBounce] = useState(0);
  const [hoverSide, setHoverSide] = useState<'fixed' | 'retainer' | null>(null);
  const [activeAddonIdx, setActiveAddonIdx] = useState<number>(0);

  const slideTimerRef = useRef<number | null>(null);
  const squintTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (slideTimerRef.current) window.clearTimeout(slideTimerRef.current);
      if (squintTimerRef.current) window.clearTimeout(squintTimerRef.current);
    };
  }, []);

  useGSAP(
    () => {
      const section = sectionRef.current;
      const dropWrap = dropWrapRef.current;
      if (!section || !dropWrap) return;

      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (prefersReduced) {
        dropWrap.style.transform = 'translate3d(0, 0, 0) scale(1)';
        dropWrap.style.opacity = '1';
        return;
      }

      let wasLanded = false;

      // Exact scroll-driven dive-in from above straight down into the empty toggle slot
      const st = ScrollTrigger.create({
        trigger: section,
        start: 'top 95%',
        end: 'top 22%',
        scrub: 0.42,
        onUpdate: (self) => {
          const p = Math.max(0, Math.min(1, self.progress));
          const ease = 1 - Math.pow(1 - p, 2.4);
          const y = (1 - ease) * -310;
          const scale = 1 + (1 - ease) * 2.1;
          const rot = (1 - ease) * -12;

          dropWrap.style.opacity = String(Math.min(1, p * 2.6));
          dropWrap.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0) scale(${scale.toFixed(
            3,
          )}) rotate(${rot.toFixed(2)}deg)`;

          if (p >= 0.96 && !wasLanded) {
            wasLanded = true;
            setLandedBounce((c) => c + 1);
            setLandingSquint(true);
            soundEngine.playPop();
            if (squintTimerRef.current) window.clearTimeout(squintTimerRef.current);
            squintTimerRef.current = window.setTimeout(() => {
              setLandingSquint(false);
            }, 380);
          } else if (p < 0.84) {
            wasLanded = false;
          }
        },
      });

      dropWrap.style.opacity = '0';
      dropWrap.style.transform = 'translate3d(0, -310px, 0) scale(3.1) rotate(-12deg)';

      return () => {
        st.kill();
      };
    },
    { scope: sectionRef },
  );

  const handleToggle = (next?: 'fixed' | 'retainer') => {
    const target = next ?? (billing === 'fixed' ? 'retainer' : 'fixed');
    if (target === billing) return;
    soundEngine.playClick();
    setSlideDir(target === 'retainer' ? 1 : -1);
    setBilling(target);
    setIsSliding(true);
    setLandingSquint(true);

    if (slideTimerRef.current) window.clearTimeout(slideTimerRef.current);
    if (squintTimerRef.current) window.clearTimeout(squintTimerRef.current);

    squintTimerRef.current = window.setTimeout(() => {
      setLandingSquint(false);
    }, 240);
    slideTimerRef.current = window.setTimeout(() => {
      setIsSliding(false);
    }, 340);
  };

  const handleCurrencyChange = (next: PricingCurrency) => {
    if (next === currency) return;
    soundEngine.playClick();
    const order: PricingCurrency[] = ['LKR', 'INR', 'USD'];
    setSlideDir(order.indexOf(next) >= order.indexOf(currency) ? 1 : -1);
    onCurrencyChange(next);
  };

  // Eager lean when hovering the opposite side of the toggle
  const eagerNudgeX =
    !isSliding && hoverSide && hoverSide !== billing
      ? hoverSide === 'retainer'
        ? 5
        : -5
      : 0;

  const mascotMood: MascotMood = landingSquint
    ? 'zen'
    : isSliding
      ? 'happy'
      : 'idle';

  return (
    <section
      id="pricing"
      ref={sectionRef}
      className="py-24 md:py-32 max-w-6xl mx-auto px-5 md:px-6 bg-white relative"
    >
      {/* 2-Line Centered Editorial Headline */}
      <h2 className="type-section text-[#111111] text-center">
        {currency === 'LKR'
          ? 'Start from Rs. 10,000.'
          : currency === 'INR'
            ? 'Start from ₹3,500.'
            : 'Start from $45.'}
        <br />
        Scale to systems &amp; AI.
      </h2>
      <p className="text-[14.5px] text-[#6B7280] text-center mt-3 max-w-xl mx-auto">
        Transparent Sri Lanka (LKR), India (INR) &amp; Global (USD) pricing—from fast business websites to custom ERPs, mobile apps, and AI agents.
      </p>

      {/* Scroll-Driven Dive-In Living Acorn Toggle + Sri Lanka LKR / USD Switcher */}
      <div className="mt-9 flex flex-col items-center gap-4 select-none relative z-20">
        {/* Billing Mode Acorn Switch */}
        <div className="flex items-center justify-center gap-4">
          <button
            type="button"
            onMouseEnter={() => setHoverSide('fixed')}
            onMouseLeave={() => setHoverSide(null)}
            onClick={() => handleToggle('fixed')}
            className={`text-[14px] font-medium transition-colors cursor-pointer ${
              billing === 'fixed' ? 'text-[#111111]' : 'text-[#9CA3AF] hover:text-[#52525B]'
            }`}
          >
            Fixed Project
          </button>

          <button
            type="button"
            role="switch"
            aria-checked={billing === 'retainer'}
            aria-label="Toggle between Fixed Project and Monthly Retainer pricing"
            onMouseEnter={() =>
              setHoverSide(billing === 'fixed' ? 'retainer' : 'fixed')
            }
            onMouseLeave={() => setHoverSide(null)}
            onClick={() => handleToggle()}
            className="w-[108px] h-[56px] rounded-[20px] bg-[#EFEFF1] hover:bg-[#E9E9ED] transition-colors p-1.5 relative cursor-pointer shadow-inner focus:outline-none focus:ring-2 focus:ring-[#111111]/20 overflow-visible"
          >
            {/* Outer scroll-scrubbed dive-in wrapper (giant -> crisp toggle thumb) */}
            <div
              ref={dropWrapRef}
              className="w-[46px] h-[44px] flex items-center justify-center will-change-transform origin-center"
            >
              {/* Inner horizontal elastic squish-stretch slide + landing cushion squash */}
              <motion.div
                key={landedBounce}
                initial={
                  landedBounce === 0
                    ? false
                    : { scaleX: 1.28, scaleY: 0.74 }
                }
                animate={{
                  x: (billing === 'retainer' ? 50 : 0) + eagerNudgeX,
                  rotate: isSliding ? slideDir * 16 : eagerNudgeX * 0.8,
                  scaleX: isSliding ? 1.22 : 1,
                  scaleY: isSliding ? 0.84 : 1,
                }}
                transition={{
                  x: { type: 'spring', stiffness: 360, damping: 22 },
                  rotate: { type: 'spring', stiffness: 320, damping: 18 },
                  scaleX: { type: 'spring', stiffness: 380, damping: 16 },
                  scaleY: { type: 'spring', stiffness: 380, damping: 16 },
                }}
                className="w-[46px] h-[44px] flex items-center justify-center"
              >
                <NutzyMascot
                  size={50}
                  mood={mascotMood}
                  trackCursor
                  excited={isSliding}
                  lookDirection={isSliding ? { x: slideDir * 0.9, y: 0 } : null}
                />
              </motion.div>
            </div>
          </button>

          <button
            type="button"
            onMouseEnter={() => setHoverSide('retainer')}
            onMouseLeave={() => setHoverSide(null)}
            onClick={() => handleToggle('retainer')}
            className={`text-[14px] font-medium transition-colors cursor-pointer ${
              billing === 'retainer' ? 'text-[#111111]' : 'text-[#9CA3AF] hover:text-[#52525B]'
            }`}
          >
            Monthly Care / Squad
          </button>
        </div>

        {/* Clean Currency Segmented Pill: Sri Lanka (LKR) · India (INR) · Global (USD) */}
        <div
          className="bg-[#F4F4F5] p-1 rounded-full inline-flex items-center justify-center gap-0.5 text-[12px] sm:text-[12.5px] font-medium border border-black/[0.04]"
          role="group"
          aria-label="Pricing currency"
        >
          <button
            type="button"
            onClick={() => handleCurrencyChange('LKR')}
            className={`px-3 sm:px-3.5 py-1.5 rounded-full transition-all cursor-pointer whitespace-nowrap ${
              currency === 'LKR'
                ? 'bg-white text-[#111111] shadow-xs'
                : 'text-[#6B7280] hover:text-[#111111]'
            }`}
          >
            <span className="sm:hidden">LKR (Rs.)</span>
            <span className="hidden sm:inline">Sri Lanka · LKR (Rs.)</span>
          </button>
          <button
            type="button"
            onClick={() => handleCurrencyChange('INR')}
            className={`px-3 sm:px-3.5 py-1.5 rounded-full transition-all cursor-pointer whitespace-nowrap ${
              currency === 'INR'
                ? 'bg-white text-[#111111] shadow-xs'
                : 'text-[#6B7280] hover:text-[#111111]'
            }`}
          >
            <span className="sm:hidden">INR (₹)</span>
            <span className="hidden sm:inline">India · INR (₹)</span>
          </button>
          <button
            type="button"
            onClick={() => handleCurrencyChange('USD')}
            className={`px-3 sm:px-3.5 py-1.5 rounded-full transition-all cursor-pointer whitespace-nowrap ${
              currency === 'USD'
                ? 'bg-white text-[#111111] shadow-xs'
                : 'text-[#6B7280] hover:text-[#111111]'
            }`}
          >
            <span className="sm:hidden">USD ($)</span>
            <span className="hidden sm:inline">Global · USD ($)</span>
          </button>
        </div>
      </div>

      {/* 3 Sri Lankan & Global Pricing Cards */}
      <div className="mt-11 grid grid-cols-1 lg:grid-cols-3 gap-5">
        {PRICING_TIERS.map((tier) => {
          const activePrices = tier.prices[currency];
          const price =
            billing === 'fixed'
              ? activePrices.fixedPrice
              : activePrices.retainerPrice;
          const note =
            billing === 'fixed'
              ? activePrices.fixedNote
              : activePrices.retainerNote;
          const altCurrency: PricingCurrency = currency === 'LKR' ? 'USD' : 'LKR';
          const altPrice =
            billing === 'fixed'
              ? tier.prices[altCurrency].fixedPrice
              : tier.prices[altCurrency].retainerPrice;

          return (
            <motion.div
              key={tier.id}
              whileHover={{ y: -4 }}
              transition={{ type: 'spring', stiffness: 340, damping: 24 }}
              className={`rounded-[28px] p-7 md:p-8 min-h-[440px] flex flex-col justify-between transition-shadow duration-300 ${
                tier.dark
                  ? 'bg-[#0B0B0D] text-white shadow-[0_24px_56px_-18px_rgba(0,0,0,0.45)] border border-white/[0.08]'
                  : 'bg-[#F5F5F7] text-[#111111] border border-black/[0.05] hover:shadow-[0_18px_40px_-20px_rgba(0,0,0,0.12)]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded-full ${
                      tier.dark
                        ? 'bg-white/12 text-white/90'
                        : 'bg-white text-[#52525B] border border-black/[0.05]'
                    }`}
                  >
                    {tier.dark && <Sparkles size={11} />}
                    <span>{tier.badge}</span>
                  </span>
                  <span
                    className={`text-[12px] font-medium tabular-nums ${
                      tier.dark ? 'text-white/45' : 'text-[#9CA3AF]'
                    }`}
                  >
                    {altCurrency} {altPrice}
                  </span>
                </div>

                <p
                  className={`text-[17px] font-semibold tracking-[-0.015em] mt-4 ${
                    tier.dark ? 'text-white' : 'text-[#111111]'
                  }`}
                >
                  {tier.name}
                </p>

                {/* Directional Odometer Vertical Price Roll */}
                <div className="mt-3 min-h-[84px] overflow-hidden">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={`${tier.id}-${billing}-${currency}`}
                      initial={{ opacity: 0, y: slideDir * 24, filter: 'blur(3px)' }}
                      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                      exit={{ opacity: 0, y: slideDir * -24, filter: 'blur(3px)' }}
                      transition={{
                        type: 'spring',
                        stiffness: 340,
                        damping: 26,
                      }}
                    >
                      <p className="text-[36px] xl:text-[40px] font-medium tracking-[-0.03em] leading-none tabular-nums">
                        {price}
                      </p>
                      <p
                        className={`text-[13px] mt-2.5 leading-snug ${
                          tier.dark ? 'text-white/55' : 'text-[#6B7280]'
                        }`}
                      >
                        {note}
                      </p>
                    </motion.div>
                  </AnimatePresence>
                </div>

                {/* Specs List */}
                <ul className="mt-6 space-y-2.5">
                  {tier.specs.map((spec) => (
                    <li
                      key={spec}
                      className={`flex items-start gap-2.5 text-[13.5px] leading-snug ${
                        tier.dark ? 'text-white/85' : 'text-[#111111]/85'
                      }`}
                    >
                      <Check
                        size={15}
                        className={`mt-0.5 shrink-0 ${
                          tier.dark ? 'text-white/60' : 'text-[#111111]/55'
                        }`}
                      />
                      <span>{spec}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onSelectTier({
                    tierName: tier.name,
                    billingMode: billing,
                    currency,
                    priceLabel: price,
                    service: tier.briefService,
                    budgetTag: tier.budgetTag,
                  });
                }}
                className={`mt-8 rounded-full px-6 py-3 text-sm font-medium w-fit transition-all active:scale-95 cursor-pointer ${
                  tier.dark
                    ? 'bg-white text-[#111111] hover:bg-white/90'
                    : 'bg-white text-[#111111] border border-black/10 hover:bg-black/5'
                }`}
              >
                {tier.ctaLabel}
              </button>
            </motion.div>
          );
        })}
      </div>

      {/* Modular AI Features — Native Split Editorial Layout with Hopping Acorn */}
      <div className="mt-16 pt-14 border-t border-black/[0.06] grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
        <div className="lg:col-span-4">
          <h3 className="text-[28px] md:text-[32px] font-medium tracking-[-0.03em] leading-[1.12] text-[#111111]">
            Add AI to
            <br />
            any build.
          </h3>
          <p className="text-[14px] text-[#6B7280] mt-3 leading-relaxed max-w-xs">
            Plug modular AI features straight into a website or business system—no full rewrite needed.
          </p>
        </div>

        <div className="lg:col-span-8">
          <LayoutGroup id="pricing-ai-addons-group">
            <div className="space-y-2.5">
              {AI_FEATURE_ADDONS.map((addon, idx) => {
                const isActive = activeAddonIdx === idx;
                const addonPrice =
                  currency === 'LKR'
                    ? addon.lkrPrice
                    : currency === 'INR'
                      ? addon.inrPrice
                      : addon.usdPrice;

                return (
                  <motion.button
                    key={addon.id}
                    type="button"
                    layout
                    onMouseEnter={() => {
                      if (activeAddonIdx !== idx) {
                        setActiveAddonIdx(idx);
                        soundEngine.playHover();
                      }
                    }}
                    onFocus={() => setActiveAddonIdx(idx)}
                    onClick={() => {
                      soundEngine.playClick();
                      onSelectTier({
                        tierName: `AI Add-On: ${addon.title}`,
                        billingMode: 'fixed',
                        currency,
                        priceLabel: addonPrice,
                        service: addon.briefService,
                        budgetTag:
                          addon.id === 'ai-doc-ocr' || addon.id === 'ai-custom-rag'
                            ? 'Rs. 35k–150k (System / App)'
                            : 'Rs. 10k–35k (Website)',
                      });
                    }}
                    transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                    className={`relative w-full text-left rounded-[20px] sm:rounded-[22px] px-4 sm:px-6 py-3.5 sm:py-5 flex items-center justify-between gap-3 sm:gap-4 transition-colors duration-200 cursor-pointer ${
                      isActive
                        ? 'bg-[#0B0B0D] text-white shadow-[0_20px_44px_-18px_rgba(0,0,0,0.42)]'
                        : 'bg-[#F5F5F7] text-[#111111] hover:bg-[#EFEFF2]'
                    }`}
                  >
                    <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                      {/* Dedicated slot for the hopping living acorn */}
                      <div className="w-[38px] h-[38px] sm:w-[46px] sm:h-[44px] shrink-0 flex items-center justify-center relative">
                        {isActive ? (
                          <motion.div
                            layoutId="pricing-ai-mascot"
                            transition={{
                              type: 'spring',
                              stiffness: 380,
                              damping: 24,
                            }}
                            className="pointer-events-none"
                          >
                            <NutzyMascot
                              size={40}
                              mood="happy"
                              darkSurface
                              trackCursor
                              excited
                            />
                          </motion.div>
                        ) : (
                          <span className="w-2 h-2 rounded-full bg-black/15" />
                        )}
                      </div>

                      <div className="min-w-0">
                        <p className="text-[15px] sm:text-[16px] font-medium tracking-[-0.015em] leading-snug">
                          {addon.title}
                        </p>
                        <p
                          className={`text-[13px] mt-0.5 leading-snug ${
                            isActive ? 'text-white/60' : 'text-[#6B7280]'
                          }`}
                        >
                          {addon.description}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <div className="overflow-hidden text-right">
                        <AnimatePresence mode="wait" initial={false}>
                          <motion.span
                            key={`${addon.id}-${currency}`}
                            initial={{ opacity: 0, y: slideDir * 14 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: slideDir * -14 }}
                            transition={{
                              type: 'spring',
                              stiffness: 360,
                              damping: 26,
                            }}
                            className={`block text-[14px] sm:text-[15px] font-medium tabular-nums ${
                              isActive ? 'text-white' : 'text-[#111111]'
                            }`}
                          >
                            {addonPrice}
                          </motion.span>
                        </AnimatePresence>
                      </div>

                      <span
                        className={`w-8 h-8 rounded-full inline-flex items-center justify-center transition-colors ${
                          isActive
                            ? 'bg-white text-[#111111]'
                            : 'bg-white/80 text-[#6B7280]'
                        }`}
                      >
                        <ArrowUpRight size={14} />
                      </span>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </LayoutGroup>
        </div>
      </div>

      {/* Minimal Monochrome Payment & Trust Footnote */}
      <div className="mt-12 pt-6 border-t border-black/[0.06] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-[12.5px] text-[#9CA3AF]">
        <p>
          <span className="text-[#111111] font-medium">0% hidden fees</span> · Direct LKR &amp; INR bank transfers to Nutzycraft Pvt Ltd
        </p>
        <p>PayHere · LankaQR · India UPI &amp; Razorpay · USD Wise &amp; Stripe</p>
      </div>
    </section>
  );
}
