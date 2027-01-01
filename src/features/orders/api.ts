import api from '../../lib/api';
import type { DateRange } from '../../components/common/DateFilter';

export type OrderStatus = 'pending' | 'confirmed' | 'preparing' | 'out_for_delivery' | 'delivered' | 'cancelled';
export type OrderType   = 'grocery' | 'print' | 'food';

export interface OrderCustomer { id: number; name: string; email: string; mobile: string | null; }
export interface OrderStore    { id: number; name: string; city: string; }
export interface OrderRider    { id: number; name: string; mobile: string; rating: number; }
export interface OrderProduct  { id: number; name: string; imageUrl: string | null; }
// Food lines have no product — itemName is the menu item's name at order time
export interface OrderItem     { id: number; quantity: number; unitPrice: number; total: number; product: OrderProduct | null; itemName?: string | null; }
export interface OrderRestaurant { id: number; name: string; phone: string | null; address: string | null; }
export interface PrintFile     { name: string; url: string; key?: string | null; pages: number; }
export interface PrintJob {
  files: PrintFile[];
  color: 'bw' | 'color';
  paper: string;
  sides: 'single' | 'double';
  copies: number;
  totalPages: number;
  ratePerPage?: number;
}
export interface OrderAddress  { id: number; label: string | null; line1: string | null; line2: string | null; city: string | null; pincode: string | null; }
/** `actor` is the admin who did it. */
export interface OrderTimeline { id: number; status: OrderStatus; note: string | null; actor?: string | null; createdAt: string; }
export interface OrderNote     { id: number; note: string; actor: string | null; created_at: string; }
export interface OrderPayment  { id: number; gateway: string; status: string; amount: number; refundedAmount: number; }

/** What the customer asked of the rider. Codes are the backend's (utils/delivery-instructions.js). */
export interface DeliveryInstructions { tags: string[]; note: string | null; }
const INSTRUCTION_LABELS: Record<string, string> = {
  no_bell: "Don't ring the bell", dog: 'Dog at home', baby: 'Baby is sleeping',
  call: 'Call on arrival', no_call: 'Avoid calling', gate: 'Meet at the gate',
};
export const instructionText = (d?: DeliveryInstructions | null) =>
  d ? [...d.tags.map(t => INSTRUCTION_LABELS[t]), d.note].filter(Boolean).join(', ') : '';

export interface Order {
  id: number;
  status: OrderStatus;
  subtotal: number;
  deliveryFee: number;
  discount: number;
  total: number;
  cancelReason: string | null;
  orderType?: OrderType;
  printJob?: PrintJob | null;
  restaurant?: OrderRestaurant | null;
  address?: OrderAddress | null;
  deliveryInstructions?: DeliveryInstructions | null;
  customer: OrderCustomer;
  store: OrderStore;
  rider: OrderRider | null;
  /** 'offered' = sent to riders, nobody has accepted yet. */
  riderStage?: string | null;
  items?: OrderItem[];
  timeline?: OrderTimeline[];
  created_at: string;
  /** Why it needs attention now, e.g. "Not confirmed". */
  late?: string | null;
  // Only on a single order:
  payment?: OrderPayment | null;
  /** Rupees still to be sent back for an online payment. */
  refundDue?: number;
  notes?: OrderNote[];
  customerStats?: { orders: number; cancelled: number };
}

export interface OrderStats {
  total: number;
  pending: number;
  active: number;
  delivered: number;
  cancelled: number;
  late: number;
  revenue: number;
}

export interface OrderFilters extends Partial<DateRange> {
  status?: string | string[];
  /** 1 = only orders that are late now. */
  late?: 1;
  type?: OrderType;
  search?: string;
}

export const orderApi = {
  getStats: (params?: Pick<OrderFilters, 'type' | 'from' | 'to'>) =>
    api.get<OrderStats>('/api/admin/orders/stats', { params }).then(r => r.data),

  getAll: (params?: OrderFilters & { page?: number; limit?: number }, signal?: AbortSignal) =>
    api.get<{ orders: Order[]; total: number; page: number; pages: number }>(
      '/api/admin/orders', { params, signal }
    ).then(r => r.data),

  getById: (id: number) =>
    api.get<{ order: Order }>(`/api/admin/orders/${id}`).then(r => r.data.order),

  /** Cancelling needs a reason; the customer sees it. */
  updateStatus: (id: number, status: OrderStatus, reason?: string) =>
    api.patch<{ order: Order }>(`/api/admin/orders/${id}/status`, { status, reason }).then(r => r.data.order),

  /** Fewer of an item that is not available; 0 removes it. */
  reduceItem: (id: number, itemId: number, quantity: number) =>
    api.patch(`/api/admin/orders/${id}/items/${itemId}`, { quantity }),

  addNote: (id: number, note: string) =>
    api.post(`/api/admin/orders/${id}/notes`, { note }),

  assignRider: (orderId: number, riderId: number | null) =>
    api.patch<{ order: Order }>(`/api/admin/orders/${orderId}/assign-rider`, { riderId }).then(r => r.data.order),
};
