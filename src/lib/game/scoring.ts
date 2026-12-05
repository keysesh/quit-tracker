// Season mode scoring. computeSeason() is a pure function of the profile and the clock:
// nothing about points is stored, so a backup restore or a rule change re-scores the whole
// history the same way every time. See docs/GAME_PLAN.md (B2–B4).
//
// Safety rules baked in here:
// - A slip can lose a week, never the season: lifetime points only ever go up.
// - Logging a slip in detail earns points (honesty pays more than hiding).
// - Craving points are capped (8 a day, one per 10 minutes) so logging stays honest.

import type { QuitProfile } from '../types';
import { milestonesFor } from '../milestones';
import { PRODUCTS } from '../products';
import { taperSchedule } from '../quit/timeline';

export const DAY = 86400000;
export const WEEK = 7 * DAY;
export const SEASON_WEEKS = 12;
export const PLAYOFF_WEEK = 4;

export const PTS = {
  cravingPerTier: 3,
  rideItOut: 2,
  starter: 1,
  cleanDay: 5,
  checkin: 2,
  film: 4,
  comeback: 10,
  taperWeek: 15,
  shot: 1,
  slipPerUnit: 2,
  slipCap: 10,
  maxCravingsPerDay: 8,
  cravingGapMs: 10 * 60000,
} as const;

export type PlayKind =
  | 'craving' | 'ride' | 'starter' | 'clean-day' | 'checkin' | 'milestone'
  | 'film' | 'comeback' | 'taper' | 'shot' | 'slip';

export interface Play {
  t: number;
  side: 'you' | 'them';
  points: number;
  kind: PlayKind;
  text: string;
  tactic?: string;
  trigger?: string;
}

export interface Week {
  /** Regular weeks count from 0 at the quit date; camp weeks are negative. */
  index: number;
  start: number;
  end: number;
  camp: boolean;
  label: string;
  season: number;
  weekInSeason: number;
  playoff: boolean;
  championship: boolean;
  you: number;
  them: number;
  plays: Play[];
  final: boolean;
  result: 'W' | 'L' | 'T' | null;
}

export interface TacticStat { wins: number; last: number; vs: Record<string, number> }
export interface TriggerStat { shots: number; slips: number; hours: number[] }

export interface Season {
  quitMs: number;
  weeks: Week[];
  current: Week | null;
  totalYou: number;
  record: { w: number; l: number; t: number };
  tacticStats: Record<string, TacticStat>;
  triggerStats: Record<string, TriggerStat>;
  /** Longest clean stretch, ms. */
  bestStreakMs: number;
  cravingsSinceQuit: number;
}

const UNKNOWN = 'Unknown';

function tier(intensity: number) {
  return intensity >= 4 ? 3 : intensity >= 3 ? 2 : 1;
}

