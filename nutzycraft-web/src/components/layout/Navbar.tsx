import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import { ArrowUpRight, Volume2, VolumeX, X } from 'lucide-react';
import { useSmoothScroll } from '../../providers/SmoothScrollProvider';
import { soundEngine } from '../../utils/soundEngine';
import { NutzyMascot } from '../mascot/NutzyMascot';

interface NavbarProps {
  isDark: boolean;
  onOpenServices: () => void;
  onOpenContact: () => void;
  onOpenBrief: (payload?: { service?: string; estimate?: string; referenceProject?: string }) => void;
}

interface MenuItem {
  id: string;
  label: string;
  action: 'scroll' | 'services' | 'contact';
  target?: string | number;
}

const SECTION_MENU_ITEMS: MenuItem[] = [
  { id: 'start', label: 'Start', action: 'scroll', target: 0 },
  { id: 'projects', label: 'Projects', action: 'scroll', target: '#projects' },
  { id: 'what-we-do', label: 'What it does', action: 'scroll', target: '#process' },
  { id: 'india', label: 'Bhopal, India', action: 'scroll', target: '#india' },
  { id: 'pricing', label: 'Pricing', action: 'scroll', target: '#pricing' },
  { id: 'questions', label: 'Questions', action: 'scroll', target: '#faq' },
];

const DEDICATED_MENU_ITEMS: MenuItem[] = [
  { id: 'services', label: 'Services', action: 'services' },
  { id: 'contact', label: 'Contact', action: 'contact' },
];

function detectActiveSectionId(): string {
  const probeY = window.scrollY + window.innerHeight * 0.35;
  const sectionOrder: { id: string; selector: string }[] = [
    { id: 'questions', selector: '#faq' },
    { id: 'pricing', selector: '#pricing' },
    { id: 'india', selector: '#india' },
    { id: 'what-we-do', selector: '#process' },
    { id: 'projects', selector: '#projects' },
  ];
  for (const entry of sectionOrder) {
    const el = document.querySelector<HTMLElement>(entry.selector);
    if (!el) continue;
    const top = el.getBoundingClientRect().top + window.scrollY;
    if (probeY >= top) return entry.id;
  }
  return 'start';
}

