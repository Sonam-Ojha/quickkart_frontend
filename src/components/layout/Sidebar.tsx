import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown, X, Zap } from 'lucide-react';
import { cn } from '../../lib/utils';
import { NAV, findNav } from '../../config/navigation';
import { usePermission } from '../../hooks/usePermission';

interface SidebarProps {
  collapsed: boolean;
  mobileOpen: boolean;
  onClose: () => void;
  onExpand: () => void;
}

const row = 'flex h-11 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary';
const idle = 'text-slate-300 hover:bg-white/5 hover:text-white';

export function Sidebar({ collapsed, mobileOpen, onClose, onExpand }: SidebarProps) {
  const { can } = usePermission();
  const active = findNav(useLocation().pathname);
  const activeGroup = active?.group.label ?? '';
  const [open, setOpen] = useState(activeGroup);

  // The group of the page you are on is always the open one.
  useEffect(() => { setOpen(activeGroup); }, [activeGroup]);

  const groups = NAV
    .map(g => ({ ...g, items: g.items.filter(i => !i.permission || can(i.permission)) }))
    .filter(g => g.items.length > 0);

  return (
    <aside
      className={cn(
        'flex h-full shrink-0 select-none flex-col bg-[#0F1923] transition-all duration-300',
        // Mobile: off-canvas drawer. Desktop: static column.
        'fixed inset-y-0 left-0 z-40 w-64 max-w-[80vw] lg:static lg:z-auto lg:max-w-none lg:translate-x-0',
        mobileOpen ? 'visible translate-x-0 shadow-2xl' : 'invisible -translate-x-full lg:visible',
        collapsed ? 'lg:w-16' : 'lg:w-60'
      )}
    >
      <div className="flex h-14 shrink-0 items-center gap-2.5 border-b border-white/10 px-4">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-white">
          <Zap size={16} aria-hidden="true" />
        </div>
        {!collapsed && <span className="font-display text-base font-extrabold text-white">Jhatpats</span>}
        <button
          onClick={onClose}
          className="ml-auto rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"
          aria-label="Close menu"
        >
          <X size={18} />
        </button>
      </div>

      <nav aria-label="Main menu" className="flex-1 space-y-1 overflow-y-auto px-2 py-3">
        {groups.map(({ label, icon: Icon, items }) => {
          const isActive = label === activeGroup;

          if (items[0].href === '/') return (
            <Link key={label} to="/" aria-current={isActive ? 'page' : undefined} title={collapsed ? label : undefined} aria-label={label}
              className={cn(row, collapsed && 'lg:justify-center lg:px-0', isActive ? 'bg-primary text-white' : idle)}>
              <Icon size={18} className="shrink-0" aria-hidden="true" />
              {!collapsed && label}
            </Link>
          );

          const isOpen = open === label && !collapsed;
          return (
            <div key={label}>
              <button
                onClick={() => {
                  if (collapsed) { onExpand(); setOpen(label); }
                  else setOpen(isOpen ? '' : label);
                }}
                title={collapsed ? label : undefined}
                aria-label={label}
                aria-expanded={isOpen}
                className={cn(row, collapsed && 'lg:justify-center lg:px-0', isActive ? 'bg-white/10 text-white' : idle)}
              >
                <Icon size={18} className={cn('shrink-0', isActive && 'text-orange-400')} aria-hidden="true" />
                {!collapsed && (
                  <>
                    <span className="flex-1 text-left">{label}</span>
                    <ChevronDown size={16} className={cn('transition-transform', isOpen && 'rotate-180')} aria-hidden="true" />
                  </>
                )}
              </button>
              {isOpen && (
                <div className="my-1 ml-5 space-y-0.5 border-l border-white/10 pl-3">
                  {items.map(item => (
                    <Link
                      key={item.href}
                      to={item.href}
                      aria-current={active?.item.href === item.href ? 'page' : undefined}
                      className={cn(row, 'h-10', active?.item.href === item.href ? 'bg-primary text-white' : idle)}
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </nav>
    </aside>
  );
}
