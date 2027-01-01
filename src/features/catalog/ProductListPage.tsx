import React, { useState, useEffect, useCallback, useRef } from 'react';
import BulkImageUploadModal from './BulkImageUploadModal';
import {
  Plus, Search, Package, Edit2, Trash2, Loader2, AlertCircle, X,
  FileSpreadsheet, Upload, Download, PlusCircle, CheckCircle2, Eye,
  Globe, MapPin, Building2, Store, ImageIcon,
} from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { money } from '../../lib/utils';
import { usePermission } from '../../hooks/usePermission';
import { useUrlState } from '../../hooks/useUrlState';
import { catalogApi, Product, ProductPayload, Category, StoreVisibilityItem } from './api';
import api from '../../lib/api';
import ImageUploadField from '../../components/common/ImageUploadField';
import ImageGalleryField from '../../components/common/ImageGalleryField';
import { storeApi, ProductFilter, StoreProduct } from '../store-panel/api';
import { StoreProductModal, StockCell, errMsg } from '../store-panel/StoreProductParts';
import { Switch } from '../food/RestaurantListPage';

// ── Types ─────────────────────────────────────────────────────────────────────

interface RowDraft extends ProductPayload {
  _id: string;
  /** Excel import: why this row's category couldn't be matched (blocks import). */
  _catError?: string;
}

const TAGS = [
  { value: '',           label: '— None —' },
  { value: 'deal',       label: '🔥 Deal' },
  { value: 'bestseller', label: '⭐ Bestseller' },
  { value: 'new',        label: '🆕 New' },
  { value: 'fresh',      label: '🌿 Fresh' },
] as const;

const newRow = (defaultCatId: number): RowDraft => ({
  _id: Math.random().toString(36).slice(2),
  name: '', categoryId: defaultCatId, brand: '', unit: '',
  mrp: 0, price: 0, imageUrl: '', tag: null, isActive: true,
});

// ── Shared UI ─────────────────────────────────────────────────────────────────

function Backdrop({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-start justify-center pt-8 p-4 overflow-y-auto">
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative z-10 w-full flex justify-center">{children}</div>
    </div>
  );
}

function ModalHeader({ title, onClose }: { title: string; onClose: () => void }) {
  return (
    <div className="flex items-center justify-between p-4 sm:p-5 border-b border-slate-100 sticky top-0 bg-white z-10 rounded-t-2xl">
      <h2 className="font-semibold text-slate-800">{title}</h2>
      <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400"><X size={16} /></button>
    </div>
  );
}

function ErrorBox({ msg }: { msg: string }) {
  return (
    <div className="flex items-center gap-2 p-3 mb-3 bg-red-50 border border-red-100 rounded-lg text-sm text-red-600">
      <AlertCircle size={14} className="shrink-0" />{msg}
    </div>
  );
}

// Shows sub-categories grouped by main category (optgroup).
// Falls back to flat list if no hierarchy exists.
function CatSelect({ value, categories, onChange, className }: {
  value: number; categories: Category[]; onChange: (v: number) => void; className?: string;
}) {
  const mains = categories.filter(c => !c.parentId);
  const subs  = categories.filter(c =>  c.parentId);
  const hasHierarchy = mains.length > 0 && subs.length > 0;

  return (
    <select
      value={value}
      onChange={e => onChange(Number(e.target.value))}
      className={`border border-slate-200 rounded-lg px-2 py-1.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-400 ${className}`}
    >
      <option value={0}>Select sub-category…</option>
      {hasHierarchy
        ? mains.map(main => {
            const children = subs.filter(s => s.parentId === main.id);
            if (!children.length) return null;
            return (
              <optgroup key={main.id} label={`── ${main.name} ──`}>
                {children.map(c => (
                  <option key={c.id} value={c.id}>{c.icon ? `${c.icon} ` : ''}{c.name}</option>
                ))}
              </optgroup>
            );
          })
        : categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)
      }
    </select>
  );
}

// ── Product Image thumbnail with fallback ──────────────────────────────────────

function ProductThumb({ imageUrl, name, isActive = true }: { imageUrl?: string | null; name: string; isActive?: boolean }) {
  const [ok, setOk] = useState(!!imageUrl);
  useEffect(() => { setOk(!!imageUrl); }, [imageUrl]);
  return (
    <div className="h-36 bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center relative overflow-hidden">
      {imageUrl && ok
        ? <img src={imageUrl} alt={name} className="h-full w-full object-cover" onError={() => setOk(false)} />
        : <Package size={40} className="text-slate-200" />
      }
      {!isActive && (
        <div className="absolute inset-0 bg-white/60 flex items-center justify-center pointer-events-none">
          <span className="text-xs font-semibold text-slate-500 bg-white border border-slate-200 px-2 py-1 rounded-full">Inactive</span>
        </div>
      )}
    </div>
  );
}

// ── Single Add/Edit Modal ─────────────────────────────────────────────────────

