import React from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { keepOpenForAlerts } from './Modal';

/** The one side panel for details. Esc and a click outside close it. */
export function Drawer({ title, badge, footer, onClose, children }: {
  title: string; badge?: React.ReactNode; footer?: React.ReactNode; onClose: () => void; children: React.ReactNode;
}) {
  return (
    <Dialog.Root open onOpenChange={open => { if (!open) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-slate-900/50" />
        <Dialog.Content aria-describedby={undefined} onInteractOutside={keepOpenForAlerts} className="drawer">
          <div className="card-head shrink-0 bg-white">
            <Dialog.Title className="card-title flex-none">{title}</Dialog.Title>
            {badge}
            <Dialog.Close aria-label="Close" className="ml-auto rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X size={18} /></Dialog.Close>
          </div>
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">{children}</div>
          {footer && <div className="flex shrink-0 gap-3 border-t border-slate-200 bg-white px-4 py-3 sm:px-5">{footer}</div>}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
