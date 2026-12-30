import React, { useEffect, useMemo, useState } from 'react';
import { Loader2, AlertCircle, X } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import ImageGalleryField from '../../components/common/ImageGalleryField';
import { Switch } from '../food/RestaurantListPage';
import { storeApi, CategoryOption, ProductInput, StoreProduct } from './api';

// Pieces of the store panel that the shared Products page (catalog/ProductListPage) plugs in
// when it runs for dark-store staff: the add/edit form for a store's own product, and the stock box.

const LABEL = 'text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5 block';
export const errMsg = (err: any, fallback: string) => err?.response?.data?.message ?? fallback;

/** Categories as "Parent › Child" so the right shelf is easy to pick. */
const categoryLabels = (cats: CategoryOption[]) => {
  const byId = new Map(cats.map(c => [c.id, c]));
  return cats
    .map(c => ({ id: c.id, label: c.parentId && byId.get(c.parentId) ? `${byId.get(c.parentId)!.name} › ${c.name}` : c.name }))
    .sort((a, b) => a.label.localeCompare(b.label));
};

/** Create / edit a product that belongs to this store only. */
export function StoreProductModal({ product, categories, onClose, onSaved }: {
  product: StoreProduct | null; categories: CategoryOption[]; onClose: () => void; onSaved: () => void;
}) {
  const [form, setForm] = useState({
    name: product?.name ?? '',
    categoryId: product?.categoryId ? String(product.categoryId) : '',
    brand: product?.brand ?? '',
    unit: product?.unit ?? '',
    mrp: product?.mrp != null ? String(product.mrp) : '',
    price: product?.price != null ? String(product.price) : '',
    images: product?.images ?? [],
    stockQty: product?.stockQty != null ? String(product.stockQty) : '0',
    isActive: product?.isActive ?? true,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const labels = useMemo(() => categoryLabels(categories), [categories]);
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm(f => ({ ...f, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const mrp = Number(form.mrp), price = Number(form.price), stock = Number(form.stockQty);
    if (form.name.trim().length < 2) return setError('Enter the product name');
    if (!form.categoryId) return setError('Choose a category');
    if (!(price > 0)) return setError('Enter the selling price');
    if (!(mrp > 0)) return setError('Enter the MRP');
    if (price > mrp) return setError('Selling price can\'t be more than MRP');
    if (!form.images.length) return setError('Add at least one photo');
    if (!Number.isInteger(stock) || stock < 0) return setError('Stock must be a whole number');
    const data: ProductInput = {
      name: form.name.trim(), categoryId: Number(form.categoryId), brand: form.brand.trim() || null, unit: form.unit.trim() || null,
      mrp, price, images: form.images, isActive: form.isActive, stockQty: stock,
    };
    setSaving(true); setError('');
    try {
      product ? await storeApi.updateProduct(product.id, data) : await storeApi.createProduct(data);
      onSaved();
    } catch (err) {
      setError(errMsg(err, 'Could not save the product'));
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <form onSubmit={submit} className="bg-white rounded-2xl w-full max-w-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        <div className="px-5 py-4 bg-gradient-to-r from-orange-50 to-teal-50 flex items-start justify-between gap-3 shrink-0">
          <div>
            <h2 className="font-bold text-slate-800 text-lg">{product ? 'Edit product' : 'Add your own product'}</h2>
            <p className="text-sm text-slate-500">Goes live straight away — and only customers near your store can see it.</p>
          </div>
          <button type="button" onClick={onClose} className="p-2 rounded-xl hover:bg-white/70 text-slate-400"><X size={18} /></button>
        </div>
        <div className="p-5 space-y-4 overflow-y-auto">
          {error && <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-100 rounded-xl text-sm text-red-600"><AlertCircle size={14} />{error}</div>}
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
              <ImageGalleryField value={form.images} onChange={urls => set('images', urls)} uploadFn={storeApi.upload} />
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-100 p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={LABEL}>Stock in this store *</label>
              <Input type="number" min={0} step={1} value={form.stockQty} onChange={e => set('stockQty', e.target.value)} className="h-10 bg-white" />
            </div>
            <label className="flex items-center gap-3 text-sm text-slate-700 sm:mt-6">
              <Switch on={form.isActive} label="Available" onClick={() => set('isActive', !form.isActive)} /> Available to sell
            </label>
          </div>
        </div>
        <div className="px-5 py-3 border-t border-slate-100 flex justify-end gap-2 shrink-0">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={saving}>{saving && <Loader2 size={14} className="animate-spin" />} {product ? 'Save changes' : 'Add product'}</Button>
        </div>
      </form>
    </div>
  );
}

/** Stock box — setting it on a product the store doesn't have yet is what adds it to the store. */
export function StockCell({ p, onSaved }: { p: StoreProduct; onSaved: (p: StoreProduct) => void }) {
  const current = p.stockQty == null ? '' : String(p.stockQty);
  const [v, setV] = useState(current);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  useEffect(() => { setV(current); }, [current]);
  const valid = v !== '' && Number.isInteger(Number(v)) && Number(v) >= 0;
  const dirty = v !== current && valid;
  const save = async () => {
    if (!dirty) return;
    setBusy(true); setErr('');
    try { onSaved(await storeApi.setStock(p.id, Number(v))); }
    catch (e) { setErr(errMsg(e, 'Could not save')); }
    finally { setBusy(false); }
  };
  return (
    <div className="flex flex-col items-end">
      <div className="flex items-center gap-1">
        <input value={v} onChange={e => setV(e.target.value)} onKeyDown={e => e.key === 'Enter' && save()} inputMode="numeric"
          placeholder="Not counted" title="Empty = quantity not counted, always available" aria-label={`Stock for ${p.name}`}
          className="w-24 h-8 border border-slate-200 rounded-md px-2 text-sm text-right placeholder:text-[11px]" />
        {dirty && (
          <Button size="sm" variant="outline" className="h-8 px-2" disabled={busy} onClick={save}>
            {busy ? <Loader2 size={12} className="animate-spin" /> : 'Save'}
          </Button>
        )}
        {!dirty && p.stockQty === 0 && <span className="text-[11px] font-semibold text-red-600">Out</span>}
        {!dirty && p.stockQty != null && p.stockQty > 0 && p.stockQty < 10 && <span className="text-[11px] font-semibold text-amber-600">Low</span>}
      </div>
      {err && <span className="text-[11px] text-red-600">{err}</span>}
    </div>
  );
}

