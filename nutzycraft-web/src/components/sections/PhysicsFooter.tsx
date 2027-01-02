import { useEffect, useRef, useState } from 'react';
import Matter from 'matter-js';
import { Clock, ExternalLink, FileSpreadsheet, Mail, Phone } from 'lucide-react';
import { NUTZYCRAFT_CONTACT } from '../../data/contact';
import { useSmoothScroll } from '../../providers/SmoothScrollProvider';
import { soundEngine } from '../../utils/soundEngine';
import { NutzyMascot, type MascotMood } from '../mascot/NutzyMascot';

interface FooterPillSpec {
  id: string;
  label: string;
  bgClass: string;
  textClass: string;
  action: 'privacy' | 'careers' | 'faq' | 'pricing' | 'process' | 'brief';
  offsetX: number;
}

// Ordered bottom -> top matching reference frames z_06 -> z_12:
// Lightest ghost slab at bottom stepping cleanly up to solid obsidian black CTA slab on top!
const FOOTER_PILLS: FooterPillSpec[] = [
  {
    id: 'pill-privacy',
    label: 'Privacy and terms',
    bgClass: 'bg-[#F8F8FA]',
    textClass: 'text-[#A1A1AA]',
    action: 'privacy',
    offsetX: -14,
  },
  {
    id: 'pill-careers',
    label: 'Careers',
    bgClass: 'bg-[#F2F2F4]',
    textClass: 'text-[#71717A]',
    action: 'careers',
    offsetX: 16,
  },
  {
    id: 'pill-faq',
    label: 'Questions',
    bgClass: 'bg-[#EAEAEF]',
    textClass: 'text-[#27272A]',
    action: 'faq',
    offsetX: -20,
  },
  {
    id: 'pill-pricing',
    label: 'Pricing',
    bgClass: 'bg-[#E1E1E6]',
    textClass: 'text-[#18181B]',
    action: 'pricing',
    offsetX: 18,
  },
  {
    id: 'pill-process',
    label: 'What it does',
    bgClass: 'bg-[#D6D6DC]',
    textClass: 'text-[#111111]',
    action: 'process',
    offsetX: -12,
  },
  {
    id: 'pill-start',
    label: 'Start a project',
    bgClass: 'bg-[#0B0B0D] shadow-[0_14px_30px_-14px_rgba(0,0,0,0.45)]',
    textClass: 'text-white',
    action: 'brief',
    offsetX: 6,
  },
];

interface PhysicsFooterProps {
  onOpenBrief: () => void;
  onOpenCareers: () => void;
  onOpenPrivacy: () => void;
  onOpenServices: () => void;
  onOpenContact: () => void;
  onOpenLeads: () => void;
  leadCount: number;
}

