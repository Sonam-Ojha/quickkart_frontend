import React from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { Loader2, X } from 'lucide-react';
import { Button } from '../ui/button';
import { ErrorNote } from './ErrorNote';

interface ModalProps {
  title: string;
  onClose: () => void;
  /** With onSubmit the content is a form and gets Cancel + Save buttons. */
  onSubmit?: () => void;
  submitLabel?: string;
  closeLabel?: string;
  /** Red button, for something that can't be undone. */
  danger?: boolean;
  saving?: boolean;
  /** False while something still has to be chosen. */
  canSubmit?: boolean;
  error?: string;
  children: React.ReactNode;
}

// New-order cards sit above everything: answering one must not close what is open.
export const keepOpenForAlerts = (e: { target: EventTarget | null; preventDefault: () => void }) => {
  if (e.target instanceof Element && e.target.closest('[data-order-alerts]')) e.preventDefault();
};

/** The one pop-up of the admin panel. Esc and a click outside close it, except while saving. */
export function Modal({ title, onClose, onSubmit, submitLabel = 'Save', closeLabel = 'Cancel', danger, saving, canSubmit = true, error, children }: ModalProps) {
  const body = (
    <div className="card-body space-y-4">
      {error && <ErrorNote>{error}</ErrorNote>}
      {children}
    </div>
  );
  return (
    <Dialog.Root open onOpenChange={open => { if (!open && !saving) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-slate-900/50" />
        <Dialog.Content aria-describedby={undefined} onInteractOutside={keepOpenForAlerts}
          className="card fixed left-1/2 top-1/2 z-50 flex max-h-[90vh] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 flex-col shadow-xl focus:outline-none">
          <div className="card-head shrink-0">
            <Dialog.Title className="card-title">{title}</Dialog.Title>
            <Dialog.Close disabled={saving} aria-label="Close" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X size={18} /></Dialog.Close>
          </div>
          {!onSubmit ? <div className="overflow-y-auto">{body}</div> : (
            <form className="flex min-h-0 flex-col" onSubmit={e => { e.preventDefault(); if (!saving && canSubmit) onSubmit(); }}>
              <div className="overflow-y-auto">{body}</div>
              <div className="flex shrink-0 gap-3 border-t border-slate-100 px-4 py-3 sm:px-5">
                <Button type="button" variant="outline" className="flex-1" disabled={saving} onClick={onClose}>{closeLabel}</Button>
                <Button type="submit" variant={danger ? 'destructive' : 'default'} className="flex-1" disabled={saving || !canSubmit}>
                  {saving && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}{submitLabel}
                </Button>
              </div>
            </form>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
