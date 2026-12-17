import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { computeState, formatINR, todayIST } from '@vadditrack/shared';
import { api, useApi } from '../lib.js';
import { Page, useToast } from '../ui.jsx';
import { Choice, RateFields, MethodFields, defaultTerms, toTerms } from '../TermsFields.jsx';

export default function AddTransaction() {
  const { state } = useLocation(); // prefilled from the calculator or a person page
  const [form, setForm] = useState(() => ({ ...defaultTerms(), type: 'given', notes: '', ...state?.terms }));
  const [personId, setPersonId] = useState(state?.personId ?? '');
  const [person, setPerson] = useState({ name: '', mobile: '', address: '', notes: '' });
  const [busy, setBusy] = useState(false);
  const people = useApi('/people');
  const navigate = useNavigate();
  const toast = useToast();
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  const terms = toTerms(form);
  const preview = terms.principal > 0 && form.rate !== '' && terms.rate >= 0 && form.date && form.date <= todayIST() ? computeState(terms) : null;

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const body = { terms: { ...terms, type: form.type, notes: form.notes }, ...(personId ? { personId } : { person }) };
      const { _id } = await api('/transactions', { method: 'POST', body });
      toast('Transaction saved');
      navigate(`/transactions/${_id}`);
    } catch (err) { toast(err.message, 'error'); setBusy(false); }
  }
  const personField = (key, label, extra) => (
    <label className="label">{label}<input className="input" value={person[key]} onChange={(e) => setPerson({ ...person, [key]: e.target.value })} {...extra} /></label>
  );

  return (
    <Page title="Add transaction">
      <form onSubmit={submit} className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <section className="card space-y-3">
            <h2 className="font-semibold">Person</h2>
            <label className="label">Choose person
              <select className="input" value={personId} onChange={(e) => setPersonId(e.target.value)}>
                <option value="">+ New person</option>
                {people.data?.map((p) => <option key={p._id} value={p._id}>{p.name}{p.mobile && ` (${p.mobile})`}</option>)}
              </select>
            </label>
            {!personId && (
              <div className="grid gap-3 sm:grid-cols-2">
                {personField('name', 'Full name', { required: true, maxLength: 80 })}
                {personField('mobile', 'Mobile number (optional)', { type: 'tel', maxLength: 17 })}
                {personField('address', 'Address (optional)', { maxLength: 300 })}
                {personField('notes', 'Notes about person (optional)', { maxLength: 1000 })}
              </div>
            )}
          </section>
          <section className="card space-y-3">
            <h2 className="font-semibold">Money</h2>
            <Choice label="Transaction type" value={form.type} onChange={(v) => set({ type: v })} options={[['given', 'Money Given'], ['taken', 'Money Taken']]} />
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="label">Principal (₹)<input className="input" type="number" inputMode="decimal" min="0.01" step="0.01" required value={form.principal} onChange={(e) => set({ principal: e.target.value })} /></label>
              <label className="label">Transaction date<input className="input" type="date" required max={todayIST()} value={form.date} onChange={(e) => set({ date: e.target.value })} /></label>
              <label className="label">Due date (optional)<input className="input" type="date" min={form.date} value={form.dueDate} onChange={(e) => set({ dueDate: e.target.value })} /></label>
            </div>
            <RateFields form={form} set={set} />
            <MethodFields form={form} set={set} />
            <label className="label">Transaction notes<input className="input" maxLength={1000} value={form.notes} onChange={(e) => set({ notes: e.target.value })} /></label>
          </section>
        </div>
        <aside className="card h-fit space-y-2 lg:sticky lg:top-20">
          <h2 className="font-semibold">As on today</h2>
          {preview ? (
            <dl className="space-y-1 text-sm">
              {[['Calculation date', preview.asOf], ['Elapsed days', preview.days], ['Principal', formatINR(terms.principal)], ['Interest so far', formatINR(preview.interestAccrued)], ['Total', formatINR(preview.totalOutstanding)]].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-3"><dt className="text-slate-500">{k}</dt><dd className="font-semibold tabular-nums">{v}</dd></div>
              ))}
            </dl>
          ) : <p className="text-sm text-slate-500">Enter the amount and rate to preview the interest.</p>}
          <button className="btn-primary w-full" disabled={busy}>{busy ? 'Saving…' : 'Save transaction'}</button>
        </aside>
      </form>
    </Page>
  );
}
