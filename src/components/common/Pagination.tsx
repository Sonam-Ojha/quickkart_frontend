import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '../ui/button';

/** Footer of every long list. Hidden when everything fits on one page. */
export function Pagination({ page, pages, total, onPage }: { page: number; pages: number; total: number; onPage: (page: number) => void }) {
  if (pages <= 1) return null;
  return (
    <nav aria-label="Pages" className="flex items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 text-sm text-slate-600 sm:px-5">
      <span>Page {page} of {pages} · {total.toLocaleString('en-IN')}</span>
      <span className="flex gap-2">
        <Button variant="outline" size="sm" aria-label="Previous page" disabled={page <= 1} onClick={() => onPage(page - 1)}><ChevronLeft size={16} /></Button>
        <Button variant="outline" size="sm" aria-label="Next page" disabled={page >= pages} onClick={() => onPage(page + 1)}><ChevronRight size={16} /></Button>
      </span>
    </nav>
  );
}
