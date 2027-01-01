import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Bike, ClipboardList, History, MapPin, MessageSquareText, Phone, ReceiptText, ShoppingBag, Store, User, UtensilsCrossed } from 'lucide-react';
import { Card } from '../../components/common/Card';
import { Drawer } from '../../components/common/Drawer';
import { ErrorNote } from '../../components/common/ErrorNote';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Button } from '../../components/ui/button';
import { formatDateTime } from '../../lib/utils';
import { riderApi } from '../riders/api';
import { instructionText, orderApi, type Order } from './api';
import { isOpen, LateTag, NextButton, useOrderActions } from './orderActions';
import { OrderItemsCard } from './OrderItemsCard';
import { OrderNotesCard } from './OrderNotesCard';
import { openPrint } from './bill';
import { PrintJobSection } from './PrintJobSection';

function PhoneLink({ number }: { number: string }) {
  return (
    <a href={`tel:${number}`} className="flex shrink-0 items-center gap-2 font-semibold text-primary-dark hover:underline">
      <Phone size={16} aria-hidden="true" />{number}
    </a>
  );
}

function RiderCard({ order, closed, busy, onAssign }: {
  order: Order; closed: boolean; busy: boolean; onAssign: (riderId: number | null) => void;
}) {
  const [picked, setPicked] = useState('');
  const { data: riders = [] } = useQuery({
    queryKey: ['riders', 'active'],
    queryFn: () => riderApi.getAll({ status: 'active' }),
    enabled: !closed,
  });
  const choices = riders.filter(r => r.id !== order.rider?.id).sort((a, b) => Number(b.isOnline) - Number(a.isOnline));

  return (
    <Card title="Rider" icon={Bike}>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        {order.rider
          ? <><span className="font-semibold text-slate-900">{order.rider.name}</span><PhoneLink number={order.rider.mobile} /></>
          : <span className="text-slate-600">{isOpen(order) && order.riderStage === 'offered' ? 'Request sent. Waiting for the rider to accept' : 'No rider yet'}</span>}
      </div>
      {!closed && (
        <form className="mt-3 flex flex-wrap gap-2" onSubmit={e => { e.preventDefault(); if (picked) { onAssign(Number(picked)); setPicked(''); } }}>
          <select aria-label="Choose a rider" className="field w-auto min-w-0 flex-1" value={picked} onChange={e => setPicked(e.target.value)}>
            <option value="">{order.rider ? 'Change rider' : 'Choose a rider'}</option>
            {choices.map(r => <option key={r.id} value={r.id}>{r.name} ({r.isOnline ? 'Online' : 'Offline'})</option>)}
          </select>
          <Button type="submit" variant="outline" disabled={!picked || busy}>Send request</Button>
          {order.rider && <Button type="button" variant="outline" disabled={busy} onClick={() => onAssign(null)}>Remove</Button>}
        </form>
      )}
    </Card>
  );
}

