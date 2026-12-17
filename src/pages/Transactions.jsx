import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { PlusCircle, Trash2, Wallet, Pencil, ReceiptText, Undo2 } from 'lucide-react';
import { formatINR, describeRate, describeMethod, todayIST } from '@vadditrack/shared';
import { api, useApi, niceDate } from '../lib.js';
import { Page, Loaded, Empty, DataTable, Badge, Kind, Confirm, Modal, useToast } from '../ui.jsx';
import { txnColumns as c } from '../columns.jsx';
import PaymentForm from '../PaymentForm.jsx';
import Receipt from '../Receipt.jsx';

export function Transactions() {
  const state = useApi('/transactions');
  const [f, setF] = useState({ q: '', type: '', status: '', person: '', from: '', to: '' });
  const navigate = useNavigate();
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <Page title="Transactions" subtitle="Money tracking" actions={<Link to="/add" className="btn-primary"><PlusCircle className="size-4" />Add transaction</Link>}>
      <Loaded state={state}>{(rows) => {
        const names = [...new Map(rows.map((r) => [r.personId, r.personName]))];
        const shown = rows.filter((r) => (!f.type || r.type === f.type) && (!f.status || r.status === f.status) && (!f.person || r.personId === f.person)
          && (!f.from || r.date >= f.from) && (!f.to || r.date <= f.to) && `${r.code} ${r.personName}`.toLowerCase().includes(f.q.toLowerCase()));
        return (
          <section className="card space-y-3">
            <div className="grid grid-cols-2 gap-2 lg:grid-cols-6">
              <label className="label col-span-2 lg:col-span-1">Search<input className="input" type="search" placeholder="Name or ID" value={f.q} onChange={set('q')} /></label>
              <label className="label">Type<select className="input" value={f.type} onChange={set('type')}><option value="">All</option><option value="given">Given</option><option value="taken">Taken</option></select></label>
              <label className="label">Status<select className="input" value={f.status} onChange={set('status')}><option value="">All</option>{['Active', 'Partially Paid', 'Fully Paid', 'Overdue'].map((s) => <option key={s}>{s}</option>)}</select></label>
              <label className="label">Person<select className="input" value={f.person} onChange={set('person')}><option value="">All</option>{names.map(([id, n]) => <option key={id} value={id}>{n}</option>)}</select></label>
              <label className="label">From<input className="input" type="date" value={f.from} onChange={set('from')} /></label>
              <label className="label">To<input className="input" type="date" value={f.to} onChange={set('to')} /></label>
            </div>
            <DataTable columns={[c.code, c.person, c.type, c.principal, c.method, c.rate, c.date, c.days, c.interest, c.total, c.lastPayment, c.status]} rows={shown}
              onRow={(r) => navigate(`/transactions/${r._id}`)} empty={<Empty title={rows.length ? 'Nothing matches these filters' : 'No transactions yet'} />} />
          </section>
        );
      }}</Loaded>
    </Page>
  );
}

function EditForm({ txn, onClose, onSaved }) {
  const locked = txn.payments.length > 0;
  const [form, setForm] = useState({ principal: txn.principal, date: txn.date, rate: txn.rate, dueDate: txn.dueDate ?? '', notes: txn.notes });
  const toast = useToast();
  const field = (k, label, extra) => <label className="label">{label}<input className="input" value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} {...extra} /></label>;
  async function submit(e) {
    e.preventDefault();
    const { type, rateType, ratePeriod, calculationType, compounding } = txn;
    try {
      await api(`/transactions/${txn._id}`, { method: 'PUT', body: { type, rateType, ratePeriod, calculationType, compounding, principal: Number(form.principal), rate: Number(form.rate), date: form.date, dueDate: form.dueDate || null, notes: form.notes } });
      toast('Transaction updated'); onSaved(); onClose();
    } catch (err) { toast(err.message, 'error'); }
  }
  return (
    <Modal title={`Edit ${txn.code}`} onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        {locked && <p className="text-sm text-slate-500">This transaction has payment history, so only the due date and notes can change.</p>}
        {field('principal', 'Principal (₹)', { type: 'number', step: '0.01', min: '0.01', disabled: locked })}
        {field('rate', `Rate (${describeRate(txn)})`, { type: 'number', step: 'any', min: '0', disabled: locked })}
        {field('date', 'Transaction date', { type: 'date', max: todayIST(), disabled: locked })}
        {field('dueDate', 'Due date', { type: 'date', min: form.date })}
        {field('notes', 'Notes', { maxLength: 1000 })}
        <button className="btn-primary w-full">Save changes</button>
      </form>
    </Modal>
  );
}

