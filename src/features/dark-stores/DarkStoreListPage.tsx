import React, { useState, useEffect } from 'react';
import { Plus, MapPin, Package, Loader2, AlertCircle, Edit2, Trash2, X, ArrowRight, Users } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { usePermission } from '../../hooks/usePermission';
import { useUrlState } from '../../hooks/useUrlState';
import api from '../../lib/api';
import { darkStoreApi, DarkStore, DarkStorePayload } from './api';
import { StaffLoginsModal, StaffOps } from '../food/StaffLoginsModal';

const storeStaffOps: StaffOps = {
  list: darkStoreApi.staff, create: darkStoreApi.createStaff, update: darkStoreApi.updateStaff, remove: darkStoreApi.removeStaff,
};

// ── Modal ─────────────────────────────────────────────────

function StoreModal({ store, addIn, onClose, onSave }: { store?: DarkStore | null; addIn?: number; onClose: () => void; onSave: () => void }) {
  const [form, setForm] = useState<DarkStorePayload>({
    name: store?.name ?? '',
    address: store?.address ?? '',
    city: store?.city ?? '',
    cityId: store?.cityId ?? undefined,
    lat: store?.lat != null ? Number(store.lat) : undefined,
    lng: store?.lng != null ? Number(store.lng) : undefined,
    radius: store?.radius != null ? Number(store.radius) : 10,
    isActive: store?.isActive ?? true,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // State -> City dropdowns. Only the city (id + name) is saved on the store.
  const [states, setStates] = useState<{ id: number; name: string }[]>([]);
  const [cities, setCities] = useState<{ id: number; stateId: number; name: string }[]>([]);
  const [stateId, setStateId] = useState<number | ''>('');
  useEffect(() => {
    Promise.all([api.get('/api/admin/geo/states'), api.get('/api/admin/geo/cities')]).then(([sr, cr]) => {
      const st = (sr.data.states as any[]).filter(s => s.isActive !== false);
      const ct = (cr.data.cities as any[]).filter(c => c.isActive !== false);
      setStates(st); setCities(ct);
      // Editing, or adding from Areas: pre-select the city and its state.
      const cur = ct.find(c => (!store && c.id === addIn) || (store?.cityId && c.id === store.cityId) ||
        (!store?.cityId && store?.city && c.name.toLowerCase() === store.city.toLowerCase()));
      if (cur) {
        setStateId(cur.stateId);
        setForm(f => ({ ...f, cityId: cur.id, city: cur.name }));
      }
    }).catch(() => {});
  }, []);
  const stateCities = cities.filter(c => c.stateId === stateId);

  const set = (k: keyof DarkStorePayload, v: any) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.address || !form.cityId) { setError('Name, address, state and city are required'); return; }
    setSaving(true); setError('');
    try {
      store ? await darkStoreApi.update(store.id, form) : await darkStoreApi.create(form);
      onSave();
    } catch (err: any) {
      setError(err?.response?.data?.message ?? 'Something went wrong');
    } finally { setSaving(false); }
  };

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-md shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-slate-100">
          <h2 className="font-semibold text-slate-800">{store ? 'Edit Store' : 'Add Dark Store'}</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400"><X size={16} /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-100 rounded-lg text-sm text-red-600"><AlertCircle size={14} />{error}</div>}
          <div>
            <label className="text-xs font-medium text-slate-600 mb-1 block">Store Name *</label>
            <Input value={form.name} onChange={e => set('name', e.target.value)} placeholder="e.g. Sector-15 Faridabad" />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-600 mb-1 block">Address *</label>
            <Input value={form.address} onChange={e => set('address', e.target.value)} placeholder="Full address" />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-600 mb-1 block">State *</label>
            <select
              value={stateId}
              onChange={e => { setStateId(e.target.value ? Number(e.target.value) : ''); setForm(f => ({ ...f, cityId: undefined, city: '' })); }}
              className="w-full h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm"
            >
              <option value="">Select state</option>
              {states.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-slate-600 mb-1 block">City *</label>
            <select
              value={form.cityId ?? ''}
              disabled={!stateId}
              onChange={e => {
                const c = stateCities.find(x => x.id === Number(e.target.value));
                setForm(f => ({ ...f, cityId: c?.id, city: c?.name ?? '' }));
              }}
              className="w-full h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm disabled:bg-slate-50 disabled:text-slate-400"
            >
              <option value="">{stateId ? 'Select city' : 'Select state first'}</option>
              {stateCities.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-600 mb-1 block">Latitude</label>
              <Input type="number" step="any" value={form.lat ?? ''} onChange={e => set('lat', e.target.value ? Number(e.target.value) : undefined)} placeholder="28.4089" />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600 mb-1 block">Longitude</label>
              <Input type="number" step="any" value={form.lng ?? ''} onChange={e => set('lng', e.target.value ? Number(e.target.value) : undefined)} placeholder="77.3178" />
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-slate-600 mb-1 block">
              Delivery Area (store se kitne km tak order milega?)
            </label>
            <div className="flex gap-2 flex-wrap mb-2">
              {[3, 5, 10, 15, 20].map(km => (
                <button
                  key={km}
                  type="button"
                  onClick={() => set('radius', km)}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors ${
                    form.radius === km
                      ? 'bg-orange-500 text-white border-orange-500'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-orange-300'
                  }`}
                >
                  {km} km
                </button>
              ))}
            </div>
            <div className="text-xs text-slate-500 bg-slate-50 rounded-lg px-3 py-2">
              {form.radius && form.radius <= 3  && '🏘️ Nearby colony only — for a small neighbourhood'}
              {form.radius && form.radius === 5  && '🏙️ Nearby areas — covers a sector or two'}
              {form.radius && form.radius === 10 && '🗺️ Covers most of the city (recommended)'}
              {form.radius && form.radius === 15 && '📍 Covers a large city plus surrounding areas'}
              {form.radius && form.radius === 20 && '🚀 Very large area — a whole district or multiple cities'}
            </div>
          </div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={form.isActive ?? true} onChange={e => set('isActive', e.target.checked)} className="accent-[#EA580C]" />
            <span className="text-sm text-slate-600">Active</span>
          </label>
          <div className="flex gap-3 pt-1">
            <Button type="button" variant="outline" className="flex-1" onClick={onClose}>Cancel</Button>
            <Button type="submit" className="flex-1" disabled={saving}>
              {saving && <Loader2 size={14} className="animate-spin" />}
              {store ? 'Save Changes' : 'Add Store'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

function DeleteConfirm({ name, onConfirm, onClose, loading }: { name: string; onConfirm: () => void; onClose: () => void; loading: boolean }) {
  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-sm shadow-xl p-6 text-center">
        <div className="w-12 h-12 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-3"><Trash2 size={20} className="text-red-500" /></div>
        <h3 className="font-semibold text-slate-800 mb-1">Delete Store?</h3>
        <p className="text-sm text-slate-500 mb-5">Are you sure you want to delete <strong>{name}</strong>?</p>
        <div className="flex gap-3">
          <Button variant="outline" className="flex-1" onClick={onClose}>Cancel</Button>
          <Button className="flex-1 bg-red-500 hover:bg-red-600" onClick={onConfirm} disabled={loading}>
            {loading && <Loader2 size={14} className="animate-spin" />} Delete
          </Button>
        </div>
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────

export function DarkStoreListPage() {
  const { can } = usePermission();
  const [stores, setStores] = useState<DarkStore[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  // ?addIn=<city id> opens the add form for that city (from the Areas page).
  const [addIn, setAddIn] = useUrlState('addIn');
  const [modal, setModal] = useState<{ open: boolean; store?: DarkStore | null }>({ open: !!addIn && can('dark_stores.edit') });
  const closeModal = () => { setModal({ open: false }); setAddIn(''); };
  const [deleteTarget, setDeleteTarget] = useState<DarkStore | null>(null);
  const [staffFor, setStaffFor] = useState<DarkStore | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = async () => {
    setLoading(true); setError('');
    try { setStores(await darkStoreApi.getAll()); }
    catch (err: any) { setError(err?.response?.data?.message ?? 'Failed to load stores'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleToggle = async (s: DarkStore) => {
    try {
      const updated = await darkStoreApi.toggle(s.id);
      setStores(prev => prev.map(x => x.id === s.id ? updated : x));
    } catch {}
  };

  const [foodSaving, setFoodSaving] = useState<number | null>(null);
  const handleFoodToggle = async (s: DarkStore) => {
    setFoodSaving(s.id);
    try {
      const updated = await darkStoreApi.update(s.id, { foodEnabled: !s.foodEnabled });
      setStores(prev => prev.map(x => x.id === s.id ? { ...x, ...updated } : x));
    } catch (err: any) {
      setError(err?.response?.data?.message ?? 'Could not update food delivery');
    } finally { setFoodSaving(null); }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try { await darkStoreApi.remove(deleteTarget.id); setDeleteTarget(null); load(); }
    catch (err: any) { setError(err?.response?.data?.message ?? 'Delete failed'); setDeleteTarget(null); }
    finally { setDeleting(false); }
  };

  const navigate = useNavigate();
  const activeCount = stores.filter(s => s.isActive).length;

  return (
    <div>
      <PageHeader
        title="Dark Stores"
        subtitle={loading ? 'Loading...' : `${activeCount} active / ${stores.length} total`}
        breadcrumbs={[{ label: 'Home' }, { label: 'Dark Stores' }]}
        action={can('dark_stores.edit') && (
          <Button size="sm" onClick={() => setModal({ open: true, store: null })}>
            <Plus size={14} /> Add Store
          </Button>
        )}
      />

      {error && (
        <div className="flex items-center gap-2 p-3 mb-4 bg-red-50 border border-red-100 rounded-xl text-sm text-red-600">
          <AlertCircle size={14} />{error}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-20 text-slate-400">
          <Loader2 size={24} className="animate-spin mr-2" /> Loading stores...
        </div>
      ) : stores.length === 0 ? (
        <div className="text-center py-20 text-slate-400">
          <Package size={40} className="mx-auto mb-3 text-slate-200" />
          <p className="font-medium">No dark stores yet</p>
          <p className="text-sm mt-1">Click "Add Store" to create one</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {stores.map(store => (
            <div key={store.id} className={`bg-white rounded-2xl border overflow-hidden transition-all hover:shadow-sm group ${store.isActive ? 'border-slate-100' : 'border-slate-100 opacity-70'}`}>
              <div className={`h-24 flex items-center justify-center ${store.isActive ? 'bg-gradient-to-br from-teal-50 to-emerald-50' : 'bg-slate-50'}`}>
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${store.isActive ? 'bg-[#0F766E]' : 'bg-slate-300'}`}>
                  <Package size={22} className="text-white" />
                </div>
              </div>
              <div className="p-4">
                <div className="flex items-start justify-between mb-2">
                  <h3 className="font-semibold text-slate-800 text-sm">{store.name}</h3>
                  <button
                    onClick={() => can('dark_stores.edit') && handleToggle(store)}
                    className={`text-xs px-2 py-0.5 rounded-full font-medium shrink-0 ml-2 ${store.isActive ? 'bg-green-50 text-green-700' : 'bg-slate-100 text-slate-500'}`}
                  >
                    {store.isActive ? 'Active' : 'Inactive'}
                  </button>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-2">
                  <MapPin size={11} className="text-[#EA580C] shrink-0" />
                  <span className="truncate">{store.address}, {store.city}</span>
                </div>
                {(store.lat || store.lng) && (
                  <div className="text-xs text-slate-400 mb-3">
                    {Number(store.lat).toFixed(4)}, {Number(store.lng).toFixed(4)}
                  </div>
                )}
                {/* Food tab for customers in this store's area */}
                <div className="flex items-center justify-between gap-2 px-3 py-2 mb-3 rounded-xl bg-red-50/60 border border-red-100">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-700">Food Delivery</div>
                    <div className="text-[11px] text-slate-400">{store.foodEnabled ? 'Food tab is live in this area' : 'Food tab hidden in this area'}</div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={!!store.foodEnabled}
                    aria-label="Food delivery"
                    disabled={!can('dark_stores.edit') || foodSaving === store.id}
                    onClick={() => handleFoodToggle(store)}
                    className={`w-10 h-5 rounded-full transition-colors relative shrink-0 disabled:opacity-60 ${store.foodEnabled ? 'bg-[#DC2626]' : 'bg-slate-300'}`}
                  >
                    <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform flex items-center justify-center ${store.foodEnabled ? 'translate-x-5' : 'translate-x-0.5'}`}>
                      {foodSaving === store.id && <Loader2 size={10} className="animate-spin text-slate-400" />}
                    </span>
                  </button>
                </div>
                <div className="flex gap-2 pt-3 border-t border-slate-50">
                  <Button variant="outline" size="sm" className="flex-1" onClick={() => navigate(`/dark-stores/${store.id}`)}>
                    <ArrowRight size={12} /> Manage
                  </Button>
                  {can('dark_stores.edit') && (
                    <>
                      <Button variant="ghost" size="icon" className="text-slate-400 hover:bg-slate-100" title="Store staff logins" aria-label="Store staff logins" onClick={() => setStaffFor(store)}>
                        <Users size={14} />
                      </Button>
                      <Button variant="ghost" size="icon" className="text-slate-400 hover:bg-slate-100" onClick={() => setModal({ open: true, store })}>
                        <Edit2 size={14} />
                      </Button>
                      <Button variant="ghost" size="icon" className="text-red-500 hover:bg-red-50" onClick={() => setDeleteTarget(store)}>
                        <Trash2 size={14} />
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {modal.open && (
        <StoreModal store={modal.store} addIn={Number(addIn) || undefined} onClose={closeModal} onSave={() => { closeModal(); load(); }} />
      )}
      {deleteTarget && (
        <DeleteConfirm name={deleteTarget.name} onConfirm={handleDelete} onClose={() => setDeleteTarget(null)} loading={deleting} />
      )}
      {staffFor && (
        <StaffLoginsModal restaurant={staffFor} ops={storeStaffOps} onClose={() => setStaffFor(null)}
          blurb="These people sign in to the store panel and manage this store's stock, which products show here, and products of their own — for this store only."
          emptyText="No logins yet — add the shopkeeper or store manager so they can update stock and products." />
      )}
    </div>
  );
}
