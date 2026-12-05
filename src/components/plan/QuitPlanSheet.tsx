'use client';

import { useState } from 'react';
import type { FirstUse, PastAttempts, QuitMethod, QuitPlan, QuitProfile } from '../../lib/types';
import { TRIGGERS } from '../../lib/types';
import { METHODS, REASONS } from '../../lib/quit/methods';
import { FIRST_USE_LABEL } from '../../lib/quit/dependence';
import { TACTICS, customTacticId, tacticLabel, DEFAULT_TACTICS, LINEUP_SIZE } from '../../lib/game/tactics';
import { Chip, Label, Sheet, inputClass } from '../ui';

const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter(x => x !== v) : [...list, v]);

function localDate(iso?: string) {
  if (!iso) return '';
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function Form({ profile, onSave, onClose }: { profile: QuitProfile; onSave: (p: QuitProfile) => void; onClose: () => void }) {
  const p = profile.plan;
  const [methods, setMethods] = useState<QuitMethod[]>(p?.methods ?? []);
  const [zeroDay, setZeroDay] = useState(localDate(p?.taperTargetDate));
  const [moveQuit, setMoveQuit] = useState(true);
  const [firstUse, setFirstUse] = useState<FirstUse | undefined>(p?.firstUseAfterWaking);
  const [attempts, setAttempts] = useState<PastAttempts | undefined>(p?.pastAttempts);
  const [lastTriggers, setLastTriggers] = useState<string[]>(p?.lastAttemptTriggers ?? []);
  const [reasons, setReasons] = useState<string[]>(p?.reasons ?? []);
  const [reasonText, setReasonText] = useState('');
  const [tactics, setTactics] = useState<string[]>(p?.tactics ?? DEFAULT_TACTICS);
  const [customTactic, setCustomTactic] = useState('');
  const [supportName, setSupportName] = useState(p?.supportName ?? '');
  const [riskDays, setRiskDays] = useState(p?.riskDays ?? []);
  const [riskDate, setRiskDate] = useState('');
  const [riskLabel, setRiskLabel] = useState('');

  const taper = methods.includes('taper');
  const today = localDate(new Date().toISOString());
  const zeroInFuture = !!zeroDay && zeroDay > today;
  const customReasons = reasons.filter(r => !(REASONS as readonly string[]).includes(r));
  const customTactics = tactics.filter(t => t.startsWith('custom:'));

  const save = () => {
    const plan: QuitPlan = {
      methods,
      tactics,
      firstUseAfterWaking: firstUse,
      pastAttempts: attempts,
      lastAttemptTriggers: lastTriggers.length ? lastTriggers : undefined,
      reasons: reasons.length ? reasons : undefined,
      supportName: supportName.trim() || undefined,
      riskDays: riskDays.length ? riskDays : undefined,
    };
    let quitDate = profile.quitDate;
    if (taper && zeroDay) {
      plan.taperStart = p?.taperStart ?? new Date().toISOString();
      plan.taperTargetDate = new Date(zeroDay + 'T00:00:00').toISOString();
      if (zeroInFuture && moveQuit) quitDate = plan.taperTargetDate;
    }
    const game = profile.game
      ? { ...profile.game, lineup: profile.game.lineup.filter(id => tactics.includes(id)) }
      : undefined;
    if (game && game.lineup.length === 0) game.lineup = tactics.slice(0, LINEUP_SIZE);
    onSave({ ...profile, quitDate, plan, game });
    onClose();
  };

  const seg = <T extends string>(opts: [T, string][], value: T | undefined, set: (v: T) => void) => (
    <div className="grid grid-cols-4 gap-1.5">
      {opts.map(([v, l]) => (
        <button key={v} type="button" onClick={() => set(v)}
          className={`py-2 rounded-lg text-[12px] border transition-colors ${value === v ? 'bg-accent/12 border-accent/50 text-accent font-medium' : 'bg-surface-2 border-line text-muted'}`}>{l}</button>
      ))}
    </div>
  );

  return (
    <div className="space-y-6">
      <p className="text-[13px] text-muted text-center -mt-2">About a minute. Skip anything. It shapes your timeline, tips and Season mode.</p>

      <div>
        <Label>How are you quitting? (pick any)</Label>
        <div className="flex flex-wrap gap-2">
          {METHODS.map(m => <Chip key={m.id} active={methods.includes(m.id)} onClick={() => setMethods(toggle(methods, m.id))}>{m.label}</Chip>)}
        </div>
        {taper && (
          <div className="mt-3 bg-surface border border-line rounded-xl p-3.5 space-y-2">
            <p className="text-[12px] text-muted">Your zero day: the day you stop completely.</p>
            <input type="date" value={zeroDay} min={today} onChange={e => setZeroDay(e.target.value)} className={inputClass} />
            {zeroInFuture && (
              <label className="flex items-center gap-2 text-[12px] text-muted">
                <input type="checkbox" checked={moveQuit} onChange={e => setMoveQuit(e.target.checked)} />
                Make it my quit date (the clean timer starts then; until then, log what you use under “I slipped”)
              </label>
            )}
          </div>
        )}
      </div>

      <div>
        <Label>After waking, how soon do you usually use?</Label>
        {seg<FirstUse>([['5', '≤5 min'], ['30', '6–30'], ['60', '31–60'], ['60+', '60+ min']], firstUse, setFirstUse)}
        {firstUse && <p className="text-[11px] text-faint mt-1.5">{FIRST_USE_LABEL[firstUse]}</p>}
      </div>

      <div>
        <Label>Times you’ve tried to quit before</Label>
        {seg<PastAttempts>([['0', 'None'], ['1-2', '1–2'], ['3-5', '3–5'], ['6+', '6+']], attempts, setAttempts)}
      </div>

      {attempts && attempts !== '0' && (
        <div>
          <Label>What ended the last try?</Label>
          <div className="flex flex-wrap gap-2">
            {TRIGGERS.map(t => <Chip key={t} active={lastTriggers.includes(t)} onClick={() => setLastTriggers(toggle(lastTriggers, t))}>{t}</Chip>)}
          </div>
        </div>
      )}

      <div>
        <Label>Why you’re quitting</Label>
        <div className="flex flex-wrap gap-2">
          {REASONS.map(r => <Chip key={r} active={reasons.includes(r)} onClick={() => setReasons(toggle(reasons, r))}>{r}</Chip>)}
          {customReasons.map(r => <Chip key={r} active onClick={() => setReasons(toggle(reasons, r))}>{r}</Chip>)}
        </div>
        <div className="flex gap-2 mt-2">
          <input value={reasonText} onChange={e => setReasonText(e.target.value)} placeholder="Your own reason" maxLength={60} className={inputClass} />
          <button type="button" disabled={!reasonText.trim()} onClick={() => { setReasons([...reasons, reasonText.trim()]); setReasonText(''); }}
            className="px-4 rounded-xl bg-surface-2 border border-line text-sm text-ink disabled:opacity-40">Add</button>
        </div>
      </div>

      <div>
        <Label>What helps you get through a craving</Label>
        <div className="flex flex-wrap gap-2">
          {TACTICS.map(t => <Chip key={t.id} active={tactics.includes(t.id)} onClick={() => setTactics(toggle(tactics, t.id))}>{t.label}</Chip>)}
          {customTactics.map(id => <Chip key={id} active onClick={() => setTactics(toggle(tactics, id))}>{tacticLabel(id)}</Chip>)}
        </div>
        <div className="flex gap-2 mt-2">
          <input value={customTactic} onChange={e => setCustomTactic(e.target.value)} placeholder="Your own tactic" maxLength={30} className={inputClass} />
          <button type="button" disabled={!customTactic.trim()} onClick={() => { const id = customTacticId(customTactic); if (!tactics.includes(id)) setTactics([...tactics, id]); setCustomTactic(''); }}
            className="px-4 rounded-xl bg-surface-2 border border-line text-sm text-ink disabled:opacity-40">Add</button>
        </div>
      </div>

      <div>
        <Label>Someone you can text when it’s hard (optional)</Label>
        <input value={supportName} onChange={e => setSupportName(e.target.value)} placeholder="First name" maxLength={30} className={inputClass} />
        <p className="text-[11px] text-faint mt-1.5">Stays on this device only.</p>
      </div>

      <div>
        <Label>High-risk days coming up</Label>
        {riskDays.map(d => (
          <div key={d.date + d.label} className="flex items-center justify-between bg-surface border border-line rounded-xl px-3.5 py-2.5 mb-2 text-[13px]">
            <span className="text-ink">{d.label} <span className="text-faint">· {new Date(d.date + 'T00:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span></span>
            <button type="button" onClick={() => setRiskDays(riskDays.filter(x => x !== d))} className="text-faint text-[12px]">Remove</button>
          </div>
        ))}
        <div className="grid grid-cols-[1fr_1fr_auto] gap-2">
          <input type="date" value={riskDate} min={today} onChange={e => setRiskDate(e.target.value)} className={inputClass} />
          <input value={riskLabel} onChange={e => setRiskLabel(e.target.value)} placeholder="Party, trip…" maxLength={30} className={inputClass} />
          <button type="button" disabled={!riskDate || !riskLabel.trim()} onClick={() => { setRiskDays([...riskDays, { date: riskDate, label: riskLabel.trim() }]); setRiskDate(''); setRiskLabel(''); }}
            className="px-4 rounded-xl bg-surface-2 border border-line text-sm text-ink disabled:opacity-40">Add</button>
        </div>
      </div>

      <div className="flex gap-2">
        <button type="button" onClick={onClose} className="px-5 py-3.5 rounded-xl bg-surface-2 border border-line text-muted text-sm">Cancel</button>
        <button type="button" onClick={save} className="btn-primary flex-1 py-3.5 rounded-xl font-semibold text-sm active:scale-[0.98] transition-transform">Save my plan</button>
      </div>
    </div>
  );
}

export default function QuitPlanSheet({ open, onClose, profile, onSave }: {
  open: boolean; onClose: () => void; profile: QuitProfile; onSave: (p: QuitProfile) => void;
}) {
  return (
    <Sheet open={open} onClose={onClose} title="My quit plan">
      <Form profile={profile} onSave={onSave} onClose={onClose} />
    </Sheet>
  );
}
