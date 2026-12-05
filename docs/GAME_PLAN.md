# Clear: quit plan + fantasy season. Plan and architecture

Status: phases 0–4 built Dec 5, 2026 on `claude/number-input-fix`. Phase 5 (leagues with friends) not started: it needs accounts and a server.

## 0. What the app already has (the game builds on this, not beside it)

| Already tracked | Where | Game use |
|---|---|---|
| Quit date, product, units/day, cost, minutes per unit | `QuitProfile` | baseline "Past You" opponent, money and time scoring |
| Cravings: intensity, triggers, feelings, note, `distracted` (rode it out with the game) | `Craving` | main scoring event; triggers become the opponent's players |
| Slips: amount, triggers, feelings before/after, note | `Relapse` | the opponent scores; honest logging still earns points |
| Symptom check-ins (severity 1–3) | `SymptomLog` | check-in points; feeds the withdrawal-aware difficulty |
| Recovery milestones (cited) | `lib/milestones.ts` | season calendar: weeks, playoffs, championship |
| Withdrawal timeline per symptom (start/peak/end hours) | `lib/withdrawal.ts` | "hard week" multipliers in weeks 1–2 |
| Peak craving hour | `lib/patterns.ts` | "game time" heads-up, matchup preview |
| Support lines, medicines summary | `SupportSheet.tsx` | the quit plan links to it |
| Local storage only, backup file v1 | `lib/backup.ts` | every new field is optional, so old backups still load |

Missing: **how** the person is quitting (method, medicines, taper target), **why**, their dependence level,
past attempts and their own coping tactics. Those are Part A. The game is Part B and reads them.

---

## Part A: Quit context (build first; the game depends on it)

### A1. Ways to quit: what the evidence says (shown in-app, short, cited)

Verify each citation's wording before shipping, the same way `milestones.ts` was corrected.

| Method | What it is | Evidence (plain words) |
|---|---|---|
| Cold turkey on a set date | Stop completely on day 1 | About as good as or slightly better than tapering (Lindson-Hawley et al. 2016, Ann Intern Med: abrupt beat gradual at 6 months) |
| Taper then quit ("reduce to quit") | Cut down on a schedule to a quit date, usually 2–4 weeks | Works for people who won't stop abruptly (Cochrane, Lindson 2019); having a quit date matters |
| Nicotine replacement: patch, gum, lozenge, spray | Steady nicotine without smoke | Raises quit odds about 50–60%; patch plus a fast form beats either alone (Cochrane) |
| Varenicline | Prescription | Among the most effective single options (Cochrane 2023) |
| Cytisine | Prescription in some countries | Effective, cheap (Cochrane 2023) |
| Bupropion | Prescription | Effective, less than varenicline (Cochrane) |
| Nicotine e-cigarette as a step | Switch from smoking to vaping, then taper | Helps smokers quit smoking (Cochrane 2024); then the vape is the thing to quit |
| Quitline / text program / counseling | 1-800-QUIT-NOW, SmokefreeTXT, This is Quitting | Adds to any method; combining support plus medicine works best |
| Rewards for staying quit | Earned rewards for verified abstinence | Raises quit rates at 6+ months (Cochrane, Notley 2019). **This is the evidence base for the game.** |

Medicines are information plus "talk to a doctor or pharmacist". The app never doses or prescribes.

### A2. Timelines the app should show (from data already in the repo plus the plan)

- **Hours 0–72:** nicotine leaves, withdrawal starts and peaks around day 3 (already in `withdrawal.ts`).
- **Week 1:** highest relapse risk. Most quit attempts that fail do so in the first days to two weeks.
- **Weeks 2–4:** cravings shorter, mostly cue-driven; 28 days is the NHS "5× more likely to stay quit" mark.
- **Weeks 6–12:** receptors normalize; cravings rare but can spike at cues (alcohol, stress, social).
- **Months 3–12:** watch for "just one" situations; the plan's high-risk list matters most here.
- **Taper method only:** a personal schedule, e.g. 10 → 7 → 4 → 2 → 0 per day over 4 weeks, then the day-0 timeline above starts on quit day.

### A3. New user inputs (a 60-second "Quit plan" step after onboarding; every field skippable)

