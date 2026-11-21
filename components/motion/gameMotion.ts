import { useCallback, useEffect, useRef } from 'react';
import { AccessibilityInfo } from 'react-native';
import {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
  type WithSpringConfig,
} from 'react-native-reanimated';
import { GAME_MOTION } from '../../constants/theme';

/**
 * Game motion (see GAME_MOTION in constants/theme): the moves that answer
 * the player. The app runs Reanimated in forced reduced motion, so every
 * animation here opts out with `ReduceMotion.Never`, and only while game
 * motion is on and the phone isn't asking for reduced motion.
 *
 * Why this is smoother than the motion that was turned off:
 * - Shared values on the UI thread, so a busy month roll-over on the JS
 *   thread can't stutter a card or a portrait.
 * - Only opacity and transforms: no layout, height or scroll animation.
 * - One decelerating curve and near-critically-damped springs: things
 *   arrive and stop, they don't wobble.
 * - Short: 160–420 ms for answers, longer only for the big moments.
 * - Nothing idles, loops, or plays on its own.
 */

let osReduce = false;
let watching = false;

function watchOs(): void {
  if (watching) return;
  watching = true;
  AccessibilityInfo.isReduceMotionEnabled()
    .then((on) => {
      osReduce = on;
    })
    .catch(() => {});
  AccessibilityInfo.addEventListener('reduceMotionChanged', (on) => {
    osReduce = on;
  });
}
watchOs();

/** Game motion is on (the switch, and the phone isn't asking for reduced motion). */
export function motionOn(): boolean {
  return GAME_MOTION && !osReduce;
}

const NEVER = ReduceMotion.Never;

/** The one curve: a calm, decisive deceleration with no overshoot. */
export const EASE_OUT = Easing.bezier(0.22, 1, 0.36, 1);
/** For things that travel and land in place (a light shifting). */
export const EASE_IN_OUT = Easing.bezier(0.65, 0, 0.35, 1);

/** Settles without overshoot (damping ratio ≈ 1). */
export const SETTLE: WithSpringConfig = { damping: 30, stiffness: 240, mass: 1, reduceMotion: NEVER };
/** Lands with one small overshoot (damping ratio ≈ 0.7): a stamp, a number arriving. */
export const LAND: WithSpringConfig = { damping: 22, stiffness: 250, mass: 1, reduceMotion: NEVER };

/** A timed move to `to` (straight there when motion is off). */
export function gTiming(to: number, duration = 260, delay = 0, easing = EASE_OUT): number {
  if (!motionOn()) return to;
  const t = withTiming(to, { duration, easing, reduceMotion: NEVER });
  return delay > 0 ? withDelay(delay, t, NEVER) : t;
}

/** A spring to `to` (straight there when motion is off). */
export function gSpring(to: number, delay = 0, config: WithSpringConfig = SETTLE): number {
  if (!motionOn()) return to;
  const s = withSpring(to, { ...config, reduceMotion: NEVER });
  return delay > 0 ? withDelay(delay, s, NEVER) : s;
}

/**
 * A card dealt onto the table: it rises a little and fades in, `index`
 * cards after the first a beat later. Plays each time `playKey` changes
 * (a new month, the next decision). On mount it plays only with `onMount`
 * (the card arrived because the player did something), never when a screen
 * simply opens, because opening the app isn't something to answer.
 */
export function useDealIn(playKey: string | number, opts: { index?: number; onMount?: boolean } = {}) {
  const index = opts.index ?? 0;
  const onMount = !!opts.onMount;
  const p = useSharedValue(onMount && motionOn() ? 0 : 1);
  const first = useRef(true);
  useEffect(() => {
    const mounting = first.current;
    first.current = false;
    if (mounting && !onMount) return;
    if (!motionOn()) {
      p.set(1);
      return;
    }
    p.set(0);
    p.set(gTiming(1, 380, 40 + index * 80));
    // Only the key replays it; a change of `onMount` alone doesn't.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playKey, index, p]);
  return useAnimatedStyle(() => ({
    opacity: Math.min(1, p.get() * 1.5),
    transform: [{ translateY: (1 - p.get()) * 26 }, { scale: 0.96 + 0.04 * p.get() }],
  }));
}

/**
 * A view's way in when it mounts in answer to a tap (a sheet, an outcome):
 * a short rise and fade. `delay` staggers siblings. With `enabled` false it
 * is simply there (it mounted because a screen opened, not because of a tap).
 */
export function useRiseIn(delay = 0, distance = 18, enabled = true) {
  const p = useSharedValue(enabled && motionOn() ? 0 : 1);
  useEffect(() => {
    if (!enabled) return;
    p.set(gTiming(1, 320, delay));
    // Plays once, on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return useAnimatedStyle(() => ({
    opacity: Math.min(1, p.get() * 1.4),
    transform: [{ translateY: (1 - p.get()) * distance }],
  }));
}

export type ReactionTone = 'great' | 'good' | 'bad' | 'none';

/**
 * The portrait answering an outcome: good news lifts it a touch, bad news
 * makes it sink a touch. One beat, then still.
 */
export function useReaction() {
  const s = useSharedValue(1);
  const y = useSharedValue(0);
  const play = useCallback(
    (tone: ReactionTone) => {
      if (!motionOn() || tone === 'none') return;
      const bad = tone === 'bad';
      const peak = bad ? 0.97 : tone === 'great' ? 1.06 : 1.035;
      const lift = bad ? 5 : tone === 'great' ? -8 : -5;
      const out = { duration: bad ? 180 : 150, easing: EASE_OUT, reduceMotion: NEVER };
      s.set(withSequence(NEVER, withTiming(peak, out), withSpring(1, SETTLE)));
      y.set(withSequence(NEVER, withTiming(lift, out), withSpring(0, SETTLE)));
    },
    [s, y]
  );
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.get() }, { scale: s.get() }] }));
  return { style, play };
}
