import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Bike, CircleAlert, ExternalLink, LocateFixed, MapPinOff, Phone, RefreshCw, ShoppingBag, Wifi, WifiOff } from 'lucide-react';
import { Card } from '../../components/common/Card';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorNote } from '../../components/common/ErrorNote';
import { PageHeader } from '../../components/common/PageHeader';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Button } from '../../components/ui/button';
import { cn, formatDateTime, timeAgo } from '../../lib/utils';
import { riderApi, type Rider } from '../riders/api';

const REFRESH_MS = 30_000;
// The rider app sends its location every 10 seconds while the rider is online.
// Nothing for two minutes means the app is closed or its GPS is off.
const LIVE_MS = 2 * 60_000;

const hasLocation = (r: Rider) => r.currentLat != null && r.currentLng != null;
const isLive = (r: Rider) =>
  r.isOnline && hasLocation(r) && !!r.locationUpdatedAt && Date.now() - new Date(r.locationUpdatedAt).getTime() < LIVE_MS;
// Live first, then online, then everyone else.
const rank = (r: Rider) => (isLive(r) ? 0 : r.isOnline ? 1 : 2);

function RiderPanel({ rider }: { rider: Rider }) {
  const live = isLive(rider);
  const { data: orders, isError } = useQuery({
    queryKey: ['rider-active-orders', rider.id],
    queryFn: () => riderApi.history(rider.id, { status: 'active', limit: 5 }).then(r => r.orders),
    refetchInterval: REFRESH_MS,
  });
  // 4 decimals is about 11 m: the map reloads when the rider moves, not on GPS noise.
  const point = hasLocation(rider) ? `${Number(rider.currentLat).toFixed(4)},${Number(rider.currentLng).toFixed(4)}` : null;

  return (
    <Card title={rider.name} icon={Bike} flush action={<StatusBadge status={rider.isOnline ? 'online' : 'offline'} />}>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 text-sm sm:px-5 [&_svg]:shrink-0">
        <a href={`tel:${rider.mobile}`} className="flex items-center gap-2 font-medium text-slate-700 hover:underline">
          <Phone size={16} className="text-slate-500" aria-hidden="true" />{rider.mobile}
        </a>
        <span className="flex flex-wrap items-center gap-2 text-slate-700">
          <ShoppingBag size={16} className="text-slate-500" aria-hidden="true" />
          {isError ? 'Orders did not load' : !orders ? '…' : !orders.length ? 'No order now' : orders.map(o => (
            <Link key={o.id} to={`/orders?id=${o.id}`} className="font-semibold text-primary-dark hover:underline">Order #{o.id}</Link>
          ))}
        </span>
        {point && (
          <a href={`https://www.google.com/maps/search/?api=1&query=${point}`} target="_blank" rel="noreferrer"
            className="flex items-center gap-2 font-semibold text-primary-dark hover:underline sm:ml-auto">
            <ExternalLink size={16} aria-hidden="true" />Open in Maps
          </a>
        )}
      </div>

      {point && (
        <p className={cn('flex items-center gap-2 border-t px-4 py-2.5 text-sm font-medium sm:px-5',
          live ? 'border-green-100 bg-green-50 text-green-800' : 'border-amber-200 bg-amber-50 text-amber-900')}>
          {live ? <LocateFixed size={16} className="shrink-0" aria-hidden="true" /> : <CircleAlert size={16} className="shrink-0" aria-hidden="true" />}
          {live ? 'Live location'
            : `Old location${rider.locationUpdatedAt ? `: ${formatDateTime(rider.locationUpdatedAt)}` : ''}${rider.isOnline ? '. App closed or GPS off' : ''}`}
        </p>
      )}

      {point
        ? <iframe key={rider.id} title={`Map: ${rider.name}`} className="block h-[22rem] w-full border-0 lg:h-[30rem]"
            src={`https://maps.google.com/maps?q=${point}&z=15&output=embed`} allowFullScreen />
        : <div className="border-t border-slate-100"><EmptyState icon={MapPinOff} text="No location yet" /></div>}
    </Card>
  );
}

export function LiveTrackingPage() {
  const [picked, setPicked] = useState<number | null>(null);
  const panel = useRef<HTMLDivElement>(null);

  const { data, isError, isFetching, refetch } = useQuery({
    queryKey: ['tracking-riders'],
    queryFn: () => riderApi.getAll(),
    staleTime: 0,
    refetchInterval: REFRESH_MS,
  });

  // Riders who can't take orders (KYC pending, suspended…) are not tracked.
  const riders = (data ?? []).filter(r => r.status === 'active' || r.isOnline)
    .sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));
  // Until someone is picked, show the first rider, so the map is there at once.
  const selected = riders.find(r => r.id === picked) ?? riders[0];

  // Hold on to the first rider shown: a refresh must not swap the map under the reader.
  const firstId = riders[0]?.id;
  useEffect(() => { if (picked === null && firstId) setPicked(firstId); }, [picked, firstId]);

  const pick = (id: number) => {
    setPicked(id);
    // On a phone the map is below the list.
    if (window.matchMedia('(max-width: 1023px)').matches) requestAnimationFrame(() => panel.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  const online = riders.filter(r => r.isOnline).length;
  const count = (n: number) => (data ? n : '—');

  return (
    <div>
      <PageHeader title="Live Tracking" action={
        <Button variant="outline" onClick={() => refetch()} disabled={isFetching}>
          <RefreshCw size={16} className={cn(isFetching && 'animate-spin')} aria-hidden="true" /> Refresh
        </Button>
      } />

      {isError && <ErrorNote className="mb-4">Riders did not refresh</ErrorNote>}

      <div className="mb-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
        <StatCard label="Online" icon={Wifi} value={count(online)} />
        <StatCard label="Offline" icon={WifiOff} value={count(riders.length - online)} />
        <StatCard label="Live location" icon={LocateFixed} value={count(riders.filter(isLive).length)} className="col-span-2 sm:col-span-1" />
      </div>

      {!data ? !isError && <div className="card h-72 animate-pulse bg-slate-50" role="status" aria-label="Loading" />
        : !riders.length ? <div className="card"><EmptyState icon={Bike} text="No active riders" /></div> : (
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-3">
          <Card title="Riders" icon={Bike} flush>
            <div className="max-h-[20rem] overflow-y-auto lg:max-h-[36rem]">
              {riders.map(r => (
                <button key={r.id} type="button" aria-pressed={r.id === selected?.id} onClick={() => pick(r.id)}
                  className={cn('list-row list-row-link border-l-4 border-l-transparent', r.id === selected?.id && 'border-l-primary bg-primary-soft')}>
                  <span className={cn('h-2.5 w-2.5 shrink-0 rounded-full', r.isOnline ? 'bg-green-600' : 'bg-slate-300')}>
                    <span className="sr-only">{r.isOnline ? 'Online' : 'Offline'}</span>
                  </span>
                  <span className="min-w-0 flex-1 truncate font-semibold text-slate-900">{r.name}</span>
                  <span className={cn('shrink-0', isLive(r) ? 'font-semibold text-green-700' : r.isOnline ? 'font-medium text-amber-800' : 'text-slate-500')}>
                    {isLive(r) ? 'Live' : hasLocation(r) && r.locationUpdatedAt ? timeAgo(r.locationUpdatedAt) : 'No location'}
                  </span>
                </button>
              ))}
            </div>
          </Card>
          <div ref={panel} className="scroll-mt-4 lg:col-span-2">{selected && <RiderPanel key={selected.id} rider={selected} />}</div>
        </div>
      )}
    </div>
  );
}
