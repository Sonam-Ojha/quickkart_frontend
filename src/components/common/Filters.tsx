import React from 'react';
import { ListFilter } from 'lucide-react';
import { Button } from '../ui/button';
import { cn } from '../../lib/utils';

/** Opens and closes the filter panel. `value` shows what is applied, e.g. "Today". */
export function FilterButton({ open, onClick, value }: { open: boolean; onClick: () => void; value?: string }) {
  return (
    <Button variant="outline" onClick={onClick} aria-expanded={open} className={cn(open && 'bg-secondary-soft')}>
      <ListFilter size={16} aria-hidden="true" />
      {value ? `Filter: ${value}` : 'Filter'}
    </Button>
  );
}

/** Hidden until the filter button is pressed. */
export function FilterPanel({ open, children }: { open: boolean; children: React.ReactNode }) {
  return open ? <div className="filter-panel">{children}</div> : null;
}
