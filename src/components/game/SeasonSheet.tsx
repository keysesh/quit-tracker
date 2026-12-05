'use client';

import { useState } from 'react';
import type { GameState, QuitProfile } from '../../lib/types';
import { type Season, type Week, topTriggers, bestTacticAgainst, lineupSuggestion, peakHour, PTS } from '../../lib/game/scoring';
import { ACHIEVEMENTS } from '../../lib/game/achievements';
import { DEFAULT_TACTICS, LINEUP_SIZE, tacticLabel } from '../../lib/game/tactics';
import { formatHour } from '../../lib/patterns';
import { Sheet, RowGroup, FormGuide } from '../ui';
import Scoreboard from './Scoreboard';

type Tab = 'matchup' | 'lineup' | 'scouting' | 'season';

function timeShort(t: number) {
  return new Date(t).toLocaleString(undefined, { weekday: 'short', hour: 'numeric', minute: '2-digit' });
}

const DAY = 86400000;

function Matchup({ season, top, now }: { season: Season; top: string[]; now: number }) {
  const w = season.current;
  const last = [...season.weeks].reverse().find(x => x.final);
  if (!w) return <p className="text-[14px] text-muted text-center py-8">Your season starts on your quit date. Log cravings as they come and each one you beat will score.</p>;
  const day = Math.min(7, Math.floor((now - w.start) / DAY) + 1);
  return (
    <div>
      <h3 className="font-display text-[20px] font-semibold text-ink mb-4">{w.label}</h3>
      <Scoreboard week={w} day={day} size="lg" />
      {(w.playoff || w.index === 0 || last) && (
        <div className="mt-4 space-y-1 text-[13px] text-muted leading-relaxed">
          {w.index === 0 && <p>Opening week: every craving you beat counts double.</p>}
          {w.playoff && top.length > 0 && <p>Playoffs: you’re up against your top triggers, {top.slice(0, 3).join(', ')}.</p>}
          {last && <p>Last week you {last.result === 'W' ? 'won' : last.result === 'L' ? 'lost' : 'tied'} {last.you}–{last.them}.{last.result === 'L' ? ' That was one week, not the season.' : ''}</p>}
        </div>
      )}

      <h4 className="text-[13px] font-medium text-ink mt-6 mb-2">Box score</h4>
      {w.plays.length === 0 ? (
        <p className="text-[13px] text-muted">No plays yet this week. Every craving you log and beat scores here.</p>
      ) : (
        <RowGroup>
          {w.plays.slice(0, 30).map((p, i) => (
            <div key={i} className="flex items-center gap-3 px-4 py-2.5">
              <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${p.side === 'you' ? 'bg-accent' : 'bg-warn'}`} aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="text-[13px] text-ink truncate">{p.text}{p.tactic && p.kind === 'craving' ? `, with ${tacticLabel(p.tactic).toLowerCase()}` : ''}</p>
                <p className="text-[11px] text-faint">{timeShort(p.t)}</p>
              </div>
              <span className={`font-display text-[15px] font-semibold tabular-nums ${p.side === 'you' ? 'text-accent' : 'text-warn'}`}>
                <span className="sr-only">{p.side === 'you' ? 'You' : 'The Cravings'} </span>+{p.points}
              </span>
            </div>
          ))}
        </RowGroup>
      )}
      <details className="mt-5 text-[13px] text-muted">
        <summary className="cursor-pointer text-ink font-medium">How points work</summary>
        <ul className="mt-2 space-y-1.5 leading-relaxed list-disc pl-4">
          <li>Beat a craving: {PTS.cravingPerTier} to {PTS.cravingPerTier * 3} points by strength, double in week 1. Up to {PTS.maxCravingsPerDay} a day, at least 10 minutes apart.</li>
          <li>Rode it out with the game: +{PTS.rideItOut}. Used a starter: +{PTS.starter}.</li>
          <li>Each clean 24 hours: +{PTS.cleanDay}. Daily check-in: +{PTS.checkin}. Health milestones: 10 to 25.</li>
          <li>Each craving gives The Cravings {PTS.shot}. A slip gives them {PTS.slipPerUnit} per {`unit`}, up to {PTS.slipCap}.</li>
          <li>Logging what led to a slip: +{PTS.film}. Clean for 24 hours after it: +{PTS.comeback}.</li>
          <li>Points are counted from your logs each time, so they can’t drift or be lost.</li>
        </ul>
      </details>
    </div>
  );
}

function Lineup({ season, game, pool, onChange, now }: { season: Season; game: GameState; pool: string[]; onChange: (g: GameState) => void; now: number }) {
  const starters = game.lineup;
  const bench = pool.filter(id => !starters.includes(id));
  const tip = lineupSuggestion(season, starters, pool, now);
  const row = (id: string, starter: boolean) => {
    const s = season.tacticStats[id];
    const vs = s ? Object.entries(s.vs).filter(([k]) => k !== 'Unknown').sort((a, b) => b[1] - a[1])[0] : undefined;
    const full = !starter && starters.length >= LINEUP_SIZE;
    return (
      <div key={id} className="flex items-center gap-3 px-4 py-3">
        <div className="min-w-0 flex-1">
          <p className="text-[14px] text-ink font-medium">{tacticLabel(id)}</p>
          <p className="text-[12px] text-muted">{vs ? `Best against ${vs[0].toLowerCase()}` : s ? 'No trigger tagged yet' : 'Hasn’t played yet'}</p>
        </div>
        <span className="font-display text-[18px] font-semibold tabular-nums text-ink w-8 text-right" aria-label={`${s?.wins ?? 0} wins`}>{s?.wins ?? 0}</span>
        <button type="button" disabled={full}
          onClick={() => onChange({ ...game, lineup: starter ? starters.filter(x => x !== id) : [...starters, id] })}
          className="text-[12px] w-16 py-1.5 rounded-lg bg-surface-2 border border-line text-ink disabled:opacity-40">
          {starter ? 'Bench' : 'Start'}
        </button>
      </div>
    );
  };
  return (
    <div>
      <p className="text-[13px] text-muted mb-4 leading-relaxed">When you log a craving, tag what got you through it. That tactic gets the win, and starters earn a bonus point.</p>
      {tip && (
        <button type="button" onClick={() => onChange({ ...game, lineup: starters.map(x => x === tip.sit ? tip.start : x) })}
          className="w-full text-left bg-accent/10 border border-accent/30 rounded-xl p-3.5 mb-5 text-[13px] text-ink leading-relaxed">
          {tacticLabel(tip.start)} has more wins than {tacticLabel(tip.sit).toLowerCase()} over the last 2 weeks.
          <span className="block text-accent font-medium mt-1">Swap them</span>
        </button>
      )}
      <div className="flex items-baseline justify-between mb-2">
        <h4 className="text-[13px] font-medium text-ink">Starters, {starters.length} of {LINEUP_SIZE}</h4>
        <span className="text-[12px] text-muted pr-[5.25rem]">Wins</span>
      </div>
      {starters.length ? <RowGroup>{starters.map(id => row(id, true))}</RowGroup> : <p className="text-[13px] text-muted">Start up to {LINEUP_SIZE} tactics from your bench.</p>}
      <h4 className="text-[13px] font-medium text-ink mt-6 mb-2">Bench</h4>
      {bench.length ? <RowGroup>{bench.map(id => row(id, false))}</RowGroup> : <p className="text-[13px] text-muted">Add more tactics in your quit plan.</p>}
      {starters.length >= LINEUP_SIZE && bench.length > 0 && <p className="text-[12px] text-faint mt-2">Your lineup is full. Bench someone to start another tactic.</p>}
    </div>
  );
}

function Scouting({ season, top }: { season: Season; top: string[] }) {
  if (top.length === 0) return <p className="text-[14px] text-muted text-center py-8">Tag what set off your cravings and slips, and you’ll get a scouting report on each trigger here.</p>;
  return (
    <div>
      <p className="text-[13px] text-muted mb-4 leading-relaxed">Their roster is your triggers, ranked by how much trouble each one causes. Slips count three times a craving.</p>
      <RowGroup>
        {top.map((name, i) => {
          const s = season.triggerStats[name];
          const best = bestTacticAgainst(season, name);
          const ph = s ? peakHour(s.hours) : null;
          return (
            <div key={name} className="flex gap-3 px-4 py-3.5">
              <span className="font-display text-[15px] font-semibold text-warn tabular-nums w-5">{i + 1}</span>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-[14px] font-medium text-ink">{name}</p>
                  <p className="text-[12px] text-muted tabular-nums whitespace-nowrap">
                    {s ? `${s.shots} craving${s.shots === 1 ? '' : 's'}, ${s.slips} slip${s.slips === 1 ? '' : 's'}` : 'From your last try'}
                  </p>
                </div>
                <p className="text-[12px] text-muted mt-0.5 leading-relaxed">
                  {ph !== null ? `Hits most around ${formatHour(ph)}. ` : ''}
                  {best ? `${tacticLabel(best)} beats it most often.` : 'Nothing has beaten it yet. Tag a tactic next time.'}
                </p>
              </div>
            </div>
          );
        })}
      </RowGroup>
    </div>
  );
}

function SeasonTab({ season, unlocked, onRecap }: { season: Season; unlocked: Set<string>; onRecap: (() => void) | null }) {
  const regular = season.weeks.filter(w => !w.camp);
  const camp = season.weeks.filter(w => w.camp);
  const form = regular.filter(w => w.result).map(w => w.result!);
  const earned = ACHIEVEMENTS.filter(a => unlocked.has(a.id));
  const toEarn = ACHIEVEMENTS.filter(a => !unlocked.has(a.id));
  const row = (w: Week) => (
    <div key={w.index} className="flex items-center justify-between px-4 py-2.5 text-[13px]">
      <span className="text-ink">{w.label}{w.season > 1 ? `, season ${w.season}` : ''}</span>
      <span className="flex items-center gap-2.5 tabular-nums">
        <span className="text-muted">{w.you}–{w.them}</span>
        <span className={`w-5 text-center font-semibold ${w.result === 'W' ? 'text-accent' : w.result === 'L' ? 'text-warn' : 'text-faint'}`}>{w.result ?? '…'}</span>
      </span>
    </div>
  );
  return (
    <div>
      <div className="flex items-end justify-between">
        <div>
          <p className="text-[13px] text-muted">Record</p>
          <p className="font-display text-[40px] font-bold leading-none tabular-nums text-ink">{season.record.w}–{season.record.l}</p>
        </div>
        <div className="text-right">
          <p className="text-[13px] text-muted">Lifetime points</p>
          <p className="font-display text-[28px] font-bold leading-none tabular-nums text-ink">{season.totalYou.toLocaleString()}</p>
        </div>
      </div>
      {form.length > 0 && <div className="mt-3"><FormGuide results={form.slice(-12)} /></div>}
      {onRecap && <button type="button" onClick={onRecap} className="btn-primary w-full py-3 rounded-xl font-semibold text-sm mt-5">Share my season recap</button>}

      <h4 className="text-[13px] font-medium text-ink mt-6 mb-2">Trophies, {earned.length} of {ACHIEVEMENTS.length}</h4>
      <RowGroup>
        {[...earned, ...toEarn].map(a => {
          const got = unlocked.has(a.id);
          return (
            <div key={a.id} className="flex items-center gap-3 px-4 py-2.5">
              <span className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 ${got ? 'bg-accent text-white' : 'border border-dashed border-line'}`} aria-hidden>
                {got && <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 13l4 4L19 7" /></svg>}
              </span>
              <div className="min-w-0">
                <p className={`text-[13px] font-medium ${got ? 'text-ink' : 'text-muted'}`}>{a.title}</p>
                <p className="text-[12px] text-muted leading-snug">{a.how}</p>
              </div>
            </div>
          );
        })}
      </RowGroup>

      <h4 className="text-[13px] font-medium text-ink mt-6 mb-2">Schedule</h4>
      <RowGroup>
        {[...regular].reverse().map(row)}
        {[...camp].reverse().map(row)}
      </RowGroup>
    </div>
  );
}

export default function SeasonSheet({ open, onClose, profile, season, unlocked, now, onGame }: {
  open: boolean; onClose: () => void; profile: QuitProfile; season: Season; unlocked: Set<string>; now: Date;
  onGame: (g: GameState) => void;
}) {
  const [tab, setTab] = useState<Tab>('matchup');
  const game = profile.game;
  if (!game) return null;
  const top = topTriggers(season, profile.plan?.lastAttemptTriggers ?? []);
  const pool = [...new Set([...(profile.plan?.tactics?.length ? profile.plan.tactics : DEFAULT_TACTICS), ...game.lineup, ...Object.keys(season.tacticStats)])];
  const finished = season.weeks.some(w => w.championship && w.final);

  const recap = finished ? async () => {
    const days = Math.floor((now.getTime() - season.quitMs) / 86400000);
    const text = `My quit season: ${days} days, record ${season.record.w}-${season.record.l}, ${season.totalYou.toLocaleString()} points, `
      + `${season.cravingsSinceQuit} cravings beaten. Tracked with Clear.`;
    try {
      if (navigator.share) await navigator.share({ text });
      else await navigator.clipboard.writeText(text);
    } catch { /* cancelled */ }
  } : null;

  const close = () => {
    const seen = [...new Set([...game.seenAchievements, ...unlocked])];
    if (seen.length !== game.seenAchievements.length) onGame({ ...game, seenAchievements: seen });
    onClose();
  };

  const tabs: [Tab, string][] = [['matchup', 'Matchup'], ['lineup', 'Lineup'], ['scouting', 'Scouting'], ['season', 'Season']];
  return (
    <Sheet open={open} onClose={close}>
      <div className="flex bg-surface-2 rounded-xl p-1 mb-5">
        {tabs.map(([id, label]) => (
          <button key={id} type="button" onClick={() => setTab(id)}
            className={`flex-1 py-2 rounded-lg text-[12px] font-medium transition-all ${tab === id ? 'bg-surface text-ink shadow-sm' : 'text-muted'}`}>{label}</button>
        ))}
      </div>
      {tab === 'matchup' && <Matchup season={season} top={top} now={now.getTime()} />}
      {tab === 'lineup' && <Lineup season={season} game={game} pool={pool} onChange={onGame} now={now.getTime()} />}
      {tab === 'scouting' && <Scouting season={season} top={top} />}
      {tab === 'season' && <SeasonTab season={season} unlocked={unlocked} onRecap={recap} />}
      <div className="flex gap-2 mt-6">
        <button type="button" onClick={close} className="flex-1 py-3 rounded-xl bg-surface-2 border border-line text-muted text-sm">Close</button>
        <button type="button" onClick={() => { onGame({ ...game, enabled: false }); onClose(); }} className="px-4 py-3 rounded-xl text-muted text-[12px]">Turn off Season mode</button>
      </div>
    </Sheet>
  );
}
