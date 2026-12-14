import { useCallback, useRef } from 'react';
import type { EventChoice, GameEvent, SocialReactionType } from '../types/events';
import { useGameStore } from '../store/gameStore';
import { applyConsequence } from '../systems/events/consequenceApplicator';
import { getAvailableChoices, hiddenByTrait } from '../systems/events/eventEngine';
import { effectsBetween, effectTier, effectTone, statSnapshot, type EffectTone } from '../systems/events/effects';
import { advanceGate, reconcileEnergy } from '../systems/live/energySystem';
import { playReaction, playSfx } from '../audio/sfx/sfx';
import { usePlayerStore } from '../store/playerStore';
import { runWeekTransition } from '../systems/weekEngine';
import { saveProgress } from '../systems/persistence';
import { checkIdentityNow, consumeSeed } from '../systems/identity/identityTick';
import { trackOnce, trackWeek } from '../systems/telemetry';

/** What a decision came to: shown where the player made it, and acted out by the portrait. */
export interface ChoiceOutcome {
  event: GameEvent;
  choiceText: string;
  flavorText: string;
  /** What it did, in numbers ("+1.2K fans"). */
  effects: string[];
  tone: EffectTone;
  /** The choice planted something that might come back later. */
  planted: boolean;
}

/**
 * Drives the week loop: resolving each decision, then rolling the world
 * forward. Mount once wherever the loop lives (the Deck) — the reaction
 * accumulators survive across every event the player resolves so social and
 * the chart pipeline see the whole week at transition time.
 */
export function useWeekEngine() {
  const week = useGameStore((s) => s.week);
  const playerTags = useGameStore((s) => s.playerTags);
  const activeEvents = useGameStore((s) => s.activeEvents);
  const pendingIndex = useGameStore((s) => s.pendingEventIndex);
  const money = usePlayerStore((s) => s.player?.money ?? 0);

  const reactions = useRef<SocialReactionType[]>([]);
  const eventIds = useRef<string[]>([]);
  /**
   * The week `finishWeek` has already rolled. Guards a double-advance from a
   * double-tap without latching shut: the Deck keeps this hook mounted for
   * the whole session, so a one-shot boolean would freeze time after week one.
   */
  const closedWeek = useRef<number | null>(null);

  const currentEvent: GameEvent | null = activeEvents[pendingIndex] ?? null;

  const availableChoices: EventChoice[] = currentEvent
    ? getAvailableChoices(currentEvent, playerTags, money)
    : [];

  // Choices only another personality would see stay hidden, not locked.
  const lockedChoices: EventChoice[] = currentEvent
    ? currentEvent.choices.filter((c) => !availableChoices.includes(c) && !hiddenByTrait(c, playerTags))
    : [];

  const isWeekComplete = !currentEvent;

  /**
   * Resolve the decision in front of the player, and say what came of it.
   * Reads live store state rather than closing over the render's values, so
   * the callback stays stable for the lifetime of the Deck.
   */
  const choose = useCallback((choiceId: string): ChoiceOutcome | null => {
    const game = useGameStore.getState();
    const event = game.activeEvents[game.pendingEventIndex];
    if (!event) return null;
    const choice = event.choices.find((c) => c.id === choiceId);
    if (!choice) return null;

    const before = statSnapshot();
    const result = applyConsequence(choice.consequences, game.week);
    const after = statSnapshot();
    const tone = effectTone(before, after);
    const effects = effectsBetween(before, after);
    playReaction(tone, effectTier(before, after));
    reactions.current.push(result.socialReaction);
    eventIds.current.push(event.id);

    game.resolveCurrentEvent(choiceId, {
      eventId: event.id,
      choiceId,
      week: game.week,
      flavorText: result.flavorText,
      category: event.category,
      effects,
    });
    // The past came back and this was its payoff: the seed is spent.
    if (event.seedId) consumeSeed(event.seedId, game.week, event.title);
    // A choice can fulfil a want (or make a fear come true) on the spot.
    checkIdentityNow();
    // Persist the decision now, so a relaunch mid-week resumes here.
    saveProgress();
    return { event, choiceText: choice.text, flavorText: result.flavorText, effects, tone, planted: !!choice.consequences.plantSeed };
  }, []);

  /** Roll the world to next week using everything that just happened. */
  const finishWeek = useCallback((): boolean => {
    const current = useGameStore.getState().week;
    if (closedWeek.current === current) return false;
    // Out of energy, the calendar waits (the Deck says so before you get here).
    reconcileEnergy();
    if (advanceGate().locked) {
      playSfx('locked');
      return false;
    }
    closedWeek.current = current;
    playSfx('advance');

    runWeekTransition(reactions.current, eventIds.current);
    reactions.current = [];
    eventIds.current = [];

    // The beta's two most useful numbers: did they tap Advance at all, and
    // how far did they get. Counts nothing unless consent was granted.
    if (current === 1) trackOnce('first_advance');
    trackWeek(useGameStore.getState().week);
    return true;
  }, []);

  return {
    week,
    currentEvent,
    availableChoices,
    lockedChoices,
    isWeekComplete,
    eventsThisWeek: activeEvents.length,
    eventNumber: pendingIndex + 1,
    pendingCount: Math.max(0, activeEvents.length - pendingIndex),
    choose,
    finishWeek,
  };
}
