import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface AdminUser {
  id: number | string;
  name: string;
  email: string;
  role: string;
  avatar?: string;
}

interface AuthState {
  user: AdminUser | null;
  token: string | null;
  login: (user: AdminUser, token: string) => void;
  logout: () => void;
  updateUser: (data: Partial<AdminUser>) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      // The idle-logout clock (hooks/useIdleLogout) restarts on login and is cleared on logout,
      // so a stale time from an earlier session can't sign a fresh login straight back out.
      login: (user, token) => { localStorage.setItem('qk-admin-last-active', String(Date.now())); set({ user, token }); },
      logout: () => { localStorage.removeItem('qk-admin-last-active'); set({ user: null, token: null }); },
      updateUser: (data) => set(state => ({ user: state.user ? { ...state.user, ...data } : null })),
    }),
    {
      name: 'qk-admin-auth',
      partialize: (state) => ({ user: state.user, token: state.token }),
    }
  )
);
