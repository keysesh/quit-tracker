'use client';

import { useState } from 'react';

// A number box you can clear and retype. The text you type is kept as typed;
// the parent only receives a value once it is a valid number inside [min, max].
// While the text is empty or out of range a short hint shows under the box, and
// on blur the box returns to the last valid value instead of silently snapping
// to the minimum on every keystroke.

interface Props {
  value: number;
  onChange: (n: number) => void;
  min: number;
  max?: number;
  /** Allow decimals (cost, units per day). Whole numbers only when false. */
  decimal?: boolean;
  className?: string;
  ariaLabel?: string;
}

function parse(text: string, decimal: boolean): number | null {
  const t = text.trim().replace(',', '.');
  if (t === '' || t === '.' || t === '-') return null;
  if (!(decimal ? /^\d*\.?\d*$/ : /^\d+$/).test(t)) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

export default function NumberField({ value, onChange, min, max, decimal = false, className, ariaLabel }: Props) {
  // The typed text lives only while the box has focus; otherwise the box shows
  // the parent's value, so outside changes (product switch, reset) show at once.
  const [draft, setDraft] = useState<string | null>(null);
  const focused = draft !== null;
  const text = draft ?? String(value);

  const n = parse(text, decimal);
  const tooLow = n !== null && n < min;
  const tooHigh = n !== null && max !== undefined && n > max;
  const invalid = focused && (n === null || tooLow || tooHigh);
  const hint = n === null
    ? `Enter a number${max !== undefined ? ` from ${min} to ${max}` : ` (${min} or more)`}`
    : tooLow ? `At least ${min}` : tooHigh ? `At most ${max}` : '';

  return (
    <div>
      <input
        type="text"
        inputMode={decimal ? 'decimal' : 'numeric'}
        enterKeyHint="done"
        autoComplete="off"
        aria-label={ariaLabel}
        aria-invalid={invalid}
        value={text}
        onFocus={e => { setDraft(String(value)); e.currentTarget.select(); }}
        onChange={e => {
          const next = e.target.value;
          setDraft(next);
          const v = parse(next, decimal);
          if (v !== null && v >= min && (max === undefined || v <= max)) onChange(v);
        }}
        onBlur={() => {
          setDraft(null);
        }}
        className={(className ?? '') + (invalid ? ' border-red-400/60 focus:ring-red-400/30' : '')}
      />
      {focused && invalid && <p className="text-[11px] text-red-400 mt-1">{hint}</p>}
    </div>
  );
}