export function TransactionDetail() {
  const { id } = useParams();
  const state = useApi(`/transactions/${id}`);
  const [dialog, setDialog] = useState(null);
  const navigate = useNavigate();
  const toast = useToast();
  return (
    <Loaded state={state}>{(t) => {
      const live = t.payments.filter((p) => !p.voidedAt);
      const receipt = (p) => ({ ...p, code: t.code, type: t.type, personName: t.personName });
      return (
        <Page title={`${t.code} · ${t.personName}`} subtitle={`${describeRate(t)} · ${describeMethod(t)}`} actions={<>
          {t.status !== 'Fully Paid' && <button className="btn-primary" onClick={() => setDialog({ kind: 'pay' })}><Wallet className="size-4" />Record payment</button>}
          <Link className="btn-ghost" to={`/people/${t.personId}`}>Person</Link>
          <button className="btn-ghost" onClick={() => setDialog({ kind: 'edit' })}><Pencil className="size-4" />Edit</button>
          <button className="btn-ghost text-rose-600" onClick={() => setDialog({ kind: 'delete' })}><Trash2 className="size-4" />Delete</button>
        </>}>
          <section className="card">
            <div className="mb-3 flex items-center justify-between"><Kind type={t.type} /><Badge status={t.status} /></div>
            <p className="text-sm text-slate-500">Total outstanding on {niceDate(t.asOf)}</p>
            <p className="text-3xl font-bold tabular-nums">{formatINR(t.totalOutstanding)}</p>
            <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
              {[['Principal', formatINR(t.principal)], ['Principal outstanding', formatINR(t.principalOutstanding)], ['Interest accrued', formatINR(t.interestAccrued)], ['Interest unpaid', formatINR(t.interestOutstanding)],
                ['Transaction date', niceDate(t.date)], ['Elapsed days', t.days], ['Due date', niceDate(t.dueDate)], ['Total paid', formatINR(t.totalPaid)],
                ...(t.excessPaid ? [['Excess to settle', formatINR(t.excessPaid)]] : [])].map(([k, v]) => <div key={k}><dt className="text-slate-500">{k}</dt><dd className="font-semibold tabular-nums">{v}</dd></div>)}
            </dl>
            {t.notes && <p className="mt-3 text-sm">{t.notes}</p>}
          </section>
          <section className="card">
            <h2 className="mb-3 font-semibold">Payment history</h2>
            {!live.length ? <Empty title="No payments yet" /> : (
              <ul className="divide-y divide-slate-200 dark:divide-slate-800">
                {live.map((p) => (
                  <li key={p._id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                    <div>
                      <p className="font-semibold tabular-nums">{formatINR(p.amount)} <span className="font-normal text-slate-500">· {p.method} · {niceDate(p.date)}</span></p>
                      <p className="text-sm text-slate-500">Interest {formatINR(p.interestAllocation)} · Principal {formatINR(p.principalAllocation)}{p.excessAmount ? ` · Excess ${formatINR(p.excessAmount)} (${p.excessNote})` : ''}</p>
                    </div>
                    <div className="flex gap-2">
                      <button className="btn-ghost" onClick={() => setDialog({ kind: 'receipt', payment: receipt(p) })}><ReceiptText className="size-4" />Receipt</button>
                      <button className="btn-ghost text-rose-600" onClick={() => setDialog({ kind: 'void', payment: p })}><Undo2 className="size-4" />Reverse</button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section className="card">
            <h2 className="mb-3 font-semibold">Ledger</h2>
            <DataTable rows={t.ledger} columns={[
              { key: 'date', label: 'Date', render: (r) => niceDate(r.date) }, { key: 'type', label: 'Entry', render: (r) => <span className="capitalize">{r.type}</span> },
              ...[['amount', 'Amount'], ['interestAccrued', 'Interest added'], ['interestAllocation', 'To interest'], ['principalAllocation', 'To principal'], ['principalAfter', 'Principal after'], ['interestAfter', 'Interest after']]
                .map(([key, label]) => ({ key, label, num: true, render: (r) => (r[key] == null ? '—' : formatINR(r[key])) })),
            ]} />
          </section>
          {dialog?.kind === 'pay' && <PaymentForm transactions={[{ ...t, payments: live }]} onClose={() => setDialog(null)} onSaved={state.reload} />}
          {dialog?.kind === 'edit' && <EditForm txn={t} onClose={() => setDialog(null)} onSaved={state.reload} />}
          {dialog?.kind === 'receipt' && <Receipt payment={dialog.payment} onClose={() => setDialog(null)} />}
          {dialog?.kind === 'delete' && <Confirm title="Delete transaction?" message={`${t.code}, its payments and ledger will be permanently deleted.`} onClose={() => setDialog(null)}
            onConfirm={async () => { await api(`/transactions/${t._id}`, { method: 'DELETE' }); toast('Transaction deleted'); navigate('/transactions'); }} />}
          {dialog?.kind === 'void' && <Confirm title="Reverse payment?" confirmLabel="Reverse" message={`${formatINR(dialog.payment.amount)} will be added back to the balance. The reversal stays in the ledger.`} onClose={() => setDialog(null)}
            onConfirm={async () => { await api(`/payments/${dialog.payment._id}`, { method: 'DELETE' }); toast('Payment reversed'); await state.reload(); }} />}
        </Page>
      );
    }}</Loaded>
  );
}
