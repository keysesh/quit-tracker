// Coping tactics: the player pool for Season mode. A custom tactic is stored as "custom:<label>".

export interface Tactic {
  id: string;
  label: string;
}

export const TACTICS: Tactic[] = [
  { id: 'walk', label: 'Walk' },
  { id: 'water', label: 'Water' },
  { id: 'gum', label: 'Gum or mints' },
  { id: 'breathe', label: 'Slow breathing' },
  { id: 'text', label: 'Text someone' },
  { id: 'game', label: 'The game' },
  { id: 'shower', label: 'Shower' },
  { id: 'teeth', label: 'Brush teeth' },
  { id: 'snack', label: 'Healthy snack' },
  { id: 'leave', label: 'Leave the room' },
  { id: 'nrt', label: 'Nicotine gum or lozenge' },
  { id: 'reasons', label: 'Read my reasons' },
  { id: 'delay', label: 'Wait 5 minutes' },
  { id: 'busy', label: 'Keep hands busy' },
];

const BY_ID = new Map(TACTICS.map(t => [t.id, t]));

export function tacticLabel(id: string): string {
  if (id.startsWith('custom:')) return id.slice(7);
  return BY_ID.get(id)?.label ?? id;
}

export function customTacticId(label: string): string {
  return 'custom:' + label.trim().slice(0, 30);
}

export const LINEUP_SIZE = 5;
export const DEFAULT_TACTICS = ['walk', 'water', 'game', 'delay', 'text'];
