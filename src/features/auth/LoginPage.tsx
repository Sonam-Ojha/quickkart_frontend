import React, { useState } from 'react';
import { IDLE_NOTICE_KEY } from '../../hooks/useIdleLogout';
import { useNavigate, useLocation } from 'react-router-dom';
import { Zap, User, Lock, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { useAuthStore } from '../../store/auth.store';
import { authApi } from './api';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { requestNotificationPermission, listenForegroundMessages } from '../../lib/firebase';
import api from '../../lib/api';
import { partnerApi } from '../partner/api';
import { usePartnerStore } from '../partner/partner.store';
import { sellerApi } from '../seller-panel/api';
import { useSellerStore } from '../seller-panel/seller.store';
import { storeApi } from '../store-panel/api';
import { useStoreAuth } from '../store-panel/store.store';

interface PanelChoice { key: string; kind: string; name: string; enter: () => void }

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const login = useAuthStore(s => s.login);
  const partnerLogin = usePartnerStore(s => s.login);
  const sellerLogin = useSellerStore(s => s.login);
  const storeLogin = useStoreAuth(s => s.login);
  // Set when one mobile + password opens more than one panel — the person picks which.
  const [choices, setChoices] = useState<PanelChoice[] | null>(null);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  // Set by useIdleLogout when the admin was signed out for being inactive.
  const [error, setError] = useState(() => {
    if (sessionStorage.getItem(IDLE_NOTICE_KEY) !== '1') return '';
    sessionStorage.removeItem(IDLE_NOTICE_KEY);
    return 'You were signed out after 15 minutes of inactivity. Please sign in again.';
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      // No '@' → a panel login by mobile number (restaurant, grocery shop or dark store);
      // send them to their panel (or let them pick, if the number has several).
      const id = email.trim();
      if (!id.includes('@')) {
        const digits = id.replace(/\D/g, '');
        if (digits.length < 10) {
          setError('Enter a valid email address or 10-digit mobile number.');
          return;
        }
        const mobile = digits.slice(-10);
        // One person can run several things (a restaurant AND a dark store…) on the same number.
        // Try every panel at once; only the ones whose password matches come back.
        const [partner, shop, store] = await Promise.allSettled([
          partnerApi.login(mobile, password),
          sellerApi.login(mobile, password),
          storeApi.login(mobile, password),
        ]);
        const found: PanelChoice[] = [];
        if (partner.status === 'fulfilled') {
          const r = partner.value;
          found.push({ key: 'partner', kind: 'Restaurant', name: r.restaurant?.name ?? 'Restaurant panel', enter: () => { partnerLogin(r.token, r.staff, r.restaurant); navigate('/partner', { replace: true }); } });
        }
        if (shop.status === 'fulfilled') {
          const r = shop.value;
          found.push({ key: 'seller', kind: 'Grocery shop', name: r.seller?.name ?? 'Shop panel', enter: () => { sellerLogin(r.token, r.staff, r.seller); navigate('/seller', { replace: true }); } });
        }
        if (store.status === 'fulfilled') {
          const r = store.value;
          found.push({ key: 'store', kind: 'Dark store', name: r.store?.name ?? 'Store panel', enter: () => { storeLogin(r.token, r.staff, r.store); navigate('/store', { replace: true }); } });
        }
        if (found.length === 1) { found[0].enter(); return; }
        if (found.length > 1) { setChoices(found); return; }
        // Nothing matched: show a useful reason — a switched-off login or no connection beats "wrong password".
        const failures = [partner, shop, store].flatMap(x => (x.status === 'rejected' ? [x.reason] : []));
        throw failures.find(e => !e?.response || e.response.status !== 401) ?? failures[failures.length - 1];
      }
      const data = await authApi.login({ email: id, password });
      login(data.user, data.token);
      // Request browser notification permission and save FCM token
      requestNotificationPermission().then((token) => {
        if (token) {
          api.post('/api/admin/profile/fcm-token', { token }, {
            baseURL: import.meta.env.VITE_API_BASE_URL ?? (import.meta.env.DEV ? 'http://localhost:4000' : 'https://api.jhatpats.com'),
          }).catch((e) => {
            console.error('[FCM] token save failed:', e?.response?.data ?? e.message);
          });
          listenForegroundMessages();
        }
      }).catch((e) => console.error('[FCM] permission error:', e));
      const from = (location.state as { from?: string })?.from ?? '/';
      navigate(from, { replace: true });
    } catch (err: any) {
      if (err?.code === 'ECONNABORTED' || err?.message?.includes('timeout')) {
        setError('Server is taking too long to respond. Please wait a moment and try again.');
      } else if (!err?.response) {
        setError('Cannot reach server. Check your internet connection and try again.');
      } else {
        setError(err?.response?.data?.message || 'Login failed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Left panel */}
      <div className="hidden lg:flex flex-col justify-between w-1/2 bg-[#0F1923] p-12 relative overflow-hidden">
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute -top-32 -right-32 w-96 h-96 rounded-full bg-[#EA580C]/10 blur-3xl" />
          <div className="absolute -bottom-32 -left-32 w-96 h-96 rounded-full bg-[#0F766E]/10 blur-3xl" />
        </div>
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-16">
            <div className="w-10 h-10 rounded-xl bg-[#EA580C] flex items-center justify-center">
              <Zap size={20} className="text-white" />
            </div>
            <span className="font-bold text-white text-xl" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
              Jhatpats
            </span>
          </div>
          <h2 className="text-4xl font-bold text-white leading-tight mb-4" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
            Manage your<br />
            <span className="text-[#EA580C]">quick commerce</span><br />
            operations
          </h2>
          <p className="text-slate-400 text-lg">
            Real-time orders, riders, inventory and customer insights — all in one panel.
          </p>
        </div>
        <div className="relative z-10 grid grid-cols-3 gap-4">
          {[
            { label: 'Active Stores', value: '24' },
            { label: 'Orders Today', value: '1,847' },
            { label: 'Avg Delivery', value: '18 min' },
          ].map(s => (
            <div key={s.label} className="bg-white/5 rounded-xl p-4 border border-white/10">
              <div className="text-2xl font-bold text-white" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>{s.value}</div>
              <div className="text-xs text-slate-400 mt-1">{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Right panel */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          <div className="flex items-center gap-2.5 mb-10 lg:hidden">
            <div className="w-9 h-9 rounded-xl bg-[#EA580C] flex items-center justify-center">
              <Zap size={18} className="text-white" />
            </div>
            <span className="font-bold text-slate-900 text-xl" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>Jhatpats Admin</span>
          </div>

          <h1 className="text-2xl font-bold text-slate-900 mb-1" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
            Welcome back
          </h1>
          <p className="text-slate-500 text-sm mb-8">Admin team: use your email · Restaurants: use your mobile number</p>

          {error && (
            <div className="flex items-center gap-2.5 bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 mb-5 text-sm">
              <AlertCircle size={16} className="shrink-0" />
              {error}
            </div>
          )}

          {choices ? (
            <div className="space-y-3">
              <p className="text-sm text-slate-600">This number has more than one panel. Which one do you want to open?</p>
              {choices.map(c => (
                <button key={c.key} type="button" onClick={c.enter}
                  className="w-full text-left rounded-xl border border-slate-200 bg-white px-4 py-3 hover:border-[#EA580C] hover:bg-orange-50 transition-colors">
                  <span className="block text-[11px] font-bold uppercase tracking-wide text-[#EA580C]">{c.kind}</span>
                  <span className="block font-semibold text-slate-900">{c.name}</span>
                </button>
              ))}
              <button type="button" onClick={() => { setChoices(null); setPassword(''); }} className="text-sm text-slate-500 underline">Use a different login</button>
            </div>
          ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Email or mobile number</label>
              <div className="relative">
                <User size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <Input
                  type="text"
                  autoComplete="username"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  className="pl-9"
                  placeholder="Email (admin) or mobile number (restaurant)"
                  required
                  autoFocus
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Password</label>
              <div className="relative">
                <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <Input
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="pl-9 pr-10"
                  placeholder="••••••••"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPass(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>
            <div className="flex items-center justify-between text-sm">
              <label className="flex items-center gap-2 text-slate-600 cursor-pointer">
                <input type="checkbox" className="rounded accent-[#EA580C]" defaultChecked />
                Remember me
              </label>
              <button type="button" className="text-[#EA580C] hover:underline font-medium">
                Forgot password?
              </button>
            </div>
            <Button type="submit" size="lg" className="w-full mt-2" disabled={loading}>
              {loading ? (
                <span className="flex items-center gap-2">
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Signing in...
                </span>
              ) : 'Sign in'}
            </Button>
          </form>
          )}


          <p className="text-center text-xs text-slate-400 mt-6">
            Jhatpats Admin · v1.0 · Secured with JWT
          </p>
        </div>
      </div>
    </div>
  );
}
