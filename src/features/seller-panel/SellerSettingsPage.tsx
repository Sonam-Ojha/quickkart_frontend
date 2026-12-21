import React, { useEffect, useState } from 'react';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import { Store, Landmark, Loader2, Check, AlertCircle, Info } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import ImageUploadField from '../../components/common/ImageUploadField';
import { BankDetailsCard } from '../../components/partner/BankDetailsCard';
import { sellerApi } from './api';
import type { SellerOutletContext } from './SellerLayout';

const LABEL = 'text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5 block';
const TABS = [
  { key: 'shop',   label: 'Shop profile',   icon: Store },
  { key: 'payout', label: 'Payout account', icon: Landmark },
] as const;

function ShopProfile() {
  const { shop, setShop } = useOutletContext<SellerOutletContext>();
  const [form, setForm] = useState({ description: '', imageUrl: '', phone: '', openTime: '', closeTime: '' });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!shop) return;
    setForm({
      description: shop.description ?? '', imageUrl: shop.imageUrl ?? '', phone: shop.phone ?? '',
      openTime: shop.openTime ?? '', closeTime: shop.closeTime ?? '',
    });
  }, [shop]);

  const set = (k: keyof typeof form) => (v: string) => { setSaved(false); setForm(f => ({ ...f, [k]: v })); };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!!form.openTime !== !!form.closeTime) { setError('Set both opening and closing time, or neither'); return; }
    setSaving(true); setError('');
    try {
      setShop(await sellerApi.updateShop({
        description: form.description || null, imageUrl: form.imageUrl || null, phone: form.phone || null,
        openTime: form.openTime || null, closeTime: form.closeTime || null,
      }));
      setSaved(true);
    } catch (err: any) {
      setError(err?.response?.data?.message ?? 'Could not save');
    } finally { setSaving(false); }
  };

  if (!shop) return <div className="flex items-center justify-center py-16 text-slate-400"><Loader2 size={20} className="animate-spin mr-2" /> Loading...</div>;

  return (
    <form onSubmit={save} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 max-w-3xl">
      {error && <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-100 rounded-xl text-sm text-red-600"><AlertCircle size={14} />{error}</div>}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-5">
        <div className="md:col-span-3 space-y-3">
          <div>
            <label className={LABEL}>Shop name</label>
            <div className="h-10 flex items-center px-3 rounded-lg bg-slate-50 border border-slate-100 text-sm text-slate-700">{shop.name}</div>
          </div>
          <div>
            <label className={LABEL}>Pickup address</label>
            <div className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-100 text-sm text-slate-700">{shop.address}</div>
            <p className="flex items-center gap-1 text-xs text-slate-400 mt-1"><Info size={12} /> To change the name or address, contact Jhatpats.</p>
          </div>
          <div>
            <label className={LABEL}>About your shop</label>
            <Input value={form.description} onChange={e => set('description')(e.target.value)} placeholder="e.g. Fresh dairy, daily groceries" className="h-10" />
          </div>
          <div>
            <label className={LABEL}>Shop phone</label>
            <Input value={form.phone} onChange={e => set('phone')(e.target.value)} inputMode="tel" className="h-10" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className={LABEL}>Opens</label><Input type="time" value={form.openTime} onChange={e => set('openTime')(e.target.value)} className="h-10" /></div>
            <div><label className={LABEL}>Closes</label><Input type="time" value={form.closeTime} onChange={e => set('closeTime')(e.target.value)} className="h-10" /></div>
          </div>
          <p className="text-xs text-slate-400">Leave both empty if you're open all day. Use the "Shop open" switch at the top to close for a while.</p>
        </div>
        <div className="md:col-span-2">
          <ImageUploadField label="Shop photo" value={form.imageUrl} onChange={set('imageUrl')} aspectRatio={1} previewClassName="h-40" uploadFn={sellerApi.upload} />
        </div>
      </div>
      <div className="flex justify-end">
        <Button type="submit" disabled={saving}>{saving ? <Loader2 size={14} className="animate-spin" /> : saved ? <Check size={14} /> : null}{saved ? 'Saved' : 'Save changes'}</Button>
      </div>
    </form>
  );
}

function PayoutAccount() {
  const { shop, setShop } = useOutletContext<SellerOutletContext>();
  return (
    <div className="max-w-2xl">
      <BankDetailsCard value={shop} onSave={async (d) => setShop(await sellerApi.updateShop(d))} />
    </div>
  );
}

export function SellerSettingsPage() {
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') === 'payout' ? 'payout' : 'shop';
  return (
    <div>
      <div className="flex gap-1 bg-white border border-slate-200 rounded-xl p-1 mb-5 w-full sm:w-fit overflow-x-auto">
        {TABS.map(t => (
          <button key={t.key} onClick={() => setParams(t.key === 'shop' ? {} : { tab: t.key }, { replace: true })}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap ${tab === t.key ? 'bg-[#EA580C] text-white' : 'text-slate-600 hover:bg-slate-50'}`}>
            <t.icon size={16} /> {t.label}
          </button>
        ))}
      </div>
      {tab === 'shop' ? <ShopProfile /> : <PayoutAccount />}
    </div>
  );
}
