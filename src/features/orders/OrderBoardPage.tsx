import { useQuery } from '@tanstack/react-query';
import { Bike, ChefHat, CircleCheck, Clock, Maximize } from 'lucide-react';
import { Card } from '../../components/common/Card';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorNote } from '../../components/common/ErrorNote';
import { PageHeader } from '../../components/common/PageHeader';
import { Button } from '../../components/ui/button';
import { useUrlState } from '../../hooks/useUrlState';
import { cn, rupees, timeAgo } from '../../lib/utils';
import { orderApi, type OrderStatus } from './api';
import { IN_PROGRESS, LateTag, NextButton, TypeTag, useOrderActions } from './orderActions';
import { OrderDrawer } from './OrderDrawer';

const COLUMNS: { title: string; icon: typeof Clock; statuses: OrderStatus[] }[] = [
  { title: 'Pending',   icon: Clock,   statuses: ['pending'] },
  { title: 'Preparing', icon: ChefHat, statuses: ['confirmed', 'preparing'] },
  { title: 'On the way', icon: Bike,   statuses: ['out_for_delivery'] },
];
const LIMIT = 100;

/** Every open order in three columns, oldest first. For the screen in the store. */
export function OrderBoardPage() {
  const actions = useOrderActions();
  const [openId, setOpenId] = useUrlState('id');
  const { data, isError, refetch } = useQuery({
    queryKey: ['orders', 'board'],
    queryFn: () => orderApi.getAll({ status: ['pending', ...IN_PROGRESS], limit: LIMIT }),
    staleTime: 0,
    refetchInterval: 5_000,
    // The store's screen stays in the background of other windows too.
    refetchIntervalInBackground: true,
  });
  const orders = [...(data?.orders ?? [])].reverse();

  return (
    <div>
      <PageHeader title="Live Board" action={
        <Button variant="outline" onClick={() => document.documentElement.requestFullscreen()}><Maximize size={16} aria-hidden="true" /> Full screen</Button>
      } />
      {isError && <ErrorNote className="mb-4" onRetry={() => refetch()}>The board did not refresh</ErrorNote>}
      {actions.error && !openId && <ErrorNote className="mb-4">{actions.error}</ErrorNote>}
      {data && data.total > LIMIT && <ErrorNote className="mb-4">Showing the newest {LIMIT} of {data.total} open orders</ErrorNote>}

      <div className="grid items-start gap-4 md:grid-cols-3">
        {COLUMNS.map(column => {
          const here = orders.filter(o => column.statuses.includes(o.status));
          return (
            <Card key={column.title} title={column.title} icon={column.icon} flush action={data && <span className="text-sm font-bold text-slate-700">{here.length}</span>}>
              {!data ? !isError && <div className="h-40 animate-pulse bg-slate-50" role="status" aria-label="Loading" />
                : !here.length ? <EmptyState icon={CircleCheck} text="No orders" />
                : here.map(o => (
                  <div key={o.id} className={cn('space-y-2 border-t border-slate-100 p-4 first:border-t-0', o.late && 'row-late')}>
                    <button type="button" aria-label={`Open order ${o.id}`} onClick={() => setOpenId(String(o.id))} className="block w-full space-y-1 text-left text-sm">
                      <span className="flex flex-wrap items-center gap-2"><b className="text-base text-slate-900">#{o.id}</b><TypeTag type={o.orderType} /><LateTag late={o.late} /><b className="ml-auto text-slate-900">{rupees(o.total)}</b></span>
                      <span className="flex justify-between gap-2 text-slate-600"><span className="truncate">{o.customer?.name || '—'}</span><span className="shrink-0">{timeAgo(o.created_at)}</span></span>
                      <span className="flex items-center gap-1.5 text-slate-600"><Bike size={14} className="shrink-0" aria-hidden="true" />{o.rider?.name ?? 'No rider yet'}</span>
                    </button>
                    <NextButton order={o} actions={actions} className="w-full" />
                  </div>
                ))}
            </Card>
          );
        })}
      </div>

      {actions.dialog}
      {Number(openId) > 0 && <OrderDrawer key={openId} id={Number(openId)} preview={orders.find(o => o.id === Number(openId))} onClose={() => setOpenId('')} />}
    </div>
  );
}
