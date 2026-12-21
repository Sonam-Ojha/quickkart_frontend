import { useEffect, useState } from 'react';
import { Landmark, Loader2, Check, AlertCircle, ShieldCheck } from 'lucide-react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import type { BankDetails } from './types';

const LABEL = 'text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5 block';
const EMPTY: BankDetails = { bankAccountName: '', bankAccountNumber: '', bankIfsc: '', bankName: '', upiId: '' };

/**
 * Where Jhatpats sends this partner's payouts. Used in the restaurant and
 * seller panels; `onSave` sends the five fields to that panel's API.
 */
export function BankDetailsCard({ value, onSave }: { value: Partial<BankDetails> | null; onSave: (d: BankDetails) => Promise<unknown> }) {
  const [form, setForm] = useState<BankDetails>(EMPTY);
  const [confirmAcc, setConfirmAcc] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!value) return;
    const next = { ...EMPTY };
    for (const k of Object.keys(EMPTY) as (keyof BankDetails)[]) next[k] = value[k] ?? '';
    setForm(next);
    setConfirmAcc(next.bankAccountNumber ?? '');
  }, [value]);

  const set = (k: keyof BankDetails) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setSaved(false);
    setForm(f => ({ ...f, [k]: e.target.value }));
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const acc = (form.bankAccountNumber ?? '').replace(/\s/g, '');
    if (acc && acc !== confirmAcc.replace(/\s/g, '')) { setError('The two account numbers don\'t match'); return; }
    if (acc && !form.bankIfsc?.trim()) { setError('Enter the IFSC code for this account'); return; }
    if (acc && !form.bankAccountName?.trim()) { setError('Enter the account holder\'s name'); return; }
    if (!acc && !form.upiId?.trim()) { setError('Add a bank account or a UPI ID so we can pay you'); return; }
    setSaving(true);
    try {
      await onSave({ ...form, bankAccountNumber: acc });
      setSaved(true);
    } catch (err: any) {
      setError(err?.response?.data?.message ?? 'Could not save bank details');
    } finally { setSaving(false); }
  };

  return (
    <form onSubmit={save} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-teal-50 text-[#0F766E] flex items-center justify-center shrink-0"><Landmark size={18} /></div>
        <div>
          <h3 className="font-bold text-slate-900">Payout account</h3>
          <p className="text-sm text-slate-500">Jhatpats sends your share of every delivered order here.</p>
        </div>
      </div>

      {error && <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-100 rounded-xl text-sm text-red-600"><AlertCircle size={14} />{error}</div>}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="sm:col-span-2">
          <label className={LABEL}>Account holder name</label>
          <Input value={form.bankAccountName ?? ''} onChange={set('bankAccountName')} placeholder="As written in the bank passbook" className="h-10" />
        </div>
        <div>
          <label className={LABEL}>Account number</label>
          <Input value={form.bankAccountNumber ?? ''} onChange={set('bankAccountNumber')} inputMode="numeric" placeholder="9 to 18 digits" className="h-10" />
        </div>
        <div>
          <label className={LABEL}>Re-enter account number</label>
          <Input value={confirmAcc} onChange={e => { setSaved(false); setConfirmAcc(e.target.value); }} inputMode="numeric" className="h-10" />
        </div>
        <div>
          <label className={LABEL}>IFSC code</label>
          <Input value={form.bankIfsc ?? ''} onChange={set('bankIfsc')} placeholder="e.g. SBIN0001234" className="h-10 uppercase" />
        </div>
        <div>
          <label className={LABEL}>Bank name</label>
          <Input value={form.bankName ?? ''} onChange={set('bankName')} placeholder="e.g. State Bank of India" className="h-10" />
        </div>
        <div className="sm:col-span-2">
          <label className={LABEL}>UPI ID (optional)</label>
          <Input value={form.upiId ?? ''} onChange={set('upiId')} placeholder="e.g. 98xxxxxxxx@okaxis" className="h-10" />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="flex items-center gap-1.5 text-xs text-slate-500"><ShieldCheck size={14} className="text-[#0F766E]" /> Only you and the Jhatpats accounts team can see this.</p>
        <Button type="submit" disabled={saving}>
          {saving ? <Loader2 size={14} className="animate-spin" /> : saved ? <Check size={14} /> : null}
          {saved ? 'Saved' : 'Save payout account'}
        </Button>
      </div>
    </form>
  );
}
