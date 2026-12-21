import axios from 'axios';
import { useSellerStore, SellerStaff, SellerRef } from './seller.store';
import type { Seller, SellerProduct } from '../sellers/api';
import type { BankDetails, PayoutLedger } from '../../components/partner/types';

const DEFAULT_API = import.meta.env.DEV ? 'http://localhost:4000' : 'https://api.jhatpats.com';

// Separate client: seller token, and a 401 signs the seller out (not the admin).
const http = axios.create({
  baseURL: `${import.meta.env.VITE_API_BASE_URL ?? DEFAULT_API}/api/seller`,
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
});
http.interceptors.request.use((config) => {
  const token = useSellerStore.getState().token;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
http.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && useSellerStore.getState().token) useSellerStore.getState().logout();
    return Promise.reject(err);
  },
);

export type Shop = Seller & { openNow: boolean };
export type ProductFilter = 'all' | 'live' | 'pending' | 'rejected';
export interface ProductCounts { all: number; live: number; pending: number; rejected: number }
export interface ProductInput {
  name?: string; categoryId?: number; brand?: string | null; unit?: string | null;
  mrp?: number; price?: number; images?: string[]; sellerStock?: number | null; isActive?: boolean;
}
export interface CategoryOption { id: number; name: string; parentId: number | null; section: string | null }

export type OrderGroup = 'new' | 'preparing' | 'onTheWay' | 'done';
export interface SellerOrder {
  id: number;
  status: 'pending' | 'confirmed' | 'preparing' | 'out_for_delivery' | 'delivered' | 'cancelled';
  subtotal: number;
  deliveryFee: number;
  discount: number;
  total: number;
  cancelReason: string | null;
  readyAt: string | null;
  created_at: string;
  items: { id: number; itemName: string | null; quantity: number; unitPrice: number; total: number; product: { id: number; name: string; imageUrl: string | null; unit: string | null } | null }[];
  customer: { id: number; name: string; mobile: string | null } | null;
  address: { label: string | null; line1: string | null; line2: string | null; city: string | null; pincode: string | null; phone: string | null } | null;
  payment: { gateway: string; status: string } | null;
}

export const sellerApi = {
  login: (mobile: string, password: string) =>
    http.post<{ token: string; staff: SellerStaff; seller: SellerRef }>('/auth/login', { mobile, password }).then(r => r.data),

  shop: () => http.get<{ shop: Shop }>('/shop').then(r => r.data.shop),
  updateShop: (data: Partial<Shop> | BankDetails) => http.patch<{ shop: Shop }>('/shop', data).then(r => r.data.shop),
  dashboard: () => http.get<{ shop: Shop; productCounts: ProductCounts; orders: Record<OrderGroup, number> }>('/dashboard').then(r => r.data),

  orders: (group: OrderGroup) =>
    http.get<{ orders: SellerOrder[]; counts: Record<OrderGroup, number | null> }>('/orders', { params: { group } }).then(r => r.data),
  accept:  (id: number) => http.post<{ order: SellerOrder }>(`/orders/${id}/accept`).then(r => r.data.order),
  packing: (id: number) => http.post<{ order: SellerOrder }>(`/orders/${id}/packing`).then(r => r.data.order),
  ready:   (id: number) => http.post<{ order: SellerOrder }>(`/orders/${id}/ready`).then(r => r.data.order),
  reject:  (id: number, reason: string) => http.post<{ order: SellerOrder }>(`/orders/${id}/reject`, { reason }).then(r => r.data.order),

  categories: () => http.get<{ categories: CategoryOption[] }>('/categories').then(r => r.data.categories),
  products: (status: ProductFilter = 'all', q?: string) =>
    http.get<{ products: SellerProduct[]; counts: ProductCounts }>('/products', { params: { status, ...(q ? { q } : {}) } }).then(r => r.data),
  createProduct: (data: ProductInput) => http.post<{ product: SellerProduct }>('/products', data).then(r => r.data.product),
  updateProduct: (id: number, data: ProductInput) => http.put<{ product: SellerProduct }>(`/products/${id}`, data).then(r => r.data.product),
  cancelChange: (id: number) => http.delete<{ product: SellerProduct }>(`/products/${id}/pending`).then(r => r.data.product),
  removeProduct: (id: number) => http.delete(`/products/${id}`).then(r => r.data),

  payouts: () => http.get<PayoutLedger>('/payouts').then(r => r.data),

  upload: (fd: FormData) =>
    http.post<{ url: string }>('/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } }).then(r => r.data.url),
};
