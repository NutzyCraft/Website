import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AppWindow,
  ArrowLeft,
  ArrowRight,
  Bot,
  Brain,
  Building2,
  Check,
  Clock,
  Database,
  GitFork,
  ScanText,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import { NUTZYCRAFT_CONTACT } from '../../data/contact';
import {
  SERVICES,
  type ServiceIconName,
  type ServiceItem,
} from '../../data/services';
import { PROJECTS } from '../../data/projects';
import { useSmoothScroll } from '../../providers/SmoothScrollProvider';
import { soundEngine } from '../../utils/soundEngine';
import { ProjectMockupCard } from '../cards/ProjectMockupCard';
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

interface ServiceDrawerProps {
  service: ServiceItem | null;
  onSelectService: (service: ServiceItem) => void;
  onBackToCatalog: () => void;
  onClose: () => void;
  onStartServiceProject: (service: ServiceItem) => void;
}

export function ServiceDrawer({
  service,
  onSelectService,
  onBackToCatalog,
  onClose,
  onStartServiceProject,
}: ServiceDrawerProps) {
  const { lockScroll, unlockScroll } = useSmoothScroll();

  useEffect(() => {
    if (!service) return;
    lockScroll();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      unlockScroll();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [service, lockScroll, unlockScroll, onClose]);

  const Icon = service ? ICON_MAP[service.icon] : Smartphone;
  const matchedProject = service ? PROJECTS[service.matchedProjectId] : null;

  return (
    <AnimatePresence>
      {service && (
        <div
          className="fixed inset-0 z-[65] flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label={service.title}
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/35 backdrop-blur-xs"
          />

          {/* Slide-Over Panel */}
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 340, damping: 32 }}
            data-lenis-prevent
            className="relative z-10 max-w-lg w-full bg-white shadow-2xl h-full p-6 sm:p-8 overflow-y-auto flex flex-col justify-between"
          >
            <div>
              {/* Top Bar */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onBackToCatalog();
                    }}
                    className="inline-flex items-center gap-1 text-[12px] font-medium text-[#6B7280] hover:text-[#111111] px-2.5 py-1 rounded-full bg-[#F4F4F5] hover:bg-[#E7E7EB] transition-colors cursor-pointer"
                  >
                    <ArrowLeft size={13} />
                    <span>All services</span>
                  </button>
                  <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wider text-[#0066FF] bg-[#0066FF]/10 px-3 py-1 rounded-full">
                    <Icon size={13} />
                    <span>{service.column === 'engineering' ? 'Engineering' : 'AI Practice'}</span>
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onClose();
                  }}
                  aria-label="Close service drawer"
                  className="w-9 h-9 rounded-full bg-[#F4F4F5] hover:bg-[#E5E5E7] flex items-center justify-center text-[#111111] transition-colors cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Service Title & Overview */}
              <h3 className="text-[28px] font-medium tracking-[-0.025em] text-[#111111] mt-5 leading-tight">
                {service.title}
              </h3>
              <p className="text-[14.5px] text-[#6B7280] mt-2.5 leading-relaxed">
                {service.overview}
              </p>

              {/* Delivery Timeline Pill */}
              <div className="mt-5 inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#F5F5F7] text-[13px] font-medium text-[#111111]">
                <Clock size={15} className="text-[#6B7280]" />
                <span>Typical Sri Lanka / Global delivery:</span>
                <span className="font-semibold">{service.timeline}</span>
              </div>

              {/* 4 Concrete Deliverables */}
              <div className="mt-7">
                <p className="text-[12px] font-semibold uppercase tracking-wider text-[#9CA3AF] mb-3">
                  What ships cleanly
                </p>
                <ul className="space-y-2.5">
                  {service.deliverables.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 text-[14px] text-[#111111]/85"
                    >
                      <span className="w-5 h-5 rounded-full bg-[#F4F4F5] flex items-center justify-center shrink-0 mt-0.5">
                        <Check size={12} className="text-[#111111]" />
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Tech Stack Badges */}
              <div className="mt-7">
                <p className="text-[12px] font-semibold uppercase tracking-wider text-[#9CA3AF] mb-2.5">
                  Core stack
                </p>
                <div className="flex flex-wrap gap-2">
                  {service.techStack.map((tech) => (
                    <span
                      key={tech}
                      className="px-3 py-1 rounded-lg bg-[#F5F5F7] border border-black/[0.05] text-[12.5px] font-medium text-[#111111]"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>

              {/* Matched Completed NutzyCraft Project Card */}
              {matchedProject && (
                <div className="mt-7 pt-6 border-t border-[#EEEEEE]">
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-[12px] font-semibold uppercase tracking-wider text-[#9CA3AF]">
                      Matched completed build
                    </p>
                    <span className="text-[12px] font-medium text-[#111111]">
                      {matchedProject.shortName}
                    </span>
                  </div>
                  <div className="h-[196px] w-full">
                    <ProjectMockupCard id={matchedProject.id} variant="mini" />
                  </div>
                </div>
              )}

              {/* Quick Switcher across all 9 services */}
              <div className="mt-7 pt-6 border-t border-[#EEEEEE]">
                <p className="text-[12px] font-semibold uppercase tracking-wider text-[#9CA3AF] mb-2.5">
                  Explore other capabilities
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {SERVICES.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        onSelectService(s);
                      }}
                      className={`px-2.5 py-1 rounded-full text-[12px] font-medium transition-colors cursor-pointer ${
                        s.id === service.id
                          ? 'bg-[#111111] text-white'
                          : 'bg-[#F4F4F5] text-[#6B7280] hover:text-[#111111]'
                      }`}
                    >
                      {s.title}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Bottom Primary CTA */}
            <div className="mt-8 pt-5 border-t border-[#EEEEEE]">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onStartServiceProject(service);
                }}
                className="w-full bg-[#111111] hover:opacity-90 text-white rounded-full py-3.5 px-6 text-[14px] font-medium inline-flex items-center justify-center gap-2 transition-opacity cursor-pointer"
              >
                <span>Start a {service.title} Project</span>
                <ArrowRight size={15} />
              </button>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}

interface StudioInfoDrawerProps {
  mode: 'careers' | 'privacy' | null;
  onClose: () => void;
  onApply: (role: string) => void;
}

const OPEN_ROLES = [
  {
    title: 'Senior Full-Stack Engineer (React / Spring Boot)',
    location: 'Colombo · Hybrid / Remote',
    type: 'Full-Time',
  },
  {
    title: 'Applied AI Engineer (RAG, Agents & FastAPI)',
    location: 'Sri Lanka · Remote-First',
    type: 'Full-Time',
  },
  {
    title: 'Product & Motion Designer (Figma + Interactive Systems)',
    location: 'Colombo · Hybrid',
    type: 'Contract / Full-Time',
  },
];

export function StudioInfoDrawer({ mode, onClose, onApply }: StudioInfoDrawerProps) {
  const { lockScroll, unlockScroll } = useSmoothScroll();

  useEffect(() => {
    if (!mode) return;
    lockScroll();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      unlockScroll();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mode, lockScroll, unlockScroll, onClose]);

  return (
    <AnimatePresence>
      {mode && (
        <div
          className="fixed inset-0 z-[65] flex justify-end"
          role="dialog"
          aria-modal="true"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/35 backdrop-blur-xs"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 340, damping: 32 }}
            data-lenis-prevent
            className="relative z-10 max-w-md w-full bg-white shadow-2xl h-full p-6 sm:p-8 overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-semibold uppercase tracking-wider text-[#0066FF]">
                {mode === 'careers' ? 'Join NutzyCraft' : 'Legal & Privacy'}
              </span>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onClose();
                }}
                aria-label="Close panel"
                className="w-9 h-9 rounded-full bg-[#F4F4F5] hover:bg-[#E5E5E7] flex items-center justify-center text-[#111111] cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {mode === 'careers' ? (
              <div className="mt-5">
                <div className="flex items-center gap-3">
                  <NutzyMascot size={58} mood="happy" trackCursor={false} />
                  <div>
                    <h3 className="text-[22px] font-medium tracking-tight text-[#111111] leading-tight">
                      Join the Engineering Squad
                    </h3>
                    <p className="text-[13px] text-[#6B7280] mt-0.5">
                      Small senior teams, zero bloat, real shipped craft.
                    </p>
                  </div>
                </div>

                <div className="mt-7 space-y-3">
                  {OPEN_ROLES.map((role) => (
                    <div
                      key={role.title}
                      className="rounded-2xl bg-[#F5F5F7] border border-black/[0.05] p-4 flex flex-col gap-3"
                    >
                      <div>
                        <p className="text-[14.5px] font-semibold text-[#111111]">
                          {role.title}
                        </p>
                        <p className="text-[12.5px] text-[#6B7280] mt-0.5">
                          {role.location} · {role.type}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          onApply(role.title);
                        }}
                        className="text-[13px] font-medium text-[#0066FF] hover:underline w-fit cursor-pointer"
                      >
                        Introduce yourself →
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="mt-5 space-y-4 text-[14px] text-[#6B7280] leading-relaxed">
                <h3 className="text-[24px] font-medium tracking-tight text-[#111111]">
                  Privacy &amp; Client IP Terms
                </h3>
                <p>
                  <strong className="text-[#111111]">100% Client IP Ownership:</strong>{' '}
                  Upon settlement of final project milestones, all custom source code,
                  design systems, models, and documentation authored by {NUTZYCRAFT_CONTACT.companyName}
                  {' '}transfer exclusively to the client.
                </p>
                <p>
                  <strong className="text-[#111111]">Confidentiality &amp; NDA:</strong>{' '}
                  Every discovery call, architecture proposal, and dataset shared with our
                  engineers is protected under strict mutual confidentiality.
                </p>
                <p>
                  <strong className="text-[#111111]">Zero Third-Party Tracking:</strong>{' '}
                  This studio site uses zero invasive ad trackers. Project briefs submitted
                  in the form stay strictly between you and our engineering desk at{' '}
                  <a
                    href={NUTZYCRAFT_CONTACT.emailHref}
                    className="text-[#111111] font-medium underline"
                  >
                    {NUTZYCRAFT_CONTACT.email}
                  </a>{' '}
                  or{' '}
                  <a
                    href={NUTZYCRAFT_CONTACT.phoneHref}
                    className="text-[#111111] font-medium underline tabular-nums"
                  >
                    {NUTZYCRAFT_CONTACT.phoneDisplay}
                  </a>
                  .
                </p>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
