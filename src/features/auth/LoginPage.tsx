import React, { useState } from 'react';
import { IDLE_NOTICE_KEY } from '../../hooks/useIdleLogout';
import { useNavigate, useLocation } from 'react-router-dom';
import { Zap, Eye, EyeOff, AlertCircle, ChevronRight, Loader2 } from 'lucide-react';
import { useAuthStore } from '../../store/auth.store';
import { authApi } from './api';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { requestNotificationPermission, listenForegroundMessages } from '../../lib/firebase';
import api from '../../lib/api';
import { cn } from '../../lib/utils';
import { LoginShelves } from './LoginShelves';
import { partnerApi } from '../partner/api';
import { usePartnerStore } from '../partner/partner.store';
import { sellerApi } from '../seller-panel/api';
import { useSellerStore } from '../seller-panel/seller.store';
import { storeApi } from '../store-panel/api';
import { useStoreAuth } from '../store-panel/store.store';

const FIELD = 'h-[52px] rounded-xl border-[1.5px] border-slate-300 px-4 text-base';

// The last email / mobile number, kept on this device only. The password is never saved here.
const SAVED_ID_KEY = 'qk-login-id';
const readSavedId = () => { try { return localStorage.getItem(SAVED_ID_KEY) ?? ''; } catch { return ''; } };
const writeSavedId = (id: string) => {
  try {
    if (id) localStorage.setItem(SAVED_ID_KEY, id);
    else localStorage.removeItem(SAVED_ID_KEY);
  } catch { /* storage is blocked: just don't remember */ }
};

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

  const [savedId] = useState(readSavedId);
  const [email, setEmail] = useState(savedId);
  const [remember, setRemember] = useState(true);
  const [capsOn, setCapsOn] = useState(false);
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  // Set by useIdleLogout when the admin was signed out for being inactive.
  const [error, setError] = useState(() => {
    if (sessionStorage.getItem(IDLE_NOTICE_KEY) !== '1') return '';
    sessionStorage.removeItem(IDLE_NOTICE_KEY);
    return 'Signed out after 15 minutes. Please sign in again.';
  });

  const checkCaps = (e: React.KeyboardEvent) => setCapsOn(e.getModifierState('CapsLock'));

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
        if (found.length > 0) writeSavedId(remember ? id : '');
        if (found.length === 1) { found[0].enter(); return; }
        if (found.length > 1) { setChoices(found); return; }
        // Nothing matched: show a useful reason — a switched-off login or no connection beats "wrong password".
        const failures = [partner, shop, store].flatMap(x => (x.status === 'rejected' ? [x.reason] : []));
        throw failures.find(e => !e?.response || e.response.status !== 401) ?? failures[failures.length - 1];
      }
      const data = await authApi.login({ email: id, password });
      writeSavedId(remember ? id : '');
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
    <div className="relative grid min-h-dvh place-items-center overflow-hidden bg-[#0C5A53] px-4 py-8">
      <LoginShelves />

      <main className="relative w-full max-w-[430px] rounded-[22px] bg-white px-[22px] py-7 shadow-[0_28px_70px_rgba(2,33,30,0.5)] sm:p-9">
        <div className="flex items-center gap-3">
          <div className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-xl bg-[#EA580C]">
            <Zap size={22} className="text-white" />
          </div>
          <span className="font-display text-[22px] font-extrabold text-slate-900">Jhatpats</span>
        </div>

        <h1 className="mb-5 mt-6 font-display text-[29px] font-extrabold leading-tight tracking-tight text-slate-900 sm:text-[34px]">
          {choices ? 'Choose panel' : 'Sign in'}
        </h1>

        {error && (
          <div role="alert" className="mb-5 flex items-center gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <AlertCircle size={16} className="shrink-0" />
            {error}
          </div>
        )}

        {choices ? (
          <div className="space-y-3">
            {choices.map(c => (
              <button key={c.key} type="button" onClick={c.enter}
                className="flex w-full items-center gap-3 rounded-xl border-[1.5px] border-slate-300 bg-white px-4 py-3 text-left transition-colors hover:border-[#EA580C] hover:bg-orange-50">
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold text-slate-900">{c.name}</span>
                  <span className="block text-sm text-slate-500">{c.kind}</span>
                </span>
                <ChevronRight size={18} className="shrink-0 text-slate-400" />
              </button>
            ))}
            <Button type="button" variant="outline" onClick={() => { setChoices(null); setPassword(''); }}
              className="h-[52px] w-full rounded-xl border-[#0F766E]/40 text-base text-[#0F766E] hover:bg-teal-50">
              Back
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-[18px]">
            <div>
              <label htmlFor="login-id" className="mb-1.5 block text-[15px] font-semibold text-slate-800">Email or mobile number</label>
              <Input
                id="login-id"
                type="text"
                autoComplete="username"
                value={email}
                onChange={e => setEmail(e.target.value)}
                className={FIELD}
                required
                autoFocus={!savedId}
              />
            </div>
            <div>
              <label htmlFor="login-password" className="mb-1.5 block text-[15px] font-semibold text-slate-800">Password</label>
              <div className="relative">
                <Input
                  id="login-password"
                  type={showPass ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  onKeyDown={checkCaps}
                  onKeyUp={checkCaps}
                  onBlur={() => setCapsOn(false)}
                  className={cn(FIELD, 'pr-14')}
                  required
                  autoFocus={!!savedId}
                />
                <button
                  type="button"
                  onClick={() => setShowPass(v => !v)}
                  aria-label={showPass ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-1 my-auto flex h-11 w-11 items-center justify-center rounded-lg text-slate-500 hover:text-slate-800"
                >
                  {showPass ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
              {capsOn && (
                <p role="status" className="mt-2 flex items-center gap-1.5 text-sm font-medium text-amber-700">
                  <AlertCircle size={15} className="shrink-0" /> Caps Lock is on
                </p>
              )}
            </div>
            <label className="flex w-fit cursor-pointer items-center gap-2.5 text-[15px] text-slate-700">
              <input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)} className="h-[18px] w-[18px] accent-[#EA580C]" />
              Remember me
            </label>
            <Button type="submit" disabled={loading} className="h-[54px] w-full rounded-xl text-[17px] font-bold">
              {loading && <Loader2 size={18} className="animate-spin" />}
              {loading ? 'Signing in…' : 'Sign in'}
            </Button>
          </form>
        )}
      </main>
    </div>
  );
}