/** Everything about one order, and its next step. */
export function OrderDrawer({ id, preview, onClose }: { id: number; preview?: Order; onClose: () => void }) {
  const actions = useOrderActions();

  const { data: order, isPlaceholderData, isError } = useQuery({
    queryKey: ['orders', 'one', id],
    queryFn: () => orderApi.getById(id),
    placeholderData: preview,
    staleTime: 0,
    refetchInterval: 15_000,
  });

  const closed = !order || !isOpen(order);
  const food = order?.orderType === 'food' ? order.restaurant : null;

  return (
    <Drawer title={`Order #${id}`} badge={order && <><StatusBadge status={order.status} /><LateTag late={order.late} /></>} onClose={onClose}
      footer={order && !closed && actions.canEdit && <>
        <Button variant="outline" className="border-red-300 text-red-700 hover:bg-red-50" disabled={actions.busy !== null} onClick={() => actions.cancel(order)}>Cancel order</Button>
        {/* The full order has to be here first: a list row can be old. */}
        <NextButton order={order} actions={actions} size="md" disabled={isPlaceholderData} className="flex-1" />
      </>}>
      {(actions.error || isError) && <ErrorNote>{actions.error || 'This order did not load'}</ErrorNote>}
      {!order && !isError && <div className="card h-48 animate-pulse" role="status" aria-label="Loading" />}

      {order && <>
        {food && (
          <Card title="Restaurant" icon={UtensilsCrossed}>
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="font-semibold text-slate-900">{food.name}</span>
              {food.phone && <PhoneLink number={food.phone} />}
            </div>
            {food.address && <p className="mt-1 text-sm text-slate-600">{food.address}</p>}
            {order.status === 'pending' && <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm font-medium text-amber-900">Call the restaurant first, then confirm.</p>}
          </Card>
        )}

        {order.orderType === 'print' && order.printJob && <PrintJobSection job={order.printJob} />}
        {!isPlaceholderData && <OrderItemsCard order={order} actions={actions} />}
        <div className="flex gap-3">
          <Button variant="outline" className="flex-1" onClick={() => openPrint('slip', [id])}><ClipboardList size={16} aria-hidden="true" /> Packing slip</Button>
          <Button variant="outline" className="flex-1" onClick={() => openPrint('bill', [id])}><ReceiptText size={16} aria-hidden="true" /> Bill</Button>
        </div>
        {!isPlaceholderData && <OrderNotesCard order={order} actions={actions} />}

        <Card title="Customer" icon={User}>
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span className="min-w-0 truncate font-semibold text-slate-900">{order.customer?.name || order.customer?.email || '—'}</span>
            {order.customer?.mobile && <PhoneLink number={order.customer.mobile} />}
          </div>
          {order.address && (
            <p className="mt-2 flex items-start gap-2 text-sm text-slate-700">
              <MapPin size={16} className="mt-0.5 shrink-0 text-slate-500" aria-hidden="true" />
              {[order.address.line1, order.address.line2, order.address.city, order.address.pincode].filter(Boolean).join(', ') || '—'}
            </p>
          )}
          {instructionText(order.deliveryInstructions) && (
            <p className="mt-2 flex items-start gap-2 text-sm font-medium text-slate-900">
              <MessageSquareText size={16} className="mt-0.5 shrink-0 text-slate-500" aria-hidden="true" />
              <span className="min-w-0 break-words">{instructionText(order.deliveryInstructions)}</span>
            </p>
          )}
          <p className="mt-2 flex items-center gap-2 text-sm text-slate-700">
            <Store size={16} className="shrink-0 text-slate-500" aria-hidden="true" />{order.store?.name ?? '—'}
          </p>
          {order.customerStats && (
            <p className="mt-2 flex items-center gap-2 text-sm text-slate-700">
              <ShoppingBag size={16} className="shrink-0 text-slate-500" aria-hidden="true" />
              {order.customerStats.orders === 1 ? 'First order' : `${order.customerStats.orders} orders`}{order.customerStats.cancelled > 0 && `, ${order.customerStats.cancelled} cancelled`}
            </p>
          )}
        </Card>

        {!isPlaceholderData && <RiderCard order={order} closed={closed || !actions.canEdit} busy={actions.busy !== null}
          onAssign={riderId => actions.run(id, () => orderApi.assignRider(id, riderId), 'Could not change the rider. Try again.')} />}

        {!!order.timeline?.length && (
          <Card title="History" icon={History} flush>
            {[...order.timeline].sort((a, b) => a.id - b.id).map(t => (
              <div key={t.id} className="list-row flex-wrap">
                <StatusBadge status={t.status} />
                {t.note && <span className="min-w-0 break-words text-slate-600">{t.note}</span>}
                <span className="ml-auto shrink-0 text-slate-500">{[t.actor, formatDateTime(t.createdAt)].filter(Boolean).join(' · ')}</span>
              </div>
            ))}
          </Card>
        )}
      </>}

      {actions.dialog}
    </Drawer>
  );
}
