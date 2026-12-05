// Achievements: each one is tied to something that predicts staying quit, and none can be
// lost. All are checked from computeSeason() output plus the profile; nothing is stored
// except which ones have already been announced (game.seenAchievements).

import type { QuitProfile } from '../types';
import { DAY, type Season, topTriggers } from './scoring';

export interface Achievement {
  id: string;
  title: string;
  how: string;
}

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first24', title: 'First 24', how: 'Go 24 hours clean' },
  { id: 'peak3', title: 'Over the peak', how: 'Pass day 3, when withdrawal peaks' },
  { id: 'week1', title: 'Opening week', how: 'Go a full week clean' },
  { id: 'cravings10', title: 'Ten down', how: 'Beat 10 cravings' },
  { id: 'cravings50', title: 'Fifty down', how: 'Beat 50 cravings' },
  { id: 'tactics3', title: 'Deep bench', how: 'Have 3 tactics with 3+ wins each' },
  { id: 'perfectWeek', title: 'Shutout', how: 'Finish a week with no slips' },
  { id: 'beatTop', title: 'Rivalry win', how: 'Finish a week where your top trigger hit and never got through' },
  { id: 'film', title: 'Film study', how: 'Log a slip with what set it off and how you felt' },
  { id: 'comeback', title: 'Comeback', how: 'Go 24 hours clean after a slip' },
  { id: 'playoffs', title: 'Playoff win', how: 'Win the week 4 playoff matchup' },
  { id: 'day28', title: '28 days', how: 'Go 28 days clean' },
  { id: 'season', title: 'Season complete', how: 'Reach the end of week 12 (slips don’t stop this)' },
  { id: 'riskDay', title: 'Big game', how: 'Get through a planned high-risk day without a slip' },
];

export function unlockedAchievements(profile: QuitProfile, season: Season, now: number): Set<string> {
  const got = new Set<string>();
  const best = season.bestStreakMs;
  if (best >= DAY) got.add('first24');
  if (best >= 3 * DAY) got.add('peak3');
  if (best >= 7 * DAY) got.add('week1');
  if (best >= 28 * DAY) got.add('day28');
  if (season.cravingsSinceQuit >= 10) got.add('cravings10');
  if (season.cravingsSinceQuit >= 50) got.add('cravings50');
  if (Object.values(season.tacticStats).filter(s => s.wins >= 3).length >= 3) got.add('tactics3');

  const regular = season.weeks.filter(w => !w.camp);
  if (regular.some(w => w.final && !w.plays.some(p => p.kind === 'slip'))) got.add('perfectWeek');
  const top = topTriggers(season)[0];
  if (top && regular.some(w => w.final
    && w.plays.some(p => p.kind === 'shot' && p.trigger === top)
    && !w.plays.some(p => p.kind === 'slip' && p.trigger === top))) got.add('beatTop');
  if (regular.some(w => w.plays.some(p => p.kind === 'film'))) got.add('film');
  if (regular.some(w => w.plays.some(p => p.kind === 'comeback'))) got.add('comeback');
  if (regular.some(w => w.playoff && w.season === 1 && w.result === 'W')) got.add('playoffs');
  if (regular.some(w => w.championship && w.final)) got.add('season');

  for (const d of profile.plan?.riskDays ?? []) {
    const start = new Date(d.date + 'T00:00:00').getTime();
    const end = start + DAY;
    if (isNaN(start) || end > now || start < season.quitMs) continue;
    const slipped = profile.relapses.some(r => {
      const t = new Date(r.timestamp).getTime();
      return t >= start && t < end;
    });
    if (!slipped) got.add('riskDay');
  }
  return got;
}
