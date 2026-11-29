import { Fragment, useState } from 'react';
import { Store, Smartphone, Trash2, KeyRound } from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { foodApi, RestaurantStaff } from '../food/api';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';

const lastSeen = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'Never';

/** Partner logins of every restaurant — made from "Invite Admin → Restaurant Admin". */
export function RestaurantAdminsTable() {
  const qc = useQueryClient();
  const { data: staff = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['restaurant-staff-all'],
    queryFn: foodApi.allStaff,
  });
  const [busy, setBusy]         = useState<number | null>(null);
  const [error, setError]       = useState('');
  const [resetFor, setResetFor] = useState<{ id: number; password: string } | null>(null);

  const act = async (s: RestaurantStaff, fn: () => Promise<unknown>) => {
    setBusy(s.id); setError('');
    try { await fn(); await qc.invalidateQueries({ queryKey: ['restaurant-staff-all'] }); }
    catch (err: any) { setError(err?.response?.data?.message ?? 'Something went wrong'); }
    finally { setBusy(null); }
  };

  const saveReset = (s: RestaurantStaff) => {
    if (!resetFor || resetFor.password.length < 6) { setError('New password must be at least 6 characters'); return; }
    act(s, async () => {
      await foodApi.updateStaff(s.restaurantId, s.id, { password: resetFor.password });
      setResetFor(null);
    });
  };

  return (
    <div className="mt-6">
      <div className="flex items-center gap-2 mb-3">
        <Store size={16} className="text-[#EA580C]" />
        <h2 className="font-semibold text-slate-800">Restaurant Admins</h2>
        <span className="text-xs text-slate-400">· sirf apne restaurant ke orders, menu aur kamai dekhte hain</span>
      </div>

      {error && <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2 mb-3">{error}</p>}

      <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
        <div className="overflow-x-auto" data-scroll>
          <table className="[&_th]:whitespace-nowrap w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/50">
                {['Name', 'Restaurant', 'Mobile', 'Last login', 'Login', ''].map((h, i) => (
                  <th key={i} className={`text-left px-3 sm:px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide ${
                    h === 'Mobile' ? 'hidden md:table-cell' : h === 'Last login' ? 'hidden lg:table-cell' : ''}`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {isLoading && (
                <tr><td colSpan={6} className="px-5 py-8 text-center text-sm text-slate-400">Loading…</td></tr>
              )}
              {isError && (
                <tr><td colSpan={6} className="px-5 py-8 text-center">
                  <p className="text-sm text-red-500 mb-2">Failed to load restaurant admins</p>
                  <Button size="sm" variant="outline" onClick={() => refetch()}>Retry</Button>
                </td></tr>
              )}
              {!isLoading && !isError && staff.length === 0 && (
                <tr><td colSpan={6} className="px-5 py-8 text-center text-sm text-slate-400">
                  Abhi koi restaurant admin nahi — “Invite Admin” me role “Restaurant Admin” chuno.
                </td></tr>
              )}
              {staff.map(s => (
                <Fragment key={s.id}>
                  <tr className={`hover:bg-slate-50/50 ${s.isActive ? '' : 'opacity-60'}`}>
                    <td className="px-3 sm:px-5 py-3.5 font-medium text-slate-800">{s.name}</td>
                    <td className="px-3 sm:px-5 py-3.5">
                      <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-orange-50 text-[#EA580C]">
                        {s.restaurant?.name ?? `#${s.restaurantId}`}
                      </span>
                    </td>
                    <td className="px-3 sm:px-5 py-3.5 hidden md:table-cell">
                      <span className="flex items-center gap-1.5 text-xs text-slate-500"><Smartphone size={12} />{s.mobile}</span>
                    </td>
                    <td className="px-3 sm:px-5 py-3.5 hidden lg:table-cell text-xs text-slate-400">{lastSeen(s.lastLoginAt)}</td>
                    <td className="px-3 sm:px-5 py-3.5">
                      <button
                        disabled={busy === s.id}
                        onClick={() => act(s, () => foodApi.updateStaff(s.restaurantId, s.id, { isActive: !s.isActive }))}
                        className={`text-xs font-medium px-2.5 py-1 rounded-full transition-colors disabled:opacity-50 ${
                          s.isActive ? 'bg-green-50 text-green-700 hover:bg-green-100' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}
                        title={s.isActive ? 'Click to turn login off' : 'Click to turn login on'}
                      >
                        {s.isActive ? 'On' : 'Off'}
                      </button>
                    </td>
                    <td className="px-3 sm:px-5 py-3.5">
                      <div className="flex justify-end gap-1">
                        <button onClick={() => setResetFor({ id: s.id, password: '' })} title="Reset password"
                          className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600">
                          <KeyRound size={13} />
                        </button>
                        <button title="Delete login" disabled={busy === s.id}
                          onClick={() => window.confirm(`${s.name} ka login delete karna hai?`) && act(s, () => foodApi.removeStaff(s.restaurantId, s.id))}
                          className="p-1.5 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-500">
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                  {resetFor?.id === s.id && (
                    <tr>
                      <td colSpan={6} className="px-3 sm:px-5 pb-3">
                        <div className="flex gap-2 max-w-md">
                          <Input type="text" autoFocus value={resetFor.password} placeholder="New password (min 6)"
                            onChange={e => setResetFor({ id: s.id, password: e.target.value })} className="h-9" />
                          <Button size="sm" className="h-9" disabled={busy === s.id} onClick={() => saveReset(s)}>Save</Button>
                          <Button size="sm" variant="ghost" className="h-9" onClick={() => setResetFor(null)}>Cancel</Button>
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