| Input | Type | Why |
|---|---|---|
| Method | chips: Cold turkey · Taper · Patch · Gum/lozenge · Prescription · Switching to vape · Not sure | sets timeline shape and taper targets |
| Taper target date (taper only) | date | builds the weekly targets |
| Time to first use after waking | chips: ≤5 min · 6–30 · 31–60 · 60+ | with units/day this is the Heaviness of Smoking Index: dependence level |
| Past quit attempts | 0 · 1–2 · 3–5 · 6+ | normalizes slips ("most people take several tries") |
| What ended the last attempt | trigger chips (reuse `TRIGGERS`) | seeds the opponent roster on day 1 |
| My reasons (top 3) | chips + free text: health, money, kids/family, taste/smell, freedom, fitness | shown at cravings and slips |
| My tactics (pick any) | chips: walk, water, gum, breathing, text someone, the game, shower, brush teeth, snack, leave the room + custom | becomes the player pool for the game |
| Support person | name only (optional) | "text them" tactic; never stored anywhere but this device |
| High-risk days | free text or dates (party, trip, payday) | flagged as "rivalry week" in the season |

Stored as `profile.plan?: QuitPlan`. Editable in settings.

---

## Part B: The fantasy season

### B1. The idea in one paragraph

Your quit is a **season**. You manage a team: your **lineup is your coping tactics**, and each tactic is a
player with real stats from your own logs (how often it got you through a craving). Every week you play a
matchup against **The Cravings**, a team whose players are **your own triggers** (Stress, Coffee, After
eating…), with stats from your logs. A resisted craving scores for you; a slip scores for them. Clean time,
check-ins and honest logs also score. Week 4 is the playoffs (28 days), week 12 the championship (receptor
reset). The fantasy part does real work: managing a lineup means learning which tactics work for you, and
scouting the opponent means learning your triggers. Those are the two skills that keep people quit.

### B2. Season calendar (based on the recovery timeline, not arbitrary)

| Season part | Days since quit | Matching milestone | Game feature |
|---|---|---|---|
| Training camp | taper period (taper method only) | — | weekly "under target" matchups vs the taper schedule |
| Week 1 "Opening week" | 0–7 | withdrawal peak day 3 | double points on resisted cravings (hardest week) |
| Weeks 2–3 | 8–21 | cravings ease | normal scoring; tactic stats get reliable |
| Week 4 Playoffs | 22–28 | 28-day mark | playoff bracket vs your top 3 triggers |
| Weeks 5–12 regular | 29–84 | receptors reset 6–12 wk | lineup management, trade-in new tactics |
| Championship | day 84 | 12 weeks | season recap card (shareable image, no health details by default) |
| Season 2+ | after 84 | 1 year milestones | lighter monthly matchups, "dynasty" record |

Weeks run from the quit time, not calendar Mondays. A slip does **not** restart the season (see B4).

### B3. Scoring (all derived from logs; nothing typed in as points)

| Event | You score | They score | Source field |
|---|---|---|---|
| Craving logged and resisted | 3 × intensity tier (1/2/3), ×2 in week 1 | — | `Craving` |
| …with a tactic tagged | +1 to that tactic's stats | — | new `Craving.tactic?` |
| Rode it out with the in-app game | +2 | — | `Craving.distracted` |
| Every clean 24 h | 5 | — | timer |
| Symptom check-in (once/day) | 2 | — | `SymptomLog` |
| Milestone reached | 10–25 by milestone | — | `milestones.ts` |
| Slip | — | 2 per unit, capped at 10 a slip | `Relapse.amount` |
| Slip logged with triggers + feelings ("film study") | +4 | — | `Relapse` detail fields |
| Back clean 24 h after a slip ("comeback") | +10 | — | timer after `Relapse` |
| Taper week under target | 15 | 15 if over | plan + slips |

Anti-farming: craving points cap at 8 cravings a day and 1 per 10 minutes. Logging stays honest because
logging a slip **earns** points and never hides the season.

### B4. Rules that keep it safe for someone quitting

1. **A slip never erases the season.** Lifetime points, wins and stats stay. The weekly matchup can be lost;
   the season can't. (Avoids the "abstinence violation effect": one slip → "I blew it" → full relapse.)
2. **Honesty pays.** Logging a slip in detail earns more than hiding it would protect.
3. **No real money, no betting.** Nothing is wagered or bought. (Fantasy styling, not a sportsbook.)
4. **No nagging.** No push notifications beyond the existing opt-in calendar reminders.
5. **Under 10 seconds a day.** The scoreboard is one card on the dashboard; everything else is opt-in.
6. **Never shame.** Copy around losses: "The Cravings took this week. Here's the play that beat you" (the top trigger + the tactic that has worked best against it).
7. **Sensitive moments come first.** On heavy low-mood check-ins, the support sheet appears before any game UI.

### B5. Screens

1. **Dashboard scoreboard card**: this week, You 42 – Cravings 8, day 3 of 7, "Game time 7 PM" (peak hour).
2. **Matchup screen**: box score: your tactics' points vs their triggers' points, play-by-play from logs.
3. **Lineup**: 5 starting tactics + bench; each card shows record (e.g. Walk 9-1), last used, best against (Stress). Suggestion: "Start Water over Gum, 80% vs 50% this week".
4. **Scouting report (opponent)**: each trigger's stats: hits, time of day, which tactic beats it.
5. **Craving log (existing)**: one new optional row: "What did you use?" chips from the lineup.
6. **Season table**: weeks won/lost, points, playoff bracket at week 4, trophies.
7. **Season recap** at day 84: image card you can share (no slip detail unless you choose).

