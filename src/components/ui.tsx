'use client';

import type { ReactNode } from 'react';

/** Bottom-sheet panel. Unfolded (duo), it docks to the right pane so it never sits across the hinge. */
export const SHEET_PANEL = 'bg-canvas-2 border-t border-line rounded-t-3xl p-6 overflow-y-auto max-w-md mx-auto duo:max-w-none duo:w-1/2 duo:mr-0 duo:border-l';

export function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`px-3.5 py-2 rounded-full text-[13px] border transition-colors active:scale-95 ${
        active
          ? 'bg-accent/12 border-accent/50 text-accent font-medium'
          : 'bg-surface-2 border-line text-muted hover:text-ink'
      }`}
    >
      {children}
    </button>
  );
}

/** Bottom sheet with the app's standard look. */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title?: string; children: ReactNode }) {
  return (
    <div className={`fixed inset-0 z-50 transition-opacity duration-300 ${open ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
      aria-hidden={!open}>
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className={`absolute bottom-0 left-0 right-0 transition-transform duration-300 ease-out ${open ? 'translate-y-0' : 'translate-y-full'}`}>
        <div className={`${SHEET_PANEL} max-h-[90vh]`}
          style={{ paddingBottom: 'max(2rem, env(safe-area-inset-bottom))' }}>
          <div className="w-10 h-1 bg-line rounded-full mx-auto mb-5" />
          {title && <h3 className="font-display text-base font-semibold text-ink text-center mb-5">{title}</h3>}
          {open && children}
        </div>
      </div>
    </div>
  );
}

export function Label({ children }: { children: ReactNode }) {
  return <p className="text-[13px] font-medium text-ink mb-2">{children}</p>;
}

/** Grouped rows inside one surface, separated by hairlines (box-score style). */
export function RowGroup({ children }: { children: ReactNode }) {
  return <div className="bg-surface border border-line rounded-2xl divide-y divide-line overflow-hidden">{children}</div>;
}

/** Week results as small squares, oldest first. */
export function FormGuide({ results }: { results: ('W' | 'L' | 'T')[] }) {
  return (
    <span className="inline-flex gap-1" aria-label={`Recent results: ${results.join(' ')}`}>
      {results.map((r, i) => (
        <span key={i} className={`w-4 h-4 rounded-[4px] text-[9px] font-bold leading-4 text-center ${
          r === 'W' ? 'bg-accent text-white' : r === 'L' ? 'bg-warn/80 text-white' : 'bg-line text-muted'}`}>{r}</span>
      ))}
    </span>
  );
}

export const inputClass = 'w-full bg-surface-2 border border-line rounded-xl px-4 py-3 text-ink text-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent/30 transition-all placeholder:text-faint';
