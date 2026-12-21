import { Wallet, CheckCircle2, Clock, AlertTriangle } from 'lucide-react';
import { PayoutLedger, rupees, shortDate, METHOD_LABEL } from './types';

/**
 * Read-only payout statement for a partner (restaurant or seller): what
 * Jhatpats owes right now, past payouts and per-order settlement.
 */
export function PayoutLedgerView({ data, salesLabel = 'Item sales', onAddBank }: {
  data: PayoutLedger; salesLabel?: string; onAddBank?: () => void;
}) {
  const { due } = data;
  return (
    <div className="space-y-4">
      {!data.bankReady && (
        <div className="flex flex-wrap items-center gap-3 p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900">
          <AlertTriangle size={18} className="shrink-0" />
          <p className="text-sm flex-1 min-w-[200px]">Add your bank account or UPI ID so Jhatpats can send your payouts.</p>
          {onAddBank && <button onClick={onAddBank} className="text-sm font-bold underline">Add payout account</button>}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="md:col-span-2 rounded-2xl border border-orange-100 bg-orange-50 p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#C2410C]"><Clock size={16} /> Due to you (not paid yet)</div>
          <div className="mt-1 text-3xl font-bold text-slate-900">{rupees(due.share)}</div>
          <div className="text-xs text-slate-500 mt-0.5">
            {due.orders} delivered order{due.orders === 1 ? '' : 's'}{due.since ? ` since ${shortDate(due.since)}` : ''}
          </div>
          <div className="mt-4 space-y-1.5 text-sm max-w-sm">
            <div className="flex justify-between"><span className="text-slate-600">{salesLabel}</span><span className="font-semibold">{rupees(due.itemsTotal)}</span></div>
            <div className="flex justify-between"><span className="text-slate-600">Jhatpats commission</span><span className="font-semibold text-red-600">− {rupees(due.commission)}</span></div>
            <div className="flex justify-between pt-1.5 border-t border-orange-200"><span className="font-bold">You get</span><span className="font-bold text-[#15803D]">{rupees(due.share)}</span></div>
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-600"><Wallet size={16} /> Paid to you so far</div>
          <div className="mt-1 text-2xl font-bold text-slate-900">{rupees(data.paidTotal)}</div>
          <div className="text-xs text-slate-500 mt-0.5">{data.payouts.length} payout{data.payouts.length === 1 ? '' : 's'}</div>
          <p className="text-xs text-slate-500 mt-4">Commission: {data.commissionPct}% of the item price. Delivery and handling charges are Jhatpats'. Same for cash and online orders.</p>
        </div>
      </div>

      <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <h3 className="font-bold text-slate-900 px-5 py-3 border-b border-slate-100">Payouts</h3>
        {data.payouts.length === 0 ? (
          <p className="text-sm text-slate-400 px-5 py-6 text-center">No payouts yet.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {data.payouts.map(p => (
              <div key={p.id} className="px-5 py-3 flex flex-wrap items-center gap-x-4 gap-y-1">
                <CheckCircle2 size={18} className="text-[#16A34A] shrink-0" />
                <div className="flex-1 min-w-[180px]">
                  <div className="text-sm font-semibold text-slate-800">{rupees(p.amount)} · {METHOD_LABEL[p.method]}</div>
                  <div className="text-xs text-slate-500">
                    {shortDate(p.created_at)} · {p.orderCount} order{p.orderCount === 1 ? '' : 's'} ({shortDate(p.periodFrom)} – {shortDate(p.periodTo)})
                    {p.reference ? ` · Ref ${p.reference}` : ''}
                  </div>
                </div>
                <div className="text-xs text-slate-500 text-right">
                  Sales {rupees(p.itemsTotal)} · Commission {rupees(p.commission)}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <h3 className="font-bold text-slate-900 px-5 py-3 border-b border-slate-100">Delivered orders</h3>
        {data.orders.length === 0 ? (
          <p className="text-sm text-slate-400 px-5 py-6 text-center">No delivered orders yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500 uppercase tracking-wide">
                <tr>
                  <th className="text-left px-5 py-2 font-semibold">Order</th>
                  <th className="text-left px-3 py-2 font-semibold">Date</th>
                  <th className="text-right px-3 py-2 font-semibold">Sales</th>
                  <th className="text-right px-3 py-2 font-semibold">Commission</th>
                  <th className="text-right px-3 py-2 font-semibold">Your share</th>
                  <th className="text-left px-5 py-2 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.orders.map(o => (
                  <tr key={o.id}>
                    <td className="px-5 py-2 font-semibold text-slate-800">#{o.id}</td>
                    <td className="px-3 py-2 text-slate-600 whitespace-nowrap">{shortDate(o.date)}</td>
                    <td className="px-3 py-2 text-right">{rupees(o.itemsTotal)}</td>
                    <td className="px-3 py-2 text-right text-red-600">− {rupees(o.commission)} <span className="text-slate-400 text-xs">({o.commissionPct}%)</span></td>
                    <td className="px-3 py-2 text-right font-semibold">{rupees(o.share)}</td>
                    <td className="px-5 py-2">
                      {o.paid
                        ? <span className="inline-flex px-2 py-0.5 rounded-full text-xs font-semibold bg-green-50 text-green-700">Paid</span>
                        : <span className="inline-flex px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700">Due</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
