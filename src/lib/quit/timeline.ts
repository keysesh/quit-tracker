// The quit timeline in phases, plus a personal cut-down schedule for the taper method.
// Phase timings follow milestones.ts / withdrawal.ts (NHS, Smokefree.gov, Cosgrove 2009).

const DAY = 86400000;
const WEEK = 7 * DAY;

export interface QuitPhase {
  id: string;
  label: string;
  /** Days since the last use when the phase starts / ends (end exclusive). */
  fromDay: number;
  toDay: number;
  focus: string;
}

export const PHASES: QuitPhase[] = [
  { id: 'first72', label: 'First 72 hours', fromDay: 0, toDay: 3,
    focus: 'Nicotine is leaving your body and withdrawal builds to its peak around day 3. Each craving passes in minutes.' },
  { id: 'week1', label: 'Rest of week 1', fromDay: 3, toDay: 7,
    focus: 'The riskiest stretch for slips. Avoid your biggest triggers where you can and use your best tactics.' },
  { id: 'weeks2to4', label: 'Weeks 2–4', fromDay: 7, toDay: 28,
    focus: 'Cravings get shorter and mostly come from cues like coffee, meals and stress. Reaching 28 days makes staying quit far more likely.' },
  { id: 'weeks5to12', label: 'Weeks 5–12', fromDay: 28, toDay: 84,
    focus: 'Your brain’s nicotine receptors are resetting. Cravings are rarer but can spike hard at alcohol, stress or social moments.' },
  { id: 'year1', label: 'Months 3–12', fromDay: 84, toDay: 365,
    focus: 'Watch for “just one” moments. Plan ahead for parties, trips and bad days.' },
  { id: 'beyond', label: 'Beyond a year', fromDay: 365, toDay: Infinity,
    focus: 'You’re a non-user now. Your health gains keep growing every year.' },
];

export function phaseAt(daysClean: number): QuitPhase {
  return PHASES.find(p => daysClean >= p.fromDay && daysClean < p.toDay) ?? PHASES[PHASES.length - 1];
}

export interface TaperWeek {
  index: number;
  start: number; // ms
  end: number;   // ms, exclusive
  /** Most units per day this week. */
  perDay: number;
}

/** Even weekly steps from the baseline down to zero on the target date. */
export function taperSchedule(baselinePerDay: number, startIso: string, targetIso: string): TaperWeek[] {
  const start = new Date(startIso).getTime();
  const target = new Date(targetIso).getTime();
  if (!(target > start) || !(baselinePerDay > 0)) return [];
  const n = Math.max(1, Math.ceil((target - start) / WEEK));
  const weeks: TaperWeek[] = [];
  for (let i = 0; i < n; i++) {
    const raw = (baselinePerDay * (n - i)) / (n + 1);
    weeks.push({
      index: i,
      start: start + i * WEEK,
      end: Math.min(target, start + (i + 1) * WEEK),
      perDay: Math.max(0.5, Math.round(raw * 2) / 2),
    });
  }
  return weeks;
}

export function taperWeekAt(weeks: TaperWeek[], ms: number): TaperWeek | null {
  return weeks.find(w => ms >= w.start && ms < w.end) ?? null;
}
