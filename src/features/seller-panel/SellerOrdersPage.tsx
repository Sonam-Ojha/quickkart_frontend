import { useCallback, useEffect, useState } from 'react';
import { Loader2, AlertCircle, Check, X, Package, Clock, Bike, MapPin, Phone, IndianRupee, RefreshCw } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { sellerApi, SellerOrder, OrderGroup } from './api';

const rs = (n: number) => `₹${Number(n).toLocaleString('en-IN')}`;
const TABS: { key: OrderGroup; label: string }[] = [
  { key: 'new', label: 'New' },
  { key: 'preparing', label: 'Packing' },
  { key: 'onTheWay', label: 'On the way' },
  { key: 'done', label: 'Done' },
];
const when = (iso: string) => new Date(iso).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

function OrderCard({ order, onChanged }: { order: SellerOrder; onChanged: () => void }) {
  const [busy, setBusy] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true); setError('');
    try { await fn(); onChanged(); }
    catch (err: any) { setError(err?.response?.data?.message ?? 'Something went wrong'); setBusy(false); }
  };

  const addr = order.address;
  const line = addr ? [addr.line1, addr.line2, addr.city, addr.pincode].filter(Boolean).join(', ') : null;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="font-bold text-slate-900">Order #{order.id}</div>
          <div className="text-xs text-slate-500">{when(order.created_at)} · {order.payment?.gateway === 'cod' ? 'Cash on delivery' : 'Paid online'}</div>
        </div>
        <div className="text-right">
          <div className="font-bold text-slate-900">{rs(order.total)}</div>
          {order.readyAt && <span className="text-[11px] font-semibold text-green-600">Ready</span>}
        </div>
      </div>

      <div className="mt-3 border-t border-slate-100 pt-3 space-y-1.5">
        {order.items.map(it => (
          <div key={it.id} className="flex items-center gap-2 text-sm">
            <img src={it.product?.imageUrl ?? ''} alt="" className="w-8 h-8 rounded object-cover bg-slate-50 border border-slate-100" />
            <span className="flex-1 text-slate-700">{it.product?.name ?? it.itemName}{it.product?.unit ? ` · ${it.product.unit}` : ''}</span>
            <span className="font-semibold text-slate-600">× {it.quantity}</span>
          </div>
        ))}
      </div>

      {(order.status === 'confirmed' || order.status === 'preparing' || order.status === 'out_for_delivery') && (
        <div className="mt-3 rounded-xl bg-slate-50 border border-slate-100 p-3 text-sm space-y-1">
          {order.customer && <div className="flex items-center gap-1.5 text-slate-600"><Phone size={13} /> {order.customer.name} · {addr?.phone ?? order.customer.mobile ?? '—'}</div>}
          {line && <div className="flex items-start gap-1.5 text-slate-600"><MapPin size={13} className="mt-0.5" /> {line}</div>}
          <div className="flex items-center gap-1.5 text-teal-700"><Bike size={13} /> A Jhatpats rider will pick this up.</div>
        </div>
      )}

      {order.status === 'cancelled' && order.cancelReason && (
        <p className="mt-2 text-xs text-red-600">Cancelled: {order.cancelReason}</p>
      )}
      {error && <div className="flex items-center gap-1.5 mt-2 text-xs text-red-600"><AlertCircle size={13} />{error}</div>}

      {order.status === 'pending' && (
        rejecting ? (
          <div className="mt-3 space-y-2">
            <textarea value={reason} onChange={e => setReason(e.target.value)} rows={2} autoFocus placeholder="Why can't you take this order? e.g. items out of stock"
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-red-300 focus:ring-2 focus:ring-red-100" />
            <div className="flex gap-2">
              <Button size="sm" variant="destructive" disabled={busy || !reason.trim()} onClick={() => run(() => sellerApi.reject(order.id, reason.trim()))}>Reject order</Button>
              <Button size="sm" variant="ghost" onClick={() => setRejecting(false)}>Back</Button>
            </div>
          </div>
        ) : (
          <div className="mt-3 flex gap-2">
            <Button size="sm" className="flex-1" disabled={busy} onClick={() => run(() => sellerApi.accept(order.id))}>
              {busy ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />} Accept
            </Button>
            <Button size="sm" variant="outline" disabled={busy} onClick={() => setRejecting(true)}><X size={14} /> Reject</Button>
          </div>
        )
      )}
      {(order.status === 'confirmed' || order.status === 'preparing') && !order.readyAt && (
        <div className="mt-3 flex gap-2">
          {order.status === 'confirmed' && (
            <Button size="sm" variant="outline" disabled={busy} onClick={() => run(() => sellerApi.packing(order.id))}><Package size={14} /> Start packing</Button>
          )}
          <Button size="sm" className="flex-1" disabled={busy} onClick={() => run(() => sellerApi.ready(order.id))}>
            {busy ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />} Mark packed & ready
          </Button>
        </div>
      )}
    </div>
  );
}

/** Seller panel: incoming orders to accept, pack and hand to the rider. */
export function SellerOrdersPage() {
  const [tab, setTab] = useState<OrderGroup>('new');
  const [orders, setOrders] = useState<SellerOrder[]>([]);
  const [counts, setCounts] = useState<Record<OrderGroup, number | null>>({ new: 0, preparing: 0, onTheWay: 0, done: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async (group: OrderGroup) => {
    setError('');
    try {
      const r = await sellerApi.orders(group);
      setOrders(r.orders);
      setCounts(r.counts);
    } catch (err: any) {
      setError(err?.response?.data?.message ?? 'Could not load orders');
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { setLoading(true); load(tab); }, [tab, load]);
  // New orders arrive while the shop is open — poll so they appear without a reload.
  useEffect(() => { const t = setInterval(() => load(tab), 15000); return () => clearInterval(t); }, [tab, load]);

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <div className="flex gap-1 bg-white border border-slate-200 rounded-xl p-1 overflow-x-auto">
          {TABS.map(t => (
            <button key={t.key} onClick={() => setTab(t.key)}
              className={`px-3 py-1.5 rounded-lg text-sm font-semibold whitespace-nowrap ${tab === t.key ? 'bg-[#EA580C] text-white' : 'text-slate-600 hover:bg-slate-50'}`}>
              {t.label}{counts[t.key] ? ` (${counts[t.key]})` : ''}
            </button>
          ))}
        </div>
        <Button variant="outline" size="sm" className="ml-auto" onClick={() => load(tab)}><RefreshCw size={14} /> Refresh</Button>
      </div>

      {error && <div className="flex items-center gap-2 p-3 mb-4 bg-red-50 border border-red-100 rounded-xl text-sm text-red-600"><AlertCircle size={14} />{error}</div>}

      {loading ? (
        <div className="flex items-center justify-center py-16 text-slate-400"><Loader2 size={20} className="animate-spin mr-2" /> Loading...</div>
      ) : orders.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-10 text-center">
          <Clock size={28} className="mx-auto text-slate-300" />
          <p className="font-semibold text-slate-700 mt-2">{tab === 'new' ? 'No new orders right now' : 'Nothing here'}</p>
          {tab === 'new' && <p className="text-sm text-slate-500 mt-1">Keep the shop open — new orders will show up here.</p>}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {orders.map(o => <OrderCard key={o.id} order={o} onChanged={() => load(tab)} />)}
        </div>
      )}
    </div>
  );
}
