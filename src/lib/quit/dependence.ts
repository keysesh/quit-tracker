// Heaviness of Smoking Index (Heatherton et al. 1989): time to first use after waking
// plus amount per day, each scored 0–3. 0–1 low, 2–4 moderate, 5–6 high.
// Built for cigarettes; for other products it is a rough guide only.

import type { FirstUse } from '../types';

export type DependenceLevel = 'low' | 'moderate' | 'high';

export function hsi(firstUse: FirstUse, perDay: number): { score: number; level: DependenceLevel } {
  const t = firstUse === '5' ? 3 : firstUse === '30' ? 2 : firstUse === '60' ? 1 : 0;
  const d = perDay <= 10 ? 0 : perDay <= 20 ? 1 : perDay <= 30 ? 2 : 3;
  const score = t + d;
  return { score, level: score <= 1 ? 'low' : score <= 4 ? 'moderate' : 'high' };
}

export const DEPENDENCE_TEXT: Record<DependenceLevel, string> = {
  low: 'Low dependence. Withdrawal is usually mild; cues and habits are the main fight.',
  moderate: 'Moderate dependence. Expect real withdrawal in week 1. Nicotine replacement or a prescription can make it much easier.',
  high: 'High dependence. Your body leans on nicotine hard. A patch plus a fast form, or a prescription, is strongly worth it.',
};

export const FIRST_USE_LABEL: Record<FirstUse, string> = {
  '5': 'Within 5 min',
  '30': '6–30 min',
  '60': '31–60 min',
  '60+': 'After an hour',
};
