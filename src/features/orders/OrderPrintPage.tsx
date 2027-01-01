import { useEffect } from 'react';
import { useQueries } from '@tanstack/react-query';
import { Printer } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { ErrorNote } from '../../components/common/ErrorNote';
import { Button } from '../../components/ui/button';
import { formatDateTime, rupees } from '../../lib/utils';
import { orderApi, type Order } from './api';
import { billLines, paymentText, type Paper } from './bill';

function Sheet({ order, paper }: { order: Order; paper: Paper }) {
  const bill = paper === 'bill';
  const a = order.address;
  const job = order.printJob;
  return (
    <article className="sheet">
      <header className="flex items-start justify-between border-b border-slate-400 pb-2">
        <div>
          <h1 className="font-display text-lg font-extrabold">Jhatpats</h1>
          <p>{order.restaurant?.name ?? order.store?.name}</p>
        </div>
        <div className="text-right">
          <p className="text-lg font-extrabold">#{order.id}</p>
          <p>{formatDateTime(order.created_at)}</p>
        </div>
      </header>
      <section className="border-b border-slate-400 py-2">
        <p className="font-bold">{order.customer?.name || 'Customer'} {order.customer?.mobile}</p>
        {a && <p>{[a.line1, a.line2, a.city, a.pincode].filter(Boolean).join(', ')}</p>}
      </section>
      <table className="my-2 w-full">
        <tbody>
          {order.items?.map(i => (
            <tr key={i.id} className="align-top">
              {!bill && <td className="w-6 py-1"><span className="inline-block h-3.5 w-3.5 border border-slate-900" /></td>}
              <td className="w-10 py-1 font-bold">{i.quantity} ×</td>
              <td className="py-1">{i.product?.name ?? i.itemName ?? 'Item'}</td>
              {bill && <td className="whitespace-nowrap py-1 pl-2 text-right">{rupees(i.total)}</td>}
            </tr>
          ))}
          {job?.files.map(f => <tr key={f.url}><td className="py-1" colSpan={4}>{f.name}: {f.pages} pages, {job.copies} copies, {job.paper}, {job.color === 'bw' ? 'black & white' : 'colour'}, {job.sides} sided</td></tr>)}
        </tbody>
      </table>
      <footer className="border-t border-slate-400 pt-2">
        {bill && billLines(order).map(([label, value]) => <p key={label} className="flex justify-between"><span>{label}</span><span>{rupees(value)}</span></p>)}
        <p className="flex justify-between text-base font-extrabold"><span>{paymentText(order)}</span><span>{rupees(order.total)}</span></p>
      </footer>
    </article>
  );
}

/** /orders/print?paper=slip|bill&ids=1,2 — one sheet per order, and the print dialog opens by itself. */
export function OrderPrintPage() {
  const [params] = useSearchParams();
  const paper: Paper = params.get('paper') === 'bill' ? 'bill' : 'slip';
  const ids = (params.get('ids') ?? '').split(',').map(Number).filter(n => n > 0);
  const results = useQueries({ queries: ids.map(id => ({ queryKey: ['orders', 'one', id], queryFn: () => orderApi.getById(id), refetchOnWindowFocus: false })) });
  const failed = ids.filter((_, i) => results[i].isError);
  const ready = ids.length > 0 && results.every(r => r.data);

  useEffect(() => { if (ready) window.print(); }, [ready]);

  return (
    <div className="mx-auto max-w-sm p-4">
      <div className="mb-4 space-y-3 print:hidden">
        {failed.length > 0 && <ErrorNote onRetry={() => results.forEach(r => r.isError && r.refetch())}>Did not load: {failed.map(id => `#${id}`).join(', ')}</ErrorNote>}
        {!ready && !failed.length && <p role="status" className="text-sm text-slate-600">{ids.length ? 'Loading…' : 'No orders chosen'}</p>}
        <Button className="w-full" disabled={!results.some(r => r.data)} onClick={() => window.print()}><Printer size={16} aria-hidden="true" /> Print</Button>
      </div>
      {results.map(r => r.data && <Sheet key={r.data.id} order={r.data} paper={paper} />)}
    </div>
  );
}
