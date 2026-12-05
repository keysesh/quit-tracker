export interface Milestone {
  minutes: number;
  label: string;
  title: string;
  description: string;
  category: "cardiovascular" | "respiratory" | "neurological" | "cancer" | "metabolic";
  source: string;
  /** Only applies to smoked tobacco (carbon monoxide, lungs, smoking-disease risk). */
  smokeOnly?: boolean;
}

export interface Craving {
  id: string;
  timestamp: string;
  intensity: number;
  /** What set it off (see TRIGGERS). Optional — older entries won't have it. */
  triggers?: string[];
  /** How it felt in the body/mind (see CRAVING_FEELINGS). */
  feelings?: string[];
  /** Free-text note. */
  note?: string;
  /** True if the user rode it out with the distraction game instead of just logging. */
  distracted?: boolean;
  /** Tactic id that got them through it (see game/tactics.ts). */
  tactic?: string;
}

export interface Relapse {
  id: string;
  timestamp: string;
  /** How many bowls this slip was. */
  amount?: number;
  /** What set it off (see TRIGGERS). */
  triggers?: string[];
  /** How they felt right before (see FEELINGS_BEFORE). */
  feelingsBefore?: string[];
  /** How they feel now, after (see FEELINGS_AFTER). */
  feelingsAfter?: string[];
  /** Free-text note. */
  note?: string;
}

/** A body/mind withdrawal symptom the user said they were feeling (see withdrawal.ts). */
export interface SymptomLog {
  id: string;
  timestamp: string;
  symptomId: string;
  /** 1 = mild, 2 = noticeable, 3 = rough. */
  severity: number;
}

import type { Product } from './products';

export interface QuitProfile {
  /** When the journey started (first quit). The live timer counts from the last slip after this. */
  quitDate: string;
  /** What they used. Field names below say "bowls"/"pouch" for storage compatibility; they mean units/containers. */
  product: Product;
  bowlsPerDay: number;
  costPerPouch: number;
  bowlsPerPouch: number;
  /** Minutes one unit took out of the day (feeds "time back"). */
  minutesPerUnit: number;
  cravings: Craving[];
  relapses: Relapse[];
  symptoms: SymptomLog[];
  /** ISO time of the last exported backup. */
  lastBackup?: string;
  /** How they are quitting and why (optional; see quit/). */
  plan?: QuitPlan;
  /** Season mode choices. Points are never stored: they are computed from the logs. */
  game?: GameState;
}

export type QuitMethod = 'cold' | 'taper' | 'nrt-patch' | 'nrt-fast' | 'rx' | 'switch-vape' | 'support' | 'unsure';
export type FirstUse = '5' | '30' | '60' | '60+';
export type PastAttempts = '0' | '1-2' | '3-5' | '6+';

export interface QuitPlan {
  methods: QuitMethod[];
  /** Taper only: when the taper started (ISO) and the day use reaches zero (ISO). */
  taperStart?: string;
  taperTargetDate?: string;
  firstUseAfterWaking?: FirstUse;
  pastAttempts?: PastAttempts;
  lastAttemptTriggers?: string[];
  reasons?: string[];
  /** Tactic ids (TACTICS ids or "custom:<label>"). */
  tactics: string[];
  supportName?: string;
  riskDays?: { date: string; label: string }[];
}

export interface GameState {
  enabled: boolean;
  /** Up to 5 tactic ids; the rest of plan.tactics sit on the bench. */
  lineup: string[];
  /** Achievement ids already shown, so each unlock is announced once. */
  seenAchievements: string[];
}

// ── Granular capture vocabularies ──────────────────────────────
// Kept short and recognizable so a chip picker stays fast to tap.

export const TRIGGERS = [
  "Stress",
  "After eating",
  "Coffee",
  "Alcohol",
  "Others smoking",
  "Boredom",
  "Driving",
  "On my phone",
  "Work",
  "Just woke up",
  "Anxiety",
  "Habit",
] as const;

export const CRAVING_FEELINGS = [
  "Restless",
  "Anxious",
  "Irritable",
  "Tense",
  "Foggy",
  "Antsy",
  "Low",
  "Wired",
] as const;

export const FEELINGS_BEFORE = [
  "Stressed",
  "Anxious",
  "Bored",
  "Restless",
  "Angry",
  "Sad",
  "Tired",
  "Celebrating",
  "Lonely",
  "Overwhelmed",
] as const;

export const FEELINGS_AFTER = [
  "Guilt",
  "Relief",
  "Disappointed",
  "Frustrated",
  "Calmer",
  "Numb",
  "Determined",
  "Ashamed",
] as const;
