import React, { useState, useEffect, useCallback, useRef } from 'react';
import { MessageSquare, CheckCircle, Clock, AlertCircle, Search, Loader2, X, Send, ChevronLeft, ChevronRight, Inbox, Archive, Mail, Phone, ShoppingBag } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { StatCard } from '../../components/common/StatCard';
import { Input } from '../../components/ui/input';
import { Button } from '../../components/ui/button';
import { formatDateTime } from '../../lib/utils';
import { useUrlState } from '../../hooks/useUrlState';
import { supportApi, SupportTicket, SupportStats } from './api';

const STATUS_COLOR: Record<string, string> = {
  open:        'bg-red-50 text-red-600',
  in_progress: 'bg-amber-50 text-amber-700',
  resolved:    'bg-green-50 text-green-700',
  closed:      'bg-slate-100 text-slate-500',
};

const STATUS_NOTE: Record<string, string> = {
  open:        'Waiting for your first reply.',
  in_progress: 'The conversation is still going.',
  resolved:    'You replied last. It opens again if they write back.',
  closed:      'Closed by your team. The customer cannot reply.',
};

// ── Ticket Drawer ──────────────────────────────────────────

function TicketDrawer({ ticket: init, onClose, onUpdate }: { ticket: SupportTicket; onClose: () => void; onUpdate: (t: SupportTicket) => void }) {
  const [ticket, setTicket] = useState(init);
  const [reply, setReply]   = useState('');
  const [sending, setSending] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [err, setErr]       = useState('');
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    supportApi.getById(init.id).then(setTicket).catch(() => {});
  }, [init.id]);

  // Keep the newest message in view, the way a chat window behaves.
  useEffect(() => { endRef.current?.scrollIntoView({ block: 'end' }); }, [ticket.messages?.length]);

  const handleReply = async () => {
    if (!reply.trim()) return;
    setSending(true); setErr('');
    try {
      const msg = await supportApi.reply(ticket.id, reply.trim());
      const next = ticket.status === 'open' ? 'in_progress' : ticket.status;
      setTicket(prev => ({ ...prev, messages: [...(prev.messages ?? []), msg], status: next }));
      onUpdate({ ...ticket, status: next });
      setReply('');
    } catch (e: any) { setErr(e?.response?.data?.message ?? 'Could not send the reply'); }
    finally { setSending(false); }
  };

  const handleStatus = async (status: string) => {
    setUpdating(true); setErr('');
    try {
      const updated = await supportApi.updateStatus(ticket.id, status);
      setTicket(prev => ({ ...prev, status: updated.status }));
      onUpdate({ ...ticket, status: updated.status });
    } catch (e: any) { setErr(e?.response?.data?.message ?? 'Could not change the status'); }
    finally { setUpdating(false); }
  };

  const customer = ticket.customer;
  const canReply = ticket.status !== 'closed';

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-4xl bg-slate-50 shadow-2xl flex flex-col h-full">

        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 py-4 bg-white border-b border-slate-100 shrink-0">
          <div className="min-w-0">
            <h2 className="font-bold text-slate-800 text-lg truncate">{ticket.subject || 'Support request'}</h2>
            <div className="text-xs text-slate-400 mt-0.5 flex items-center gap-1.5 flex-wrap">
              <span>#{ticket.id}</span>
              {formatDateTime(ticket.created_at) && <><span>·</span><span>asked {formatDateTime(ticket.created_at)}</span></>}
              <span>·</span>
              <span className={`font-medium px-2 py-0.5 rounded-full capitalize ${STATUS_COLOR[ticket.status]}`}>
                {ticket.status.replace('_', ' ')}
              </span>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 shrink-0"><X size={18} /></button>
        </div>

        <div className="flex-1 min-h-0 flex flex-col lg:flex-row">

          {/* ── Conversation ───────────────────────────── */}
          <div className="flex-1 min-w-0 flex flex-col">
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
              {!ticket.messages || ticket.messages.length === 0 ? (
                <div className="text-center text-slate-400 text-sm py-16">
                  <MessageSquare size={32} className="mx-auto mb-2 text-slate-200" />
                  No messages yet
                </div>
              ) : ticket.messages.map(m => {
                const mine = m.senderType === 'admin';
                const when = formatDateTime(m.createdAt);
                return (
                  <div key={m.id} className={mine ? 'text-right' : 'text-left'}>
                    <div className="text-xs text-slate-400 mb-1 px-1">
                      {mine ? 'You' : (customer?.name ?? 'Customer')}{when && ` · ${when}`}
                    </div>
                    <div className={`inline-block max-w-[85%] rounded-2xl px-4 py-2.5 text-sm text-left whitespace-pre-wrap break-words ${
                      mine ? 'bg-[#EA580C] text-white rounded-tr-sm' : 'bg-white border border-slate-100 text-slate-800 rounded-tl-sm'
                    }`}>
                      {m.message}
                    </div>
                  </div>
                );
              })}
              <div ref={endRef} />
            </div>

            {/* Reply box */}
            <div className="px-6 py-4 bg-white border-t border-slate-100 shrink-0">
              {err && (
                <div className="flex items-center gap-2 mb-2 text-xs text-red-600">
                  <AlertCircle size={13} />{err}
                </div>
              )}
              {canReply ? (
                <>
                  <div className="flex gap-2">
                    <Input placeholder={`Write to ${customer?.name?.split(' ')[0] ?? 'the customer'}...`} value={reply}
                      onChange={e => setReply(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && !e.shiftKey && handleReply()} className="flex-1" />
                    <Button onClick={handleReply} disabled={sending || !reply.trim()}>
                      {sending ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                    </Button>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1.5">Sent as a push notification and shown in the app's Support screen.</p>
                </>
              ) : (
                <p className="text-xs text-slate-400 text-center py-2">This ticket is closed. Reopen it to reply.</p>
              )}
            </div>
          </div>

          {/* ── Side rail ──────────────────────────────── */}
          <div className="w-full lg:w-72 shrink-0 border-t lg:border-t-0 lg:border-l border-slate-100 bg-white overflow-y-auto p-5 space-y-5">

            <div>
              <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2.5">From</h3>
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#EA580C] to-[#0F766E] flex items-center justify-center text-white font-bold shrink-0">
                  {customer?.name?.[0] ?? '?'}
                </div>
                <div className="min-w-0">
                  <div className="font-semibold text-slate-800 text-sm truncate">{customer?.name ?? '—'}</div>
                  <div className="text-xs text-slate-400">#{customer?.id}</div>
                </div>
              </div>
              <div className="space-y-1.5 text-xs text-slate-500">
                {customer?.email  && <div className="flex items-center gap-2 break-all"><Mail size={12} className="shrink-0 text-slate-300" />{customer.email}</div>}
                {customer?.mobile && <div className="flex items-center gap-2"><Phone size={12} className="shrink-0 text-slate-300" />{customer.mobile}</div>}
                <div className="flex items-center gap-2 capitalize"><MessageSquare size={12} className="shrink-0 text-slate-300" />{ticket.category}</div>
              </div>
            </div>

            {ticket.order && (
              <div className="pt-4 border-t border-slate-50">
                <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2.5">Order</h3>
                <div className="flex items-center gap-2 text-sm text-slate-700">
                  <ShoppingBag size={13} className="text-slate-300" />
                  <span className="font-medium">#{ticket.order.id}</span>
                  <span className="text-slate-400">· ₹{ticket.order.total}</span>
                </div>
                <div className="text-xs text-slate-400 mt-1 capitalize">{ticket.order.status?.replace(/_/g, ' ')}</div>
              </div>
            )}

            <div className="pt-4 border-t border-slate-50">
              <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2.5">Status</h3>
              <p className="text-xs text-slate-500 mb-3">{STATUS_NOTE[ticket.status]}</p>
              <div className="space-y-2">
                {ticket.status !== 'in_progress' && ticket.status !== 'closed' && (
                  <Button size="sm" variant="outline" className="w-full" onClick={() => handleStatus('in_progress')} disabled={updating}>
                    {updating ? <Loader2 size={12} className="animate-spin" /> : 'Mark in progress'}
                  </Button>
                )}
                {ticket.status !== 'resolved' && ticket.status !== 'closed' && (
                  <Button size="sm" className="w-full" onClick={() => handleStatus('resolved')} disabled={updating}>
                    {updating ? <Loader2 size={12} className="animate-spin" /> : <><CheckCircle size={13} className="mr-1.5" />Mark resolved</>}
                  </Button>
                )}
                {ticket.status !== 'closed' ? (
                  <Button size="sm" variant="outline" className="w-full text-slate-500" onClick={() => handleStatus('closed')} disabled={updating}>
                    {updating ? <Loader2 size={12} className="animate-spin" /> : <><Archive size={13} className="mr-1.5" />Close ticket</>}
                  </Button>
                ) : (
                  <Button size="sm" variant="outline" className="w-full" onClick={() => handleStatus('in_progress')} disabled={updating}>
                    {updating ? <Loader2 size={12} className="animate-spin" /> : 'Reopen ticket'}
                  </Button>
                )}
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────

const CATEGORIES = ['all','delivery','payment','product','account','other'];

export function SupportPage() {
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [stats, setStats]     = useState<SupportStats | null>(null);
  const [total, setTotal]     = useState(0);
  const [pages, setPages]     = useState(1);
  const [page, setPage]       = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState('');
  const [search, setSearch]   = useState('');
  const [status, setStatus]   = useUrlState('status', 'all');
  const [category, setCategory] = useState('all');
  const [selected, setSelected] = useState<SupportTicket | null>(null);

  const loadStats = () => supportApi.getStats().then(setStats).catch(() => {});
  useEffect(() => { loadStats(); }, []);

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const d = await supportApi.getAll({ status: status !== 'all' ? status : undefined, category: category !== 'all' ? category : undefined, search: search || undefined, page });
      setTickets(d.tickets); setTotal(d.total); setPages(d.pages);
    } catch (e: any) { setError(e?.response?.data?.message ?? 'Failed to load'); }
    finally { setLoading(false); }
  }, [status, category, search, page]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { setPage(1); }, [status, category, search]);

  const handleUpdate = (updated: SupportTicket) => {
    setTickets(prev => prev.map(t => t.id === updated.id ? { ...t, status: updated.status } : t));
    loadStats();
  };

  return (
    <div>
      <PageHeader title="Support Tickets" subtitle={loading ? 'Loading...' : `${total} tickets`}
        breadcrumbs={[{ label: 'Home' }, { label: 'Support' }]} />

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4 mb-5">
          <StatCard label="Total" value={stats.total} icon={Inbox} color="#475569" />
          <StatCard label="Open" value={stats.open} icon={AlertCircle} color="#DC2626" />
          <StatCard label="In Progress" value={stats.in_progress} icon={Clock} color="#F59E0B" />
          <StatCard label="Resolved" value={stats.resolved} icon={CheckCircle} color="#16A34A" />
          <StatCard label="Closed" value={stats.closed ?? 0} icon={Archive} color="#94A3B8" />
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-5">
        <div className="relative w-full sm:w-auto sm:flex-1 sm:min-w-48 sm:max-w-xs">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <Input placeholder="Search by name, email or ID..." className="pl-9" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <div className="flex gap-1.5 flex-wrap">
          {[{v:'all',l:'All'},{v:'open',l:'Open'},{v:'in_progress',l:'In Progress'},{v:'resolved',l:'Resolved'},{v:'closed',l:'Closed'}].map(s => (
            <button key={s.v} onClick={() => setStatus(s.v)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${status === s.v ? 'bg-[#EA580C] text-white' : 'bg-white border border-slate-200 text-slate-600 hover:border-orange-200'}`}>
              {s.l}
            </button>
          ))}
        </div>
        <select value={category} onChange={e => setCategory(e.target.value)}
          className="border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-700 focus:outline-none capitalize">
          {CATEGORIES.map(c => <option key={c} value={c}>{c === 'all' ? 'All Categories' : c}</option>)}
        </select>
      </div>

      {error && <div className="flex items-center gap-2 p-3 mb-4 bg-red-50 border border-red-100 rounded-xl text-sm text-red-600"><AlertCircle size={14} />{error}</div>}

      <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
        <div className="overflow-x-auto" data-scroll>
          <table className="[&_th]:whitespace-nowrap w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/50">
                <th className="text-left px-3 sm:px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">#</th>
                <th className="text-left px-3 sm:px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Customer</th>
                <th className="text-left px-3 sm:px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide hidden md:table-cell">Category</th>
                <th className="text-left px-3 sm:px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide hidden lg:table-cell">Order</th>
                <th className="text-left px-3 sm:px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Status</th>
                <th className="text-left px-3 sm:px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide hidden lg:table-cell">Date</th>
                <th className="px-3 sm:px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {loading ? (
                <tr><td colSpan={7} className="py-20 text-center text-slate-400">
                  <Loader2 size={22} className="animate-spin mx-auto mb-2" />Loading tickets...
                </td></tr>
              ) : tickets.length === 0 ? (
                <tr><td colSpan={7} className="py-20 text-center text-slate-400">
                  <MessageSquare size={36} className="mx-auto mb-3 text-slate-200" /><p className="font-medium">No tickets found</p>
                </td></tr>
              ) : tickets.map(t => (
                <tr key={t.id} className="hover:bg-slate-50/50 transition-colors cursor-pointer" onClick={() => setSelected(t)}>
                  <td className="px-3 sm:px-5 py-3.5 font-semibold text-slate-700">#{t.id}</td>
                  <td className="px-3 sm:px-5 py-3.5">
                    <div className="font-medium text-slate-800">{t.customer?.name ?? '—'}</div>
                    <div className="text-xs text-slate-400">{t.customer?.email ?? ''}</div>
                  </td>
                  <td className="px-3 sm:px-5 py-3.5 hidden md:table-cell">
                    <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full capitalize">{t.category}</span>
                  </td>
                  <td className="px-3 sm:px-5 py-3.5 hidden lg:table-cell text-xs text-slate-500">{t.order ? `#${t.order.id}` : '—'}</td>
                  <td className="px-3 sm:px-5 py-3.5">
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full capitalize ${STATUS_COLOR[t.status]}`}>
                      {t.status.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="px-3 sm:px-5 py-3.5 hidden lg:table-cell text-xs text-slate-400">{formatDateTime(t.created_at)}</td>
                  <td className="px-3 sm:px-5 py-3.5">
                    <MessageSquare size={14} className="text-slate-300 hover:text-[#EA580C] transition-colors" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {pages > 1 && (
          <div className="flex items-center justify-between gap-3 px-3 sm:px-5 py-3 border-t border-slate-100 bg-slate-50/30">
            <span className="text-xs text-slate-400">Page {page} of {pages}</span>
            <div className="flex gap-1.5 flex-wrap">
              <Button variant="outline" size="sm" onClick={() => setPage(p => p-1)} disabled={page===1}><ChevronLeft size={14}/></Button>
              <Button variant="outline" size="sm" onClick={() => setPage(p => p+1)} disabled={page===pages}><ChevronRight size={14}/></Button>
            </div>
          </div>
        )}
      </div>

      {selected && <TicketDrawer ticket={selected} onClose={() => setSelected(null)} onUpdate={handleUpdate} />}
    </div>
  );
}
