import { useState } from 'react';
import { Link } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import {
  Bike, ChartColumn, ClipboardList, IndianRupee, Package, ShoppingBag, Trophy, Users,
} from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Card } from '../../components/common/Card';
import { DateFilter, useDateRange } from '../../components/common/DateFilter';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorNote } from '../../components/common/ErrorNote';
import { FilterButton, FilterPanel } from '../../components/common/Filters';
import { PageHeader } from '../../components/common/PageHeader';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { usePermission } from '../../hooks/usePermission';
import api from '../../lib/api';
import { cn, rupees } from '../../lib/utils';
import { TodoCard } from './TodoCard';

interface DashboardData {
  kpis: { todayOrders: number; todayRevenue: number; totalCustomers: number; activeRiders: number };
  statusDist: { status: string; count: number }[];
  weeklyChart: { day: string; orders: number; revenue: number }[];
  recentOrders: { id: number; total: number; status: string; customer: { name: string | null } | null }[];
  topProducts: { id: number | null; name: string; totalQty: number; totalRevenue: number }[];
}

export function DashboardPage() {
  const { can } = usePermission();
  const [filterOpen, setFilterOpen] = useState(false);
  const dates = useDateRange('Today');

  const { data, isError, isPlaceholderData, refetch } = useQuery({
    queryKey: ['dashboard', dates.range],
    queryFn: () => api.get<DashboardData>('/api/admin/dashboard', { params: dates.range }).then(r => r.data),
    placeholderData: keepPreviousData,
    refetchInterval: 60_000,
  });

  const number = (n?: number) => n === undefined ? '—' : n.toLocaleString('en-IN');
  const totalOrders = data?.statusDist.reduce((sum, s) => sum + s.count, 0) ?? 0;
  const statuses = [...(data?.statusDist ?? [])].sort((a, b) => b.count - a.count);
  // Food and print lines have no product, so they come back as one nameless row.
  const products = data?.topProducts.filter(p => p.id) ?? [];
  const canOpenOrders = can('orders.view');

  return (
    <div>
      <PageHeader title="Dashboard" action={<FilterButton open={filterOpen} onClick={() => setFilterOpen(v => !v)} value={dates.label} />} />

      <FilterPanel open={filterOpen}><DateFilter dates={dates} /></FilterPanel>

      {isError && <ErrorNote className="mb-4" onRetry={() => refetch()}>Dashboard did not load</ErrorNote>}

      <div className={cn('grid grid-cols-2 gap-4 transition-opacity lg:grid-cols-12', isPlaceholderData && 'opacity-60')}>
        <StatCard className="lg:col-span-3" label="Orders"    icon={ShoppingBag} value={number(data?.kpis.todayOrders)} to={canOpenOrders ? '/orders' : undefined} />
        <StatCard className="lg:col-span-3" label="Sales"     icon={IndianRupee} value={data ? rupees(data.kpis.todayRevenue) : '—'} to={can('reports.view') ? '/reports' : undefined} />
        <StatCard className="lg:col-span-3" label="Customers" icon={Users}       value={number(data?.kpis.totalCustomers)} to={can('customers.view') ? '/customers' : undefined} />
        <StatCard className="lg:col-span-3" label="Riders"    icon={Bike}        value={number(data?.kpis.activeRiders)} to={can('riders.view') ? '/riders?status=active' : undefined} />

        <TodoCard className="col-span-2 lg:col-span-5" />

        {/* No data yet is not the same as no orders: say so only once it has loaded. */}
        {!data && !isError && <div className="card col-span-2 h-72 animate-pulse bg-slate-50 lg:col-span-7" role="status" aria-label="Loading" />}

        {data && <>
          <Card title="Orders by day" icon={ChartColumn} className="col-span-2 lg:col-span-7">
            {!data.weeklyChart.some(d => d.orders) ? <EmptyState icon={ChartColumn} text="No orders" /> : (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={data.weeklyChart} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="#E2E8F0" />
                  <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} minTickGap={12} />
                  <YAxis width={32} allowDecimals={false} tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <Tooltip cursor={{ fill: '#F1F5F9' }} contentStyle={{ borderRadius: 8, border: '1px solid #E2E8F0', fontSize: 13 }} itemStyle={{ color: '#0F172A' }} />
                  <Bar dataKey="orders" name="Orders" fill="#EA580C" radius={[4, 4, 0, 0]} maxBarSize={28} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </Card>

          <Card title="Latest orders" icon={ClipboardList} flush className="col-span-2 lg:col-span-7"
            action={canOpenOrders && <Link to="/orders" className="text-sm font-semibold text-primary-dark hover:underline">View all</Link>}>
            {!data.recentOrders.length ? <EmptyState icon={ClipboardList} text="No orders" /> : data.recentOrders.slice(0, 6).map(o => {
              const row = (
                <>
                  <span className="w-16 shrink-0 font-bold text-slate-900">#{o.id}</span>
                  <span className="min-w-0 flex-1 truncate text-slate-700">{o.customer?.name ?? '—'}</span>
                  <span className="shrink-0 font-semibold text-slate-900">{rupees(o.total)}</span>
                  <span className="flex shrink-0 justify-end sm:w-32"><StatusBadge status={o.status} /></span>
                </>
              );
              return canOpenOrders
                ? <Link key={o.id} to={`/orders?id=${o.id}`} className="list-row list-row-link">{row}</Link>
                : <div key={o.id} className="list-row">{row}</div>;
            })}
          </Card>

          <div className="col-span-2 space-y-4 lg:col-span-5">
            <Card title="Order status" icon={Package} flush>
              {!statuses.length ? <EmptyState icon={Package} text="No orders" /> : statuses.map(s => (
                <div key={s.status} className="list-row">
                  <span className="w-32 shrink-0"><StatusBadge status={s.status} /></span>
                  <span className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
                    <span className="block h-full rounded-full bg-primary" style={{ width: `${(s.count / totalOrders) * 100}%` }} />
                  </span>
                  <span className="w-10 shrink-0 text-right font-bold text-slate-900">{s.count}</span>
                </div>
              ))}
            </Card>

            <Card title="Top products" icon={Trophy} flush>
              {!products.length ? <EmptyState icon={Trophy} text="No sales" /> : products.map(p => (
                <div key={p.id} className="list-row">
                  <span className="min-w-0 flex-1 truncate font-medium text-slate-900" title={p.name}>{p.name}</span>
                  <span className="shrink-0 text-slate-500">{p.totalQty} sold</span>
                  <span className="w-20 shrink-0 text-right font-semibold text-slate-900">{rupees(p.totalRevenue)}</span>
                </div>
              ))}
            </Card>
          </div>
        </>}
      </div>
    </div>
  );
}
