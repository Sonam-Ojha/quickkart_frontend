import { Download, FileText, Printer } from 'lucide-react';
import { Card } from '../../components/common/Card';
import { PrintJob } from './api';

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** What to print: settings, then each file with a link to open it at the store. */
export function PrintJobSection({ job }: { job: PrintJob }) {
  const settings = [
    job.color === 'color' ? 'Color' : 'Black & White',
    job.paper,
    job.sides === 'double' ? 'Double sided' : 'Single sided',
    `${job.copies} ${job.copies === 1 ? 'copy' : 'copies'}`,
    plural(job.totalPages, 'page'),
  ];
  return (
    <Card title="Print files" icon={Printer} flush>
      <div className="flex flex-wrap gap-2 px-4 py-3 sm:px-5">
        {settings.map(s => <span key={s} className="rounded-lg bg-primary-soft px-3 py-1.5 text-sm font-semibold text-primary-dark">{s}</span>)}
      </div>
      {job.files.map((f, i) => (
        <a key={`${f.url}-${i}`} href={f.url} target="_blank" rel="noopener noreferrer" download={f.name} className="list-row list-row-link !border-t">
          <FileText size={18} className="shrink-0 text-slate-500" aria-hidden="true" />
          <span className="min-w-0 flex-1 truncate font-medium text-slate-900">{f.name}</span>
          <span className="shrink-0 text-slate-500">{plural(f.pages, 'page')}</span>
          <Download size={18} className="shrink-0 text-primary" aria-hidden="true" />
        </a>
      ))}
    </Card>
  );
}
