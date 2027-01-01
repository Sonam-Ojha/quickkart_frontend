import { useState } from 'react';
import { StickyNote } from 'lucide-react';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/ui/button';
import { formatDateTime } from '../../lib/utils';
import { orderApi, type Order } from './api';
import type { OrderActions } from './orderActions';

/** Notes for the staff. Customers and riders never get them. */
export function OrderNotesCard({ order, actions }: { order: Order; actions: OrderActions }) {
  const [text, setText] = useState('');
  const notes = order.notes ?? [];
  if (!notes.length && !actions.canEdit) return null;

  return (
    <Card title="Staff notes" icon={StickyNote}>
      {notes.map(n => (
        <div key={n.id} className="mb-3 rounded-lg bg-amber-50 px-3 py-2 text-sm">
          <p className="break-words font-medium text-slate-900">{n.note}</p>
          <p className="text-slate-600">{[n.actor, formatDateTime(n.created_at)].filter(Boolean).join(' · ')}</p>
        </div>
      ))}
      {actions.canEdit && (
        <form className="flex gap-2" onSubmit={async e => { e.preventDefault(); if (await actions.run(order.id, () => orderApi.addNote(order.id, text.trim()), 'Could not save the note. Try again.')) setText(''); }}>
          <input className="field min-w-0 flex-1" aria-label="New note" placeholder="Call at the gate" maxLength={500} value={text} onChange={e => setText(e.target.value)} />
          <Button type="submit" variant="outline" disabled={!text.trim() || actions.busy !== null}>Add</Button>
        </form>
      )}
    </Card>
  );
}
