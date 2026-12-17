import { useState } from 'react';
import { PlusCircle, ReceiptText } from 'lucide-react';
import { formatINR, PAYMENT_METHODS } from '@vadditrack/shared';
import { useApi, niceDate } from '../lib.js';
import { Page, Loaded, Empty, DataTable, Kind } from '../ui.jsx';
import PaymentForm from '../PaymentForm.jsx';
import Receipt from '../Receipt.jsx';

export default function Payments() {
  const payments = useApi('/payments');
  const txns = useApi('/transactions');
  const [adding, setAdding] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const [f, setF] = useState({ q: '', method: '' });
  const money = (key, label) => ({ key, label, num: true, render: (r) => formatINR(r[key]) });
  return (
    <Page title="Payments" subtitle="Repayment history" actions={<button className="btn-primary" disabled={!txns.data || !payments.data} onClick={() => setAdding(true)}><PlusCircle className="size-4" />Record payment</button>}>
      <Loaded state={payments}>{(rows) => (
        <section className="card space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <label className="label">Search<input className="input" type="search" placeholder="Name or ID" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} /></label>
            <label className="label">Method<select className="input" value={f.method} onChange={(e) => setF({ ...f, method: e.target.value })}><option value="">All</option>{PAYMENT_METHODS.map((m) => <option key={m}>{m}</option>)}</select></label>
          </div>
          <DataTable
            rows={rows.filter((p) => (!f.method || p.method === f.method) && `${p.personName} ${p.code}`.toLowerCase().includes(f.q.toLowerCase()))}
            columns={[{ key: 'date', label: 'Date', render: (r) => niceDate(r.date) }, { key: 'personName', label: 'Person' }, { key: 'code', label: 'Transaction' }, { key: 'type', label: 'Type', render: (r) => <Kind type={r.type} /> },
              { key: 'method', label: 'Method' }, money('amount', 'Amount'), money('interestAllocation', 'Interest'), money('principalAllocation', 'Principal'),
              { key: '_id', label: 'Receipt', render: (r) => <button className="btn-ghost" onClick={() => setReceipt(r)} aria-label={`Receipt for ${r.personName}`}><ReceiptText className="size-4" />View</button> }]}
            empty={<Empty title="No payments found" />}
          />
        </section>
      )}</Loaded>
      {adding && <PaymentForm
        transactions={txns.data.map((t) => ({ ...t, payments: payments.data.filter((p) => p.transactionId === t._id) }))}
        onClose={() => setAdding(false)} onSaved={() => { payments.reload(); txns.reload(); }} />}
      {receipt && <Receipt payment={receipt} onClose={() => setReceipt(null)} />}
    </Page>
  );
}
