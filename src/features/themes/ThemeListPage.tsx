import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarClock, CalendarPlus, Edit2, Layers, Loader2, MapPin, Play, Plus, Sparkles, Trash2 } from 'lucide-react';
import { Card } from '../../components/common/Card';
import { Modal } from '../../components/common/Modal';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorNote } from '../../components/common/ErrorNote';
import { PageHeader } from '../../components/common/PageHeader';
import { Button } from '../../components/ui/button';
import { Switch } from '../../components/ui/switch';
import { usePermission } from '../../hooks/usePermission';
import { themeApi, AppTheme, ThemeStatus, StoreOption, PRESETS, lookImage, presetDates, presetName, presetProducts } from './api';

export const STATUS_META: Record<ThemeStatus, { label: string; cls: string }> = {
  live:      { label: 'Live now',  cls: 'bg-green-50 text-green-700 border-green-200' },
  scheduled: { label: 'Scheduled',   cls: 'bg-sky-50 text-sky-700 border-sky-200' },
  ended:     { label: 'Ended',       cls: 'bg-slate-100 text-slate-500 border-slate-200' },
  off:       { label: 'Off',         cls: 'bg-slate-100 text-slate-500 border-slate-200' },
};

const ORDER: ThemeStatus[] = ['live', 'scheduled', 'off', 'ended'];

export const fmtDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : null;

const fmtDay = (iso: string | null) => iso ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '';

/**
 * Live themes the app puts before this one, the one showing first (same order as
 * the server's pickTheme). Only between "all areas" themes: one for its own area
 * always wins there.
 */
const aheadOf = (t: AppTheme, themes: AppTheme[]) => {
  if (t.status !== 'live' || t.storeIds?.length) return [];
  const start = (x: AppTheme) => new Date(x.startsAt ?? 0).getTime();
  const order = themes.filter(x => x.status === 'live' && !x.storeIds?.length)
    .sort((a, b) => b.priority - a.priority || start(b) - start(a));
  return order.slice(0, Math.max(0, order.findIndex(x => x.id === t.id)));
};

