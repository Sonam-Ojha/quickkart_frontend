import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface StoreStaffUser { id: number; name: string; mobile?: string }
export interface StoreRef { id: number; name: string; city?: string }

interface StoreAuthState {
  token: string | null;
  staff: StoreStaffUser | null;
  store: StoreRef | null;
  login: (token: string, staff: StoreStaffUser, store: StoreRef) => void;
  logout: () => void;
}

// Kept apart from the admin (qk-admin-auth), restaurant and seller sessions so
// logins in the same browser never overwrite each other.
export const useStoreAuth = create<StoreAuthState>()(
  persist(
    (set) => ({
      token: null,
      staff: null,
      store: null,
      login: (token, staff, store) => set({ token, staff, store }),
      logout: () => set({ token: null, staff: null, store: null }),
    }),
    { name: 'qk-store-auth' },
  ),
);
