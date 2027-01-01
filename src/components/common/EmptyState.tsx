import React from 'react';

/** "Nothing here" inside a card. */
export function EmptyState({ icon: Icon, text }: { icon: React.ElementType; text: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-4 py-10 text-sm font-medium text-slate-500">
      <Icon size={28} strokeWidth={1.5} className="text-slate-400" aria-hidden="true" />
      {text}
    </div>
  );
}
