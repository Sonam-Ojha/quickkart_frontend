import api from '../../lib/api';

export interface Payment {
  id: number;
  orderId: number;
  txnId: string | null;
  gateway: string;
  amount: number;
  status: 'pending' | 'paid' | 'failed' | 'refunded' | 'cancelled';
  refundedAt: string | null;
  refundedAmount?: number;
  /** Rupees still to be sent back. */
  refundDue?: number;
  created_at: string;
  order?: { id: number; total: number; status: string; customer?: { id: number; name: string; email: string } };
}

export interface PaymentStats {
  total: number; paid: number; failed: number; refunded: number; pending: number; cancelled: number; refundDue: number; revenue: number;
}

export const paymentApi = {
  getStats: () => api.get<PaymentStats>('/api/admin/payments/stats').then(r => r.data),
  refund:   (id: number) => api.post(`/api/admin/payments/${id}/refund`),
  getAll:   (params?: { status?: string; gateway?: string; search?: string; page?: number; limit?: number }) =>
    api.get<{ payments: Payment[]; total: number; page: number; pages: number }>(
      '/api/admin/payments', { params }
    ).then(r => r.data),
};
