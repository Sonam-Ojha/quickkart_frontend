import React from 'react';
import { Link } from 'react-router-dom';
import { cn } from '../../lib/utils';

interface StatCardProps {
  label: string;
  value: string | number;
  icon: React.ElementType;
  /** Makes the whole card open a page. */
  to?: string;
  /** Makes the whole card a filter button; `active` shows it is on. */
  onClick?: () => void;
  active?: boolean;
  className?: string;
  /** @deprecated Ignored: every stat card looks the same. Drop it when you redo the page. */
  color?: string;
}

/** One number. Same header as Card. */
export function StatCard({ label, value, icon: Icon, to, onClick, active, className }: StatCardProps) {
  const content = (
    <>
      <div className="card-head">
        <Icon className="card-icon" aria-hidden="true" />
        <h2 className="card-title" title={label}>{label}</h2>
      </div>
      <div className="truncate px-4 py-3.5 font-display text-2xl font-extrabold text-slate-900 sm:px-5">{value}</div>
    </>
  );
  if (onClick) return (
    <button type="button" aria-pressed={!!active} onClick={onClick}
      className={cn('card block text-left transition-colors hover:border-primary', active && 'border-primary ring-1 ring-primary', className)}>{content}</button>
  );
  return to
    ? <Link to={to} className={cn('card block transition-colors hover:border-primary', className)}>{content}</Link>
    : <section className={cn('card', className)}>{content}</section>;
}
