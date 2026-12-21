import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Loader2, AlertCircle, X, IndianRupee, Landmark, History, Copy, Check, Eye } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { useAuthStore } from '../../store/auth.store';
import { PayoutLedgerView } from '../../components/partner/PayoutLedgerView';
import { PartnerPayout, PayoutLedger, rupees, shortDate, METHOD_LABEL } from '../../components/partner/types';
import { payoutsApi, PartnerBalance } from './api';

type Kind = 'restaurant' | 'seller';
const LABEL = 'text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5 block';

function CopyText({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" title="Copy" className="ml-1 text-slate-400 hover:text-slate-700"
      onClick={async () => { try { await navigator.clipboard.writeText(text); setDone(true); setTimeout(() => setDone(false), 1200); } catch {} }}>
      {done ? <Check size={12} /> : <Copy size={12} />}
    </button>
  );
}

function PayModal({ partner, onClose, onPaid }: { partner: PartnerBalance; onClose: () => void; onPaid: () => void }) {
  const b = partner.bank;
  const [method, setMethod] = useState<'bank' | 'upi' | 'cash' | 'other'>(b.bankAccountNumber ? 'bank' : b.upiId ? 'upi' : 'bank');
  const [reference, setReference] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((method === 'bank' || method === 'upi') && !reference.trim()) { setError('Enter the UTR / transaction reference'); return; }
    setSaving(true); setError('');
    try {
      await payoutsApi.markPaid(partner.partnerType, partner.id, { method, reference, note, expectedAmount: partner.due.share });
      onPaid();
    } catch (err: any) {
      setError(err?.response?.data?.message ?? 'Could not record the payout');
      setSaving(false);
    }
  };

  const Row = ({ label, value }: { label: string; value: string | null }) => value ? (
    <div className="flex justify-between gap-3 text-sm"><span className="text-slate-500">{label}</span><span className="font-semibold text-slate-800 text-right">{value}<CopyText text={value} /></span></div>
  ) : null;

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <form onSubmit={submit} className="bg-white rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        <div className="px-5 py-4 bg-gradient-to-r from-orange-50 to-teal-50 flex items-start justify-between gap-3">
          <div>
            <h2 className="font-bold text-slate-800 text-lg">Record payout — {partner.name}</h2>
            <p className="text-sm text-slate-500">Send the money first, then record it here.</p>
          </div>
          <button type="button" onClick={onClose} className="p-2 rounded-xl hover:bg-white/70 text-slate-400"><X size={18} /></button>
        </div>
        <div className="p-5 space-y-4 overflow-y-auto">
          {error && <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-100 rounded-xl text-sm text-red-600"><AlertCircle size={14} />{error}</div>}
          <div className="rounded-xl bg-orange-50 border border-orange-100 p-4">
            <div className="text-xs font-semibold text-[#C2410C]">Amount to send</div>
            <div className="text-3xl font-bold text-slate-900">{rupees(partner.due.share)}</div>
            <div className="text-xs text-slate-500 mt-1">
              {partner.due.orders} delivered orders · sales {rupees(partner.due.itemsTotal)} − commission {rupees(partner.due.commission)}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-700 mb-1"><Landmark size={15} /> Pay to</div>
            {partner.bankReady ? (<>
              <Row label="Account name" value={b.bankAccountName} />
              <Row label="Account no." value={b.bankAccountNumber} />
              <Row label="IFSC" value={b.bankIfsc} />
              <Row label="Bank" value={b.bankName} />
              <Row label="UPI" value={b.upiId} />
            </>) : <p className="text-sm text-amber-700">The partner hasn't added a bank account or UPI ID yet. Ask them to add it in their panel (Settings → Payout account).</p>}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={LABEL}>Paid by</label>
              <select value={method} onChange={e => setMethod(e.target.value as typeof method)} className="w-full h-10 border border-slate-200 rounded-lg px-3 text-sm bg-white">
                <option value="bank">Bank transfer</option>
                <option value="upi">UPI</option>
                <option value="cash">Cash</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className={LABEL}>UTR / reference{method === 'bank' || method === 'upi' ? ' *' : ''}</label>
              <Input value={reference} onChange={e => setReference(e.target.value)} className="h-10" placeholder="e.g. 412345678901" />
            </div>
          </div>
          <div>
            <label className={LABEL}>Note</label>
            <Input value={note} onChange={e => setNote(e.target.value)} className="h-10" placeholder="Optional" />
          </div>
        </div>
        <div className="px-5 py-3 border-t border-slate-100 flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={saving || partner.due.share <= 0}>{saving && <Loader2 size={14} className="animate-spin" />} Mark {rupees(partner.due.share)} as paid</Button>
        </div>
      </form>
    </div>
  );
}

