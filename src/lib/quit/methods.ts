// Ways to quit and what the evidence says, in plain words. Information only:
// the app never doses or prescribes; medicines are "talk to a doctor or pharmacist".
// Sources: Cochrane reviews (Hartmann-Boyce 2018 NRT; Lindson et al. 2023 medicines
// network meta-analysis; Lindson et al. 2019 reduce-to-quit; Hartmann-Boyce et al. 2024
// e-cigarettes; Notley et al. 2019 incentives; Matkin et al. 2019 quitlines),
// Lindson-Hawley et al. 2016 Ann Intern Med (abrupt vs gradual).

import type { QuitMethod } from '../types';

export interface MethodInfo {
  id: QuitMethod;
  label: string;
  what: string;
  evidence: string;
  source: string;
  /** Show "talk to a doctor or pharmacist" under it. */
  medical?: boolean;
}

export const METHODS: MethodInfo[] = [
  {
    id: 'cold', label: 'Cold turkey',
    what: 'Stop completely on your quit day.',
    evidence: 'In a large trial, stopping on a set day worked a bit better than cutting down first.',
    source: 'Lindson-Hawley et al. 2016',
  },
  {
    id: 'taper', label: 'Cut down, then quit',
    what: 'Lower how much you use each week until you reach zero on a set date.',
    evidence: 'A good option if you won’t stop all at once. Having a firm zero date is what makes it work.',
    source: 'Cochrane, Lindson et al. 2019',
  },
  {
    id: 'nrt-patch', label: 'Nicotine patch',
    what: 'A steady dose of nicotine through the day, without smoke.',
    evidence: 'Raises the chance of quitting by about half. Works best together with a fast form.',
    source: 'Cochrane, Hartmann-Boyce et al. 2018',
    medical: true,
  },
  {
    id: 'nrt-fast', label: 'Gum, lozenge or spray',
    what: 'Fast nicotine for sudden cravings.',
    evidence: 'A patch plus a fast form works better than either one alone.',
    source: 'Cochrane, Lindson et al. 2023',
    medical: true,
  },
  {
    id: 'rx', label: 'Prescription medicine',
    what: 'Varenicline, cytisine or bupropion, from a doctor.',
    evidence: 'Varenicline is among the most effective single options; cytisine works and is cheap; bupropion helps too.',
    source: 'Cochrane, Lindson et al. 2023',
    medical: true,
  },
  {
    id: 'switch-vape', label: 'Switch to a vape first',
    what: 'Replace smoking with a nicotine vape, then cut the vape down.',
    evidence: 'Helps people stop smoking. The vape then becomes the next thing to quit.',
    source: 'Cochrane, Hartmann-Boyce et al. 2024',
  },
  {
    id: 'support', label: 'Quitline, texts or a coach',
    what: 'Free help by phone, text or in person.',
    evidence: 'Adds to any method. Support plus medicine is the strongest combination.',
    source: 'Cochrane, Matkin et al. 2019',
  },
  {
    id: 'unsure', label: 'Not sure yet',
    what: 'That’s fine. You can change this any time.',
    evidence: 'Whatever you pick, setting a quit date and getting support both help.',
    source: 'NHS / Smokefree.gov',
  },
];

export const METHOD_BY_ID = Object.fromEntries(METHODS.map(m => [m.id, m])) as Record<QuitMethod, MethodInfo>;

/** Why the season has stakes at all: rewards for staying quit are an evidence-based method. */
export const REWARDS_NOTE =
  'Earning rewards for staying quit raises long-term quit rates (Cochrane, Notley et al. 2019). Season mode is built on that idea, with points instead of money.';

export const REASONS = [
  'Health', 'Money', 'Family', 'Kids', 'Taste and smell', 'Breathing', 'Fitness', 'Freedom', 'Looks', 'Partner',
] as const;
