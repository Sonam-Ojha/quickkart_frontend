import { useEffect, useState } from 'react';
import { Loader2, Plus, Trash2 } from 'lucide-react';
import ImageUploadField from '../../components/common/ImageUploadField';
import { bannerApi, Banner, BannerPlatform } from '../banners/api';

const PLATFORMS: { id: BannerPlatform; label: string }[] = [
  { id: 'both', label: 'App + Web' },
  { id: 'app',  label: 'Mobile app only' },
  { id: 'web',  label: 'Website only' },
];

/** Promotional posters (shop promotions) shown on the order tracking page. Super admin only. */
export function PromoPostersPanel() {
  const [posters, setPosters] = useState<Banner[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving]   = useState(false);
  const [error, setError]     = useState('');
  const [image, setImage]     = useState('');
  const [title, setTitle]     = useState('');
  const [link, setLink]       = useState('');
  const [platform, setPlatform] = useState<BannerPlatform>('both');

  const load = () =>
    bannerApi.getAll()
      .then(all => setPosters(all.filter(b => b.section === 'order_tracking')))
      .finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  const add = async () => {
    if (!image) { setError('Poster image is required'); return; }
    setSaving(true); setError('');
    try {
      await bannerApi.create({
        title: title.trim() || null, bannerImage: image, platform,
        section: 'order_tracking', deeplink: link.trim() || null,
        bgType: null, isActive: true,
      });
      setImage(''); setTitle(''); setLink(''); setPlatform('both');
      await load();
    } catch (e: any) {
      setError(e?.response?.data?.message ?? 'Could not add poster');
    } finally { setSaving(false); }
  };

  return (
    <div className="space-y-6">
      <p className="text-sm text-slate-500">
        Add a poster to promote a shop or partner. It appears on the <strong>order tracking page</strong> after
        a customer places an order. Choose where it should show.
      </p>

      <div className="rounded-xl border border-slate-200 p-4 space-y-4">
        <ImageUploadField label="Poster image" required value={image} onChange={setImage} previewClassName="h-36" />
        <div className="grid gap-4 sm:grid-cols-2">
          <input className="h-10 rounded-lg border border-slate-200 px-3 text-sm" placeholder="Shop / promotion name (optional)"
                 value={title} onChange={e => setTitle(e.target.value)} />
          <input className="h-10 rounded-lg border border-slate-200 px-3 text-sm" placeholder="Link when tapped (optional)"
                 value={link} onChange={e => setLink(e.target.value)} />
        </div>
        <div className="flex flex-wrap gap-2">
          {PLATFORMS.map(p => (
            <button key={p.id} type="button" onClick={() => setPlatform(p.id)}
              className={`px-3 py-1.5 rounded-lg text-sm border ${platform === p.id ? 'bg-orange-500 text-white border-orange-500' : 'border-slate-200 text-slate-600'}`}>
              {p.label}
            </button>
          ))}
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button type="button" onClick={add} disabled={saving}
          className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-orange-500 text-white text-sm font-semibold disabled:opacity-60">
          {saving ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />} Add poster
        </button>
      </div>

      {loading ? <Loader2 className="animate-spin text-slate-400" /> : posters.length === 0 ? (
        <p className="text-sm text-slate-400">No posters yet.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {posters.map(b => (
            <div key={b.id} className="rounded-xl border border-slate-200 overflow-hidden">
              <img src={b.bannerImage} alt={b.title ?? 'poster'} className="w-full h-36 object-cover bg-slate-100" />
              <div className="p-3 flex items-center justify-between gap-2 text-sm">
                <div className="min-w-0">
                  <p className="font-semibold truncate">{b.title || 'Untitled poster'}</p>
                  <p className="text-xs text-slate-500">{PLATFORMS.find(p => p.id === b.platform)?.label}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button type="button" onClick={async () => { await bannerApi.toggle(b.id); load(); }}
                    className={`px-2 py-1 rounded-md text-xs ${b.isActive ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'}`}>
                    {b.isActive ? 'Live' : 'Hidden'}
                  </button>
                  <button type="button" aria-label="Delete poster"
                    onClick={async () => { if (confirm('Delete this poster?')) { await bannerApi.remove(b.id); load(); } }}
                    className="text-red-500"><Trash2 size={16} /></button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
