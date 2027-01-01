import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { findNav } from '../../config/navigation';

interface Crumb { label: string; href?: string }

interface PageHeaderProps {
  title: string;
  action?: React.ReactNode;
  /** Only for pages outside the admin menu (profile, partner / store panels). Menu pages build their own. */
  breadcrumbs?: Crumb[];
  /** @deprecated Ignored: pages have no sub-heading. Drop it when you redo the page. */
  subtitle?: string;
}

function menuCrumbs(pathname: string, title: string): Crumb[] | null {
  const found = findNav(pathname);
  if (!found) return null;
  const { group, item } = found;
  if (item.href === '/') return [{ label: item.label }];
  const crumbs: Crumb[] = [{ label: 'Home', href: '/' }, { label: group.label }];
  // A page under a menu page, e.g. one dark store: the list becomes a link.
  return pathname === item.href
    ? [...crumbs, { label: item.label }]
    : [...crumbs, { label: item.label, href: item.href }, { label: title }];
}

/** Breadcrumb, heading and the page's buttons. Every page starts with this. */
export function PageHeader({ title, action, breadcrumbs }: PageHeaderProps) {
  const { pathname } = useLocation();
  const crumbs = menuCrumbs(pathname, title) ?? breadcrumbs ?? [];

  return (
    <div className="mb-4 flex flex-col gap-3 sm:mb-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {crumbs.length > 0 && (
          <nav aria-label="Breadcrumb" className="mb-1 flex flex-wrap items-center gap-1 text-sm text-slate-500">
            {crumbs.map((c, i) => (
              <React.Fragment key={i}>
                {i > 0 && <ChevronRight size={14} className="text-slate-400" aria-hidden="true" />}
                {c.href
                  ? <Link to={c.href} className="font-medium text-primary-dark hover:underline">{c.label}</Link>
                  : <span aria-current={i === crumbs.length - 1 ? 'page' : undefined}>{c.label}</span>}
              </React.Fragment>
            ))}
          </nav>
        )}
        <h1 className="page-title">{title}</h1>
      </div>
      {action && <div className="flex shrink-0 flex-wrap items-center gap-2">{action}</div>}
    </div>
  );
}
