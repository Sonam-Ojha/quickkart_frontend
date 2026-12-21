import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Pencil, Trash2, Search, Loader2, AlertCircle, X, Clock, XCircle, CheckCircle2, Package, Undo2, Info } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import ImageGalleryField from '../../components/common/ImageGalleryField';
import { Switch } from '../food/RestaurantListPage';
import type { SellerProduct } from '../sellers/api';
import { sellerApi, CategoryOption, ProductCounts, ProductFilter, ProductInput } from './api';

const LABEL = 'text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5 block';
const rs = (n: number | null | undefined) => (n == null ? '—' : `₹${Number(n).toLocaleString('en-IN')}`);
const FILTERS: { key: ProductFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'live', label: 'Live' },
  { key: 'pending', label: 'Waiting approval' },
  { key: 'rejected', label: 'Rejected' },
];

function StatusBadge({ p }: { p: SellerProduct }) {
  if (p.approvalStatus === 'pending') return <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700"><Clock size={11} /> Waiting approval</span>;
  if (p.approvalStatus === 'rejected') return <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-red-50 text-red-600"><XCircle size={11} /> Rejected</span>;
  if (!p.isActive) return <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-500">Turned off</span>;
  return <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-green-50 text-green-700"><CheckCircle2 size={11} /> Live</span>;
}

/** Categories as "Parent › Child" so sellers pick the right shelf. */
const categoryLabels = (cats: CategoryOption[]) => {
  const byId = new Map(cats.map(c => [c.id, c]));
  return cats
    .map(c => ({ id: c.id, label: c.parentId && byId.get(c.parentId) ? `${byId.get(c.parentId)!.name} › ${c.name}` : c.name }))
    .sort((a, b) => a.label.localeCompare(b.label));
};