function ProductModal({ product, categories, onClose, onSave }: {
  product?: Product | null; categories: Category[]; onClose: () => void; onSave: () => void;
}) {
  const mains = categories.filter(c => !c.parentId);
  const subs  = categories.filter(c =>  c.parentId);
  const hasHierarchy = mains.length > 0 && subs.length > 0;
  // Determine initial main category from product's sub-category
  const getInitialMainId = () => {
    if (!product?.categoryId) return mains[0]?.id ?? 0;
    const sub = subs.find(s => s.id === product.categoryId);
    return sub?.parentId ?? mains[0]?.id ?? 0;
  };

  const [mainId, setMainId] = useState<number>(getInitialMainId);
  const [form, setForm] = useState<ProductPayload>({
    name:       product?.name       ?? '',
    categoryId: product?.categoryId ?? 0,
    brand:      product?.brand      ?? '',
    unit:       product?.unit       ?? '',
    mrp:        product ? product.mrp   / 100 : 0,
    price:      product ? product.price / 100 : 0,
    imageUrl:   product?.imageUrl   ?? '',
    images:     product?.images?.length ? product.images : (product?.imageUrl ? [product.imageUrl] : []),
    tag:        product?.tag        ?? null,
    isActive:   product?.isActive   ?? true,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError]   = useState('');
  const set = (key: keyof ProductPayload, val: any) => setForm(f => ({ ...f, [key]: val }));

  // Filtered sub-categories for the selected main category
  const filteredSubs = hasHierarchy
    ? subs.filter(s => s.parentId === mainId)
    : categories;

  // When main category changes, reset sub-category selection
  const handleMainChange = (id: number) => {
    setMainId(id);
    const firstSub = subs.find(s => s.parentId === id);
    set('categoryId', firstSub?.id ?? 0);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) { setError('Name is required'); return; }
    if (!form.categoryId)  { setError('Sub category is required'); return; }
    if (!form.mrp || !form.price) { setError('MRP and Price are required'); return; }
    setSaving(true); setError('');
    try {
      const payload = { ...form, mrp: Math.round(form.mrp * 100), price: Math.round(form.price * 100) };
      product ? await catalogApi.updateProduct(product.id, payload) : await catalogApi.createProduct(payload);
      onSave();
    } catch (err: any) {
      setError(err?.response?.data?.message ?? 'Something went wrong');
    } finally { setSaving(false); }
  };

  const discountPct = form.mrp > 0 && form.price > 0 && form.mrp > form.price
    ? Math.round((1 - form.price / form.mrp) * 100)
    : null;

  return (
    <Backdrop onClose={onClose}>
      <div className="bg-white rounded-2xl w-full max-w-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">

        {/* Coloured header strip */}
        <div className="px-4 sm:px-8 pt-5 sm:pt-6 pb-5 sm:pb-6 shrink-0 bg-gradient-to-r from-orange-50 to-amber-50">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-3 sm:gap-4 min-w-0">
              <div className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 bg-orange-100">
                <Package size={24} className="text-orange-600" />
              </div>
              <div>
                <h2 className="font-bold text-slate-800 text-lg leading-tight">
                  {product ? 'Edit' : 'Add'} Product
                </h2>
                <p className="text-sm text-slate-500 mt-0.5">
                  {product ? 'Update details, pricing or category for this product' : 'Fill in the details to list a new product'}
                </p>
              </div>
            </div>
            <button onClick={onClose} className="p-2 rounded-xl hover:bg-white/70 text-slate-400 transition-colors">
              <X size={18} />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <div className="p-4 sm:p-8 space-y-5 overflow-y-auto">
            {error && <ErrorBox msg={error} />}

            <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
              {/* Left column — core fields */}
              <div className="lg:col-span-3 space-y-5">
                <div className="rounded-2xl border border-slate-100 bg-slate-50/60 p-4 sm:p-5 space-y-4">
                  <h3 className="text-sm font-semibold text-slate-700">Basic Details</h3>

                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5">
                      Product Name *
                    </label>
                    <Input
                      value={form.name}
                      onChange={e => set('name', e.target.value)}
                      placeholder="e.g. Amul Milk 500ml"
                      className="h-11 bg-white"
                      autoFocus
                    />
                  </div>

                  {/* Category selection — Main → Sub */}
                  {hasHierarchy ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5">
                          Main Category *
                        </label>
                        <select
                          value={mainId}
                          onChange={e => handleMainChange(Number(e.target.value))}
                          className="w-full h-11 border border-slate-200 rounded-xl px-3 text-sm text-slate-800 bg-white outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100 transition"
                        >
                          <option value={0}>Select…</option>
                          {mains.map(m => <option key={m.id} value={m.id}>{m.icon ? `${m.icon} ` : ''}{m.name}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5">
                          Sub Category *
                        </label>
                        <select
                          value={form.categoryId}
                          onChange={e => set('categoryId', Number(e.target.value))}
                          disabled={!mainId}
                          className="w-full h-11 border border-slate-200 rounded-xl px-3 text-sm text-slate-800 bg-white outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100 transition disabled:opacity-50"
                        >
                          <option value={0}>Select…</option>
                          {filteredSubs.map(s => <option key={s.id} value={s.id}>{s.icon ? `${s.icon} ` : ''}{s.name}</option>)}
                        </select>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5">
                        Category *
                      </label>
                      <CatSelect value={form.categoryId} categories={categories} onChange={v => set('categoryId', v)} className="w-full h-11 rounded-xl bg-white" />
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5">
                        Brand
                      </label>
                      <Input value={form.brand ?? ''} onChange={e => set('brand', e.target.value)} placeholder="e.g. Amul" className="h-11 bg-white" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5">
                        Unit
                      </label>
                      <Input value={form.unit ?? ''} onChange={e => set('unit', e.target.value)} placeholder="e.g. 500 ml" className="h-11 bg-white" />
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-100 bg-slate-50/60 p-4 sm:p-5 space-y-4">
                  <h3 className="text-sm font-semibold text-slate-700">Pricing &amp; Visibility</h3>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5">
                        MRP (₹) *
                      </label>
                      <Input type="number" step="0.01" min="0" value={form.mrp} onChange={e => set('mrp', Number(e.target.value))} className="h-11 bg-white" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5">
                        Selling Price (₹) *
                      </label>
                      <Input type="number" step="0.01" min="0" value={form.price} onChange={e => set('price', Number(e.target.value))} className="h-11 bg-white" />
                    </div>
                  </div>

                  {discountPct !== null && discountPct > 0 && (
                    <div className="inline-flex items-center gap-1.5 text-xs font-medium text-green-700 bg-green-50 border border-green-100 rounded-lg px-2.5 py-1">
                      <CheckCircle2 size={12} /> {discountPct}% off MRP
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5">
                        Homepage Tag
                      </label>
                      <select
                        value={form.tag ?? ''}
                        onChange={e => set('tag', e.target.value || null)}
                        className="w-full h-11 border border-slate-200 rounded-xl px-3 text-sm text-slate-800 bg-white outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100 transition"
                      >
                        {TAGS.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5">
                        Status
                      </label>
                      <button
                        type="button"
                        onClick={() => set('isActive', !(form.isActive ?? true))}
                        className={`w-full h-11 rounded-xl border flex items-center justify-between px-3.5 transition-colors ${
                          (form.isActive ?? true) ? 'border-orange-200 bg-orange-50' : 'border-slate-200 bg-white'
                        }`}
                      >
                        <span className={`text-sm font-medium ${(form.isActive ?? true) ? 'text-orange-700' : 'text-slate-500'}`}>
                          {(form.isActive ?? true) ? 'Active' : 'Inactive'}
                        </span>
                        <div className={`w-10 h-5 rounded-full transition-colors relative shrink-0 ${(form.isActive ?? true) ? 'bg-orange-500' : 'bg-slate-300'}`}>
                          <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${(form.isActive ?? true) ? 'translate-x-5' : 'translate-x-0.5'}`} />
                        </div>
                      </button>
                    </div>
                  </div>
                </div>

              </div>

              {/* Right column — image */}
              <div className="lg:col-span-2 rounded-2xl border border-slate-100 bg-slate-50/60 p-4 sm:p-5">
                <h3 className="text-sm font-semibold text-slate-700">Product Images</h3>
                <p className="text-xs text-slate-400 mb-3">Cover shows on product cards; customers swipe through all of them on the product page</p>
                <ImageGalleryField
                  value={form.images ?? []}
                  onChange={urls => setForm(f => ({ ...f, images: urls, imageUrl: urls[0] ?? '' }))}
                />
              </div>
            </div>
          </div>

          {/* Buttons */}
          <div className="flex items-center justify-between gap-3 px-4 sm:px-8 py-4 border-t border-slate-100 bg-slate-50/60 shrink-0">
            <p className="text-xs text-slate-400 hidden sm:block">Fields marked * are required</p>
            <div className="flex gap-3 ml-auto">
              <Button type="button" variant="outline" className="h-10 px-5" onClick={onClose}>Cancel</Button>
              <Button type="submit" className="h-10 px-6" disabled={saving}>
                {saving && <Loader2 size={14} className="animate-spin" />}
                {product ? 'Save Changes' : 'Add Product'}
              </Button>
            </div>
          </div>
        </form>
      </div>
    </Backdrop>
  );
}

// ── Multi-Add Modal ───────────────────────────────────────────────────────────

function MultiAddModal({ categories, onClose, onSave }: {
  categories: Category[]; onClose: () => void; onSave: () => void;
}) {
  const defaultCatId = categories[0]?.id ?? 0;
  const [rows, setRows] = useState<RowDraft[]>([newRow(defaultCatId)]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const update = (id: string, key: keyof ProductPayload, val: any) =>
    setRows(prev => prev.map(r => r._id === id ? { ...r, [key]: val } : r));

  const removeRow = (id: string) =>
    setRows(prev => prev.length > 1 ? prev.filter(r => r._id !== id) : prev);

  const handleSave = async () => {
    const invalid = rows.findIndex(r => !r.name.trim() || !r.categoryId || !r.mrp || !r.price);
    if (invalid !== -1) { setError(`Row ${invalid + 1}: Name, Category, MRP and Price are required`); return; }
    setSaving(true); setError('');
    try {
      const payload = rows.map(({ _id, ...rest }) => ({
        ...rest,
        mrp: Math.round(Number(rest.mrp) * 100),
        price: Math.round(Number(rest.price) * 100),
      }));
      await catalogApi.bulkCreateProducts(payload);
      onSave();
    } catch (err: any) {
      setError(err?.response?.data?.message ?? 'Something went wrong');
    } finally { setSaving(false); }
  };

  return (
    <Backdrop onClose={onClose}>
      <div className="bg-white rounded-2xl w-full max-w-6xl shadow-xl max-h-[90vh] flex flex-col">
        <ModalHeader title={`Add Multiple Products (${rows.length})`} onClose={onClose} />
        <div className="flex-1 overflow-auto p-4 sm:p-5">
          {error && <ErrorBox msg={error} />}

          {/* Scrollable table */}
          <div className="overflow-x-auto">
            {/* Headers */}
            <div className="grid gap-2 mb-2 px-1 min-w-[900px]"
              style={{ gridTemplateColumns: '1.5fr 130px 100px 90px 70px 70px 40px 120px 90px 50px 32px' }}>
              {['Name *', 'Category *', 'Brand', 'Unit', 'MRP ₹*', 'Price ₹*', 'Img', 'Image URL', 'Tag', 'Active', ''].map(h => (
                <span key={h} className="text-xs font-semibold text-slate-500 uppercase tracking-wide">{h}</span>
              ))}
            </div>

            <div className="space-y-2 min-w-[900px]">
              {rows.map((row, i) => (
                <div key={row._id} className="grid gap-2 items-center bg-slate-50 rounded-xl px-3 py-2.5 group"
                  style={{ gridTemplateColumns: '1.5fr 130px 100px 90px 70px 70px 40px 120px 90px 50px 32px' }}>
                  <Input value={row.name} onChange={e => update(row._id, 'name', e.target.value)}
                    placeholder={`Product ${i + 1}`} className="h-8 text-sm" />
                  <CatSelect value={row.categoryId} categories={categories} onChange={v => update(row._id, 'categoryId', v)} className="h-8 w-full" />
                  <Input value={row.brand ?? ''} onChange={e => update(row._id, 'brand', e.target.value)}
                    placeholder="Brand" className="h-8 text-sm" />
                  <Input value={row.unit ?? ''} onChange={e => update(row._id, 'unit', e.target.value)}
                    placeholder="500ml" className="h-8 text-sm" />
                  <Input type="number" min="0" step="0.01" value={row.mrp || ''}
                    onChange={e => update(row._id, 'mrp', Number(e.target.value))}
                    placeholder="0" className="h-8 text-sm" />
                  <Input type="number" min="0" step="0.01" value={row.price || ''}
                    onChange={e => update(row._id, 'price', Number(e.target.value))}
                    placeholder="0" className="h-8 text-sm" />
                  {/* Live image preview */}
                  <div className="w-8 h-8 rounded-lg bg-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
                    {row.imageUrl
                      ? <img src={row.imageUrl} alt="" className="w-8 h-8 object-cover"
                          onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                      : <span className="text-slate-400 text-[10px]">img</span>
                    }
                  </div>
                  <Input value={row.imageUrl ?? ''} onChange={e => update(row._id, 'imageUrl', e.target.value)}
                    placeholder="https://..." className="h-8 text-sm" />
                  <select value={row.tag ?? ''} onChange={e => update(row._id, 'tag', e.target.value || null)}
                    className="h-8 border border-slate-200 rounded-lg px-1.5 text-xs text-slate-800 focus:outline-none focus:border-orange-400">
                    {TAGS.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                  </select>
                  <div className="flex justify-center">
                    <input type="checkbox" checked={row.isActive ?? true}
                      onChange={e => update(row._id, 'isActive', e.target.checked)}
                      className="accent-[#EA580C] w-4 h-4 cursor-pointer" />
                  </div>
                  <button onClick={() => removeRow(row._id)} aria-label="Remove row"
                    className="p-1 rounded-lg hover:bg-red-50 text-slate-500 hover:text-red-500 transition-all">
                    <X size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <button onClick={() => setRows(prev => [...prev, newRow(defaultCatId)])}
            className="mt-3 flex items-center gap-2 text-sm text-orange-600 hover:text-orange-700 font-medium px-1">
            <PlusCircle size={16} /> Add another row
          </button>
        </div>

        <div className="flex items-center justify-between gap-3 p-5 border-t border-slate-100">
          <span className="text-sm text-slate-500">{rows.length} {rows.length === 1 ? 'product' : 'products'} to add</span>
          <div className="flex gap-3">
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
              Save All
            </Button>
          </div>
        </div>
      </div>
    </Backdrop>
  );
}

// ── Excel Import Modal ────────────────────────────────────────────────────────

function ExcelImportModal({ categories, onClose, onSave }: {
  categories: Category[]; onClose: () => void; onSave: () => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [rows, setRows] = useState<RowDraft[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [step, setStep] = useState<'upload' | 'preview'>('upload');

  // Excel gives category names; match them loosely ("Atta, Rice & Dal" ==
  // "atta rice and dal") and put the product in its sub-category when one is
  // given. Nothing unmatched is guessed — the row is flagged instead.
  const norm = (v: any) => String(v ?? '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]/g, '');
  const mains = categories.filter(c => !c.parentId);
  const subs  = categories.filter(c =>  c.parentId);

  const resolveCategory = (mainVal: any, subVal: any): { categoryId: number; error?: string } => {
    const mainName = String(mainVal ?? '').trim();
    const subName  = String(subVal ?? '').trim();
    if (typeof mainVal === 'number' && !subName) {
      return categories.some(c => c.id === mainVal) ? { categoryId: mainVal } : { categoryId: 0, error: `Category id ${mainVal} not found` };
    }
    const main = mainName ? mains.find(c => norm(c.name) === norm(mainName)) : undefined;
    if (subName) {
      const candidates = subs.filter(c => norm(c.name) === norm(subName));
      const sub = main ? candidates.find(c => c.parentId === main.id) : candidates.length === 1 ? candidates[0] : undefined;
      if (sub) return { categoryId: sub.id };
      if (mainName && !main) return { categoryId: 0, error: `Category "${mainName}" not found` };
      if (!main && candidates.length > 1) return { categoryId: 0, error: `Sub-category "${subName}" exists under several categories — fill the category column` };
      return { categoryId: 0, error: main ? `Sub-category "${subName}" not found under "${main.name}"` : `Sub-category "${subName}" not found` };
    }
    if (!mainName) return { categoryId: 0, error: 'Category is empty' };
    // Only a single name given — it may be a main category or a sub-category.
    if (main) return { categoryId: main.id };
    const asSub = subs.filter(c => norm(c.name) === norm(mainName));
    if (asSub.length === 1) return { categoryId: asSub[0].id };
    return { categoryId: 0, error: `Category "${mainName}" not found` };
  };

  // Header-insensitive lookup: "Sub Category", "sub_category", "subCategory" all match.
  const pick = (r: Record<string, any>, ...keys: string[]) => {
    for (const [k, v] of Object.entries(r)) {
      if (keys.includes(k.toLowerCase().replace(/[^a-z]/g, '')) && String(v).trim() !== '') return v;
    }
    return '';
  };

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    const reader = new FileReader();
    reader.onload = async (ev) => {
      try {
        const xl = await import('xlsx');
        const wb = xl.read(ev.target?.result, { type: 'binary' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const raw: any[] = xl.utils.sheet_to_json(ws, { defval: '' });
        if (!raw.length) { setError('Excel file is empty'); return; }
        const parsed: RowDraft[] = raw.map(r => {
          const { categoryId, error: catError } = resolveCategory(
            pick(r, 'categoryid', 'categoryname', 'category', 'maincategory', 'maincategoryname', 'parentcategory'),
            pick(r, 'subcategory', 'subcategoryname', 'subcat', 'subcategoryid'),
          );
          return {
          _id: Math.random().toString(36).slice(2),
          name:       String(r['name']       ?? r['Name']       ?? '').trim(),
          categoryId,
          _catError:  catError,
          brand:      String(r['brand']      ?? r['Brand']      ?? '').trim() || undefined,
          unit:       String(r['unit']       ?? r['Unit']       ?? '').trim() || undefined,
          mrp:        Number(r['mrp']        ?? r['MRP']        ?? 0),
          price:      Number(r['price']      ?? r['Price']      ?? r['selling_price'] ?? 0),
          imageUrl:   String(r['imageUrl']   ?? r['image_url']  ?? r['Image URL'] ?? '').trim() || undefined,
          tag:        (String(r['tag'] ?? r['Tag'] ?? '').trim().toLowerCase() || null) as any,
          isActive:   String(r['isActive']   ?? r['is_active']  ?? r['Active'] ?? 'true').toLowerCase() !== 'false',
          };
        }).filter(r => r.name);
        if (!parsed.length) { setError('No valid rows. Make sure "name" column exists.'); return; }
        setRows(parsed);
        setStep('preview');
      } catch {
        setError('Could not parse file. Please use .xlsx or .csv format.');
      }
    };
    reader.readAsBinaryString(file);
  };

  const downloadTemplate = async () => {
    const xl = await import('xlsx');
    const ws = xl.utils.aoa_to_sheet([
      ['name', 'categoryName', 'subCategoryName', 'brand', 'unit', 'mrp', 'price', 'imageUrl', 'tag', 'isActive'],
      ...subs.slice(0, 2).map((sub, i) => [
        i === 0 ? 'Amul Milk 500ml' : 'Lay\'s Classic Salted',
        mains.find(m => m.id === sub.parentId)?.name ?? '', sub.name,
        i === 0 ? 'Amul' : 'Lay\'s', i === 0 ? '500 ml' : '26g', i === 0 ? 60 : 20, i === 0 ? 55 : 20, '', i === 0 ? 'bestseller' : 'deal', true,
      ]),
    ]);
    const wb = xl.utils.book_new();
    xl.utils.book_append_sheet(wb, ws, 'Products');
    xl.writeFile(wb, 'products_template.xlsx');
  };

  const handleImport = async () => {
    const badCat = rows.filter(r => r._catError);
    if (badCat.length) {
      setError(`${badCat.length} row${badCat.length === 1 ? '' : 's'} have a category that doesn't match (shown in red). Fix the names in Excel and re-upload — e.g. ${badCat[0]._catError}.`);
      return;
    }
    const invalid = rows.findIndex(r => !r.name.trim() || !r.categoryId || !r.mrp || !r.price);
    if (invalid !== -1) { setError(`Row ${invalid + 1}: name, category, mrp, price required`); return; }
    setSaving(true); setError('');
    try {
      const payload = rows.map(({ _id, _catError, ...rest }) => ({
        ...rest,
        mrp: Math.round(Number(rest.mrp) * 100),
        price: Math.round(Number(rest.price) * 100),
      }));
      await catalogApi.bulkCreateProducts(payload);
      onSave();
    } catch (err: any) {
      setError(err?.response?.data?.message ?? 'Import failed');
    } finally { setSaving(false); }
  };

  // "Atta, Rice & Dal › Besan" for sub-categories, so the preview shows where each product lands.
  const catName = (id: number) => {
    const c = categories.find(x => x.id === id);
    if (!c) return '—';
    const parent = c.parentId ? categories.find(x => x.id === c.parentId) : undefined;
    return parent ? `${parent.name} › ${c.name}` : c.name;
  };
  const badCatCount = rows.filter(r => r._catError).length;

  return (
    <Backdrop onClose={onClose}>
      <div className="bg-white rounded-2xl w-full max-w-4xl shadow-xl max-h-[90vh] flex flex-col">
        <ModalHeader title="Import Products from Excel" onClose={onClose} />
        <div className="flex-1 overflow-auto p-4 sm:p-5">
          {error && <ErrorBox msg={error} />}

          {step === 'upload' ? (
            <div className="space-y-5">
              {/* Download template */}
              <div className="flex items-center justify-between p-4 bg-blue-50 border border-blue-100 rounded-xl">
                <div>
                  <p className="text-sm font-semibold text-blue-800">Download Template First</p>
                  <p className="text-xs text-blue-600 mt-0.5">Fill categories by exact name — template auto-fills your current categories</p>
                </div>
                <Button variant="outline" size="sm" onClick={downloadTemplate} className="border-blue-200 text-blue-700 hover:bg-blue-100">
                  <Download size={14} /> Template
                </Button>
              </div>

              {/* Column info */}
              <div className="p-4 bg-slate-50 rounded-xl">
                <p className="text-xs font-semibold text-slate-600 mb-2">EXCEL COLUMNS</p>
                <div className="flex flex-wrap gap-2">
                  {[
                    { col: 'name', req: true }, { col: 'categoryName', req: true }, { col: 'subCategoryName', req: false },
                    { col: 'mrp', req: true }, { col: 'price', req: true },
                    { col: 'brand', req: false }, { col: 'unit', req: false },
                    { col: 'imageUrl', req: false }, { col: 'tag', req: false }, { col: 'isActive', req: false },
                  ].map(({ col, req }) => (
                    <span key={col} className={`text-xs px-2 py-1 rounded-md font-mono ${req ? 'bg-orange-100 text-orange-700' : 'bg-slate-100 text-slate-600'}`}>
                      {col}{req ? ' *' : ''}
                    </span>
                  ))}
                </div>
                <p className="text-xs text-slate-400 mt-2">Fill <span className="font-mono">subCategoryName</span> to put the product inside that sub-category (recommended).</p>
                <p className="text-xs text-slate-400 mt-1">tag values: deal · bestseller · new · fresh · (leave blank for none)</p>
              </div>

              {/* Available categories */}
              <div className="p-4 bg-green-50 border border-green-100 rounded-xl">
                <p className="text-xs font-semibold text-green-800 mb-2">YOUR CATEGORIES (use exact name in Excel)</p>
                <div className="flex flex-wrap gap-1.5">
                  {categories.map(c => (
                    <span key={c.id} className="text-xs bg-white border border-green-200 text-green-700 px-2 py-0.5 rounded-md font-medium">
                      {c.icon} {c.name}
                    </span>
                  ))}
                </div>
              </div>

              {/* Drop zone */}
              <div onClick={() => fileRef.current?.click()}
                className="border-2 border-dashed border-slate-200 hover:border-orange-300 rounded-xl p-10 text-center cursor-pointer transition-colors group">
                <FileSpreadsheet size={36} className="text-slate-300 group-hover:text-orange-400 mx-auto mb-3 transition-colors" />
                <p className="font-semibold text-slate-700">Click to upload Excel / CSV</p>
                <p className="text-sm text-slate-400 mt-1">.xlsx, .xls, .csv supported</p>
                <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={handleFile} />
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-slate-700">
                  {rows.length} products{badCatCount > 0
                    ? <span className="text-red-600"> · {badCatCount} with unmatched category</span>
                    : ' ready to import'}
                </p>
                <button onClick={() => { setStep('upload'); setRows([]); if (fileRef.current) fileRef.current.value = ''; }}
                  className="text-xs text-slate-500 hover:text-slate-700 underline">Re-upload</button>
              </div>
              <div className="border border-slate-100 rounded-xl overflow-hidden overflow-x-auto">
                <div className="overflow-x-auto" data-scroll>
                  <table className="[&_th]:whitespace-nowrap w-full text-sm min-w-[700px]">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-100">
                        {['#', 'Name', 'Category', 'Brand', 'Unit', 'MRP', 'Price', 'Tag', 'Active'].map(h => (
                          <th key={h} className="text-left px-3 py-2.5 text-xs font-semibold text-slate-500 whitespace-nowrap">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {rows.map((row, i) => (
                        <tr key={row._id} className="hover:bg-slate-50/50">
                          <td className="px-3 py-2 text-slate-400 text-xs">{i + 1}</td>
                          <td className="px-3 py-2 font-medium text-slate-800">
                            {row.name || <span className="text-red-400 text-xs">missing!</span>}
                          </td>
                          <td className="px-3 py-2 text-slate-600">
                            {row._catError
                              ? <span className="text-red-600 text-xs font-medium">{row._catError}</span>
                              : catName(row.categoryId)}
                          </td>
                          <td className="px-3 py-2 text-slate-500">{row.brand || '—'}</td>
                          <td className="px-3 py-2 text-slate-500">{row.unit || '—'}</td>
                          <td className="px-3 py-2 text-slate-700">₹{row.mrp}</td>
                          <td className="px-3 py-2 text-slate-700">₹{row.price}</td>
                          <td className="px-3 py-2 text-xs text-slate-500">{row.tag || '—'}</td>
                          <td className="px-3 py-2">
                            <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${row.isActive ? 'bg-green-50 text-green-700' : 'bg-slate-100 text-slate-500'}`}>
                              {row.isActive ? 'Yes' : 'No'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>

        {step === 'preview' && (
          <div className="flex items-center justify-between gap-3 p-5 border-t border-slate-100">
            <span className="text-sm text-slate-500">Importing {rows.length} products</span>
            <div className="flex gap-3">
              <Button variant="outline" onClick={onClose}>Cancel</Button>
              <Button onClick={handleImport} disabled={saving}>
                {saving ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                Import {rows.length} Products
              </Button>
            </div>
          </div>
        )}
      </div>
    </Backdrop>
  );
}

// ── Delete Confirm ────────────────────────────────────────────────────────────

function DeleteConfirm({ name, title = 'Delete Product?', note, onConfirm, onClose, loading }: {
  name: string; title?: string; note?: string; onConfirm: () => void; onClose: () => void; loading: boolean;
}) {
  return (
    <Backdrop onClose={onClose}>
      <div className="bg-white rounded-2xl w-full max-w-sm shadow-xl p-6 text-center">
        <div className="w-12 h-12 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-3">
          <Trash2 size={20} className="text-red-500" />
        </div>
        <h3 className="font-semibold text-slate-800 mb-1">{title}</h3>
        <p className={`text-sm text-slate-500 ${note ? 'mb-2' : 'mb-5'}`}>Are you sure you want to delete <strong>{name}</strong>?</p>
        {note && <p className="text-xs text-slate-400 mb-5">{note}</p>}
        <div className="flex gap-3">
          <Button variant="outline" className="flex-1" onClick={onClose}>Cancel</Button>
          <Button className="flex-1 bg-red-500 hover:bg-red-600" onClick={onConfirm} disabled={loading}>
            {loading && <Loader2 size={14} className="animate-spin" />} Delete
          </Button>
        </div>
      </div>
    </Backdrop>
  );
}

// ── Store Visibility Modal ────────────────────────────────────────────────────

interface GeoCity  { id: number; name: string; stateId: number; state?: { id: number; name: string; country?: { id: number; name: string } } }

function StoreVisibilityModal({ product, onClose }: { product: Product; onClose: () => void }) {
  const [visibility, setVisibility] = useState<StoreVisibilityItem[]>([]);
  const [cities, setCities]         = useState<GeoCity[]>([]);
  const [loading, setLoading]       = useState(true);
  const [saving, setSaving]         = useState(false);
  const [error, setError]           = useState('');

  // Filter state
  const [filterCountry, setFilterCountry] = useState('');
  const [filterState,   setFilterState]   = useState('');
  const [filterCity,    setFilterCity]    = useState('');

  useEffect(() => {
    Promise.all([
      catalogApi.getStoreVisibility(product.id),
      api.get('/api/admin/geo/cities').then(r => r.data.cities as GeoCity[]),
    ]).then(([vis, c]) => {
      setVisibility(vis);
      setCities(c);
    }).catch(() => setError('Failed to load')).finally(() => setLoading(false));
  }, [product.id]);

  // Derive country/state lists from cities
  const countries = Array.from(new Map(
    cities.flatMap(c => c.state?.country ? [[c.state.country.id, c.state.country]] : [])
  ).values());
  const states = Array.from(new Map(
    cities
      .filter(c => !filterCountry || c.state?.country?.id === Number(filterCountry))
      .flatMap(c => c.state ? [[c.state.id, c.state]] : [])
  ).values());
  const filteredCities = cities.filter(c => {
    if (filterState   && c.stateId !== Number(filterState))              return false;
    if (filterCountry && c.state?.country?.id !== Number(filterCountry)) return false;
    return true;
  });

  // Filter visibility by selected city
  const visibleItems = filterCity
    ? visibility.filter(v => v.cityId === Number(filterCity))
    : filterState
      ? visibility.filter(v => filteredCities.some(c => c.id === v.cityId))
      : filterCountry
        ? visibility.filter(v => filteredCities.some(c => c.id === v.cityId))
        : visibility;

  const toggle = (storeId: number) => {
    setVisibility(prev => prev.map(v => v.storeId === storeId ? { ...v, isEnabled: !v.isEnabled } : v));
  };

  const toggleAll = (enabled: boolean) => {
    const ids = new Set(visibleItems.map(v => v.storeId));
    setVisibility(prev => prev.map(v => ids.has(v.storeId) ? { ...v, isEnabled: enabled } : v));
  };

  const save = async () => {
    setSaving(true); setError('');
    try {
      await catalogApi.setStoreVisibility(product.id, visibility);
      onClose();
    } catch { setError('Save failed'); }
    finally { setSaving(false); }
  };

  const enabledCount = visibleItems.filter(v => v.isEnabled).length;

  return (
    <Backdrop onClose={onClose}>
      <div className="bg-white rounded-2xl w-full max-w-lg shadow-xl flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 shrink-0">
          <div>
            <h3 className="font-semibold text-slate-800">Store Visibility</h3>
            <p className="text-xs text-slate-400 mt-0.5 truncate max-w-xs">{product.name}</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400"><X size={16} /></button>
        </div>

        {/* Filters */}
        <div className="px-5 pt-4 pb-3 border-b border-slate-50 shrink-0">
          <p className="text-xs font-medium text-slate-500 mb-2">Filter by location</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div>
              <label className="text-[10px] text-slate-400 flex items-center gap-1 mb-1"><Globe size={10} />Country</label>
              <select value={filterCountry} onChange={e => { setFilterCountry(e.target.value); setFilterState(''); setFilterCity(''); }}
                className="w-full border rounded-lg px-2 py-1.5 text-xs text-gray-700 bg-white">
                <option value="">All</option>
                {countries.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="text-[10px] text-slate-400 flex items-center gap-1 mb-1"><MapPin size={10} />State</label>
              <select value={filterState} onChange={e => { setFilterState(e.target.value); setFilterCity(''); }}
                className="w-full border rounded-lg px-2 py-1.5 text-xs text-gray-700 bg-white">
                <option value="">All</option>
                {states.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div>
              <label className="text-[10px] text-slate-400 flex items-center gap-1 mb-1"><Building2 size={10} />City</label>
              <select value={filterCity} onChange={e => setFilterCity(e.target.value)}
                className="w-full border rounded-lg px-2 py-1.5 text-xs text-gray-700 bg-white">
                <option value="">All</option>
                {filteredCities.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
          </div>
        </div>

        {/* Store List */}
        <div className="flex-1 overflow-y-auto px-5 py-3">
          {loading ? (
            <div className="flex justify-center py-10"><Loader2 className="animate-spin text-slate-300" /></div>
          ) : error ? (
            <p className="text-sm text-red-500 text-center py-8">{error}</p>
          ) : visibleItems.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-8">No stores match the filter</p>
          ) : (
            <>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs text-slate-500">
                  <span className="font-semibold text-slate-700">{enabledCount}</span> / {visibleItems.length} enabled
                </span>
                <div className="flex gap-2">
                  <button onClick={() => toggleAll(true)}  className="text-xs text-green-600 hover:underline">Enable all</button>
                  <span className="text-slate-300">·</span>
                  <button onClick={() => toggleAll(false)} className="text-xs text-red-500 hover:underline">Disable all</button>
                </div>
              </div>
              <div className="space-y-2">
                {visibleItems.map(v => (
                  <div key={v.storeId} className={`flex items-center justify-between p-3 rounded-xl border transition-colors ${v.isEnabled ? 'border-green-100 bg-green-50/40' : 'border-slate-100 bg-slate-50/50'}`}>
                    <div className="flex items-center gap-2.5">
                      <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${v.isEnabled ? 'bg-green-100' : 'bg-slate-100'}`}>
                        <Store size={13} className={v.isEnabled ? 'text-green-600' : 'text-slate-400'} />
                      </div>
                      <span className="text-sm font-medium text-slate-700">{v.storeName}</span>
                    </div>
                    <button
                      onClick={() => toggle(v.storeId)}
                      className={`relative w-10 h-5 rounded-full transition-colors ${v.isEnabled ? 'bg-green-500' : 'bg-slate-300'}`}
                    >
                      <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-all ${v.isEnabled ? 'left-5' : 'left-0.5'}`} />
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-slate-100 shrink-0 flex gap-3">
          <Button variant="outline" className="flex-1" onClick={onClose}>Cancel</Button>
          <Button className="flex-1" onClick={save} disabled={saving || loading}>
            {saving ? <Loader2 size={14} className="animate-spin mr-1" /> : null} Save
          </Button>
        </div>
      </div>
    </Backdrop>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

type ModalState =
  | { type: 'none' }
  | { type: 'single'; product?: Product | null }
  | { type: 'multi' }
  | { type: 'excel' }
  | { type: 'bulk-images' }
  | { type: 'store-product'; product: StoreProduct | null };   // store mode: add / edit the store's own product

// Store mode (dark-store staff): same page, different data source and actions.
// The Product type is in paise, the store API speaks rupees.
type StoreRow = Product & { _s: StoreProduct };
const STORE_FILTERS: { key: ProductFilter; label: string; count?: 'selling' | 'out' | 'low' | 'hidden' }[] = [
  { key: 'selling', label: 'Selling now', count: 'selling' },
  { key: 'low', label: 'Low stock', count: 'low' },
  { key: 'out', label: 'Out of stock', count: 'out' },
  { key: 'hidden', label: 'Hidden', count: 'hidden' },
  { key: 'all', label: 'All products' },
];
const toStoreRow = (p: StoreProduct): StoreRow => ({
  id: p.id, name: p.name, categoryId: p.categoryId, category: p.category ?? undefined, brand: p.brand, unit: p.unit,
  mrp: Math.round(p.mrp * 100), price: Math.round(p.price * 100), imageUrl: p.imageUrl, images: p.images,
  tag: null, isActive: p.isActive, _s: p,
});

async function exportProductsCSV(products: Product[]) {
  const xl = await import('xlsx');
  const ws = xl.utils.aoa_to_sheet([
    ['ID', 'Name', 'Category', 'Brand', 'Unit', 'MRP (paise)', 'Price (paise)', 'MRP (₹)', 'Price (₹)', 'Tag', 'Active'],
    ...products.map(p => [
      p.id, p.name, p.category?.name ?? '', p.brand ?? '', p.unit ?? '',
      p.mrp, p.price, (p.mrp / 100).toFixed(2), (p.price / 100).toFixed(2),
      p.tag ?? '', p.isActive ? 'Yes' : 'No',
    ]),
  ]);
  const wb = xl.utils.book_new();
  xl.utils.book_append_sheet(wb, ws, 'Products');
  xl.writeFile(wb, `products-${new Date().toISOString().slice(0, 10)}.xlsx`);
}

export function ProductListPage({ store = false }: { store?: boolean } = {}) {
  const { can } = usePermission();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useUrlState('search');
  const [categoryFilter, setCategoryFilter] = useState<number | undefined>();
  const [activeOnly, setActiveOnly] = useState(false);
  const [page, setPage] = useState(1);
  const LIMIT = 20;
  const [modal, setModal] = useState<ModalState>({ type: 'none' });
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [visibilityTarget, setVisibilityTarget] = useState<Product | null>(null);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [bulkConfirm, setBulkConfirm] = useState(false);
  const [notice, setNotice] = useState('');
  const [selectingAll, setSelectingAll] = useState(false);
  const [status, setStatus] = useState<ProductFilter>('selling');           // store mode only
  const [counts, setCounts] = useState({ selling: 0, out: 0, low: 0, hidden: 0 });
  const [busyId, setBusyId] = useState<number | null>(null);


  const loadCategories = useCallback(async () => {
    try {
      setCategories(store
        ? (await storeApi.categories()).map(c => ({ ...c, icon: null })) as unknown as Category[]
        : await catalogApi.getCategories());
    } catch {}
  }, [store]);

  // silent: refresh in place (no spinner, scroll stays) after a quick edit on a card.
  const loadProducts = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      if (store) {
        const r = await storeApi.products({ filter: status, q: search.trim() || undefined, categoryId: categoryFilter, page, limit: LIMIT });
        setProducts(r.products.map(toStoreRow)); setTotal(r.total); setCounts(r.counts);
        return;
      }
      const res = await catalogApi.getProducts({ categoryId: categoryFilter, search: search || undefined, activeOnly: activeOnly || undefined, page, limit: LIMIT });
      setProducts(res.products); setTotal(res.total);
      setSelected(new Set());
    } catch (err: any) {
      setError(err?.response?.data?.message ?? 'Failed to load products');
    } finally { setLoading(false); }
  }, [categoryFilter, search, activeOnly, page, status, store]);

  useEffect(() => { setPage(1); }, [search]);   // the top search can change it too
  useEffect(() => { loadCategories(); }, [loadCategories]);
  useEffect(() => { loadProducts(); }, [loadProducts]);

  const handleToggle = async (p: Product) => {
    try {
      const updated = await catalogApi.toggleProduct(p.id);
      setProducts(prev => prev.map(x => x.id === p.id ? updated : x));
    } catch {}
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await (store ? storeApi.removeProduct(deleteTarget.id) : catalogApi.deleteProduct(deleteTarget.id));
      setDeleteTarget(null); loadProducts();
    } catch (err: any) {
      setError(err?.response?.data?.message ?? 'Delete failed');
      setDeleteTarget(null);
    } finally { setDeleting(false); }
  };

  const toggleSelect = (id: number) => setSelected(prev => {
    const next = new Set(prev);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });
  const allSelected = products.length > 0 && products.every(p => selected.has(p.id));
  const toggleSelectAll = () => setSelected(allSelected ? new Set() : new Set(products.map(p => p.id)));

  const selectAllMatching = async () => {
    setSelectingAll(true); setError('');
    try {
      const res = await catalogApi.getProducts({ categoryId: categoryFilter, search: search || undefined, activeOnly: activeOnly || undefined, page: 1, limit: Math.max(total, LIMIT) });
      setSelected(new Set(res.products.map(p => p.id)));
    } catch (err: any) {
      setError(err?.response?.data?.message ?? 'Could not select all products');
    } finally { setSelectingAll(false); }
  };

  const handleBulkDelete = async () => {
    setBulkDeleting(true); setError(''); setNotice('');
    try {
      const res = await catalogApi.bulkDeleteProducts([...selected]);
      setSelected(new Set()); setBulkConfirm(false);
      if (page !== 1) setPage(1); else loadProducts();
      if (res?.skipped > 0 && res.deleted === 0) {
        setError(`These ${res.skipped} product(s) cannot be deleted because they are linked to existing orders or inventory. Please deactivate them instead.`);
      } else if (res?.skipped > 0) {
        setNotice(`${res.deleted} product(s) deleted. ${res.skipped} skipped — they are linked to existing orders or inventory, please deactivate those instead.`);
      } else {
        setNotice(`${res.deleted} product(s) deleted successfully.`);
      }
    } catch (err: any) {
      setError(err?.response?.data?.message ?? 'Bulk delete failed');
      setBulkConfirm(false);
    } finally { setBulkDeleting(false); }
  };

  const closeModal = () => setModal({ type: 'none' });
  const afterSave  = () => { closeModal(); loadProducts(); };
  const totalPages = Math.ceil(total / LIMIT);

  return (
    <div>
      <PageHeader
        title="Products"
        subtitle={loading ? 'Loading...' : store ? `${total} products` : `${total} products`}
        breadcrumbs={store ? [{ label: 'Home' }, { label: 'Products' }] : [{ label: 'Home' }, { label: 'Catalog' }, { label: 'Products' }]}
        action={
          store ? (
            <Button size="sm" onClick={() => setModal({ type: 'store-product', product: null })}>
              <Plus size={14} /> Add Product
            </Button>
          ) : can('catalog.edit') && (
            <div className="flex flex-wrap items-center gap-2">
              <Button size="sm" variant="outline" onClick={() => exportProductsCSV(products)} disabled={products.length === 0}>
                <Download size={14} /> Export Excel
              </Button>
              <Button size="sm" variant="outline" onClick={() => setModal({ type: 'excel' })}>
                <FileSpreadsheet size={14} /> Import Excel
              </Button>
              <Button size="sm" variant="outline" onClick={() => setModal({ type: 'bulk-images' })}>
                <ImageIcon size={14} /> Bulk Images
              </Button>
              <Button size="sm" variant="outline" onClick={() => setModal({ type: 'multi' })}>
                <Upload size={14} /> Add Multiple
              </Button>
              <Button size="sm" onClick={() => setModal({ type: 'single', product: null })}>
                <Plus size={14} /> Add Product
              </Button>
            </div>
          )
        }
      />

      {error && (
        <div className="flex items-center gap-2 p-3 mb-4 bg-red-50 border border-red-100 rounded-xl text-sm text-red-600">
          <AlertCircle size={14} />{error}
        </div>
      )}

      {notice && (
        <div className="flex items-center gap-2 p-3 mb-4 bg-green-50 border border-green-100 rounded-xl text-sm text-green-700">
          <CheckCircle2 size={14} />{notice}
          <button onClick={() => setNotice('')} className="ml-auto text-green-600 hover:text-green-800"><X size={14} /></button>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-4">
        <div className="relative w-full sm:w-auto sm:flex-1 sm:min-w-48 sm:max-w-xs">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <Input placeholder="Search products..." className="pl-9" value={search}
            onChange={e => { setSearch(e.target.value); setPage(1); }} />
        </div>
        {store ? (
          <div className="flex gap-1 bg-white border border-slate-200 rounded-lg p-1 overflow-x-auto max-w-full">
            {STORE_FILTERS.map(f => (
              <button key={f.key} onClick={() => { setStatus(f.key); setPage(1); }}
                className={`px-3 py-1 rounded-md text-sm font-medium whitespace-nowrap ${status === f.key ? 'bg-[#EA580C] text-white' : 'text-slate-600 hover:bg-slate-50'}`}>
                {f.label}{f.count && <span className="opacity-70"> {counts[f.count]}</span>}
              </button>
            ))}
          </div>
        ) : (
          <label className="flex items-center gap-2 px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-600 cursor-pointer">
            <input type="checkbox" checked={activeOnly} onChange={e => { setActiveOnly(e.target.checked); setPage(1); }} className="accent-[#EA580C]" />
            Active only
          </label>
        )}
        {can('catalog.edit') && products.length > 0 && !loading && (
          <label className="flex items-center gap-2 px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-600 cursor-pointer">
            <input type="checkbox" checked={allSelected} onChange={toggleSelectAll} className="accent-[#EA580C]" />
            Select all on page
          </label>
        )}
      </div>

      {/* Bulk action bar */}
      {selected.size > 0 && (
        <div className="sticky top-2 z-20 flex flex-wrap items-center gap-3 p-3 mb-4 bg-orange-50 border border-orange-200 rounded-xl shadow-sm">
          <span className="text-sm font-semibold text-orange-800">
            {selected.size >= total && total > products.length ? `All ${total} products selected` : `${selected.size} selected`}
          </span>
          {allSelected && selected.size < total && (
            <button onClick={selectAllMatching} disabled={selectingAll}
              className="text-sm font-semibold text-[#EA580C] hover:underline disabled:opacity-60 flex items-center gap-1">
              {selectingAll && <Loader2 size={12} className="animate-spin" />}
              Select all {total} products
            </button>
          )}
          <button onClick={() => setSelected(new Set())} className="text-sm text-slate-500 hover:text-slate-700 underline">Clear</button>
          <Button size="sm" className="ml-auto bg-red-500 hover:bg-red-600" onClick={() => setBulkConfirm(true)}>
            <Trash2 size={14} /> Delete selected
          </Button>
        </div>
      )}

      {/* Category filter tabs — Main → Sub hierarchy */}
      {(() => {
        const mains = categories.filter(c => !c.parentId);
        const subs  = categories.filter(c =>  c.parentId);
        const hasHierarchy = mains.length > 0 && subs.length > 0;

        return (
          <div className="mb-5 space-y-2">
            {/* All button */}
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              <button onClick={() => { setCategoryFilter(undefined); setPage(1); }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${!categoryFilter ? 'bg-[#EA580C] text-white' : 'bg-white border border-slate-200 text-slate-600 hover:border-orange-200'}`}>
                All
              </button>
              {hasHierarchy
                ? mains.map(main => {
                    const children = subs.filter(s => s.parentId === main.id);
                    if (!children.length) return null;
                    return (
                      <React.Fragment key={main.id}>
                        {/* Main category label */}
                        <span className="px-2 py-1.5 text-xs font-bold text-slate-400 whitespace-nowrap flex items-center">
                          {main.icon} {main.name} ›
                        </span>
                        {children.map(sub => (
                          <button key={sub.id} onClick={() => { setCategoryFilter(sub.id); setPage(1); }}
                            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${categoryFilter === sub.id ? 'bg-[#EA580C] text-white' : 'bg-white border border-slate-200 text-slate-600 hover:border-orange-200'}`}>
                            {sub.icon} {sub.name}
                          </button>
                        ))}
                      </React.Fragment>
                    );
                  })
                : categories.map(cat => (
                    <button key={cat.id} onClick={() => { setCategoryFilter(cat.id); setPage(1); }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${categoryFilter === cat.id ? 'bg-[#EA580C] text-white' : 'bg-white border border-slate-200 text-slate-600 hover:border-orange-200'}`}>
                      {cat.icon} {cat.name}
                    </button>
                  ))
              }
            </div>
          </div>
        );
      })()}

      {/* Select-all row */}
      {can('catalog.edit') && products.length > 0 && (
        <div className="flex items-center gap-2 mb-3">
          <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer select-none">
            <input
              type="checkbox"
              className="accent-[#EA580C] w-4 h-4"
              checked={products.length > 0 && selected.size === products.length}
              onChange={toggleSelectAll}
            />
            Select all ({products.length})
          </label>
        </div>
      )}

      {/* Product grid */}
      {loading ? (
        <div className="flex items-center justify-center py-20 text-slate-400">
          <Loader2 size={24} className="animate-spin mr-2" /> Loading products...
        </div>
      ) : products.length === 0 ? (
        <div className="text-center py-20 text-slate-400">
          <Package size={40} className="mx-auto mb-3 text-slate-200" />
          <p className="font-medium">No products found</p>
          <p className="text-sm mt-1">Try a different search or import from Excel</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
          {products.map(product => (
            <div key={product.id} className={`relative bg-white rounded-2xl border overflow-hidden hover:shadow-sm transition-all group ${
              selected.has(product.id) ? 'border-orange-400 ring-2 ring-orange-200'
                : product.isActive ? 'border-slate-100 hover:border-orange-200' : 'border-red-300 hover:border-red-400'
            }`}>
              {can('catalog.edit') && (
                <label className="absolute top-2 left-2 z-10 w-7 h-7 flex items-center justify-center bg-white/90 rounded-lg shadow-sm cursor-pointer" title="Select">
                  <input type="checkbox" checked={selected.has(product.id)} onChange={() => toggleSelect(product.id)}
                    className="w-4 h-4 accent-[#EA580C] cursor-pointer" />
                </label>
              )}
              <ProductThumb imageUrl={product.imageUrl} name={product.name} isActive={product.isActive} />
              <div className="p-4">
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-orange-50 text-orange-700">
                  {product.category?.name ?? 'Uncategorised'}
                </span>
                {store && (product as StoreRow)._s.own && <span className="ml-1.5 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-teal-50 text-teal-700">My product</span>}
                {store && (product as StoreRow)._s.hidden && <span className="ml-1.5 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700">Hidden here</span>}
                <h3 className="font-semibold text-slate-800 mt-2 mb-0.5 text-sm leading-snug">{product.name}</h3>
                <p className="text-xs text-slate-400">{product.brand}{product.brand && product.unit ? ' · ' : ''}{product.unit}</p>
                <div className="flex items-center gap-2 mt-3">
                  <span className="font-bold text-slate-900 text-sm">{money(product.price)}</span>
                  {product.mrp !== product.price && (
                    <span className="text-xs text-slate-400 line-through">{money(product.mrp)}</span>
                  )}
                  {store ? (
                    <div className="ml-auto flex items-center gap-1.5">
                      <span className={`text-[10px] font-medium ${(product as StoreRow)._s.hidden ? 'text-slate-400' : 'text-green-600'}`}>
                        {(product as StoreRow)._s.hidden ? 'Hidden' : 'Showing'}
                      </span>
                      <Switch on={!(product as StoreRow)._s.hidden} label={(product as StoreRow)._s.hidden ? 'Hidden for your store' : 'Showing at your store'}
                        busy={busyId === product.id}
                        onClick={async () => {
                          const sp = (product as StoreRow)._s;
                          setBusyId(product.id); setError('');
                          try { await storeApi.setHidden(sp.id, !sp.hidden); await loadProducts(true); }
                          catch (err) { setError(errMsg(err, 'Could not update the product')); }
                          finally { setBusyId(null); }
                        }} />
                    </div>
                  ) : (
                  <div className="ml-auto flex items-center gap-1.5">
                    <span className={`text-[10px] font-medium ${product.isActive ? 'text-green-600' : 'text-slate-400'}`}>
                      {product.isActive ? 'Active' : 'Inactive'}
                    </span>
                    <button
                      type="button"
                      disabled={!can('catalog.edit')}
                      onClick={() => handleToggle(product)}
                      title={product.isActive ? 'Click to deactivate' : 'Click to activate'}
                      className={`relative inline-flex items-center w-9 h-5 rounded-full shrink-0 transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                        product.isActive ? 'bg-green-500' : 'bg-slate-300'
                      }`}
                    >
                      <span className={`inline-block w-4 h-4 bg-white rounded-full shadow transform transition-transform ${
                        product.isActive ? 'translate-x-4' : 'translate-x-0.5'
                      }`} />
                    </button>
                  </div>
                  )}
                </div>
                {store ? (
                  <div className="flex items-center justify-between gap-2 mt-3 pt-3 border-t border-slate-50">
                    <span className="text-[11px] text-slate-400">Stock</span>
                    <StockCell p={(product as StoreRow)._s} onSaved={() => loadProducts(true)} />
                  </div>
                ) : (
                  <p className="text-[10px] text-slate-400 mt-1">
                    Manage stock → <a href="/catalog/inventory" className="text-orange-500 hover:underline">Inventory</a>
                  </p>
                )}
                {store && (product as StoreRow)._s.own && (
                  <div className="flex gap-2 mt-3 pt-3 border-t border-slate-50">
                    <Button variant="outline" size="sm" className="flex-1" onClick={() => setModal({ type: 'store-product', product: (product as StoreRow)._s })}>
                      <Edit2 size={12} /> Edit
                    </Button>
                    <Button variant="ghost" size="icon" className="text-red-500 hover:bg-red-50" onClick={() => setDeleteTarget(product)}>
                      <Trash2 size={14} />
                    </Button>
                  </div>
                )}
                {store && !(product as StoreRow)._s.own && (product as StoreRow)._s.stockQty != null && (
                  <button className="mt-2 text-[11px] text-slate-400 hover:text-slate-600 underline" disabled={busyId === product.id}
                    onClick={async () => {
                      setBusyId(product.id);
                      try { await storeApi.removeStock(product.id); await loadProducts(true); }
                      catch (err) { setError(errMsg(err, 'Could not clear the count')); }
                      finally { setBusyId(null); }
                    }}>Clear stock count</button>
                )}
                {can('catalog.edit') && (
                  <div className="flex gap-2 mt-3 pt-3 border-t border-slate-50">
                    <Button variant="outline" size="sm" className="flex-1" onClick={() => setModal({ type: 'single', product })}>
                      <Edit2 size={12} /> Edit
                    </Button>
                    <Button variant="ghost" size="icon" className="text-blue-500 hover:bg-blue-50" title="Store Visibility" onClick={() => setVisibilityTarget(product)}>
                      <Eye size={14} />
                    </Button>
                    <Button variant="ghost" size="icon" className="text-red-500 hover:bg-red-50" onClick={() => setDeleteTarget(product)}>
                      <Trash2 size={14} />
                    </Button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-6">
          <p className="text-sm text-slate-500">Page {page} of {totalPages}</p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</Button>
            <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</Button>
          </div>
        </div>
      )}

      {modal.type === 'store-product' && <StoreProductModal product={modal.product} categories={categories as any} onClose={closeModal} onSaved={afterSave} />}
      {modal.type === 'single'       && <ProductModal product={modal.product} categories={categories} onClose={closeModal} onSave={afterSave} />}
      {modal.type === 'multi'        && <MultiAddModal categories={categories} onClose={closeModal} onSave={afterSave} />}
      {modal.type === 'excel'        && <ExcelImportModal categories={categories} onClose={closeModal} onSave={afterSave} />}
      {modal.type === 'bulk-images'  && <BulkImageUploadModal onClose={closeModal} onDone={afterSave} />}

      {bulkConfirm && (
        <DeleteConfirm
          title="Delete Products?"
          name={`${selected.size} selected product${selected.size === 1 ? '' : 's'}`}
          note="Their stock entries are removed too. Products that already have orders are archived (hidden) so old orders stay intact."
          onConfirm={handleBulkDelete} onClose={() => setBulkConfirm(false)} loading={deleting} />
      )}
      {deleteTarget && <DeleteConfirm name={deleteTarget.name} onConfirm={handleDelete} onClose={() => setDeleteTarget(null)} loading={deleting} />}
      {bulkConfirm && (
        <Backdrop onClose={() => setBulkConfirm(false)}>
          <div className="bg-white rounded-2xl w-full max-w-sm shadow-xl p-6 text-center">
            <div className="w-12 h-12 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-3">
              <Trash2 size={20} className="text-red-500" />
            </div>
            <h3 className="font-semibold text-slate-800 mb-1">Delete {selected.size} Products?</h3>
            <p className="text-sm text-slate-500 mb-5">This will permanently delete the selected products. This action cannot be undone.</p>
            <div className="flex gap-3">
              <Button variant="outline" className="flex-1" onClick={() => setBulkConfirm(false)}>Cancel</Button>
              <Button className="flex-1 bg-red-500 hover:bg-red-600" onClick={handleBulkDelete} disabled={bulkDeleting}>
                {bulkDeleting && <Loader2 size={14} className="animate-spin" />} Delete All
              </Button>
            </div>
          </div>
        </Backdrop>
      )}
      {visibilityTarget && <StoreVisibilityModal product={visibilityTarget} onClose={() => setVisibilityTarget(null)} />}
    </div>
  );
}
