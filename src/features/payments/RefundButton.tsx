import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Undo2 } from 'lucide-react';
import { Modal } from '../../components/common/Modal';
import { Button } from '../../components/ui/button';
import { usePermission } from '../../hooks/usePermission';
import { rupees, serverMessage } from '../../lib/utils';
import { paymentApi } from './api';

/** Sends back the money owed for an online payment. Asks first. Hidden when nothing is due or the role may not. */
export function RefundButton({ paymentId, due = 0, orderId, customer }: { paymentId: number; due?: number; orderId: number; customer?: string | null }) {
  const { can } = usePermission();
  const queryClient = useQueryClient();
  const [asking, setAsking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  if (!due || !can('payments.edit')) return null;

  const send = async () => {
    setSaving(true); setError('');
    try {
      await paymentApi.refund(paymentId);
      setAsking(false);
    } catch (e) { setError(serverMessage(e, 'Could not send the refund. Try again.')); }
    finally {
      setSaving(false);
      ['orders', 'payments', 'dashboard-todo'].forEach(key => queryClient.invalidateQueries({ queryKey: [key] }));
    }
  };

  return (
    <>
      <Button size="sm" onClick={() => { setError(''); setAsking(true); }}><Undo2 size={14} aria-hidden="true" /> Refund {rupees(due)}</Button>
      {asking && (
        <Modal title={`Refund ${rupees(due)}?`} saving={saving} error={error} closeLabel="No" submitLabel="Yes, refund" onClose={() => setAsking(false)} onSubmit={send}>
          <p className="text-sm text-slate-700">{customer || 'Customer'} · Order #{orderId}. The money goes back to the account it was paid from. This can't be undone.</p>
        </Modal>
      )}
    </>
  );
}