function LedgerModal({ partner, onClose }: { partner: PartnerBalance; onClose: () => void }) {
  const [data, setData] = useState<PayoutLedger | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    payoutsApi.ledger(partner.partnerType, partner.id).then(setData).catch(err => setError(err?.response?.data?.message ?? 'Could not load'));
  }, [partner]);
  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-slate-50 rounded-2xl w-full max-w-4xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        <div className="px-5 py-4 bg-white border-b border-slate-100 flex items-center justify-between">
          <h2 className="font-bold text-slate-800 text-lg">{partner.name} — statement</h2>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-slate-100 text-slate-400"><X size={18} /></button>
        </div>
        <div className="p-5 overflow-y-auto">
          {error ? <p className="text-sm text-red-600">{error}</p>
            : !data ? <div className="flex items-center justify-center py-10 text-slate-400"><Loader2 size={18} className="animate-spin mr-2" /> Loading...</div>
            : <PayoutLedgerView data={data} salesLabel={partner.partnerType === 'restaurant' ? 'Food sales' : 'Item sales'} />}
        </div>
      </div>
    </div>
  );
}

/** Admin: what Jhatpats owes each restaurant / grocery seller, and recording payouts. */
export function PartnerPayoutsPage() {
  const [params, setParams] = useSearchParams();
  const kind: Kind = params.get('type') === 'restaurant' ? 'restaurant' : 'seller';
  const role = useAuthStore(s => s.user?.role);
  const canPay = role === 'super_admin' || role === 'finance';
  const [rows, setRows] = useState<PartnerBalance[]>([]);
  const [history, setHistory] = useState<PartnerPayout[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [paying, setPaying] = useState<PartnerBalance | null>(null);
  const [viewing, setViewing] = useState<PartnerBalance | null>(null);

  const load = async () => {
    setError('');
    try {
      const [b, h] = await Promise.all([payoutsApi.balances(kind), payoutsApi.history()]);
      setRows(b);
      setHistory(h);
    } catch (err: any) {
      setError(err?.response?.data?.message ?? 'Could not load payouts');
    } finally { setLoading(false); }
  };
  useEffect(() => { setLoading(true); load(); }, [kind]);

  const totalDue = rows.reduce((s, r) => s + r.due.share, 0);
  const commission = rows.reduce((s, r) => s + r.due.commission, 0);

  return (
    <div>
      <PageHeader title="Partner Payouts" subtitle="Item price minus commission goes to the partner. Commission, delivery and handling charges stay with Jhatpats." />
      <div className="flex gap-1 bg-white border border-slate-200 rounded-xl p-1 mb-4 w-fit">
        {(['seller', 'restaurant'] as Kind[]).map(k => (
          <button key={k} onClick={() => setParams(k === 'seller' ? {} : { type: k }, { replace: true })}
            className={`px-4 py-1.5 rounded-lg text-sm font-semibold ${kind === k ? 'bg-[#EA580C] text-white' : 'text-slate-600 hover:bg-slate-50'}`}>
            {k === 'seller' ? 'Grocery sellers' : 'Restaurants'}
          </button>
        ))}
      </div>

      {error && <div className="flex items-center gap-2 p-3 mb-4 bg-red-50 border border-red-100 rounded-xl text-sm text-red-600"><AlertCircle size={14} />{error}</div>}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
        <div className="rounded-2xl bg-white border border-slate-200 p-4">
          <div className="text-xs font-semibold text-slate-500">To pay out now</div>
          <div className="text-2xl font-bold text-slate-900">{rupees(totalDue)}</div>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-4">
          <div className="text-xs font-semibold text-slate-500">Jhatpats commission on these orders</div>
          <div className="text-2xl font-bold text-[#0F766E]">{rupees(commission)}</div>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16 text-slate-400"><Loader2 size={20} className="animate-spin mr-2" /> Loading...</div>
      ) : rows.length === 0 ? (
        <p className="text-sm text-slate-500 bg-white rounded-2xl border border-dashed border-slate-200 p-8 text-center">No {kind === 'seller' ? 'grocery sellers' : 'restaurants'} yet.</p>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-xs text-slate-500 uppercase tracking-wide">
              <tr>
                <th className="text-left px-4 py-2 font-semibold">{kind === 'seller' ? 'Seller' : 'Restaurant'}</th>
                <th className="text-right px-3 py-2 font-semibold">Orders</th>
                <th className="text-right px-3 py-2 font-semibold">Sales</th>
                <th className="text-right px-3 py-2 font-semibold">Commission</th>
                <th className="text-right px-3 py-2 font-semibold">Due</th>
                <th className="text-left px-3 py-2 font-semibold">Payout account</th>
                <th className="text-left px-3 py-2 font-semibold">Last paid</th>
                <th className="px-4 py-2" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map(r => (
                <tr key={r.id} className={r.isActive ? '' : 'opacity-60'}>
                  <td className="px-4 py-2.5 font-semibold text-slate-800">{r.name}<div className="text-xs font-normal text-slate-500">{r.commissionPct}% commission</div></td>
                  <td className="px-3 py-2.5 text-right">{r.due.orders}</td>
                  <td className="px-3 py-2.5 text-right">{rupees(r.due.itemsTotal)}</td>
                  <td className="px-3 py-2.5 text-right text-[#0F766E]">{rupees(r.due.commission)}</td>
                  <td className="px-3 py-2.5 text-right font-bold">{rupees(r.due.share)}</td>
                  <td className="px-3 py-2.5 text-xs">
                    {r.bankReady
                      ? (r.bank.bankAccountNumber ? `${r.bank.bankName ?? 'Bank'} ••••${r.bank.bankAccountNumber.slice(-4)}` : `UPI ${r.bank.upiId}`)
                      : <span className="text-amber-700 font-semibold">Not added</span>}
                  </td>
                  <td className="px-3 py-2.5 text-xs text-slate-500">{r.lastPaidAt ? shortDate(r.lastPaidAt) : '—'}</td>
                  <td className="px-4 py-2.5">
                    <div className="flex justify-end gap-1.5">
                      <Button size="sm" variant="ghost" onClick={() => setViewing(r)}><Eye size={13} /> Statement</Button>
                      {canPay && <Button size="sm" disabled={r.due.share <= 0} onClick={() => setPaying(r)}><IndianRupee size={13} /> Pay</Button>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <section className="mt-6">
        <h2 className="flex items-center gap-2 font-bold text-slate-900 mb-2"><History size={16} /> Recent payouts</h2>
        {history.length === 0 ? <p className="text-sm text-slate-500">None recorded yet.</p> : (
          <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
            {history.slice(0, 30).map(p => (
              <div key={p.id} className="px-4 py-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                <span className="font-semibold text-slate-800 min-w-[160px]">{p.partnerName ?? `#${p.partnerId}`}</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">{p.partnerType === 'seller' ? 'Seller' : 'Restaurant'}</span>
                <span className="font-bold">{rupees(p.amount)}</span>
                <span className="text-xs text-slate-500">{METHOD_LABEL[p.method]}{p.reference ? ` · ${p.reference}` : ''} · {p.orderCount} orders</span>
                <span className="text-xs text-slate-500 ml-auto">{shortDate(p.created_at)}{p.paidBy ? ` · by ${p.paidBy}` : ''}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      {paying && <PayModal partner={paying} onClose={() => setPaying(null)} onPaid={() => { setPaying(null); load(); }} />}
      {viewing && <LedgerModal partner={viewing} onClose={() => setViewing(null)} />}
    </div>
  );
}
