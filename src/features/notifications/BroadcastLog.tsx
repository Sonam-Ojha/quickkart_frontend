import React, { useState, useEffect, useCallback } from 'react';
import { Loader2, Bell, Trash2, AlertCircle, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { formatDateTime } from '../../lib/utils';
import api from '../../lib/api';

export interface Broadcast {
  id: number;
  title: string;
  body: string;
  channel: 'push' | 'email' | 'sms';
  segment: 'all' | 'active' | 'inactive' | 'custom';
  // Only for hand-picked sends. MariaDB stores JSON as text, so it can arrive as a string.
  recipients?: { id: number; name: string | null }[] | string | null;
  status: 'sent' | 'scheduled' | 'failed';
  total_targets: number;
  sent_count: number;
  deep_link?: string | null;
  error?: string | null;
  sent_by_name?: string | null;
  created_at: string;
}

const SEGMENT_LABEL: Record<string, string> = {
  all: 'All users', active: 'Active users', inactive: 'Inactive users',
};

/** "Rishi, Sonam +3 more" for a hand-picked send, else the segment name. */
function audience(b: Broadcast): string {
  if (b.segment !== 'custom') return SEGMENT_LABEL[b.segment] ?? b.segment;
  let list = b.recipients;
  if (typeof list === 'string') {
    try { list = JSON.parse(list); } catch { list = null; }
  }
  if (!Array.isArray(list) || !list.length) return 'Picked customers';
  const names = list.map(r => r.name || `#${r.id}`);
  return names.length <= 3 ? names.join(', ') : `${names.slice(0, 2).join(', ')} +${names.length - 2} more`;
}

/** "Push 12/12 delivered" — or why it did not go out. */
function DeliveryBadge({ b }: { b: Broadcast }) {
  if (b.status === 'scheduled') {
    return <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-600 whitespace-nowrap">Scheduled</span>;
  }
  if (b.status === 'failed') {
    return <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-red-50 text-red-600 whitespace-nowrap">Not delivered</span>;
  }
  const all = b.sent_count === b.total_targets;
  return (
    <span className={`text-xs font-medium px-2.5 py-1 rounded-full whitespace-nowrap capitalize ${all ? 'bg-green-50 text-green-700' : 'bg-amber-50 text-amber-700'}`}>
      {b.channel} {b.sent_count}/{b.total_targets} delivered
    </span>
  );
}

export function BroadcastLog({ refreshKey }: { refreshKey: number }) {
  const [tab, setTab]         = useState<'sent' | 'scheduled'>('sent');
  const [rows, setRows]       = useState<Broadcast[]>([]);
  const [page, setPage]       = useState(1);
  const [pages, setPages]     = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState('');

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      // The Sent tab also shows failures — hiding them would make a silent
      // failure look like nothing was ever sent.
      const status = tab === 'scheduled' ? 'scheduled' : undefined;
      const r = await api.get('/api/admin/notifications', { params: { status, page } });
      const list: Broadcast[] = r.data.broadcasts ?? [];
      setRows(tab === 'sent' ? list.filter(b => b.status !== 'scheduled') : list);
      setPages(r.data.pages ?? 1);
    } catch (e: any) {
      setError(e?.response?.data?.message ?? 'Could not load the log');
    } finally { setLoading(false); }
  }, [tab, page]);

  useEffect(() => { load(); }, [load, refreshKey]);
  useEffect(() => { setPage(1); }, [tab]);

  const remove = async (id: number) => {
    try {
      await api.delete(`/api/admin/notifications/${id}`);
      setRows(prev => prev.filter(b => b.id !== id));
    } catch { /* row stays; the next load will show the truth */ }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-4 sm:p-5 mt-4 sm:mt-5">
      <div className="flex items-center justify-between gap-3 mb-4">
        <h3 className="font-semibold text-slate-800">{tab === 'sent' ? 'Sent' : 'Scheduled'}</h3>
        <div className="flex gap-1 bg-slate-100 p-1 rounded-xl">
          {(['sent', 'scheduled'] as const).map(t => (
            <button key={t} onClick={() => setTab(t)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors ${
                tab === t ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
              {t}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-3 mb-3 bg-red-50 border border-red-100 rounded-xl text-sm text-red-600">
          <AlertCircle size={14} />{error}
        </div>
      )}

      {loading ? (
        <div className="py-14 text-center text-slate-400">
          <Loader2 size={20} className="animate-spin mx-auto mb-2" />Loading...
        </div>
      ) : rows.length === 0 ? (
        <div className="py-14 text-center text-slate-400">
          <Bell size={32} className="mx-auto mb-2 text-slate-200" />
          <p className="text-sm">{tab === 'sent' ? 'Nothing sent yet' : 'Nothing scheduled'}</p>
        </div>
      ) : (
        <div className="divide-y divide-slate-50">
          {rows.map(b => (
            <div key={b.id} className="py-4 first:pt-0 group">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <h4 className="font-semibold text-slate-800 text-sm">{b.title}</h4>
                  <p className="text-sm text-slate-600 mt-1 whitespace-pre-wrap break-words">{b.body}</p>
                  {b.error && <p className="text-xs text-red-500 mt-1.5">{b.error}</p>}
                  <div className="text-xs text-slate-400 mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span>To: {audience(b)}</span>
                    {b.sent_by_name && <span>By: {b.sent_by_name}</span>}
                    {formatDateTime(b.created_at) && <span>{formatDateTime(b.created_at)}</span>}
                    {b.deep_link && <span className="text-slate-300">{b.deep_link}</span>}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <DeliveryBadge b={b} />
                  <button onClick={() => remove(b.id)} title="Remove from log"
                    className="p-1.5 rounded-lg text-slate-300 hover:text-red-500 hover:bg-red-50 opacity-0 group-hover:opacity-100 transition">
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {pages > 1 && (
        <div className="flex items-center justify-between gap-3 pt-3 mt-1 border-t border-slate-100">
          <span className="text-xs text-slate-400">Page {page} of {pages}</span>
          <div className="flex gap-1.5">
            <Button variant="outline" size="sm" onClick={() => setPage(p => p - 1)} disabled={page === 1}><ChevronLeft size={14} /></Button>
            <Button variant="outline" size="sm" onClick={() => setPage(p => p + 1)} disabled={page === pages}><ChevronRight size={14} /></Button>
          </div>
        </div>
      )}
    </div>
  );
}
