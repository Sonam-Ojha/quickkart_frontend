import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Pencil, Trash2, Store, X, AlertCircle, Loader2, KeyRound, Package, MapPin, Landmark, ClipboardCheck } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import ImageUploadField from '../../components/common/ImageUploadField';
import { darkStoreApi, DarkStore } from '../dark-stores/api';
import { Switch } from '../food/RestaurantListPage';
import { StaffLoginsModal, StaffOps } from '../food/StaffLoginsModal';
import { sellersApi, Seller, SellerPayload } from './api';

const LABEL = 'text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5 block';
const SELECT = 'w-full h-10 border border-slate-200 rounded-lg px-3 text-sm text-slate-700 bg-white outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100';

const sellerOps: StaffOps = {
  list: sellersApi.staff, create: sellersApi.createStaff, update: sellersApi.updateStaff, remove: sellersApi.removeStaff,
};

const maskAcc = (n: string | null) => (n ? `••••${n.slice(-4)}` : null);

function SellerModal({ seller, stores, onClose, onSaved }: {
  seller: Seller | null; stores: DarkStore[]; onClose: () => void; onSaved: () => void;
}) {
  const [form, setForm] = useState<SellerPayload>({
    storeId:       seller?.storeId ?? stores[0]?.id,
    name:          seller?.name ?? '',
    description:   seller?.description ?? '',
    imageUrl:      seller?.imageUrl ?? '',
    address:       seller?.address ?? '',
    lat:           seller?.lat ?? '',
    lng:           seller?.lng ?? '',
    phone:         seller?.phone ?? '',
    gstin:         seller?.gstin ?? '',
    commissionPct: seller != null ? Number(seller.commissionPct) : 10,
    openTime:      seller?.openTime ?? '',
    closeTime:     seller?.closeTime ?? '',
    sortOrder:     seller?.sortOrder ?? 0,
    isActive:      seller?.isActive ?? true,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const set = (k: keyof SellerPayload, v: unknown) => setForm(f => ({ ...f, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name?.trim()) { setError('Shop name is required'); return; }
    if (!form.address?.trim()) { setError('Shop address is required'); return; }
    if (!form.storeId) { setError('Choose the area'); return; }
    if (!!form.openTime !== !!form.closeTime) { setError('Set both opening and closing time, or neither'); return; }
    setSaving(true); setError('');
    try {
      const payload: SellerPayload = {
        ...form,
        lat: form.lat === '' ? null : Number(form.lat),
        lng: form.lng === '' ? null : Number(form.lng),
        openTime: form.openTime || null,
        closeTime: form.closeTime || null,
        imageUrl: form.imageUrl || null,
        gstin: form.gstin || null,
      };
      seller ? await sellersApi.update(seller.id, payload) : await sellersApi.create(payload);
      onSaved();
    } catch (err: any) {
      setError(err?.response?.data?.message ?? 'Something went wrong');
    } finally { setSaving(false); }
  };

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        <div className="px-4 sm:px-6 py-4 shrink-0 bg-gradient-to-r from-orange-50 to-teal-50 flex items-start justify-between gap-3">
          <div>
            <h2 className="font-bold text-slate-800 text-lg">{seller ? 'Edit' : 'Add'} grocery seller</h2>
            <p className="text-sm text-slate-500 mt-0.5">A local shop with its own products and stock. Customers in the chosen area can order from it.</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-white/70 text-slate-400"><X size={18} /></button>
        </div>
        <form onSubmit={submit} className="flex flex-col flex-1 min-h-0">
          <div className="p-4 sm:p-6 space-y-4 overflow-y-auto">
            {error && <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-100 rounded-xl text-sm text-red-600"><AlertCircle size={14} />{error}</div>}
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
              <div className="lg:col-span-3 space-y-3">
                <div>
                  <label className={LABEL}>Area (dark store) *</label>
                  <select value={form.storeId ?? ''} onChange={e => set('storeId', Number(e.target.value))} className={SELECT}>
                    {stores.map(s => <option key={s.id} value={s.id}>{s.name}{s.city ? ` — ${s.city}` : ''}</option>)}
                  </select>
                </div>
                <div>
                  <label className={LABEL}>Shop name *</label>
                  <Input value={form.name ?? ''} onChange={e => set('name', e.target.value)} placeholder="e.g. Sharma Kirana Store" className="h-10" />
                </div>
                <div>
                  <label className={LABEL}>About the shop</label>
                  <Input value={form.description ?? ''} onChange={e => set('description', e.target.value)} placeholder="e.g. Daily groceries, dairy and household items" className="h-10" />
                </div>
                <div>
                  <label className={LABEL}>Shop address (rider pickup) *</label>
                  <textarea value={form.address ?? ''} onChange={e => set('address', e.target.value)} rows={2}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div><label className={LABEL}>Latitude</label><Input value={String(form.lat ?? '')} onChange={e => set('lat', e.target.value)} placeholder="25.79" className="h-10" /></div>
                  <div><label className={LABEL}>Longitude</label><Input value={String(form.lng ?? '')} onChange={e => set('lng', e.target.value)} placeholder="81.12" className="h-10" /></div>
                  <div><label className={LABEL}>Shop phone</label><Input value={form.phone ?? ''} onChange={e => set('phone', e.target.value)} inputMode="tel" className="h-10" /></div>
                  <div><label className={LABEL}>GSTIN</label><Input value={form.gstin ?? ''} onChange={e => set('gstin', e.target.value)} placeholder="Optional" className="h-10 uppercase" /></div>
                </div>
              </div>
              <div className="lg:col-span-2 space-y-3">
                <ImageUploadField label="Shop photo" value={form.imageUrl ?? ''} onChange={url => set('imageUrl', url)} aspectRatio={1} previewClassName="h-36" />
                <div>
                  <label className={LABEL}>Jhatpats commission (%) *</label>
                  <Input type="number" min={0} max={100} step="0.5" value={String(form.commissionPct ?? '')} onChange={e => set('commissionPct', e.target.value)} className="h-10" />
                  <p className="text-xs text-slate-400 mt-1">Cut from the item price of every delivered order. The seller gets the rest.</p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div><label className={LABEL}>Opens</label><Input type="time" value={form.openTime ?? ''} onChange={e => set('openTime', e.target.value)} className="h-10" /></div>
                  <div><label className={LABEL}>Closes</label><Input type="time" value={form.closeTime ?? ''} onChange={e => set('closeTime', e.target.value)} className="h-10" /></div>
                </div>
                <p className="text-xs text-slate-400">Leave both empty for open all day.</p>
                <label className="flex items-center gap-2 text-sm text-slate-700">
                  <input type="checkbox" checked={!!form.isActive} onChange={e => set('isActive', e.target.checked)} /> Listed (customers can see this shop)
                </label>
              </div>
            </div>
          </div>
          <div className="px-4 sm:px-6 py-3 border-t border-slate-100 flex justify-end gap-2 shrink-0">
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving && <Loader2 size={14} className="animate-spin" />} {seller ? 'Save changes' : 'Add seller'}</Button>
          </div>
        </form>
      </div>
    </div>
  );
}

/** Admin: grocery sellers (local shops) — add, edit, logins, products waiting. */
export function SellerListPage() {
  const navigate = useNavigate();
  const [sellers, setSellers] = useState<Seller[]>([]);
  const [stores, setStores] = useState<DarkStore[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<Seller | null | 'new'>(null);
  const [logins, setLogins] = useState<Seller | null>(null);
  const [busy, setBusy] = useState<number | null>(null);

  const load = async () => {
    setError('');
    try {
      const [s, st] = await Promise.all([sellersApi.list(), darkStoreApi.getAll()]);
      setSellers(s);
      setStores(st);
    } catch (err: any) {
      setError(err?.response?.data?.message ?? 'Could not load sellers');
    } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const act = async (id: number, fn: () => Promise<unknown>) => {
    setBusy(id); setError('');
    try { await fn(); await load(); }
    catch (err: any) { setError(err?.response?.data?.message ?? 'Something went wrong'); }
    finally { setBusy(null); }
  };

  const waiting = sellers.reduce((n, s) => n + (s.products?.awaiting ?? 0), 0);

  return (
    <div>
      <PageHeader
        title="Grocery Sellers"
        subtitle="Local shops selling on Jhatpats. Each has its own products, stock and panel login."
        action={<>
          <Button variant="outline" onClick={() => navigate('/sellers/approvals')}>
            <ClipboardCheck size={15} /> Product approvals{waiting > 0 && <span className="ml-1 min-w-[20px] h-5 px-1.5 rounded-full bg-[#EA580C] text-white text-[11px] font-bold inline-flex items-center justify-center">{waiting}</span>}
          </Button>
          <Button onClick={() => setEditing('new')} disabled={!stores.length}><Plus size={15} /> Add seller</Button>
        </>}
      />
      {error && <div className="flex items-center gap-2 p-3 mb-4 bg-red-50 border border-red-100 rounded-xl text-sm text-red-600"><AlertCircle size={14} />{error}</div>}

      {loading ? (
        <div className="flex items-center justify-center py-16 text-slate-400"><Loader2 size={20} className="animate-spin mr-2" /> Loading...</div>
      ) : sellers.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-10 text-center">
          <Store size={28} className="mx-auto text-slate-300" />
          <p className="font-semibold text-slate-700 mt-2">No grocery sellers yet</p>
          <p className="text-sm text-slate-500 mt-1">Add a local shop, then create a login for its owner so they can add their products.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {sellers.map(s => (
            <div key={s.id} className={`bg-white rounded-2xl border p-4 ${s.isActive ? 'border-slate-200' : 'border-slate-200 opacity-70'}`}>
              <div className="flex items-start gap-3">
                {s.imageUrl
                  ? <img src={s.imageUrl} alt="" className="w-14 h-14 rounded-xl object-cover shrink-0" />
                  : <div className="w-14 h-14 rounded-xl bg-orange-50 text-[#EA580C] flex items-center justify-center shrink-0"><Store size={22} /></div>}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-bold text-slate-900 truncate">{s.name}</h3>
                    <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${s.openNow ? 'bg-green-50 text-green-700' : 'bg-slate-100 text-slate-500'}`}>{s.openNow ? 'Open now' : 'Closed'}</span>
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-1"><MapPin size={12} /> {s.store?.name ?? '—'} · {s.commissionPct}% commission</div>
                  <div className="text-xs text-slate-500 truncate">{s.address}</div>
                </div>
                <span className="flex items-center gap-2 text-xs text-slate-500">
                  <Switch on={s.isActive} label={s.isActive ? 'Listed' : 'Hidden'} busy={busy === s.id} onClick={() => act(s.id, () => sellersApi.toggle(s.id))} />
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 mt-3 text-center">
                <div className="rounded-lg bg-slate-50 py-2"><div className="text-sm font-bold text-slate-800">{s.products?.live ?? 0}</div><div className="text-[11px] text-slate-500">Live products</div></div>
                <button onClick={() => navigate(`/sellers/approvals?seller=${s.id}`)} className={`rounded-lg py-2 ${s.products?.awaiting ? 'bg-orange-50' : 'bg-slate-50'}`}>
                  <div className={`text-sm font-bold ${s.products?.awaiting ? 'text-[#C2410C]' : 'text-slate-800'}`}>{s.products?.awaiting ?? 0}</div><div className="text-[11px] text-slate-500">Waiting approval</div>
                </button>
                <div className="rounded-lg bg-slate-50 py-2"><div className="text-sm font-bold text-slate-800">{s.logins ?? 0}</div><div className="text-[11px] text-slate-500">Logins</div></div>
              </div>
              <div className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
                <Landmark size={13} />
                {s.bankAccountNumber ? `${s.bankAccountName ?? ''} · ${s.bankName ?? 'Bank'} ${maskAcc(s.bankAccountNumber)} · ${s.bankIfsc ?? ''}` : s.upiId ? `UPI ${s.upiId}` : <span className="text-amber-700">Payout account not added yet</span>}
              </div>
              <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={() => setEditing(s)}><Pencil size={13} /> Edit</Button>
                <Button size="sm" variant="outline" onClick={() => setLogins(s)}><KeyRound size={13} /> Logins</Button>
                <Button size="sm" variant="outline" onClick={() => navigate(`/sellers/approvals?seller=${s.id}&status=approved`)}><Package size={13} /> Products</Button>
                <Button size="sm" variant="ghost" className="ml-auto text-red-500 hover:bg-red-50"
                  onClick={() => window.confirm(`Delete ${s.name}? This can't be undone.`) && act(s.id, () => sellersApi.remove(s.id))}>
                  <Trash2 size={13} />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {editing && (
        <SellerModal seller={editing === 'new' ? null : editing} stores={stores}
          onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load(); }} />
      )}
      {logins && (
        <StaffLoginsModal restaurant={logins} ops={sellerOps} onClose={() => { setLogins(null); load(); }}
          blurb="These people can add and edit this shop's products, update stock and see payouts — for this shop only."
          emptyText="No logins yet — create one for the shop owner so they can add products." />
      )}
    </div>
  );
}
