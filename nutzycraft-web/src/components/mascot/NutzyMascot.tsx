import { useEffect, useId, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { soundEngine } from '../../utils/soundEngine';

export type MascotMood =
  | 'idle'
  | 'happy'
  | 'zen'
  | 'focused'
  | 'curious'
  | 'surprised'
  | 'dots';

export type MascotTint = 'porcelain' | 'lavender' | 'mint' | 'butter';

export type MascotActivity = 'idle' | 'running' | 'gulping' | 'celebrating';

export interface NutzyMascotProps {
  size?: number;
  mood?: MascotMood;
  fillLevel?: number;
  tiltDeg?: number;
  scaleX?: number;
  scaleY?: number;
  tint?: MascotTint;
  trackCursor?: boolean;
  lookDirection?: { x: number; y: number } | null;
  darkSurface?: boolean;
  /** Enables squishy hover reaction & bouncy click-poke jump (like the reference Dollop toy) */
  interactive?: boolean;
  /** Extra joyful arm/leaf excitement boost (e.g. during jumps, card flips, pokes) */
  excited?: boolean;
  /** Dynamic body motion rhythm: idle bounce, fast running stride, or rhythmic gulp pulses */
  activity?: MascotActivity;
  className?: string;
}

// Single shared global pointermove tracker so we never attach per-mascot listeners
type PointerCoord = { x: number; y: number };
type PointerSubscriber = (pos: PointerCoord) => void;

const pointerSubscribers = new Set<PointerSubscriber>();
let globalPointer: PointerCoord | null = null;
let pointerListening = false;

function handleGlobalPointerMove(e: PointerEvent) {
  globalPointer = { x: e.clientX, y: e.clientY };
  pointerSubscribers.forEach((sub) => sub(globalPointer!));
}

function subscribePointer(cb: PointerSubscriber): () => void {
  pointerSubscribers.add(cb);
  if (!pointerListening && typeof window !== 'undefined') {
    window.addEventListener('pointermove', handleGlobalPointerMove, { passive: true });
    pointerListening = true;
  }
  if (globalPointer) cb(globalPointer);

  return () => {
    pointerSubscribers.delete(cb);
    if (pointerSubscribers.size === 0 && pointerListening && typeof window !== 'undefined') {
      window.removeEventListener('pointermove', handleGlobalPointerMove);
      pointerListening = false;
    }
  };
}

const TINT_PALETTES: Record<
  MascotTint,
  {
    apronTop: string;
    apronBot: string;
    pocket: string;
    lensTop: string;
    lensBot: string;
    paintTip: string;
    leafTop: string;
    leafBot: string;
  }
> = {
  porcelain: {
    apronTop: '#A4CAA7',
    apronBot: '#7DA882',
    pocket: '#8EB892',
    lensTop: '#C2E9FD',
    lensBot: '#7AC4EE',
    paintTip: '#6AC6CE',
    leafTop: '#A8D269',
    leafBot: '#7EA947',
  },
  lavender: {
    apronTop: '#C9BDF9',
    apronBot: '#9F8BE8',
    pocket: '#B5A5F2',
    lensTop: '#E5DCFF',
    lensBot: '#B49CF7',
    paintTip: '#9F8BE8',
    leafTop: '#B2DA78',
    leafBot: '#86B152',
  },
  mint: {
    apronTop: '#9BEED0',
    apronBot: '#65CFA9',
    pocket: '#7FE0BC',
    lensTop: '#D2FAF0',
    lensBot: '#7CDFC3',
    paintTip: '#4EC4A1',
    leafTop: '#98DA72',
    leafBot: '#6CB24D',
  },
  butter: {
    apronTop: '#FFE38E',
    apronBot: '#F2C453',
    pocket: '#F9D46E',
    lensTop: '#FFF1C2',
    lensBot: '#F7CE68',
    paintTip: '#F59E0B',
    leafTop: '#B4D668',
    leafBot: '#8BB044',
  },
};

export function NutzyMascot({
  size = 96,
  mood = 'idle',
  fillLevel = 0,
  tiltDeg = 0,
  scaleX = 1,
  scaleY = 1,
  tint = 'porcelain',
  trackCursor = true,
  lookDirection = null,
  darkSurface = false,
  interactive = false,
  excited = false,
  activity = 'idle',
  className = '',
}: NutzyMascotProps) {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const rootRef = useRef<HTMLDivElement>(null);

  // Smooth gaze coordinates (-1..1) driving BOTH eyes AND 3D head/goggle/cap parallax
  const [gaze, setGaze] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const targetGazeRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const currentGazeRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  // Automatic blinking every 2800–5200ms
  const [isBlinking, setIsBlinking] = useState(false);

  // Interactive hover squish + poke jelly jump state
  const [hovered, setHovered] = useState(false);
  const [pokeSeq, setPokeSeq] = useState(0);
  const [pokeHappy, setPokeHappy] = useState(false);
  const pokeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    let blinkTimeout: number | undefined;
    let openTimeout: number | undefined;
    let cancelled = false;

    const scheduleBlink = () => {
      const delay = 2800 + Math.random() * 2400;
      blinkTimeout = window.setTimeout(() => {
        if (cancelled) return;
        setIsBlinking(true);
        openTimeout = window.setTimeout(() => {
          if (cancelled) return;
          setIsBlinking(false);
          scheduleBlink();
        }, 125);
      }, delay);
    };

    scheduleBlink();
    return () => {
      cancelled = true;
      if (blinkTimeout) window.clearTimeout(blinkTimeout);
      if (openTimeout) window.clearTimeout(openTimeout);
      if (pokeTimerRef.current) window.clearTimeout(pokeTimerRef.current);
    };
  }, []);

  // Update target gaze from explicit lookDirection or shared global cursor tracker
  useEffect(() => {
    if (lookDirection) {
      targetGazeRef.current = {
        x: Math.max(-1, Math.min(1, lookDirection.x)),
        y: Math.max(-1, Math.min(1, lookDirection.y)),
      };
      return;
    }

    if (!trackCursor) {
      targetGazeRef.current = { x: 0, y: 0 };
      return;
    }

    return subscribePointer((pos) => {
      const el = rootRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = pos.x - cx;
      const dy = pos.y - cy;
      const dist = Math.hypot(dx, dy) || 1;
      const maxRadius = 290;
      const factor = Math.min(1, dist / maxRadius);
      targetGazeRef.current = {
        x: (dx / dist) * factor,
        y: (dy / dist) * factor,
      };
    });
  }, [lookDirection, trackCursor]);

  // Smooth spring-like lerp gaze loop
  useEffect(() => {
    let rafId = 0;
    const step = () => {
      const cur = currentGazeRef.current;
      const tgt = targetGazeRef.current;
      const nx = cur.x + (tgt.x - cur.x) * 0.18;
      const ny = cur.y + (tgt.y - cur.y) * 0.18;

      if (Math.abs(nx - cur.x) > 0.002 || Math.abs(ny - cur.y) > 0.002) {
        currentGazeRef.current = { x: nx, y: ny };
        setGaze({ x: nx, y: ny });
      }
      rafId = window.requestAnimationFrame(step);
    };
    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const triggerPoke = () => {
    if (!interactive) return;
    soundEngine.playPop();
    setPokeSeq((s) => s + 1);
    setPokeHappy(true);
    if (pokeTimerRef.current) window.clearTimeout(pokeTimerRef.current);
    pokeTimerRef.current = window.setTimeout(() => {
      setPokeHappy(false);
    }, 850);
  };

  const effectiveMood: MascotMood = pokeHappy ? 'happy' : mood;
  const isExcited = excited || pokeHappy || hovered;

  const palette = TINT_PALETTES[tint];
  const clampedFill = Math.max(0, Math.min(100, fillLevel));
  const liquidTopY = 178 - (clampedFill / 100) * 116;

  // Layered 3D depth parallax offsets driven by live gaze!
  const eyeShiftX = gaze.x * 6.4;
  const eyeShiftY = gaze.y * 4.4;
  const goggleParallaxX = gaze.x * 3.8;
  const goggleParallaxY = gaze.y * 2.4;
  const capParallaxX = gaze.x * 1.6;
  const capParallaxY = gaze.y * 1.1;
  const backParallaxX = -gaze.x * 2.2;

  // 3D perspective head-turn angles matching the squishy 3D Dollop toy
  const tilt3DY = trackCursor || lookDirection ? gaze.x * 16 : 0;
  const tilt3DX = trackCursor || lookDirection ? -gaze.y * 12 : 0;
  const dynamicLeanZ = tiltDeg + (trackCursor && !lookDirection ? gaze.x * 5.5 : 0);

  const height = Math.round(size * 0.98);
  const isCompact = size <= 42;
  const bodyMotionClass = isCompact
    ? undefined
    : activity === 'running'
      ? 'acorn-running'
      : activity === 'gulping'
        ? 'acorn-gulping'
        : 'acorn-breathe';

  // Subtle drop shadow + rainbow rim aura on hover/dark surface
  const shadowFilter = darkSurface
    ? 'drop-shadow(0 14px 24px rgba(0, 0, 0, 0.58)) drop-shadow(0 0 20px rgba(154, 212, 245, 0.32))'
    : hovered
      ? 'drop-shadow(0 18px 24px rgba(17, 17, 17, 0.18)) drop-shadow(0 0 12px rgba(106, 198, 206, 0.32))'
      : 'drop-shadow(0 14px 20px rgba(17, 17, 17, 0.15)) drop-shadow(0 4px 8px rgba(17, 17, 17, 0.08))';

  const renderEyes = () => {
    const leftX = 91 + eyeShiftX;
    const rightX = 129 + eyeShiftX;
    const eyeY = 110 + eyeShiftY;
    const blinkScale =
      isBlinking && effectiveMood !== 'zen' && effectiveMood !== 'happy' ? 0.08 : 1;

    if (effectiveMood === 'happy') {
      return (
        <g stroke="#2C1910" strokeWidth="3.8" strokeLinecap="round" fill="none">
          <path d={`M ${leftX - 7.5} ${eyeY + 2} Q ${leftX} ${eyeY - 8} ${leftX + 7.5} ${eyeY + 2}`} />
          <path d={`M ${rightX - 7.5} ${eyeY + 2} Q ${rightX} ${eyeY - 8} ${rightX + 7.5} ${eyeY + 2}`} />
          <ellipse cx={leftX - 11} cy={eyeY + 9} rx="6" ry="3.2" fill="#F28A72" stroke="none" opacity="0.55" />
          <ellipse cx={rightX + 11} cy={eyeY + 9} rx="6" ry="3.2" fill="#F28A72" stroke="none" opacity="0.55" />
        </g>
      );
    }

    if (effectiveMood === 'zen') {
      return (
        <g stroke="#2C1910" strokeWidth="3.8" strokeLinecap="round">
          <line x1={leftX - 7.5} y1={eyeY + 1} x2={leftX + 7.5} y2={eyeY + 1} />
          <line x1={rightX - 7.5} y1={eyeY + 1} x2={rightX + 7.5} y2={eyeY + 1} />
        </g>
      );
    }

    if (effectiveMood === 'dots') {
      return (
        <g>
          <circle cx={leftX} cy={eyeY} r="4.8" fill="#2C1910" />
          <circle cx={rightX} cy={eyeY} r="4.8" fill="#2C1910" />
          <circle cx={leftX - 1.5} cy={eyeY - 1.6} r="1.4" fill="#FFFFFF" />
          <circle cx={rightX - 1.5} cy={eyeY - 1.6} r="1.4" fill="#FFFFFF" />
        </g>
      );
    }

    let rx = 5.4;
    let ry = 8.0;
    if (effectiveMood === 'focused') {
      rx = 5.5;
      ry = 6.2;
    } else if (effectiveMood === 'curious') {
      rx = 5.6;
      ry = 9.5;
    } else if (effectiveMood === 'surprised') {
      rx = 6.8;
      ry = 10.6;
    }

    return (
      <g>
        <g transform={`translate(${leftX}, ${eyeY}) scale(1, ${blinkScale})`}>
          <rect x={-rx} y={-ry} width={rx * 2} height={ry * 2} rx={rx} fill="#2C1910" />
          {blinkScale > 0.5 && (
            <ellipse cx={-rx * 0.32} cy={-ry * 0.36} rx={rx * 0.34} ry={ry * 0.28} fill="#FFFFFF" />
          )}
        </g>
        <g transform={`translate(${rightX}, ${eyeY}) scale(1, ${blinkScale})`}>
          <rect x={-rx} y={-ry} width={rx * 2} height={ry * 2} rx={rx} fill="#2C1910" />
          {blinkScale > 0.5 && (
            <ellipse cx={-rx * 0.32} cy={-ry * 0.36} rx={rx * 0.34} ry={ry * 0.28} fill="#FFFFFF" />
          )}
        </g>
      </g>
    );
  };

  const renderMouth = () => {
    const mx = 110 + eyeShiftX * 0.65;
    const my = 121 + eyeShiftY * 0.5;

    if (effectiveMood === 'surprised') {
      return (
        <ellipse
          cx={mx}
          cy={my + 1}
          rx="4.4"
          ry="5.5"
          fill="#4A2515"
          stroke="#2C1910"
          strokeWidth="2"
        />
      );
    }
    if (effectiveMood === 'happy') {
      return (
        <path
          d={`M ${mx - 8.5} ${my - 1} Q ${mx} ${my + 8.5} ${mx + 8.5} ${my - 1}`}
          fill="none"
          stroke="#2C1910"
          strokeWidth="3.1"
          strokeLinecap="round"
        />
      );
    }
    if (effectiveMood === 'focused') {
      return (
        <path
          d={`M ${mx - 4.5} ${my + 1} Q ${mx} ${my + 2.5} ${mx + 4.5} ${my + 1}`}
          fill="none"
          stroke="#2C1910"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      );
    }
    return (
      <path
        d={`M ${mx - 6} ${my - 1} Q ${mx} ${my + 5.8} ${mx + 6} ${my - 1}`}
        fill="none"
        stroke="#2C1910"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
    );
  };

  return (
    <motion.div
      ref={rootRef}
      onMouseEnter={
        interactive
          ? () => {
              setHovered(true);
              soundEngine.playHover();
            }
          : undefined
      }
      onMouseLeave={interactive ? () => setHovered(false) : undefined}
      onClick={interactive ? triggerPoke : undefined}
      animate={{
        scaleX: hovered ? scaleX * 1.07 : scaleX,
        scaleY: hovered ? scaleY * 0.94 : scaleY,
        rotate: dynamicLeanZ,
      }}
      transition={{
        type: 'spring',
        stiffness: 340,
        damping: 18,
      }}
      className={`relative inline-flex items-center justify-center select-none ${
        interactive ? 'pointer-events-auto cursor-pointer' : 'pointer-events-none'
      } ${className}`}
      style={{
        width: size,
        height,
        transformOrigin: 'center bottom',
        willChange: 'transform',
        filter: shadowFilter,
        perspective: 520,
      }}
    >
      {/* Inner Jelly Poke-Bounce + 3D Head-Turn Perspective Wrapper */}
      <motion.div
        key={pokeSeq}
        initial={
          pokeSeq === 0
            ? false
            : { y: 0, scaleX: 1.24, scaleY: 0.78, rotate: -10 }
        }
        animate={
          pokeSeq === 0
            ? {
                rotateX: tilt3DX,
                rotateY: tilt3DY,
                y: hovered ? -5 : 0,
              }
            : {
                y: [0, -24, 3, -6, 0],
                scaleX: [1.24, 0.86, 1.1, 0.97, 1],
                scaleY: [0.78, 1.18, 0.91, 1.04, 1],
                rotate: [-10, 11, -5, 2, 0],
                rotateX: tilt3DX,
                rotateY: tilt3DY,
              }
        }
        transition={
          pokeSeq === 0
            ? { type: 'spring', stiffness: 260, damping: 20 }
            : { duration: 0.62, ease: [0.22, 1, 0.36, 1] }
        }
        className="w-full h-full"
        style={{ transformStyle: 'preserve-3d' }}
      >
        <svg
          viewBox="16 16 188 188"
          width="100%"
          height="100%"
          className="overflow-visible"
          aria-hidden="true"
        >
          <defs>
            {/* Acorn Body Ceramic-Warm Shading */}
            <radialGradient id={`${uid}-body`} cx="36%" cy="26%" r="74%">
              <stop offset="0%" stopColor="#F3CCA0" />
              <stop offset="46%" stopColor="#D89B63" />
              <stop offset="84%" stopColor="#BB7B45" />
              <stop offset="100%" stopColor="#9A5D2E" />
            </radialGradient>

            {/* Acorn Cap Gradient */}
            <linearGradient id={`${uid}-cap`} x1="20%" y1="0%" x2="80%" y2="100%">
              <stop offset="0%" stopColor="#A66B44" />
              <stop offset="55%" stopColor="#824E2D" />
              <stop offset="100%" stopColor="#5C3319" />
            </linearGradient>

            {/* Apron Gradient */}
            <linearGradient id={`${uid}-apron`} x1="25%" y1="0%" x2="75%" y2="100%">
              <stop offset="0%" stopColor={palette.apronTop} />
              <stop offset="100%" stopColor={palette.apronBot} />
            </linearGradient>

            {/* Goggle Lens Gradient */}
            <linearGradient id={`${uid}-lens`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={palette.lensTop} />
              <stop offset="100%" stopColor={palette.lensBot} />
            </linearGradient>

            {/* Leaf Gradient */}
            <linearGradient id={`${uid}-leaf`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={palette.leafTop} />
              <stop offset="100%" stopColor={palette.leafBot} />
            </linearGradient>

            {/* Wrench Metallic Gradient */}
            <linearGradient id={`${uid}-metal`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#F2F6FA" />
              <stop offset="50%" stopColor="#C7D0D9" />
              <stop offset="100%" stopColor="#8E98A4" />
            </linearGradient>

            {/* Obsidian Liquid Reservoir Gradient */}
            <linearGradient id={`${uid}-liquid`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#26262E" />
              <stop offset="22%" stopColor="#0D0D11" />
              <stop offset="100%" stopColor="#050507" />
            </linearGradient>

            {/* Iridescent Caustic Rim Sheen */}
            <linearGradient id={`${uid}-rim`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="rgba(255,255,255,0.7)" />
              <stop offset="45%" stopColor="rgba(56,189,248,0.55)" />
              <stop offset="78%" stopColor="rgba(251,191,36,0.58)" />
              <stop offset="100%" stopColor="rgba(244,114,182,0.5)" />
            </linearGradient>

            <clipPath id={`${uid}-cap-clip`}>
              <path d="M51 87 C51 43, 169 43, 169 87 C169 96, 154 99, 110 96 C66 99, 51 96, 51 87 Z" />
            </clipPath>

            <clipPath id={`${uid}-body-clip`}>
              <path d="M61 84 C61 65, 159 65, 159 84 L161 132 C161 163, 139 178, 110 178 C81 178, 59 163, 59 132 Z" />
            </clipPath>
          </defs>

          {/* Subtle Studio Ground Contact Shadow */}
          <ellipse
            cx="110"
            cy="198"
            rx="44"
            ry="7"
            fill={darkSurface ? 'rgba(0,0,0,0.45)' : 'rgba(17,17,17,0.11)'}
          />

          {/* === LIVING BREATHING / RUNNING / GULPING CHARACTER GROUP === */}
          <g className={bodyMotionClass}>
            {/* === BACK LAYER: KICKING BOOTS === */}
            <g stroke="#3B2112" strokeWidth="3.6" strokeLinejoin="round">
              <g
                className={isCompact ? undefined : 'acorn-boot-left'}
                style={
                  isExcited
                    ? { transform: 'rotate(14deg)', transition: 'transform 0.22s ease' }
                    : undefined
                }
              >
                <path
                  d="M78 168 C67 172, 57 181, 61 190 C65 198, 82 197, 89 186 L92 172 Z"
                  fill="#7D4A2B"
                />
                <path
                  d="M62 186 C68 193, 79 193, 86 185"
                  fill="none"
                  stroke="#593119"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
              </g>
              <g
                className={isCompact ? undefined : 'acorn-boot-right'}
                style={
                  isExcited
                    ? { transform: 'rotate(-14deg)', transition: 'transform 0.22s ease' }
                    : undefined
                }
              >
                <path
                  d="M128 172 L131 188 C132 198, 147 201, 152 193 C156 186, 148 175, 141 170 Z"
                  fill="#7D4A2B"
                />
              </g>
            </g>

            {/* === BACK LAYER: FLUTTERING APRON HIP BOW === */}
            <g
              transform={`translate(${backParallaxX}, 0)`}
              stroke="#3B2112"
              strokeWidth="3.2"
              strokeLinejoin="round"
            >
              <g className={isCompact ? undefined : 'acorn-bow'}>
                <path
                  d="M157 148 C172 138, 185 144, 181 154 C178 161, 165 159, 157 154 Z"
                  fill={palette.apronTop}
                />
                <path
                  d="M159 154 C172 158, 180 168, 173 174 C167 178, 159 169, 155 158 Z"
                  fill={palette.apronBot}
                />
              </g>
            </g>

            {/* === WAVING ARMS & TOOLS (PAINTBRUSH + SILVER WRENCH) === */}
            {!isCompact && (
              <g>
                {/* Left Arm + Paintbrush */}
                <g
                  style={{
                    transformOrigin: '62px 120px',
                    transform: isExcited ? 'rotate(16deg)' : 'rotate(0deg)',
                    transition: 'transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1)',
                  }}
                >
                  <g className="acorn-arm-left">
                    <g transform="translate(36, 86) rotate(-14)">
                      <path
                        d="M-3 10 L-5 44 C-5 49, 3 49, 3 44 L3 10 Z"
                        fill="#B87A46"
                        stroke="#3B2112"
                        strokeWidth="3"
                        strokeLinejoin="round"
                      />
                      <rect
                        x="-6.5"
                        y="-4"
                        width="13"
                        height="15"
                        rx="2.5"
                        fill={`url(#${uid}-metal)`}
                        stroke="#3B2112"
                        strokeWidth="3"
                      />
                      <path
                        d="M-7 -4 C-11 -18, -7 -30, 3 -37 C1 -28, 12 -22, 8 -4 Z"
                        fill="#F3E5C2"
                        stroke="#3B2112"
                        strokeWidth="3"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M-7 -18 C-9 -29, -3 -35, 3 -38 C2 -30, 12 -26, 9 -14 C4 -16, 0 -13, -7 -18 Z"
                        fill={palette.paintTip}
                        stroke="#3B2112"
                        strokeWidth="2.8"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M-2 -28 C1 -30, 4 -27, 4 -23"
                        fill="none"
                        stroke="#FFFFFF"
                        strokeWidth="2"
                        strokeLinecap="round"
                        opacity="0.8"
                      />
                    </g>
                    <path
                      d="M62 126 C46 118, 37 109, 35 97 L46 93 C49 101, 56 108, 66 113 Z"
                      fill="#C78852"
                      stroke="#3B2112"
                      strokeWidth="3.4"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M34 102 L47 96 L51 104 L38 110 Z"
                      fill={palette.apronTop}
                      stroke="#3B2112"
                      strokeWidth="3"
                      strokeLinejoin="round"
                    />
                    <circle cx="38" cy="91" r="8.5" fill="#8C5835" stroke="#3B2112" strokeWidth="3.2" />
                  </g>
                </g>

                {/* Right Arm + Silver Wrench */}
                <g
                  style={{
                    transformOrigin: '158px 120px',
                    transform: isExcited ? 'rotate(-16deg)' : 'rotate(0deg)',
                    transition: 'transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1)',
                  }}
                >
                  <g className="acorn-arm-right">
                    <g transform="translate(184, 90) rotate(12)">
                      <path
                        d="M-5 -8 L-6 36 C-6 43, 6 43, 6 36 L5 -8 C12 -11, 16 -19, 13 -28 C11 -34, 7 -37, 4 -36 L5 -23 C5 -19, -5 -19, -5 -23 L-4 -36 C-7 -37, -11 -34, -13 -28 C-16 -19, -12 -11, -5 -8 Z"
                        fill={`url(#${uid}-metal)`}
                        stroke="#3B2112"
                        strokeWidth="3"
                        strokeLinejoin="round"
                      />
                      <circle cx="0" cy="34" r="2.6" fill="#FFFFFF" stroke="#3B2112" strokeWidth="2" />
                    </g>
                    <path
                      d="M158 126 C174 118, 183 109, 185 97 L174 93 C171 101, 164 108, 154 113 Z"
                      fill="#C78852"
                      stroke="#3B2112"
                      strokeWidth="3.4"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M186 102 L173 96 L169 104 L182 110 Z"
                      fill={palette.apronTop}
                      stroke="#3B2112"
                      strokeWidth="3"
                      strokeLinejoin="round"
                    />
                    <circle cx="182" cy="91" r="8.5" fill="#8C5835" stroke="#3B2112" strokeWidth="3.2" />
                  </g>
                </g>
              </g>
            )}

            {/* === ACORN BODY === */}
            <path
              d="M61 84 C61 65, 159 65, 159 84 L161 132 C161 163, 139 178, 110 178 C81 178, 59 163, 59 132 Z"
              fill={`url(#${uid}-body)`}
              stroke="#3B2112"
              strokeWidth="4"
              strokeLinejoin="round"
            />

            {/* Soft Top-Left Studio Softbox Gloss */}
            <ellipse
              cx={82 + gaze.x * 2}
              cy={104 + gaze.y * 1.5}
              rx="14"
              ry="8"
              fill="#FFFFFF"
              opacity="0.25"
              transform={`rotate(-18 ${82 + gaze.x * 2} ${104 + gaze.y * 1.5})`}
            />

            {/* Signature Subtle Bottom-Right Iridescent Caustic Rim */}
            <path
              d="M96 173 C126 177, 152 162, 157 136"
              fill="none"
              stroke={`url(#${uid}-rim)`}
              strokeWidth="3"
              strokeLinecap="round"
              opacity={hovered || darkSurface ? 0.9 : 0.55}
            />

            {/* === SAGE-GREEN CRAFT APRON === */}
            <g
              transform={`translate(${capParallaxX * 0.6}, ${capParallaxY * 0.5})`}
              stroke="#3B2112"
              strokeWidth="3.4"
              strokeLinejoin="round"
            >
              <path d="M65 113 C67 125, 73 132, 80 135 L86 130 C79 127, 74 120, 72 111 Z" fill={palette.apronTop} />
              <path d="M155 113 C153 125, 147 132, 140 135 L134 130 C141 127, 146 120, 148 111 Z" fill={palette.apronTop} />
              <path
                d="M72 132 C92 138, 128 138, 148 132 C154 146, 158 161, 152 170 C134 179, 86 179, 68 170 C62 162, 66 146, 72 132 Z"
                fill={`url(#${uid}-apron)`}
              />
              <circle cx="80" cy="134" r="4.8" fill="#D5A676" strokeWidth="2.4" />
              <circle cx="140" cy="134" r="4.8" fill="#D5A676" strokeWidth="2.4" />
              <path
                d="M92 146 L128 146 L126 161 C125 167, 95 167, 94 161 Z"
                fill={palette.pocket}
                strokeWidth="2.6"
              />
              {!isCompact && (
                <g stroke="#3B2112" strokeWidth="2" strokeLinecap="round">
                  <line x1="99" y1="143" x2="99" y2="149" />
                  <line x1="106" y1="143" x2="106" y2="149" />
                  <line x1="114" y1="143" x2="114" y2="149" />
                  <line x1="121" y1="143" x2="121" y2="149" />
                </g>
              )}
            </g>

            {/* === INTERNAL GLOSSY OBSIDIAN LIQUID RESERVOIR (fillLevel: 0–100) === */}
            {clampedFill > 0.5 && (
              <g clipPath={`url(#${uid}-body-clip)`}>
                <rect
                  x="54"
                  y={liquidTopY}
                  width="112"
                  height={186 - liquidTopY}
                  fill={`url(#${uid}-liquid)`}
                  opacity="0.93"
                />
                <g transform={`translate(54, ${liquidTopY - 5})`}>
                  <g className="animate-liquid-wave">
                    <path
                      d="M0 5 Q 14 0, 28 5 T 56 5 T 84 5 T 112 5 T 140 5 T 168 5 T 196 5 T 224 5 L 224 14 L 0 14 Z"
                      fill="#0D0D11"
                    />
                    <path
                      d="M0 5 Q 14 0, 28 5 T 56 5 T 84 5 T 112 5 T 140 5 T 168 5 T 196 5 T 224 5"
                      fill="none"
                      stroke="rgba(255,255,255,0.4)"
                      strokeWidth="2.4"
                    />
                  </g>
                </g>
                <path
                  d="M68 158 C88 175, 132 175, 152 158"
                  fill="none"
                  stroke={`url(#${uid}-rim)`}
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  opacity="0.75"
                />
              </g>
            )}

            {/* Clean body outline */}
            <path
              d="M61 84 C61 65, 159 65, 159 84 L161 132 C161 163, 139 178, 110 178 C81 178, 59 163, 59 132 Z"
              fill="none"
              stroke="#3B2112"
              strokeWidth="3.8"
              strokeLinejoin="round"
            />

            {/* === EXPRESSIVE EYES & MOUTH (FRONT PARALLAX PLANE) === */}
            {renderEyes()}
            {renderMouth()}

            {/* === SWAYING TWIG STEM & OAK LEAF === */}
            <g transform={`translate(${capParallaxX}, ${capParallaxY})`}>
              <g
                className={isCompact ? undefined : 'acorn-leaf'}
                stroke="#3B2112"
                strokeWidth="3.4"
                strokeLinejoin="round"
              >
                <path
                  d="M119 46 C122 32, 128 24, 134 25 C137 26, 134 35, 130 47 Z"
                  fill="#7B492A"
                />
                <path
                  d="M132 42 C143 26, 160 22, 166 28 C169 31, 168 34, 175 35 C182 37, 181 47, 172 51 C167 54, 169 60, 160 61 C149 62, 139 54, 132 47 Z"
                  fill={`url(#${uid}-leaf)`}
                />
                {!isCompact && (
                  <g stroke="#3B2112" strokeWidth="2" strokeLinecap="round" opacity="0.65">
                    <path d="M136 46 Q 154 44, 171 42" fill="none" />
                    <path d="M150 44 L 157 35" fill="none" />
                    <path d="M156 44 L 163 53" fill="none" />
                  </g>
                )}
              </g>
            </g>

            {/* === ACORN CAP WITH CROSS-HATCH TEXTURE === */}
            <g transform={`translate(${capParallaxX}, ${capParallaxY})`}>
              <path
                d="M51 87 C51 43, 169 43, 169 87 C169 96, 154 99, 110 96 C66 99, 51 96, 51 87 Z"
                fill={`url(#${uid}-cap)`}
                stroke="#3B2112"
                strokeWidth="3.8"
                strokeLinejoin="round"
              />
              {!isCompact && (
                <g
                  clipPath={`url(#${uid}-cap-clip)`}
                  stroke="#4B2813"
                  strokeWidth="1.9"
                  opacity="0.58"
                >
                  <line x1="48" y1="74" x2="88" y2="42" />
                  <line x1="62" y1="92" x2="112" y2="42" />
                  <line x1="86" y1="98" x2="136" y2="44" />
                  <line x1="112" y1="98" x2="158" y2="48" />
                  <line x1="138" y1="96" x2="174" y2="62" />

                  <line x1="172" y1="74" x2="132" y2="42" />
                  <line x1="158" y1="92" x2="108" y2="42" />
                  <line x1="134" y1="98" x2="84" y2="44" />
                  <line x1="108" y1="98" x2="62" y2="48" />
                  <line x1="82" y1="96" x2="46" y2="62" />
                </g>
              )}
              <path
                d="M51 87 C51 43, 169 43, 169 87 C169 96, 154 99, 110 96 C66 99, 51 96, 51 87 Z"
                fill="none"
                stroke="#3B2112"
                strokeWidth="3.8"
                strokeLinejoin="round"
              />
            </g>

            {/* === AVIATION GOGGLES (3D FRONT PARALLAX + ANIMATED SHINE) === */}
            <g transform={`translate(${goggleParallaxX}, ${goggleParallaxY})`}>
              <path
                d="M49 77 C54 71, 66 68, 72 68 L148 68 C156 68, 167 72, 171 79 L169 87 C163 81, 154 78, 146 78 L74 78 C66 78, 56 81, 51 86 Z"
                fill="#835334"
                stroke="#3B2112"
                strokeWidth="3.2"
                strokeLinejoin="round"
              />
              <rect
                x="151"
                y="69"
                width="9"
                height="14"
                rx="3"
                fill="#C79663"
                stroke="#3B2112"
                strokeWidth="2.5"
              />
              <rect
                x="104"
                y="68"
                width="12"
                height="8"
                rx="3"
                fill="#7D5033"
                stroke="#3B2112"
                strokeWidth="2.6"
              />

              {/* Left Goggle */}
              <rect
                x="59"
                y="54"
                width="47"
                height="35"
                rx="16"
                fill="#8D6955"
                stroke="#3B2112"
                strokeWidth="3.5"
              />
              <rect
                x="64"
                y="58.5"
                width="37"
                height="26"
                rx="12"
                fill="#E3E1DF"
                stroke="#3B2112"
                strokeWidth="2.2"
              />
              <rect
                x="67.5"
                y="61.5"
                width="30"
                height="20"
                rx="9.5"
                fill={`url(#${uid}-lens)`}
                stroke="#463226"
                strokeWidth="1.6"
              />
              <path
                d="M74 78 L84 64 M83 79 L91 67"
                stroke="#FFFFFF"
                strokeWidth="3.2"
                strokeLinecap="round"
                className="acorn-glint"
              />

              {/* Right Goggle */}
              <rect
                x="114"
                y="54"
                width="47"
                height="35"
                rx="16"
                fill="#8D6955"
                stroke="#3B2112"
                strokeWidth="3.5"
              />
              <rect
                x="119"
                y="58.5"
                width="37"
                height="26"
                rx="12"
                fill="#E3E1DF"
                stroke="#3B2112"
                strokeWidth="2.2"
              />
              <rect
                x="122.5"
                y="61.5"
                width="30"
                height="20"
                rx="9.5"
                fill={`url(#${uid}-lens)`}
                stroke="#463226"
                strokeWidth="1.6"
              />
              <path
                d="M129 78 L139 64 M138 79 L146 67"
                stroke="#FFFFFF"
                strokeWidth="3.2"
                strokeLinecap="round"
                className="acorn-glint"
              />
            </g>
          </g>
        </svg>
      </motion.div>
    </motion.div>
  );
}
