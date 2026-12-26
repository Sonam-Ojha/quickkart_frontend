import api from '../../lib/api';

export type RiderStatus = 'active' | 'inactive' | 'suspended' | 'pending_verification';
export type VehicleType = 'bike' | 'scooter' | 'ebike' | 'bicycle' | 'cycle' | 'other';
export type DocStatus = 'not_uploaded' | 'uploaded' | 'verified' | 'rejected';

/** The four documents that gate activation. rc / photo are optional extras. */
export const REQUIRED_DOCS = ['aadhaar', 'pan', 'license', 'bank_proof'] as const;

export const DOC_LABEL: Record<string, string> = {
  aadhaar: 'Aadhaar Card',
  pan: 'PAN Card',
  license: 'Driving License',
  bank_proof: 'Bank Proof',
  rc: 'Vehicle RC',
  photo: 'Photo',
};

export interface RiderDocument {
  id: number;
  riderId: number;
  docType: string;
  fileUrl: string;
  /** Short-lived signed link for viewing — KYC files are in a private bucket. */
  viewUrl?: string;
  status: 'uploaded' | 'verified' | 'rejected';
  rejectionReason: string | null;
  reviewedAt: string | null;
}

export interface Rider {
  id: number;
  name: string;
  mobile: string;
  storeId: number;
  store?: { id: number; name: string; city: string };
  vehicleType: VehicleType;
  vehicleNumber: string | null;
  isOnline: boolean;
  currentLat: number | string | null;
  currentLng: number | string | null;
  locationUpdatedAt: string | null;
  rating: number;
  totalDeliveries: number;
  totalEarnings: number;
  status: RiderStatus;
  serviceLat?: number | string | null;
  serviceLng?: number | string | null;
  serviceRadius?: number | string;
  kycAadhaarStatus?: DocStatus;
  kycPanStatus?: DocStatus;
  kycLicenseStatus?: DocStatus;
  kycBankStatus?: DocStatus;
}

export interface RiderPayload {
  name: string;
  mobile: string;
  storeId: number;
  vehicleType?: VehicleType;
  vehicleNumber?: string;
  password?: string;
  rating?: number;
  status?: RiderStatus;
  /** Service area — the rider gets orders from stores inside this circle. */
  serviceLat?: number | null;
  serviceLng?: number | null;
  serviceRadius?: number;
}

export interface RiderHistoryOrder {
  id: number;
  orderType: 'grocery' | 'print' | 'food';
  status: string;
  customerName: string | null;
  customerMobile: string | null;
  pickupName: string | null;
  total: number;
  paymentMethod: string | null;
  paymentStatus: string | null;
  cashCollected: boolean;
  earning: number;
  createdAt: string;
  assignedAt: string | null;
  deliveredAt: string | null;
}

export interface RiderHistory {
  orders: RiderHistoryOrder[];
  total: number;
  page: number;
  pages: number;
  summary: {
    assigned: number; delivered: number; cancelled: number; active: number;
    earnings: number; cashCollected: number; sales: number;
    offers: { accepted: number; rejected: number; expired: number; lost: number };
  };
}

export const riderApi = {
  getAll: (params?: { storeId?: number; status?: string; search?: string }) =>
    api.get<{ riders: Rider[] }>('/api/admin/riders', { params }).then(r => r.data.riders),

  create: (data: RiderPayload) =>
    api.post<{ rider: Rider }>('/api/admin/riders', data).then(r => r.data.rider),

  update: (id: number, data: Partial<RiderPayload>) =>
    api.put<{ rider: Rider }>(`/api/admin/riders/${id}`, data).then(r => r.data.rider),

  toggle: (id: number) =>
    api.patch<{ rider: Rider }>(`/api/admin/riders/${id}/toggle`).then(r => r.data.rider),

  remove: (id: number) =>
    api.delete(`/api/admin/riders/${id}`).then(r => r.data),

  setPassword: (id: number, password: string) =>
    api.patch(`/api/admin/riders/${id}/set-password`, { password }).then(r => r.data),

  /** Every order assigned to this rider, with totals. status: active|delivered|cancelled */
  history: (id: number, params?: { status?: string; page?: number; limit?: number }) =>
    api.get<RiderHistory>(`/api/admin/riders/${id}/orders`, { params }).then(r => r.data),

  // ── KYC review ──────────────────────────────────────────
  documents: (id: number) =>
    api.get<{ documents: RiderDocument[] }>(`/api/admin/riders/${id}/documents`)
      .then(r => r.data.documents),

  /** Verifying the last required document flips the rider to active — the
   *  response says so via `activated`. */
  reviewDocument: (
    riderId: number,
    docId: number,
    body: { status: 'verified' } | { status: 'rejected'; rejectionReason: string },
  ) =>
    api.patch<{ document: RiderDocument; riderStatus: RiderStatus; activated: boolean }>(
      `/api/admin/riders/${riderId}/documents/${docId}`, body,
    ).then(r => r.data),
};
