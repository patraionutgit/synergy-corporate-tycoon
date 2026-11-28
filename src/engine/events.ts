import { BALANCE } from '../content/balance';
import { OFFICE_EVENTS, type OfficeEventConfig } from '../content/events';
import type { Mods } from './modifiers';
import { addVis } from './production';
import { visPerSec } from './vision';
import { nextInt, weighted } from './rng';
import type { GameEvent, GameState } from './types';

export const EVENT_BY_ID = Object.fromEntries(OFFICE_EVENTS.map((e) => [e.id, e])) as Record<
  OfficeEventConfig['id'],
  OfficeEventConfig
>;

function scheduleNext(state: GameState): void {
  state.nextEventAt = state.time + nextInt(state.rng, BALANCE.eventMinGapSec, BALANCE.eventMaxGapSec) * 1000;
}

function startEvent(state: GameState, mods: Mods, out?: GameEvent[]): void {
  const pool = OFFICE_EVENTS.filter((e) => state.rank >= e.minRank);
  const id = weighted(state.rng, Object.fromEntries(pool.map((e) => [e.id, e.weight])) as Record<OfficeEventConfig['id'], number>);
  const cfg = EVENT_BY_ID[id];
  scheduleNext(state);
  if (id === 'uselessMeeting' && mods.autoCancelMeetings) {
    // "Let's Take This Offline" cancels it before you even see the invite.
    resolveChoice(state, id, 'cancel', mods);
    return;
  }
  if (cfg.onStart) {
    state.buffs.push({ ...cfg.onStart, source: id, until: state.time + cfg.onStart.durationSec * 1000 });
  }
  state.event = { id, expires: state.time + BALANCE.eventToastSec * 1000 };
  out?.push({ type: 'eventStart', id });
}

function resolveChoice(state: GameState, id: OfficeEventConfig['id'], choiceId: string, mods: Mods): void {
  const cfg = EVENT_BY_ID[id];
  const choice = cfg.choices.find((c) => c.id === choiceId);
  if (!choice) return;
  if (id === 'replyAllStorm' && choiceId === 'mute') {
    state.buffs = state.buffs.filter((b) => b.source !== 'replyAllStorm');
  }
  if (choice.buff) {
    state.buffs.push({ ...choice.buff, source: `${id}:${choiceId}`, until: state.time + choice.buff.durationSec * 1000 });
  }
  if (choice.visSeconds) {
    const lump = visPerSec(state, mods).mul(choice.visSeconds * mods.eventReward).floor();
    addVis(state, lump.lt(25) ? lump.add(25) : lump);
  }
  if (choice.insights) state.insights += Math.round(choice.insights * mods.eventReward);
  state.stats.events += 1;
}

/** Player answered the toast. */
export function chooseEvent(state: GameState, choiceId: string, mods: Mods, out?: GameEvent[]): boolean {
  const ev = state.event;
  if (!ev) return false;
  resolveChoice(state, ev.id, choiceId, mods);
  state.event = null;
  out?.push({ type: 'eventEnd', id: ev.id });
  return true;
}

export function stepEvents(state: GameState, mods: Mods, out?: GameEvent[]): void {
  if (state.event && state.time >= state.event.expires) {
    const ev = state.event;
    const timeout = EVENT_BY_ID[ev.id].timeoutChoice;
    if (timeout) resolveChoice(state, ev.id, timeout, mods);
    state.event = null;
    out?.push({ type: 'eventEnd', id: ev.id });
  }
  if (!state.event && state.time >= state.nextEventAt) startEvent(state, mods, out);
  if (state.buffs.length) state.buffs = state.buffs.filter((b) => state.time < b.until);
}
