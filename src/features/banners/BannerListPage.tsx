import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Loader2, AlertCircle, X, Image, ImagePlus, MousePointerClick } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { usePermission } from '../../hooks/usePermission';
import { bannerApi, Banner, BannerPayload, BgType } from './api';
import ImageUploadField from '../../components/common/ImageUploadField';

const BG_OPTIONS: { value: BgType; label: string; from: string; to: string }[] = [
  { value: 'orange-tint',  label: '🟠 Orange',  from: '#EA580C', to: '#FB923C' },
  { value: 'teal-tint',    label: '🟢 Teal',    from: '#0F766E', to: '#14B8A6' },
  { value: 'blue-tint',    label: '🔵 Blue',    from: '#1D4ED8', to: '#3B82F6' },
  { value: 'emerald-tint', label: '💚 Emerald', from: '#065F46', to: '#10B981' },
  { value: 'rose-tint',    label: '🌸 Rose',    from: '#BE123C', to: '#FB7185' },
  { value: 'purple-tint',  label: '💜 Purple',  from: '#6D28D9', to: '#A78BFA' },
];

// ── Modal ─────────────────────────────────────────────────

function BannerModal({ banner, onClose, onSave }: { banner?: Banner | null; onClose: () => void; onSave: () => void }) {
  // Detect existing banner mode: if it has no title or bgType it's an image-only banner
  const defaultMode = banner && !banner.title && !banner.bgType ? 'image' : 'customize';
  const [mode, setMode] = useState<'image' | 'customize'>(banner ? defaultMode : 'image');

  const [form, setForm] = useState<BannerPayload>({
    title:       banner?.title       ?? '',
    subtitle:    banner?.subtitle    ?? '',
    bannerImage: banner?.bannerImage ?? '',
    mobileImage: banner?.mobileImage ?? '',
    platform:    banner?.platform    ?? 'both',
    section:     banner?.section     ?? 'hero',
    emoji:       banner?.emoji       ?? '',
    bgType:      banner ? banner.bgType : null,
    deeplink:    banner?.deeplink    ?? '',
    sortOrder:   banner?.sortOrder   ?? 0,
    validTo:     banner?.validTo ? banner.validTo.slice(0, 10) : '',
    isActive:    banner?.isActive    ?? true,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError]   = useState('');

  const set = (k: keyof BannerPayload, v: any) => setForm(f => ({ ...f, [k]: v }));

  const bgOption = BG_OPTIONS.find(o => o.value === form.bgType) ?? BG_OPTIONS[0];
  const noBg     = form.bgType == null;
  const isPromo  = form.section === 'promo';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.bannerImage) { setError('Banner image is required'); return; }
    if (mode === 'customize' && isPromo && !form.emoji) { setError('Emoji is required for Promo Tiles'); return; }
    setSaving(true); setError('');
    try {
      const payload: BannerPayload = {
        ...form,
        title:    mode === 'image' ? null : (form.title || null),
        subtitle: mode === 'image' ? null : (form.subtitle || null),
        emoji:    mode === 'image' ? null : (form.emoji    || null),
        bgType:   mode === 'image' ? null : form.bgType,
        validTo:  form.validTo  || null,
        deeplink: form.deeplink || null,
        // Phone artwork only applies to hero slides shown in the app
        mobileImage: !isPromo && form.platform !== 'web' ? (form.mobileImage || null) : null,
      };
      banner ? await bannerApi.update(banner.id, payload) : await bannerApi.create(payload);
      onSave();
    } catch (err: any) {
      setError(err?.response?.data?.message ?? 'Something went wrong');
    } finally { setSaving(false); }
  };

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">

        {/* Coloured header strip */}
        <div className={`px-4 sm:px-8 pt-5 sm:pt-6 pb-5 sm:pb-6 shrink-0 ${isPromo ? 'bg-gradient-to-r from-indigo-50 to-violet-50' : 'bg-gradient-to-r from-orange-50 to-amber-50'}`}>
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-3 sm:gap-4 min-w-0">
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${isPromo ? 'bg-indigo-100' : 'bg-orange-100'}`}>
                <Image size={22} className={isPromo ? 'text-indigo-600' : 'text-orange-600'} />
              </div>
              <div>
                <h2 className="font-bold text-slate-800 text-lg leading-tight">
                  {banner ? 'Edit' : 'Add'} Banner
                </h2>
                <p className="text-sm text-slate-500 mt-0.5">
                  {isPromo ? 'Small card shown in the promo row below the carousel' : 'Full-width slide in the home screen carousel'}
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
            {error && <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-100 rounded-xl text-sm text-red-600"><AlertCircle size={14} />{error}</div>}

            {/* Style & Placement */}
            <div className="rounded-2xl border border-slate-100 bg-slate-50/60 p-4 sm:p-5 space-y-4">
              <h3 className="text-sm font-semibold text-slate-700">Style &amp; Placement</h3>

              <div>
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5 block">Banner Style</label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setMode('image')}
                    className={`flex-1 h-11 rounded-xl text-sm font-medium border transition-colors ${
                      mode === 'image'
                        ? 'bg-orange-500 text-white border-orange-500'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-orange-300'
                    }`}
                  >
                    🖼️ Direct Image
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('customize')}
                    className={`flex-1 h-11 rounded-xl text-sm font-medium border transition-colors ${
                      mode === 'customize'
                        ? 'bg-orange-500 text-white border-orange-500'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-orange-300'
                    }`}
                  >
                    🎨 Customize
                  </button>
                </div>
                <p className="text-xs text-slate-400 mt-1.5">
                  {mode === 'image' ? 'Upload a designed banner image — shown as-is with no overlay' : 'Add title, subtitle and color theme over your image'}
                </p>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5 block">Placement *</label>
                <div className="flex gap-2">
                  {(['hero', 'promo'] as const).map(s => (
                    <button
                      key={s} type="button"
                      onClick={() => set('section', s)}
                      className={`flex-1 h-11 rounded-xl text-sm font-medium border transition-colors ${
                        form.section === s
                          ? 'bg-slate-800 text-white border-slate-800'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'
                      }`}
                    >
                      {s === 'hero' ? '🖼️ Hero Carousel' : '🃏 Promo Tile'}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-slate-400 mt-1.5">
                  {isPromo ? 'Small card row below the main carousel' : 'Full-width sliding carousel at the top'}
                </p>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5 block">Show On *</label>
                <div className="flex gap-2">
                  {([['both', '🌐📱 Website + App'], ['web', '🌐 Website only'], ['app', '📱 App only']] as const).map(([p, label]) => (
                    <button
                      key={p} type="button"
                      onClick={() => set('platform', p)}
                      className={`flex-1 h-11 rounded-xl text-sm font-medium border transition-colors ${
                        form.platform === p
                          ? 'bg-slate-800 text-white border-slate-800'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Banner Image */}
            <div className="rounded-2xl border border-slate-100 bg-slate-50/60 p-4 sm:p-5">
              <div className="flex items-center gap-2 mb-1">
                <ImagePlus size={14} className="text-slate-500" />
                <h3 className="text-sm font-semibold text-slate-700">Banner Image</h3>
              </div>
              <p className="text-xs text-slate-400 mb-3">
                Recommended: {isPromo
                  ? '800 × 800px (square)'
                  : form.platform === 'app' ? '1200 × 500px (12:5)' : '1800 × 300px (6:1) — website size'}. Uploaded photos can be cropped to fit before saving.
              </p>
              <ImageUploadField
                label={isPromo || form.platform === 'app' ? 'Banner Image' : 'Website Image'}
                required
                value={form.bannerImage}
                onChange={url => set('bannerImage', url)}
                aspectRatio={isPromo ? 1 : form.platform === 'app' ? 12 / 5 : 6}
                purpose={isPromo ? undefined : 'banner'}
                previewClassName="h-36"
              />

              {/* Separate phone artwork — the website slide is too wide for a phone screen */}
              {!isPromo && form.platform === 'both' && (
                <div className="mt-4 pt-4 border-t border-slate-100">
                  <p className="text-xs text-slate-400 mb-3">
                    <span className="font-semibold text-slate-600">Phone image</span> (optional) — 1200 × 500px (12:5). Shown in the app and on the mobile website; if empty, the website image is used and its sides get cropped.
                  </p>
                  <ImageUploadField
                    label="Phone Image"
                    value={form.mobileImage ?? ''}
                    onChange={url => set('mobileImage', url)}
                    aspectRatio={12 / 5}
                    purpose="banner"
                    previewClassName="h-36"
                  />
                </div>
              )}

              {/* Overlay mockup — only meaningful in Customize mode */}
              {form.bannerImage && mode === 'customize' && (
                <div className="rounded-xl overflow-hidden relative mt-3" style={{ height: '120px' }}>
                  <img src={form.bannerImage} alt="" className="absolute inset-0 w-full h-full object-cover" onError={() => {}} />
                  {!noBg && (
                    <div className="absolute inset-0" style={{ background: `linear-gradient(90deg, ${bgOption.from} 8%, ${bgOption.from}E6 42%, ${bgOption.from}00 78%)` }} />
                  )}
                  {noBg && (form.title || form.subtitle) && (
                    <div className="absolute inset-0 bg-gradient-to-r from-black/65 via-black/35 to-transparent" />
                  )}
                  {isPromo && form.emoji && <span className="absolute top-3 left-3 text-2xl">{form.emoji}</span>}
                  {(form.title || form.subtitle) && (
                    <div className="absolute inset-0 flex flex-col justify-end p-4">
                      {form.title && <p className="font-bold text-white text-sm leading-tight">{form.title}</p>}
                      {form.subtitle && <p className="text-white/80 text-xs mt-0.5">{form.subtitle}</p>}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Customize-only fields */}
            {mode === 'customize' && (
              <div className="rounded-2xl border border-slate-100 bg-slate-50/60 p-4 sm:p-5 space-y-4">
                <h3 className="text-sm font-semibold text-slate-700">Text &amp; Color</h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5 block">Title <span className="text-slate-400 normal-case">(optional)</span></label>
                    <Input value={form.title ?? ''} onChange={e => set('title', e.target.value)} placeholder={isPromo ? 'e.g. Get printouts delivered' : 'e.g. Weekend Sale'} className="h-11 bg-white" />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5 block">{isPromo ? 'Sub-text' : 'Subtitle'} <span className="text-slate-400 normal-case">(optional)</span></label>
                    <Input value={form.subtitle ?? ''} onChange={e => set('subtitle', e.target.value)} placeholder={isPromo ? 'e.g. Safe, secure & fast' : 'e.g. Up to 40% off on groceries'} className="h-11 bg-white" />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {isPromo && (
                    <div>
                      <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5 block">Emoji * <span className="text-slate-400 normal-case">(shown on the tile)</span></label>
                      <Input value={form.emoji ?? ''} onChange={e => set('emoji', e.target.value)} placeholder="e.g. 🖨️ 💊 🥬 🍼" maxLength={4} className="h-11 bg-white text-center text-xl" />
                    </div>
                  )}
                  <div>
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5 block">Color Theme <span className="text-slate-400 normal-case">(optional)</span></label>
                    <select value={form.bgType ?? 'none'} onChange={e => set('bgType', e.target.value === 'none' ? null : e.target.value as BgType)}
                      className="w-full h-11 border border-slate-200 rounded-xl px-3 text-sm bg-white outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100 transition">
                      <option value="none">⬜ No color (image only)</option>
                      {BG_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* Click destination & schedule */}
            <div className="rounded-2xl border border-slate-100 bg-slate-50/60 p-4 sm:p-5 space-y-4">
              <div className="flex items-center gap-2 mb-1">
                <MousePointerClick size={14} className="text-slate-500" />
                <h3 className="text-sm font-semibold text-slate-700">Click Destination &amp; Schedule</h3>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5 block">
                  Opens Page <span className="text-slate-400 normal-case">(optional)</span>
                </label>
                <Input
                  value={form.deeplink ?? ''}
                  onChange={e => set('deeplink', e.target.value)}
                  placeholder="/category/5, /product/12, /print, /search?q=atta"
                  className="h-11 bg-white"
                />
                <p className="text-xs text-slate-400 mt-1.5">
                  Tapping anywhere on the {isPromo ? 'tile' : 'banner'} opens this page. Leave blank for no action.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5 block">Sort Order</label>
                  <Input type="number" min="0" value={form.sortOrder ?? 0} onChange={e => set('sortOrder', Number(e.target.value))} className="h-11 bg-white" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5 block">Valid Until <span className="text-slate-400 normal-case">(optional)</span></label>
                  <Input type="date" value={form.validTo ?? ''} onChange={e => set('validTo', e.target.value)} className="h-11 bg-white" />
                </div>
              </div>

              <button
                type="button"
                onClick={() => set('isActive', !(form.isActive ?? true))}
                className={`w-full h-11 rounded-xl border flex items-center justify-between px-3.5 transition-colors ${
                  (form.isActive ?? true) ? 'border-orange-200 bg-orange-50' : 'border-slate-200 bg-white'
                }`}
              >
                <span className={`text-sm font-medium ${(form.isActive ?? true) ? 'text-orange-700' : 'text-slate-500'}`}>
                  {(form.isActive ?? true) ? 'Active' : 'Inactive'} <span className="font-normal text-slate-400">— visible on customer site</span>
                </span>
                <div className={`w-10 h-5 rounded-full transition-colors relative shrink-0 ${(form.isActive ?? true) ? 'bg-orange-500' : 'bg-slate-300'}`}>
                  <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${(form.isActive ?? true) ? 'translate-x-5' : 'translate-x-0.5'}`} />
                </div>
              </button>
            </div>
          </div>

          {/* Buttons */}
          <div className="flex items-center justify-end gap-3 px-4 sm:px-8 py-4 border-t border-slate-100 bg-slate-50/60 shrink-0">
            <Button type="button" variant="outline" className="h-10 px-5" onClick={onClose}>Cancel</Button>
            <Button type="submit" className="h-10 px-6" disabled={saving}>
              {saving && <Loader2 size={14} className="animate-spin" />}
              {banner ? 'Save Changes' : 'Add Banner'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────

export function BannerListPage() {
  const { can } = usePermission();
  const [banners, setBanners]     = useState<Banner[]>([]);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState('');
  const [filterSection, setFilter] = useState<'all' | 'hero' | 'promo'>('all');
  const [modal, setModal]         = useState<{ open: boolean; banner?: Banner | null }>({ open: false });
  const [toggling, setToggling]   = useState<number | null>(null);
  const [deleting, setDeleting]   = useState<number | null>(null);

  const load = async () => {
    setLoading(true); setError('');
    try { setBanners(await bannerApi.getAll()); }
    catch (err: any) { setError(err?.response?.data?.message ?? 'Failed to load banners'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleToggle = async (b: Banner) => {
    setToggling(b.id);
    try {
      const updated = await bannerApi.toggle(b.id);
      setBanners(prev => prev.map(x => x.id === b.id ? updated : x));
    } catch {}
    finally { setToggling(null); }
  };

  const handleDelete = async (b: Banner) => {
    if (!confirm(`Delete banner "${b.title}"?`)) return;
    setDeleting(b.id);
    try { await bannerApi.remove(b.id); setBanners(prev => prev.filter(x => x.id !== b.id)); }
    catch (err: any) { setError(err?.response?.data?.message ?? 'Delete failed'); }
    finally { setDeleting(null); }
  };

  const filtered = filterSection === 'all' ? banners.filter(b => b.section !== 'order_tracking') : banners.filter(b => b.section === filterSection);
  const liveCount = banners.filter(b => b.isActive).length;

  return (
    <div>
      <PageHeader
        title="Banners & Offers"
        subtitle={loading ? 'Loading...' : `${liveCount} live / ${banners.length} total`}
        breadcrumbs={[{ label: 'Home' }, { label: 'Banners' }]}
        action={can('banners.edit') && (
          <Button size="sm" onClick={() => setModal({ open: true, banner: null })}>
            <Plus size={14} /> Add Banner
          </Button>
        )}
      />

      {/* Filter tabs */}
      <div className="flex gap-2 mb-4 sm:mb-6 overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0 pb-1 sm:flex-wrap">
        {(['all', 'hero', 'promo'] as const).map(s => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`shrink-0 whitespace-nowrap px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              filterSection === s
                ? 'bg-orange-500 text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:border-orange-300'
            }`}
          >
            {s === 'all' ? 'All' : s === 'hero' ? '🖼️ Hero Carousel' : '🃏 Promo Tiles'}
          </button>
        ))}
      </div>

      {error && (
        <div className="flex items-center gap-2 p-3 mb-4 bg-red-50 border border-red-100 rounded-xl text-sm text-red-600">
          <AlertCircle size={14} />{error}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-20 text-slate-400">
          <Loader2 size={24} className="animate-spin mr-2" /> Loading banners...
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20 text-slate-400">
          <Image size={40} className="mx-auto mb-3 text-slate-200" />
          <p className="font-medium">No banners yet</p>
          <p className="text-sm mt-1">Click "Add Banner" to create one</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
          {filtered.map(banner => {
            const bg = BG_OPTIONS.find(o => o.value === banner.bgType) ?? BG_OPTIONS[0];
            const noBg = banner.bgType == null;
            return (
              <div key={banner.id} className={`bg-white rounded-2xl border overflow-hidden hover:shadow-sm transition-all ${banner.isActive ? 'border-slate-100' : 'border-slate-100 opacity-70'}`}>
                {/* Preview */}
                <div
                  className="h-32 relative flex flex-col justify-end p-5 overflow-hidden bg-slate-800"
                  style={noBg ? undefined : { background: `linear-gradient(to right, ${bg.from}, ${bg.to})` }}
                >
                  {banner.bannerImage && (
                    <img src={banner.bannerImage} alt="" className={`absolute inset-0 w-full h-full object-cover ${noBg ? '' : 'opacity-20'}`} onError={e => (e.currentTarget.style.display = 'none')} />
                  )}
                  {noBg && banner.bannerImage && <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />}
                  <div className="absolute top-3 right-3 flex gap-1.5">
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${banner.section === 'promo' ? 'bg-white/30 text-white' : 'bg-white/20 text-white'}`}>
                      {banner.section === 'promo' ? '🃏 Promo' : '🖼️ Hero'}
                    </span>
                    <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-white/20 text-white">
                      {banner.platform === 'web' ? '🌐 Web' : banner.platform === 'app' ? '📱 App' : '🌐📱 Both'}
                    </span>
                    <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-white/20 text-white">#{banner.sortOrder}</span>
                    {!banner.isActive && <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-black/20 text-white">Hidden</span>}
                  </div>
                  {banner.emoji && <span className="absolute top-3 left-4 text-2xl">{banner.emoji}</span>}
                  <h3 className="relative font-bold text-white text-lg leading-tight" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>{banner.title}</h3>
                  {banner.subtitle && <p className="relative text-white/80 text-sm mt-0.5">{banner.subtitle}</p>}
                </div>

                {/* Footer */}
                <div className="p-4 flex items-center justify-between">
                  <div>
                    <div className="text-xs text-slate-400">Valid until</div>
                    <div className="text-sm font-medium text-slate-700">
                      {banner.validTo ? new Date(banner.validTo).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={banner.isActive}
                      aria-label={banner.isActive ? 'Live — click to hide' : 'Hidden — click to make live'}
                      title={banner.isActive ? 'Live' : 'Hidden'}
                      onClick={() => handleToggle(banner)}
                      disabled={toggling === banner.id}
                      className={`w-10 h-5 rounded-full transition-colors relative shrink-0 disabled:opacity-60 ${banner.isActive ? 'bg-orange-500' : 'bg-slate-300'}`}
                    >
                      <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform flex items-center justify-center ${banner.isActive ? 'translate-x-5' : 'translate-x-0.5'}`}>
                        {toggling === banner.id && <Loader2 size={10} className="animate-spin text-slate-400" />}
                      </span>
                    </button>
                    {can('banners.edit') && (
                      <>
                        <button onClick={() => setModal({ open: true, banner })}
                          className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors">
                          <Edit2 size={14} />
                        </button>
                        <button onClick={() => handleDelete(banner)} disabled={deleting === banner.id}
                          className="p-1.5 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-500 transition-colors disabled:opacity-40">
                          {deleting === banner.id ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {modal.open && (
        <BannerModal
          banner={modal.banner}
          onClose={() => setModal({ open: false })}
          onSave={() => { setModal({ open: false }); load(); }}
        />
      )}
    </div>
  );
}
