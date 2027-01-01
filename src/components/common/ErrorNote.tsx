import React from 'react';
import { CircleAlert } from 'lucide-react';
import { Button } from '../ui/button';
import { cn } from '../../lib/utils';

/** The red strip for something that did not work, with a Retry button when trying again can help. */
export function ErrorNote({ onRetry, className, children }: { onRetry?: () => void; className?: string; children: React.ReactNode }) {
  return (
    <div role="alert" className={cn('flex items-center gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700', className)}>
      <CircleAlert size={18} className="shrink-0" aria-hidden="true" />
      <span className="min-w-0 flex-1">{children}</span>
      {onRetry && <Button variant="outline" size="sm" onClick={onRetry}>Retry</Button>}
    </div>
  );
}
