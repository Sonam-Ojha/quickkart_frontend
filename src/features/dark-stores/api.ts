import api from '../../lib/api';
import type { RestaurantStaff } from '../food/api';

export interface DarkStore {
  id: number;
  name: string;
  address: string;
  city: string;
  cityId?: number | null;
  lat: number | string | null;
  lng: number | string | null;
  radius: number | null;
  isActive: boolean;
  /** Food tab on/off for customers this store serves */
  foodEnabled?: boolean;
}

export interface DarkStorePayload {
  name: string;
  address: string;
  city: string;
  cityId?: number;
  lat?: number;
  lng?: number;
  radius?: number;
  isActive?: boolean;
  foodEnabled?: boolean;
}

export interface StoreStats {
  activeRiders: number;
  totalSKUs: number;
}

export const darkStoreApi = {
  getAll: () =>
    api.get<{ stores: DarkStore[] }>('/api/admin/dark-stores').then(r => r.data.stores),

  getById: (id: number) =>
    api.get<{ store: DarkStore }>(`/api/admin/dark-stores/${id}`).then(r => r.data.store),

  getStats: (id: number) =>
    api.get<StoreStats>(`/api/admin/dark-stores/${id}/stats`).then(r => r.data),

  create: (data: DarkStorePayload) =>
    api.post<{ store: DarkStore }>('/api/admin/dark-stores', data).then(r => r.data.store),

  update: (id: number, data: Partial<DarkStorePayload>) =>
    api.put<{ store: DarkStore }>(`/api/admin/dark-stores/${id}`, data).then(r => r.data.store),

  toggle: (id: number) =>
    api.patch<{ store: DarkStore }>(`/api/admin/dark-stores/${id}/toggle`).then(r => r.data.store),

  remove: (id: number) =>
    api.delete(`/api/admin/dark-stores/${id}`).then(r => r.data),

  // Logins for the people who run this store's stock + products (store panel).
  staff: (id: number) =>
    api.get<{ staff: RestaurantStaff[] }>(`/api/admin/dark-stores/${id}/staff`).then(r => r.data.staff),
  createStaff: (id: number, data: { name: string; mobile: string; password: string }) =>
    api.post(`/api/admin/dark-stores/${id}/staff`, data).then(r => r.data.staff),
  updateStaff: (id: number, staffId: number, data: { name?: string; password?: string; isActive?: boolean }) =>
    api.patch(`/api/admin/dark-stores/${id}/staff/${staffId}`, data).then(r => r.data.staff),
  removeStaff: (id: number, staffId: number) =>
    api.delete(`/api/admin/dark-stores/${id}/staff/${staffId}`).then(r => r.data),
};
