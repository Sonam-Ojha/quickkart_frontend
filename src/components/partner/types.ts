export interface BankDetails {
  bankAccountName: string | null;
  bankAccountNumber: string | null;
  bankIfsc: string | null;
  bankName: string | null;
  upiId: string | null;
}

export interface PartnerPayout {
  id: number;
  partnerType: 'restaurant' | 'seller';
  partnerId: number;
  partnerName?: string | null;
  orderCount: number;
  itemsTotal: number;
  commission: number;
  amount: number;
  method: 'bank' | 'upi' | 'cash' | 'other';
  reference: string | null;
  note: string | null;
  paidTo: string | null;
  paidBy: string | null;
  periodFrom: string | null;
  periodTo: string | null;
  created_at: string;
}

export interface SettlementTotals { orders: number; itemsTotal: number; commission: number; share: number }

export interface PayoutLedger {
  commissionPct: number;
  bank: BankDetails;
  bankReady: boolean;
  due: SettlementTotals & { since: string | null };
  paidTotal: number;
  payouts: PartnerPayout[];
  orders: {
    id: number; date: string; itemsTotal: number; commissionPct: number;
    commission: number; share: number; paid: boolean; payoutId: number | null;
  }[];
}

export const rupees = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;
export const shortDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }) : '—';
export const METHOD_LABEL: Record<PartnerPayout['method'], string> = { bank: 'Bank transfer', upi: 'UPI', cash: 'Cash', other: 'Other' };
