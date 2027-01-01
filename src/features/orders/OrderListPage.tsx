import { useEffect, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { CircleCheck, CircleX, ClipboardList, Clock, Download, IndianRupee, Loader2, ReceiptText, Search, ShoppingBag, Timer, Truck, X } from 'lucide-react';
import { Card } from '../../components/common/Card';
import { DateFilter, useDateRange } from '../../components/common/DateFilter';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorNote } from '../../components/common/ErrorNote';
import { FilterButton, FilterPanel } from '../../components/common/Filters';
import { PageHeader } from '../../components/common/PageHeader';
import { Pagination } from '../../components/common/Pagination';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Button } from '../../components/ui/button';
import { useDebounced } from '../../hooks/useDebounced';
import { useUrlState } from '../../hooks/useUrlState';
import { allPages, downloadCSV, type Column } from '../../lib/csv';
import { cn, formatDateTime, rupees } from '../../lib/utils';
import { orderApi, type Order, type OrderFilters, type OrderStats, type OrderType } from './api';
import { IN_PROGRESS, LateTag, NextButton, TYPES, TypeTag, useOrderActions } from './orderActions';
import { OrderDrawer } from './OrderDrawer';
import { openPrint } from './bill';

const LIMIT = 15;
const REFRESH_MS = 30_000;

const STATUSES: Record<string, string> = {
  all: 'All', pending: 'Pending', late: 'Late', active: 'In progress', confirmed: 'Confirmed', preparing: 'Preparing',
  out_for_delivery: 'Out for Delivery', delivered: 'Delivered', cancelled: 'Cancelled',
};

// The numbers on top are also the quick filters.
const STATS: { status: keyof OrderStats; icon: typeof Clock }[] = [
  { status: 'pending',   icon: Clock },
  { status: 'late',      icon: Timer },
  { status: 'active',    icon: Truck },
  { status: 'delivered', icon: CircleCheck },
  { status: 'cancelled', icon: CircleX },
];

const EXPORT_COLUMNS: Column<Order>[] = [
  ['Order ID', o => o.id],
  ['Date', o => formatDateTime(o.created_at)],
  ['Type', o => TYPES[o.orderType ?? 'grocery']],
  ['Status', o => STATUSES[o.status] ?? o.status],
  ['Customer', o => o.customer?.name ?? ''],
  ['Mobile', o => o.customer?.mobile ?? ''],
  ['Store', o => o.store?.name ?? ''],
  ['Rider', o => o.rider?.name ?? ''],
  ['Subtotal', o => o.subtotal],
  ['Delivery Fee', o => o.deliveryFee],
  ['Discount', o => o.discount],
  ['Total', o => o.total],
];

