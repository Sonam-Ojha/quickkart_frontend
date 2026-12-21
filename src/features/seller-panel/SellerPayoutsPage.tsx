import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2, AlertCircle } from 'lucide-react';
import { sellerApi } from './api';
import { PayoutLedgerView } from '../../components/partner/PayoutLedgerView';
import type { PayoutLedger } from '../../components/partner/types';

export function SellerPayoutsPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<PayoutLedger | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    sellerApi.payouts().then(setData).catch(err => setError(err?.response?.data?.message ?? 'Could not load payouts'));
  }, []);
  if (error) return <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-100 rounded-xl text-sm text-red-600"><AlertCircle size={15} />{error}</div>;
  if (!data) return <div className="flex items-center justify-center py-16 text-slate-400"><Loader2 size={22} className="animate-spin mr-2" /> Loading...</div>;
  return <PayoutLedgerView data={data} onAddBank={() => navigate('/seller/settings?tab=payout')} />;
}
