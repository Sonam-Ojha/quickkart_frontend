import { useEffect } from 'react';
import { useAuthStore } from '../store/auth.store';

export const IDLE_LIMIT_MS = 15 * 60 * 1000;           // 15 minutes
export const IDLE_NOTICE_KEY = 'qk-admin-idle-logout'; // read once by the login page

const LAST_ACTIVE_KEY = 'qk-admin-last-active';        // shared by all open admin tabs
const CHECK_EVERY_MS = 15_000;
const WRITE_EVERY_MS = 5_000;                           // don't hit localStorage on every mouse move
const EVENTS = ['mousemove', 'mousedown', 'keydown', 'wheel', 'scroll', 'touchstart', 'click'] as const;

const readLast = () => Number(localStorage.getItem(LAST_ACTIVE_KEY)) || Date.now();

/**
 * Logs the admin out after 15 minutes without any mouse / keyboard / touch /
 * scroll activity. The "last active" time lives in localStorage, so:
 *  - activity in any open admin tab keeps all of them signed in, and
 *  - a laptop that slept or a throttled background tab is still caught on the
 *    next check / when the tab becomes visible (timers alone aren't reliable).
 * Use inside the logged-in layout only.
 */
export function useIdleLogout() {
  const token = useAuthStore(s => s.token);
  const logout = useAuthStore(s => s.logout);

  useEffect(() => {
    if (!token) return;

    // A fresh mount (login / page reload) counts as activity, unless the saved
    // time shows the admin was already away longer than the limit.
    const check = () => {
      if (Date.now() - readLast() >= IDLE_LIMIT_MS) {
        sessionStorage.setItem(IDLE_NOTICE_KEY, '1');
        localStorage.removeItem(LAST_ACTIVE_KEY);
        logout(); // ProtectedRoute then sends them to /login
        return true;
      }
      return false;
    };
    if (check()) return;
    localStorage.setItem(LAST_ACTIVE_KEY, String(Date.now()));

    let lastWrite = Date.now();
    const onActivity = () => {
      const now = Date.now();
      if (now - lastWrite < WRITE_EVERY_MS) return;
      lastWrite = now;
      localStorage.setItem(LAST_ACTIVE_KEY, String(now));
    };
    const onVisible = () => { if (document.visibilityState === 'visible') check(); };

    EVENTS.forEach(e => window.addEventListener(e, onActivity, { passive: true, capture: true }));
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);
    const timer = window.setInterval(check, CHECK_EVERY_MS);

    return () => {
      EVENTS.forEach(e => window.removeEventListener(e, onActivity, { capture: true }));
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
      window.clearInterval(timer);
    };
  }, [token, logout]);
}
