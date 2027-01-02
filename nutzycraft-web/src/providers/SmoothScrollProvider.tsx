import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

interface SmoothScrollContextValue {
  lenis: Lenis | null;
  scrollTo: (
    target: string | number | HTMLElement,
    options?: { offset?: number; duration?: number; force?: boolean },
  ) => void;
  lockScroll: () => void;
  unlockScroll: () => void;
}

const SmoothScrollContext = createContext<SmoothScrollContextValue>({
  lenis: null,
  scrollTo: () => {},
  lockScroll: () => {},
  unlockScroll: () => {},
});

export function SmoothScrollProvider({ children }: { children: ReactNode }) {
  const [lenisInstance, setLenisInstance] = useState<Lenis | null>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const lockCountRef = useRef(0);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const lenis = new Lenis({
      autoRaf: false,
      lerp: prefersReduced ? 1 : 0.085,
      smoothWheel: !prefersReduced,
      wheelMultiplier: 0.95,
      touchMultiplier: 1.5,
      allowNestedScroll: true,
    });

    lenisRef.current = lenis;
    setLenisInstance(lenis);

    lenis.on('scroll', ScrollTrigger.update);

    const onTick = (time: number) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);

    // Refresh ScrollTrigger once fonts and layout settle
    const refreshTimer = window.setTimeout(() => {
      ScrollTrigger.refresh();
    }, 250);

    return () => {
      window.clearTimeout(refreshTimer);
      gsap.ticker.remove(onTick);
      lenis.destroy();
      lenisRef.current = null;
      setLenisInstance(null);
    };
  }, []);

  const scrollTo = useCallback(
    (
      target: string | number | HTMLElement,
      options?: { offset?: number; duration?: number; force?: boolean },
    ) => {
      const offset = options?.offset ?? 0;
      const duration = options?.duration ?? 1.1;
      const force = options?.force ?? true;

      let targetY: number | null = null;
      if (typeof target === 'number') {
        targetY = Math.max(0, target + offset);
      } else if (typeof target === 'string') {
        const el = document.querySelector<HTMLElement>(target);
        if (!el) return;
        targetY = Math.max(0, el.getBoundingClientRect().top + window.scrollY + offset);
      } else if (target instanceof HTMLElement) {
        targetY = Math.max(0, target.getBoundingClientRect().top + window.scrollY + offset);
      }

      if (targetY === null) return;

      const lenis = lenisRef.current;
      if (lenis) {
        const wasStopped = lenis.isStopped;
        if (force || lockCountRef.current === 0) {
          document.body.style.overflow = '';
          if (wasStopped) {
            lenis.start();
            lenis.resize();
          }
        }
        if (lenis.limit === 0) {
          lenis.resize();
        }
        lenis.scrollTo(targetY, {
          duration,
          force,
        });
        return;
      }

      window.scrollTo({ top: targetY, behavior: 'smooth' });
    },
    [],
  );

  const lockScroll = useCallback(() => {
    lockCountRef.current += 1;
    lenisRef.current?.stop();
    document.body.style.overflow = 'hidden';
  }, []);

  const unlockScroll = useCallback(() => {
    lockCountRef.current = Math.max(0, lockCountRef.current - 1);
    if (lockCountRef.current === 0) {
      lenisRef.current?.start();
      document.body.style.overflow = '';
    }
  }, []);

  const value = useMemo(
    () => ({
      lenis: lenisInstance,
      scrollTo,
      lockScroll,
      unlockScroll,
    }),
    [lenisInstance, scrollTo, lockScroll, unlockScroll],
  );

  return (
    <SmoothScrollContext.Provider value={value}>
      {children}
    </SmoothScrollContext.Provider>
  );
}

export function useSmoothScroll() {
  return useContext(SmoothScrollContext);
}
