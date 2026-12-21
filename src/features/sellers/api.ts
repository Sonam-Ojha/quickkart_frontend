import api from '../../lib/api';
import type { BankDetails, PartnerPayout, PayoutLedger, SettlementTotals } from '../../components/partner/types';
import type { RestaurantStaff } from '../food/api';

export interface Seller extends BankDetails {
  id: number;
  storeId: number;
  name: string;
  description: string | null;
  imageUrl: string | null;
  address: string;
  lat: number | string | null;
  lng: number | string | null;
  phone: string | null;
  gstin: string | null;
  commissionPct: number | string;
  openTime: string | null;
  closeTime: string | null;
  isOpen: boolean;
  isActive: boolean;
  sortOrder: number;
  store?: { id: number; name: string; city: string };
  openNow?: boolean;
  products?: { total: number; live: number; awaiting: number };
  logins?: number;
}
export type SellerPayload = Partial<Omit<Seller, 'id' | 'store' | 'openNow' | 'products' | 'logins'>>;

/** A seller's product as the seller / admin sees it. Prices in rupees. */
export interface SellerProduct {
  id: number;
  name: string;
  categoryId: number;
  category: { id: number; name: string } | null;
  brand: string | null;
  unit: string | null;
  mrp: number;
  price: number;
  imageUrl: string | null;
  images: string[];
  isActive: boolean;
  sellerStock: number | null;
  approvalStatus: 'pending' | 'approved' | 'rejected';
  pendingChanges: (Partial<Pick<SellerProduct, 'name' | 'categoryId' | 'brand' | 'unit' | 'mrp' | 'price' | 'images'>> & { categoryName?: string | null }) | null;
  rejectReason: string | null;
  live: boolean;
  updated_at: string;
  created_at: string;
  seller?: { id: number; name: string };
}

export interface PartnerBalance {
  partnerType: 'restaurant' | 'seller';
  id: number;
  name: string;
  isActive: boolean;
  commissionPct: number;
  bank: BankDetails;
  bankReady: boolean;
  due: SettlementTotals;
  paidTotal: number;
  lastPaidAt: string | null;
}

const base = '/api/admin/sellers';

export const sellersApi = {
  list: () => api.get<{ sellers: Seller[] }>(base).then(r => r.data.sellers),
  get: (id: number) => api.get<{ seller: Seller }>(`${base}/${id}`).then(r => r.data.seller),
  create: (data: SellerPayload) => api.post<{ seller: Seller }>(base, data).then(r => r.data.seller),
  update: (id: number, data: SellerPayload) => api.put<{ seller: Seller }>(`${base}/${id}`, data).then(r => r.data.seller),
  toggle: (id: number, field?: 'isOpen') => api.patch<{ seller: Seller }>(`${base}/${id}/toggle`, null, { params: field ? { field } : {} }).then(r => r.data.seller),
  remove: (id: number) => api.delete(`${base}/${id}`).then(r => r.data),
  products: (id: number) => api.get<{ products: SellerProduct[] }>(`${base}/${id}/products`).then(r => r.data.products),

  staff: (id: number) => api.get<{ staff: RestaurantStaff[] }>(`${base}/${id}/staff`).then(r => r.data.staff),
  createStaff: (id: number, data: { name: string; mobile: string; password: string }) =>
    api.post(`${base}/${id}/staff`, data).then(r => r.data.staff),
  updateStaff: (id: number, staffId: number, data: { name?: string; password?: string; isActive?: boolean }) =>
    api.patch(`${base}/${id}/staff/${staffId}`, data).then(r => r.data.staff),
  removeStaff: (id: number, staffId: number) => api.delete(`${base}/${id}/staff/${staffId}`).then(r => r.data),

  approvals: (status: 'waiting' | 'rejected' | 'approved' = 'waiting', sellerId?: number) =>
    api.get<{ products: SellerProduct[]; waiting: number }>(`${base}/approvals`, { params: { status, ...(sellerId ? { sellerId } : {}) } }).then(r => r.data),
  approvalCount: () => api.get<{ waiting: number }>(`${base}/approvals/count`).then(r => r.data.waiting),
  approve: (productId: number) => api.post<{ product: SellerProduct }>(`${base}/approvals/${productId}/approve`).then(r => r.data.product),
  reject: (productId: number, reason: string) =>
    api.post<{ product: SellerProduct }>(`${base}/approvals/${productId}/reject`, { reason }).then(r => r.data.product),
};

const pay = '/api/admin/partner-payouts';
export const payoutsApi = {
  balances: (type: 'restaurant' | 'seller') => api.get<{ partners: PartnerBalance[] }>(`${pay}/balances`, { params: { type } }).then(r => r.data.partners),
  ledger: (type: 'restaurant' | 'seller', id: number) => api.get<PayoutLedger>(`${pay}/${type}/${id}`).then(r => r.data),
  history: () => api.get<{ payouts: PartnerPayout[] }>(`${pay}/history`).then(r => r.data.payouts),
  markPaid: (type: 'restaurant' | 'seller', id: number, data: { method: string; reference?: string; note?: string; expectedAmount: number }) =>
    api.post<{ payout: PartnerPayout }>(`${pay}/${type}/${id}/pay`, data).then(r => r.data.payout),
};
