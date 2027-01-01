import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BellRing, BellOff, Bell, X, ArrowRight } from 'lucide-react';
import api from '../../lib/api';
import { unlockAudio } from '../../features/partner/sounds';
import { useOrderSound, ringOrderSound } from '../../features/orders/orderSound';
import { usePermission } from '../../hooks/usePermission';

const POLL_MS = 10_000;

interface OrderAlert { id: number; title: string; body: string; sourceId: number | null }

// Which list an alert opens, from how notification.service titles it.
const pageFor = (a: OrderAlert) =>
  a.title.includes('Food') ? '/food/orders' : a.title.includes('Print') ? '/print-orders' : '/orders';

/**
 * Topbar sound button + pop-up cards for new orders. Polls the admin alert
 * feed, rings with the tone chosen in Settings → Order Sound, and keeps
 * ringing until every card is dismissed.
 */
export function OrderAlerts() {
  const { soundOn, repeatSecs, set } = useOrderSound();
  // Ops / support watch orders but cannot open Settings — for them the
  // button just turns the sound on or off.
  const { can } = usePermission();
  const canOpenSettings = can('settings.view');
  const navigate = useNavigate();
  const [pending, setPending] = useState<OrderAlert[]>([]);
  const [audioOk, setAudioOk] = useState(false);
  const lastId = useRef<number | null>(null);

  // Poll. The first call only learns the newest id, so opening the panel
  // does not ring for orders that were already there.
  useEffect(() => {
    let stop = false;
    const tick = async () => {
      try {
        const q = lastId.current === null ? '' : `?after=${lastId.current}`;
        const { data } = await api.get(`/api/admin/admin-notifications/order-alerts${q}`);
        if (stop) return;
        const fresh: OrderAlert[] = data.alerts ?? [];
        if (lastId.current !== null && fresh.length) {
          setPending(p => [...fresh.reverse(), ...p].slice(0, 5));
          ringOrderSound();
        }
        lastId.current = Math.max(lastId.current ?? 0, data.latestId ?? 0);
      } catch { /* offline or logged out — try again next tick */ }
    };
    tick();
    const t = setInterval(tick, POLL_MS);
    return () => { stop = true; clearInterval(t); };
  }, []);

  // Browsers block sound after a reload until the first tap / key press.
  useEffect(() => {
    if (!soundOn) return;
    unlockAudio().then(setAudioOk);
    const onFirst = async () => { if (await unlockAudio()) setAudioOk(true); };
    window.addEventListener('pointerdown', onFirst);
    window.addEventListener('keydown', onFirst);
    return () => {
      window.removeEventListener('pointerdown', onFirst);
      window.removeEventListener('keydown', onFirst);
    };
  }, [soundOn]);

  // Keep ringing while any order card is still showing, like a phone call.
  useEffect(() => {
    if (!pending.length || !soundOn || !audioOk || !repeatSecs) return;
    const t = setInterval(ringOrderSound, repeatSecs * 1000);
    return () => clearInterval(t);
  }, [pending.length, soundOn, audioOk, repeatSecs]);

  const dismiss = (id: number) => setPending(p => p.filter(a => a.id !== id));
  const openAlert = (a: OrderAlert) => { setPending([]); navigate(pageFor(a)); };
  const live = soundOn && audioOk;

  return (
    <>
      {soundOn && !audioOk ? (
        <button
          onClick={() => unlockAudio().then(setAudioOk)}
          title="Browser needs one tap after a reload before it can play sound"
          className="flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-xs font-semibold bg-amber-50 border border-amber-300 text-amber-800 animate-pulse"
        >
          <Bell size={14} /><span className="hidden sm:inline">Tap to start sound</span>
        </button>
      ) : (
        <button
          onClick={() => canOpenSettings
            ? navigate('/settings?tab=sound')
            : (set({ soundOn: !soundOn }), !soundOn && unlockAudio().then(ok => { setAudioOk(ok); if (ok) ringOrderSound(); }))}
          aria-label="Order sound"
          title={canOpenSettings
            ? `New order sound is ${live ? 'on' : 'off'} — open sound settings`
            : `New order sound is ${live ? 'on' : 'off'} — tap to turn ${live ? 'off' : 'on'}`}
          className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
            live ? 'text-green-600 hover:bg-green-50' : 'text-slate-400 hover:bg-slate-100'}`}
        >
          {live ? <BellRing size={18} /> : <BellOff size={18} />}
        </button>
      )}

      {/* New order cards */}
      {pending.length > 0 && (
        <div data-order-alerts className="pointer-events-auto fixed top-16 right-3 sm:right-4 z-[60] w-[340px] max-w-[calc(100vw-1.5rem)] space-y-2">
          {pending.map(a => (
            <div key={a.id} className="bg-white rounded-2xl border-2 border-[#EA580C] shadow-xl p-3.5">
              <div className="flex items-start gap-3">
                <span className="w-9 h-9 rounded-full bg-orange-50 text-[#EA580C] flex items-center justify-center shrink-0">
                  <BellRing size={17} className="animate-bounce" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="font-semibold text-slate-900 text-sm leading-snug">{a.title}</div>
                  <div className="text-xs text-slate-500 mt-0.5">{a.body}</div>
                </div>
                <button onClick={() => dismiss(a.id)} aria-label="Close" className="p-1 rounded-lg text-slate-400 hover:bg-slate-100">
                  <X size={15} />
                </button>
              </div>
              <button onClick={() => openAlert(a)}
                className="mt-3 w-full h-9 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-semibold flex items-center justify-center gap-1.5">
                Open orders <ArrowRight size={14} />
              </button>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
