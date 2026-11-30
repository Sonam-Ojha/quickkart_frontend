import { useEffect, useMemo, useState } from 'react';
import { Search, Smartphone, Mail, Check } from 'lucide-react';
import api from '../../lib/api';

export interface Recipient {
  id: number;
  name: string | null;
  mobile: string | null;
  email: string | null;
  role: string;
  hasApp: boolean;
}

type Channel = 'push' | 'email' | 'sms';

/** Can this person get a message on this channel at all? */
export const canReceive = (r: Recipient, channel: Channel) =>
  channel === 'email' ? Boolean(r.email) : r.hasApp;

const display = (r: Recipient) => r.name || r.mobile || r.email || `Customer #${r.id}`;

/**
 * Tick-box list of every account. People who cannot get the current channel
 * (no app for push, no email for email) stay visible but cannot be ticked,
 * so it is clear why they are left out.
 */
export function RecipientPicker({
  channel,
  selected,
  onChange,
}: {
  channel: Channel;
  selected: number[];
  onChange: (ids: number[]) => void;
}) {
  const [people, setPeople]   = useState<Recipient[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState<string | null>(null);
  const [query, setQuery]     = useState('');

  useEffect(() => {
    api.get('/api/admin/notifications/recipients')
      .then(res => setPeople(res.data.recipients ?? []))
      .catch(err => setError(err?.response?.data?.message ?? 'Could not load customers'))
      .finally(() => setLoading(false));
  }, []);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? people.filter(p => [p.name, p.mobile, p.email].some(v => v?.toLowerCase().includes(q)))
      : people;
    // Reachable people first, then alphabetical.
    return [...list].sort((a, b) =>
      Number(canReceive(b, channel)) - Number(canReceive(a, channel)) || display(a).localeCompare(display(b)));
  }, [people, query, channel]);

  const picked     = new Set(selected);
  const reachable  = shown.filter(p => canReceive(p, channel));
  const allShownOn = reachable.length > 0 && reachable.every(p => picked.has(p.id));
  // Ticked earlier on another channel but cannot get this one.
  const skipped    = people.filter(p => picked.has(p.id) && !canReceive(p, channel)).length;

  const toggle = (id: number) =>
    onChange(picked.has(id) ? selected.filter(x => x !== id) : [...selected, id]);

  const toggleAllShown = () => {
    const ids = reachable.map(p => p.id);
    onChange(allShownOn
      ? selected.filter(id => !ids.includes(id))
      : [...new Set([...selected, ...ids])]);
  };

  const what = channel === 'email' ? 'an email address' : 'the app';

  return (
    <div className="mt-3 border border-slate-200 rounded-xl overflow-hidden">
      <div className="p-3 bg-slate-50 border-b border-slate-200 space-y-2">
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search name, mobile or email"
            className="w-full pl-8 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#EA580C] focus:border-transparent"
          />
        </div>
        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-600">
            <b className="text-slate-800">{selected.length - skipped}</b> selected
            {skipped > 0 && <span className="text-amber-600"> · {skipped} ticked but have no {channel === 'email' ? 'email' : 'app'}</span>}
          </span>
          <div className="flex gap-3">
            <button type="button" onClick={toggleAllShown} disabled={!reachable.length}
              className="font-medium text-[#EA580C] hover:underline disabled:text-slate-300 disabled:no-underline">
              {allShownOn ? 'Unselect all' : query ? 'Select results' : 'Select all'}
            </button>
            {selected.length > 0 && (
              <button type="button" onClick={() => onChange([])} className="text-slate-500 hover:underline">Clear</button>
            )}
          </div>
        </div>
      </div>

      <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
        {loading && <div className="p-4 text-sm text-slate-400">Loading customers…</div>}
        {error && <div className="p-4 text-sm text-red-600">{error}</div>}
        {!loading && !error && shown.length === 0 && (
          <div className="p-4 text-sm text-slate-400">Nobody matches “{query}”.</div>
        )}
        {shown.map(p => {
          const ok = canReceive(p, channel);
          const on = picked.has(p.id) && ok;
          return (
            <button
              key={p.id}
              type="button"
              disabled={!ok}
              onClick={() => toggle(p.id)}
              title={ok ? undefined : `Has not got ${what}`}
              className={`w-full flex items-center gap-3 px-3 py-2.5 text-left transition-colors ${
                ok ? 'hover:bg-orange-50/60' : 'opacity-45 cursor-not-allowed'
              } ${on ? 'bg-orange-50' : ''}`}
            >
              <span className={`w-4 h-4 shrink-0 rounded border flex items-center justify-center ${
                on ? 'bg-[#EA580C] border-[#EA580C]' : 'border-slate-300 bg-white'
              }`}>
                {on && <Check size={11} className="text-white" strokeWidth={3} />}
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium text-slate-800 truncate">
                  {display(p)}
                  {p.role !== 'user' && (
                    <span className="ml-1.5 text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-slate-100 text-slate-500">staff</span>
                  )}
                </div>
                <div className="text-xs text-slate-400 truncate">
                  {[p.mobile && `+91 ${p.mobile}`, p.email].filter(Boolean).join(' · ') || '—'}
                </div>
              </div>
              <div className="flex gap-1 shrink-0">
                <span title={p.hasApp ? 'Has the app' : 'No app'}
                  className={`p-1 rounded ${p.hasApp ? 'bg-teal-50 text-teal-700' : 'bg-slate-50 text-slate-300'}`}>
                  <Smartphone size={12} />
                </span>
                <span title={p.email ? 'Has email' : 'No email'}
                  className={`p-1 rounded ${p.email ? 'bg-teal-50 text-teal-700' : 'bg-slate-50 text-slate-300'}`}>
                  <Mail size={12} />
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
