import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Download, Printer } from 'lucide-react';
import { formatINR, todayIST } from '@vadditrack/shared';
import { useApi, download, niceDate } from '../lib.js';
import { Page, Loaded, Empty, useToast } from '../ui.jsx';

const TYPES = [['daily', 'Daily transactions'], ['monthly', 'Monthly transactions'], ['yearly', 'Yearly transactions'], ['person', 'Person-wise'], ['statement', 'Person statement'],
  ['given', 'Money given'], ['taken', 'Money taken'], ['outstanding', 'Outstanding balances'], ['interest-earned', 'Interest earned'], ['interest-payable', 'Interest payable'], ['payments', 'Payment history']];

export default function Reports() {
  const [params, setParams] = useSearchParams();
  const type = params.get('type') || 'monthly';
  const personId = params.get('personId') || '';
  const today = todayIST();
  const [period, setPeriod] = useState({ daily: today, monthly: today.slice(0, 7), yearly: today.slice(0, 4) });
  const people = useApi('/people');
  const toast = useToast();
  const needsPerson = type === 'statement' && !personId;

  const query = new URLSearchParams({ type });
  if (personId) query.set('personId', personId);
  if (period[type] && /^\d{4}(-\d{2}(-\d{2})?)?$/.test(period[type])) query.set('period', period[type]);
  const update = (patch) => setParams({ type, ...(personId && { personId }), ...patch });
  const report = useApi(`/reports?${query}`);
  const cell = (c, v) => (c.money ? formatINR(v) : c.key === 'date' ? niceDate(v) : v);

  return (
    <Page title="Reports" subtitle="Excel, PDF, CSV and printable statements" actions={!needsPerson && <>
      {['xlsx', 'pdf', 'csv'].map((format) => (
        <button key={format} className="btn-ghost uppercase" onClick={() => download(`/reports?${query}&format=${format}`, `vadditrack-${type}-${today}.${format}`).catch((e) => toast(e.message, 'error'))}>
          <Download className="size-4" />{format === 'xlsx' ? 'Excel' : format}
        </button>
      ))}
      <button className="btn-primary" onClick={() => window.print()}><Printer className="size-4" />Print</button>
    </>}>
      <section className="card no-print grid gap-3 sm:grid-cols-3">
        <label className="label">Report<select className="input" value={type} onChange={(e) => update({ type: e.target.value })}>{TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
        <label className="label">Person<select className="input" value={personId} onChange={(e) => setParams({ type, ...(e.target.value && { personId: e.target.value }) })}><option value="">Everyone</option>{people.data?.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}</select></label>
        {type === 'daily' && <label className="label">Day<input className="input" type="date" value={period.daily} onChange={(e) => setPeriod({ ...period, daily: e.target.value })} /></label>}
        {type === 'monthly' && <label className="label">Month<input className="input" type="month" value={period.monthly} onChange={(e) => setPeriod({ ...period, monthly: e.target.value })} /></label>}
        {type === 'yearly' && <label className="label">Year<input className="input" type="number" min="1950" max="2200" value={period.yearly} onChange={(e) => setPeriod({ ...period, yearly: e.target.value })} /></label>}
      </section>
      {needsPerson ? <div className="card"><Empty title="Choose a person" hint="A statement is prepared for one person at a time." /></div> : (
        <Loaded state={report}>{(r) => (
          <div className="print-area card space-y-5">
            <div>
              <h2 className="text-lg font-bold">VaddiTrack — {r.title}</h2>
              <p className="text-sm text-slate-500">{r.subtitle}</p>
              {r.person && <p className="text-sm">{[r.person.name, r.person.mobile, r.person.address].filter(Boolean).join(' · ')}</p>}
            </div>
            {r.sections.map((s) => (
              <section key={s.heading}>
                <h3 className="mb-2 font-semibold">{s.heading} <span className="text-sm font-normal text-slate-500">({s.rows.length})</span></h3>
                {!s.rows.length ? <p className="text-sm text-slate-500">No records.</p> : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs sm:text-sm">
                      <thead><tr className="border-b border-slate-300 dark:border-slate-700">{s.columns.map((c) => <th key={c.key} className={`p-1.5 ${c.money ? 'text-right' : 'text-left'}`}>{c.label}</th>)}</tr></thead>
                      <tbody>{s.rows.map((row, i) => <tr key={i} className="border-b border-slate-100 dark:border-slate-800">{s.columns.map((c) => <td key={c.key} className={`p-1.5 ${c.money ? 'text-right whitespace-nowrap tabular-nums' : ''}`}>{cell(c, row[c.key])}</td>)}</tr>)}</tbody>
                      <tfoot><tr className="font-bold">{s.columns.map((c, i) => <td key={c.key} className={`p-1.5 ${c.money ? 'text-right whitespace-nowrap' : ''}`}>{c.money ? formatINR(s.totals[c.key]) : i === 0 ? 'Total' : ''}</td>)}</tr></tfoot>
                    </table>
                  </div>
                )}
              </section>
            ))}
          </div>
        )}</Loaded>
      )}
    </Page>
  );
}