function localDayKey(t: number) {
  const d = new Date(t);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

function milestonePoints(minutes: number) {
  return minutes < 7 * 1440 ? 10 : minutes < 28 * 1440 ? 15 : 25;
}

export function computeSeason(profile: QuitProfile, nowDate: Date): Season {
  const now = nowDate.getTime();
  const quitMs = new Date(profile.quitDate).getTime();
  const lineup = new Set(profile.game?.lineup ?? []);

  // ── Weeks ────────────────────────────────────────────────────
  const plan = profile.plan;
  const camp = plan?.methods.includes('taper') && plan.taperStart && plan.taperTargetDate
    ? taperSchedule(profile.bowlsPerDay, plan.taperStart, plan.taperTargetDate).filter(w => w.start < quitMs)
    : [];
  const weeks: Week[] = [];
  camp.forEach((w, i) => {
    weeks.push({
      index: i - camp.length, start: w.start, end: Math.min(w.end, quitMs), camp: true,
      label: `Camp week ${i + 1}`, season: 0, weekInSeason: i + 1, playoff: false, championship: false,
      you: 0, them: 0, plays: [], final: false, result: null,
    });
  });
  const regularCount = now >= quitMs ? Math.floor((now - quitMs) / WEEK) + 1 : 0;
  for (let i = 0; i < regularCount; i++) {
    const wk = (i % SEASON_WEEKS) + 1;
    weeks.push({
      index: i, start: quitMs + i * WEEK, end: quitMs + (i + 1) * WEEK, camp: false,
      label: wk === PLAYOFF_WEEK ? 'Week 4 · Playoffs' : wk === SEASON_WEEKS ? 'Week 12 · Championship' : `Week ${wk}`,
      season: Math.floor(i / SEASON_WEEKS) + 1, weekInSeason: wk,
      playoff: wk === PLAYOFF_WEEK, championship: wk === SEASON_WEEKS,
      you: 0, them: 0, plays: [], final: false, result: null,
    });
  }
  const weekAt = (t: number): Week | undefined => {
    if (t >= quitMs) return weeks.find(w => !w.camp && t >= w.start && t < w.end);
    return weeks.find(w => w.camp && t >= w.start && t < w.end);
  };
  const add = (p: Play) => {
    if (p.t > now) return;
    const w = weekAt(p.t);
    if (!w) return;
    w.plays.push(p);
    if (p.side === 'you') w.you += p.points; else w.them += p.points;
  };

  // ── Slips and streaks ────────────────────────────────────────
  const slips = profile.relapses
    .map(r => ({ r, t: new Date(r.timestamp).getTime() }))
    .filter(x => !isNaN(x.t) && x.t <= now)
    .sort((a, b) => a.t - b.t);
  const slipTimesAfterQuit = slips.filter(s => s.t >= quitMs).map(s => s.t);
  const bounds = now >= quitMs ? [quitMs, ...slipTimesAfterQuit, now] : [];
  let bestStreakMs = 0;
  for (let i = 1; i < bounds.length; i++) bestStreakMs = Math.max(bestStreakMs, bounds[i] - bounds[i - 1]);

  const tacticStats: Record<string, TacticStat> = {};
  const triggerStats: Record<string, TriggerStat> = {};
  const trig = (name: string) => (triggerStats[name] ??= { shots: 0, slips: 0, hours: Array(24).fill(0) });

  // ── Cravings ─────────────────────────────────────────────────
  const cravings = profile.cravings
    .map(c => ({ c, t: new Date(c.timestamp).getTime() }))
    .filter(x => !isNaN(x.t) && x.t <= now)
    .sort((a, b) => a.t - b.t);
  const perDay = new Map<string, number>();
  let lastCounted = -Infinity;
  let cravingsSinceQuit = 0;
  for (const { c, t } of cravings) {
    const w = weekAt(t);
    if (!w) continue;
    if (!w.camp) cravingsSinceQuit++;
    const triggers = c.triggers?.length ? c.triggers : [UNKNOWN];
    for (const name of triggers) {
      const s = trig(name);
      s.shots++;
      s.hours[new Date(t).getHours()]++;
    }
    if (c.tactic) {
      const s = (tacticStats[c.tactic] ??= { wins: 0, last: 0, vs: {} });
      s.wins++;
      s.last = Math.max(s.last, t);
      for (const name of triggers) s.vs[name] = (s.vs[name] ?? 0) + 1;
    }

    const key = localDayKey(t);
    const today = perDay.get(key) ?? 0;
    if (t - lastCounted < PTS.cravingGapMs || today >= PTS.maxCravingsPerDay) continue;
    perDay.set(key, today + 1);
    lastCounted = t;

    const mult = w.index === 0 ? 2 : 1;
    add({ t, side: 'you', kind: 'craving', points: PTS.cravingPerTier * tier(c.intensity) * mult,
      text: `Beat a level-${c.intensity} craving${mult > 1 ? ' (opening week ×2)' : ''}`, trigger: triggers[0], tactic: c.tactic });
    if (c.distracted) add({ t, side: 'you', kind: 'ride', points: PTS.rideItOut, text: 'Rode it out with the game' });
    if (c.tactic && lineup.has(c.tactic)) add({ t, side: 'you', kind: 'starter', points: PTS.starter, text: 'Starter came through', tactic: c.tactic });
    add({ t, side: 'them', kind: 'shot', points: PTS.shot, text: `${triggers[0]} took a shot`, trigger: triggers[0] });
  }

  // ── Slips: the other side scores, honest logging scores back ──
  for (let i = 0; i < slips.length; i++) {
    const { r, t } = slips[i];
    const triggers = r.triggers?.length ? r.triggers : [UNKNOWN];
    for (const name of triggers) {
      const s = trig(name);
      s.slips++;
      s.hours[new Date(t).getHours()]++;
    }
    if (t < quitMs) continue; // camp use is scored against the weekly target below
    const amount = Math.max(1, r.amount ?? 1);
    add({ t, side: 'them', kind: 'slip', points: Math.min(PTS.slipCap, PTS.slipPerUnit * amount),
      text: `${triggers[0]} got through`, trigger: triggers[0] });
    if (r.triggers?.length && (r.feelingsBefore?.length || r.feelingsAfter?.length || r.note)) {
      add({ t, side: 'you', kind: 'film', points: PTS.film, text: 'Film study: logged what happened' });
    }
    const back = t + DAY;
    const next = slips.slice(i + 1).find(s => s.t > t)?.t ?? Infinity;
    if (back <= now && next > back) add({ t: back, side: 'you', kind: 'comeback', points: PTS.comeback, text: 'Comeback: clean 24 h after a slip' });
  }

  // ── Clean days (24 h blocks from the quit time with no slip) ──
  if (now >= quitMs) {
    let si = 0;
    for (let k = 0; ; k++) {
      const a = quitMs + k * DAY, b = a + DAY;
      if (b > now) break;
      while (si < slipTimesAfterQuit.length && slipTimesAfterQuit[si] < a) si++;
      const slipped = si < slipTimesAfterQuit.length && slipTimesAfterQuit[si] < b;
      if (!slipped) add({ t: b - 1, side: 'you', kind: 'clean-day', points: PTS.cleanDay, text: `Clean day ${k + 1}` });
    }
  }

  // ── Check-ins: one a day ─────────────────────────────────────
  const seenDays = new Set<string>();
  for (const l of [...profile.symptoms].sort((a, b) => a.timestamp.localeCompare(b.timestamp))) {
    const t = new Date(l.timestamp).getTime();
    const key = localDayKey(t);
    if (isNaN(t) || seenDays.has(key)) continue;
    seenDays.add(key);
    add({ t, side: 'you', kind: 'checkin', points: PTS.checkin, text: 'Checked in' });
  }

  // ── Milestones: each scores once, the first time any streak reaches it ──
  const ms = milestonesFor(PRODUCTS[profile.product]?.smoked ?? true);
  for (const m of ms) {
    const need = m.minutes * 60000;
    for (let i = 1; i < bounds.length; i++) {
      if (bounds[i] - bounds[i - 1] >= need) {
        add({ t: bounds[i - 1] + need, side: 'you', kind: 'milestone', points: milestonePoints(m.minutes), text: `Milestone: ${m.title}` });
        break;
      }
    }
  }

  // ── Camp weeks: under the taper target scores for you, over scores for them ──
  for (const w of weeks.filter(x => x.camp)) {
    const target = camp.find(c => c.start === w.start);
    if (!target || w.end > now) continue;
    const days = (w.end - w.start) / DAY;
    const used = slips.filter(s => s.t >= w.start && s.t < w.end).reduce((n, s) => n + Math.max(1, s.r.amount ?? 1), 0);
    const allowed = Math.round(target.perDay * days);
    if (used <= allowed) add({ t: w.end - 1, side: 'you', kind: 'taper', points: PTS.taperWeek, text: `Under target: ${used} of ${allowed}` });
    else add({ t: w.end - 1, side: 'them', kind: 'taper', points: PTS.taperWeek, text: `Over target: ${used} of ${allowed}` });
  }

  // ── Results ──────────────────────────────────────────────────
  const record = { w: 0, l: 0, t: 0 };
  let totalYou = 0;
  for (const w of weeks) {
    w.plays.sort((a, b) => b.t - a.t);
    totalYou += w.you;
    w.final = w.end <= now;
    if (w.final) {
      w.result = w.you > w.them ? 'W' : w.them > w.you ? 'L' : 'T';
      if (!w.camp) record[w.result === 'W' ? 'w' : w.result === 'L' ? 'l' : 't']++;
    }
  }
  const current = weeks.find(w => now >= w.start && now < w.end) ?? null;

  return { quitMs, weeks, current, totalYou, record, tacticStats, triggerStats, bestStreakMs, cravingsSinceQuit };
}

/** Triggers ranked by how much trouble they cause: slips weigh 3× a craving. */
export function topTriggers(season: Season, seed: string[] = []): string[] {
  const ranked = Object.entries(season.triggerStats)
    .filter(([name]) => name !== UNKNOWN)
    .sort((a, b) => (b[1].slips * 3 + b[1].shots) - (a[1].slips * 3 + a[1].shots))
    .map(([name]) => name);
  for (const s of seed) if (!ranked.includes(s)) ranked.push(s);
  return ranked;
}

export function peakHour(hours: number[]): number | null {
  let best = -1, max = 0;
  hours.forEach((n, h) => { if (n > max) { max = n; best = h; } });
  return best >= 0 ? best : null;
}

/** The tactic with the most wins against a trigger, if any. */
export function bestTacticAgainst(season: Season, trigger: string): string | null {
  let best: string | null = null, max = 0;
  for (const [id, s] of Object.entries(season.tacticStats)) {
    const n = s.vs[trigger] ?? 0;
    if (n > max) { max = n; best = id; }
  }
  return best;
}

/** Lineup advice: a bench tactic with more recent wins than the weakest starter. */
export function lineupSuggestion(season: Season, lineup: string[], pool: string[], now: number): { start: string; sit: string } | null {
  const since = now - 14 * DAY;
  const recent = (id: string) => {
    let n = 0;
    for (const w of season.weeks) for (const p of w.plays) if (p.kind === 'craving' && p.tactic === id && p.t >= since) n++;
    return n;
  };
  const bench = pool.filter(id => !lineup.includes(id));
  if (!bench.length || !lineup.length) return null;
  const bestBench = bench.map(id => ({ id, n: recent(id) })).sort((a, b) => b.n - a.n)[0];
  const worstStarter = lineup.map(id => ({ id, n: recent(id) })).sort((a, b) => a.n - b.n)[0];
  return bestBench.n >= 2 && bestBench.n > worstStarter.n ? { start: bestBench.id, sit: worstStarter.id } : null;
}
