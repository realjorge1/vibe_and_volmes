import { Linking } from 'react-native';
import { loadData, saveData } from '../../database/gameRepository';
import { feedbackHref, hasFeedback } from '../../constants/legalConfig';
import { openLink } from '../realworld/openLink';

/**
 * REPORTING A LINE THE GAME WROTE.
 *
 * Almost everything the game says is deterministic and ships in `data/`, so
 * if it is wrong it is a content bug. The exception is text a CLOUD model
 * wrote: it is generated at runtime, nobody has read it, and the player is
 * the only one who can see it. Those lines get a "report this" so a bad one
 * reaches the owner instead of a store review.
 *
 * What a report is: a local record (what kind of text, which id, when) plus
 * the feedback channel opening with a subject line. The TEXT ITSELF IS NOT
 * SENT anywhere by the game — the player writes what they want to say. That
 * keeps a report free of anything personal the game cannot vouch for.
 *
 * Cloud AI is off by default and no backend ships, so in a stock build there
 * is nothing to report and the affordance never appears.
 */

export type ReportKind = 'social-post' | 'comment' | 'news' | 'interview' | 'other';

export interface TextReport {
  /** The id of the thing the text was on (a post id, a thread id). */
  id: string;
  kind: ReportKind;
  /** ms since epoch. */
  at: number;
}

const KEY = 'textReports';
/** Keep the recent ones; this is a local log, not a database. */
const MAX = 50;

export function loadReports(): TextReport[] {
  const saved = loadData<TextReport[]>(KEY);
  return Array.isArray(saved) ? saved : [];
}

/** Record the report locally. Returns the stored row. */
export function recordReport(id: string, kind: ReportKind, at = Date.now()): TextReport {
  const row: TextReport = { id, kind, at };
  const next = [row, ...loadReports().filter((r) => !(r.id === id && r.kind === kind))].slice(0, MAX);
  saveData(KEY, next);
  return row;
}

/** Open the feedback channel, if one is configured. True when it opened. */
export async function openFeedback(subject: string): Promise<boolean> {
  const href = feedbackHref(subject);
  if (!href) return false;
  try {
    // An https form goes through the in-app browser like any other link;
    // mailto: has to go to the OS, which openLink deliberately refuses.
    if (/^https:/i.test(href)) {
      await openLink(href);
      return true;
    }
    await Linking.openURL(href);
    return true;
  } catch {
    return false;
  }
}

/**
 * The whole flow behind one tap: record it, then open the channel. The record
 * is kept even when no channel is configured, so a beta tester's reports are
 * still in the diagnostics dump.
 */
export async function reportText(id: string, kind: ReportKind): Promise<{ recorded: TextReport; opened: boolean }> {
  const recorded = recordReport(id, kind);
  const opened = hasFeedback ? await openFeedback(`Reported ${kind} (${id})`) : false;
  return { recorded, opened };
}

/** For the diagnostics dump: how many reports, and when the last one was. */
export function reportSummary(): { count: number; lastAt: number | null } {
  const all = loadReports();
  return { count: all.length, lastAt: all[0]?.at ?? null };
}
