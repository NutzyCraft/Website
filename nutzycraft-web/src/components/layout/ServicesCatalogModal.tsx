import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AppWindow,
  Bot,
  Brain,
  Building2,
  ChevronRight,
  Database,
  GitFork,
  ScanText,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import {
  AI_SERVICES,
  ENGINEERING_SERVICES,
  type ServiceIconName,
  type ServiceItem,
} from '../../data/services';
import { useSmoothScroll } from '../../providers/SmoothScrollProvider';
import { soundEngine } from '../../utils/soundEngine';
import { NutzyMascot } from '../mascot/NutzyMascot';

const ICON_MAP: Record<ServiceIconName, typeof Smartphone> = {
  Smartphone,
  AppWindow,
  Building2,
  GitFork,
  Database,
  Bot,
  Brain,
  ScanText,
  Sparkles,
};

interface ServicesCatalogModalProps {
  open: boolean;
  onClose: () => void;
  onSelectService: (service: ServiceItem) => void;
  onViewProjects: () => void;
  onTalkToEngineers: () => void;
}

export function ServicesCatalogModal({
  open,
  onClose,
  onSelectService,
  onViewProjects,
  onTalkToEngineers,
}: ServicesCatalogModalProps) {
  const { lockScroll, unlockScroll } = useSmoothScroll();

  useEffect(() => {
    if (!open) return;
    lockScroll();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      unlockScroll();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, lockScroll, unlockScroll, onClose]);

  const renderColumn = (heading: string, items: ServiceItem[]) => (
    <div>
      <p className="text-[12.5px] font-semibold uppercase tracking-wider text-[#9CA3AF] mb-4">
        {heading}
      </p>
      <div className="space-y-1.5">
        {items.map((service) => {
          const Icon = ICON_MAP[service.icon];
          return (
            <button
              key={service.id}
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onSelectService(service);
              }}
              className="w-full text-left flex items-start gap-3.5 p-3 -mx-3 rounded-2xl hover:bg-[#F5F5F7] transition-colors group cursor-pointer"
            >
              <span className="w-9 h-9 rounded-xl bg-[#F4F4F5] group-hover:bg-white border border-black/[0.04] flex items-center justify-center shrink-0 mt-0.5 text-[#111111] transition-colors">
                <Icon size={17} strokeWidth={1.7} />
              </span>
              <span className="flex-1 min-w-0">
                <span className="flex items-center justify-between gap-2">
                  <span className="text-[15px] font-semibold text-[#111111] tracking-[-0.01em]">
                    {service.title}
                  </span>
                  <ChevronRight
                    size={15}
                    className="text-[#9CA3AF] opacity-0 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all shrink-0"
                  />
                </span>
                <span className="block text-[13px] text-[#6B7280] mt-0.5 leading-snug">
                  {service.subtitle}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[64] flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="services-catalog-title"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => {
              soundEngine.playClick();
              onClose();
            }}
            className="fixed inset-0 bg-black/40 backdrop-blur-xs"
          />

          {/* Centered 2-Column Engineering & AI Services Showcase */}
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            data-lenis-prevent
            className="relative z-10 w-full max-w-4xl max-h-[88vh] overflow-y-auto bg-white rounded-[30px] shadow-2xl border border-black/[0.06] p-6 sm:p-9"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 pb-6 border-b border-[#EFEFEF]">
              <div className="flex items-center gap-3.5">
                <NutzyMascot size={58} mood="happy" trackCursor={false} />
                <div>
                  <p className="text-[12px] font-semibold uppercase tracking-wider text-[#0066FF]">
                    NutzyCraft Capabilities
                  </p>
                  <h2
                    id="services-catalog-title"
                    className="text-[24px] sm:text-[28px] font-medium tracking-[-0.025em] text-[#111111] leading-tight mt-0.5"
                  >
                    Engineering &amp; AI Services
                  </h2>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onClose();
                }}
                aria-label="Close services catalog"
                className="w-9 h-9 rounded-full bg-[#F4F4F5] hover:bg-[#E5E5E7] flex items-center justify-center text-[#111111] transition-colors shrink-0 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {/* 2-Column Engineering & AI Grid */}
            <div className="mt-7 grid grid-cols-1 md:grid-cols-2 gap-x-14 gap-y-8 relative">
              <div className="md:border-r md:border-[#F0F0F2] md:pr-10">
                {renderColumn('Engineering', ENGINEERING_SERVICES)}
              </div>
              <div>{renderColumn('AI', AI_SERVICES)}</div>
            </div>

            {/* Bottom Action Bar */}
            <div className="mt-8 pt-5 border-t border-[#EEEEEE] flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-6">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onViewProjects();
                  }}
                  className="text-[14px] font-medium text-[#0066FF] hover:text-[#0052CC] inline-flex items-center gap-1 group cursor-pointer"
                >
                  <span>View completed projects</span>
                  <ChevronRight
                    size={15}
                    className="group-hover:translate-x-0.5 transition-transform"
                  />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onTalkToEngineers();
                  }}
                  className="text-[14px] font-medium text-[#0066FF] hover:text-[#0052CC] inline-flex items-center gap-1 group cursor-pointer"
                >
                  <span>Talk to our engineers</span>
                  <ChevronRight
                    size={15}
                    className="group-hover:translate-x-0.5 transition-transform"
                  />
                </button>
              </div>
              <p className="text-[12.5px] text-[#9CA3AF]">
                Click any service to inspect deliverables &amp; stack
              </p>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
