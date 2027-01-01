import React from 'react';
import { cn } from '../../lib/utils';

interface CardProps {
  title: string;
  /** Outlined lucide icon. */
  icon: React.ElementType;
  /** Small button or link on the right of the header. */
  action?: React.ReactNode;
  /** For lists and tables that run edge to edge. */
  flush?: boolean;
  className?: string;
  children: React.ReactNode;
}

/** The one card of the admin panel: icon + heading on top, content below. */
export function Card({ title, icon: Icon, action, flush, className, children }: CardProps) {
  return (
    <section className={cn('card', className)}>
      <div className="card-head">
        <Icon className="card-icon" aria-hidden="true" />
        <h2 className="card-title" title={title}>{title}</h2>
        {action}
      </div>
      <div className={flush ? undefined : 'card-body'}>{children}</div>
    </section>
  );
}
