'use client';

import { useState } from 'react';
import type { QuitProfile } from '../../lib/types';
import { METHODS, METHOD_BY_ID, REWARDS_NOTE } from '../../lib/quit/methods';
import { hsi, DEPENDENCE_TEXT } from '../../lib/quit/dependence';
import { PHASES, phaseAt, taperSchedule, taperWeekAt } from '../../lib/quit/timeline';
import { PRODUCTS } from '../../lib/products';
import { Sheet, RowGroup } from '../ui';

const DAY = 86400000;

function MethodsGuide({ onSupport, currentPhase }: { onSupport: () => void; currentPhase: string | null }) {
  return (
    <div>
      <p className="text-[13px] text-muted leading-relaxed mb-4">Most people do best combining a method with support. Pick what fits you; you can change it any time.</p>
      <RowGroup>
        {METHODS.filter(m => m.id !== 'unsure').map(m => (
          <div key={m.id} className="px-4 py-3.5">
            <p className="text-[14px] font-medium text-ink">{m.label}</p>
            <p className="text-[13px] text-muted mt-0.5 leading-relaxed">{m.what} {m.evidence}</p>
            <p className="text-[11px] text-faint mt-1">{m.source}{m.medical ? '. Ask a pharmacist or doctor which is right for you.' : ''}</p>
          </div>
        ))}
      </RowGroup>
      <p className="text-[13px] text-muted leading-relaxed mt-4">{REWARDS_NOTE}</p>
      <button type="button" onClick={onSupport} className="text-[13px] font-medium text-accent mt-2">See free quitlines and support</button>

      <h4 className="font-display text-[17px] font-semibold text-ink mt-7 mb-3">What to expect, and when</h4>
      <ol className="relative border-l-2 border-line ml-1.5 space-y-4">
        {PHASES.map(p => {
          const here = p.id === currentPhase;
          return (
            <li key={p.id} className="pl-5 relative">
              <span className={`absolute -left-[7px] top-1 w-3 h-3 rounded-full ${here ? 'bg-accent ring-4 ring-accent/20' : 'bg-canvas-2 border-2 border-line'}`} aria-hidden />
              <p className={`text-[14px] font-medium ${here ? 'text-accent' : 'text-ink'}`}>{p.label}{here ? ' (you are here)' : ''}</p>
              <p className="text-[13px] text-muted leading-relaxed">{p.focus}</p>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** The quit phases as a segmented bar: filled up to now, the current one pulsing softly. */
function PhaseBar({ current }: { current: string }) {
  const idx = PHASES.findIndex(p => p.id === current);
  return (
    <div className="flex gap-1 mt-3" role="img" aria-label={`Phase ${idx + 1} of ${PHASES.length}: ${PHASES[idx]?.label}`}>
      {PHASES.map((p, i) => (
        <span key={p.id} className={`h-1.5 flex-1 rounded-full ${i < idx ? 'bg-accent' : i === idx ? 'bg-accent/50' : 'bg-surface-2'}`} />
      ))}
    </div>
  );
}

export default function QuitPlanCard({ profile, now, streakStart, onEdit, onSupport }: {
  profile: QuitProfile; now: Date; streakStart: number; onEdit: () => void; onSupport: () => void;
}) {
  const [guide, setGuide] = useState(false);
  const plan = profile.plan;
  const product = PRODUCTS[profile.product];
  const nowMs = now.getTime();
  const quitMs = new Date(profile.quitDate).getTime();
  const beforeQuit = nowMs < quitMs;
  const phase = phaseAt(Math.max(0, nowMs - streakStart) / DAY);

  const taper = plan?.methods.includes('taper') && plan.taperStart && plan.taperTargetDate
    ? taperSchedule(profile.bowlsPerDay, plan.taperStart, plan.taperTargetDate) : [];
  const tw = taperWeekAt(taper, nowMs);
  const todayStart = new Date(now); todayStart.setHours(0, 0, 0, 0);
  const usedToday = profile.relapses
    .filter(r => { const t = new Date(r.timestamp).getTime(); return t >= todayStart.getTime() && t <= nowMs; })
    .reduce((n, r) => n + Math.max(1, r.amount ?? 1), 0);
  const dep = plan?.firstUseAfterWaking ? hsi(plan.firstUseAfterWaking, profile.bowlsPerDay) : null;

  const guideSheet = (
    <Sheet open={guide} onClose={() => setGuide(false)} title="Ways to quit">
      <MethodsGuide currentPhase={beforeQuit ? null : phase.id} onSupport={() => { setGuide(false); onSupport(); }} />
    </Sheet>
  );

  if (!plan) {
    return (
      <>
        <div className="bg-surface border border-line rounded-2xl p-5">
          <h3 className="font-display text-[17px] font-semibold text-ink">Make a quit plan</h3>
          <p className="text-[13px] text-muted mt-1.5 leading-relaxed">How you’re quitting, why, and what gets you through a craving. It takes a minute and every question is optional.</p>
          <div className="flex gap-2 mt-4">
            <button type="button" onClick={onEdit} className="btn-primary flex-1 py-3 rounded-xl font-semibold text-sm">Make my plan</button>
            <button type="button" onClick={() => setGuide(true)} className="px-4 py-3 rounded-xl bg-surface-2 border border-line text-sm text-ink">Ways to quit</button>
          </div>
        </div>
        {guideSheet}
      </>
    );
  }

  return (
    <>
      <div className="bg-surface border border-line rounded-2xl p-5">
        <div className="flex items-baseline justify-between">
          <p className="text-[13px] text-muted">Your plan</p>
          <button type="button" onClick={onEdit} className="text-[13px] font-medium text-accent">Edit plan</button>
        </div>

        {beforeQuit && tw ? (
          <div className="mt-1">
            <h3 className="font-display text-[19px] font-semibold text-ink">Cut-down week {tw.index + 1} of {taper.length}</h3>
            <p className="text-[13px] text-muted mt-1 leading-relaxed">
              Up to {tw.perDay} {product.units} a day this week. You’ve logged {usedToday} today.
              Zero day is {new Date(quitMs).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}.
            </p>
            <div className="flex gap-1 mt-3" aria-hidden>
              {taper.map(t => <span key={t.index} className={`h-1.5 flex-1 rounded-full ${t.index < tw.index ? 'bg-accent' : t.index === tw.index ? 'bg-accent/50' : 'bg-surface-2'}`} />)}
            </div>
            <p className="text-[12px] text-faint mt-2 leading-relaxed">Log each one under “I slipped”. Before your quit date it counts toward this week’s limit, not against your timer.</p>
          </div>
        ) : beforeQuit ? (
          <h3 className="font-display text-[19px] font-semibold text-ink mt-1">
            You quit on {new Date(quitMs).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}
          </h3>
        ) : (
          <div className="mt-1">
            <h3 className="font-display text-[19px] font-semibold text-ink">{phase.label}</h3>
            <PhaseBar current={phase.id} />
            <p className="text-[13px] text-muted mt-3 leading-relaxed">{phase.focus}</p>
          </div>
        )}

        <dl className="mt-4 pt-4 border-t border-line space-y-2.5 text-[13px]">
          {plan.methods.length > 0 && (
            <div className="grid grid-cols-[6.5rem_1fr] gap-2">
              <dt className="text-muted">Method</dt>
              <dd className="text-ink">{plan.methods.map(m => METHOD_BY_ID[m]?.label ?? m).join(', ')}</dd>
            </div>
          )}
          {plan.reasons?.length ? (
            <div className="grid grid-cols-[6.5rem_1fr] gap-2">
              <dt className="text-muted">Doing it for</dt>
              <dd className="text-ink">{plan.reasons.join(', ')}</dd>
            </div>
          ) : null}
          {dep && (
            <div className="grid grid-cols-[6.5rem_1fr] gap-2">
              <dt className="text-muted">Dependence</dt>
              <dd className="text-ink leading-relaxed">{DEPENDENCE_TEXT[dep.level]}{product.unit !== 'cigarette' ? ' This is a rough guide for this product.' : ''}</dd>
            </div>
          )}
        </dl>

        {plan.pastAttempts && plan.pastAttempts !== '0' && (
          <p className="text-[12px] text-muted mt-3 leading-relaxed">Most people need several tries before quitting sticks, and each one teaches you your triggers.</p>
        )}

        <button type="button" onClick={() => setGuide(true)} className="text-[13px] font-medium text-accent mt-4">Ways to quit and what to expect</button>
      </div>
      {guideSheet}
    </>
  );
}