/** All orders, or only one type of them (Food Orders, Print Orders). */
export function OrderListPage({ type: fixedType, title = 'All Orders' }: { type?: OrderType; title?: string } = {}) {
  const [search, setSearch] = useUrlState('search');
  const [status, setStatus] = useUrlState('status', 'all');
  const [pickedType, setPickedType] = useUrlState('type');
  // ?id= opens that order, e.g. from the dashboard or the top search.
  const [openId, setOpenId] = useUrlState('id');
  const dates = useDateRange();
  const actions = useOrderActions();
  const [page, setPage] = useState(1);
  const [ticked, setTicked] = useState<number[]>([]);
  const [filterOpen, setFilterOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportFailed, setExportFailed] = useState(false);

  const type = fixedType ?? (pickedType in TYPES ? pickedType as OrderType : undefined);
  const term = useDebounced(search.trim());

  const filters: OrderFilters = {
    status: ['all', 'late'].includes(status) ? undefined : status === 'active' ? IN_PROGRESS : status,
    late: status === 'late' ? 1 : undefined,
    type,
    search: term || undefined,
    ...dates.range,
  };
  const filterKey = JSON.stringify(filters);
  useEffect(() => { setPage(1); }, [filterKey]);
  useEffect(() => { setTicked([]); }, [filterKey, page]);

  const { data, isError, isPlaceholderData, refetch } = useQuery({
    queryKey: ['orders', 'list', filters, page],
    queryFn: ({ signal }) => orderApi.getAll({ ...filters, page, limit: LIMIT }, signal),
    placeholderData: keepPreviousData,
    staleTime: 0,
    refetchInterval: REFRESH_MS,
  });
  const { data: stats } = useQuery({
    queryKey: ['orders', 'stats', type, dates.range],
    queryFn: () => orderApi.getStats({ type, ...dates.range }),
    placeholderData: keepPreviousData,
    staleTime: 0,
    refetchInterval: REFRESH_MS,
  });

  const handleExport = async () => {
    setExporting(true); setExportFailed(false);
    try {
      const all = await allPages(p => orderApi.getAll({ ...filters, page: p, limit: 500 }).then(r => ({ rows: r.orders, pages: r.pages })));
      downloadCSV(`${type ? `${type}-` : ''}orders`, EXPORT_COLUMNS, all);
    } catch { setExportFailed(true); }
    finally { setExporting(false); }
  };

  const applied = [status !== 'all' && STATUSES[status], !fixedType && type && TYPES[type], dates.label].filter(Boolean).join(', ');
  const orders = data?.orders ?? [];
  const chosen = orders.filter(o => ticked.includes(o.id));
  const waiting = chosen.filter(o => o.status === 'pending');
  const open = (o: Order) => setOpenId(String(o.id));
  const tick = (id: number) => setTicked(now => now.includes(id) ? now.filter(x => x !== id) : [...now, id]);

  return (
    <div>
      <PageHeader title={title} action={<>
        <FilterButton open={filterOpen} onClick={() => setFilterOpen(v => !v)} value={applied || undefined} />
        <Button variant="outline" onClick={handleExport} disabled={exporting || !data?.total}>
          {exporting ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <Download size={16} aria-hidden="true" />} Export
        </Button>
      </>} />

      <FilterPanel open={filterOpen}>
        <div className="flex flex-wrap gap-2">
          {Object.entries(STATUSES).map(([value, label]) => (
            <button key={value} type="button" aria-pressed={status === value} onClick={() => setStatus(value)} className={cn('chip', status === value && 'chip-on')}>{label}</button>
          ))}
        </div>
        <DateFilter dates={dates} />
        {!fixedType && (
          <select aria-label="Order type" className="field sm:w-44" value={type ?? ''} onChange={e => setPickedType(e.target.value)}>
            <option value="">All types</option>
            {Object.entries(TYPES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        )}
      </FilterPanel>

      {isError && <ErrorNote className="mb-4" onRetry={() => refetch()}>Orders did not load</ErrorNote>}
      {exportFailed && <ErrorNote className="mb-4">Export failed. Try again.</ErrorNote>}
      {actions.error && !openId && <ErrorNote className="mb-4">{actions.error}</ErrorNote>}

      <div className="mb-4 grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-6">
        {STATS.map(s => (
          <StatCard key={s.status} label={STATUSES[s.status]} icon={s.icon} value={stats?.[s.status]?.toLocaleString('en-IN') ?? '—'}
            active={status === s.status} onClick={() => setStatus(status === s.status ? 'all' : s.status)} />
        ))}
        <StatCard label="Sales" icon={IndianRupee} value={stats ? rupees(stats.revenue) : '—'} />
      </div>

      <div className="relative mb-4 sm:max-w-sm">
        <Search size={16} className="pointer-events-none absolute inset-y-0 left-3 my-auto text-slate-500" aria-hidden="true" />
        <input className="field pl-9" placeholder="Order number, name or mobile" aria-label="Search orders" value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      {!data ? !isError && <div className="card h-96 animate-pulse bg-slate-50" role="status" aria-label="Loading" /> : (
        <Card title={STATUSES[status] && status !== 'all' ? `${STATUSES[status]} orders` : 'Orders'} icon={ClipboardList} flush
          action={<span className="text-sm font-semibold text-slate-600">{data.total.toLocaleString('en-IN')}</span>}>
          {chosen.length > 0 && (
            <div className="hidden flex-wrap items-center gap-2 border-b border-slate-100 bg-secondary-soft px-5 py-2 sm:flex">
              <span className="mr-auto text-sm font-semibold text-slate-900">{chosen.length} selected</span>
              {actions.canEdit && waiting.length > 0 && (
                <Button size="sm" disabled={actions.busy !== null} onClick={async () => { if (await actions.confirmMany(waiting)) setTicked([]); }}>
                  {actions.busy === 'many' && <Loader2 size={14} className="animate-spin" aria-hidden="true" />}Confirm {waiting.length}
                </Button>
              )}
              <Button size="sm" variant="outline" onClick={() => openPrint('slip', ticked)}><ClipboardList size={14} aria-hidden="true" /> Packing slips</Button>
              <Button size="sm" variant="outline" onClick={() => openPrint('bill', ticked)}><ReceiptText size={14} aria-hidden="true" /> Bills</Button>
              <Button size="sm" variant="outline" className="px-2" aria-label="Clear selection" onClick={() => setTicked([])}><X size={14} aria-hidden="true" /></Button>
            </div>
          )}
          <div className={cn('transition-opacity', isPlaceholderData && 'opacity-60')}>
            {!orders.length ? <EmptyState icon={ShoppingBag} text="No orders found" /> : <>
              {/* Phone */}
              <div className="sm:hidden">
                {orders.map(o => (
                  <div key={o.id} className={cn('border-t border-slate-100 first:border-t-0', o.late && 'row-late')}>
                    <button type="button" onClick={() => open(o)} className="list-row list-row-link">
                      <span className="min-w-0 flex-1 space-y-1">
                        <span className="flex flex-wrap items-center gap-2 font-bold text-slate-900">#{o.id} <TypeTag type={o.orderType} /><LateTag late={o.late} /></span>
                        <span className="block truncate text-slate-600">{o.customer?.name || '—'}</span>
                      </span>
                      <span className="flex shrink-0 flex-col items-end gap-1">
                        <span className="font-semibold text-slate-900">{rupees(o.total)}</span>
                        <StatusBadge status={o.status} />
                      </span>
                    </button>
                    <NextButton order={o} actions={actions} className="mx-4 mb-3 w-[calc(100%-2rem)]" />
                  </div>
                ))}
              </div>
              {/* Computer */}
              <div className="hidden overflow-x-auto sm:block">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th className="w-px !pr-0">
                        <input type="checkbox" className="tick" aria-label="Select all" checked={chosen.length === orders.length} onChange={() => setTicked(chosen.length === orders.length ? [] : orders.map(o => o.id))} />
                      </th>
                      <th>Order</th><th>Customer</th><th className="hidden xl:table-cell">Store</th><th className="!text-right">Amount</th><th>Status</th><th className="hidden lg:table-cell">Time</th>
                      {actions.canEdit && <th className="!text-right">Next step</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map(o => (
                      <tr key={o.id} onClick={() => open(o)} className={cn('list-row-link cursor-pointer', o.late && 'row-late')}>
                        <td className="!pr-0" onClick={e => e.stopPropagation()}>
                          <input type="checkbox" className="tick" aria-label={`Select order ${o.id}`} checked={ticked.includes(o.id)} onChange={() => tick(o.id)} />
                        </td>
                        <td className="whitespace-nowrap">
                          <button type="button" className="mr-2 font-bold text-slate-900 hover:underline" aria-label={`Open order ${o.id}`}>#{o.id}</button>
                          <TypeTag type={o.orderType} />
                        </td>
                        <td className="max-w-[12rem] truncate font-medium text-slate-900">{o.customer?.name || '—'}</td>
                        <td className="hidden max-w-[12rem] truncate xl:table-cell">{o.store?.name ?? '—'}</td>
                        <td className="whitespace-nowrap text-right font-semibold text-slate-900">{rupees(o.total)}</td>
                        <td><span className="flex flex-wrap items-center gap-1.5"><StatusBadge status={o.status} /><LateTag late={o.late} /></span></td>
                        <td className="hidden whitespace-nowrap text-slate-600 lg:table-cell">{formatDateTime(o.created_at)}</td>
                        {actions.canEdit && <td className="text-right"><NextButton order={o} actions={actions} className="w-32" /></td>}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>}
          </div>
          <Pagination page={page} pages={data.pages} total={data.total} onPage={setPage} />
        </Card>
      )}

      {actions.dialog}
      {Number(openId) > 0 && <OrderDrawer key={openId} id={Number(openId)} preview={orders.find(o => o.id === Number(openId))} onClose={() => setOpenId('')} />}
    </div>
  );
}