export function Navbar({
  isDark,
  onOpenServices,
  onOpenContact,
  onOpenBrief,
}: NavbarProps) {
  const { scrollTo, lockScroll, unlockScroll } = useSmoothScroll();
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [hoveredId, setHoveredId] = useState<string>('start');
  const [acornResting, setAcornResting] = useState(false);
  const pendingScrollRef = useRef<string | number | null>(null);

  useEffect(() => {
    return soundEngine.subscribe(setSoundEnabled);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    lockScroll();
    setHoveredId(detectActiveSectionId());

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      unlockScroll();
      window.removeEventListener('keydown', onKeyDown);
      const nextTarget = pendingScrollRef.current;
      if (nextTarget !== null) {
        pendingScrollRef.current = null;
        window.requestAnimationFrame(() => {
          scrollTo(nextTarget, { offset: 0, duration: 1.15, force: true });
        });
      }
    };
  }, [menuOpen, lockScroll, unlockScroll, scrollTo]);

  const toggleAcornRest = () => {
    soundEngine.playClick();
    setAcornResting((prev) => {
      const next = !prev;
      document.documentElement.dataset.acornRest = next ? 'true' : 'false';
      return next;
    });
  };

  const handleMenuItemClick = (item: MenuItem) => {
    soundEngine.playClick();
    if (item.action === 'scroll' && item.target !== undefined) {
      pendingScrollRef.current = item.target;
      setMenuOpen(false);
      return;
    }
    setMenuOpen(false);
    if (item.action === 'services') {
      onOpenServices();
    } else if (item.action === 'contact') {
      onOpenContact();
    }
  };

  const pillSurface = isDark
    ? 'bg-white/[0.12] hover:bg-white/[0.18] text-white border border-white/[0.08]'
    : 'bg-[#F2F2F4] hover:bg-[#E8E8EC] text-[#111111] border border-black/[0.03]';

  const renderMenuRow = (item: MenuItem, isSeparateView = false) => {
    const isActive = hoveredId === item.id;
    return (
      <div key={item.id} className="relative flex items-center">
        {isActive && (
          <motion.div
            layoutId="nav-menu-mascot"
            transition={{
              type: 'spring',
              stiffness: 420,
              damping: 26,
            }}
            className="absolute -left-13 sm:-left-16 pointer-events-none"
          >
            <div className="sm:hidden">
              <NutzyMascot
                size={42}
                mood={acornResting ? 'zen' : 'idle'}
                trackCursor={false}
                lookDirection={{ x: 0.9, y: 0 }}
                darkSurface={isDark}
              />
            </div>
            <div className="hidden sm:block">
              <NutzyMascot
                size={54}
                mood={acornResting ? 'zen' : 'idle'}
                trackCursor={false}
                lookDirection={{ x: 0.9, y: 0 }}
                darkSurface={isDark}
              />
            </div>
          </motion.div>
        )}

        <button
          type="button"
          onMouseEnter={() => {
            if (hoveredId !== item.id) {
              setHoveredId(item.id);
              soundEngine.playHover();
            }
          }}
          onFocus={() => setHoveredId(item.id)}
          onClick={() => handleMenuItemClick(item)}
          className={`inline-flex items-center gap-2 text-left text-[22px] sm:text-[28px] font-normal tracking-[-0.025em] leading-[1.3] transition-colors cursor-pointer ${
            isActive
              ? isDark
                ? 'text-white'
                : 'text-[#111111]'
              : isDark
                ? 'text-white/40 hover:text-white'
                : 'text-[#9A9AA0] hover:text-[#111111]'
          }`}
        >
          <span>{item.label}</span>
          {isSeparateView && (
            <ArrowUpRight
              size={18}
              strokeWidth={1.8}
              className={`mt-0.5 transition-transform ${
                isActive ? 'opacity-80 translate-x-0.5 -translate-y-0.5' : 'opacity-45'
              }`}
            />
          )}
        </button>
      </div>
    );
  };

  return (
    <>
      {/* Minimal Floating Top-Center Pill Header */}
      <header className="fixed top-4 inset-x-0 z-50 flex justify-center pointer-events-none px-4">
        <AnimatePresence mode="wait" initial={false}>
          {!menuOpen && (
            <motion.div
              key="closed-pill-bar"
              initial={{ opacity: 0, y: -6, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4, scale: 0.96 }}
              transition={{ duration: 0.16 }}
              className="pointer-events-auto inline-flex items-center gap-1.5 backdrop-blur-md rounded-[18px]"
            >
              {/* Brand Pill */}
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  scrollTo(0, { duration: 1.15, force: true });
                }}
                aria-label="NutzyCraft Home"
                className={`h-10 px-4 rounded-[13px] font-semibold text-[13px] tracking-[0.08em] uppercase inline-flex items-center gap-2 transition-colors cursor-pointer ${pillSurface}`}
              >
                <span>NUTZYCRAFT</span>
              </button>

              {/* Sound Toggle Pill */}
              <button
                type="button"
                onClick={() => soundEngine.toggle()}
                aria-label={soundEnabled ? 'Mute UI sounds' : 'Enable UI sounds'}
                title={soundEnabled ? 'Sound ON — click to mute' : 'Sound OFF — click to enable'}
                className={`relative w-10 h-10 rounded-[13px] inline-flex items-center justify-center transition-colors cursor-pointer ${pillSurface}`}
              >
                {soundEnabled ? (
                  <Volume2 size={16} strokeWidth={2.2} />
                ) : (
                  <VolumeX size={16} strokeWidth={2} className="opacity-50" />
                )}
              </button>

              {/* Minimal 2-Line Menu Pill (=) */}
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setMenuOpen(true);
                }}
                aria-label="Open navigation menu"
                aria-expanded={menuOpen}
                className={`w-11 h-10 rounded-[13px] inline-flex flex-col items-center justify-center gap-[4.5px] transition-colors cursor-pointer ${pillSurface}`}
              >
                <span className="w-[15px] h-[1.7px] bg-current rounded-full" />
                <span className="w-[15px] h-[1.7px] bg-current rounded-full" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Expanded Centered Floating Menu Card with Hopping Acorn Mascot */}
      <AnimatePresence>
        {menuOpen && (
          <div
            className="fixed inset-0 z-[60] flex items-start justify-center pt-3 px-4"
            role="dialog"
            aria-modal="true"
            aria-label="Site navigation"
          >
            {/* Soft Bright Frosted Backdrop Veil */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => {
                soundEngine.playClick();
                setMenuOpen(false);
              }}
              className={`fixed inset-0 backdrop-blur-[2px] ${
                isDark ? 'bg-[#0D0D0F]/70' : 'bg-white/65'
              }`}
            />

            {/* Floating Rounded Menu Card */}
            <motion.div
              initial={{ opacity: 0, y: -12, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.95 }}
              transition={{ type: 'spring', stiffness: 360, damping: 28 }}
              data-lenis-prevent
              className={`relative z-10 w-[min(430px,92vw)] max-h-[92vh] overflow-y-auto rounded-[32px] p-5 pt-3.5 pb-7 shadow-[0_28px_64px_-22px_rgba(0,0,0,0.14)] ${
                isDark
                  ? 'bg-[#18181C]/95 text-white border border-white/[0.08]'
                  : 'bg-[#F3F3F5]/95 text-[#111111] border border-black/[0.04]'
              }`}
            >
              {/* Top Pill Row inside Expanded Card */}
              <div className="flex items-center justify-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    pendingScrollRef.current = 0;
                    setMenuOpen(false);
                  }}
                  className={`h-10 px-4 rounded-[13px] font-semibold text-[13px] tracking-[0.08em] uppercase inline-flex items-center cursor-pointer transition-colors ${
                    isDark
                      ? 'bg-white/12 hover:bg-white/18 text-white'
                      : 'bg-white hover:bg-white/80 text-[#111111] shadow-[0_1px_2px_rgba(0,0,0,0.03)]'
                  }`}
                >
                  NUTZYCRAFT
                </button>

                <button
                  type="button"
                  onClick={() => soundEngine.toggle()}
                  aria-label={soundEnabled ? 'Mute UI sounds' : 'Enable UI sounds'}
                  className={`w-10 h-10 rounded-[13px] inline-flex items-center justify-center cursor-pointer transition-colors ${
                    isDark
                      ? 'bg-white/12 hover:bg-white/18 text-white'
                      : 'bg-white hover:bg-white/80 text-[#111111] shadow-[0_1px_2px_rgba(0,0,0,0.03)]'
                  }`}
                >
                  {soundEnabled ? (
                    <Volume2 size={16} strokeWidth={2.2} />
                  ) : (
                    <VolumeX size={16} strokeWidth={2} className="opacity-50" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setMenuOpen(false);
                  }}
                  aria-label="Close navigation menu"
                  className={`w-11 h-10 rounded-[13px] inline-flex items-center justify-center cursor-pointer transition-colors ${
                    isDark
                      ? 'bg-white/12 hover:bg-white/18 text-white'
                      : 'bg-white hover:bg-white/80 text-[#111111] shadow-[0_1px_2px_rgba(0,0,0,0.03)]'
                  }`}
                >
                  <X size={17} strokeWidth={1.9} />
                </button>
              </div>

              {/* Vertical Navigation Links with Hopping Acorn Mascot */}
              <LayoutGroup id="floating-nav-mascot">
                <nav
                  className="mt-5 sm:mt-6 mb-5 sm:mb-6 pl-14 sm:pl-20 pr-3 sm:pr-4"
                  aria-label="Menu links"
                >
                  {/* On-page smooth-scroll sections */}
                  <div className="space-y-2">
                    {SECTION_MENU_ITEMS.map((item) => renderMenuRow(item, false))}
                  </div>

                  {/* Clean separator for dedicated overlays (Services catalog & Contact hub) */}
                  <div
                    className={`my-4 h-px w-40 ${
                      isDark ? 'bg-white/10' : 'bg-black/[0.08]'
                    }`}
                  />

                  <div className="space-y-2">
                    {DEDICATED_MENU_ITEMS.map((item) => renderMenuRow(item, true))}
                  </div>
                </nav>
              </LayoutGroup>

              {/* Bottom CTA + Rest Toggle Row */}
              <div className="pl-14 sm:pl-20 pr-3 sm:pr-4 pt-1 flex flex-wrap items-center gap-3.5 sm:gap-4">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setMenuOpen(false);
                    onOpenBrief();
                  }}
                  className={`rounded-[15px] px-5 py-3 text-[14px] font-medium transition-opacity hover:opacity-90 cursor-pointer ${
                    isDark ? 'bg-white text-[#111111]' : 'bg-[#111111] text-white'
                  }`}
                >
                  Start a project
                </button>

                <button
                  type="button"
                  onClick={toggleAcornRest}
                  className={`text-[13.5px] transition-colors cursor-pointer ${
                    isDark
                      ? 'text-white/55 hover:text-white'
                      : 'text-[#71717A] hover:text-[#111111]'
                  }`}
                >
                  {acornResting ? 'Wake the acorn' : 'Let the acorn rest'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
