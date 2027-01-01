import React from 'react';
import { cn } from '../../lib/utils';

/** On/off switch with its words beside it. */
export function Switch({ checked, onChange, className, children }: { checked: boolean; onChange: (on: boolean) => void; className?: string; children: React.ReactNode }) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)}
      className={cn('inline-flex items-center gap-2.5 text-sm font-semibold text-slate-700', className)}>
      <span className={cn('relative h-6 w-11 shrink-0 rounded-full transition-colors', checked ? 'bg-green-600' : 'bg-slate-300')}>
        <span className={cn('absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform', checked && 'translate-x-5')} />
      </span>
      {children}
    </button>
  );
}