function ProductModal({ product, categories, onClose, onSaved }: {
  product: SellerProduct | null; categories: CategoryOption[]; onClose: () => void; onSaved: () => void;
}) {
  // Editing: start from what the seller last asked for (a waiting change), not the live values.
  const draft = { ...product, ...(product?.pendingChanges ?? {}) } as Partial<SellerProduct>;
  const [form, setForm] = useState({
    name: draft.name ?? '',
    categoryId: draft.categoryId ? String(draft.categoryId) : '',
    brand: draft.brand ?? '',
    unit: draft.unit ?? '',
    mrp: draft.mrp != null ? String(draft.mrp) : '',
    price: draft.price != null ? String(draft.price) : '',
    images: draft.images ?? [],
    sellerStock: product?.sellerStock != null ? String(product.sellerStock) : '',
    isActive: product?.isActive ?? true,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const labels = useMemo(() => categoryLabels(categories), [categories]);
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm(f => ({ ...f, [k]: v }));
  const live = product?.approvalStatus === 'approved';

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const mrp = Number(form.mrp), price = Number(form.price);
    if (form.name.trim().length < 2) { setError('Enter the product name'); return; }
    if (!form.categoryId) { setError('Choose a category'); return; }
    if (!(price > 0)) { setError('Enter the selling price'); return; }
    if (!(mrp > 0)) { setError('Enter the MRP'); return; }
    if (price > mrp) { setError('Selling price can\'t be more than MRP'); return; }
    if (!form.images.length) { setError('Add at least one photo'); return; }
    if (form.sellerStock !== '' && !(Number.isInteger(Number(form.sellerStock)) && Number(form.sellerStock) >= 0)) { setError('Stock must be a whole number'); return; }
    const data: ProductInput = {
      name: form.name.trim(), categoryId: Number(form.categoryId), brand: form.brand.trim() || null, unit: form.unit.trim() || null,
      mrp, price, images: form.images, sellerStock: form.sellerStock === '' ? null : Number(form.sellerStock), isActive: form.isActive,
    };
    setSaving(true); setError('');
    try {
      product ? await sellerApi.updateProduct(product.id, data) : await sellerApi.createProduct(data);
      onSaved();
    } catch (err: any) {
      setError(err?.response?.data?.message ?? 'Could not save the product');
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <form onSubmit={submit} className="bg-white rounded-2xl w-full max-w-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        <div className="px-5 py-4 bg-gradient-to-r from-orange-50 to-teal-50 flex items-start justify-between gap-3 shrink-0">
          <div>
            <h2 className="font-bold text-slate-800 text-lg">{product ? 'Edit product' : 'Add product'}</h2>
            <p className="text-sm text-slate-500">{product ? (live ? 'Customers keep seeing the current details until Jhatpats approves your change.' : 'Saving sends it to Jhatpats for approval.') : 'Jhatpats checks it before customers can see it — usually the same day.'}</p>
          </div>
          <button type="button" onClick={onClose} className="p-2 rounded-xl hover:bg-white/70 text-slate-400"><X size={18} /></button>
        </div>
        <div className="p-5 space-y-4 overflow-y-auto">
          {error && <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-100 rounded-xl text-sm text-red-600"><AlertCircle size={14} />{error}</div>}
          {product?.rejectReason && (
            <div className="flex items-start gap-2 p-3 bg-red-50 border border-red-100 rounded-xl text-sm text-red-700"><XCircle size={15} className="mt-0.5 shrink-0" /><span><b>Jhatpats said:</b> {product.rejectReason}</span></div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className={LABEL}>Product name *</label>
              <Input value={form.name} onChange={e => set('name', e.target.value)} placeholder="e.g. Amul Taaza Toned Milk" className="h-10" />
            </div>
            <div>
              <label className={LABEL}>Category *</label>
              <select value={form.categoryId} onChange={e => set('categoryId', e.target.value)} className="w-full h-10 border border-slate-200 rounded-lg px-3 text-sm bg-white">
                <option value="">Choose…</option>
                {labels.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
              </select>
            </div>
            <div>
              <label className={LABEL}>Brand</label>
              <Input value={form.brand} onChange={e => set('brand', e.target.value)} placeholder="e.g. Amul" className="h-10" />
            </div>
            <div>
              <label className={LABEL}>Pack size / unit</label>
              <Input value={form.unit} onChange={e => set('unit', e.target.value)} placeholder="e.g. 500 ml, 1 kg, 6 pcs" className="h-10" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={LABEL}>MRP (₹) *</label>
                <Input type="number" min={0} step="0.01" value={form.mrp} onChange={e => set('mrp', e.target.value)} className="h-10" />
              </div>
              <div>
                <label className={LABEL}>Selling price (₹) *</label>
                <Input type="number" min={0} step="0.01" value={form.price} onChange={e => set('price', e.target.value)} className="h-10" />
              </div>
            </div>
            <div className="md:col-span-2">
              <label className={LABEL}>Photos * (first one is the cover)</label>
              <ImageGalleryField value={form.images} onChange={urls => set('images', urls)} uploadFn={sellerApi.upload} />
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-100 p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={LABEL}>Stock in shop</label>
              <Input type="number" min={0} step={1} value={form.sellerStock} onChange={e => set('sellerStock', e.target.value)} placeholder="Leave empty if you don't count" className="h-10 bg-white" />
            </div>
            <label className="flex items-center gap-3 text-sm text-slate-700 sm:mt-6">
              <Switch on={form.isActive} label="Available" onClick={() => set('isActive', !form.isActive)} /> Available to sell
            </label>
            <p className="sm:col-span-2 flex items-center gap-1.5 text-xs text-slate-500"><Info size={12} /> Stock and "available" change straight away — no approval needed.</p>
          </div>
        </div>
        <div className="px-5 py-3 border-t border-slate-100 flex justify-end gap-2 shrink-0">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={saving}>{saving && <Loader2 size={14} className="animate-spin" />} {product ? (live ? 'Send change for approval' : 'Save & send for approval') : 'Send for approval'}</Button>
        </div>
      </form>
    </div>
  );
}

/** Quick stock edit on the list — applies immediately. */
function StockCell({ p, onSaved }: { p: SellerProduct; onSaved: (p: SellerProduct) => void }) {
  const [v, setV] = useState(p.sellerStock == null ? '' : String(p.sellerStock));
  const [busy, setBusy] = useState(false);
  useEffect(() => { setV(p.sellerStock == null ? '' : String(p.sellerStock)); }, [p.sellerStock]);
  const dirty = v !== (p.sellerStock == null ? '' : String(p.sellerStock));
  const save = async () => {
    if (v !== '' && !(Number.isInteger(Number(v)) && Number(v) >= 0)) return;
    setBusy(true);
    try { onSaved(await sellerApi.updateProduct(p.id, { sellerStock: v === '' ? null : Number(v) })); }
    catch {} finally { setBusy(false); }
  };
  return (
    <div className="flex items-center gap-1">
      <input value={v} onChange={e => setV(e.target.value)} onKeyDown={e => e.key === 'Enter' && save()} inputMode="numeric" placeholder="—"
        className="w-16 h-8 border border-slate-200 rounded-md px-2 text-sm text-right" title="Stock (empty = not counted)" />
      {dirty && <Button size="sm" variant="outline" className="h-8 px-2" disabled={busy} onClick={save}>{busy ? <Loader2 size={12} className="animate-spin" /> : 'Save'}</Button>}
      {!dirty && p.sellerStock === 0 && <span className="text-[11px] font-semibold text-red-600">Out</span>}
    </div>
  );
}

export function SellerProductsPage() {
  const [params, setParams] = useSearchParams();
  const filter = (FILTERS.find(f => f.key === params.get('status'))?.key ?? 'all') as ProductFilter;
  const [q, setQ] = useState('');
  const [products, setProducts] = useState<SellerProduct[]>([]);
  const [counts, setCounts] = useState<ProductCounts>({ all: 0, live: 0, pending: 0, rejected: 0 });
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<SellerProduct | null | 'new'>(params.get('new') ? 'new' : null);
  const [busy, setBusy] = useState<number | null>(null);

  const load = async () => {
    setError('');
    try {
      const r = await sellerApi.products(filter, q.trim() || undefined);
      setProducts(r.products);
      setCounts(r.counts);
    } catch (err: any) {
      setError(err?.response?.data?.message ?? 'Could not load products');
    } finally { setLoading(false); }
  };
  useEffect(() => { setLoading(true); load(); }, [filter]);
  useEffect(() => { const t = setTimeout(load, 300); return () => clearTimeout(t); }, [q]);
  useEffect(() => { sellerApi.categories().then(setCategories).catch(() => {}); }, []);

  const replace = (p: SellerProduct) => setProducts(list => list.map(x => (x.id === p.id ? p : x)));
  const act = async (id: number, fn: () => Promise<unknown>) => {
    setBusy(id); setError('');
    try { await fn(); await load(); }
    catch (err: any) { setError(err?.response?.data?.message ?? 'Something went wrong'); }
    finally { setBusy(null); }
  };

  const closeModal = () => {
    setEditing(null);
    if (params.get('new')) { const n = new URLSearchParams(params); n.delete('new'); setParams(n, { replace: true }); }
  };

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <div className="flex gap-1 bg-white border border-slate-200 rounded-xl p-1 overflow-x-auto">
          {FILTERS.map(f => (
            <button key={f.key} onClick={() => setParams(f.key === 'all' ? {} : { status: f.key }, { replace: true })}
              className={`px-3 py-1.5 rounded-lg text-sm font-semibold whitespace-nowrap ${filter === f.key ? 'bg-[#EA580C] text-white' : 'text-slate-600 hover:bg-slate-50'}`}>
              {f.label} <span className="opacity-70">{counts[f.key]}</span>
            </button>
          ))}
        </div>
        <div className="relative flex-1 min-w-[180px] max-w-xs">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <Input value={q} onChange={e => setQ(e.target.value)} placeholder="Search your products" className="h-9 pl-8 bg-white" />
        </div>
        <Button className="ml-auto" onClick={() => setEditing('new')}><Plus size={15} /> Add product</Button>
      </div>

      {error && <div className="flex items-center gap-2 p-3 mb-4 bg-red-50 border border-red-100 rounded-xl text-sm text-red-600"><AlertCircle size={14} />{error}</div>}

      {loading ? (
        <div className="flex items-center justify-center py-16 text-slate-400"><Loader2 size={20} className="animate-spin mr-2" /> Loading...</div>
      ) : products.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-10 text-center">
          <Package size={28} className="mx-auto text-slate-300" />
          <p className="font-semibold text-slate-700 mt-2">{counts.all === 0 ? 'Add your first product' : 'No products here'}</p>
          {counts.all === 0 && <p className="text-sm text-slate-500 mt-1">Add photos, price and pack size. Jhatpats will check it and put it live.</p>}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
          {products.map(p => (
            <div key={p.id} className="p-3 sm:p-4">
              <div className="flex flex-wrap items-center gap-3">
                <img src={p.imageUrl ?? p.images[0]} alt="" className="w-14 h-14 rounded-lg object-cover border border-slate-100 shrink-0 bg-slate-50" />
                <div className="min-w-[160px] flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-slate-900">{p.name}</span>
                    <StatusBadge p={p} />
                  </div>
                  <div className="text-xs text-slate-500">{p.category?.name}{p.unit ? ` · ${p.unit}` : ''}{p.brand ? ` · ${p.brand}` : ''}</div>
                  <div className="text-sm"><b>{rs(p.price)}</b> <span className="text-xs text-slate-400 line-through">{rs(p.mrp)}</span></div>
                </div>
                <StockCell p={p} onSaved={replace} />
                <Switch on={p.isActive} label={p.isActive ? 'Available' : 'Not available'} busy={busy === p.id}
                  onClick={() => act(p.id, () => sellerApi.updateProduct(p.id, { isActive: !p.isActive }))} />
                <div className="flex gap-1">
                  <Button size="sm" variant="outline" onClick={() => setEditing(p)}><Pencil size={13} /> Edit</Button>
                  <Button size="icon" variant="ghost" className="text-red-500 hover:bg-red-50 h-8 w-8" title="Remove"
                    onClick={() => window.confirm(`Remove ${p.name} from your shop?`) && act(p.id, () => sellerApi.removeProduct(p.id))}>
                    <Trash2 size={14} />
                  </Button>
                </div>
              </div>
              {p.pendingChanges && (
                <div className="mt-2 ml-0 sm:ml-[68px] flex flex-wrap items-center gap-2 text-xs rounded-lg bg-amber-50 border border-amber-100 px-3 py-2 text-amber-800">
                  <Clock size={13} />
                  <span className="flex-1">
                    Change waiting for approval:{' '}
                    {[
                      p.pendingChanges.name !== undefined && `name → "${p.pendingChanges.name}"`,
                      p.pendingChanges.price !== undefined && `price → ${rs(p.pendingChanges.price)}`,
                      p.pendingChanges.mrp !== undefined && `MRP → ${rs(p.pendingChanges.mrp)}`,
                      p.pendingChanges.unit !== undefined && `unit → ${p.pendingChanges.unit ?? '—'}`,
                      p.pendingChanges.brand !== undefined && 'brand',
                      p.pendingChanges.categoryId !== undefined && 'category',
                      p.pendingChanges.images !== undefined && 'photos',
                    ].filter(Boolean).join(', ')}
                  </span>
                  <button className="flex items-center gap-1 font-semibold underline" disabled={busy === p.id} onClick={() => act(p.id, () => sellerApi.cancelChange(p.id))}>
                    <Undo2 size={12} /> Withdraw
                  </button>
                </div>
              )}
              {p.rejectReason && (
                <div className="mt-2 sm:ml-[68px] flex items-start gap-2 text-xs rounded-lg bg-red-50 border border-red-100 px-3 py-2 text-red-700">
                  <XCircle size={13} className="mt-0.5 shrink-0" />
                  <span>{p.approvalStatus === 'rejected' ? 'Not approved' : 'Your last change was not approved'}: {p.rejectReason}{p.approvalStatus === 'rejected' ? ' — edit and save to send it again.' : ''}</span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {editing && (
        <ProductModal product={editing === 'new' ? null : editing} categories={categories}
          onClose={closeModal} onSaved={() => { closeModal(); load(); }} />
      )}
    </div>
  );
}
