import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Ban, CircleCheck, CircleX, Clock, CreditCard, Download, IndianRupee, Loader2, RotateCcw, Search, Undo2 } from 'lucide-react';
import { Card } from '../../components/common/Card';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorNote } from '../../components/common/ErrorNote';
import { FilterButton, FilterPanel } from '../../components/common/Filters';
import { PageHeader } from '../../components/common/PageHeader';
import { Pagination } from '../../components/common/Pagination';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Button } from '../../components/ui/button';
import { useDebounced } from '../../hooks/useDebounced';
import { usePermission } from '../../hooks/usePermission';
import { useUrlState } from '../../hooks/useUrlState';
import { allPages, downloadCSV, type Column } from '../../lib/csv';
import { cn, formatDateTime, rupees } from '../../lib/utils';
import { paymentApi, type Payment, type PaymentStats } from './api';
import { RefundButton } from './RefundButton';

const GATEWAYS: Record<string, string> = { cod: 'Cash', razorpay: 'Online', upi: 'UPI QR', wallet: 'Wallet', paytm: 'Paytm', phonepe: 'PhonePe' };

// The numbers on top are also the filters.
const STATUSES: { status: string; stat: keyof PaymentStats; label: string; icon: typeof Clock }[] = [
  { status: 'refund_due', stat: 'refundDue', label: 'Refund due', icon: Undo2 },
  { status: 'pending',    stat: 'pending',   label: 'Pending',    icon: Clock },
  { status: 'paid',       stat: 'paid',      label: 'Paid',       icon: CircleCheck },
  { status: 'refunded',   stat: 'refunded',  label: 'Refunded',   icon: RotateCcw },
  { status: 'failed',     stat: 'failed',    label: 'Failed',     icon: CircleX },
  { status: 'cancelled',  stat: 'cancelled', label: 'Cancelled',  icon: Ban },
];

const EXPORT_COLUMNS: Column<Payment>[] = [
  ['Order ID', p => p.orderId],
  ['Date', p => formatDateTime(p.created_at)],
  ['Customer', p => p.order?.customer?.name ?? ''],
  ['Method', p => GATEWAYS[p.gateway] ?? p.gateway],
  ['Transaction', p => p.txnId ?? ''],
  ['Status', p => p.status],
  ['Amount', p => p.amount],
  ['Refunded', p => p.refundedAmount ?? 0],
  ['Refund due', p => p.refundDue ?? 0],
];

