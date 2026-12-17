import { createContext, useContext, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Loader2, X, ArrowUpDown } from 'lucide-react';

export const ToastContext = createContext(() => {});
export const useToast = () => useContext(ToastContext);

export function Page({ title, subtitle, actions, children }) {
  return (
    <div className="animate-fade-up space-y-5">
      <header className="no-print flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#0b2a4a] sm:text-[26px] dark:text-white">{title}</h1>
          {subtitle && <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </header>
      {children}
    </div>
  );
}

export const Spinner = () => <div className="flex justify-center p-12" role="status" aria-label="Loading"><Loader2 className="size-8 animate-spin text-emerald-600" /></div>;

export function Loaded({ state, children }) {
  if (state.loading && !state.data) return <Spinner />;
  if (state.error) return <div className="card text-rose-600" role="alert">{state.error} <button className="btn-ghost ml-2" onClick={state.reload}>Retry</button></div>;
  return children(state.data);
}

export function Empty({ title, hint, action }) {
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
      <svg viewBox="0 0 120 90" className="w-32" aria-hidden="true">
        <rect x="14" y="20" width="92" height="60" rx="10" className="fill-slate-100 stroke-slate-300 dark:fill-slate-800 dark:stroke-slate-700" strokeWidth="2" />
        <path d="M14 36h92" className="stroke-slate-300 dark:stroke-slate-700" strokeWidth="2" />
        <circle cx="86" cy="58" r="14" fill="#159a68" />
        <text x="86" y="64" textAnchor="middle" fontSize="17" fill="#fff">₹</text>
        <path d="M28 52h32M28 64h22" className="stroke-slate-300 dark:stroke-slate-600" strokeWidth="5" strokeLinecap="round" />
      </svg>
      <p className="font-semibold">{title}</p>
      {hint && <p className="max-w-sm text-sm text-slate-500">{hint}</p>}
      {action}
    </div>
  );
}

export function Modal({ title, onClose, children, printable }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 backdrop-blur-xs sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={title} className={`animate-fade-up max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-2xl rounded-b-none border border-slate-200/90 bg-white p-5 shadow-2xl sm:rounded-b-2xl dark:border-slate-800 dark:bg-slate-900 ${printable ? 'print-area' : ''}`}>
        <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
          <h2 className="text-lg font-bold tracking-tight text-[#0b2a4a] dark:text-white">{title}</h2>
          <button className="no-print cursor-pointer rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200" onClick={onClose} aria-label="Close"><X className="size-5" /></button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}

export function Confirm({ title, message, confirmLabel = 'Delete', onConfirm, onClose }) {
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  return (
    <Modal title={title} onClose={onClose}>
      <p className="text-sm">{message}</p>
      <div className="mt-4 flex justify-end gap-2">
        <button className="btn-ghost" onClick={onClose}>Cancel</button>
        <button className="btn-danger" disabled={busy} onClick={async () => {
          setBusy(true);
          try { await onConfirm(); onClose(); } catch (e) { toast(e.message, 'error'); setBusy(false); }
        }}>{busy ? 'Please wait…' : confirmLabel}</button>
      </div>
    </Modal>
  );
}

const STATUS = {
  Active: 'bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-600/20 dark:bg-blue-950/60 dark:text-blue-300 dark:ring-blue-400/20',
  'Partially Paid': 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/20 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-400/20',
  'Fully Paid': 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-400/20',
  Overdue: 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/20 dark:bg-rose-950/60 dark:text-rose-300 dark:ring-rose-400/20',
};
export const Badge = ({ status }) => <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${STATUS[status] ?? ''}`}>{status}</span>;
export const Kind = ({ type }) => <span className={`inline-flex items-center gap-1.5 font-semibold whitespace-nowrap ${type === 'given' ? 'text-emerald-700 dark:text-emerald-400' : 'text-blue-700 dark:text-blue-300'}`}><span className={`size-1.5 rounded-full ${type === 'given' ? 'bg-emerald-500' : 'bg-blue-500'}`} />{type === 'given' ? 'Money Given' : 'Money Taken'}</span>;

/** A sortable table on wide screens, a list of cards on phones. */
export function DataTable({ columns, rows, onRow, empty }) {
  const [sort, setSort] = useState(null);
  if (!rows.length) return empty ?? <Empty title="Nothing to show" />;
  const value = (r, c) => (c.sortValue ? c.sortValue(r) : r[c.key]);
  const sorted = sort ? [...rows].sort((a, b) => {
    const c = columns.find((x) => x.key === sort.key);
    const x = value(a, c), y = value(b, c);
    return (typeof x === 'number' ? x - y : String(x ?? '').localeCompare(String(y ?? ''))) * sort.dir;
  }) : rows;
  const toggle = (key) => setSort((s) => ({ key, dir: s?.key === key ? -s.dir : 1 }));
  const cell = (r, c) => (c.render ? c.render(r) : r[c.key]);

  return (
    <>
      <div className="hidden overflow-x-auto rounded-xl border border-slate-200/70 lg:block dark:border-slate-800/80">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200/80 bg-slate-50/80 text-left text-[11px] font-semibold tracking-wider text-slate-500 uppercase dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-400">
              {columns.map((c) => (
                <th key={c.key} className={`px-3 py-2.5 ${c.num ? 'text-right' : ''}`} aria-sort={sort?.key === c.key ? (sort.dir === 1 ? 'ascending' : 'descending') : 'none'}>
                  <button className="inline-flex cursor-pointer items-center gap-1 uppercase transition hover:text-slate-800 dark:hover:text-white" onClick={() => toggle(c.key)}>{c.label}<ArrowUpDown className="size-3 opacity-50" /></button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {sorted.map((r) => (
              <tr key={r._id} onClick={onRow && (() => onRow(r))} className={`transition-colors ${onRow ? 'cursor-pointer hover:bg-emerald-50/50 dark:hover:bg-slate-800/60' : ''}`}>
                {columns.map((c) => <td key={c.key} className={`px-3 py-3 ${c.num ? 'text-right tabular-nums' : ''}`}>{cell(r, c)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="space-y-3 lg:hidden">
        <label className="label">Sort by
          <select className="input" value={sort ? `${sort.key}:${sort.dir}` : ''} onChange={(e) => { const [key, dir] = e.target.value.split(':'); setSort(key ? { key, dir: Number(dir) } : null); }}>
            <option value="">Default order</option>
            {columns.flatMap((c) => [<option key={`${c.key}1`} value={`${c.key}:1`}>{c.label} ↑</option>, <option key={`${c.key}-1`} value={`${c.key}:-1`}>{c.label} ↓</option>])}
          </select>
        </label>
        {sorted.map((r) => (
          <div key={r._id} onClick={onRow && (() => onRow(r))} onKeyDown={(e) => e.key === 'Enter' && onRow?.(r)} tabIndex={onRow ? 0 : undefined} className={`rounded-xl border border-white/70 bg-white/50 p-3.5 shadow-xs backdrop-blur-sm transition dark:border-white/10 dark:bg-white/5 ${onRow ? 'cursor-pointer active:scale-[0.99] hover:bg-white/80 dark:hover:bg-white/10' : ''}`}>
            <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
              {columns.map((c) => <div key={c.key} className="min-w-0"><dt className="text-xs text-slate-500">{c.label}</dt><dd className="break-words tabular-nums">{cell(r, c)}</dd></div>)}
            </dl>
          </div>
        ))}
      </div>
    </>
  );
}