/** Festival themes: change the app + website look without an app update. */
export function ThemeListPage() {
  const navigate = useNavigate();
  const { can } = usePermission();
  const canEdit = can('banners.edit');
  const [themes, setThemes] = useState<AppTheme[]>([]);
  const [stores, setStores] = useState<StoreOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = () => {
    setLoading(true);
    Promise.all([themeApi.list(), themeApi.stores()])
      .then(([t, s]) => { setThemes(t); setStores(s); setError(''); })
      .catch(e => setError(e?.response?.data?.message ?? 'Could not load themes'))
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  // A theme that was switched on but is not on the app: its dates are not now,
  // or another one is showing.
  const [asking, setAsking] = useState<AppTheme | null>(null);
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState('');
  const ask = (t: AppTheme) => { setStartError(''); setAsking(t); };

  const showNow = async (t: AppTheme) => {
    if (t.status === 'ended') return navigate(`/themes/${t.id}`);
    setStarting(true);
    setStartError('');
    try {
      let next = themes;
      const put = (u: AppTheme) => { next = next.map(x => (x.id === u.id ? u : x)); return u; };
      let now = t;
      if (t.status === 'scheduled') now = put(await themeApi.update(t.id, { startsAt: new Date().toISOString() }));
      for (const x of aheadOf(now, next)) put(await themeApi.toggle(x.id));
      setThemes(next);
      setAsking(null);
    } catch (e: any) {
      setStartError(e?.response?.data?.message ?? 'Could not show the theme');
      themeApi.list().then(setThemes).catch(() => {});
    } finally { setStarting(false); }
  };

  const toggle = async (t: AppTheme) => {
    try {
      const u = await themeApi.toggle(t.id);
      const next = themes.map(x => (x.id === u.id ? u : x));
      setThemes(next);
      if (u.isActive && (u.status !== 'live' || aheadOf(u, next).length)) ask(u);
    } catch (e: any) { setError(e?.response?.data?.message ?? 'Could not change the theme'); }
  };
  const remove = async (t: AppTheme) => {
    if (!confirm(`Delete the theme "${t.name}"?`)) return;
    try { await themeApi.remove(t.id); setThemes(ts => ts.filter(x => x.id !== t.id)); }
    catch (e: any) { setError(e?.response?.data?.message ?? 'Could not delete'); }
  };

  // Every festival that is not in the list yet, saved switched off with its
  // dates: turning one on is then a single tap.
  const missing = PRESETS.filter(p => !themes.some(t => t.config.look === p.config.look && t.name.startsWith(p.name)));
  const [adding, setAdding] = useState(false);
  const addAll = async () => {
    setAdding(true);
    setError('');
    try {
      for (const p of missing) {
        const products = await presetProducts(p);
        await themeApi.create({
          name: presetName(p), isActive: false, ...presetDates(p), storeIds: null, priority: p.priority,
          config: { ...p.config, section: { ...p.config.section, productIds: products.map(x => x.id) } },
        });
      }
      load();
    } catch (e: any) {
      setError(e?.response?.data?.message ?? e?.message ?? 'Could not add every festival');
      themeApi.list().then(setThemes).catch(() => {});
    } finally { setAdding(false); }
  };
  const sorted = [...themes].sort((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status) || (a.startsAt ?? '').localeCompare(b.startsAt ?? ''));

  const areaLabel = (ids: number[] | null) => {
    if (!ids?.length) return 'All areas';
    const names = ids.map(id => stores.find(s => s.id === id)?.name ?? `Store #${id}`);
    return names.length > 2 ? `${names.slice(0, 2).join(', ')} +${names.length - 2}` : names.join(', ');
  };

  return (
    <div>
      <PageHeader
        title="Festival Themes"
        action={canEdit && (
          <>
            {!loading && missing.length > 0 && (
              <Button size="sm" variant="outline" onClick={addAll} disabled={adding}>
                {adding ? <Loader2 size={14} className="animate-spin" /> : <CalendarPlus size={14} />} Add all festivals ({missing.length})
              </Button>
            )}
            <Button size="sm" onClick={() => navigate('/themes/new')}><Plus size={14} /> New theme</Button>
          </>
        )}
      />

      {error && <ErrorNote className="mb-4" onRetry={load}>{error}</ErrorNote>}

      {loading ? (
        <div className="flex items-center justify-center py-16 text-slate-500"><Loader2 size={20} className="mr-2 animate-spin" /> Loading…</div>
      ) : themes.length === 0 ? (
        <Card title="Themes" icon={Sparkles}><EmptyState icon={Sparkles} text="No themes yet" /></Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {sorted.map(t => {
            const behind = aheadOf(t, themes)[0];
            const st = behind ? { label: 'Waiting', cls: 'bg-amber-50 text-amber-800 border-amber-200' }
              : t.status === 'scheduled' ? { ...STATUS_META.scheduled, label: `Starts ${fmtDay(t.startsAt)}` }
              : STATUS_META[t.status];
            const picture = t.config.look ? lookImage(t.config.look) : t.config.headerImage;
            return (
              <Card key={t.id} title={t.name} icon={Sparkles} flush
                action={<span className={`shrink-0 rounded-full border px-2 py-0.5 text-xs font-semibold ${st.cls}`}>{st.label}</span>}>
                <div className="h-44" style={{ background: t.config.headerColor }}>
                  {picture && <img src={picture} alt="" className="h-full w-full object-cover object-bottom" />}
                </div>
                <div className="card-body space-y-2">
                  <div className="flex items-center gap-1.5 text-sm text-slate-600">
                    <CalendarClock size={14} className="shrink-0" />
                    {t.startsAt || t.endsAt ? `${fmtDate(t.startsAt) ?? 'Now'} – ${fmtDate(t.endsAt) ?? 'no end'}` : 'No dates'}
                  </div>
                  <div className="flex items-center gap-1.5 text-sm text-slate-600"><MapPin size={14} className="shrink-0" />{areaLabel(t.storeIds)}</div>
                  {behind && <div className="flex items-center gap-1.5 text-sm font-medium text-amber-800"><Layers size={14} className="shrink-0" />{behind.name} is showing</div>}
                  {canEdit && (
                    <div className="flex items-center gap-2 pt-2">
                      <Switch checked={t.isActive} onChange={() => toggle(t)} className="mr-auto">{t.isActive ? 'On' : 'Off'}</Switch>
                      {(t.status === 'scheduled' || behind) && <Button size="sm" onClick={() => ask(t)}><Play size={13} /> Show now</Button>}
                      <Button size="sm" variant="outline" onClick={() => navigate(`/themes/${t.id}`)}><Edit2 size={13} /> Edit</Button>
                      <Button size="icon" variant="ghost" aria-label={`Delete ${t.name}`} className="text-red-600 hover:bg-red-50" onClick={() => remove(t)}><Trash2 size={14} /></Button>
                    </div>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {asking && (() => {
        // Who would still be ahead once this one starts.
        const started: AppTheme = { ...asking, status: 'live', startsAt: asking.status === 'scheduled' ? new Date().toISOString() : asking.startsAt };
        const ahead = aheadOf(started, themes.map(x => (x.id === asking.id ? started : x)));
        return (
          <Modal title={asking.name} onClose={() => setAsking(null)} onSubmit={() => showNow(asking)} saving={starting} error={startError}
            submitLabel={asking.status === 'ended' ? 'Change dates' : 'Show now'}
            closeLabel={asking.status === 'scheduled' ? `Wait till ${fmtDay(asking.startsAt)}` : 'Close'}>
            <p className="text-sm text-slate-700">
              {asking.status === 'ended' ? `It ended on ${fmtDay(asking.endsAt)}, so the app will not show it.`
                : asking.status === 'scheduled' ? `The app will show it from ${fmtDay(asking.startsAt)}.`
                : 'It is not on the app yet.'}
            </p>
            {asking.status !== 'ended' && ahead.length > 0 && <p className="text-sm text-slate-700">Show now will switch off {ahead.map(x => x.name).join(', ')}.</p>}
          </Modal>
        );
      })()}
    </div>
  );
}
