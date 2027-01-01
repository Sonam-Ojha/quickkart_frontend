import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Clock, Loader2, Printer, UtensilsCrossed } from 'lucide-react';
import { Modal } from '../../components/common/Modal';
import { Button } from '../../components/ui/button';
import { usePermission } from '../../hooks/usePermission';
import { cn, rupees, serverMessage } from '../../lib/utils';
import { orderApi, type Order, type OrderStatus, type OrderType } from './api';

// What the list, the live board and the order panel share.

export const TYPES: Record<OrderType, string> = { grocery: 'Grocery', food: 'Food', print: 'Print' };

/** "In progress" is three statuses to the server. */
export const IN_PROGRESS: OrderStatus[] = ['confirmed', 'preparing', 'out_for_delivery'];

// The one next step of an open order.
const NEXT: Partial<Record<OrderStatus, { status: OrderStatus; label: string }>> = {
  pending:          { status: 'confirmed',        label: 'Confirm order' },
  confirmed:        { status: 'preparing',        label: 'Start preparing' },
  preparing:        { status: 'out_for_delivery', label: 'Out for delivery' },
  out_for_delivery: { status: 'delivered',        label: 'Mark delivered' },
};
export const isOpen = (order: Order) => order.status in NEXT;

const CANCEL_REASONS = ['Item is out of stock', 'Customer asked to cancel', 'Customer did not answer', 'Address is too far', 'No rider available'];

export function TypeTag({ type }: { type?: OrderType }) {
  if (type !== 'food' && type !== 'print') return null;
  const Icon = type === 'food' ? UtensilsCrossed : Printer;
  return <span className="tag bg-primary-soft text-primary-dark"><Icon size={12} aria-hidden="true" />{TYPES[type]}</span>;
}

export function LateTag({ late }: { late?: string | null }) {
  return late ? <span className="tag bg-red-50 text-red-700"><Clock size={12} aria-hidden="true" />{late}</span> : null;
}

/** Changes orders and keeps every screen that shows them up to date. Render `dialog` once in the page. */
export function useOrderActions() {
  const { can } = usePermission();
  const queryClient = useQueryClient();
  /** Order being changed now, or 'many'. */
  const [busy, setBusy] = useState<number | 'many' | null>(null);
  const [error, setError] = useState('');
  const [asking, setAsking] = useState<{ order: Order; to: 'cancelled' | 'delivered' } | null>(null);
  const [reason, setReason] = useState('');
  const [other, setOther] = useState('');

  // An action can also return a text: what went wrong although the server answered.
  const run = async (who: number | 'many', action: () => Promise<unknown>, fallback = 'Could not update the order. Try again.') => {
    setBusy(who); setError('');
    let problem: unknown;
    try { problem = await action(); }
    catch (e) { problem = serverMessage(e, fallback); }
    const ok = typeof problem !== 'string';
    if (!ok) setError(problem as string);
    // Also after a failure: it usually means the order has moved on meanwhile.
    await Promise.all(['orders', 'dashboard', 'dashboard-todo', 'payments'].map(key => queryClient.invalidateQueries({ queryKey: [key] })));
    setBusy(null);
    return ok;
  };

  const why = reason === 'Other' ? other.trim() : reason;
  const submit = async () => {
    if (!asking) return;
    await run(asking.order.id, () => orderApi.updateStatus(asking.order.id, asking.to, asking.to === 'cancelled' ? why : undefined));
    setAsking(null);
  };

  return {
    canEdit: can('orders.edit'),
    busy,
    error,
    run,
    /** Moves the order one step on. Delivered can't be undone, so that one asks first. */
    next: (order: Order) => {
      const step = NEXT[order.status];
      if (step?.status === 'delivered') setAsking({ order, to: 'delivered' });
      else if (step) run(order.id, () => orderApi.updateStatus(order.id, step.status));
    },
    cancel: (order: Order) => { setReason(''); setOther(''); setAsking({ order, to: 'cancelled' }); },
    confirmMany: (orders: Order[]) => run('many', async () => {
      const failed: number[] = [];
      for (const o of orders) await orderApi.updateStatus(o.id, 'confirmed').catch(() => failed.push(o.id));
      if (failed.length) return `Not confirmed: ${failed.map(id => `#${id}`).join(', ')}`;
    }),
    dialog: asking && (
      <Modal title={asking.to === 'cancelled' ? `Cancel order #${asking.order.id}?` : `Order #${asking.order.id} delivered?`}
        danger={asking.to === 'cancelled'} saving={busy !== null} canSubmit={asking.to === 'delivered' || !!why}
        closeLabel="No" submitLabel={asking.to === 'cancelled' ? 'Yes, cancel' : 'Yes, delivered'} onClose={() => setAsking(null)} onSubmit={submit}>
        <p className="text-sm text-slate-700">{asking.order.customer?.name || 'Customer'} · {rupees(asking.order.total)}. This can't be undone.</p>
        {asking.to === 'cancelled' && <>
          <fieldset className="flex flex-wrap gap-2">
            <legend className="field-label mb-2">Reason (the customer will see it)</legend>
            {[...CANCEL_REASONS, 'Other'].map(r => (
              <button key={r} type="button" aria-pressed={reason === r} onClick={() => setReason(r)} className={cn('chip', reason === r && 'chip-on')}>{r}</button>
            ))}
          </fieldset>
          {reason === 'Other' && <input className="field" autoFocus maxLength={200} aria-label="Reason" placeholder="Write the reason" value={other} onChange={e => setOther(e.target.value)} />}
        </>}
      </Modal>
    ),
  };
}
export type OrderActions = ReturnType<typeof useOrderActions>;

/** The next step as a button. Nothing for a finished order or a role that can only look. */
export function NextButton({ order, actions, size = 'sm', disabled, className }: {
  order: Order; actions: OrderActions; size?: 'sm' | 'md'; disabled?: boolean; className?: string;
}) {
  const step = NEXT[order.status];
  if (!step || !actions.canEdit) return null;
  return (
    <Button size={size} className={className} disabled={disabled || actions.busy !== null} onClick={e => { e.stopPropagation(); actions.next(order); }}>
      {actions.busy === order.id && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}{step.label}
    </Button>
  );
}
