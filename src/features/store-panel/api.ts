import axios from 'axios';
import { useStoreAuth, StoreStaffUser, StoreRef } from './store.store';

const DEFAULT_API = import.meta.env.DEV ? 'http://localhost:4000' : 'https://api.jhatpats.com';

// Separate client: store token, and a 401 signs the store staff out (not the admin).
const http = axios.create({
  baseURL: `${import.meta.env.VITE_API_BASE_URL ?? DEFAULT_API}/api/store`,
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
});
http.interceptors.request.use((config) => {
  const token = useStoreAuth.getState().token;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
http.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && useStoreAuth.getState().token) useStoreAuth.getState().logout();
    return Promise.reject(err);
  },
);

export interface StoreProduct {
  id: number;
  name: string;
  category: { id: number; name: string } | null;
  categoryId: number;
  brand: string | null;
  unit: string | null;
  mrp: number;
  price: number;
  imageUrl: string | null;
  images: string[];
  isActive: boolean;
  /** null = quantity not counted: customers can always order it (unless hidden) */
  stockQty: number | null;
  /** switched off for this store only */
  hidden: boolean;
  /** created by this store → editable here */
  own: boolean;
}
export type ProductFilter = 'selling' | 'out' | 'low' | 'hidden' | 'all';
export interface ProductPage {
  products: StoreProduct[]; total: number; page: number; pages: number;
  counts: { selling: number; out: number; low: number; hidden: number };
}
export interface CategoryOption { id: number; name: string; parentId: number | null; section: string | null }
export interface ProductInput {
  name?: string; categoryId?: number; brand?: string | null; unit?: string | null;
  mrp?: number; price?: number; images?: string[]; isActive?: boolean; stockQty?: number;
}

export const storeApi = {
  login: (mobile: string, password: string) =>
    http.post<{ token: string; staff: StoreStaffUser; store: StoreRef }>('/auth/login', { mobile, password }).then(r => r.data),
  me: () => http.get('/me').then(r => r.data),
  categories: () => http.get<{ categories: CategoryOption[] }>('/categories').then(r => r.data.categories),
  products: (params: { filter?: ProductFilter; q?: string; categoryId?: number; page?: number; limit?: number }) =>
    http.get<ProductPage>('/products', { params }).then(r => r.data),
  setStock: (id: number, stockQty: number) => http.put<{ product: StoreProduct }>(`/products/${id}/stock`, { stockQty }).then(r => r.data.product),
  removeStock: (id: number) => http.delete<{ product: StoreProduct }>(`/products/${id}/stock`).then(r => r.data.product),
  setHidden: (id: number, hidden: boolean) => http.put<{ product: StoreProduct }>(`/products/${id}/hidden`, { hidden }).then(r => r.data.product),
  createProduct: (data: ProductInput) => http.post<{ product: StoreProduct }>('/products', data).then(r => r.data.product),
  updateProduct: (id: number, data: ProductInput) => http.put<{ product: StoreProduct }>(`/products/${id}`, data).then(r => r.data.product),
  removeProduct: (id: number) => http.delete(`/products/${id}`).then(r => r.data),
  upload: async (fd: FormData) => (await http.post<{ url: string }>('/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } })).data.url,
};
