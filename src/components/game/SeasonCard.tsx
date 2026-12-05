'use client';

import type { GameState, QuitProfile } from '../../lib/types';
import type { Season } from '../../lib/game/scoring';
import { ACHIEVEMENTS } from '../../lib/game/achievements';
import { DEFAULT_TACTICS, LINEUP_SIZE } from '../../lib/game/tactics';
import { peakCravingHour, formatHour } from '../../lib/patterns';
import { FormGuide } from '../ui';
import Scoreboard from './Scoreboard';

const DAY = 86400000;

export function newGameState(profile: QuitProfile, alreadyUnlocked: Set<string>): GameState {
  return {
    enabled: true,
    lineup: (profile.plan?.tactics?.length ? profile.plan.tactics : DEFAULT_TACTICS).slice(0, LINEUP_SIZE),
    // Don't announce everything already earned at once; they still show in the trophy case.
    seenAchievements: [...alreadyUnlocked],
  };
}

export default function SeasonCard({ profile, season, unlocked, now, onOpen, onEnable, onSupport }: {
  profile: QuitProfile; season: Season; unlocked: Set<string>; now: Date;
  onOpen: () => void; onEnable: () => void; onSupport: () => void;
}) {
  const game = profile.game;
  if (!game?.enabled) {
    return (
      <div className="bg-surface border border-line rounded-2xl p-5">
        <h3 className="font-display text-[17px] font-semibold text-ink">Play your quit as a season</h3>
        <p className="text-[13px] text-muted mt-1.5 leading-relaxed">
          Your coping tactics are your lineup. Your triggers are the other team. Every craving you beat scores,
          and a slip can cost you a week but never the season.
        </p>
        <button type="button" onClick={onEnable} className="btn-primary w-full mt-4 py-3 rounded-xl font-semibold text-sm">Start my season</button>
      </div>
    );
  }

  const w = season.current;
  const fresh = ACHIEVEMENTS.filter(a => unlocked.has(a.id) && !game.seenAchievements.includes(a.id));
  const peak = peakCravingHour(profile.cravings);
  const lowMood = profile.symptoms.some(s => s.symptomId === 'low' && s.severity >= 3 && now.getTime() - new Date(s.timestamp).getTime() < DAY);
  const day = w ? Math.min(7, Math.floor((now.getTime() - w.start) / DAY) + 1) : 0;
  const form = season.weeks.filter(x => !x.camp && x.result).slice(-5).map(x => x.result!);
  const { w: wins, l } = season.record;

  return (
    <div className="bg-surface border border-line rounded-2xl p-5">
      {lowMood && (
        <button type="button" onClick={onSupport} className="w-full text-left bg-warn/10 border border-warn/30 rounded-xl p-3 mb-4 text-[13px] text-ink">
          You logged a rough day. The game can wait. Tap for free support.
        </button>
      )}
      <button type="button" onClick={onOpen} className="w-full text-left focus-visible:outline-2 focus-visible:outline-accent rounded-xl">
        <div className="flex items-center justify-between mb-4">
          <p className="font-display text-[15px] font-semibold text-ink">
            {w ? w.label : 'Preseason'}{w && !w.camp && w.season > 1 ? `, season ${w.season}` : ''}
          </p>
          {form.length > 0 ? (
            <span className="flex items-center gap-2 text-[12px] text-muted tabular-nums">{wins}–{l} <FormGuide results={form} /></span>
          ) : null}
        </div>
        {w ? <Scoreboard week={w} day={day} /> : <p className="text-[13px] text-muted">Your season starts on your quit date.</p>}
        {(peak !== null || fresh.length > 0) && (
          <div className="mt-4 space-y-1.5">
            {fresh.length > 0 && (
              <p className="text-[13px] text-ink">
                <span className="inline-block px-2 py-0.5 mr-1.5 rounded-md bg-accent text-white text-[11px] font-semibold align-[1px]">New</span>
                {fresh.length === 1 ? `Trophy: ${fresh[0].title}` : `${fresh.length} trophies: ${fresh.map(a => a.title).join(', ')}`}
              </p>
            )}
            {peak !== null && <p className="text-[12px] text-muted">Cravings hit hardest around {formatHour(peak)}. Have a starter ready.</p>}
          </div>
        )}
        <p className="text-[13px] font-medium text-accent mt-4">Open matchup</p>
      </button>
    </div>
  );
}
