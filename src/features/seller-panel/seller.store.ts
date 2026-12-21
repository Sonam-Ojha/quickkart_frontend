import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface SellerStaff { id: number; name: string; mobile?: string }
export interface SellerRef { id: number; name: string; imageUrl: string | null }

interface SellerAuthState {
  token: string | null;
  staff: SellerStaff | null;
  seller: SellerRef | null;
  login: (token: string, staff: SellerStaff, seller: SellerRef) => void;
  logout: () => void;
}

// Kept apart from the admin (qk-admin-auth) and restaurant (qk-partner-auth)
// sessions so logins in the same browser never overwrite each other.
export const useSellerStore = create<SellerAuthState>()(
  persist(
    (set) => ({
      token: null,
      staff: null,
      seller: null,
      login: (token, staff, seller) => set({ token, staff, seller }),
      logout: () => set({ token: null, staff: null, seller: null }),
    }),
    { name: 'qk-seller-auth' },
  ),
);
