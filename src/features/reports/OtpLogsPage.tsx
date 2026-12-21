import { useState, useEffect, useCallback } from 'react';
import { CheckCircle, XCircle, Terminal, ChevronLeft, ChevronRight } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import api from '../../lib/api';

const PRESETS = [
  { value: 'today', label: 'Today',      days: 0 },
  { value: 'week',  label: 'This Week',  days: 6 },
  { value: 'month', label: 'This Month', days: 29 },
];

const fmt = (d: Date) => d.toISOString().slice(0, 10);

function dateRange(days: number) {
  const to   = fmt(new Date());
  const from = fmt(new Date(Date.now() - days * 86400000));
  return { from, to };
}

interface LogRow {
  id: number;
  mobile: string | null;
  email: string | null;
  channel: string;
  status: 'sent' | 'failed' | 'dev';
  message: string | null;
  platform: string | null;
  created_at: string;
  userName: string | null;
}

const STATUS_BADGE: Record<string, { label: string; className: string; icon: React.ReactNode }> = {
  sent:   { label: 'Sent',    className: 'bg-green-100 text-green-700',  icon: <CheckCircle size={12} /> },
  failed: { label: 'Failed',  className: 'bg-red-100 text-red-600',      icon: <XCircle size={12} /> },
  dev:    { label: 'Dev',     className: 'bg-gray-100 text-gray-500',    icon: <Terminal size={12} /> },
};

export function OtpLogsPage() {
  const [preset, setPreset]   = useState('today');
  const [logs, setLogs]       = useState<LogRow[]>([]);
  const [total, setTotal]     = useState(0);
  const [page, setPage]       = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState('');
  const LIMIT = 50;

  const { from, to } = dateRange(PRESETS.find(p => p.value === preset)!.days);

  const load = useCallback(() => {
    setLoading(true);
    setError('');
    api.get(`/api/admin/otp-logs/list?from=${from}&to=${to}&page=${page}&limit=${LIMIT}`)
      .then(r => {
        setLogs(r.data.rows);
        setTotal(r.data.total);
      })
      .catch(() => setError('Failed to load'))
      .finally(() => setLoading(false));
  }, [from, to, page]);

  useEffect(() => { setPage(1); }, [preset]);
  useEffect(() => { load(); }, [load]);

  const totalPages = Math.ceil(total / LIMIT);

  return (
    <div className="p-6 space-y-4">
      <PageHeader title="OTP Logs" subtitle="All OTP messages sent to users" />

      {/* Filters */}
      <div className="flex gap-2">
        {PRESETS.map(p => (
          <button
            key={p.value}
            onClick={() => setPreset(p.value)}
            className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              preset === p.value
                ? 'bg-[#EA580C] text-white'
                : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
            }`}
          >
            {p.label}
          </button>
        ))}
        <span className="ml-auto text-sm text-gray-400 self-center">Total: {total}</span>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr className="text-left text-gray-500">
                <th className="px-4 py-3 font-medium">Time</th>
                <th className="px-4 py-3 font-medium">User</th>
                <th className="px-4 py-3 font-medium">Mobile / Email</th>
                <th className="px-4 py-3 font-medium">Message</th>
                <th className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5} className="py-16 text-center">
                  <div className="w-6 h-6 border-2 border-[#EA580C] border-t-transparent rounded-full animate-spin mx-auto" />
                </td></tr>
              ) : error ? (
                <tr><td colSpan={5} className="py-10 text-center text-red-500">{error}</td></tr>
              ) : logs.length === 0 ? (
                <tr><td colSpan={5} className="py-10 text-center text-gray-400">No OTP logs for this period</td></tr>
              ) : logs.map(row => {
                const badge = STATUS_BADGE[row.status] ?? STATUS_BADGE.dev;
                return (
                  <tr key={row.id} className="border-b last:border-0 hover:bg-gray-50">
                    <td className="px-4 py-3 text-gray-400 text-xs whitespace-nowrap">
                      {new Date(row.created_at).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' })}
                    </td>
                    <td className="px-4 py-3 text-gray-800 font-medium">
                      {row.userName ?? <span className="text-gray-400 text-xs">Unknown</span>}
                    </td>
                    <td className="px-4 py-3 font-mono text-sm text-gray-600">
                      {row.mobile ? `+91 ${row.mobile}` : row.email ?? '—'}
                    </td>
                    <td className="px-4 py-3 text-gray-600 max-w-xs truncate">
                      {row.message ?? '—'}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${badge.className}`}>
                        {badge.icon} {badge.label}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100">
            <span className="text-xs text-gray-400">Page {page} of {totalPages}</span>
            <div className="flex gap-2">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="p-1.5 rounded border border-gray-200 disabled:opacity-40 hover:bg-gray-50"
              >
                <ChevronLeft size={14} />
              </button>
              <button
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="p-1.5 rounded border border-gray-200 disabled:opacity-40 hover:bg-gray-50"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
