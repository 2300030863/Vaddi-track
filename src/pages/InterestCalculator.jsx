import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Save } from 'lucide-react';
import { computeState, formulaSteps, formatINR, describeRate, describeMethod, todayIST, isDate } from '@vadditrack/shared';
import { niceDate } from '../lib.js';
import { Page } from '../ui.jsx';
import { RateFields, MethodFields, defaultTerms, toTerms } from '../TermsFields.jsx';

export default function InterestCalculator() {
  const [form, setForm] = useState(() => ({ ...defaultTerms(), principal: '100000' }));
  const [end, setEnd] = useState(todayIST());
  const navigate = useNavigate();
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const terms = { ...toTerms(form), dueDate: null };
  const valid = terms.principal > 0 && terms.principal <= 1e11 && form.rate !== '' && terms.rate >= 0 && terms.rate <= 1000
    && isDate(form.date) && isDate(end) && form.date >= '1950-01-01' && end >= form.date && end <= '2200-12-31';
  const result = valid ? computeState(terms, [], end) : null;

  return (
    <Page title="Interest Calculator" subtitle="Simple and compound, on a 365-day year">
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card space-y-3">
          <label className="label">Principal amount (₹)<input className="input" type="number" inputMode="decimal" min="0" step="0.01" value={form.principal} onChange={(e) => set({ principal: e.target.value })} /></label>
          <RateFields form={form} set={set} />
          <MethodFields form={form} set={set} />
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="label">Start date<input className="input" type="date" value={form.date} onChange={(e) => set({ date: e.target.value })} /></label>
            <label className="label">End date<input className="input" type="date" min={form.date} value={end} onChange={(e) => setEnd(e.target.value)} /></label>
          </div>
        </section>
        <section className="card h-fit space-y-3" aria-live="polite">
          {!result ? <p className="text-sm text-slate-500">Enter a principal, a rate, and an end date on or after the start date.</p> : (
            <>
              <p className="text-sm text-slate-500">Final amount</p>
              <p className="text-3xl font-bold text-emerald-700 tabular-nums dark:text-emerald-400">{formatINR(result.totalOutstanding)}</p>
              <dl className="space-y-1 text-sm">
                {[['Principal', formatINR(terms.principal)], ['Rate', describeRate(terms)], ['Method', describeMethod(terms)], ['Start date', niceDate(form.date)], ['End date', niceDate(end)], ['Number of days', result.days], ['Interest accumulated', formatINR(result.interestAccrued)]].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-3"><dt className="text-slate-500">{k}</dt><dd className="text-right font-semibold">{v}</dd></div>
                ))}
              </dl>
              <h2 className="font-semibold">Formula</h2>
              <ol className="space-y-1 rounded-xl bg-slate-100 p-3 font-mono text-xs break-words dark:bg-slate-800">{formulaSteps(terms, end).map((l) => <li key={l}>{l}</li>)}</ol>
              <button className="btn-primary w-full" disabled={form.date > todayIST()} onClick={() => navigate('/add', { state: { terms: form } })}><Save className="size-4" />Save as new transaction</button>
              <p className="text-xs text-slate-500">A saved transaction keeps the start date and accrues up to today, not the end date above.</p>
            </>
          )}
        </section>
      </div>
    </Page>
  );
}