export function PaymentListPage() {
  const { can } = usePermission();
  const [search, setSearch] = useUrlState('search');
  const [status, setStatus] = useUrlState('status', 'all');
  const [gateway, setGateway] = useUrlState('gateway', 'all');
  const [page, setPage] = useState(1);
  const [filterOpen, setFilterOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportFailed, setExportFailed] = useState(false);
  const term = useDebounced(search.trim());
  useEffect(() => { setPage(1); }, [term, status, gateway]);

  const filters = { status, gateway, search: term || undefined };
  const { data, isError, isPlaceholderData, refetch } = useQuery({
    queryKey: ['payments', 'list', filters, page],
    queryFn: () => paymentApi.getAll({ ...filters, page }),
    placeholderData: keepPreviousData,
  });
  const { data: stats } = useQuery({ queryKey: ['payments', 'stats'], queryFn: paymentApi.getStats });

  const handleExport = async () => {
    setExporting(true); setExportFailed(false);
    try {
      downloadCSV('payments', EXPORT_COLUMNS, await allPages(p => paymentApi.getAll({ ...filters, page: p, limit: 500 }).then(r => ({ rows: r.payments, pages: r.pages }))));
    } catch { setExportFailed(true); }
    finally { setExporting(false); }
  };

  const label = STATUSES.find(s => s.status === status)?.label;

  return (
    <div>
      <PageHeader title="Payments" action={<>
        <FilterButton open={filterOpen} onClick={() => setFilterOpen(v => !v)} value={GATEWAYS[gateway]} />
        <Button variant="outline" onClick={handleExport} disabled={exporting || !data?.total}>
          {exporting ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <Download size={16} aria-hidden="true" />} Export
        </Button>
      </>} />

      <FilterPanel open={filterOpen}>
        <div className="flex flex-wrap gap-2">
          {[['all', 'All methods'], ...Object.entries(GATEWAYS)].map(([value, name]) => (
            <button key={value} type="button" aria-pressed={gateway === value} onClick={() => setGateway(value)} className={cn('chip', gateway === value && 'chip-on')}>{name}</button>
          ))}
        </div>
      </FilterPanel>

      {isError && <ErrorNote className="mb-4" onRetry={() => refetch()}>Payments did not load</ErrorNote>}
      {exportFailed && <ErrorNote className="mb-4">Export failed. Try again.</ErrorNote>}

      <div className="mb-4 grid grid-cols-2 gap-4 sm:grid-cols-4 2xl:grid-cols-7">
        {STATUSES.map(s => (
          <StatCard key={s.status} label={s.label} icon={s.icon} value={stats?.[s.stat]?.toLocaleString('en-IN') ?? '—'}
            active={status === s.status} onClick={() => setStatus(status === s.status ? 'all' : s.status)} />
        ))}
        <StatCard label="Received" icon={IndianRupee} value={stats ? rupees(stats.revenue) : '—'} className="col-span-2 2xl:col-span-1" />
      </div>

      <div className="relative mb-4 sm:max-w-sm">
        <Search size={16} className="pointer-events-none absolute inset-y-0 left-3 my-auto text-slate-500" aria-hidden="true" />
        <input className="field pl-9" placeholder="Order, customer or transaction" aria-label="Search payments" value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      {!data ? !isError && <div className="card h-96 animate-pulse bg-slate-50" role="status" aria-label="Loading" /> : (
        <Card title={label ? `${label} payments` : 'Payments'} icon={CreditCard} flush action={<span className="text-sm font-semibold text-slate-600">{data.total.toLocaleString('en-IN')}</span>}>
          <div className={cn('overflow-x-auto transition-opacity', isPlaceholderData && 'opacity-60')}>
            {!data.payments.length ? <EmptyState icon={CreditCard} text="No payments found" /> : (
              <table className="data-table">
                <thead>
                  <tr><th>Order</th><th className="hidden sm:table-cell">Customer</th><th className="hidden md:table-cell">Method</th><th className="hidden xl:table-cell">Transaction</th><th className="!text-right">Amount</th><th>Status</th><th className="hidden lg:table-cell">Time</th></tr>
                </thead>
                <tbody>
                  {data.payments.map(p => (
                    <tr key={p.id}>
                      <td className="font-bold text-slate-900">{can('orders.view') ? <Link to={`/orders?id=${p.orderId}`} className="hover:underline">#{p.orderId}</Link> : `#${p.orderId}`}</td>
                      <td className="hidden max-w-[12rem] truncate font-medium text-slate-900 sm:table-cell">{p.order?.customer?.name ?? '—'}</td>
                      <td className="hidden md:table-cell">{GATEWAYS[p.gateway] ?? p.gateway}</td>
                      <td className="hidden max-w-[12rem] truncate text-slate-600 xl:table-cell" title={p.txnId ?? undefined}>{p.txnId ?? '—'}</td>
                      <td className="whitespace-nowrap text-right font-semibold text-slate-900">{rupees(p.amount)}</td>
                      <td><span className="flex flex-wrap items-center gap-2"><StatusBadge status={p.status} /><RefundButton paymentId={p.id} due={p.refundDue} orderId={p.orderId} customer={p.order?.customer?.name} /></span></td>
                      <td className="hidden whitespace-nowrap text-slate-600 lg:table-cell">{formatDateTime(p.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
          <Pagination page={page} pages={data.pages} total={data.total} onPage={setPage} />
        </Card>
      )}
    </div>
  );
}
