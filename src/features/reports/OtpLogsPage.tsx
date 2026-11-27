import { useState, useEffect } from 'react';
import { MessageSquare, CheckCircle, XCircle, Terminal, Users, Calendar } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { StatCard } from '../../components/common/StatCard';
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

interface Stats { total: number; sent: number; failed: number; dev: number; byDay: { date: string; count: string }[] }
interface UserRow { mobile: string; total: string; sent: string; failed: string; lastAt: string }

export function OtpLogsPage() {
  const [preset, setPreset]   = useState('month');
  const [tab, setTab]         = useState<'overview' | 'users'>('overview');
  const [stats, setStats]     = useState<Stats | null>(null);
  const [users, setUsers]     = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);

  const { from, to } = dateRange(PRESETS.find(p => p.value === preset)!.days);

  useEffect(() => {
    setLoading(true);
    const params = `from=${from}&to=${to}`;
    Promise.all([
      api.get(`/api/admin/otp-logs/stats?${params}`),
      api.get(`/api/admin/otp-logs/by-user?${params}&limit=100`),
    ]).then(([s, u]) => {
      setStats(s.data);
      setUsers(u.data.rows);
    }).catch(() => {}).finally(() => setLoading(false));
  }, [preset]);

  return (
    <div className="p-6 space-y-6">
      <PageHeader title="OTP Logs" subtitle="SMS delivery tracking & analytics" />

      {/* Preset filter */}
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
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-40">
          <div className="w-6 h-6 border-2 border-[#EA580C] border-t-transparent rounded-full animate-spin" />
        </div>
      ) : stats ? (
        <>
          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard label="Total OTPs Sent" value={stats.total} icon={MessageSquare} color="orange" />
            <StatCard label="Delivered" value={stats.sent} icon={CheckCircle} color="green" />
            <StatCard label="Failed" value={stats.failed} icon={XCircle} color="red" />
            <StatCard label="Dev/Test" value={stats.dev} icon={Terminal} color="gray" />
          </div>

          {/* Tabs */}
          <div className="bg-white rounded-xl border border-gray-200">
            <div className="flex border-b border-gray-200">
              {(['overview', 'users'] as const).map(t => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className={`px-6 py-3 text-sm font-medium capitalize transition-colors ${
                    tab === t
                      ? 'border-b-2 border-[#EA580C] text-[#EA580C]'
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  {t === 'overview' ? '📊 Daily Trend' : '👤 Per User'}
                </button>
              ))}
            </div>

            <div className="p-4">
              {tab === 'overview' && (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-gray-500 border-b">
                        <th className="pb-2 font-medium">Date</th>
                        <th className="pb-2 font-medium text-right">OTPs Sent</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stats.byDay.length === 0 && (
                        <tr><td colSpan={2} className="py-8 text-center text-gray-400">No data for this period</td></tr>
                      )}
                      {[...stats.byDay].reverse().map(r => (
                        <tr key={r.date} className="border-b last:border-0 hover:bg-gray-50">
                          <td className="py-2.5 flex items-center gap-2">
                            <Calendar size={14} className="text-gray-400" />
                            {r.date}
                          </td>
                          <td className="py-2.5 text-right font-semibold text-[#EA580C]">{r.count}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {tab === 'users' && (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-gray-500 border-b">
                        <th className="pb-2 font-medium">Mobile</th>
                        <th className="pb-2 font-medium text-center">Total</th>
                        <th className="pb-2 font-medium text-center">Delivered</th>
                        <th className="pb-2 font-medium text-center">Failed</th>
                        <th className="pb-2 font-medium text-right">Last OTP</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.length === 0 && (
                        <tr><td colSpan={5} className="py-8 text-center text-gray-400">No data for this period</td></tr>
                      )}
                      {users.map(u => (
                        <tr key={u.mobile} className="border-b last:border-0 hover:bg-gray-50">
                          <td className="py-2.5 flex items-center gap-2">
                            <Users size={14} className="text-gray-400" />
                            <span className="font-mono">+91 {u.mobile}</span>
                          </td>
                          <td className="py-2.5 text-center font-semibold">{u.total}</td>
                          <td className="py-2.5 text-center text-green-600">{u.sent}</td>
                          <td className="py-2.5 text-center text-red-500">{u.failed ?? 0}</td>
                          <td className="py-2.5 text-right text-gray-400 text-xs">
                            {new Date(u.lastAt).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' })}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </>
      ) : (
        <div className="text-center text-gray-400 py-12">Failed to load OTP logs</div>
      )}
    </div>
  );
}
