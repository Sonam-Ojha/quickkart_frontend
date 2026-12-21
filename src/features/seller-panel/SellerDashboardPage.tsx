import { useEffect, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { Package, Clock, XCircle, CheckCircle2, Plus, IndianRupee, AlertTriangle, Loader2 } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { sellerApi, ProductCounts, OrderGroup } from './api';
import type { SellerOutletContext } from './SellerLayout';
import { PayoutLedger, rupees } from '../../components/partner/types';

/** Seller home: products by status, money due, and what to do next. */
export function SellerDashboardPage() {
  const navigate = useNavigate();
  const { shop } = useOutletContext<SellerOutletContext>();
  const [counts, setCounts] = useState<ProductCounts | null>(null);
  const [liveOrders, setLiveOrders] = useState<Record<OrderGroup, number> | null>(null);
  const [ledger, setLedger] = useState<PayoutLedger | null>(null);

  useEffect(() => {
    sellerApi.dashboard().then(d => { setCounts(d.productCounts); setLiveOrders(d.orders); }).catch(() => {});
    sellerApi.payouts().then(setLedger).catch(() => {});
  }, []);

  if (!counts) return <div className="flex items-center justify-center py-16 text-slate-400"><Loader2 size={20} className="animate-spin mr-2" /> Loading...</div>;

  const cards = [
    { label: 'Live on Jhatpats', value: counts.live, icon: CheckCircle2, tone: 'text-green-700 bg-green-50', to: '/seller/products?status=live' },
    { label: 'Waiting for approval', value: counts.pending, icon: Clock, tone: 'text-amber-700 bg-amber-50', to: '/seller/products?status=pending' },
    { label: 'Rejected — fix & resend', value: counts.rejected, icon: XCircle, tone: 'text-red-600 bg-red-50', to: '/seller/products?status=rejected' },
    { label: 'All products', value: counts.all, icon: Package, tone: 'text-slate-700 bg-slate-100', to: '/seller/products' },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Namaste{shop ? `, ${shop.name}` : ''} 👋</h2>
          <p className="text-sm text-slate-500">Add your products — Jhatpats checks each one before customers can see it.</p>
        </div>
        <Button onClick={() => navigate('/seller/products?new=1')}><Plus size={15} /> Add product</Button>
      </div>

      {shop && !shop.isActive && (
        <div className="flex items-center gap-2 p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-sm">
          <AlertTriangle size={16} /> Your shop is hidden from customers right now. Contact Jhatpats to turn it on.
        </div>
      )}

      {liveOrders && (liveOrders.new + liveOrders.preparing + liveOrders.onTheWay) > 0 && (
        <button onClick={() => navigate('/seller/orders')} className="w-full text-left rounded-2xl border border-teal-100 bg-teal-50 p-4 flex flex-wrap items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-white text-[#0F766E] flex items-center justify-center"><Clock size={18} /></div>
          <div className="flex-1 min-w-[160px]">
            <div className="text-sm font-semibold text-[#0F766E]">Orders to handle</div>
            <div className="text-sm text-slate-600">{liveOrders.new} new · {liveOrders.preparing} packing · {liveOrders.onTheWay} on the way</div>
          </div>
          {liveOrders.new > 0 && <span className="text-xs font-bold text-white bg-[#EA580C] rounded-full px-3 py-1 animate-pulse">{liveOrders.new} new</span>}
        </button>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {cards.map(c => (
          <button key={c.label} onClick={() => navigate(c.to)} className="text-left bg-white rounded-2xl border border-slate-200 p-4 hover:border-orange-200">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${c.tone}`}><c.icon size={18} /></div>
            <div className="text-2xl font-bold text-slate-900 mt-2">{c.value}</div>
            <div className="text-xs text-slate-500">{c.label}</div>
          </button>
        ))}
      </div>

      {ledger && (
        <button onClick={() => navigate('/seller/payouts')} className="w-full text-left rounded-2xl border border-orange-100 bg-orange-50 p-5 flex flex-wrap items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-white text-[#EA580C] flex items-center justify-center"><IndianRupee size={20} /></div>
          <div className="flex-1 min-w-[180px]">
            <div className="text-sm font-semibold text-[#C2410C]">Due to you</div>
            <div className="text-2xl font-bold text-slate-900">{rupees(ledger.due.share)}</div>
            <div className="text-xs text-slate-500">{ledger.due.orders} delivered orders not paid yet · {rupees(ledger.paidTotal)} paid so far</div>
          </div>
          {!ledger.bankReady && <span className="text-xs font-semibold text-amber-800 bg-amber-100 rounded-full px-3 py-1">Add payout account</span>}
        </button>
      )}
    </div>
  );
}
