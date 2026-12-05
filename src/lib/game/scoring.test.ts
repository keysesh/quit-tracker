import { describe, expect, it } from 'vitest';
import type { Craving, QuitProfile, Relapse } from '../types';
import { computeSeason, DAY, PTS, WEEK, topTriggers, bestTacticAgainst, lineupSuggestion } from './scoring';
import { unlockedAchievements } from './achievements';
import { taperSchedule } from '../quit/timeline';
import { hsi } from '../quit/dependence';

const QUIT = new Date('2026-11-02T09:00:00-05:00').getTime(); // a Monday morning ET
const H = 3600000;

function profile(extra: Partial<QuitProfile> = {}): QuitProfile {
  return {
    quitDate: new Date(QUIT).toISOString(), product: 'cigarettes',
    bowlsPerDay: 15, costPerPouch: 10, bowlsPerPouch: 20, minutesPerUnit: 7,
    cravings: [], relapses: [], symptoms: [], ...extra,
  };
}
let n = 0;
const craving = (t: number, x: Partial<Craving> = {}): Craving => ({ id: String(++n), timestamp: new Date(t).toISOString(), intensity: 3, ...x });
const slip = (t: number, x: Partial<Relapse> = {}): Relapse => ({ id: String(++n), timestamp: new Date(t).toISOString(), amount: 1, ...x });
const at = (ms: number) => new Date(ms);
const sum = (s: ReturnType<typeof computeSeason>, kind: string) =>
  s.weeks.flatMap(w => w.plays).filter(p => p.kind === kind).reduce((a, p) => a + p.points, 0);

