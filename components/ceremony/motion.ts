import { useEffect, useRef, useState } from 'react';
import {
  Easing,
  ReduceMotion,
  withDelay,
  withSpring,
  withTiming,
  type WithSpringConfig,
} from 'react-native-reanimated';
import { CEREMONY_MOTION } from '../../constants/theme';

/**
 * Motion for the big reveals. The app runs with every animation forced to its
 * end (ANIMATIONS_ENABLED is off), so each ceremony animation opts out with
 * `ReduceMotion.Never`, and only while CEREMONY_MOTION is on. Nothing here
 * glows, vibrates or idles: things arrive, settle and stop.
 */

const NEVER = { reduceMotion: ReduceMotion.Never } as const;

/** A timed move to `to` (or straight there when ceremony motion is off). */
export function ceremonyTiming(to: number, duration = 420, delay = 0): number {
  'worklet';
  if (!CEREMONY_MOTION) return to;
  const t = withTiming(to, { duration, easing: Easing.out(Easing.cubic), ...NEVER });
  return delay > 0 ? withDelay(delay, t, ReduceMotion.Never) : t;
}

/** A springy settle on `to`: arrivals, stamps, a number landing. */
export function ceremonySpring(to: number, delay = 0, cfg: { damping?: number; stiffness?: number; mass?: number } = {}): number {
  'worklet';
  if (!CEREMONY_MOTION) return to;
  const config: WithSpringConfig = { damping: cfg.damping ?? 14, stiffness: cfg.stiffness ?? 170, mass: cfg.mass ?? 0.9, ...NEVER };
  const s = withSpring(to, config);
  return delay > 0 ? withDelay(delay, s, ReduceMotion.Never) : s;
}

/** A layout `entering` builder that plays even under forced reduced motion. */
export function ceremonyEnter<T extends { reduceMotion: (m: ReduceMotion) => T }>(builder: T): T | undefined {
  return CEREMONY_MOTION ? builder.reduceMotion(ReduceMotion.Never) : undefined;
}

/**
 * A number rolling up to `target` (ease-out), starting after `delay` ms.
 * Returns the value to show this frame; the exact target once done.
 */
export function useCountUp(target: number, duration = 1100, delay = 0, from = 0): number {
  const [shown, setShown] = useState(CEREMONY_MOTION ? from : target);
  const raf = useRef(0);
  useEffect(() => {
    if (!CEREMONY_MOTION) {
      setShown(target);
      return;
    }
    let start = 0;
    const tick = (now: number) => {
      if (!start) start = now;
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setShown(t >= 1 ? target : from + (target - from) * eased);
      if (t < 1) raf.current = requestAnimationFrame(tick);
    };
    const timer = setTimeout(() => {
      raf.current = requestAnimationFrame(tick);
    }, delay);
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(raf.current);
    };
  }, [target, duration, delay, from]);
  return shown;
}

/** Turns true after `delay` ms (immediately when ceremony motion is off). */
export function useAfter(delay: number): boolean {
  const [on, setOn] = useState(!CEREMONY_MOTION || delay <= 0);
  useEffect(() => {
    if (!CEREMONY_MOTION || delay <= 0) {
      setOn(true);
      return;
    }
    const t = setTimeout(() => setOn(true), delay);
    return () => clearTimeout(t);
  }, [delay]);
  return on;
}
