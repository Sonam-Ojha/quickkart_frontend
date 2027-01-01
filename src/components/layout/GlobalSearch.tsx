import { useEffect, useRef, useState, type ElementType, type KeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Loader2, Package, Search, ShoppingBag, Users } from 'lucide-react';
import { NAV } from '../../config/navigation';
import { useDebounced } from '../../hooks/useDebounced';
import { usePermission } from '../../hooks/usePermission';
import { orderApi } from '../../features/orders/api';
import { catalogApi } from '../../features/catalog/api';
import { customerApi } from '../../features/customers/api';
import { cn, money, rupees } from '../../lib/utils';

interface Result { key: string; icon: ElementType; label: string; detail?: string; to: string }

/** One box for orders, products, customers and menu pages. Shows only what the role may open. */
export function GlobalSearch({ autoFocus, onDone }: { autoFocus?: boolean; onDone?: () => void }) {
  const { can } = usePermission();
  const navigate = useNavigate();
  const box = useRef<HTMLDivElement>(null);
  const [text, setText] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  const typed = text.trim();
  const term = useDebounced(typed);
  // One digit is a valid order number; anything else needs two letters.
  const ready = (s: string) => s.length >= 2 || /^\d$/.test(s);

  useEffect(() => {
    const close = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const { data, isFetching, isError } = useQuery({
    queryKey: ['global-search', term],
    enabled: open && ready(term),
    queryFn: async (): Promise<Result[]> => {
      const q = encodeURIComponent(term);
      const asked = [
        can('orders.view') && orderApi.getAll({ search: term, limit: 5 }).then(r => r.orders.map(o => ({
          key: `o${o.id}`, icon: ShoppingBag, label: `Order #${o.id}`,
          detail: [o.customer?.name, rupees(o.total)].filter(Boolean).join(' · '), to: `/orders?id=${o.id}`,
        }))),
        can('catalog.view') && catalogApi.getProducts({ search: term, limit: 5 }).then(r => r.products.map(p => ({
          key: `p${p.id}`, icon: Package, label: p.name, detail: money(p.price), to: `/catalog/products?search=${encodeURIComponent(p.name)}`,
        }))),
        can('customers.view') && customerApi.getAll({ search: term, limit: 5 }).then(r => r.customers.map(c => ({
          key: `c${c.id}`, icon: Users, label: c.name || c.email, detail: c.mobile ?? undefined,
          to: `/customers?search=${c.mobile ? encodeURIComponent(c.mobile) : c.email ? encodeURIComponent(c.email) : q}`,
        }))),
      ].filter(Boolean) as Promise<Result[]>[];
      const done = await Promise.allSettled(asked);
      if (done.length && done.every(d => d.status === 'rejected')) throw new Error('Search failed');
      return done.flatMap(d => d.status === 'fulfilled' ? d.value : []);
    },
  });

  const pages: Result[] = ready(typed)
    ? NAV.flatMap(g => g.items.filter(i => !i.permission || can(i.permission))
        .filter(i => `${g.label} ${i.label}`.toLowerCase().includes(typed.toLowerCase()))
        .map(i => ({ key: i.href, icon: g.icon, label: i.label, detail: i.label === g.label ? undefined : g.label, to: i.href })))
      .slice(0, 5)
    : [];
  const waiting = isFetching || typed !== term;
  const results = [...pages, ...(typed === term && data ? data : [])];
  const show = open && ready(typed);

  const go = (r: Result) => {
    setOpen(false); setText('');
    navigate(r.to);
    onDone?.();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') { setOpen(false); onDone?.(); }
    if (!show || !results.length) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive(a => (a + 1) % results.length); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setActive(a => (a - 1 + results.length) % results.length); }
    if (e.key === 'Enter') { e.preventDefault(); go(results[Math.min(active, results.length - 1)]); }
  };

  return (
    <div ref={box} className="relative w-full">
      <Search size={16} className="pointer-events-none absolute inset-y-0 left-3 my-auto text-slate-500" aria-hidden="true" />
      <input
        className="field pl-9"
        placeholder="Search"
        aria-label="Search orders, products, customers and pages"
        role="combobox"
        aria-expanded={show}
        aria-controls="global-search-results"
        aria-activedescendant={show && results[active] ? `gs-${active}` : undefined}
        autoComplete="off"
        autoFocus={autoFocus}
        value={text}
        onFocus={() => setOpen(true)}
        onChange={e => { setText(e.target.value); setActive(0); setOpen(true); }}
        onKeyDown={onKeyDown}
      />
      {show && (
        <div className="absolute inset-x-0 top-full z-40 mt-1.5 max-h-[70vh] overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-lg">
          <div id="global-search-results" role="listbox" aria-label="Search results">
            {results.map((r, i) => (
              <button key={r.key} id={`gs-${i}`} role="option" aria-selected={i === active} tabIndex={-1}
                onMouseMove={() => setActive(i)} onClick={() => go(r)}
                className={cn('list-row', i === active && 'bg-primary-soft')}>
                <r.icon size={16} className="shrink-0 text-primary" aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate font-semibold text-slate-900">{r.label}</span>
                {r.detail && <span className="max-w-[45%] shrink-0 truncate text-slate-500">{r.detail}</span>}
              </button>
            ))}
          </div>
          {waiting
            ? <div className="flex justify-center py-4 text-slate-500" role="status" aria-label="Searching"><Loader2 size={18} className="animate-spin" /></div>
            : isError ? <p className="px-4 py-4 text-center text-sm text-red-700">Search failed. Try again.</p>
            : results.length === 0 && <p className="px-4 py-4 text-center text-sm text-slate-500">Nothing found</p>}
        </div>
      )}
    </div>
  );
}