### B6. Achievements (a short list, each tied to something that predicts staying quit)

First 24 h · Day 3 peak passed · Week 1 survived · 10 cravings beaten · 3 tactics with winning records ·
Beat your top trigger in a week · Comeback (clean 24 h after a slip) · 28-day playoffs · 12-week champion ·
Called the quitline · First rivalry week (a planned high-risk day) cleared.

---

## Part C: Architecture

### C1. Principle: points are computed from logs, never stored

`computeSeason(profile, now)` is a pure function over the existing logs plus the plan. Nothing stores
points or streaks, so the numbers can't drift, a backup restore rebuilds the season exactly, and changing a
scoring rule re-scores the whole history consistently. The only new stored data are **choices**: the plan,
the lineup and which tactic was used.

### C2. Data model changes (all optional, backup stays v1-compatible)

```ts
// lib/types.ts
interface Craving { /* existing */ tactic?: string }         // tactic id used

type QuitMethod = 'cold' | 'taper' | 'nrt-patch' | 'nrt-fast' | 'rx' | 'switch-vape' | 'unsure';
interface QuitPlan {
  methods: QuitMethod[];
  taperTargetDate?: string;      // ISO
  firstUseAfterWaking?: '5' | '30' | '60' | '60+';
  pastAttempts?: '0' | '1-2' | '3-5' | '6+';
  lastAttemptTriggers?: string[];
  reasons?: string[];
  tactics: string[];             // ids from TACTICS + custom
  supportName?: string;
  riskDays?: { date: string; label: string }[];
}
interface GameState {
  enabled: boolean;              // the game is opt-in
  lineup: string[];              // up to 5 tactic ids; the rest are bench
  seenAchievements: string[];    // to show each unlock once
}
interface QuitProfile { /* existing */ plan?: QuitPlan; game?: GameState }
```

### C3. Files

```
src/lib/quit/methods.ts        A1 table as data, with sources
src/lib/quit/timeline.ts       personal timeline incl. taper targets (pure)
src/lib/quit/dependence.ts     Heaviness of Smoking Index (pure)
src/lib/game/tactics.ts        TACTICS vocabulary (like TRIGGERS)
src/lib/game/season.ts         weeks, phases, playoffs from quit date + slips
src/lib/game/scoring.ts        computeSeason(profile, now) → {weeks, totals, tacticStats, triggerStats}
src/lib/game/achievements.ts   pure checks over computeSeason output
src/components/QuitPlanStep.tsx
src/components/game/Scoreboard.tsx    dashboard card
src/components/game/Matchup.tsx
src/components/game/Lineup.tsx
src/components/game/Scouting.tsx
src/components/game/SeasonTable.tsx
```

`QuitTracker.tsx` is already 2,000 lines. New UI goes in these components, and only the dashboard card and
one craving-log row touch it.

### C4. Testing

Add `vitest` (dev only). The scoring and season code is pure, so it gets table tests: slip mid-week, slip
just before playoffs, the anti-farming caps, an old backup with no plan or game, the taper schedule, time zone
and DST edges for day boundaries. UI is checked in the running app on a phone-sized screen.

### C5. Later, only if wanted: leagues with friends

This needs accounts and a server, which the app avoids today. Shape: opt-in, and only weekly points and
achievement names leave the device (never logs, triggers or slips). Matchups are head to head on points
scaled to each person's baseline, so a light user and a heavy user play fairly. It's a separate decision
because it changes the app's privacy promise.

---

## Part D: Build order

| Phase | Ships | Size |
|---|---|---|
| 0 | Number fields fixed | done |
| 1 | Quit plan step + methods guide + personal timeline (Part A) | ~1 day |
| 2 | Tactic tag on craving log, `computeSeason`, scoreboard card, matchup screen | ~1–2 days |
| 3 | Lineup + scouting + suggestions | ~1 day |
| 4 | Playoffs, championship, achievements, recap card | ~1 day |
| 5 | Leagues with friends (separate decision) | larger |

Phases 1 and 2 are each a usable release. Phase 2 is the smallest version of the game worth trying.

## Defaults chosen (change any)

- The game is **opt-in** (toggle on the dashboard), so someone who wants a calm tracker keeps one.
- Solo first; ghost opponent = your own triggers; no accounts.
- Season length 12 weeks, tied to the receptor-reset research.
- Slips cost the week, never the season.
