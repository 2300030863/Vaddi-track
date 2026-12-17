import { formatINR } from '@vadditrack/shared';
import { Printer } from 'lucide-react';
import { niceDate } from './lib.js';
import { Modal } from './ui.jsx';

export default function Receipt({ payment: p, onClose }) {
  const rows = [
    ['Receipt no.', p._id.slice(-8).toUpperCase()], ['Date', niceDate(p.date)], [p.type === 'given' ? 'Received from' : 'Paid to', p.personName],
    ['Transaction', p.code], ['Method', p.method], ['Amount', formatINR(p.amount)], ['Towards interest', formatINR(p.interestAllocation)],
    ['Towards principal', formatINR(p.principalAllocation)], ...(p.excessAmount ? [['Excess', `${formatINR(p.excessAmount)} – ${p.excessNote}`]] : []),
    ...(p.balanceAfter != null ? [['Balance after payment', formatINR(p.balanceAfter)]] : []), ...(p.notes ? [['Notes', p.notes]] : []),
  ];
  return (
    <Modal title="VaddiTrack payment receipt" onClose={onClose} printable>
      <dl className="divide-y divide-slate-200 text-sm dark:divide-slate-800">
        {rows.map(([k, v]) => <div key={k} className="flex justify-between gap-4 py-2"><dt className="text-slate-500">{k}</dt><dd className="text-right font-medium">{v}</dd></div>)}
      </dl>
      <button className="btn-primary no-print mt-4 w-full" onClick={() => window.print()}><Printer className="size-4" />Print / save as PDF</button>
    </Modal>
  );
}
