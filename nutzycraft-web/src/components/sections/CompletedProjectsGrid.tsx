import { useEffect, useState } from 'react';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { GRID_PROJECT_IDS, PROJECTS, type ProjectCardId } from '../../data/projects';
import { soundEngine } from '../../utils/soundEngine';
import { ProjectMockupCard } from '../cards/ProjectMockupCard';
import { NutzyMascot } from '../mascot/NutzyMascot';

interface CompletedProjectsGridProps {
  externalSelectedId: ProjectCardId | null;
  onClearExternalSelection: () => void;
  onBuildSimilar: (projectTitle: string, category: string) => void;
}

export function CompletedProjectsGrid({
  externalSelectedId,
  onClearExternalSelection,
  onBuildSimilar,
}: CompletedProjectsGridProps) {
  const [hoveredId, setHoveredId] = useState<ProjectCardId | null>(null);
  const [selectedId, setSelectedId] = useState<ProjectCardId | null>(null);
  const [toastStage, setToastStage] = useState<0 | 1 | 2>(0);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const sync = () => setIsMobile(window.innerWidth < 640);
    sync();
    window.addEventListener('resize', sync);
    return () => window.removeEventListener('resize', sync);
  }, []);

  // Even before hover, keep the chunky mascot visibly perched in the center of the 2x3 grid (matches frames f_20 & f_23!)
  const mascotCardId: ProjectCardId = hoveredId ?? 'workspace';

  // Sync external selection from Navbar Projects dropdown
  useEffect(() => {
    if (externalSelectedId) {
      setSelectedId(externalSelectedId);
      onClearExternalSelection();
    }
  }, [externalSelectedId, onClearExternalSelection]);

  // Escape closes expanded card cleanly
  useEffect(() => {
    if (!selectedId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        soundEngine.playClick();
        setSelectedId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedId]);

  // Simulated live incoming updates + floating priority toast after expanding
  useEffect(() => {
    if (!selectedId) {
      setToastStage(0);
      return;
    }
    setToastStage(0);
    const t1 = window.setTimeout(() => {
      setToastStage(1);
      soundEngine.playPop();
    }, 850);
    const t2 = window.setTimeout(() => {
      setToastStage(2);
      soundEngine.playPop();
    }, 2800);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [selectedId]);

  const activeProject = selectedId ? PROJECTS[selectedId] : null;
  const currentToast =
    activeProject && toastStage > 0
      ? activeProject.toasts[(toastStage - 1) % activeProject.toasts.length]
      : null;

  const subtitleText = !selectedId
    ? 'Click a completed project. That is the whole portfolio.'
    : toastStage === 0
      ? 'Nothing waiting'
      : toastStage === 1
        ? 'Holding 1 update'
        : 'Holding 2 updates';

  return (
    <section id="projects" className="py-24 md:py-28 max-w-6xl mx-auto px-5 md:px-6 bg-white">
      {/* Header */}
      <div className="text-center max-w-2xl mx-auto">
        <h2 className="type-section text-[#111111]">
          Pick a project. See the build.
        </h2>
        <p className="text-[13.5px] text-[#6B7280] mt-2.5 h-5 transition-all">
          {subtitleText}
        </p>
      </div>

      {/* 2x3 Interactive Grid / Expanded Case Study View */}
      <LayoutGroup id="completed-projects-group">
        <div className="mt-12 md:mt-14 min-h-[540px]">
          {!selectedId ? (
            <motion.div
              layout
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7"
              onMouseLeave={() => setHoveredId(null)}
            >
              {GRID_PROJECT_IDS.map((pid) => {
                const project = PROJECTS[pid];
                const isHovered = hoveredId === pid;
                const isDimmed = hoveredId !== null && hoveredId !== pid;
                const showMascotHere = mascotCardId === pid;

                return (
                  <motion.div
                    key={pid}
                    layoutId={`project-card-${pid}`}
                    onMouseEnter={() => {
                      if (hoveredId !== pid) {
                        setHoveredId(pid);
                        soundEngine.playHover();
                      }
                    }}
                    onClick={() => {
                      soundEngine.playWhoosh();
                      setSelectedId(pid);
                    }}
                    className="relative cursor-pointer group focus:outline-none"
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        soundEngine.playWhoosh();
                        setSelectedId(pid);
                      }
                    }}
                    aria-label={`Inspect ${project.title}`}
                  >
                    {/* Shared-element Mascot perched cleanly without covering neighboring cards on mobile */}
                    {showMascotHere && (
                      <motion.div
                        layoutId="portfolio-mascot"
                        transition={{ type: 'spring', stiffness: 360, damping: 24 }}
                        className={`absolute left-1/2 -translate-x-1/2 z-30 pointer-events-none ${
                          hoveredId === null ? '-top-12 sm:top-auto sm:-bottom-10' : '-top-12 sm:-top-16'
                        }`}
                      >
                        <NutzyMascot
                          size={isMobile ? 84 : 116}
                          mood={isHovered ? 'curious' : 'idle'}
                          excited={isHovered}
                        />
                      </motion.div>
                    )}

                    <div
                      className={`h-[248px] transition-all duration-300 ${
                        isDimmed
                          ? 'fx-grid-blur scale-[0.985]'
                          : isHovered
                            ? 'scale-[1.015]'
                            : ''
                      }`}
                    >
                      <ProjectMockupCard id={pid} variant="grid" />
                    </div>

                    {/* Subtle card caption below */}
                    <div
                      className={`mt-3 flex items-center justify-between px-1 transition-opacity duration-200 ${
                        isDimmed ? 'opacity-45' : 'opacity-100'
                      }`}
                    >
                      <span className="text-[14px] font-medium text-[#111111]">
                        {project.shortName}
                      </span>
                      <span className="text-[12px] text-[#6B7280]">
                        {project.category}
                      </span>
                    </div>
                  </motion.div>
                );
              })}
            </motion.div>
          ) : (
            activeProject && (
              <div className="max-w-[680px] mx-auto pt-8 sm:pt-0">
                <div className="relative">
                  {/* Shared-element Mascot hops onto top-right shoulder of expanded card */}
                  <motion.div
                    layoutId="portfolio-mascot"
                    transition={{ type: 'spring', stiffness: 320, damping: 24 }}
                    className="absolute -top-14 sm:-top-18 right-4 sm:right-5 md:right-7 z-30"
                  >
                    <NutzyMascot size={isMobile ? 92 : 128} mood="happy" interactive excited />
                  </motion.div>

                  {/* Expanded Project Card */}
                  <motion.div
                    layoutId={`project-card-${selectedId}`}
                    transition={{ type: 'spring', stiffness: 300, damping: 28 }}
                    className="h-[268px] sm:h-[340px] md:h-[370px] w-full"
                  >
                    <ProjectMockupCard id={selectedId} variant="expanded" />
                  </motion.div>

                  {/* Floating Priority Toast on right margin */}
                  <AnimatePresence mode="wait">
                    {currentToast && (
                      <motion.div
                        key={`${selectedId}-${toastStage}`}
                        initial={{ opacity: 0, x: 24, scale: 0.94 }}
                        animate={{ opacity: 1, x: 0, scale: 1 }}
                        exit={{ opacity: 0, x: 18, scale: 0.94 }}
                        transition={{ type: 'spring', stiffness: 360, damping: 26 }}
                        className={`mt-3 md:mt-0 md:absolute md:top-1/2 md:-right-6 lg:-right-24 md:-translate-y-1/2 z-30 rounded-full px-4 py-2 text-[12.5px] font-medium shadow-lg w-fit mx-auto md:mx-0 ${
                          currentToast.tone === 'dark'
                            ? 'bg-[#111111] text-white'
                            : 'bg-[#FFE14D] text-[#111111]'
                        }`}
                      >
                        <span className="font-semibold">{currentToast.tag}</span>
                        <span className="mx-1.5 opacity-60">·</span>
                        <span>{currentToast.message}</span>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Case Study Spec Drawer Strip Directly Below Expanded Card */}
                <motion.div
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.14, duration: 0.28 }}
                  className="mt-6 rounded-2xl bg-[#F5F5F7] border border-black/[0.06] p-5 md:p-6"
                >
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                    <div className="space-y-1.5 max-w-lg">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-[18px] font-semibold text-[#111111] tracking-tight">
                          {activeProject.title}
                        </h3>
                        <span className="text-[11.5px] font-medium text-[#6B7280] bg-white px-2.5 py-0.5 rounded-full border border-black/[0.05]">
                          {activeProject.deliveryMetric}
                        </span>
                      </div>
                      <p className="text-[14px] text-[#6B7280] leading-relaxed">
                        {activeProject.problemSolved}
                      </p>
                    </div>
                  </div>

                  {/* Tech Stack Pills + Action Buttons */}
                  <div className="mt-5 pt-4 border-t border-black/[0.06] flex flex-wrap items-center justify-between gap-4">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {activeProject.techStack.map((tech) => (
                        <span
                          key={tech}
                          className="bg-white border border-black/[0.06] px-2.5 py-1 rounded-md text-[12px] font-medium text-[#111111]"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>

                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          setSelectedId(null);
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white hover:bg-[#ECECEF] border border-black/[0.08] text-[13px] font-medium text-[#111111] transition-colors cursor-pointer"
                      >
                        <ArrowLeft size={14} />
                        <span>All projects</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          onBuildSimilar(activeProject.title, activeProject.category);
                        }}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#111111] hover:opacity-90 text-[13px] font-medium text-white transition-opacity cursor-pointer"
                      >
                        <span>Build similar project</span>
                        <ArrowUpRight size={14} />
                      </button>
                    </div>
                  </div>
                </motion.div>
              </div>
            )
          )}
        </div>
      </LayoutGroup>
    </section>
  );
}
