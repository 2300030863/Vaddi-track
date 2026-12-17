import { useState } from 'react';
import { PAYMENT_METHODS, computeState, formatINR, todayIST } from '@vadditrack/shared';
import { api, niceDate } from './lib.js';
import { Modal, useToast } from './ui.jsx';

export default function PaymentForm({ transactions, onClose, onSaved }) {
  const open = transactions.filter((t) => t.status !== 'Fully Paid');
  const people = [...new Map(open.map((t) => [t.personId, t.personName]))];
  const [person, setPerson] = useState(open[0]?.personId ?? '');
  const [form, setForm] = useState({ transactionId: open[0]?._id ?? '', amount: '', date: todayIST(), method: 'Cash', notes: '', excessNote: '' });
  const [excess, setExcess] = useState(null);
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const set = (patch) => { setForm((f) => ({ ...f, ...patch })); setExcess(null); };
  const txn = open.find((t) => t._id === form.transactionId);

  // balance on the chosen date, from the same engine the server uses
  const due = txn && form.date >= txn.date
    ? computeState(txn, (txn.payments ?? []).map((p) => ({ id: p._id, amount: p.amount, date: p.date, seq: p.seq })), form.date)
    : null;

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await api('/payments', { method: 'POST', body: { ...form, amount: Number(form.amount), allowExcess: Boolean(excess) } });
      toast('Payment recorded');
      onSaved();
      onClose();
    } catch (err) {
      if (err.code === 'EXCESS_PAYMENT') setExcess(err.message);
      else toast(err.message, 'error');
    } finally { setBusy(false); }
  }

  return (
    <Modal title="Record payment" onClose={onClose}>
      {!open.length ? <p>There are no unpaid transactions.</p> : (
        <form onSubmit={submit} className="space-y-3">
          <label className="label">Person
            <select className="input" value={person} onChange={(e) => { setPerson(e.target.value); set({ transactionId: open.find((t) => t.personId === e.target.value)._id }); }}>
              {people.map(([pid, name]) => <option key={pid} value={pid}>{name}</option>)}
            </select>
          </label>
          <label className="label">Related transaction
            <select className="input" value={form.transactionId} onChange={(e) => set({ transactionId: e.target.value })}>
              {open.filter((t) => t.personId === person).map((t) => <option key={t._id} value={t._id}>{t.code} · {t.type === 'given' ? 'Given' : 'Taken'} {formatINR(t.principal)} · {niceDate(t.date)}</option>)}
            </select>
          </label>
          {due && (
            <div className="rounded-xl bg-slate-100 p-3 text-sm dark:bg-slate-800">
              Due on {niceDate(form.date)}: <strong>{formatINR(due.totalOutstanding)}</strong>
              <div className="text-slate-500">Interest {formatINR(due.interestOutstanding)} is cleared first, then principal {formatINR(due.principalOutstanding)}.</div>
              <button type="button" className="mt-1 cursor-pointer font-semibold text-emerald-700 dark:text-emerald-400" onClick={() => set({ amount: due.totalOutstanding.toFixed(2) })}>Pay in full</button>
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="label">Amount (₹)<input className="input" type="number" inputMode="decimal" min="0.01" step="0.01" required value={form.amount} onChange={(e) => set({ amount: e.target.value })} /></label>
            <label className="label">Payment date<input className="input" type="date" required min={txn?.date} max={todayIST()} value={form.date} onChange={(e) => set({ date: e.target.value })} /></label>
          </div>
          <label className="label">Payment method
            <select className="input" value={form.method} onChange={(e) => set({ method: e.target.value })}>{PAYMENT_METHODS.map((m) => <option key={m}>{m}</option>)}</select>
          </label>
          <label className="label">Notes<input className="input" maxLength={500} value={form.notes} onChange={(e) => set({ notes: e.target.value })} /></label>
          {excess && (
            <div role="alert" className="rounded-xl border border-amber-400 bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-200">
              {excess} To record it anyway, say how the extra money will be handled.
              <input className="input" required placeholder="e.g. Returned ₹800 in cash" value={form.excessNote} onChange={(e) => setForm({ ...form, excessNote: e.target.value })} />
            </div>
          )}
          <button className="btn-primary w-full" disabled={busy}>{busy ? 'Saving…' : excess ? 'Confirm excess payment' : 'Save payment'}</button>
        </form>
      )}
    </Modal>
  );
}
