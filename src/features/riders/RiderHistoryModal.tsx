import React, { useState, useEffect } from 'react';
import { X, Loader2, AlertCircle } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { riderApi, Rider, RiderHistory } from './api';

const FILTERS = [
  { key: '', label: 'All' },
  { key: 'active', label: 'Active' },
  { key: 'delivered', label: 'Delivered' },
  { key: 'cancelled', label: 'Cancelled' },
];

const STATUS_BADGE: Record<string, string> = {
  delivered: 'bg-green-50 text-green-700',
  cancelled: 'bg-red-50 text-red-600',
};

const money = (n: number) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
const when = (d: string | null) => (d ? new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—');
const label = (s: string) => s.replace(/_/g, ' ').replace(/^./, c => c.toUpperCase());

function Stat({ title, value }: { title: string; value: string | number }) {
  return (
    <div className="bg-slate-50 rounded-xl px-3 py-2">
      <div className="text-[11px] text-slate-500">{title}</div>
      <div className="font-semibold text-slate-800">{value}</div>
    </div>
  );
}

/** Every order that has come to one rider: totals on top, newest first below. */
export function RiderHistoryModal({ rider, onClose }: { rider: Rider; onClose: () => void }) {
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<RiderHistory | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let live = true;
    setLoading(true); setError('');
    riderApi.history(rider.id, { status: status || undefined, page, limit: 15 })
      .then(d => { if (live) setData(d); })
      .catch(e => { if (live) setError(e?.response?.data?.message ?? 'Could not load history'); })
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [rider.id, status, page]);

  const s = data?.summary;

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-xl" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between p-5 border-b border-slate-100">
          <div>
            <h2 className="font-semibold text-lg text-slate-800">{rider.name} — order history</h2>
            <p className="text-xs text-slate-500">{rider.mobile}</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400"><X size={16} /></button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          {s && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <Stat title="Orders assigned" value={s.assigned} />
              <Stat title="Delivered" value={s.delivered} />
              <Stat title="Cancelled" value={s.cancelled} />
              <Stat title="Active now" value={s.active} />
              <Stat title="Earned" value={money(s.earnings)} />
              <Stat title="Cash collected" value={money(s.cashCollected)} />
              <Stat title="Sales delivered" value={money(s.sales)} />
              <Stat title="Offers rejected / missed" value={`${s.offers.rejected} / ${s.offers.expired}`} />
            </div>
          )}

          <div className="flex gap-2 flex-wrap">
            {FILTERS.map(f => (
              <button key={f.key} onClick={() => { setStatus(f.key); setPage(1); }}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border ${status === f.key ? 'bg-[#EA580C] text-white border-[#EA580C]' : 'bg-white text-slate-600 border-slate-200'}`}>
                {f.label}
              </button>
            ))}
          </div>

          {error && <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-100 rounded-lg text-sm text-red-600"><AlertCircle size={14} />{error}</div>}

          {loading ? (
            <div className="flex justify-center py-12"><Loader2 className="animate-spin text-slate-400" /></div>
          ) : !data || data.orders.length === 0 ? (
            <div className="text-center text-sm text-slate-400 py-12">No orders yet</div>
          ) : (
            <div className="overflow-x-auto border border-slate-100 rounded-xl">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-[11px] uppercase text-slate-500">
                  <tr>
                    <th className="text-left px-3 py-2">Order</th>
                    <th className="text-left px-3 py-2">Customer</th>
                    <th className="text-left px-3 py-2">Pickup</th>
                    <th className="text-left px-3 py-2">Amount</th>
                    <th className="text-left px-3 py-2">Payment</th>
                    <th className="text-left px-3 py-2">Earned</th>
                    <th className="text-left px-3 py-2">Status</th>
                    <th className="text-left px-3 py-2">Time</th>
                  </tr>
                </thead>
                <tbody>
                  {data.orders.map(o => (
                    <tr key={o.id} className="border-t border-slate-50">
                      <td className="px-3 py-2 font-medium">#{o.id}<div className="text-[10px] text-slate-400">{o.orderType}</div></td>
                      <td className="px-3 py-2">{o.customerName ?? '—'}<div className="text-[10px] text-slate-400">{o.customerMobile}</div></td>
                      <td className="px-3 py-2">{o.pickupName ?? '—'}</td>
                      <td className="px-3 py-2">{money(o.total)}</td>
                      <td className="px-3 py-2">
                        {o.paymentMethod ? o.paymentMethod.toUpperCase() : '—'}
                        <div className="text-[10px] text-slate-400">
                          {o.paymentMethod === 'cod' && o.status === 'delivered' ? (o.cashCollected ? 'cash collected' : 'cash pending') : o.paymentStatus}
                        </div>
                      </td>
                      <td className="px-3 py-2">{o.status === 'delivered' ? money(o.earning) : '—'}</td>
                      <td className="px-3 py-2">
                        <span className={`px-2 py-0.5 rounded-full text-[11px] ${STATUS_BADGE[o.status] ?? 'bg-amber-50 text-amber-700'}`}>{label(o.status)}</span>
                      </td>
                      <td className="px-3 py-2 text-xs text-slate-500">{when(o.deliveredAt ?? o.assignedAt ?? o.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {data && data.pages > 1 && (
            <div className="flex items-center justify-between">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</Button>
              <span className="text-xs text-slate-500">Page {data.page} of {data.pages} · {data.total} orders</span>
              <Button variant="outline" size="sm" disabled={page >= data.pages} onClick={() => setPage(p => p + 1)}>Next</Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
