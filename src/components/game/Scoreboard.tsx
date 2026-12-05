'use client';

import type { Week } from '../../lib/game/scoring';

// The one loud element of Season mode: a head-to-head scoreboard.
// Teal is always you, amber is always The Cravings.

export default function Scoreboard({ week, day, size = 'md' }: { week: Week; day: number; size?: 'md' | 'lg' }) {
  const total = Math.max(1, week.you + week.them);
  const youPct = week.you === 0 && week.them === 0 ? 50 : (week.you / total) * 100;
  const big = size === 'lg' ? 'text-[56px]' : 'text-[44px]';
  const leading = week.you > week.them ? 'you' : week.them > week.you ? 'them' : null;
  return (
    <div>
      <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-3">
        <div>
          <p className="text-[13px] font-medium text-accent">You</p>
          <p className={`font-display ${big} font-bold leading-none tabular-nums tracking-tight ${leading === 'them' ? 'text-ink/50' : 'text-ink'}`}>{week.you}</p>
        </div>
        <div className="text-center pb-1.5">
          <p className="text-[12px] text-muted whitespace-nowrap">{week.final ? 'Final' : `Day ${day} of 7`}</p>
        </div>
        <div className="text-right">
          <p className="text-[13px] font-medium text-warn">The Cravings</p>
          <p className={`font-display ${big} font-bold leading-none tabular-nums tracking-tight ${leading === 'you' ? 'text-ink/50' : 'text-ink'}`}>{week.them}</p>
        </div>
      </div>
      <div className="relative h-2 rounded-full bg-warn/70 mt-4 overflow-hidden" role="img" aria-label={`You ${week.you}, The Cravings ${week.them}`}>
        <div className="absolute inset-y-0 left-0 bg-accent transition-[width] duration-700 ease-out" style={{ width: `${youPct}%` }} />
        <div className="absolute inset-y-0 left-1/2 w-px bg-canvas/80" />
      </div>
    </div>
  );
}