describe('computeSeason', () => {
  it('handles an old profile with no plan or game', () => {
    const s = computeSeason(profile(), at(QUIT + H));
    expect(s.weeks).toHaveLength(1);
    expect(s.current?.label).toBe('Week 1');
    expect(s.record).toEqual({ w: 0, l: 0, t: 0 });
  });

  it('gives nothing before the quit date when there is no camp', () => {
    const s = computeSeason(profile(), at(QUIT - DAY));
    expect(s.weeks).toHaveLength(0);
    expect(s.current).toBeNull();
    expect(s.totalYou).toBe(0);
  });

  it('scores clean days only for completed 24 h blocks', () => {
    const s = computeSeason(profile(), at(QUIT + 3 * DAY + H));
    expect(sum(s, 'clean-day')).toBe(3 * PTS.cleanDay);
  });

  it('doubles craving points in the opening week only', () => {
    const s = computeSeason(profile({ cravings: [craving(QUIT + H, { intensity: 5 }), craving(QUIT + WEEK + H, { intensity: 5 })] }), at(QUIT + WEEK + 2 * H));
    const plays = s.weeks.flatMap(w => w.plays).filter(p => p.kind === 'craving');
    expect(plays.map(p => p.points).sort((a, b) => a - b)).toEqual([9, 18]);
    expect(sum(s, 'shot')).toBe(2);
  });

  it('caps craving points: 10 minutes apart and 8 a day', () => {
    const close = [0, 2, 4].map(m => craving(QUIT + 2 * H + m * 60000));
    expect(sum(computeSeason(profile({ cravings: close }), at(QUIT + 3 * H)), 'craving')).toBe(PTS.cravingPerTier * 2 * 2);
    const many = Array.from({ length: 12 }, (_, i) => craving(QUIT + DAY + H + i * 20 * 60000));
    const s = computeSeason(profile({ cravings: many }), at(QUIT + 2 * DAY));
    expect(s.weeks[0].plays.filter(p => p.kind === 'craving')).toHaveLength(PTS.maxCravingsPerDay);
    expect(s.cravingsSinceQuit).toBe(12); // stats still count every one
  });

  it('a live slip never lowers lifetime points', () => {
    const base = profile({ cravings: [craving(QUIT + DAY)] });
    const nowMs = QUIT + 5 * DAY + 3 * H;
    const before = computeSeason(base, at(nowMs)).totalYou;
    const after = computeSeason({ ...base, relapses: [slip(nowMs - 60000, { amount: 20 })] }, at(nowMs)).totalYou;
    expect(after).toBeGreaterThanOrEqual(before);
  });

  it('slip scoring: capped, film study and comeback', () => {
    const t = QUIT + 2 * DAY;
    const r = slip(t, { amount: 20, triggers: ['Stress'], feelingsAfter: ['Guilt'] });
    const s = computeSeason(profile({ relapses: [r] }), at(t + DAY + H));
    expect(sum(s, 'slip')).toBe(PTS.slipCap);
    expect(sum(s, 'film')).toBe(PTS.film);
    expect(sum(s, 'comeback')).toBe(PTS.comeback);
    expect(s.triggerStats.Stress.slips).toBe(1);
  });

  it('no comeback if another slip lands within 24 h', () => {
    const t = QUIT + 2 * DAY;
    const s = computeSeason(profile({ relapses: [slip(t), slip(t + 5 * H)] }), at(t + DAY + 6 * H));
    expect(s.weeks[0].plays.filter(p => p.kind === 'comeback')).toHaveLength(1); // only the second slip's
  });

  it('scores each milestone once across streaks', () => {
    const s = computeSeason(profile({ relapses: [slip(QUIT + 4 * DAY)] }), at(QUIT + 9 * DAY));
    const titles = s.weeks.flatMap(w => w.plays).filter(p => p.kind === 'milestone').map(p => p.text);
    expect(new Set(titles).size).toBe(titles.length);
    expect(titles.some(t => t.includes('Nicotine out of your system'))).toBe(true);
  });

  it('finalizes weeks with results, playoffs at week 4', () => {
    const s = computeSeason(profile(), at(QUIT + 4 * WEEK + H));
    expect(s.weeks).toHaveLength(5);
    expect(s.weeks[3].playoff).toBe(true);
    expect(s.weeks[3].label).toContain('Playoffs');
    expect(s.record.w).toBe(4);
    expect(s.weeks[4].final).toBe(false);
  });

  it('season 2 starts after week 12', () => {
    const s = computeSeason(profile(), at(QUIT + 12 * WEEK + H));
    expect(s.weeks[11].championship).toBe(true);
    expect(s.current?.season).toBe(2);
    expect(s.current?.weekInSeason).toBe(1);
  });

  it('taper camp weeks score against the weekly target', () => {
    const start = QUIT - 14 * DAY;
    const plan = { methods: ['taper' as const], tactics: [], taperStart: new Date(start).toISOString(), taperTargetDate: new Date(QUIT).toISOString() };
    // targets for 15/day over 2 weeks: 10, 5. Use 60 in week 1 (under 70), 50 in week 2 (over 35).
    const uses = [...Array(6)].map((_, i) => slip(start + i * DAY + H, { amount: 10 }))
      .concat([...Array(5)].map((_, i) => slip(start + 7 * DAY + i * DAY + H, { amount: 10 })));
    const s = computeSeason(profile({ plan, relapses: uses }), at(QUIT + H));
    const camp = s.weeks.filter(w => w.camp);
    expect(camp).toHaveLength(2);
    expect(camp[0].result).toBe('W');
    expect(camp[1].result).toBe('L');
    expect(sum(s, 'slip')).toBe(0); // camp use is not a slip
    expect(s.current?.label).toBe('Week 1');
  });

  it('starter bonus only for tactics in the lineup; stats by trigger', () => {
    const cr = [craving(QUIT + H, { tactic: 'walk', triggers: ['Coffee'] }), craving(QUIT + 3 * H, { tactic: 'water', triggers: ['Coffee'] }), craving(QUIT + 5 * H, { tactic: 'walk', triggers: ['Coffee'] })];
    const s = computeSeason(profile({ cravings: cr, game: { enabled: true, lineup: ['walk'], seenAchievements: [] } }), at(QUIT + 6 * H));
    expect(sum(s, 'starter')).toBe(2 * PTS.starter);
    expect(bestTacticAgainst(s, 'Coffee')).toBe('walk');
    expect(topTriggers(s)[0]).toBe('Coffee');
  });

  it('suggests starting a bench tactic that is winning', () => {
    const cr = [1, 3, 5].map(h => craving(QUIT + h * H, { tactic: 'water' }));
    const s = computeSeason(profile({ cravings: cr }), at(QUIT + 6 * H));
    expect(lineupSuggestion(s, ['walk'], ['walk', 'water'], QUIT + 6 * H)).toEqual({ start: 'water', sit: 'walk' });
  });
});

describe('achievements', () => {
  it('unlocks the right ones and keeps them after a slip', () => {
    const t = QUIT + 8 * DAY;
    const p = profile({ relapses: [slip(t, { triggers: ['Alcohol'], feelingsBefore: ['Celebrating'] })] });
    const s = computeSeason(p, at(t + 2 * DAY));
    const got = unlockedAchievements(p, s, t + 2 * DAY);
    for (const id of ['first24', 'peak3', 'week1', 'perfectWeek', 'film', 'comeback']) expect(got.has(id)).toBe(true);
    expect(got.has('day28')).toBe(false);
  });
});

describe('quit helpers', () => {
  it('taper schedule steps down evenly to zero day', () => {
    const w = taperSchedule(10, '2026-11-01T00:00:00Z', '2026-11-29T00:00:00Z');
    expect(w.map(x => x.perDay)).toEqual([8, 6, 4, 2]);
  });
  it('heaviness of smoking index', () => {
    expect(hsi('5', 25).level).toBe('high');
    expect(hsi('60+', 8).level).toBe('low');
    expect(hsi('30', 15)).toEqual({ score: 3, level: 'moderate' });
  });
});
