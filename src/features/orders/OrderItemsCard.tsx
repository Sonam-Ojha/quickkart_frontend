import { useState } from 'react';
import { Minus, Plus, ShoppingBag } from 'lucide-react';
import { Card } from '../../components/common/Card';
import { Modal } from '../../components/common/Modal';
import { Button } from '../../components/ui/button';
import { rupees } from '../../lib/utils';
import { RefundButton } from '../payments/RefundButton';
import { orderApi, type Order, type OrderItem } from './api';
import { billLines, paymentText } from './bill';
import type { OrderActions } from './orderActions';

const nameOf = (item: OrderItem) => item.product?.name ?? item.itemName ?? 'Item';

/** Items, bill and payment. Before the rider leaves, an item that is not available can be reduced or removed. */
export function OrderItemsCard({ order, actions }: { order: Order; actions: OrderActions }) {
  const [changing, setChanging] = useState<OrderItem | null>(null);
  const [quantity, setQuantity] = useState(0);
  const items = order.items ?? [];
  const canChange = actions.canEdit && ['pending', 'confirmed', 'preparing'].includes(order.status);
  // The last item can't go: that is a cancelled order.
  const least = items.length > 1 ? 0 : 1;
  const back = changing ? changing.unitPrice * (changing.quantity - quantity) : 0;

  return (
    <Card title={items.length ? `Items (${items.length})` : 'Bill'} icon={ShoppingBag} flush>
      {items.map(item => (
        <div key={item.id} className="list-row">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-slate-100 text-slate-400">
            {item.product?.imageUrl
              ? <img src={item.product.imageUrl} alt="" className="h-full w-full object-cover" />
              : <ShoppingBag size={16} aria-hidden="true" />}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-medium text-slate-900">{nameOf(item)}</span>
            <span className="text-slate-600">{item.quantity} × {rupees(item.unitPrice)}</span>
          </span>
          {canChange && item.quantity > least && (
            <Button size="sm" variant="outline" aria-label={`Reduce ${nameOf(item)}`} disabled={actions.busy !== null} onClick={() => { setChanging(item); setQuantity(least ? item.quantity - 1 : 0); }}>Reduce</Button>
          )}
          <span className="w-16 shrink-0 text-right font-semibold text-slate-900">{rupees(item.total)}</span>
        </div>
      ))}
      <dl className="space-y-2 border-t border-slate-200 px-4 py-3 text-sm sm:px-5">
        {billLines(order).map(([label, value]) => (
          <div key={label} className="flex justify-between">
            <dt className="text-slate-600">{label}</dt>
            <dd className={value < 0 ? 'font-medium text-green-700' : 'font-medium text-slate-900'}>{rupees(value)}</dd>
          </div>
        ))}
        <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold text-slate-900"><dt>Total</dt><dd>{rupees(order.total)}</dd></div>
        {order.payment && <div className="flex min-h-8 items-center justify-between gap-2">
          <dt className="text-slate-600">Payment</dt>
          <dd className="flex items-center gap-2 font-medium text-slate-900">
            {order.refundDue ? `${rupees(order.refundDue)} refund due` : paymentText(order)}
            <RefundButton paymentId={order.payment.id} due={order.refundDue} orderId={order.id} customer={order.customer?.name} />
          </dd>
        </div>}
      </dl>

      {changing && (
        <Modal title="Item not available?" saving={actions.busy !== null} submitLabel={quantity ? 'Save' : 'Remove item'} onClose={() => setChanging(null)}
          onSubmit={async () => { await actions.run(order.id, () => orderApi.reduceItem(order.id, changing.id, quantity), 'Could not change the item. Try again.'); setChanging(null); }}>
          <p className="text-sm font-medium text-slate-900">{nameOf(changing)}</p>
          <div className="flex items-center gap-4">
            <span className="flex-1 text-sm text-slate-700">How many can you send?</span>
            <Button type="button" variant="outline" size="icon" aria-label="Less" disabled={quantity <= least} onClick={() => setQuantity(q => q - 1)}><Minus size={16} aria-hidden="true" /></Button>
            <output className="w-6 text-center text-lg font-bold text-slate-900">{quantity}</output>
            <Button type="button" variant="outline" size="icon" aria-label="More" disabled={quantity >= changing.quantity - 1} onClick={() => setQuantity(q => q + 1)}><Plus size={16} aria-hidden="true" /></Button>
          </div>
          <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">The bill goes down by <b>{rupees(back)}</b>. The customer gets a message.</p>
        </Modal>
      )}
    </Card>
  );
}
