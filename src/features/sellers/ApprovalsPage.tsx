import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Check, X, Loader2, AlertCircle, ClipboardCheck, ArrowRight, Store } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { Button } from '../../components/ui/button';
import { sellersApi, Seller, SellerProduct } from './api';

type Tab = 'waiting' | 'approved' | 'rejected';
const TABS: { key: Tab; label: string }[] = [
  { key: 'waiting',  label: 'Waiting' },
  { key: 'approved', label: 'Approved' },
  { key: 'rejected', label: 'Rejected' },
];
const rs = (n: number | undefined | null) => (n == null ? '—' : `₹${Number(n).toLocaleString('en-IN')}`);

/** One field that the seller wants to change: old value → new value. */
function Change({ label, from, to }: { label: string; from: string; to: string }) {
  return (
    <div className="text-sm">
      <span className="text-slate-500">{label}: </span>
      <span className="line-through text-slate-400">{from || '—'}</span>
      <ArrowRight size={12} className="inline mx-1 text-slate-400" />
      <span className="font-semibold text-[#C2410C]">{to || '—'}</span>
    </div>
  );
}

function ProductCard({ p, onDone }: { p: SellerProduct; onDone: () => void }) {
  const [busy, setBusy] = useState<'approve' | 'reject' | null>(null);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const isEdit = p.approvalStatus === 'approved' && !!p.pendingChanges;
  const c = p.pendingChanges ?? {};
  const photos = isEdit && c.images ? c.images : p.images;

  const run = async (kind: 'approve' | 'reject') => {
    if (kind === 'reject' && !reason.trim()) { setError('Write why, so the seller can fix it'); return; }
    setBusy(kind); setError('');
    try {
      kind === 'approve' ? await sellersApi.approve(p.id) : await sellersApi.reject(p.id, reason.trim());
      onDone();
    } catch (err: any) {
      setError(err?.response?.data?.message ?? 'Something went wrong');
      setBusy(null);
    }
  };

  const waiting = p.approvalStatus === 'pending' || isEdit;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col">
      <div className="flex items-start justify-between gap-2">
        <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
          isEdit ? 'bg-amber-50 text-amber-700' : p.approvalStatus === 'pending' ? 'bg-orange-50 text-[#C2410C]'
          : p.approvalStatus === 'approved' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-600'}`}>
          {isEdit ? 'Edit to a live product' : p.approvalStatus === 'pending' ? 'New product' : p.approvalStatus === 'approved' ? 'Approved' : 'Rejected'}
        </span>
        <span className="text-xs text-slate-500 flex items-center gap-1 truncate"><Store size={12} /> {p.seller?.name}</span>
      </div>

      <div className="flex gap-1.5 mt-3 overflow-x-auto">
        {photos.map(u => <img key={u} src={u} alt="" className="w-20 h-20 rounded-lg object-cover border border-slate-100 shrink-0" />)}
      </div>

      <h3 className="font-bold text-slate-900 mt-3">{p.name}</h3>
      <div className="text-xs text-slate-500">{p.category?.name}{p.brand ? ` · ${p.brand}` : ''}{p.unit ? ` · ${p.unit}` : ''}</div>
      <div className="text-sm mt-1"><span className="font-bold">{rs(p.price)}</span> <span className="text-slate-400 line-through text-xs">{rs(p.mrp)}</span></div>

      {isEdit && (
        <div className="mt-3 rounded-xl bg-amber-50/60 border border-amber-100 p-3 space-y-1">
          <div className="text-xs font-semibold text-amber-800 mb-1">Seller wants to change:</div>
          {c.name !== undefined && <Change label="Name" from={p.name} to={c.name} />}
          {c.price !== undefined && <Change label="Price" from={rs(p.price)} to={rs(c.price)} />}
          {c.mrp !== undefined && <Change label="MRP" from={rs(p.mrp)} to={rs(c.mrp)} />}
          {c.unit !== undefined && <Change label="Unit" from={p.unit ?? ''} to={c.unit ?? ''} />}
          {c.brand !== undefined && <Change label="Brand" from={p.brand ?? ''} to={c.brand ?? ''} />}
          {c.categoryId !== undefined && <Change label="Category" from={p.category?.name ?? ''} to={c.categoryName ?? `#${c.categoryId}`} />}
          {c.images !== undefined && <div className="text-sm text-slate-600">Photos changed (shown above)</div>}
        </div>
      )}
      {p.rejectReason && <p className="text-xs text-red-600 mt-2">Reason given: {p.rejectReason}</p>}
      {error && <div className="flex items-center gap-1.5 mt-2 text-xs text-red-600"><AlertCircle size={13} />{error}</div>}

      {waiting && (
        <div className="mt-auto pt-3">
          {rejecting ? (
            <div className="space-y-2">
              <textarea value={reason} onChange={e => setReason(e.target.value)} rows={2} autoFocus
                placeholder="Why? e.g. Photo is blurry, price is above MRP…"
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-red-300 focus:ring-2 focus:ring-red-100" />
              <div className="flex gap-2">
                <Button size="sm" variant="destructive" disabled={!!busy} onClick={() => run('reject')}>{busy === 'reject' && <Loader2 size={13} className="animate-spin" />} Reject</Button>
                <Button size="sm" variant="ghost" onClick={() => setRejecting(false)}>Cancel</Button>
              </div>
            </div>
          ) : (
            <div className="flex gap-2">
              <Button size="sm" className="flex-1" disabled={!!busy} onClick={() => run('approve')}>
                {busy === 'approve' ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />} {isEdit ? 'Approve change' : 'Approve & go live'}
              </Button>
              <Button size="sm" variant="outline" disabled={!!busy} onClick={() => setRejecting(true)}><X size={13} /> Reject</Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/** Admin: check sellers' new products and edits before customers see them. */
export function ApprovalsPage() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const tab = (TABS.find(t => t.key === params.get('status'))?.key ?? 'waiting') as Tab;
  const sellerId = Number(params.get('seller')) || undefined;
  const [products, setProducts] = useState<SellerProduct[]>([]);
  const [waiting, setWaiting] = useState(0);
  const [sellers, setSellers] = useState<Seller[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setError('');
    try {
      const r = await sellersApi.approvals(tab, sellerId);
      setProducts(r.products);
      setWaiting(r.waiting);
    } catch (err: any) {
      setError(err?.response?.data?.message ?? 'Could not load products');
    } finally { setLoading(false); }
  };
  useEffect(() => { setLoading(true); load(); }, [tab, sellerId]);
  useEffect(() => { sellersApi.list().then(setSellers).catch(() => {}); }, []);

  const setParam = (k: string, v?: string) => {
    const next = new URLSearchParams(params);
    if (v) next.set(k, v); else next.delete(k);
    setParams(next, { replace: true });
  };

  return (
    <div>
      <PageHeader
        title="Product Approvals"
        subtitle="Sellers' new products and changes go live only after you approve them. Stock and on/off changes don't need approval."
        breadcrumbs={[{ label: 'Grocery Sellers', href: '/sellers' }, { label: 'Approvals' }]}
        action={<Button variant="outline" onClick={() => navigate('/sellers')}><Store size={15} /> All sellers</Button>}
      />
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <div className="flex gap-1 bg-white border border-slate-200 rounded-xl p-1">
          {TABS.map(t => (
            <button key={t.key} onClick={() => setParam('status', t.key === 'waiting' ? undefined : t.key)}
              className={`px-4 py-1.5 rounded-lg text-sm font-semibold ${tab === t.key ? 'bg-[#EA580C] text-white' : 'text-slate-600 hover:bg-slate-50'}`}>
              {t.label}{t.key === 'waiting' && waiting > 0 ? ` (${waiting})` : ''}
            </button>
          ))}
        </div>
        <select value={sellerId ?? ''} onChange={e => setParam('seller', e.target.value || undefined)}
          className="h-9 border border-slate-200 rounded-lg px-3 text-sm bg-white">
          <option value="">All sellers</option>
          {sellers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </div>

      {error && <div className="flex items-center gap-2 p-3 mb-4 bg-red-50 border border-red-100 rounded-xl text-sm text-red-600"><AlertCircle size={14} />{error}</div>}
      {loading ? (
        <div className="flex items-center justify-center py-16 text-slate-400"><Loader2 size={20} className="animate-spin mr-2" /> Loading...</div>
      ) : products.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-10 text-center">
          <ClipboardCheck size={28} className="mx-auto text-slate-300" />
          <p className="font-semibold text-slate-700 mt-2">{tab === 'waiting' ? 'Nothing waiting for approval' : 'No products here'}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {products.map(p => <ProductCard key={p.id} p={p} onDone={load} />)}
        </div>
      )}
    </div>
  );
}
