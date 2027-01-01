import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Bike, ChevronRight, CircleCheck, IndianRupee, ListTodo, MessageSquare, PackageCheck, RotateCw, ShoppingBag, Timer, Undo2 } from 'lucide-react';
import { Card } from '../../components/common/Card';
import { EmptyState } from '../../components/common/EmptyState';
import { Button } from '../../components/ui/button';
import { usePermission } from '../../hooks/usePermission';
import { orderApi } from '../orders/api';
import { paymentApi } from '../payments/api';
import { riderApi } from '../riders/api';
import { payoutsApi, sellersApi } from '../sellers/api';
import { supportApi } from '../support/api';

const payoutsDue = async () => {
  const lists = await Promise.all([payoutsApi.balances('restaurant'), payoutsApi.balances('seller')]);
  return lists.flat().filter(p => p.due.share > 0).length;
};

const TODOS = [
  { label: 'New orders',          icon: ShoppingBag,   permission: 'orders.view',   to: '/orders?status=pending',              count: () => orderApi.getStats().then(s => s.pending) },
  { label: 'Late orders',         icon: Timer,         permission: 'orders.view',   to: '/orders?status=late',                 count: () => orderApi.getStats().then(s => s.late) },
  { label: 'Refunds due',         icon: Undo2,         permission: 'payments.view', to: '/payments?status=refund_due',         count: () => paymentApi.getStats().then(s => s.refundDue) },
  { label: 'Riders to verify',    icon: Bike,          permission: 'riders.view',   to: '/riders?status=pending_verification', count: () => riderApi.getAll({ status: 'pending_verification' }).then(r => r.length) },
  { label: 'Products to approve', icon: PackageCheck,  permission: 'catalog.view',  to: '/sellers/approvals',                  count: () => sellersApi.approvalCount() },
  { label: 'Open tickets',        icon: MessageSquare, permission: 'support.view',  to: '/support?status=open',                count: () => supportApi.getStats().then(s => s.open) },
  { label: 'Payouts due',         icon: IndianRupee,   permission: 'payments.view', to: '/partner-payouts',                    count: payoutsDue },
];

/** What is waiting for this person. Hidden for a role that has nothing to act on. */
export function TodoCard({ className }: { className?: string }) {
  const { can } = usePermission();
  const mine = TODOS.filter(t => can(t.permission));

  const { data, isPending, refetch } = useQuery({
    queryKey: ['dashboard-todo', mine.map(t => t.label)],
    enabled: mine.length > 0,
    refetchInterval: 60_000,
    // A count that failed is null, so it is never shown as "nothing to do".
    queryFn: async () => (await Promise.allSettled(mine.map(t => t.count())))
      .map(r => r.status === 'fulfilled' ? Number(r.value) || 0 : null),
  });

  if (!mine.length) return null;
  const rows = mine.map((t, i) => ({ ...t, n: data?.[i] })).filter(t => t.n !== 0);
  const failed = rows.some(t => t.n === null);

  return (
    <Card title="To do" icon={ListTodo} flush className={className}
      action={failed && <Button variant="outline" size="sm" onClick={() => refetch()}><RotateCw size={14} aria-hidden="true" /> Retry</Button>}>
      {isPending ? <div className="h-40 animate-pulse bg-slate-50" role="status" aria-label="Loading" />
        : rows.length === 0 ? <EmptyState icon={CircleCheck} text="All done" />
        : rows.map(({ label, icon: Icon, to, n }) => (
          <Link key={label} to={to} className="list-row list-row-link">
            <Icon size={18} className="shrink-0 text-slate-500" aria-hidden="true" />
            <span className="min-w-0 flex-1 truncate font-medium text-slate-900">{label}</span>
            {n === null
              ? <span className="text-red-700">Not loaded</span>
              : <span className="min-w-[1.75rem] rounded-full bg-primary-soft px-2 py-0.5 text-center font-bold text-primary-dark">{n}</span>}
            <ChevronRight size={16} className="shrink-0 text-slate-400" aria-hidden="true" />
          </Link>
        ))}
    </Card>
  );
}