export function PhysicsFooter({
  onOpenBrief,
  onOpenCareers,
  onOpenPrivacy,
  onOpenServices,
  onOpenContact,
  onOpenLeads,
  leadCount,
}: PhysicsFooterProps) {
  const { scrollTo } = useSmoothScroll();
  const containerRef = useRef<HTMLDivElement>(null);
  const pillRefs = useRef<(HTMLDivElement | null)[]>([]);
  const mascotDomRef = useRef<HTMLDivElement>(null);

  const [spawned, setSpawned] = useState(false);
  const [mascotMood, setMascotMood] = useState<MascotMood>('idle');
  const [mascotExcited, setMascotExcited] = useState(false);
  const [hoveredPillIdx, setHoveredPillIdx] = useState<number>(-1);
  const [pillWidth, setPillWidth] = useState(640);
  const [pillHeight, setPillHeight] = useState(64);
  const [mascotSize, setMascotSize] = useState(144);

  const actionsRef = useRef({ onOpenBrief, onOpenCareers, onOpenPrivacy, scrollTo });
  actionsRef.current = { onOpenBrief, onOpenCareers, onOpenPrivacy, scrollTo };

  // Trigger physics spawn once footer enters viewport
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setSpawned(true);
          io.disconnect();
        }
      },
      { threshold: 0.16 },
    );
    io.observe(container);
    return () => io.disconnect();
  }, []);

  // Real Matter.js 2D Physics Simulation (direct ref.style.transform updates at 60/120fps)
  useEffect(() => {
    if (!spawned) return;
    const container = containerRef.current;
    if (!container) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const width = container.clientWidth;
    const height = container.clientHeight;
    const pWidth = Math.min(680, Math.round(width * (width < 640 ? 0.9 : 0.86)));
    const pHeight = width < 640 ? 52 : 64;
    const mSize = width < 640 ? 98 : 144;
    const mascotRadius = Math.round(mSize * 0.45);
    setPillWidth(pWidth);
    setPillHeight(pHeight);
    setMascotSize(mSize);

    if (prefersReduced) {
      FOOTER_PILLS.forEach((pill, idx) => {
        const el = pillRefs.current[idx];
        if (!el) return;
        const x = (width - pWidth) / 2 + pill.offsetX;
        const y = height - 16 - (idx + 1) * (pHeight + 2);
        el.style.opacity = '1';
        el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      });
      if (mascotDomRef.current) {
        const mx = width / 2 - mSize / 2;
        const my = height - 16 - FOOTER_PILLS.length * (pHeight + 2) - mSize;
        mascotDomRef.current.style.opacity = '1';
        mascotDomRef.current.style.transform = `translate3d(${mx}px, ${my}px, 0)`;
      }
      return;
    }

    const engine = Matter.Engine.create({
      gravity: { x: 0, y: 1.25, scale: 0.001 },
    });
    const world = engine.world;

    const wallThickness = 80;
    const buildWalls = (w: number, h: number) => [
      Matter.Bodies.rectangle(w / 2, h + wallThickness / 2 - 10, w + wallThickness * 2, wallThickness, {
        isStatic: true,
        friction: 0.9,
        label: 'wall-floor',
      }),
      Matter.Bodies.rectangle(-wallThickness / 2, h / 2, wallThickness, h * 3, {
        isStatic: true,
        label: 'wall-left',
      }),
      Matter.Bodies.rectangle(w + wallThickness / 2, h / 2, wallThickness, h * 3, {
        isStatic: true,
        label: 'wall-right',
      }),
      Matter.Bodies.rectangle(w / 2, -320, w + wallThickness * 2, wallThickness, {
        isStatic: true,
        label: 'wall-ceiling',
      }),
    ];

    let walls = buildWalls(width, height);
    Matter.Composite.add(world, walls);

    const pillBodies: (Matter.Body | null)[] = new Array(FOOTER_PILLS.length).fill(null);
    let mascotBody: Matter.Body | null = null;
    const spawnTimers: number[] = [];

    // Spawn 6 architectural slabs sequentially (130ms apart) so they cascade & stack cleanly like z_06 -> z_10!
    FOOTER_PILLS.forEach((pill, idx) => {
      const timer = window.setTimeout(() => {
        const scaledOffset = width < 640 ? pill.offsetX * 0.4 : pill.offsetX;
        const body = Matter.Bodies.rectangle(
          width / 2 + scaledOffset,
          -50 - idx * 12,
          pWidth,
          pHeight,
          {
            chamfer: { radius: 18 },
            restitution: 0.14,
            friction: 0.92,
            frictionAir: 0.012,
            density: 0.025, // Heavy architectural slabs stay neatly stacked even when bouncing the mascot on top!
            angle: (idx % 2 === 0 ? -1 : 1) * 0.025,
            label: pill.id,
          },
        );
        pillBodies[idx] = body;
        Matter.Composite.add(world, body);
      }, idx * 130);
      spawnTimers.push(timer);
    });

    // Spawn big buoyant throwable acorn right above the black "Start a project" slab
    const mascotTimer = window.setTimeout(() => {
      const startOffsetX = width < 640 ? 36 : 88;
      mascotBody = Matter.Bodies.circle(width / 2 + startOffsetX, -90, mascotRadius, {
        restitution: 0.66,
        friction: 0.35,
        frictionAir: 0.012,
        density: 0.0026,
        label: 'nutzy-mascot',
      });
      Matter.Composite.add(world, mascotBody);
    }, FOOTER_PILLS.length * 130 + 220);
    spawnTimers.push(mascotTimer);

    // Interactive MouseConstraint (mouse + touch) without capturing wheel scrolling
    const mouse = Matter.Mouse.create(container);
    const mouseWithEvents = mouse as unknown as {
      mousewheel?: EventListener;
    };
    if (mouseWithEvents.mousewheel) {
      container.removeEventListener('wheel', mouseWithEvents.mousewheel);
      container.removeEventListener('mousewheel', mouseWithEvents.mousewheel);
      container.removeEventListener('DOMMouseScroll', mouseWithEvents.mousewheel);
    }

    const mouseConstraint = Matter.MouseConstraint.create(engine, {
      mouse,
      constraint: {
        stiffness: 0.24,
        damping: 0.08,
        render: { visible: false },
      },
    });
    Matter.Composite.add(world, mouseConstraint);

    let moodOverrideTimer: number | null = null;
    const flashMood = (mood: MascotMood, durationMs: number, excited = false) => {
      setMascotMood(mood);
      setMascotExcited(excited);
      if (moodOverrideTimer) window.clearTimeout(moodOverrideTimer);
      moodOverrideTimer = window.setTimeout(() => {
        setMascotMood('idle');
        setMascotExcited(false);
        moodOverrideTimer = null;
      }, durationMs);
    };

    let downState: {
      x: number;
      y: number;
      time: number;
      hitPillIdx: number;
      hitMascot: boolean;
    } | null = null;

    const getLocalPoint = (clientX: number, clientY: number) => {
      const rect = container.getBoundingClientRect();
      return { x: clientX - rect.left, y: clientY - rect.top };
    };

    const hitTestPill = (pt: { x: number; y: number }) => {
      for (let i = pillBodies.length - 1; i >= 0; i--) {
        const b = pillBodies[i];
        if (b && Matter.Bounds.contains(b.bounds, pt) && Matter.Vertices.contains(b.vertices, pt)) {
          return i;
        }
      }
      return -1;
    };

    const hitTestMascot = (pt: { x: number; y: number }) => {
      if (!mascotBody) return false;
      return Math.hypot(pt.x - mascotBody.position.x, pt.y - mascotBody.position.y) <= mascotRadius + 16;
    };

    const onPointerMove = (e: PointerEvent) => {
      const pt = getLocalPoint(e.clientX, e.clientY);
      const overMascot = hitTestMascot(pt);
      const overPill = overMascot ? -1 : hitTestPill(pt);
      setHoveredPillIdx((prev) => (prev === overPill ? prev : overPill));
      container.style.cursor = overMascot
        ? 'grab'
        : overPill >= 0
          ? 'pointer'
          : 'default';
    };

    const onPointerDown = (e: PointerEvent) => {
      const pt = getLocalPoint(e.clientX, e.clientY);
      const hitMascot = hitTestMascot(pt);
      const hitPillIdx = hitMascot ? -1 : hitTestPill(pt);
      if (hitMascot) {
        container.style.cursor = 'grabbing';
        container.style.touchAction = 'none';
        setMascotExcited(true);
      }
      downState = {
        x: e.clientX,
        y: e.clientY,
        time: performance.now(),
        hitPillIdx,
        hitMascot,
      };
    };

    const resetPointerInteraction = (clientX?: number, clientY?: number) => {
      container.style.touchAction = 'pan-y';
      if (clientX !== undefined && clientY !== undefined) {
        const pt = getLocalPoint(clientX, clientY);
        const overMascot = hitTestMascot(pt);
        const overPill = overMascot ? -1 : hitTestPill(pt);
        setHoveredPillIdx((prev) => (prev === overPill ? prev : overPill));
        container.style.cursor = overMascot
          ? 'grab'
          : overPill >= 0
            ? 'pointer'
            : 'default';
      } else {
        container.style.cursor = 'default';
        setHoveredPillIdx(-1);
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!downState) return;
      const dist = Math.hypot(e.clientX - downState.x, e.clientY - downState.y);
      const elapsed = performance.now() - downState.time;
      const { hitPillIdx, hitMascot } = downState;
      downState = null;

      resetPointerInteraction(e.clientX, e.clientY);

      // Short tap/poke on the Acorn launches a joyful smiling hop (matches z_16!)
      if (hitMascot && dist < 12 && elapsed < 360 && mascotBody) {
        const kickX = (Math.random() - 0.5) * 9;
        Matter.Body.setVelocity(mascotBody, { x: kickX, y: -12.5 });
        Matter.Body.setAngularVelocity(mascotBody, (Math.random() - 0.5) * 0.25);
        soundEngine.playPop();
        flashMood('happy', 780, true);
        return;
      }

      if (hitMascot && !moodOverrideTimer) {
        setMascotExcited(false);
      }

      // Short click on any stacked pill navigates or opens its drawer/modal!
      if (hitPillIdx >= 0 && dist < 10 && elapsed < 360) {
        const spec = FOOTER_PILLS[hitPillIdx];
        soundEngine.playClick();
        if (spec.action === 'brief') actionsRef.current.onOpenBrief();
        else if (spec.action === 'careers') actionsRef.current.onOpenCareers();
        else if (spec.action === 'privacy') actionsRef.current.onOpenPrivacy();
        else if (spec.action === 'faq') actionsRef.current.scrollTo('#faq', { offset: 0 });
        else if (spec.action === 'pricing') actionsRef.current.scrollTo('#pricing', { offset: 0 });
        else if (spec.action === 'process') actionsRef.current.scrollTo('#process', { offset: 0 });
      }
    };

    const onPointerCancel = () => {
      downState = null;
      resetPointerInteraction();
      if (!moodOverrideTimer) setMascotExcited(false);
    };

    container.addEventListener('pointermove', onPointerMove);
    container.addEventListener('pointerdown', onPointerDown);
    container.addEventListener('pointerup', onPointerUp);
    container.addEventListener('pointercancel', onPointerCancel);
    container.addEventListener('pointerleave', onPointerCancel);

    // Collision bounce audio + cute zen landing squint on soft bounce (matches z_20!)
    Matter.Events.on(engine, 'collisionStart', (event) => {
      for (const pair of event.pairs) {
        const impact = Math.max(pair.bodyA.speed, pair.bodyB.speed);
        if (impact > 2.4) {
          soundEngine.playBounce(impact);
          const involvesMascot =
            pair.bodyA.label === 'nutzy-mascot' || pair.bodyB.label === 'nutzy-mascot';
          if (involvesMascot && impact > 4.2 && !moodOverrideTimer) {
            flashMood(impact > 9 ? 'happy' : 'zen', 340, impact > 9);
          }
          break;
        }
      }
    });

    const onResize = () => {
      const nw = container.clientWidth;
      const nh = container.clientHeight;
      Matter.Composite.remove(world, walls);
      walls = buildWalls(nw, nh);
      Matter.Composite.add(world, walls);
      // Keep bodies cleanly within the updated viewport bounds
      const pad = Math.min(nw * 0.35, 60);
      for (const b of pillBodies) {
        if (!b) continue;
        const clampedX = Math.max(pad, Math.min(nw - pad, b.position.x));
        if (clampedX !== b.position.x) {
          Matter.Body.setPosition(b, { x: clampedX, y: b.position.y });
        }
      }
      if (mascotBody) {
        const clampedX = Math.max(mascotRadius, Math.min(nw - mascotRadius, mascotBody.position.x));
        if (clampedX !== mascotBody.position.x) {
          Matter.Body.setPosition(mascotBody, { x: clampedX, y: mascotBody.position.y });
        }
      }
    };
    window.addEventListener('resize', onResize);

    // Direct 60/120fps DOM transform loop
    let rafId = 0;
    let lastTime = performance.now();
    let lastSurprised = false;

    const tick = (now: number) => {
      const dt = Math.min(22, Math.max(8, now - lastTime));
      lastTime = now;
      Matter.Engine.update(engine, dt);

      for (let i = 0; i < pillBodies.length; i++) {
        const body = pillBodies[i];
        const el = pillRefs.current[i];
        if (!body || !el) continue;
        el.style.opacity = '1';
        el.style.transform = `translate3d(${(body.position.x - pWidth / 2).toFixed(1)}px, ${(
          body.position.y -
          pHeight / 2
        ).toFixed(1)}px, 0) rotate(${body.angle.toFixed(4)}rad)`;
      }

      if (mascotBody && mascotDomRef.current) {
        const mx = mascotBody.position.x - mSize / 2;
        const my = mascotBody.position.y - mSize * 0.49;
        mascotDomRef.current.style.opacity = '1';
        mascotDomRef.current.style.transform = `translate3d(${mx.toFixed(1)}px, ${my.toFixed(
          1,
        )}px, 0) rotate(${mascotBody.angle.toFixed(4)}rad)`;

        if (!moodOverrideTimer) {
          const fast = mascotBody.speed > 7.2;
          if (fast !== lastSurprised) {
            lastSurprised = fast;
            setMascotMood(fast ? 'surprised' : 'idle');
            setMascotExcited(fast);
          }
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      spawnTimers.forEach((t) => window.clearTimeout(t));
      if (moodOverrideTimer) window.clearTimeout(moodOverrideTimer);
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerdown', onPointerDown);
      container.removeEventListener('pointerup', onPointerUp);
      container.removeEventListener('pointercancel', onPointerCancel);
      container.removeEventListener('pointerleave', onPointerCancel);
      window.removeEventListener('resize', onResize);
      Matter.World.clear(world, false);
      Matter.Engine.clear(engine);
    };
  }, [spawned]);

  return (
    <footer id="contact" className="w-full bg-white">
      {/* Matter.js Playable Physics Arena */}
      <div
        ref={containerRef}
        style={{ touchAction: 'pan-y' }}
        className="relative w-full min-h-[560px] h-[560px] sm:min-h-[680px] sm:h-[680px] bg-white overflow-hidden select-none"
      >
        {/* Top Metadata Row (flex layout prevents overlap on narrow 360px phones!) */}
        <div className="absolute top-7 sm:top-12 inset-x-5 sm:inset-x-10 z-20 flex items-start justify-between gap-3 pointer-events-none">
          <div>
            <p className="text-[14.5px] sm:text-[16px] font-medium text-[#111111] tracking-[-0.015em]">
              One craft at a time.
            </p>
            <p className="text-[12px] sm:text-[13px] text-[#71717A] mt-0.5 sm:mt-1 max-w-[175px] sm:max-w-none leading-snug">
              Poke the acorn. Throw it. It does not mind.
            </p>
          </div>

          <div className="text-right shrink-0">
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => {
                soundEngine.playClick();
                scrollTo(0, { duration: 1.4, force: true });
              }}
              className="pointer-events-auto bg-[#F4F4F5] hover:bg-[#E7E7EB] active:scale-95 text-[#111111] text-[12px] sm:text-[13px] font-medium px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-[12px] transition-all cursor-pointer"
            >
              Back to the top
            </button>
            <p className="text-[11px] sm:text-[12px] text-[#A1A1AA] mt-2">
              {NUTZYCRAFT_CONTACT.companyName} · {NUTZYCRAFT_CONTACT.location}.
            </p>
          </div>
        </div>

        {/* 6 Matter.js DOM-Synced Architectural Pill Slabs */}
        {FOOTER_PILLS.map((pill, idx) => {
          const isHovered = hoveredPillIdx === idx;
          const hoverTone =
            isHovered && pill.action === 'brief'
              ? 'bg-[#1D1D22]'
              : isHovered
                ? 'brightness-[0.955]'
                : '';
          return (
            <div
              key={pill.id}
              ref={(el) => {
                pillRefs.current[idx] = el;
              }}
              style={{
                width: `${pillWidth}px`,
                height: `${pillHeight}px`,
                opacity: 0,
              }}
              className={`absolute top-0 left-0 rounded-[16px] sm:rounded-[18px] px-5 sm:px-7 flex items-center justify-start text-[15.5px] sm:text-[18.5px] font-normal tracking-[-0.015em] pointer-events-none will-change-transform z-10 transition-[filter,background-color] duration-150 ${
                pill.bgClass
              } ${pill.textClass} ${hoverTone}`}
            >
              {pill.label}
            </div>
          );
        })}

        {/* Throwable & Pokeable Chunky Acorn Mascot Physics Body */}
        <div
          ref={mascotDomRef}
          style={{
            width: `${mascotSize}px`,
            height: `${Math.round(mascotSize * 0.97)}px`,
            opacity: 0,
          }}
          className="absolute top-0 left-0 flex items-center justify-center pointer-events-none will-change-transform z-20"
        >
          <NutzyMascot
            size={mascotSize}
            mood={mascotMood}
            excited={mascotExcited}
          />
        </div>
      </div>

      {/* Minimal Official NutzyCraft Sri Lanka Contact & Socials Bar */}
      <div className="border-t border-black/[0.06] bg-white">
        <div className="max-w-6xl mx-auto px-6 sm:px-10 py-8 flex flex-col gap-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-5">
            {/* Direct Phone, Email & Business Hours */}
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2.5 text-[13.5px] text-[#52525B]">
              <a
                href={NUTZYCRAFT_CONTACT.phoneHref}
                onClick={() => soundEngine.playClick()}
                className="inline-flex items-center gap-2 text-[#111111] font-medium hover:text-[#0066FF] transition-colors tabular-nums"
              >
                <Phone size={14} className="text-[#71717A]" />
                <span>{NUTZYCRAFT_CONTACT.phoneDisplay}</span>
              </a>

              <a
                href={NUTZYCRAFT_CONTACT.emailHref}
                onClick={() => soundEngine.playClick()}
                className="inline-flex items-center gap-2 text-[#111111] font-medium hover:text-[#0066FF] transition-colors"
              >
                <Mail size={14} className="text-[#71717A]" />
                <span>{NUTZYCRAFT_CONTACT.email}</span>
              </a>

              <span className="inline-flex items-center gap-2 text-[#71717A]">
                <Clock size={14} />
                <span>{NUTZYCRAFT_CONTACT.businessHours}</span>
              </span>
            </div>

            {/* Official Social Channels */}
            <div className="flex flex-wrap items-center gap-2">
              {NUTZYCRAFT_CONTACT.socials.map((social) => (
                <a
                  key={social.id}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => soundEngine.playClick()}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#F4F4F5] hover:bg-[#111111] text-[#111111] hover:text-white px-3.5 py-1.5 text-[12.5px] font-medium transition-colors"
                >
                  <span>{social.label}</span>
                  <ExternalLink size={11} className="opacity-60" />
                </a>
              ))}
            </div>
          </div>

          <div className="pt-5 border-t border-black/[0.05] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-[12.5px] text-[#9CA3AF]">
            <p>
              Copyright © {NUTZYCRAFT_CONTACT.copyrightYear} All rights reserved by{' '}
              {NUTZYCRAFT_CONTACT.companyName} · {NUTZYCRAFT_CONTACT.location}
            </p>
            <div className="flex flex-wrap items-center gap-5">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onOpenServices();
                }}
                className="hover:text-[#111111] transition-colors cursor-pointer"
              >
                Services
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onOpenContact();
                }}
                className="hover:text-[#111111] transition-colors cursor-pointer"
              >
                Contact
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onOpenCareers();
                }}
                className="hover:text-[#111111] transition-colors cursor-pointer"
              >
                Careers
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onOpenPrivacy();
                }}
                className="hover:text-[#111111] transition-colors cursor-pointer"
              >
                Privacy &amp; Terms
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onOpenLeads();
                }}
                className="inline-flex items-center gap-1.5 hover:text-[#111111] transition-colors cursor-pointer"
              >
                <FileSpreadsheet size={12.5} />
                <span>Leads / Excel</span>
                {leadCount > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full bg-[#111111] text-white text-[10.5px] font-semibold tabular-nums">
                    {leadCount}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
