import React, { useState, useEffect, useCallback } from 'react';
import { AlertCircle, Bike, History, Loader2, MapPin, Pencil, Phone, Plus, Search, ShieldCheck, Trash2, Wifi, WifiOff, X } from 'lucide-react';
import { Card } from '../../components/common/Card';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorNote } from '../../components/common/ErrorNote';
import { FilterButton, FilterPanel } from '../../components/common/Filters';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { cn, rupees } from '../../lib/utils';
import { usePermission } from '../../hooks/usePermission';
import { useUrlState } from '../../hooks/useUrlState';
import { riderApi, Rider, RiderPayload } from './api';
import { KycModal } from './KycModal';
import { RiderHistoryModal } from './RiderHistoryModal';
import { darkStoreApi, DarkStore } from '../dark-stores/api';

// ── Modal ─────────────────────────────────────────────────

function RiderModal({ rider, stores, onClose, onSave }: { rider?: Rider | null; stores: DarkStore[]; onClose: () => void; onSave: () => void }) {
  const [form, setForm] = useState<RiderPayload>({
    name: rider?.name ?? '',
    mobile: rider?.mobile ?? '',
    storeId: rider?.storeId ?? (stores[0]?.id ?? 0),
    vehicleType: rider?.vehicleType ?? 'bike',
    vehicleNumber: rider?.vehicleNumber ?? '',
    password: '',
    rating: rider?.rating ?? 5,
    status: rider?.status ?? 'active',
    serviceLat: rider?.serviceLat != null ? Number(rider.serviceLat) : null,
    serviceLng: rider?.serviceLng != null ? Number(rider.serviceLng) : null,
    serviceRadius: rider?.serviceRadius != null ? Number(rider.serviceRadius) : 5,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = (k: keyof RiderPayload, v: any) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.mobile || !form.storeId) { setError('Name, mobile and store are required'); return; }
    if ((form.serviceLat == null) !== (form.serviceLng == null)) { setError('Enter both latitude and longitude for the service area'); return; }
    setSaving(true); setError('');
    try {
      rider ? await riderApi.update(rider.id, form) : await riderApi.create(form);
      onSave();
    } catch (err: any) {
      setError(err?.response?.data?.message ?? 'Something went wrong');
    } finally { setSaving(false); }
  };

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-2xl shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-slate-100">
          <h2 className="font-semibold text-lg text-slate-800">{rider ? 'Edit Rider' : 'Add Rider'}</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400"><X size={16} /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-5">
          {error && <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-100 rounded-lg text-sm text-red-600"><AlertCircle size={14} />{error}</div>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            <div>
              <label className="text-xs font-medium text-slate-600 mb-1 block">Name *</label>
              <Input value={form.name} onChange={e => set('name', e.target.value)} placeholder="Rider name" />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600 mb-1 block">Mobile *</label>
              <Input type="tel" value={form.mobile} onChange={e => set('mobile', e.target.value)} placeholder="+91 XXXXX XXXXX" />
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-slate-600 mb-1 block">Dark Store *</label>
            <select value={form.storeId} onChange={e => set('storeId', Number(e.target.value))}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-400">
              <option value="">Select store</option>
              {stores.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-slate-600 mb-1 block">
              Service area
            </label>
            <div className="grid grid-cols-2 gap-3 mb-2">
              <Input type="number" step="any" value={form.serviceLat ?? ''} onChange={e => set('serviceLat', e.target.value ? Number(e.target.value) : null)} placeholder="Latitude e.g. 28.6139" />
              <Input type="number" step="any" value={form.serviceLng ?? ''} onChange={e => set('serviceLng', e.target.value ? Number(e.target.value) : null)} placeholder="Longitude e.g. 77.2090" />
            </div>
            <div className="flex gap-2 flex-wrap mb-2">
              {[3, 5, 10, 15, 20].map(km => (
                <button
                  key={km}
                  type="button"
                  onClick={() => set('serviceRadius', km)}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors ${
                    form.serviceRadius === km
                      ? 'bg-orange-500 text-white border-orange-500'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-orange-300'
                  }`}
                >
                  {km} km
                </button>
              ))}
            </div>
            <div className="text-xs text-slate-500 bg-slate-50 rounded-lg px-3 py-2">
              {form.serviceLat != null && form.serviceLng != null
                ? `Orders within ${form.serviceRadius} km of this point`
                : 'Orders from the selected store only'}
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            <div>
              <label className="text-xs font-medium text-slate-600 mb-1 block">Vehicle Type</label>
              <select value={form.vehicleType} onChange={e => set('vehicleType', e.target.value as any)}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-400">
                <option value="bike">Bike</option>
                <option value="scooter">Scooter</option>
                <option value="cycle">Cycle</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600 mb-1 block">Vehicle Number</label>
              <Input value={form.vehicleNumber ?? ''} onChange={e => set('vehicleNumber', e.target.value)} placeholder="MH 01 AB 1234" />
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-slate-600 mb-1 block">
              {rider ? 'New Password (leave blank to keep)' : 'Password (for app login) *'}
            </label>
            <Input
              type="password"
              value={form.password ?? ''}
              onChange={e => set('password', e.target.value)}
              placeholder="Min 6 characters"
              required={!rider}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            <div>
              <label className="text-xs font-medium text-slate-600 mb-1 block">Rating</label>
              <Input type="number" step="0.1" min="1" max="5" value={form.rating ?? 5} onChange={e => set('rating', Number(e.target.value))} />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600 mb-1 block">Status</label>
              <select value={form.status} onChange={e => set('status', e.target.value as any)}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-400">
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="suspended">Suspended</option>
              </select>
            </div>
          </div>
          <div className="flex gap-3 pt-1">
            <Button type="button" variant="outline" className="flex-1" onClick={onClose}>Cancel</Button>
            <Button type="submit" className="flex-1" disabled={saving}>
              {saving && <Loader2 size={14} className="animate-spin" />}
              {rider ? 'Save Changes' : 'Add Rider'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────

const STATUSES = { all: 'All', pending_verification: 'Pending KYC', active: 'Active', inactive: 'Inactive', suspended: 'Suspended' };
const capital = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

export function RiderListPage() {
  const { can } = usePermission();
  const [riders, setRiders] = useState<Rider[]>([]);
  const [stores, setStores] = useState<DarkStore[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useUrlState('status', 'all');
  const [storeFilter, setStoreFilter] = useState<number | undefined>();
  const [filterOpen, setFilterOpen] = useState(false);
  // What the closed filter button says is applied.
  const applied = [
    statusFilter !== 'all' && STATUSES[statusFilter as keyof typeof STATUSES],
    stores.find(s => s.id === storeFilter)?.name,
  ].filter(Boolean).join(', ');
  const [modal, setModal] = useState<{ open: boolean; rider?: Rider | null }>({ open: false });
  const [kycRider, setKycRider] = useState<Rider | null>(null);
  const [historyRider, setHistoryRider] = useState<Rider | null>(null);

  useEffect(() => { darkStoreApi.getAll().then(setStores).catch(() => {}); }, []);

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      setRiders(await riderApi.getAll({
        search: search || undefined,
        status: statusFilter !== 'all' ? statusFilter : undefined,
        storeId: storeFilter,
      }));
    } catch (err: any) {
      setError(err?.response?.data?.message ?? 'Failed to load riders');
    } finally { setLoading(false); }
  }, [search, statusFilter, storeFilter]);

  useEffect(() => { load(); }, [load]);

  const handleDelete = async (r: Rider) => {
    if (!confirm(`Delete ${r.name}?\n\nThis cannot be undone. If the rider has orders linked, deletion will be blocked and you'll see an error.`)) return;
    setError('');
    try { await riderApi.remove(r.id); load(); }
    catch (err: any) {
      setError(err?.response?.data?.message ?? 'Delete failed');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div>
      <PageHeader
        title="Riders"
        action={<>
          <FilterButton open={filterOpen} onClick={() => setFilterOpen(v => !v)} value={applied || undefined} />
          {can('riders.edit') && (
            <Button onClick={() => setModal({ open: true, rider: null })}>
              <Plus size={16} aria-hidden="true" /> Add Rider
            </Button>
          )}
        </>}
      />

      <FilterPanel open={filterOpen}>
        <div className="flex flex-wrap gap-2">
          {Object.entries(STATUSES).map(([value, label]) => (
            <button key={value} type="button" aria-pressed={statusFilter === value} onClick={() => setStatusFilter(value)}
              className={cn('chip', statusFilter === value && 'chip-on')}>{label}</button>
          ))}
        </div>
        <select aria-label="Store" className="field sm:w-56" value={storeFilter ?? ''}
          onChange={e => setStoreFilter(e.target.value ? Number(e.target.value) : undefined)}>
          <option value="">All stores</option>
          {stores.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </FilterPanel>

      <div className="relative mb-4 sm:max-w-sm">
        <Search size={16} className="pointer-events-none absolute inset-y-0 left-3 my-auto text-slate-500" aria-hidden="true" />
        <Input placeholder="Search riders" aria-label="Search riders" className="pl-9" value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      {error && <ErrorNote className="mb-4">{error}</ErrorNote>}

      {loading ? (
        <div className="flex justify-center py-20 text-slate-500" role="status" aria-label="Loading riders"><Loader2 size={24} className="animate-spin" /></div>
      ) : riders.length === 0 ? (
        !error && <div className="card"><EmptyState icon={Bike} text="No riders found" /></div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {riders.map(rider => (
            <Card key={rider.id} title={rider.name} icon={Bike} action={<StatusBadge status={rider.status} />}>
              <dl className="grid grid-cols-3 gap-2 text-center">
                {[
                  ['Rating', Number(rider.rating).toFixed(1)],
                  ['Deliveries', rider.totalDeliveries],
                  ['Earned', rupees(Math.round(rider.totalEarnings ?? 0))],
                ].map(([label, value]) => (
                  <div key={label} className="flex min-w-0 flex-col-reverse rounded-lg bg-slate-50 px-1 py-2">
                    <dt className="text-xs text-slate-500">{label}</dt>
                    <dd className="truncate font-bold text-slate-900">{value}</dd>
                  </div>
                ))}
              </dl>

              <ul className="my-4 space-y-2 text-sm text-slate-700 [&_svg]:shrink-0 [&_svg]:text-slate-500">
                <li className="flex items-center gap-2">
                  <Phone size={16} aria-hidden="true" />
                  <a href={`tel:${rider.mobile}`} className="min-w-0 flex-1 truncate hover:underline">{rider.mobile}</a>
                  {rider.isOnline
                    ? <span className="flex items-center gap-1.5 font-semibold text-green-700"><Wifi size={16} aria-hidden="true" /> Online</span>
                    : <span className="flex items-center gap-1.5 text-slate-500"><WifiOff size={16} aria-hidden="true" /> Offline</span>}
                </li>
                <li className="flex items-center gap-2"><MapPin size={16} aria-hidden="true" /><span className="truncate">{rider.store?.name ?? '—'}</span></li>
                <li className="flex items-center gap-2"><Bike size={16} aria-hidden="true" />
                  <span className="truncate">{[rider.vehicleType && capital(rider.vehicleType), rider.vehicleNumber].filter(Boolean).join(' · ') || '—'}</span>
                </li>
              </ul>

              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" className="flex-1 px-2" onClick={() => setHistoryRider(rider)}>
                  <History size={16} aria-hidden="true" /> History
                </Button>
                {can('riders.edit') && <>
                  <Button variant="outline" size="sm" className="flex-1 px-2" onClick={() => setKycRider(rider)}>
                    <ShieldCheck size={16} aria-hidden="true" /> KYC
                  </Button>
                  <Button variant="outline" size="sm" className="flex-1 px-2" onClick={() => setModal({ open: true, rider })}>
                    <Pencil size={16} aria-hidden="true" /> Edit
                  </Button>
                  <Button variant="outline" size="sm" className="border-red-200 px-2 text-red-600 hover:bg-red-50" aria-label={`Delete ${rider.name}`} title="Delete" onClick={() => handleDelete(rider)}>
                    <Trash2 size={16} aria-hidden="true" />
                  </Button>
                </>}
              </div>
            </Card>
          ))}
        </div>
      )}

      {modal.open && (
        <RiderModal rider={modal.rider} stores={stores}
          onClose={() => setModal({ open: false })}
          onSave={() => { setModal({ open: false }); load(); }} />
      )}

      {historyRider && (
        <RiderHistoryModal rider={historyRider} onClose={() => setHistoryRider(null)} />
      )}

      {kycRider && (
        <KycModal rider={kycRider} onClose={() => setKycRider(null)} onChanged={load} />
      )}
    </div>
  );
}
